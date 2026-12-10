// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const fs = require('fs');
const os = require('os');
const { loadConfig } = require('./config');
const { createPool, waitForDb, initSchema } = require('./db');
const { createRepo } = require('./repo');
const { createApp } = require('./app');

async function main() {
  const config = loadConfig(process.env, fs.readFileSync);
  const pool = createPool(config.db);
  await waitForDb(pool);
  await initSchema(pool);

  const app = createApp({ repo: createRepo(pool), hostname: os.hostname(), version: config.version });
  const server = app.listen(config.port, () => {
    console.log(`API fut: port ${config.port}, verzió ${config.version}, host ${os.hostname()}`);
  });

  const shutdown = () => {
    console.log('Leállítás…');
    server.close(() => pool.end().then(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('Indítási hiba:', err);
  process.exit(1);
});
