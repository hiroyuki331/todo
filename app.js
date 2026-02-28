// ========== State ==========
const STORAGE_KEY = 'todo-app-v1';
const THEME_KEY   = 'todo-theme';

let state = {
  todos: [],
  filter: 'all',   // 'all' | 'active' | 'completed'
  search: '',
  editingId: null,
};

// ========== Persistence ==========
function loadTodos() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
}

// ========== ID Generator ==========
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ========== CRUD ==========
function addTodo(title, priority, dueDate) {
  const trimmed = title.trim();
  if (!trimmed) return false;
  state.todos.unshift({
    id: uid(),
    title: trimmed,
    completed: false,
    priority,
    dueDate,
    createdAt: new Date().toISOString(),
  });
  saveTodos();
  return true;
}

function toggleTodo(id) {
  const todo = state.todos.find(t => t.id === id);
  if (todo) {
    todo.completed = !todo.completed;
    saveTodos();
  }
}

function deleteTodo(id) {
  const el = document.querySelector(`[data-id="${id}"]`);
  if (el) {
    el.classList.add('removing');
    el.addEventListener('animationend', () => {
      state.todos = state.todos.filter(t => t.id !== id);
      saveTodos();
      render();
    }, { once: true });
  } else {
    state.todos = state.todos.filter(t => t.id !== id);
    saveTodos();
    render();
  }
}

function updateTodo(id, title, priority, dueDate) {
  const trimmed = title.trim();
  if (!trimmed) return false;
  const todo = state.todos.find(t => t.id === id);
  if (todo) {
    todo.title    = trimmed;
    todo.priority = priority;
    todo.dueDate  = dueDate;
    saveTodos();
  }
  return true;
}

function clearCompleted() {
  state.todos = state.todos.filter(t => !t.completed);
  saveTodos();
  render();
}

// ========== Filter ==========
function filteredTodos() {
  return state.todos.filter(todo => {
    const matchesFilter =
      state.filter === 'all' ||
      (state.filter === 'active'    && !todo.completed) ||
      (state.filter === 'completed' &&  todo.completed);

    const matchesSearch = !state.search ||
      todo.title.toLowerCase().includes(state.search.toLowerCase());

    return matchesFilter && matchesSearch;
  });
}

// ========== Date Helpers ==========
function formatDate(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-');
  return `${parseInt(m)}/${parseInt(d)}`;
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(dateStr) < today;
}

