// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateTitle, validateStatus, parseId, STATUSES } = require('../src/validate');

test('validateTitle: trimmeli és elfogadja az érvényes címet', () => {
  assert.deepEqual(validateTitle('  Bevásárlás  '), { ok: true, value: 'Bevásárlás' });
});

test('validateTitle: elutasítja az üres, csak szóközös és nem szöveges értéket', () => {
  for (const bad of ['', '   ', undefined, null, 42, {}]) {
    const r = validateTitle(bad);
    assert.equal(r.ok, false);
    assert.equal(r.error, 'A cím kötelező.');
  }
});

test('validateTitle: legfeljebb 200 karakter', () => {
  assert.equal(validateTitle('a'.repeat(200)).ok, true);
  assert.deepEqual(validateTitle('a'.repeat(201)), {
    ok: false,
    error: 'A cím legfeljebb 200 karakter lehet.',
  });
});

test('validateStatus: csak todo, doing vagy done', () => {
  assert.deepEqual(STATUSES, ['todo', 'doing', 'done']);
  for (const s of STATUSES) assert.deepEqual(validateStatus(s), { ok: true, value: s });
  for (const bad of ['DONE', 'kesz', '', true, 1, null, undefined]) {
    assert.deepEqual(validateStatus(bad), {
      ok: false,
      error: 'A status értéke todo, doing vagy done lehet.',
    });
  }
});

test('parseId: pozitív egész vagy null', () => {
  assert.equal(parseId('1'), 1);
  assert.equal(parseId('2147483647'), 2147483647);
  for (const bad of ['0', '-1', '1.5', 'abc', '', '01', '2147483648', undefined]) {
    assert.equal(parseId(bad), null, `várt null: ${bad}`);
  }
});
