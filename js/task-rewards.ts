import { createAnimatedCounter } from './animations';

type Task = { title: string; coins: number; completed: boolean; earnedCoins?: number };
type PersonalTask = Task & { id: string; deleted?: boolean };
type DailyTask = Task & { day: string; uncredited?: boolean };
export type PonyStats = { food: number; happiness: number; updatedAt: number };
type TaskState = {
    personal: PersonalTask[];
    daily: Record<string, DailyTask>;
    latestDay?: string;
    previousCoins: number;
    previousCompletions: number;
    spentCoins?: number;
    inventory?: Record<string, number>;
    ponyStats?: PonyStats;
};

export const taskStorageKey = 'ponyplanner-tasks';
// нагорода за daily task: випадкове ціле число від minDailyCoins до maxDailyCoins включно.
// Випадає один раз, коли з'являється таска на день, і зберігається разом з нею.
export const minDailyCoins = 100;
export const maxDailyCoins = 250;

export function randomDailyCoins(): number {
    return minDailyCoins + Math.floor(Math.random() * (maxDailyCoins - minDailyCoins + 1));
}
// максимум монет, який користувач може сам призначити за одну таску
export const maxTaskCoins = 100;
const legacyPrefix = 'task-reward:';
const updateCoinCount = createAnimatedCounter(document.getElementById('coin-count')!);
const tasksDone = document.getElementById('tasks-done-count')!;

function readJSON<T>(key: string, fallback: T): T {
    try {
        return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
    } catch {
        return fallback;
    }
}

function migrateTasks(): TaskState {
    const personal = readJSON<PersonalTask[]>('personal-tasks', []);
    const daily = readJSON<DailyTask | null>('daily-task', null);
    const rewardKeys = Object.keys(localStorage).filter(key => key.startsWith(legacyPrefix));
    const state: TaskState = {
        personal: Array.isArray(personal) ? personal : [],
        daily: {},
        previousCoins: 0,
        previousCompletions: 0,
    };
    for (const task of state.personal) {
        task.completed = localStorage.getItem(legacyPrefix + 'personal:' + task.id) !== null;
    }
    if (daily && typeof daily.day === 'string' && typeof daily.title === 'string') {
        const reward = localStorage.getItem(legacyPrefix + 'daily:' + daily.day);
        state.daily[daily.day] = {
            day: daily.day,
            title: daily.title,
            coins: reward === null ? randomDailyCoins() : Number(reward),
            completed: daily.completed || reward !== null,
            uncredited: daily.completed && reward === null,
        };
        state.latestDay = daily.day;
    }
    const migratedRewards = new Set(state.personal.map(task => legacyPrefix + 'personal:' + task.id));
    if (state.latestDay) migratedRewards.add(legacyPrefix + 'daily:' + state.latestDay);
    for (const key of rewardKeys) {
        if (migratedRewards.has(key)) continue;
        state.previousCoins += Number(localStorage.getItem(key));
        state.previousCompletions++;
    }
    return state;
}

export function loadTaskState(): TaskState {
    return readJSON<TaskState | null>(taskStorageKey, null) ?? migrateTasks();
}

export function saveTaskState(state: TaskState): void {
    localStorage.setItem(taskStorageKey, JSON.stringify(state));
    renderStats(state);
}

function completedTasks(state: TaskState): Task[] {
    return [
        ...state.personal.filter(task => task.completed),
        ...Object.values(state.daily).filter(task => task.completed && !task.uncredited),
    ];
}

export function coinBalance(state: TaskState): number {
    const earned = completedTasks(state).reduce(
        (coins, task) => coins + (task.earnedCoins ?? task.coins),
        state.previousCoins,
    );
    return earned - (state.spentCoins ?? 0);
}

export function inventoryFor(state: TaskState): Record<string, number> {
    return state.inventory ?? readJSON<Record<string, number>>('inventory', {});
}

function renderStats(state: TaskState): void {
    updateCoinCount(coinBalance(state));
    tasksDone.textContent = String(state.previousCompletions + completedTasks(state).length);
}

window.addEventListener('storage', event => {
    if (event.key === taskStorageKey || event.key === null) renderStats(loadTaskState());
});

const initialState = loadTaskState();
if (localStorage.getItem(taskStorageKey) === null) {
    saveTaskState(initialState);
    for (const key of Object.keys(localStorage)) {
        if (key.startsWith(legacyPrefix)) localStorage.removeItem(key);
    }
    localStorage.removeItem('personal-tasks');
    localStorage.removeItem('daily-task');
} else {
    renderStats(initialState);
}