// ========== Render ==========
function render() {
  const list    = document.getElementById('todo-list');
  const empty   = document.getElementById('empty-state');
  const emptyMsg = document.getElementById('empty-message');

  const visible = filteredTodos();

  // Stats
  const total    = state.todos.length;
  const done     = state.todos.filter(t => t.completed).length;
  const active   = total - done;

  document.getElementById('stat-total').textContent  = total;
  document.getElementById('stat-active').textContent = active;
  document.getElementById('stat-done').textContent   = done;

  const clearBtn = document.getElementById('clear-completed');
  clearBtn.style.display = done > 0 ? 'inline-block' : 'none';

  // Empty state
  if (visible.length === 0) {
    list.innerHTML = '';
    empty.style.display = 'flex';
    emptyMsg.textContent = state.search
      ? '検索結果が見つかりません'
      : state.filter === 'completed'
        ? '完了タスクはありません'
        : state.filter === 'active'
          ? 'すべてのタスクが完了しています!'
          : 'タスクがありません。追加してみましょう!';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = visible.map(renderItem).join('');
}

function renderItem(todo) {
  const dueFmt  = formatDate(todo.dueDate);
  const overdue = !todo.completed && isOverdue(todo.dueDate);

  const dueBadge = dueFmt
    ? `<span class="todo-due${overdue ? ' overdue' : ''}">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
        ${dueFmt}${overdue ? ' 期限超過' : ''}
      </span>`
    : '';

  const priorityLabel = { high: '高', medium: '中', low: '低' }[todo.priority] ?? '中';

  return `
    <li class="todo-item${todo.completed ? ' completed' : ''}" data-id="${todo.id}">
      <div class="priority-bar ${todo.priority}"></div>
      <div class="todo-checkbox${todo.completed ? ' checked' : ''}"
           role="checkbox"
           aria-checked="${todo.completed}"
           tabindex="0"
           data-action="toggle"
           data-id="${todo.id}"
           aria-label="${todo.completed ? '未完了に戻す' : '完了にする'}">
      </div>
      <div class="todo-content">
        <div class="todo-title">${escapeHtml(todo.title)}</div>
        <div class="todo-meta">
          <span class="priority-badge ${todo.priority}">${priorityLabel}</span>
          ${dueBadge}
        </div>
      </div>
      <div class="todo-actions">
        <button class="btn-icon" data-action="edit" data-id="${todo.id}" aria-label="編集" title="編集">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
        </button>
        <button class="btn-icon" data-action="delete" data-id="${todo.id}" aria-label="削除" title="削除" style="color: var(--danger)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
            <path d="M10 11v6"></path>
            <path d="M14 11v6"></path>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
          </svg>
        </button>
      </div>
    </li>`;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ========== Modal ==========
function openEditModal(id) {
  const todo = state.todos.find(t => t.id === id);
  if (!todo) return;

  state.editingId = id;
  document.getElementById('edit-input').value      = todo.title;
  document.getElementById('edit-priority').value   = todo.priority;
  document.getElementById('edit-due-date').value   = todo.dueDate ?? '';

  const overlay = document.getElementById('modal-overlay');
  overlay.style.display = 'flex';
  document.getElementById('edit-input').focus();
}

function closeModal() {
  document.getElementById('modal-overlay').style.display = 'none';
  state.editingId = null;
}

function saveEdit() {
  if (!state.editingId) return;
  const title    = document.getElementById('edit-input').value;
  const priority = document.getElementById('edit-priority').value;
  const dueDate  = document.getElementById('edit-due-date').value;
  if (updateTodo(state.editingId, title, priority, dueDate)) {
    closeModal();
    render();
  }
}

// ========== Theme ==========
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved ?? (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next    = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(THEME_KEY, next);
}

// ========== Event Handlers ==========
function onAddClick() {
  const input    = document.getElementById('todo-input');
  const priority = document.getElementById('priority-select').value;
  const dueDate  = document.getElementById('due-date').value;

  if (addTodo(input.value, priority, dueDate)) {
    input.value = '';
    document.getElementById('due-date').value = '';
    render();
    input.focus();
  } else {
    input.classList.add('shake');
    input.addEventListener('animationend', () => input.classList.remove('shake'), { once: true });
  }
}

function onListClick(e) {
  const el     = e.target.closest('[data-action]');
  if (!el) return;
  const { action, id } = el.dataset;

  if (action === 'toggle') {
    toggleTodo(id);
    render();
  } else if (action === 'edit') {
    openEditModal(id);
  } else if (action === 'delete') {
    deleteTodo(id);
  }
}

function onListKeydown(e) {
  const el = e.target.closest('[data-action="toggle"]');
  if (el && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    toggleTodo(el.dataset.id);
    render();
  }
}

// ========== Init ==========
function init() {
  initTheme();
  state.todos = loadTodos();
  render();

  // Theme toggle
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

  // Add
  document.getElementById('add-btn').addEventListener('click', onAddClick);
  let skipNextEnterAdd = false;
  const todoInput = document.getElementById('todo-input');
  todoInput.addEventListener('compositionstart', () => { skipNextEnterAdd = false; });
  todoInput.addEventListener('compositionend',   () => { skipNextEnterAdd = true; });
  todoInput.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (skipNextEnterAdd) { skipNextEnterAdd = false; return; }
    onAddClick();
  });

  // List events (event delegation)
  const list = document.getElementById('todo-list');
  list.addEventListener('click',   onListClick);
  list.addEventListener('keydown', onListKeydown);

  // Filter tabs
  document.querySelectorAll('.filter-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filter = btn.dataset.filter;
      render();
    });
  });

  // Search
  document.getElementById('search-input').addEventListener('input', e => {
    state.search = e.target.value;
    render();
  });

  // Clear completed
  document.getElementById('clear-completed').addEventListener('click', clearCompleted);

  // Modal
  document.getElementById('modal-close').addEventListener('click',   closeModal);
  document.getElementById('modal-cancel').addEventListener('click',  closeModal);
  document.getElementById('modal-save').addEventListener('click',    saveEdit);
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });
  let skipNextEnterEdit = false;
  const editInput = document.getElementById('edit-input');
  editInput.addEventListener('compositionstart', () => { skipNextEnterEdit = false; });
  editInput.addEventListener('compositionend',   () => { skipNextEnterEdit = true; });
  editInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key !== 'Enter' || e.isComposing) return;
    if (skipNextEnterEdit) { skipNextEnterEdit = false; return; }
    saveEdit();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
}

init();
