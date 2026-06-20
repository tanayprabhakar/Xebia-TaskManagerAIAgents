/**
 * SmartTask - Modern Modular JS Controller
 * Handles local storage persistence, state-based rendering, theme switching,
 * search/filtering/sorting algorithms, event delegation, and SVG progress animations.
 */

// ==========================================
// 1. Task Store (Data Model & Persistence)
// ==========================================
class TaskStore {
  constructor() {
    this.tasks = [];
    this.storageKey = 'smart_tasks';
  }

  /**
   * Load tasks from local storage
   */
  load() {
    const storedTasks = localStorage.getItem(this.storageKey);
    if (storedTasks) {
      try {
        this.tasks = JSON.parse(storedTasks);
      } catch (e) {
        console.error('Error parsing stored tasks', e);
        this.tasks = [];
      }
    }
    return this.tasks;
  }

  /**
   * Save current tasks to local storage
   */
  save() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
  }

  /**
   * Add a new task to the store
   */
  addTask(title, priority, dueDate) {
    const newTask = {
      id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      title,
      priority,
      dueDate,
      completed: false,
      createdAt: Date.now()
    };
    this.tasks.unshift(newTask);
    this.save();
    return newTask;
  }

  /**
   * Delete a task by ID
   */
  deleteTask(id) {
    this.tasks = this.tasks.filter(task => task.id !== id);
    this.save();
  }

  /**
   * Toggle task completed status
   */
  toggleTaskStatus(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      this.save();
      return task;
    }
    return null;
  }

  /**
   * Calculate task completion statistics
   */
  getStats() {
    this.load();
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, percentage };
  }

  /**
   * Retrieve filtered and sorted tasks based on controls
   */
  getFilteredAndSortedTasks({ searchTerm = '', priorityFilter = 'all', sortBy = 'date-created' }) {
    this.load();
    const term = searchTerm.toLowerCase().trim();
    
    // Filter
    let filtered = this.tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(term);
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });

    // Sort
    filtered.sort((a, b) => {
      if (sortBy === 'due-date') {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      }
      
      if (sortBy === 'priority') {
        const priorityWeights = { high: 3, medium: 2, low: 1 };
        return priorityWeights[b.priority] - priorityWeights[a.priority];
      }
      
      if (sortBy === 'alphabetical') {
        return a.title.localeCompare(b.title);
      }
      
      // Default: date-created (newest first)
      return b.createdAt - a.createdAt;
    });

    return filtered;
  }
}

// ==========================================
// 2. Theme Manager (Light / Dark Theme)
// ==========================================
class ThemeManager {
  constructor() {
    this.theme = 'light';
    this.storageKey = 'smart_theme';
  }

  /**
   * Load theme from storage or user system preference
   */
  init() {
    const savedTheme = localStorage.getItem(this.storageKey);
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'dark' || (!savedTheme && systemPrefersDark)) {
      document.body.classList.add('dark-theme');
      this.theme = 'dark';
    } else {
      document.body.classList.remove('dark-theme');
      this.theme = 'light';
    }
    return this.theme;
  }

  /**
   * Toggle theme state and save
   */
  toggle() {
    if (this.theme === 'light') {
      document.body.classList.add('dark-theme');
      this.theme = 'dark';
    } else {
      document.body.classList.remove('dark-theme');
      this.theme = 'light';
    }
    localStorage.setItem(this.storageKey, this.theme);
    return this.theme;
  }
}

// ==========================================
// 3. Toast Manager (Popup Notifications)
// ==========================================
class ToastManager {
  constructor() {
    this.toastEl = document.getElementById('toast-notification');
    this.toastMsgEl = this.toastEl ? this.toastEl.querySelector('.toast-message') : null;
    this.toastIconEl = this.toastEl ? this.toastEl.querySelector('.toast-icon') : null;
    this.toastTimeout = null;
  }

