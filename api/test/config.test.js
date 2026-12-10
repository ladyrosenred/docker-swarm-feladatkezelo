// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig } = require('../src/config');

test('loadConfig: a secret fájlból olvassa a jelszót és levágja a sortörést', () => {
  const cfg = loadConfig(
    { DB_PASSWORD_FILE: '/run/secrets/db_password', APP_VERSION: '1.0.0' },
    (path) => { assert.equal(path, '/run/secrets/db_password'); return 'titok\n'; },
  );
  assert.deepEqual(cfg, {
    db: { host: 'db', port: 5432, user: 'app', database: 'feladatok', password: 'titok' },
    port: 3000,
    version: '1.0.0',
  });
});

test('loadConfig: környezeti változók felülírják az alapértékeket', () => {
  const cfg = loadConfig(
    { DB_PASSWORD: 'x', DB_HOST: 'h', DB_PORT: '6543', DB_USER: 'u', DB_NAME: 'n', PORT: '8080' },
    () => { throw new Error('nem hívható'); },
  );
  assert.equal(cfg.db.host, 'h');
  assert.equal(cfg.db.port, 6543);
  assert.equal(cfg.db.user, 'u');
  assert.equal(cfg.db.database, 'n');
  assert.equal(cfg.port, 8080);
  assert.equal(cfg.version, 'dev');
});

test('loadConfig: jelszó nélkül hibát dob', () => {
  assert.throws(() => loadConfig({}, () => ''), /DB_PASSWORD_FILE vagy DB_PASSWORD szükséges/);
});
