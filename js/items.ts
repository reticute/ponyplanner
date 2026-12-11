//   id        унікальний рядок
//   name      назва під карткою
//   category  id вкладки з categories (думаю потім можна додати шось ще?)
//   price     ціна в монетах
//   image     шлях до картинки
//   effect    що робить предмет при використанні
//   useSound  (необов'язково) свій звук при використанні; якщо нема, грає звук категорії з categoryUseSounds
//
// нова вкладка = новий об'єкт у categories

export const categories = [
    { id: 'food', name: 'Food' },
    { id: 'fun', name: 'Fun' },
] as const;

// бере id прямо з categories; нова вкладка додається автоматично
export type CategoryId = (typeof categories)[number]['id'];

// звук при використанні для всієї категорії (категорія без запису - без звуку)
export const categoryUseSounds: Partial<Record<CategoryId, string>> = {
    food: '/assets/sound/chew.mp3',
};

// звук при купівлі будь-якого предмета
export const buySound = '/assets/sound/checkout.mp3';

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
    icon: string;
    effect: ItemEffect;
    useSound?: string;
}

export const items: Item[] = [
    { id: 'apple',   name: 'Apple',      category: 'food', price: 50,  image: '/assets/items/food/apple.png', icon: '🍎', effect: { food: 10 } },
    { id: 'carrot',  name: 'Carrot',     category: 'food', price: 69,  image: '/assets/items/food/carrot.png', icon: '🥕', effect: { food: 15 } },
    { id: 'cake',    name: 'Cake',       category: 'food', price: 167, image: '/assets/items/food/cake.png', icon: '🍰', effect: { food: 40 } },
    { id: 'hay',     name: 'Hay bundle', category: 'food', price: 200, image: '/assets/items/food/hay bundle.png', icon: '🌾', effect: { food: 60 } },
    { id: 'zapapple',     name: 'Zap Apple', category: 'food', price: 500, image: '/assets/items/food/zapapple.png', icon: '⚡', effect: { food: 100 } },
    //// --------------------- ^ їжа v предмети
    { id: 'ball',    name: 'Ball',       category: 'fun',  price: 80,  image: '/assets/items/fun/ball.png', icon: '⚽', effect: { happiness: 15 } },
    { id: 'kite',    name: 'Kite',       category: 'fun',  price: 150, image: '/assets/items/fun/kite.png', icon: '🪁', effect: { happiness: 30 } },
    { id: 'party',   name: 'Party horn', category: 'fun',  price: 220, image: '/assets/items/fun/partyhorn.png', icon: '🎉', effect: { happiness: 45 }, useSound: '/assets/sound/horn.mp3' },
];

export function getItem(id: string): Item | undefined {
    return items.find(item => item.id === id);
}

export function useSoundFor(item: Item): string | undefined {
    return item.useSound ?? categoryUseSounds[item.category];
}
