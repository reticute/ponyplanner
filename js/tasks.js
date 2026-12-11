import { loadTaskState, maxTaskCoins, saveTaskState, taskStorageKey } from "./task-rewards";

const newTaskButton = document.getElementById("new-task");
const editTasksButton = document.getElementById("edit-tasks");
const saveTaskButton = document.getElementById("save-task");
const cancelEditButton = document.getElementById("cancel-task-edit");
const taskStatus = document.getElementById("task-status");
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const rewardInput = document.getElementById("task-reward");
const taskItems = document.getElementById("task-items");
const coinIcon = new URL("../assets/icons/coin.png", import.meta.url).href;

rewardInput.max = String(maxTaskCoins);

// старі таски могли бути створені з більшою нагородою: рахуємо не більше за ліміт
function limitCoins(coins) {
    return Math.min(coins, maxTaskCoins);
}

let tasks = loadTasks();
let editingList = false;
let editingTaskId = null;

function loadTasks() {
    return loadTaskState().personal.filter(task => !task.deleted);
}

function closeTaskForm() {
    editingTaskId = null;
    taskForm.reset();
    taskForm.hidden = true;
    taskStatus.textContent = "";
}

function openTaskForm(task) {
    editingTaskId = task?.id ?? null;
    taskInput.value = task?.title ?? "";
    rewardInput.value = String(limitCoins(task?.coins ?? 0));
    saveTaskButton.textContent = task ? "Save changes" : "Add";
    cancelEditButton.hidden = !task;
    taskStatus.textContent = "";
    taskForm.hidden = false;
    taskInput.focus();
}

newTaskButton.addEventListener("click", () => {
    if (taskForm.hidden || editingTaskId !== null) openTaskForm();
    else closeTaskForm();
});

editTasksButton.addEventListener("click", () => {
    editingList = !editingList;
    editTasksButton.setAttribute("aria-pressed", String(editingList));
    editTasksButton.textContent = editingList ? "Finish editing" : "Edit tasks";
    closeTaskForm();
    renderTasks();
});

cancelEditButton.addEventListener("click", () => {
    closeTaskForm();
    editTasksButton.focus();
});

taskForm.addEventListener("submit", event => {
    event.preventDefault();
    const title = taskInput.value.trim();
    if (title === "") {
        taskStatus.textContent = "Enter a task description.";
        return;
    }
    if (rewardInput.validity.rangeOverflow) {
        taskStatus.textContent = `You can give yourself at most ${maxTaskCoins} coins per task.`;
        return;
    }
    if (!rewardInput.validity.valid) return;

    const state = loadTaskState();
    const coins = limitCoins(rewardInput.valueAsNumber);
    const wasEditing = editingTaskId !== null;
    if (wasEditing) {
        const task = state.personal.find(task => task.id === editingTaskId && !task.deleted);
        if (!task) {
            closeTaskForm();
            taskStatus.textContent = "This task was deleted.";
            return;
        }
        if (task.completed) task.earnedCoins ??= task.coins;
        task.title = title;
        task.coins = coins;
    } else {
        state.personal.push({ id: crypto.randomUUID(), title, coins, completed: false });
    }

    saveTaskState(state);
    tasks = loadTasks();
    closeTaskForm();
    renderTasks();
    (wasEditing ? editTasksButton : newTaskButton).focus();
});

function renderTasks() {
    taskItems.innerHTML = "";

    for (const task of tasks) {
        const element = document.createElement("div");
        element.className = "task";
        element.classList.toggle("completed", task.completed);
        element.innerHTML = `
            ${editingList ? '<span class="drag-handle" title="Drag to reorder">⠿</span>' : ''}
            <span class="task-title"></span>
            ${editingList
                ? '<button type="button" class="edit-task">Edit</button><button type="button" class="delete-task">Delete</button>'
                : '<button type="button" class="complete-task">Complete</button>'}
            <span class="task-reward">
                <img class="coin-icon" src="${coinIcon}" alt="Coins">
                <span class="task-reward-amount"></span>
            </span>
        `;

        element.querySelector(".task-title").textContent = task.title;
        element.querySelector(".task-reward-amount").textContent = String(task.completed ? (task.earnedCoins ?? task.coins) : limitCoins(task.coins));

        if (editingList) {
            const edit = element.querySelector(".edit-task");
            const remove = element.querySelector(".delete-task");
            edit.setAttribute("aria-label", `Edit ${task.title}`);
            remove.setAttribute("aria-label", `Delete ${task.title}`);
            edit.addEventListener("click", () => openTaskForm(task));
            remove.addEventListener("click", () => deleteTask(task.id));
            setupDragAndDrop(element, task.id);
        } else {
            const complete = element.querySelector(".complete-task");
            complete.disabled = task.completed;
            complete.textContent = task.completed ? "Completed" : "Complete";
            complete.setAttribute("aria-label", task.completed ? `Completed ${task.title}` : `Complete ${task.title}`);
            complete.addEventListener("click", () => completeTask(task.id));
        }
        taskItems.appendChild(element);
    }
}

