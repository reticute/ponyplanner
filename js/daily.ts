import { loadTaskState, minDailyCoins, randomDailyCoins, saveTaskState, taskStorageKey } from './task-rewards';

const titles = [
    'Walk 5000 steps.',
    'Read 5 pages of a book.',
    'Draw a small picture of your pony.',
    'Write a short story about your pony.',
    'Do 10 push-ups.',
    'Meditate for 5 minutes.',
    'Clean your desk or workspace.',
    'Learn a new word in a foreign language and use it in a sentence.',
    'Compliment someone today.',
    'Organize your digital files or photos.',

];

function loadAssignment(day: string) {
    const state = loadTaskState();
    const existing = state.daily[day];
    if (existing) {
        if (!existing.completed && existing.coins < minDailyCoins) {
            existing.coins = randomDailyCoins();
            saveTaskState(state);
        }
        return existing;
    }
    const saved = state.latestDay ? state.daily[state.latestDay] : undefined;
    const choices = titles.filter(title => title !== saved?.title);
    const title = choices[Math.floor(Math.random() * choices.length)];
    const assignment = { day, title, completed: false, coins: randomDailyCoins() };
    state.daily[day] = assignment;
    state.latestDay = day;
    saveTaskState(state);
    return assignment;
}

function localDay(now: Date): string {
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
}

const label = document.querySelector<HTMLLabelElement>('#daily-assignment')!;
const checkbox = document.querySelector<HTMLInputElement>('#daily-complete')!;
const title = document.querySelector<HTMLElement>('#daily-title')!;
const countdown = document.querySelector<HTMLElement>('#daily-countdown')!;
const reward = document.querySelector<HTMLElement>('#daily-reward')!;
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
    const completed = assignment.completed;
    label.hidden = completed;
    checkbox.checked = completed;
    countdown.hidden = !completed;
    if (!completed) {
        if (title.textContent !== assignment.title) title.textContent = assignment.title;
        const amount = `+${assignment.coins}`;
        if (reward.textContent !== amount) reward.textContent = amount;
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
    if (checkbox.checked && !current.completed &&
        current.day === assignment.day && current.title === assignment.title) {
        const state = loadTaskState();
        current.completed = true;
        state.daily[current.day] = current;
        saveTaskState(state);
    }
    assignment = current;
    render();
});

window.addEventListener('storage', event => {
    if (event.key === taskStorageKey || event.key === null) {
        assignment = loadAssignment(localDay(new Date()));
        render();
    }
});
document.addEventListener('visibilitychange', render);
render();
