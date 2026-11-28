// Vistula Task Manager Extended Application Logic

let appConfig = null;
let editingTaskId = null;
let tasksCache = [];
let categoriesCache = [];

// DOM Elements
const categoryForm = document.getElementById('category-form');
const categoryNameInput = document.getElementById('category-name');
const categoryListEl = document.getElementById('category-list');
const categoryCountEl = document.getElementById('category-count');

const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskCategorySelect = document.getElementById('task-category');
const taskDescriptionInput = document.getElementById('task-description');
const taskSubmitBtn = document.getElementById('task-submit');
const taskCancelBtn = document.getElementById('task-cancel');
const formHeading = document.getElementById('form-heading');

const filterCategorySelect = document.getElementById('filter-category');
const filterStatusSelect = document.getElementById('filter-status');
const clearFiltersBtn = document.getElementById('clear-filters-btn');
const refreshBtn = document.getElementById('refresh-tasks-btn');

const taskListContainer = document.getElementById('task-list');
const statusMessageEl = document.getElementById('status-message');

/**
 * Display a status notification banner to the user.
 */
function showStatus(message, type = 'info', duration = 4000) {
  if (!statusMessageEl) return;

  statusMessageEl.textContent = message;
  statusMessageEl.className = `status-message visible status-${type}`;

  if (statusMessageEl._timeout) {
    clearTimeout(statusMessageEl._timeout);
  }

  if (duration > 0) {
    statusMessageEl._timeout = setTimeout(() => {
      statusMessageEl.className = 'status-message';
      statusMessageEl.textContent = '';
    }, duration);
  }
}

/**
 * Escape HTML special characters to prevent XSS.
 */
function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

/**
 * Load public Supabase configuration from config.json.
 */
async function loadConfig() {
  try {
    const response = await fetch('./config.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Failed to load config.json (HTTP ${response.status})`);
    }
    const config = await response.json();

    if (!config.supabaseUrl || !config.supabasePublishableKey) {
      throw new Error('config.json is missing required fields (supabaseUrl or supabasePublishableKey).');
    }

    if (
      config.supabaseUrl.includes('YOUR_PROJECT_ID') ||
      config.supabasePublishableKey.includes('YOUR_SUPABASE_ANON_KEY')
    ) {
      showStatus(
        'Welcome! Please replace the placeholder credentials in config.json with your new Supabase Project URL and Publishable/Anon Key.',
        'info',
        0
      );
      return null;
    }

    appConfig = {
      ...config,
      tasksTable: config.tasksTable || config.tableName || 'tasks',
      categoriesTable: config.categoriesTable || 'categories'
    };
    return appConfig;
  } catch (error) {
    console.error('Configuration error:', error);
    showStatus(`Configuration error: ${error.message}`, 'error', 0);
    return null;
  }
}

/**
 * Build the REST API endpoint URL for a table.
 */
function getTableEndpoint(tableName) {
  const base = appConfig.supabaseUrl.replace(/\/+$/, '');
  return `${base}/rest/v1/${encodeURIComponent(tableName)}`;
}

/**
 * Build standard Supabase REST API request headers.
 */
function getHeaders(preferRepresentation = false) {
  const headers = {
    apikey: appConfig.supabasePublishableKey,
    Authorization: `Bearer ${appConfig.supabasePublishableKey}`,
    'Content-Type': 'application/json'
  };

  if (preferRepresentation) {
    headers.Prefer = 'return=representation';
  }

  return headers;
}

/**
 * Shared fetch wrapper for Supabase REST API calls.
 */
