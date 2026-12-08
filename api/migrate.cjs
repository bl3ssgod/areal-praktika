const path = require('node:path');
const { Pool } = require('pg');
const { runner } = require('node-pg-migrate');

async function migrate() {
  const pool = new Pool({ connectionTimeoutMillis: 5000 });
  try {
    const client = await pool.connect();
    try {
      await runner({
        dbClient: client,
        dir: path.join(__dirname, 'migrations'),
        migrationsTable: 'pgmigrations',
        direction: 'up',
      });
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error('Ошибка миграции:', error.message);
  process.exitCode = 1;
});
