import EmbeddedPostgres from 'embedded-postgres';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import YAML from 'yaml';
import http from 'http';

interface KeployHttpCase {
  version: string;
  kind: string;
  name: string;
  spec: {
    req: {
      method: string;
      url: string;
      header?: Record<string, string>;
      body?: string;
    };
    resp: {
      status_code: number;
      body?: string;
    };
    assertions?: {
      noise?: string[];
    };
  };
}

function deepMatchesExpected(
  actual: unknown,
  expected: unknown,
  noisePaths: Set<string>,
  currentPath = 'body'
): string | null {
  if (noisePaths.has(currentPath)) {
    return null;
  }

  if (expected === null || typeof expected !== 'object') {
    if (actual !== expected) {
      return `Mismatch at ${currentPath}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`;
    }
    return null;
  }

  if (typeof actual !== 'object' || actual === null) {
    return `Mismatch at ${currentPath}: expected object, got ${typeof actual}`;
  }

  const expObj = expected as Record<string, unknown>;
  const actObj = actual as Record<string, unknown>;

  for (const key of Object.keys(expObj)) {
    const nextPath = `${currentPath}.${key}`;
    if (noisePaths.has(nextPath)) continue;
    const err = deepMatchesExpected(actObj[key], expObj[key], noisePaths, nextPath);
    if (err) return err;
  }

  return null;
}

async function main() {
  const backendDir = path.resolve(__dirname, '..');
  const keployDataDir = path.join(backendDir, '.pgdata-keploy');
  const testSetDir = path.join(backendDir, 'keploy', 'test-set-0');
  const dbUrl = 'postgresql://postgres:postgres@127.0.0.1:5434/tutor_keploy_db?schema=public';

  if (fs.existsSync(keployDataDir)) {
    fs.rmSync(keployDataDir, { recursive: true, force: true });
  }
  fs.mkdirSync(keployDataDir, { recursive: true });

  const pg = new EmbeddedPostgres({
    databaseDir: keployDataDir,
    user: 'postgres',
    password: 'postgres',
    port: 5434,
    persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
  });

  await pg.initialise();
  await pg.start();
  await pg.createDatabase('tutor_keploy_db');

  process.env.DATABASE_URL = dbUrl;
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'keploy-api-test-secret-key-at-least-32-chars';
  process.env.GEMINI_API_KEY = '';

  let server: http.Server | null = null;
  let passed = 0;
  let failed = 0;

  try {
    execSync('npx.cmd prisma migrate deploy', {
      cwd: backendDir,
      env: process.env,
      stdio: 'inherit',
    });
    execSync('npx.cmd tsx prisma/seed.ts', {
      cwd: backendDir,
      env: process.env,
      stdio: 'inherit',
    });

    const { createApp } = await import('../src/app');
    const app = createApp();
    const port = 5055;
    server = await new Promise<http.Server>((resolve) => {
      const s = app.listen(port, () => resolve(s));
    });

    const files = fs
      .readdirSync(testSetDir)
      .filter((f) => f.endsWith('.yaml'))
      .sort();

    console.log(`\n[Keploy Runner] Executing ${files.length} Keploy Http YAML test cases...\n`);

    const vars: Record<string, string> = {};

    for (const file of files) {
      const raw = fs.readFileSync(path.join(testSetDir, file), 'utf8');
      const tc = YAML.parse(raw) as KeployHttpCase;

      let url = tc.spec.req.url;
      let body = tc.spec.req.body ?? '';
      const headers: Record<string, string> = {};

      for (const [k, v] of Object.entries(tc.spec.req.header ?? {})) {
        let resolved = v;
        for (const [varName, varVal] of Object.entries(vars)) {
          resolved = resolved.replace(`{{${varName}}}`, varVal);
        }
        headers[k] = resolved;
      }

      for (const [varName, varVal] of Object.entries(vars)) {
        url = url.replace(`{{${varName}}}`, varVal);
        body = body.replaceAll(`{{${varName}}}`, varVal);
      }

      const res = await fetch(`http://127.0.0.1:${port}${url}`, {
        method: tc.spec.req.method,
        headers,
        body: tc.spec.req.method === 'GET' || !body ? undefined : body,
      });

      const actualJson = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      const noiseSet = new Set(tc.spec.assertions?.noise ?? []);

      // Capture dynamic state for chained Keploy flows
      if (tc.name === 'test-2-login' && actualJson?.data) {
        const data = actualJson.data as { token?: string };
        if (data.token) vars.AUTH_TOKEN = data.token;
      }
      if (tc.name === 'test-3-subjects' && actualJson?.data) {
        const data = actualJson.data as {
          subjects?: Array<{ id: string; topics: Array<{ id: string }> }>;
        };
        if (data.subjects?.[0]) {
          vars.SUBJECT_ID = data.subjects[0].id;
          vars.TOPIC_ID = data.subjects[0].topics[0]?.id ?? '';
        }
      }

      let failureReason: string | null = null;
      if (res.status !== tc.spec.resp.status_code) {
        failureReason = `Expected HTTP ${tc.spec.resp.status_code}, got ${res.status}`;
      } else if (tc.spec.resp.body) {
        const expectedJson = JSON.parse(tc.spec.resp.body);
        failureReason = deepMatchesExpected(actualJson, expectedJson, noiseSet);
      }

      if (failureReason) {
        failed += 1;
        console.error(`  [FAIL] ${tc.name}: ${failureReason}`);
      } else {
        passed += 1;
        console.log(`  [PASS] ${tc.name} (${tc.spec.req.method} ${url} -> ${res.status})`);
      }
    }

    console.log(`\n[Keploy Runner] Summary: ${passed} passed, ${failed} failed.\n`);
  } finally {
    if (server) {
      await new Promise<void>((resolve) => server!.close(() => resolve()));
    }
    const { prisma } = await import('../src/lib/prisma');
    await prisma.$disconnect();
    await pg.stop();
    if (fs.existsSync(keployDataDir)) {
      fs.rmSync(keployDataDir, { recursive: true, force: true });
    }
  }

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('[Keploy Runner] Fatal error:', err);
  process.exit(1);
});