  /**
   * Render and show toast notification
   */
  show(message, iconName = 'check') {
    if (!this.toastEl || !this.toastMsgEl) return;
    
    clearTimeout(this.toastTimeout);
    
    this.toastMsgEl.textContent = message;
    
    // Recreate the icon element to prevent Lucide replacement from detaching our reference
    const existingIcon = this.toastEl.querySelector('.toast-icon') || this.toastEl.querySelector('svg');
    if (existingIcon) {
      const newIcon = document.createElement('i');
      newIcon.className = 'toast-icon';
      newIcon.setAttribute('data-lucide', iconName);
      existingIcon.replaceWith(newIcon);
    }
    
    // Re-build Lucide icon for toast
    if (window.lucide) {
      window.lucide.createIcons({
        attrs: {
          class: 'toast-icon'
        },
        nameAttr: 'data-lucide'
      });
    }
    
    this.toastEl.classList.add('show');
    
    this.toastTimeout = setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, 2500);
  }
}

// ==========================================
// 4. UI Manager (DOM Controller & Renderer)
// ==========================================
class UIManager {
  constructor(taskStore, themeManager, toastManager) {
    this.store = taskStore;
    this.theme = themeManager;
    this.toast = toastManager;

    // SVG Circumference constants
    this.SVG_CIRCLE_RADIUS = 24;
    this.SVG_CIRCUMFERENCE = 2 * Math.PI * this.SVG_CIRCLE_RADIUS; // Approx 150.8

    // DOM Elements Cache
    this.taskForm = document.getElementById('task-form');
    this.taskTitleInput = document.getElementById('task-title');
    this.taskPriorityInput = document.getElementById('task-priority');
    this.taskDueDateInput = document.getElementById('task-due-date');

    this.searchInput = document.getElementById('search-input');
    this.filterPriority = document.getElementById('filter-priority');
    this.sortBy = document.getElementById('sort-by');

    this.pendingList = document.getElementById('pending-list');
    this.completedList = document.getElementById('completed-list');

    this.pendingCountEl = document.getElementById('pending-count');
    this.completedCountEl = document.getElementById('completed-count');
    this.totalCountEl = document.getElementById('total-count');
    this.progressCircle = document.getElementById('progress-circle');
    this.progressPercentageEl = document.getElementById('progress-percentage');

    this.pendingBadgeCount = document.getElementById('pending-badge-count');
    this.completedBadgeCount = document.getElementById('completed-badge-count');

    this.themeToggleBtn = document.getElementById('theme-toggle');
    this.listsContainer = document.querySelector('.lists-container');
  }

  /**
   * Initialize layout, min date, load theme/tasks and bind UI events
   */
  init() {
    // Set up SVG stroke attributes
    if (this.progressCircle) {
      this.progressCircle.style.strokeDasharray = `${this.SVG_CIRCUMFERENCE} ${this.SVG_CIRCUMFERENCE}`;
      this.progressCircle.style.strokeDashoffset = this.SVG_CIRCUMFERENCE;
    }

    // Load Theme
    this.theme.init();

    // Load Tasks
    this.store.load();

    // Set min attribute for due date input to today (using local time to avoid timezone shift)
    if (this.taskDueDateInput) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const todayStr = `${year}-${month}-${day}`;
      this.taskDueDateInput.min = todayStr;
    }

    // Bind event listeners
    this.bindEvents();

