// --- DOM Elements Selection ---
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const emptyState = document.getElementById('empty-state');
const dateDisplay = document.getElementById('todays-date');

// --- Application State ---
// Initialize tasks array either from localStorage or set to empty array if none exist
let tasks = JSON.parse(localStorage.getItem('todo_tasks')) || [];
let currentFilter = 'all';

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
    displayDate();
    renderTasks();
    setupEventListeners();
});

// Displays modern date structure in header
function displayDate() {
    const options = { weekday: 'long', month: 'short', day: 'numeric' };
    dateDisplay.innerText = new Date().toLocaleDateString('en-US', options);
}

// --- Event Listeners Bindings ---
function setupEventListeners() {
    // Handling task creation form
    todoForm.addEventListener('submit', handleAddTask);

    // Filter button handling
    filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            // Remove active class from previous active button
            document.querySelector('.filter-btn.active').classList.remove('active');
            // Add active class to clicked button
            e.target.classList.add('active');
            // Update filter state and re-render
            currentFilter = e.target.getAttribute('data-filter');
            renderTasks();
        });
    });

    // Clear completed list
    clearCompletedBtn.addEventListener('click', handleClearCompleted);
}

// --- Core Feature Logic ---

// Helper to update LocalStorage with current application state array
function updateLocalStorage() {
    localStorage.setItem('todo_tasks', JSON.stringify(tasks));
}

// Add a New Task
function handleAddTask(e) {
    e.preventDefault(); // Stop standard page reload

    const taskText = todoInput.value.trim();
    if (taskText === '') return;

    // Build functional custom object structure
    const newTask = {
        id: Date.now().toString(), // Generate a unique ID using current timestamp
        text: taskText,
        completed: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    tasks.unshift(newTask); // Add new item to the beginning of the array
    updateLocalStorage();
    renderTasks();
    
    todoForm.reset(); // Clear input field
}

// Delete a Task (with custom fade animation transition)
function deleteTask(id, taskElement) {
    taskElement.classList.add('fall'); // Apply CSS styling drop animation
    
    // Wait for the transition animation to end, then wipe from array entirely
    taskElement.addEventListener('transitionend', () => {
        tasks = tasks.filter(task => task.id !== id);
        updateLocalStorage();
        renderTasks();
    });
}

// Toggle Completed State
function toggleComplete(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }
        return task;
    });
    updateLocalStorage();
    renderTasks();
}

// Edit Task Content Feature
function editTask(id, textElement, editBtn) {
    const isEditing = textElement.getAttribute('contenteditable') === 'true';
    const taskItem = tasks.find(t => t.id === id);

    if (!isEditing) {
        // Switch into editable element mode
        textElement.setAttribute('contenteditable', 'true');
        textElement.focus();
        // Change icon to a checkmark save icon
        editBtn.innerHTML = '<i class="fas fa-check" style="color: var(--success-color)"></i>';
    } else {
        // Exit editing mode and Save
        textElement.setAttribute('contenteditable', 'false');
        const updatedText = textElement.innerText.trim();

        if (updatedText !== '') {
            taskItem.text = updatedText;
            updateLocalStorage();
        } else {
            // Restore original text if user deleted everything
            textElement.innerText = taskItem.text;
        }
        
        // Return back to editing pencil icon state
        editBtn.innerHTML = '<i class="fas fa-pen"></i>';
        renderTasks();
    }
}

// Clear all items marked as completed
function handleClearCompleted() {
    if (confirm("Are you sure you want to remove all completed tasks?")) {
        tasks = tasks.filter(task => !task.completed);
        updateLocalStorage();
        renderTasks();
    }
}

// --- Render Logic (UI Engine) ---
function renderTasks() {
    todoList.innerHTML = ''; // Wipe existing tasks shown to avoid duplications

    // Apply active filter layer to the array state
    let filteredTasks = tasks;
    if (currentFilter === 'pending') {
        filteredTasks = tasks.filter(task => !task.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = tasks.filter(task => task.completed);
    }

    // Toggle Display state handling if list view is completely empty
    if (filteredTasks.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
    }

    // Construct the HTML DOM layout elements dynamically per object
    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.classList.add('todo-item');
        if (task.completed) li.classList.add('completed');

        li.innerHTML = `
            <div class="todo-content">
                <span class="todo-text">${escapeHTML(task.text)}</span>
                <span class="todo-time"><i class="far fa-clock"></i> ${task.timestamp}</span>
            </div>
            <div class="todo-actions">
                <button class="action-btn complete-btn" title="Toggle Complete">
                    <i class="fas ${task.completed ? 'fa-check-circle' : 'fa-circle'}"></i>
                </button>
                <button class="action-btn edit-btn" title="Edit Task" ${task.completed ? 'disabled style="opacity: 0.3; cursor: not-allowed;"' : ''}>
                    <i class="fas fa-pen"></i>
                </button>
                <button class="action-btn delete-btn" title="Delete Task">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;

        // Setting up inline events programmatically inside elements
        const completeBtn = li.querySelector('.complete-btn');
        completeBtn.addEventListener('click', () => toggleComplete(task.id));

        const editBtn = li.querySelector('.edit-btn');
        const textSpan = li.querySelector('.todo-text');
        if (editBtn) {
            editBtn.addEventListener('click', () => editTask(task.id, textSpan, editBtn));
            // Save on pressing 'Enter' while editing
            textSpan.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    editTask(task.id, textSpan, editBtn);
                }
            });
        }

        const deleteBtn = li.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', () => deleteTask(task.id, li));

        todoList.appendChild(li);
    });
}

// Security Helper: Escapes text inputs to prevent XSS vulnerability attacks
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}