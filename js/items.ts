//   id        унікальний рядок
//   name      назва під карткою
//   category  id вкладки з categories (думаю потім можна додати шось ще?)
//   price     ціна в монетах
//   image     шлях до картинки
//   effect    що робить предмет при використанні (поки не використовується)
//
// нова вкладка = новий об'єкт у categories

export const categories = [
    { id: 'food', name: 'Food' },
    { id: 'fun', name: 'Fun' },
] as const;

// бере id прямо з categories; нова вкладка додається автоматично
export type CategoryId = (typeof categories)[number]['id'];

export interface ItemEffect {
    food?: number;
    happiness?: number;
}

export interface Item {
    id: string;
    name: string;
    category: CategoryId;
    price: number;
    image: string | null;
    effect: ItemEffect;
}

export const items: Item[] = [
    { id: 'apple',   name: 'Apple',      category: 'food', price: 50,  image: null, effect: { food: 10 } },
    { id: 'carrot',  name: 'Carrot',     category: 'food', price: 69,  image: null, effect: { food: 15 } },
    { id: 'cake',    name: 'Cake',       category: 'food', price: 167, image: null, effect: { food: 40 } },
    { id: 'hay',     name: 'Hay bundle', category: 'food', price: 200, image: null, effect: { food: 60 } },
    //// --------------------- ^ їжа v предмети (поки нічого не працює)
    { id: 'ball',    name: 'Ball',       category: 'fun',  price: 80,  image: null, effect: { happiness: 15 } },
    { id: 'kite',    name: 'Kite',       category: 'fun',  price: 150, image: null, effect: { happiness: 30 } },
    { id: 'party',   name: 'Party horn', category: 'fun',  price: 220, image: null, effect: { happiness: 45 } },
];

export function getItem(id: string): Item | undefined {
    return items.find(item => item.id === id);
}