function deleteTask(id) {
    const state = loadTaskState();
    const task = state.personal.find(task => task.id === id && !task.deleted);
    if (!task) return;
    if (task.completed) task.deleted = true;
    else state.personal = state.personal.filter(task => task.id !== id);
    saveTaskState(state);
    if (editingTaskId === id) closeTaskForm();
    tasks = loadTasks();
    renderTasks();
    editTasksButton.focus();
}

function completeTask(id) {
    const state = loadTaskState();
    const task = state.personal.find(task => task.id === id && !task.deleted);
    if (!task || task.completed) return;
    task.completed = true;
    task.earnedCoins = limitCoins(task.coins);
    saveTaskState(state);
    tasks = loadTasks();
    renderTasks();
}


function setupDragAndDrop(element, id) {
    const handle = element.querySelector(".drag-handle");

    handle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;

        if (taskItems.querySelector(".task-floating")) return;

        event.preventDefault();

        const savedOrder = JSON.stringify(tasks);
        const pointerId = event.pointerId;

        const rect = element.getBoundingClientRect();
        const offsetY = event.clientY - rect.top;

        const floating = element.cloneNode(true);

        floating.classList.add("task-floating");

        floating.style.width = rect.width + "px";
        floating.style.height = rect.height + "px";

        floating.style.left =
            rect.left - taskItems.getBoundingClientRect().left
            - taskItems.clientLeft + taskItems.scrollLeft + "px";

        taskItems.appendChild(floating);

        element.classList.add("drag-placeholder");

        taskItems.setPointerCapture(pointerId);

        const controller = new AbortController();
        const options = { signal: controller.signal };

        function onMove(event) {
            if (event.pointerId !== pointerId) return;

            const container = taskItems.getBoundingClientRect();

            let y = event.clientY - container.top
                - taskItems.clientTop - offsetY;

            const maxY = taskItems.clientHeight - rect.height;

            y = Math.max(0, Math.min(y, maxY));

            floating.style.top =
                y + taskItems.scrollTop + "px";

            const center = container.top + taskItems.clientTop
                + y + rect.height / 2;

            const otherTasks = [
                ...taskItems.querySelectorAll(
                    ".task:not(.drag-placeholder):not(.task-floating)"
                )
            ];

            const nextTask = otherTasks.find(task => {
                const taskRect = task.getBoundingClientRect();

                return center < taskRect.top + taskRect.height / 2;
            });

            taskItems.insertBefore(
                element, nextTask || floating
            );
        }

        function finishDrag(event, commit) {
            if (event.pointerId !== pointerId) return;

            controller.abort();

            floating.remove();

            if (commit && JSON.stringify(loadTasks()) === savedOrder) {
                const oldIndex = tasks.findIndex(
                    task => task.id === id
                );

                const newIndex = [...taskItems.children]
                    .indexOf(element);

                if (oldIndex !== -1 && newIndex !== -1) {
                    const movedTask = tasks.splice(oldIndex, 1)[0];

                    tasks.splice(newIndex, 0, movedTask);
                    const state = loadTaskState();
                    state.personal = [...tasks, ...state.personal.filter(task => task.deleted)];
                    saveTaskState(state);
                }
            }

            if (taskItems.hasPointerCapture(pointerId)) {
                taskItems.releasePointerCapture(pointerId);
            }

            tasks = loadTasks();
            renderTasks();
        }

        taskItems.addEventListener(
            "pointermove", onMove, options
        );

        taskItems.addEventListener(
            "pointerup",
            event => finishDrag(event, true),
            options
        );

        taskItems.addEventListener(
            "pointercancel",
            event => finishDrag(event, false),
            options
        );

        taskItems.addEventListener(
            "lostpointercapture",
            event => finishDrag(event, false),
            options
        );

        onMove(event);
    });
}


window.addEventListener("storage", event => {
    if (event.key === taskStorageKey || event.key === null) {
        if (taskItems.querySelector(".task-floating")) return;
        const updatedTasks = loadTasks();
        if (JSON.stringify(updatedTasks) === JSON.stringify(tasks)) return;
        tasks = updatedTasks;
        renderTasks();
    }
});
renderTasks();
