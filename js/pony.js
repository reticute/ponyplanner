document.addEventListener('DOMContentLoaded', () => {
    const ponies = [
        'assets/pony/pony 1.png',
        'assets/pony/pony 2.png',
        'assets/pony/pony 3.png',
        'assets/concepts/concept-pony.png',
    ];

    const ponyImg = document.getElementById('ponyImg');
    const STORAGE_KEY = 'user_given_pony';
    let savedPony = localStorage.getItem(STORAGE_KEY);
    if (!savedPony) {
        const randomIndex = Math.floor(Math.random() * ponies.length);
        savedPony = ponies[randomIndex];
        localStorage.setItem(STORAGE_KEY, savedPony);
    }

    ponyImg.src = savedPony;
});
// тимчасова заміна скріпту який буде дарувати поні на першому заході на сайт потім щось треба зроибти фінтіфлюшне тіпа аааа коробочка трясеться розкривається випадає поні урааа конфеті