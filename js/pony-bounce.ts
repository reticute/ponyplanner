import { playSound } from './sound';

const squeakSound = '/assets/sound/squeak.mp3';
const pony = document.querySelector<HTMLImageElement>('#ponyImg');

pony?.addEventListener('click', () => {
    pony.classList.remove('bouncing');
    void pony.offsetWidth;
    pony.classList.add('bouncing');
    playSound(squeakSound);
});

pony?.addEventListener('animationend', () => pony.classList.remove('bouncing'));
