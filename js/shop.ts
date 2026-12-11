// картки будуються автоматично з js/items.ts, міняти ТІЛЬКИ той файл!%:%?!::!?!!!!!!!

import { categories, items, getItem, type CategoryId, type Item } from './items';

type Mode = 'shop' | 'inventory';
type Inventory = Record<string, number>; // { [itemId]: кількість }

const INVENTORY_KEY = 'inventory';

let mode: Mode | null = null;
let activeCategory: CategoryId = categories[0].id;

// на случай помилок
function $<T extends Element = HTMLElement>(selector: string): T {
    const element = document.querySelector<T>(selector);
    if (!element) throw new Error(`Element not found: ${selector}`);
    return element;
}

function loadInventory(): Inventory {
    try {
        const data: unknown = JSON.parse(localStorage.getItem(INVENTORY_KEY) ?? '{}');
        return data && typeof data === 'object' ? (data as Inventory) : {};
    } catch {
        return {};
    }
}

function createItemCard(item: Item, count = 0): HTMLElement {
    const card = document.createElement('div');
    card.className = 'shop-item';

    let image: HTMLElement;
    if (item.image) {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = item.name;
        image = img;
    } else {
        image = document.createElement('div');
    }
    image.className = 'shop-item-image';

    const name = document.createElement('div');
    name.className = 'shop-item-name';
    name.textContent = item.name;

    const meta = document.createElement('div');
    meta.className = 'shop-item-meta';

    card.append(image, name, meta);

    if (mode === 'shop') {
        const coin = document.createElement('img');
        coin.className = 'coin-icon';
        coin.src = 'assets/icons/coin.png';
        coin.alt = 'Coins';
        meta.append(coin, String(item.price));
        // зробити: купівлю коли з'являться монети
    } else {
        meta.textContent = `x${count}`;

        const use = document.createElement('button');
        use.type = 'button';
        use.className = 'shop-item-use';
        use.textContent = 'Use';
        // зробити: застосування item.effect до поні
        card.append(use);
    }

    return card;
}

function renderTabs(): void {
    const tabs = $('.shop-tabs');
    tabs.replaceChildren();

    for (const category of categories) {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.role = 'tab';
        tab.className = 'shop-tab';
        tab.textContent = category.name;
        const isActive = category.id === activeCategory;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
        tab.addEventListener('click', () => {
            activeCategory = category.id;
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
        for (const [id, count] of Object.entries(loadInventory())) {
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
