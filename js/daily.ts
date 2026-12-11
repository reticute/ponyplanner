const titles = [
    'Пройти 5000 шагов.',
    'Прочитати 5 сторінок книги.',
    'Намалювати маленьку картинку вашого поні.',
];

type Assignment = { day: string; title: string; completed: boolean };
const storageKey = 'daily-task';

function loadAssignment(day: string): Assignment {
    let saved: Partial<Assignment> | null = null;
    try {
        saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    } catch {
        // Replace an unreadable record with today's assignment.
    }
    if (saved?.day === day && typeof saved.title === 'string' &&
        typeof saved.completed === 'boolean') {
        return { day, title: saved.title, completed: saved.completed };
    }
    const choices = titles.filter(title => title !== saved?.title);
    const title = choices[Math.floor(Math.random() * choices.length)];
    const assignment = { day, title, completed: false };
    localStorage.setItem(storageKey, JSON.stringify(assignment));
    return assignment;
}

function localDay(now: Date): string {
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
}

const label = document.querySelector<HTMLLabelElement>('#daily-assignment')!;
const checkbox = document.querySelector<HTMLInputElement>('#daily-complete')!;
const title = document.querySelector<HTMLElement>('#daily-title')!;
const countdown = document.querySelector<HTMLElement>('#daily-countdown')!;
let assignment = loadAssignment(localDay(new Date()));
let timerId: number;

function render(): void {
    window.clearTimeout(timerId);
    const now = new Date();
    if (!document.hidden) {
        timerId = window.setTimeout(render, 1000 - now.getMilliseconds());
    }
    const day = localDay(now);
    if (assignment.day !== day) assignment = loadAssignment(day);
    label.hidden = assignment.completed;
    checkbox.checked = assignment.completed;
    countdown.hidden = !assignment.completed;
    if (!assignment.completed) {
        if (title.textContent !== assignment.title) title.textContent = assignment.title;
        return;
    }
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const seconds = Math.ceil((midnight.getTime() - now.getTime()) / 1000);
    const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(part => String(part).padStart(2, '0')).join(':');
    countdown.textContent = `Next task in ${time}`;
}

checkbox.addEventListener('change', () => {
    const current = loadAssignment(localDay(new Date()));
    if (checkbox.checked && current.day === assignment.day && current.title === assignment.title) {
        current.completed = true;
        localStorage.setItem(storageKey, JSON.stringify(current));
    }
    assignment = current;
    render();
});

window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
        assignment = loadAssignment(localDay(new Date()));
        render();
    }
});
document.addEventListener('visibilitychange', render);
render();
