// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const { Pool } = require('pg');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'doing', 'done')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;

function createPool(dbConfig) {
  return new Pool({ ...dbConfig, max: 5, connectionTimeoutMillis: 3000 });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDb(pool, { retries = 30, delayMs = 2000 } = {}) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      console.log(`Az adatbázis nem érhető el (${attempt}/${retries}): ${err.message}`);
      if (attempt === retries) throw err;
      await sleep(delayMs);
    }
  }
}

async function initSchema(pool) {
  await pool.query(SCHEMA);
}

module.exports = { createPool, waitForDb, initSchema };
