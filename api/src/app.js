// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const express = require('express');
const { validateTitle, validateStatus, parseId } = require('./validate');

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

function createApp({ repo, hostname, version }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Served-By', hostname);
    next();
  });
  app.use(express.json({ limit: '10kb' }));

  app.get('/health', async (req, res) => {
    try {
      await repo.ping();
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'db-unavailable' });
    }
  });

  app.get('/api/info', (req, res) => res.json({ hostname, version }));

  app.get('/api/tasks', wrap(async (req, res) => {
    res.json(await repo.list());
  }));

  app.post('/api/tasks', wrap(async (req, res) => {
    const title = validateTitle(req.body && req.body.title);
    if (!title.ok) return res.status(400).json({ error: title.error });
    res.status(201).json(await repo.create(title.value));
  }));

  app.patch('/api/tasks/:id', wrap(async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Érvénytelen azonosító.' });
    const status = validateStatus(req.body && req.body.status);
    if (!status.ok) return res.status(400).json({ error: status.error });
    const task = await repo.setStatus(id, status.value);
    if (!task) return res.status(404).json({ error: 'Nincs ilyen feladat.' });
    res.json(task);
  }));

  app.delete('/api/tasks/:id', wrap(async (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Érvénytelen azonosító.' });
    const removed = await repo.remove(id);
    if (!removed) return res.status(404).json({ error: 'Nincs ilyen feladat.' });
    res.status(204).end();
  }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Hibás JSON.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Belső hiba.' });
  });

  return app;
}

module.exports = { createApp };
