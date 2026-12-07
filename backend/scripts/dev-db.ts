import EmbeddedPostgres from 'embedded-postgres';
import path from 'path';
import fs from 'fs';

const dataDir = path.resolve(__dirname, '../.pgdata');

async function startEmbeddedPostgres() {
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
    onLog: (msg: unknown) => {
      if (process.env.DEBUG_PG === 'true') {
        console.log('[PG]', msg);
      }
    },
  });

  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    await pg.initialise();
  }

  const pidFile = path.join(dataDir, 'postmaster.pid');
  if (fs.existsSync(pidFile)) {
    try {
      fs.unlinkSync(pidFile);
    } catch {
      // Ignore if locked by active PostgreSQL instance
    }
  }

  await pg.start();

  try {
    await pg.createDatabase('tutor_db');
    console.log('[dev-db] Created database "tutor_db"');
  } catch {
    console.log('[dev-db] Database "tutor_db" already exists');
  }

  console.log('[dev-db] Embedded PostgreSQL running on postgresql://postgres:postgres@localhost:5432/tutor_db');

  const stop = async () => {
    console.log('\n[dev-db] Stopping Embedded PostgreSQL...');
    await pg.stop();
    process.exit(0);
  };

  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

startEmbeddedPostgres().catch((err) => {
  console.error('[dev-db] Failed to start Embedded PostgreSQL:', err);
  process.exit(1);
});
