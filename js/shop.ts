// картки будуються автоматично з js/items.ts, міняти ТІЛЬКИ той файл!%:%?!::!?!!!!!!!

import { categories, items, getItem, buySound, useSoundFor, type CategoryId, type Item } from './items';
import { playSound } from './sound';
import { coinBalance, inventoryFor, loadTaskState, saveTaskState, taskStorageKey } from './task-rewards';
import { currentPonyStats, renderPonyStats } from './pony-stats';

type Mode = 'shop' | 'inventory';
const coinIcon = new URL('../assets/icons/coin.png', import.meta.url).href;

let mode: Mode | null = null;
let activeCategory: CategoryId = categories[0].id;

// на случай помилок
function $<T extends Element = HTMLElement>(selector: string): T {
    const element = document.querySelector<T>(selector);
    if (!element) throw new Error(`Element not found: ${selector}`);
    return element;
}

function buy(item: Item): void {
    const state = loadTaskState();
    if (coinBalance(state) < item.price) {
        $('.shop-status').textContent = 'Not enough coins.';
        return;
    }
    const inventory = inventoryFor(state);
    inventory[item.id] = (inventory[item.id] ?? 0) + 1;
    state.inventory = inventory;
    state.spentCoins = (state.spentCoins ?? 0) + item.price;
    saveTaskState(state);
    playSound(buySound);
    $('.shop-status').textContent = `${item.name} added to inventory.`;
}

function useItem(item: Item): void {
    const state = loadTaskState();
    const inventory = inventoryFor(state);
    const count = inventory[item.id] ?? 0;
    if (count < 1) return;
    playSound(useSoundFor(item));
    if (count === 1) delete inventory[item.id];
    else inventory[item.id] = count - 1;
    state.inventory = inventory;
    state.ponyStats = currentPonyStats(state.ponyStats, item.effect);
    saveTaskState(state);
    renderPonyStats();
    renderItems();
    const nextFocus = document.getElementById(`inventory-${item.id}`) ??
        document.querySelector<HTMLElement>('.shop-items button') ?? $('.shop-tab.active');
    nextFocus.focus();
    $('.shop-status').textContent = `${item.name} used.`;
}

function describeEffect(item: Item): string {
    const { food, happiness } = item.effect;
    return [
        food === undefined ? '' : `Food +${food}`,
        happiness === undefined ? '' : `Happiness +${happiness}`,
    ].filter(Boolean).join(' · ');
}

function createItemCard(item: Item, count = 0): HTMLElement {
    const card = mode === 'inventory' ? document.createElement('button') : document.createElement('div');
    card.className = 'shop-item';

    let image: HTMLElement;
    if (item.image) {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = '';
        image = img;
    } else {
        image = document.createElement('span');
        image.textContent = item.icon;
        image.setAttribute('aria-hidden', 'true');
    }
    image.className = 'shop-item-image';

    const name = document.createElement('span');
    name.className = 'shop-item-name';
    name.textContent = item.name;

    const meta = document.createElement('span');
    meta.className = 'shop-item-meta';

    card.append(image, name, meta);

    if (card instanceof HTMLButtonElement) {
        card.type = 'button';
        card.id = `inventory-${item.id}`;
        card.classList.add('inventory-item');
        card.setAttribute('aria-label', `Use ${item.name}, quantity ${count}`);
        meta.textContent = `×${count}`;

        const tooltip = document.createElement('span');
        tooltip.className = 'inventory-tooltip';
        tooltip.id = `inventory-effect-${item.id}`;
        tooltip.setAttribute('role', 'tooltip');
        tooltip.textContent = describeEffect(item);
        card.setAttribute('aria-describedby', tooltip.id);
        card.append(tooltip);
        card.addEventListener('click', () => useItem(item));
    } else {
        const coin = document.createElement('img');
        coin.className = 'coin-icon';
        coin.src = coinIcon;
        coin.alt = 'Coins';
        meta.append(coin, String(item.price));
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'shop-item-use';
        button.textContent = 'Buy';
        button.setAttribute('aria-label', `Buy ${item.name} for ${item.price} coins`);
        button.addEventListener('click', () => buy(item));
        card.append(button);
    }

    return card;
}

function renderTabs(): void {
    const tabs = $('.shop-tabs');
    tabs.replaceChildren();

    for (const [index, category] of categories.entries()) {
        const tab = document.createElement('button');
        tab.style.setProperty('--tab-index', String(index));
        tab.type = 'button';
        tab.role = 'tab';
        tab.className = 'shop-tab';
        tab.textContent = category.name;
        const isActive = category.id === activeCategory;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
        tab.addEventListener('click', () => {
            activeCategory = category.id;
            $('.shop-status').textContent = '';
            render();
        });
        tabs.append(tab);
    }
}

function renderItems(): void {
    const list = $('.shop-items');
    list.replaceChildren();

    const cards: HTMLElement[] = [];

    if (mode === 'shop') {
        for (const item of items) {
            if (item.category === activeCategory) cards.push(createItemCard(item));
        }
    } else {
        for (const [id, count] of Object.entries(inventoryFor(loadTaskState()))) {
            const item = getItem(id);
            if (item && count > 0 && item.category === activeCategory) {
                cards.push(createItemCard(item, count));
            }
        }
    }

    if (cards.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'shop-empty';
        empty.textContent = mode === 'shop' ? 'Nothing here yet' : 'You have no items here yet';
        cards.push(empty);
    }

    list.append(...cards);
}

function render(): void {
    renderTabs();
    renderItems();
}

function open(newMode: Mode): void {
    mode = newMode;
    $('.shop-status').textContent = '';
    const container = $('.container');
    container.classList.add('shop-open');
    container.classList.toggle('mode-shop', mode === 'shop');
    container.classList.toggle('mode-inventory', mode === 'inventory');
    render();
}

function close(): void {
    mode = null;
    $('.container').classList.remove('shop-open', 'mode-shop', 'mode-inventory');
}

function init(): void {
    window.addEventListener('storage', event => {
        if (mode === 'inventory' && (event.key === taskStorageKey || event.key === 'inventory' || event.key === null)) {
            renderItems();
        }
    });
    $('.menu .shop-btn').addEventListener('click', () => open('shop'));
    $('.menu .inventory-btn').addEventListener('click', () => open('inventory'));
    $('.shop-back').addEventListener('click', close);
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && mode && !document.querySelector('.gift-overlay')) close();
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
