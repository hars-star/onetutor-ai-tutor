import EmbeddedPostgres from 'embedded-postgres';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

const testDataDir = path.resolve(__dirname, '../.pgdata-test');
const testDbUrl = 'postgresql://postgres:postgres@127.0.0.1:5433/tutor_test_db?schema=public';

async function main() {
  if (fs.existsSync(testDataDir)) {
    fs.rmSync(testDataDir, { recursive: true, force: true });
  }
  fs.mkdirSync(testDataDir, { recursive: true });

  const pg = new EmbeddedPostgres({
    databaseDir: testDataDir,
    user: 'postgres',
    password: 'postgres',
    port: 5433,
    persistent: false,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
  });

  await pg.initialise();
  await pg.start();
  await pg.createDatabase('tutor_test_db');

  const testEnv = {
    ...process.env,
    DATABASE_URL: testDbUrl,
    NODE_ENV: 'test',
    JWT_SECRET: 'test-jwt-secret-key-for-automated-suite-32chars',
    GEMINI_API_KEY: '',
  };

  let exitCode = 0;
  try {
    console.log('[test-runner] Applying Prisma migrations to tutor_test_db...');
    execSync('npx.cmd prisma migrate deploy', {
      cwd: path.resolve(__dirname, '..'),
      env: testEnv,
      stdio: 'inherit',
    });

    console.log('[test-runner] Seeding tutor_test_db...');
    execSync('npx.cmd tsx prisma/seed.ts', {
      cwd: path.resolve(__dirname, '..'),
      env: testEnv,
      stdio: 'inherit',
    });

    console.log('[test-runner] Running Vitest automated suite...');
    execSync('npx.cmd vitest run', {
      cwd: path.resolve(__dirname, '..'),
      env: testEnv,
      stdio: 'inherit',
    });
  } catch {
    exitCode = 1;
  } finally {
    await pg.stop();
    if (fs.existsSync(testDataDir)) {
      fs.rmSync(testDataDir, { recursive: true, force: true });
    }
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error('[test-runner] Fatal error:', err);
  process.exit(1);
});