async function apiRequest(endpoint, options = {}) {
  const response = await fetch(endpoint, options);
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errText}`);
  }
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

/**
 * Retrieve all categories: GET /categories?select=*
 */
async function fetchCategories() {
  if (!appConfig) return;

  try {
    const endpoint = `${getTableEndpoint(appConfig.categoriesTable)}?select=*&order=id.asc`;
    const categories = await apiRequest(endpoint, {
      method: 'GET',
      headers: getHeaders()
    });

    categoriesCache = Array.isArray(categories) ? categories : [];
    renderCategories(categoriesCache);
    populateCategorySelects(categoriesCache);
  } catch (error) {
    console.error('Fetch categories error:', error);
    showStatus(`Error loading categories: ${error.message}`, 'error');
  }
}

/**
 * Create a new category: POST /categories
 */
async function createCategory(name) {
  if (!appConfig) {
    showStatus('Please configure Supabase credentials in config.json first.', 'error');
    return;
  }

  const trimmedName = name.trim();
  if (!trimmedName) {
    showStatus('Category name is required.', 'error');
    return;
  }

  showStatus('Creating category...', 'info', 2000);

  try {
    const endpoint = getTableEndpoint(appConfig.categoriesTable);
    await apiRequest(endpoint, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ name: trimmedName })
    });

    categoryForm.reset();
    showStatus(`Category "${trimmedName}" created.`, 'success');
    await fetchCategories();
    renderTaskList(tasksCache);
  } catch (error) {
    console.error('Create category error:', error);
    showStatus(`Failed to create category: ${error.message}`, 'error');
  }
}

/**
 * Render available categories as pills and update count badge.
 */
function renderCategories(categories) {
  if (categoryCountEl) {
    categoryCountEl.textContent = String(categories.length);
  }
  if (!categoryListEl) return;

  if (!categories || categories.length === 0) {
    categoryListEl.innerHTML = '<span class="category-empty">No categories yet. Add one above!</span>';
    return;
  }

  categoryListEl.innerHTML = categories
    .map(
      (cat) => `
        <span class="category-pill">
          <span>${escapeHtml(cat.name)}</span>
          <span class="category-pill-id">#${escapeHtml(cat.id)}</span>
        </span>
      `
    )
    .join('');
}

/**
 * Populate both the task form category dropdown and the filter category dropdown.
 */
function populateCategorySelects(categories) {
  const prevTaskCat = taskCategorySelect ? taskCategorySelect.value : '';
  const prevFilterCat = filterCategorySelect ? filterCategorySelect.value : 'all';

  if (taskCategorySelect) {
    if (categories.length === 0) {
      taskCategorySelect.innerHTML = '<option value="">-- Create a category first --</option>';
    } else {
      const optionsHtml = categories
        .map((cat) => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`)
        .join('');
      taskCategorySelect.innerHTML = `<option value="">-- Select category --</option>${optionsHtml}`;

      if (prevTaskCat && categories.some((c) => String(c.id) === String(prevTaskCat))) {
        taskCategorySelect.value = prevTaskCat;
      } else if (editingTaskId === null) {
        taskCategorySelect.value = String(categories[0].id);
      }
    }
  }

  if (filterCategorySelect) {
    const filterOptionsHtml = categories
      .map((cat) => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`)
      .join('');
    filterCategorySelect.innerHTML = `<option value="all">All Categories</option>${filterOptionsHtml}`;

    if (prevFilterCat !== 'all' && categories.some((c) => String(c.id) === String(prevFilterCat))) {
      filterCategorySelect.value = prevFilterCat;
    } else {
      filterCategorySelect.value = 'all';
    }
  }
}

/**
 * Build the Supabase REST API URL for fetching tasks with optional filters:
 * - GET /tasks?select=*,categories(name)
 * - GET /tasks?category_id=eq.<id>
 * - GET /tasks?completed=eq.false (or eq.true)
 */
function buildTasksQueryUrl() {
  const baseEndpoint = getTableEndpoint(appConfig.tasksTable);
  const queryParts = ['select=*,categories(name)', 'order=id.asc'];

  const selectedCategory = filterCategorySelect ? filterCategorySelect.value : 'all';
  const selectedStatus = filterStatusSelect ? filterStatusSelect.value : 'all';

  if (selectedCategory && selectedCategory !== 'all') {
    queryParts.push(`category_id=eq.${encodeURIComponent(selectedCategory)}`);
  }

  if (selectedStatus === 'incomplete') {
    queryParts.push('completed=eq.false');
  } else if (selectedStatus === 'completed') {
    queryParts.push('completed=eq.true');
  }

  return `${baseEndpoint}?${queryParts.join('&')}`;
}

/**
 * Fetch tasks (with joined category names and active filters) from Supabase REST API.
 */
async function fetchTasks() {
  if (!appConfig) return;

  try {
    const endpoint = buildTasksQueryUrl();
    const tasks = await apiRequest(endpoint, {
      method: 'GET',
      headers: getHeaders()
    });

    tasksCache = Array.isArray(tasks) ? tasks : [];
    renderTaskList(tasksCache);
  } catch (error) {
    console.error('Fetch tasks error:', error);
    showStatus(`Error loading tasks: ${error.message}`, 'error');
  }
}

/**
 * Build <option> markup for inline category reassignment on a task card.
 */
function buildCategoryOptionsHtml(selectedCategoryId) {
  if (!categoriesCache.length) {
    return '<option value="">No categories</option>';
  }
  return categoriesCache
    .map((cat) => {
      const selected = String(cat.id) === String(selectedCategoryId) ? 'selected' : '';
      return `<option value="${cat.id}" ${selected}>${escapeHtml(cat.name)}</option>`;
    })
    .join('');
}

/**
 * Render tasks into #task-list.
 */
function renderTaskList(tasks) {
  if (!taskListContainer) return;

  taskListContainer.innerHTML = '';

  if (!tasks || tasks.length === 0) {
    taskListContainer.innerHTML = `
      <li class="empty-state">
        <p>No tasks match the current selection.</p>
      </li>
    `;
    return;
  }

  tasks.forEach((task) => {
    const li = document.createElement('li');
    const isCompleted = Boolean(task.completed);
    li.className = `task-item ${isCompleted ? 'is-completed' : ''}`;
    li.setAttribute('data-id', task.id);

    const statusText = isCompleted ? 'Completed' : 'Incomplete';
    const toggleButtonText = isCompleted ? 'Mark Incomplete' : 'Mark Complete';
    const categoryName = task.categories && task.categories.name ? task.categories.name : 'Uncategorized';

    li.innerHTML = `
      <div class="task-info">
        <div class="task-header-row">
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
          <div class="task-badges">
            <span class="task-category-badge">${escapeHtml(categoryName)}</span>
            <span class="task-status ${isCompleted ? 'status-completed' : 'status-incomplete'}">${statusText}</span>
          </div>
        </div>
        <p class="task-description">${escapeHtml(task.description || '(No description)')}</p>
      </div>
      <div class="task-actions">
        <select class="task-category-select" data-id="${task.id}" aria-label="Change task category">
          ${buildCategoryOptionsHtml(task.category_id)}
        </select>
        <button type="button" class="btn-action toggle-task" data-id="${task.id}" aria-label="Toggle status">
          ${toggleButtonText}
        </button>
        <button type="button" class="btn-action edit-task" data-id="${task.id}" aria-label="Edit task">
          Edit
        </button>
        <button type="button" class="btn-action delete-task" data-id="${task.id}" aria-label="Delete task">
          Delete
        </button>
      </div>
    `;

    taskListContainer.appendChild(li);
  });
}

/**
 * Create a new task via POST /tasks.
 */
async function createTask(title, description, categoryId) {
  if (!appConfig) {
    showStatus('Please configure Supabase credentials in config.json first.', 'error');
    return;
  }

  showStatus('Adding task...', 'info', 2000);

  try {
    const endpoint = getTableEndpoint(appConfig.tasksTable);
    const payload = {
      title: title.trim(),
      description: description ? description.trim() : null,
      completed: false,
      category_id: Number(categoryId)
    };

    await apiRequest(endpoint, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload)
    });

    showStatus('Task created successfully!', 'success');
    resetForm();
    await fetchTasks();
  } catch (error) {
    console.error('Create task error:', error);
    showStatus(`Failed to add task: ${error.message}`, 'error');
  }
}

/**
 * Update a task via PATCH /tasks?id=eq.<id>.
 * Supports updating title, description, category_id, and/or completed.
 */
async function patchTask(id, updates, successMessage) {
  if (!appConfig) return;

  try {
    const endpoint = `${getTableEndpoint(appConfig.tasksTable)}?id=eq.${encodeURIComponent(id)}`;
    await apiRequest(endpoint, {
      method: 'PATCH',
      headers: getHeaders(true),
      body: JSON.stringify(updates)
    });

    showStatus(successMessage, 'success');
    await fetchTasks();
  } catch (error) {
    console.error('Patch task error:', error);
    showStatus(`Failed to update task: ${error.message}`, 'error');
  }
}

/**
 * Delete a task via DELETE /tasks?id=eq.<id>.
 */
async function deleteTask(id) {
  if (!appConfig) return;

  const confirmed = confirm('Are you sure you want to delete this task?');
  if (!confirmed) return;

  showStatus('Deleting task...', 'info', 2000);

  try {
    const endpoint = `${getTableEndpoint(appConfig.tasksTable)}?id=eq.${encodeURIComponent(id)}`;
    await apiRequest(endpoint, {
      method: 'DELETE',
      headers: getHeaders()
    });

    showStatus('Task deleted successfully.', 'success');
    if (editingTaskId === id) {
      resetForm();
    }
    await fetchTasks();
  } catch (error) {
    console.error('Delete task error:', error);
    showStatus(`Failed to delete task: ${error.message}`, 'error');
  }
}

/**
 * Switch the task form into Edit mode for a selected task.
 */
function startEditTask(task) {
  editingTaskId = task.id;
  taskTitleInput.value = task.title || '';
  taskDescriptionInput.value = task.description || '';
  if (taskCategorySelect && task.category_id !== null && task.category_id !== undefined) {
    taskCategorySelect.value = String(task.category_id);
  }
  taskSubmitBtn.textContent = 'Update Task';
  if (taskCancelBtn) taskCancelBtn.style.display = 'inline-block';
  if (formHeading) formHeading.textContent = `Edit Task #${task.id}`;
  taskTitleInput.focus();
}

/**
 * Reset the task form back to "Add New Task" mode.
 */
function resetForm() {
  editingTaskId = null;
  taskForm.reset();
  if (taskCategorySelect && categoriesCache.length > 0) {
    taskCategorySelect.value = String(categoriesCache[0].id);
  }
  taskSubmitBtn.textContent = 'Add Task';
  if (taskCancelBtn) taskCancelBtn.style.display = 'none';
  if (formHeading) formHeading.textContent = 'Add New Task';
}

// Event Listeners
if (categoryForm) {
  categoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    await createCategory(categoryNameInput.value);
  });
}

