// Enhanced to-do popup with due dates, priorities, inline-edit, filters, export/import, and alarms
const taskListEl = document.getElementById('taskList');
const newTaskInput = document.getElementById('newTaskInput');
const addForm = document.getElementById('addForm');
const countEl = document.getElementById('count');
const clearCompletedBtn = document.getElementById('clearCompleted');
const clearAllBtn = document.getElementById('clearAll');
const dueInput = document.getElementById('dueInput');
const prioritySelect = document.getElementById('prioritySelect');
const searchInput = document.getElementById('searchInput');
const filterButtons = document.querySelectorAll('.filter');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importFile = document.getElementById('importFile');

let tasks = [];
let currentFilter = 'all';

function saveTasks() {
  chrome.storage.local.set({ tasks });
}

function loadTasks() {
  chrome.storage.local.get(['tasks'], (res) => {
    tasks = Array.isArray(res.tasks) ? res.tasks : [];
    renderTasks();
  });
}

function formatDue(due) {
  if (!due) return '';
  const t = new Date(due);
  return t.toLocaleString();
}

function renderTasks() {
  const q = (searchInput.value || '').trim().toLowerCase();
  taskListEl.innerHTML = '';
  const filtered = tasks.filter(t => {
    if (currentFilter === 'active' && t.completed) return false;
    if (currentFilter === 'completed' && !t.completed) return false;
    if (q && !t.text.toLowerCase().includes(q)) return false;
    return true;
  });

  filtered.forEach((t, i) => {
    const li = document.createElement('li');
    li.className = 'task-item' + (t.completed ? ' completed' : '');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = !!t.completed;
    checkbox.addEventListener('change', () => {
      const idx = tasks.findIndex(x => x.id === t.id);
      if (idx === -1) return;
      tasks[idx].completed = checkbox.checked;
      // clear alarm when completed
      if (tasks[idx].completed) chrome.alarms.clear('todo_' + tasks[idx].id);
      saveTasks();
      renderTasks();
      // background will update badge via storage.onChanged
    });

    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = t.text;
    label.title = 'Click to edit';
    label.addEventListener('click', () => startInlineEdit(t.id, label));

    const meta = document.createElement('span');
    meta.className = 'task-meta';
    meta.textContent = `${t.priority || 'normal'}${t.due ? ' • ' + formatDue(t.due) : ''}`;

    const delBtn = document.createElement('button');
    delBtn.className = 'btn';
    delBtn.textContent = '✕';
    delBtn.title = 'Delete';
    delBtn.addEventListener('click', () => {
      const idx = tasks.findIndex(x => x.id === t.id);
      if (idx === -1) return;
      // clear alarm
      chrome.alarms.clear('todo_' + t.id);
      tasks.splice(idx, 1);
      saveTasks();
      renderTasks();
    });

    li.appendChild(checkbox);
    li.appendChild(label);
    li.appendChild(meta);
    li.appendChild(delBtn);

    taskListEl.appendChild(li);
  });

  countEl.textContent = `${tasks.filter(t => !t.completed).length} remaining`;
}

function startInlineEdit(taskId, labelEl) {
  const input = document.createElement('input');
  input.type = 'text';
  input.value = labelEl.textContent;
  input.className = 'inline-edit';
  labelEl.replaceWith(input);
  input.focus();
  input.select();

  function finish() {
    const v = input.value.trim();
    if (!v) {
      // delete if empty
      const idx = tasks.findIndex(x => x.id === taskId);
      if (idx !== -1) tasks.splice(idx, 1);
    } else {
      const idx = tasks.findIndex(x => x.id === taskId);
      if (idx !== -1) tasks[idx].text = v;
    }
    saveTasks();
    renderTasks();
  }

  input.addEventListener('blur', finish);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') input.blur();
    if (e.key === 'Escape') renderTasks();
  });
}

function addTaskFromForm() {
  const text = newTaskInput.value.trim();
  if (!text) return;
  const id = 't_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
  const due = dueInput.value ? new Date(dueInput.value).getTime() : null;
  const priority = prioritySelect.value || 'normal';
  const task = { id, text, completed: false, created: Date.now(), due, priority };
  tasks.unshift(task);
  saveTasks();

  // schedule alarm if due in future
  if (due && due > Date.now()) {
    chrome.alarms.create('todo_' + id, { when: due });
  }

  newTaskInput.value = '';
  dueInput.value = '';
  prioritySelect.value = 'normal';
  newTaskInput.focus();
  renderTasks();
}

addForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addTaskFromForm();
});

searchInput.addEventListener('input', () => renderTasks());

filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    filterButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

clearCompletedBtn.addEventListener('click', () => {
  tasks = tasks.filter(t => !t.completed);
  // clear all alarms for completed tasks
  saveTasks();
  renderTasks();
});

clearAllBtn.addEventListener('click', () => {
  if (!confirm('Clear all tasks?')) return;
  // clear alarms
  tasks.forEach(t => chrome.alarms.clear('todo_' + t.id));
  tasks = [];
  saveTasks();
  renderTasks();
});

// Export / Import
exportBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tasks.json';
  a.click();
  URL.revokeObjectURL(url);
});

importBtn.addEventListener('click', () => importFile.click());
importFile.addEventListener('change', (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const arr = JSON.parse(reader.result);
      if (Array.isArray(arr)) {
        // basic validation
        tasks = arr.map(t => ({ id: t.id || ('t_' + Date.now() + '_' + Math.floor(Math.random()*10000)), text: t.text || '', completed: !!t.completed, created: t.created || Date.now(), due: t.due || null, priority: t.priority || 'normal' }));
        saveTasks();
        renderTasks();
      } else alert('Imported JSON must be an array of tasks');
    } catch (err) {
      alert('Failed to import: ' + err.message);
    }
  };
  reader.readAsText(f);
  importFile.value = '';
});

// Keep popup in sync with storage if changed elsewhere
chrome.storage.onChanged.addListener((changes) => {
  if (changes.tasks) {
    tasks = Array.isArray(changes.tasks.newValue) ? changes.tasks.newValue : [];
    renderTasks();
  }
});

// initial load
loadTasks();
