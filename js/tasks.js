import { coinBalance, loadTaskState, saveTaskState, taskStorageKey } from "./task-rewards";

const newTaskButton = document.getElementById("new-task");
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const rewardInput = document.getElementById("task-reward");
const taskItems = document.getElementById("task-items");
const coinIcon = new URL("../assets/icons/coin.png", import.meta.url).href;

let tasks = loadTasks();

function loadTasks() {
    return loadTaskState().personal.filter(task => !task.deleted);
}


newTaskButton.addEventListener("click", () => {
    taskForm.hidden = !taskForm.hidden;
    if (!taskForm.hidden) {
        taskInput.focus();
    }
});

taskForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = taskInput.value.trim();

    if (title === "" || !rewardInput.validity.valid) {
        return;
    }

    const task = {
        id: crypto.randomUUID(),
        title,
        coins: rewardInput.valueAsNumber,
        completed: false
    };

    const state = loadTaskState();
    state.personal.push(task);
    saveTaskState(state);
    tasks = loadTasks();

    taskForm.reset();
    taskForm.hidden = true;

    renderTasks();
});


function renderTasks() {
    taskItems.innerHTML = "";

    for (const task of tasks) {
        const element = document.createElement("div");

        element.className = "task";

        element.innerHTML = `
            <span class="drag-handle">⠿</span>
            <span class="task-title"></span>
            <input type="checkbox" class="task-checkbox">
            <button class="delete-task">✕</button>
            <span class="task-reward">
                <img class="coin-icon" src="${coinIcon}" alt="Coins">
                <span class="task-reward-amount"></span>
            </span>
        `;

        element.querySelector(".task-title").textContent =
            task.title;

        const checkbox = element.querySelector(".task-checkbox");
        element.querySelector(".task-reward-amount").textContent = String(task.coins);
        checkbox.checked = task.completed;

        if (checkbox.checked) {
            element.classList.add("completed");
        }

        checkbox.addEventListener("change", () => {
            completeTask(task.id, checkbox.checked);
        });

        element.querySelector(".delete-task")
            .addEventListener("click", () => {
                deleteTask(task.id);
            });

        setupDragAndDrop(element, task.id);

        taskItems.appendChild(element);
    }
}

function deleteTask(id) {
    const state = loadTaskState();
    const task = state.personal.find(task => task.id === id);
    if (!task) return;
    if (task.completed) task.deleted = true;
    else state.personal = state.personal.filter(task => task.id !== id);
    saveTaskState(state);
    tasks = loadTasks();

    renderTasks();
}

function completeTask(id, completed) {
    const status = document.getElementById("task-status");
    status.textContent = "";
    const state = loadTaskState();
    const task = state.personal.find(task => task.id === id && !task.deleted);

    if (task) {
        if (!completed && task.completed && task.coins > coinBalance(state)) {
            status.textContent = "You need enough coins to return this task's reward.";
        } else {
            task.completed = completed;
            saveTaskState(state);
        }
    }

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
        tasks = loadTasks();
        renderTasks();
    }
});
renderTasks();
