// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const MAX_TITLE = 200;
const MAX_INT = 2147483647;

function validateTitle(input) {
  if (typeof input !== 'string' || input.trim().length === 0) {
    return { ok: false, error: 'A cím kötelező.' };
  }
  const value = input.trim();
  if (value.length > MAX_TITLE) {
    return { ok: false, error: `A cím legfeljebb ${MAX_TITLE} karakter lehet.` };
  }
  return { ok: true, value };
}

const STATUSES = ['todo', 'doing', 'done'];

function validateStatus(input) {
  if (!STATUSES.includes(input)) {
    return { ok: false, error: 'A status értéke todo, doing vagy done lehet.' };
  }
  return { ok: true, value: input };
}

function parseId(input) {
  const s = String(input);
  if (!/^[1-9]\d{0,9}$/.test(s)) return null;
  const n = Number(s);
  return n <= MAX_INT ? n : null;
}

module.exports = { validateTitle, validateStatus, parseId, STATUSES };
