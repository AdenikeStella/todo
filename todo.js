document.addEventListener('DOMContentLoaded', function () {
    const taskForm = document.getElementById("task-form");
    const tasksList = document.getElementById("tasks-list");
    const emptyState = document.getElementById("empty-state");
    const submitTaskBtn = document.getElementById("submit-task-btn");
    const cancelEditBtn = document.getElementById("cancel-edit-btn");
    const deleteAllTasksBtn = document.getElementById("delete-all-tasks-btn");
    const taskTitleInput = document.getElementById("task-title");
    const taskDescriptionInput = document.getElementById("task-description");
    const taskDueDateInput = document.getElementById("task-due-date");

    let editingTaskId = null;
    let allTasksData = [];

    const API_POST = "https://x8ki-letl-twmt.n7.xano.io/api:Y-TSSvT9/todo";
    const API_PATCH = "https://x8ki-letl-twmt.n7.xano.io/api:Y-TSSvT9/todo/{todo_id}";
    const API_DELETE = "https://x8ki-letl-twmt.n7.xano.io/api:Y-TSSvT9/todo/{todo_id}";
    const API_GET = "https://x8ki-letl-twmt.n7.xano.io/api:Y-TSSvT9/todo";

    loadAllTasks();

    taskForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const taskData = {
            title: taskTitleInput.value,
            description: taskDescriptionInput.value,
            due_date: taskDueDateInput.value,
            completed: false
        };

        if (editingTaskId) {
            updateTask(editingTaskId, taskData);
        } else {
            createTask(taskData);
        }
    });

    function createTask(taskData) {
        fetch(API_POST, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(taskData)
        })
            .then(res => res.json())
            .then(() => {
                taskForm.reset();
                loadAllTasks();
            })
            .catch(err => console.error("Error creating task:", err));
    }

    function loadTaskIntoForm(taskId) {
        const task = allTasksData.find(t => t.id === taskId);
        if (!task) return;

        taskTitleInput.value = task.title;
        taskDescriptionInput.value = task.description || "";
        taskDueDateInput.value = task.due_date;

        editingTaskId = taskId;
        submitTaskBtn.textContent = "Update Task";
        cancelEditBtn.style.display = "inline-block";
    }

    function updateTask(taskId, taskData) {
        fetch(API_PATCH.replace("{todo_id}", taskId), {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(taskData)
        })
            .then(res => res.json())
            .then(() => {
                editingTaskId = null;
                taskForm.reset();
                submitTaskBtn.textContent = "Add Task";
                cancelEditBtn.style.display = "none";
                loadAllTasks();
            })
            .catch(err => console.error("Error updating task:", err));
    }

    cancelEditBtn.addEventListener("click", () => {
        editingTaskId = null;
        taskForm.reset();
        submitTaskBtn.textContent = "Add Task";
        cancelEditBtn.style.display = "none";
    });

    function deleteTask(taskId) {
        if (!confirm("Delete this task?")) return;

        fetch(API_DELETE.replace("{todo_id}", taskId), { method: "DELETE" })
            .then(() => loadAllTasks())
            .catch(err => console.error("Error deleting task:", err));
    }

    deleteAllTasksBtn.addEventListener("click", () => {
        if (allTasksData.length === 0) {
            alert("No tasks to delete.");
            return;
        }

        if (!confirm(`Delete all ${allTasksData.length} tasks?`)) return;

        Promise.all(
            allTasksData.map(task =>
                fetch(API_DELETE.replace("{todo_id}", task.id), { method: "DELETE" })
            )
        )
            .then(() => {
                loadAllTasks();
                alert("All tasks deleted.");
            })
            .catch(err => console.error("Error deleting all tasks:", err));
    });

    function toggleTaskCompletion(taskId, isCurrentlyCompleted) {
        fetch(API_PATCH.replace("{todo_id}", taskId), {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ completed: !isCurrentlyCompleted })
        })
            .then(() => loadAllTasks())
            .catch(err => console.error("Error toggling task completion:", err));
    }

    function loadAllTasks() {
        fetch(API_GET)
            .then(res => res.json())
            .then(tasks => {
                allTasksData = tasks;
                renderTasksList(tasks);
            })
            .catch(err => {
                console.error("Error loading tasks:", err);
                tasksList.innerHTML = "<p>No TASKS AVAILABLE</p>";
            });
    }

    function renderTasksList(tasks) {
        tasksList.innerHTML = "";

        if (tasks.length === 0) {
            tasksList.style.display = "none";
            emptyState.style.display = "block";
            emptyState.textContent = "No tasks yet";
            return;
        } else {
            tasksList.style.display = "block";
            emptyState.style.display = "none";
        }

        [...tasks].reverse().forEach(task => {
            const dueDate = new Date(task.due_date);
            const currentDate = new Date();
            const isOverdue = dueDate < currentDate && !task.completed;

            const taskCard = document.createElement("li");
            taskCard.className = "task-card";
            if (task.completed) taskCard.classList.add("completed");
            if (isOverdue) taskCard.classList.add("overdue");

            taskCard.dataset.taskId = task.id;

            taskCard.innerHTML = `
            <div class="task-content">
                <h3>${escapeHtml(task.title)}</h3>
                <p class="task-description">${task.description ? escapeHtml(task.description) : "No description"}</p>
                <small class="task-due-date ${isOverdue ? 'overdue-label' : ''}">
                    Due: ${dueDate.toLocaleString()}
                </small>
            </div>
            <div class="task-action-buttons">
                <button class="btn-task-action" data-action="edit" data-id="${task.id}">Edit</button>
                <button class="btn-delete-task" data-action="delete" data-id="${task.id}">Delete</button>
            </div>
        `;
            tasksList.appendChild(taskCard);
        });
    }

    // Click handling
    tasksList.addEventListener("click", (e) => {
        const actionButton = e.target.closest("button");

        if (actionButton) {
            e.stopPropagation();

            const action = actionButton.dataset.action;
            const taskId = Number(actionButton.dataset.id);

            if (action === "delete") {
                deleteTask(taskId);
            } else if (action === "edit") {
                loadTaskIntoForm(taskId);
            }
        } else {
            const taskCard = e.target.closest(".task-card");
            if (taskCard) {
                const taskId = Number(taskCard.dataset.taskId);
                const isCurrentlyCompleted = taskCard.classList.contains("completed");

                // Toggle class immediately for instant feedback
                taskCard.classList.toggle("completed");

                // Sync with backend
                toggleTaskCompletion(taskId, isCurrentlyCompleted);
            }
        }
    });

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});