if (taskForm) {
  taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = taskTitleInput.value;
    const description = taskDescriptionInput.value;
    const categoryId = taskCategorySelect ? taskCategorySelect.value : '';

    if (!title.trim()) {
      showStatus('Task title is required.', 'error');
      return;
    }

    if (!categoryId) {
      showStatus('Please select or create a category for this task.', 'error');
      return;
    }

    if (editingTaskId !== null) {
      showStatus('Saving changes...', 'info', 2000);
      await patchTask(
        editingTaskId,
        {
          title: title.trim(),
          description: description ? description.trim() : null,
          category_id: Number(categoryId)
        },
        'Task updated successfully!'
      );
      resetForm();
    } else {
      await createTask(title, description, categoryId);
    }
  });
}

if (taskCancelBtn) {
  taskCancelBtn.addEventListener('click', () => {
    resetForm();
    showStatus('Edit cancelled.', 'info', 2000);
  });
}

if (filterCategorySelect) {
  filterCategorySelect.addEventListener('change', fetchTasks);
}

if (filterStatusSelect) {
  filterStatusSelect.addEventListener('change', fetchTasks);
}

if (clearFiltersBtn) {
  clearFiltersBtn.addEventListener('click', async () => {
    if (filterCategorySelect) filterCategorySelect.value = 'all';
    if (filterStatusSelect) filterStatusSelect.value = 'all';
    await fetchTasks();
  });
}

