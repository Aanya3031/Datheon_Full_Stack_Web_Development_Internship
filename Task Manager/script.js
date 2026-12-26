const $ = s => document.querySelector(s);
const KEY = 'tasks';
const COLUMNS = { todo: 'To Do', progress: 'In Progress', done: 'Done' };
let tasks = loadFromLocalStorage();
let filter = 'all', category = 'All', editId = null, dragId = null;

function loadFromLocalStorage() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || [];
    // Also upgrades tasks saved by the earlier list version
    return saved.map(t => ({ ...t, status: t.status || (t.done ? 'done' : 'todo') }));
  } catch { return []; }
}
function saveToLocalStorage() {
  try { localStorage.setItem(KEY, JSON.stringify(tasks)); }
  catch { alert('Could not save. Browser storage is unavailable.'); }
}
function update() { saveToLocalStorage(); render(); }

function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
function button(text, onclick, className) {
  const b = el('button', className, text);
  b.type = 'button';
  b.onclick = onclick;
  return b;
}

function render() {
  const q = $('#search').value.trim().toLowerCase();
  const shown = tasks.filter(t =>
    (filter === 'all' || (t.status === 'done') === (filter === 'completed')) &&
    (category === 'All' || t.category === category) &&
    t.title.toLowerCase().includes(q));
  const keys = Object.keys(COLUMNS).filter(k =>
    filter === 'all' || (k === 'done') === (filter === 'completed'));

  $('#board').replaceChildren(...keys.map(key => column(key, shown.filter(t => t.status === key))));
  const done = tasks.filter(t => t.status === 'done').length;
  $('#stats').textContent = `${done} of ${tasks.length} completed`;
  $('#progress').value = tasks.length ? done / tasks.length : 0;
}

function column(status, list) {
  const col = el('section', 'column');
  col.append(el('h2', '', `${COLUMNS[status]} (${list.length})`), ...list.map(card),
    button('+ Add task', () => { resetForm(); $('#status').value = status; $('#title').focus(); }, 'add'));
  col.ondragover = e => { e.preventDefault(); col.classList.add('over'); };
  col.ondragleave = () => col.classList.remove('over');
  col.ondrop = e => {
    e.preventDefault();
    const from = tasks.findIndex(t => t.id === dragId);
    if (from < 0) return;
    const targetId = e.target.closest('.card')?.dataset.id;
    if (targetId === dragId) return render();
    const to = tasks.findIndex(t => t.id === targetId);
    const [moved] = tasks.splice(from, 1);
    moved.status = status;
    tasks.splice(to < 0 ? tasks.length : to, 0, moved);
    update();
  };
  return col;
}

function card(task) {
  const node = el('article', 'card');
  node.dataset.id = task.id;
  node.draggable = true;
  const done = task.status === 'done';
  if (done) node.classList.add('done');
  else if (task.due && task.due < today()) node.classList.add('overdue');

  const top = el('div', 'row');
  top.append(el('span', 'due', task.due ? `Due ${task.due}` : 'No due date'), el('span', 'tag', task.category));

  const check = el('label');
  const box = el('input');
  box.type = 'checkbox';
  box.checked = done;
  box.onchange = () => {
    task.status = box.checked ? 'done' : 'todo';
    saveToLocalStorage();
    node.classList.add('pop');
    setTimeout(render, 300);
  };
  check.append(box, ' Complete');

  const move = el('select');
  move.ariaLabel = 'Move task';
  for (const [value, name] of Object.entries(COLUMNS)) move.add(new Option(name, value));
  move.value = task.status;
  move.onchange = () => { task.status = move.value; update(); };

  const actions = el('div', 'row');
  actions.append(check, move,
    button('Edit', () => {
      editId = task.id;
      for (const id of ['title', 'category', 'due', 'status']) $('#' + id).value = task[id];
      $('#save').textContent = 'Save changes';
      $('#cancel').hidden = false;
      $('#title').focus();
    }),
    button('Delete', () => {
      if (!confirm('Delete this task?')) return;
      tasks = tasks.filter(t => t.id !== task.id);
      if (editId === task.id) resetForm();
      update();
    }));

  node.ondragstart = e => { dragId = task.id; e.dataTransfer.setData('text/plain', task.id); node.classList.add('dragging'); };
  node.ondragend = () => node.classList.remove('dragging');
  node.append(top, el('h3', '', task.title), actions);
  return node;
}

function resetForm() {
  editId = null;
  $('#form').reset();
  $('#save').textContent = 'Add task';
  $('#cancel').hidden = true;
}

$('#form').onsubmit = e => {
  e.preventDefault();
  const data = {};
  for (const id of ['title', 'category', 'due', 'status']) data[id] = $('#' + id).value.trim();
  if (!data.title) return;
  const existing = tasks.find(t => t.id === editId);
  if (existing) Object.assign(existing, data);
  else tasks.push({ id: Date.now().toString(), ...data });
  resetForm();
  update();
};

$('#cancel').onclick = resetForm;
$('#search').oninput = render;

function choose(container, key, apply) {
  $(container).onclick = e => {
    const value = e.target.dataset[key];
    if (!value) return;
    apply(value);
    document.querySelectorAll(container + ' button').forEach(b => b.classList.toggle('active', b === e.target));
    render();
  };
}
choose('#filters', 'filter', v => filter = v);
choose('#categories', 'category', v => category = v);

render();