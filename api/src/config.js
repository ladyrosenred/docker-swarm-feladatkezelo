// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

function loadConfig(env, readFile) {
  let password = env.DB_PASSWORD;
  if (env.DB_PASSWORD_FILE) {
    password = String(readFile(env.DB_PASSWORD_FILE, 'utf8')).trim();
  }
  if (!password) {
    throw new Error('DB_PASSWORD_FILE vagy DB_PASSWORD szükséges.');
  }
  return {
    db: {
      host: env.DB_HOST || 'db',
      port: Number(env.DB_PORT || 5432),
      user: env.DB_USER || 'app',
      database: env.DB_NAME || 'feladatok',
      password,
    },
    port: Number(env.PORT || 3000),
    version: env.APP_VERSION || 'dev',
  };
}

module.exports = { loadConfig };
