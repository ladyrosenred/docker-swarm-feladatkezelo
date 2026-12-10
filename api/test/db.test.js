// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { waitForDb } = require('../src/db');

function flakyPool(failures) {
  let calls = 0;
  return {
    get calls() { return calls; },
    async query() {
      calls += 1;
      if (calls <= failures) throw new Error('ECONNREFUSED');
      return { rows: [{ '?column?': 1 }] };
    },
  };
}

test('waitForDb: addig próbálkozik, amíg a DB elérhető nem lesz', async () => {
  const pool = flakyPool(2);
  await waitForDb(pool, { retries: 5, delayMs: 1 });
  assert.equal(pool.calls, 3);
});

test('waitForDb: a próbálkozások elfogyása után dob', async () => {
  const pool = flakyPool(10);
  await assert.rejects(waitForDb(pool, { retries: 3, delayMs: 1 }), /ECONNREFUSED/);
  assert.equal(pool.calls, 3);
});
