const newTaskButton = document.getElementById("new-task");
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskItems = document.getElementById("task-items");

let tasks = [];
let nextId = 1;


newTaskButton.addEventListener("click", () => {
    taskForm.hidden = !taskForm.hidden;
    if (!taskForm.hidden) {
        taskInput.focus();
    }
});

taskForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = taskInput.value.trim();

    if (title === "") {
        return;
    }

    const task = {
        id: nextId++,
        title: title,
        completed: false
    };

    tasks.push(task);

    taskInput.value = "";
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
        `;

        element.querySelector(".task-title").textContent =
            task.title;

        const checkbox = element.querySelector(".task-checkbox");
        checkbox.checked = task.completed;

        if (task.completed) {
            element.classList.add("completed");
        }

        checkbox.addEventListener("change", () => {
            completeTask(task.id);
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
    tasks = tasks.filter(task => task.id !== id);

    renderTasks();
}

function completeTask(id) {
    const task = tasks.find(task => task.id === id);

    if (task) {
        task.completed = !task.completed;
    }

    renderTasks();
}


function setupDragAndDrop(element, id) {
    const handle = element.querySelector(".drag-handle");

    handle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;

        if (taskItems.querySelector(".task-floating")) return;

        event.preventDefault();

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

            if (commit) {
                const oldIndex = tasks.findIndex(
                    task => task.id === id
                );

                const newIndex = [...taskItems.children]
                    .indexOf(element);

                if (oldIndex !== -1 && newIndex !== -1) {
                    const movedTask = tasks.splice(oldIndex, 1)[0];

                    tasks.splice(newIndex, 0, movedTask);
                }
            }

            if (taskItems.hasPointerCapture(pointerId)) {
                taskItems.releasePointerCapture(pointerId);
            }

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


renderTasks();