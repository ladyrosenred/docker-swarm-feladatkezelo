// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

function fakeRepo() {
  const tasks = [];
  let nextId = 1;
  let up = true;
  return {
    setUp(v) { up = v; },
    async ping() { if (!up) throw new Error('down'); },
    async list() { return [...tasks].reverse(); },
    async create(title) {
      const t = { id: nextId++, title, status: 'todo', created_at: new Date().toISOString() };
      tasks.push(t);
      return t;
    },
    async setStatus(id, status) {
      const t = tasks.find((x) => x.id === id);
      if (!t) return null;
      t.status = status;
      return t;
    },
    async remove(id) {
      const i = tasks.findIndex((x) => x.id === id);
      if (i < 0) return false;
      tasks.splice(i, 1);
      return true;
    },
  };
}

async function withServer(repo, fn) {
  const app = createApp({ repo, hostname: 'test-host', version: '9.9.9' });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

const json = (body) => ({
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

test('POST majd GET: a létrehozott feladat visszaolvasható', async () => {
  await withServer(fakeRepo(), async (base) => {
    const created = await fetch(`${base}/api/tasks`, { method: 'POST', ...json({ title: ' Első ' }) });
    assert.equal(created.status, 201);
    assert.equal((await created.json()).title, 'Első');

    const list = await fetch(`${base}/api/tasks`);
    assert.equal(list.status, 200);
    assert.equal(list.headers.get('x-served-by'), 'test-host');
    const tasks = await list.json();
    assert.equal(tasks.length, 1);
    assert.equal(tasks[0].title, 'Első');
  });
});

test('POST üres címmel: 400', async () => {
  await withServer(fakeRepo(), async (base) => {
    const res = await fetch(`${base}/api/tasks`, { method: 'POST', ...json({ title: '  ' }) });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'A cím kötelező.' });
  });
});

test('POST hibás JSON-nal: 400', async () => {
  await withServer(fakeRepo(), async (base) => {
    const res = await fetch(`${base}/api/tasks`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{nem json',
    });
    assert.equal(res.status, 400);
  });
});

test('PATCH: oszlopot vált; ismeretlen id 404; hibás id 400; hibás status 400', async () => {
  await withServer(fakeRepo(), async (base) => {
    const created = await (await fetch(`${base}/api/tasks`, { method: 'POST', ...json({ title: 'x' }) })).json();
    assert.equal(created.status, 'todo');

    const ok = await fetch(`${base}/api/tasks/1`, { method: 'PATCH', ...json({ status: 'doing' }) });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).status, 'doing');

    const missing = await fetch(`${base}/api/tasks/99`, { method: 'PATCH', ...json({ status: 'done' }) });
    assert.equal(missing.status, 404);

    const badId = await fetch(`${base}/api/tasks/abc`, { method: 'PATCH', ...json({ status: 'done' }) });
    assert.equal(badId.status, 400);

    const badStatus = await fetch(`${base}/api/tasks/1`, { method: 'PATCH', ...json({ status: 'kesz' }) });
    assert.equal(badStatus.status, 400);
  });
});

test('DELETE: 204, másodszorra 404', async () => {
  await withServer(fakeRepo(), async (base) => {
    await fetch(`${base}/api/tasks`, { method: 'POST', ...json({ title: 'x' }) });
    assert.equal((await fetch(`${base}/api/tasks/1`, { method: 'DELETE' })).status, 204);
    assert.equal((await fetch(`${base}/api/tasks/1`, { method: 'DELETE' })).status, 404);
  });
});

test('/health: 200, ha a DB él; 503, ha nem', async () => {
  const repo = fakeRepo();
  await withServer(repo, async (base) => {
    assert.equal((await fetch(`${base}/health`)).status, 200);
    repo.setUp(false);
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { status: 'db-unavailable' });
  });
});

test('/api/info: hostname és verzió', async () => {
  await withServer(fakeRepo(), async (base) => {
    assert.deepEqual(await (await fetch(`${base}/api/info`)).json(), { hostname: 'test-host', version: '9.9.9' });
  });
});
