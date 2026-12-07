import EmbeddedPostgres from 'embedded-postgres';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

const dataDir = path.resolve(__dirname, '../.pgdata');

async function main() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: 'postgres',
    password: 'postgres',
    port: 5432,
    persistent: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
  });

  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    await pg.initialise();
  }

  const pidFile = path.join(dataDir, 'postmaster.pid');
  if (fs.existsSync(pidFile)) {
    try {
      fs.unlinkSync(pidFile);
    } catch {
      // Ignore if currently locked by running server
    }
  }

  await pg.start();
  try {
    await pg.createDatabase('tutor_db');
  } catch {
    // Database already exists
  }

  try {
    console.log('[bootstrap-db] Running prisma migrate deploy...');
    execSync('npx.cmd prisma migrate deploy', {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'inherit',
    });

    console.log('[bootstrap-db] Running seed...');
    execSync('npx.cmd tsx prisma/seed.ts', {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'inherit',
    });
  } finally {
    await pg.stop();
  }
}

main().catch((err) => {
  console.error('[bootstrap-db] Failed:', err);
  process.exit(1);
});
