import type { ItemEffect } from './items';
import { loadTaskState, saveTaskState, taskStorageKey, type PonyStats } from './task-rewards';

const foodBar = document.querySelector<HTMLProgressElement>('.pony-food')!;
const happinessBar = document.querySelector<HTMLProgressElement>('.pony-happiness')!;
const initialFood = foodBar.value;
const initialHappiness = happinessBar.value;
const hourMs = 60 * 60 * 1000; // змінна для зміни часу в мілісекундах (по дефолту стоїть 1 година)
const foodLossPerHour = 5;
const happinessLossPerHour = 3;

export function renderPonyStats(): void {
    const stats = currentPonyStats(loadTaskState().ponyStats);
    foodBar.value = stats.food;
    happinessBar.value = stats.happiness;
}

export function currentPonyStats(saved?: PonyStats, effect: ItemEffect = {}): PonyStats {
    const now = Date.now();
    const hours = saved ? Math.max(0, now - saved.updatedAt) / hourMs : 0;
    const food = Math.max(0, (saved?.food ?? initialFood) - hours * foodLossPerHour);
    const happiness = Math.max(0, (saved?.happiness ?? initialHappiness) - hours * happinessLossPerHour);
    return {
        food: Math.min(foodBar.max, food + (effect.food ?? 0)),
        happiness: Math.min(happinessBar.max, happiness + (effect.happiness ?? 0)),
        updatedAt: now,
    };
}

const state = loadTaskState();
if (!state.ponyStats) {
    state.ponyStats = currentPonyStats();
    saveTaskState(state);
}
renderPonyStats();

window.setInterval(() => {
    if (!document.hidden) renderPonyStats();
}, 1000);
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) renderPonyStats();
});
window.addEventListener('storage', event => {
    if (event.key === taskStorageKey || event.key === null) renderPonyStats();
});
