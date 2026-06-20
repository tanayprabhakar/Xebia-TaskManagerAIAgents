# SmartTask — Elegant Minimalist Task Manager

A premium, responsive, client-side web application for managing tasks, designed using a minimalist and engineered-cosmic style.

---


## Features

1. **Task CRUD Operations**: Add new tasks with title, priority (low, medium, high), and due dates. Complete tasks via checking checkboxes, or delete them with smooth slide-out transition animations.
2. **Search & Filtering**: Search tasks by title in real-time. Filter lists by priority level (low, medium, high).
3. **Advanced Sorting**: Sort pending/completed tasks by Date Created, Due Date, Priority Weight, or Alphabetical Order.
4. **Task Statistics**: Real-time stats dashboard displaying pending task counts, completed task counts, and a clean SVG-based circular progress ring showing overall completion percentage.
5. **Toast Notifications**: Minimalist technical toast popups reporting operations (e.g. "Task added successfully!", "Switched to Dark Mode").
6. **Persistence**: Saves tasks and theme preferences locally to `localStorage` across page reloads.
7. **Theme Manager**: Instant light/dark mode toggling that preserves the layout and transitions smoothly.

---

## File Architecture

- **`index.html`**: The semantic HTML5 layout containing the layout containers, form panels, list grids, stats dashboard, and toast containers.
- **`style.css`**: The design system stylesheet including CSS variables for color values, responsive flex/grid declarations, custom styled controls (select wrapper, date picker, checkboxes), and layout transition keyframes.
- **`script.js`**: The modular vanilla JS controller split into:
  - `TaskStore`: Handles the data model, storage persistence, statistics calculations, and search/filtering/sorting algorithms.
  - `ThemeManager`: Manages light/dark theme toggles and reads user system preferences.
  - `ToastManager`: Controls building and displaying the minimalist toast notifications.
  - `UIManager`: Handles DOM caching, event binding, list rendering, date format badges, stats synchronization, and page initialization.
- **`test.html`**: A test suite dashboard that mirrors the main application and executes 8 automated integration tests to verify features, animations, storage mutations, and controls.

---

## How to Run Locally

Since this is built as a pure client-side vanilla frontend stack (HTML, CSS, JS), there are no build steps, bundlers, or server dependencies.

1. Clone or download the folder.
2. Double-click or open **`index.html`** in any modern web browser to use the application.
3. Open **`test.html`** in your browser to run the automated integration test suite and verify task creation, theme toggling, sorting, deleting, and stats calculation.

---

## How It Works (Demonstration)

### 1. Adding a Task
- Enter the task name in the input field.
- Select its priority level and optional due date.
- Click **Add Task**. The application instantiates a new task model, saves it to `localStorage` under `smart_tasks`, and triggers a DOM redraw.

### 2. Searching, Filtering & Sorting
- **Search**: Typing into the search bar matches keywords against task titles immediately.
- **Filter**: Selecting a priority level narrows the visible cards to only that weight.
- **Sort**: Selecting a sorting option reorganizes the tasks (e.g., placing the closest due dates first, high priorities first, or sorting alphabetically).

### 3. Completing & Deleting
- Checking a card's checkbox triggers a state mutation (`completed: true`), shifting the card from the **Pending** column to the **Completed** column.
- Clicking the trash button triggers a slide-out transition animation, adding the `.removing` class. After 350ms (matching the CSS keyframe duration), the model is deleted from memory and `localStorage`, and the DOM is updated.

### 4. Storage Synchronization
- The data store is synchronized with `localStorage` on every read and write operation.
- If storage is changed externally (such as during test execution or in a separate browser tab), the application automatically loads the latest tasks upon input/change events to ensure data integrity.
