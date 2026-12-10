// [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
// specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08.

const STATUSES = ['todo', 'doing', 'done'];

const formEl = document.getElementById('new-task');
const titleEl = document.getElementById('title');
const errorEl = document.getElementById('error');
const webHostEl = document.getElementById('web-host');
const servedByEl = document.getElementById('served-by');
const columns = Object.fromEntries(
  STATUSES.map((s) => [s, document.querySelector(`.column[data-status="${s}"]`)]),
);
let tasksById = new Map();

async function api(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  webHostEl.textContent = res.headers.get('X-Web-Host') || '?';
  servedByEl.textContent = res.headers.get('X-Served-By') || '?';
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Hiba (${res.status})`);
  return data;
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

async function run(action) {
  try {
    showError('');
    await action();
    await load();
  } catch (err) {
    showError(err.message);
  }
}

const moveTo = (task, status) =>
  run(() => api(`/tasks/${task.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }));

function iconButton(label, symbol, onClick, extraClass = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `icon ${extraClass}`.trim();
  b.textContent = symbol;
  b.title = label;
  b.setAttribute('aria-label', label);
  b.addEventListener('click', onClick);
  return b;
}

function renderCard(task) {
  const i = STATUSES.indexOf(task.status);
  const card = document.createElement('article');
  card.className = 'card';
  card.draggable = true;
  card.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', String(task.id)));

  const title = document.createElement('p');
  title.className = 'title';
  title.textContent = task.title;

  const actions = document.createElement('div');
  actions.className = 'actions';
  if (i > 0) actions.append(iconButton('Vissza', '←', () => moveTo(task, STATUSES[i - 1])));
  if (i < STATUSES.length - 1) actions.append(iconButton('Tovább', '→', () => moveTo(task, STATUSES[i + 1])));
  const spacer = document.createElement('span');
  spacer.className = 'spacer';
  actions.append(spacer, iconButton('Törlés', '✕',
    () => run(() => api(`/tasks/${task.id}`, { method: 'DELETE' })), 'danger'));

  card.append(title, actions);
  return card;
}

async function load() {
  const tasks = await api('/tasks');
  tasksById = new Map(tasks.map((t) => [t.id, t]));
  for (const s of STATUSES) {
    const list = tasks.filter((t) => t.status === s);
    columns[s].querySelector('.cards').replaceChildren(...list.map(renderCard));
    document.getElementById(`count-${s}`).textContent = list.length;
  }
}

for (const s of STATUSES) {
  const col = columns[s];
  col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('over'); });
  col.addEventListener('dragleave', () => col.classList.remove('over'));
  col.addEventListener('drop', (e) => {
    e.preventDefault();
    col.classList.remove('over');
    const task = tasksById.get(Number(e.dataTransfer.getData('text/plain')));
    if (task && task.status !== s) moveTo(task, s);
  });
}

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = titleEl.value;
  run(async () => {
    await api('/tasks', { method: 'POST', body: JSON.stringify({ title }) });
    titleEl.value = '';
  });
});

document.getElementById('refresh').addEventListener('click', () => run(async () => {}));
run(async () => {});