    // Initial render
    this.render();
  }

  /**
   * Bind event listeners to DOM inputs and container actions
   */
  bindEvents() {
    if (this.taskForm) {
      this.taskForm.addEventListener('submit', (e) => this.handleAddTask(e));
    }
    if (this.searchInput) {
      this.searchInput.addEventListener('input', () => this.render());
    }
    if (this.filterPriority) {
      this.filterPriority.addEventListener('change', () => this.render());
    }
    if (this.sortBy) {
      this.sortBy.addEventListener('change', () => this.render());
    }
    if (this.themeToggleBtn) {
      this.themeToggleBtn.addEventListener('click', () => this.handleThemeToggle());
    }
    if (this.listsContainer) {
      // Event delegation for actions (delete button, status change checkbox)
      this.listsContainer.addEventListener('click', (e) => this.handleListClick(e));
      this.listsContainer.addEventListener('change', (e) => this.handleListChange(e));
    }
  }

  /**
   * Handler for toggling dark/light theme
   */
  handleThemeToggle() {
    const currentTheme = this.theme.toggle();
    const isDark = currentTheme === 'dark';
    this.toast.show(
      isDark ? 'Switched to Dark Mode' : 'Switched to Light Mode',
      isDark ? 'moon' : 'sun'
    );
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  /**
   * Handler for adding a new task
   */
  handleAddTask(e) {
    e.preventDefault();
    if (!this.taskTitleInput) return;

    const title = this.taskTitleInput.value.trim();
    const priority = this.taskPriorityInput ? this.taskPriorityInput.value : 'medium';
    const dueDate = this.taskDueDateInput ? this.taskDueDateInput.value : '';

    if (!title) return;

    this.store.addTask(title, priority, dueDate);
    this.render();

    this.taskForm.reset();
    this.toast.show('Task added successfully!', 'plus-circle');
  }

  /**
   * Event delegation handler for checkbox state changes (completion status)
   */
  handleListChange(e) {
    const checkbox = e.target.closest('.checkbox-container input');
    if (!checkbox) return;

    const taskCard = checkbox.closest('.task-card');
    if (!taskCard) return;

    const taskId = taskCard.dataset.id;
    const task = this.store.toggleTaskStatus(taskId);

    if (task) {
      const status = task.completed ? 'Completed' : 'Pending';
      const icon = task.completed ? 'check-circle-2' : 'clock';
      
      this.render();
      this.toast.show(`Task marked as ${status}`, icon);
    }
  }

  /**
   * Event delegation handler for button clicks (deletion)
   */
  handleListClick(e) {
    const deleteBtn = e.target.closest('.btn-delete');
    if (!deleteBtn) return;

    const taskCard = deleteBtn.closest('.task-card');
    if (!taskCard) return;

    const taskId = taskCard.dataset.id;
    this.deleteTaskWithAnimation(taskCard, taskId);
  }

  /**
   * Slide out CSS transition followed by model state deletion and re-render
   */
  deleteTaskWithAnimation(taskCard, id) {
    taskCard.classList.add('removing');
    // Use setTimeout of 350ms to match the CSS animation instead of event listener
    // to avoid early trigger from child element animations (e.g. overdue pulsing)
    setTimeout(() => {
      this.store.deleteTask(id);
      this.render();
      this.toast.show('Task deleted', 'trash-2');
    }, 350);
  }

  /**
   * Generates localized date badge HTML string
   */
  getDueDateBadgeHTML(dueDateStr, isCompleted) {
    if (!dueDateStr) return '';
    
    const dueDate = new Date(dueDateStr + 'T00:00:00'); // Prevent timezone shift
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const differenceTime = dueDate.getTime() - today.getTime();
    const differenceDays = Math.ceil(differenceTime / (1000 * 60 * 60 * 24));
    
    // Custom Date Formatting (e.g. "Jun 24")
    const options = { month: 'short', day: 'numeric' };
    const formattedDate = dueDate.toLocaleDateString('en-US', options);
    
    if (isCompleted) {
      return `<span class="pill pill-date"><i data-lucide="calendar"></i>${formattedDate}</span>`;
    }
    
    if (differenceDays < 0) {
      return `<span class="pill pill-overdue"><i data-lucide="alert-triangle"></i>Overdue</span>`;
    } else if (differenceDays === 0) {
      return `<span class="pill pill-today"><i data-lucide="alert-triangle"></i>Today</span>`;
    } else if (differenceDays === 1) {
      return `<span class="pill pill-date"><i data-lucide="calendar"></i>Tomorrow</span>`;
    } else if (differenceDays <= 3) {
      return `<span class="pill pill-date" style="border-color: var(--medium-color); color: var(--medium-color); background-color: var(--medium-bg);"><i data-lucide="calendar"></i>${differenceDays} days left</span>`;
    } else {
      return `<span class="pill pill-date"><i data-lucide="calendar"></i>${formattedDate}</span>`;
    }
  }

  /**
   * Escape HTML entities to avoid XSS injections
   */
  escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

  /**
   * Render tasks list containers and updates stats
   */
  render() {
    const searchTerm = this.searchInput ? this.searchInput.value : '';
    const priorityFilter = this.filterPriority ? this.filterPriority.value : 'all';
    const sortByParam = this.sortBy ? this.sortBy.value : 'date-created';

    const filteredTasks = this.store.getFilteredAndSortedTasks({
      searchTerm,
      priorityFilter,
      sortBy: sortByParam
    });

    const pendingTasks = filteredTasks.filter(t => !t.completed);
    const completedTasks = filteredTasks.filter(t => t.completed);

    this.renderList(this.pendingList, pendingTasks, 'pending');
    this.renderList(this.completedList, completedTasks, 'completed');

    this.updateStatsDisplay();

    // Trigger Lucide SVG build on newly inserted nodes
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  /**
   * Renders single task list inside target container
   */
  renderList(containerEl, taskSubset, type) {
    if (!containerEl) return;

    const searchTerm = this.searchInput ? this.searchInput.value.trim() : '';
    const priorityFilter = this.filterPriority ? this.filterPriority.value : 'all';
    const isSearchOrFilterActive = searchTerm !== '' || priorityFilter !== 'all';
    
    if (taskSubset.length === 0) {
      const iconName = type === 'pending' ? (isSearchOrFilterActive ? 'search' : 'sparkles') : 'inbox';
      const titleText = type === 'pending' 
        ? (isSearchOrFilterActive ? 'No matching tasks' : 'All tasks cleared!') 
        : 'No completed tasks yet';
      const descText = type === 'pending'
        ? (isSearchOrFilterActive ? 'Try adjusting your search keywords or filters.' : 'Add a task above to kickstart your productivity.')
        : 'Your accomplishments will gather here.';

      containerEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">
            <i data-lucide="${iconName}"></i>
          </div>
          <p class="empty-state-title">${titleText}</p>
          <p class="empty-state-desc">${descText}</p>
        </div>
      `;
      return;
    }

    containerEl.innerHTML = taskSubset.map(task => {
      const priorityPillClass = `pill-priority-${task.priority}`;
      const priorityText = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
      const dateBadgeHTML = this.getDueDateBadgeHTML(task.dueDate, task.completed);
      
      return `
        <div class="task-card ${task.completed ? 'completed-task' : ''}" data-id="${task.id}" data-priority="${task.priority}">
          <div class="task-card-main">
            <label class="checkbox-container">
              <input type="checkbox" ${task.completed ? 'checked' : ''}>
              <span class="checkmark">
                <i data-lucide="check"></i>
              </span>
            </label>
            <div class="task-card-content">
              <span class="task-card-title">${this.escapeHTML(task.title)}</span>
            </div>
          </div>
          <div class="task-card-footer">
            <div class="task-meta-tags">
              <span class="pill ${priorityPillClass}">
                <i data-lucide="flag"></i>
                ${priorityText}
              </span>
              ${dateBadgeHTML}
            </div>
            <div class="task-actions">
              <button class="btn-icon btn-delete" aria-label="Delete Task">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Sync visual stats displays with data layer
   */
  updateStatsDisplay() {
    const { total, completed, pending, percentage } = this.store.getStats();

    if (this.pendingCountEl) this.pendingCountEl.textContent = pending;
    if (this.completedCountEl) this.completedCountEl.textContent = completed;
    if (this.totalCountEl) this.totalCountEl.textContent = `${total} Task${total !== 1 ? 's' : ''}`;
    if (this.progressPercentageEl) this.progressPercentageEl.textContent = `${percentage}%`;

    if (this.pendingBadgeCount) this.pendingBadgeCount.textContent = pending;
    if (this.completedBadgeCount) this.completedBadgeCount.textContent = completed;

    if (this.progressCircle) {
      const offset = this.SVG_CIRCUMFERENCE - (percentage / 100) * this.SVG_CIRCUMFERENCE;
      this.progressCircle.style.strokeDashoffset = offset;
    }
  }
}

// ==========================================
// 5. App Bootstrap
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  const taskStore = new TaskStore();
  const themeManager = new ThemeManager();
  const toastManager = new ToastManager();
  const uiManager = new UIManager(taskStore, themeManager, toastManager);
  
  uiManager.init();
});
