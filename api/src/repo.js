// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const COLUMNS = 'id, title, status, created_at';

function createRepo(pool) {
  return {
    async ping() {
      await pool.query('SELECT 1');
    },
    async list() {
      const r = await pool.query(`SELECT ${COLUMNS} FROM tasks ORDER BY id DESC`);
      return r.rows;
    },
    async create(title) {
      const r = await pool.query(`INSERT INTO tasks (title) VALUES ($1) RETURNING ${COLUMNS}`, [title]);
      return r.rows[0];
    },
    async setStatus(id, status) {
      const r = await pool.query(`UPDATE tasks SET status = $2 WHERE id = $1 RETURNING ${COLUMNS}`, [id, status]);
      return r.rows[0] || null;
    },
    async remove(id) {
      const r = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);
      return r.rowCount > 0;
    },
  };
}

module.exports = { createRepo };