if (refreshBtn) {
  refreshBtn.addEventListener('click', async () => {
    showStatus('Refreshing data...', 'info', 1500);
    await fetchCategories();
    await fetchTasks();
  });
}

// Event delegation for task card actions
if (taskListContainer) {
  taskListContainer.addEventListener('click', async (e) => {
    const target = e.target;
    const taskItem = target.closest('.task-item');
    if (!taskItem) return;

    const rawId = taskItem.getAttribute('data-id');
    const taskId = Number(rawId);
    const task = tasksCache.find((t) => String(t.id) === String(rawId));

    if (target.classList.contains('toggle-task')) {
      if (!task) return;
      const newStatus = !Boolean(task.completed);
      await patchTask(
        taskId,
        { completed: newStatus },
        `Task marked as ${newStatus ? 'completed' : 'incomplete'}.`
      );
    } else if (target.classList.contains('edit-task')) {
      if (!task) return;
      startEditTask(task);
    } else if (target.classList.contains('delete-task')) {
      await deleteTask(taskId);
    }
  });

  taskListContainer.addEventListener('change', async (e) => {
    const target = e.target;
    if (!target.classList.contains('task-category-select')) return;

    const taskId = Number(target.getAttribute('data-id'));
    const newCategoryId = Number(target.value);
    if (!taskId || !newCategoryId) return;

    await patchTask(taskId, { category_id: newCategoryId }, 'Task category updated.');
  });
}

// Initial boot
document.addEventListener('DOMContentLoaded', async () => {
  const config = await loadConfig();
  if (config) {
    showStatus('Connecting to Supabase...', 'info', 2000);
    await fetchCategories();
    await fetchTasks();
  }
});
