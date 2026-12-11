import { playSound } from './sound.ts';

const PONIES = [
    'assets/pony/pony 1.png',
    'assets/pony/pony 2.png',
    'assets/pony/pony 3.png',
    'assets/concepts/concept-pony.png',
];

const STORAGE_KEY = 'user_given_pony';
const wow_sound = '/assets/sound/wow.mp3';
const gift_box = 'assets/giftbox2.png';
const confetti_colors = ['#ff5e7e', '#ffd23f', '#3bceac', '#4d9de0', '#b388eb', '#ff9f1c'];

function showPony(src) {
    const ponyImg = document.getElementById('ponyImg');
    if (ponyImg) ponyImg.src = src;
}

function pickRandomPony() {
    return PONIES[Math.floor(Math.random() * PONIES.length)];
}

function launchConfetti(container, count = 80) {
    for (let i = 0; i < count; i++) {
        const piece = document.createElement('span');
        piece.className = 'gift-confetti';
        piece.style.setProperty('--x', `${(Math.random() - 0.5) * 700}px`);
        piece.style.setProperty('--y', `${-150 - Math.random() * 350}px`);
        piece.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
        piece.style.setProperty('--d', `${1.4 + Math.random() * 1.2}s`);
        piece.style.background = confetti_colors[i % confetti_colors.length];
        container.appendChild(piece);
        piece.addEventListener('animationend', () => piece.remove());
    }
}

function openGiftPopup() {
    const overlay = document.createElement('div');
    overlay.className = 'gift-overlay';
    overlay.innerHTML = `
        <div class="gift-modal" role="dialog" aria-modal="true" aria-labelledby="gift-title">
            <h2 id="gift-title" class="gift-title">You've got a present!</h2>
            <p class="gift-hint">Click the box to open it</p>
            <div class="gift-stage">
                <button type="button" class="gift-box idle" aria-label="Open the gift">
                    <img src="${gift_box}" alt="Gift box">
                </button>
                <img class="gift-pony" alt="Your new pony" hidden>
                <div class="gift-confetti-layer"></div>
            </div>
            <button type="button" class="gift-accept" hidden>Take the pony</button>
        </div>
    `;
    document.body.appendChild(overlay);

    const box = overlay.querySelector('.gift-box');
    const pony = overlay.querySelector('.gift-pony');
    const title = overlay.querySelector('.gift-title');
    const hint = overlay.querySelector('.gift-hint');
    const accept = overlay.querySelector('.gift-accept');
    const confettiLayer = overlay.querySelector('.gift-confetti-layer');

    box.addEventListener('click', () => {
        box.disabled = true;
        hint.textContent = 'Something is moving inside...';
        box.classList.replace('idle', 'shaking');

        // анімація 
        box.addEventListener('animationend', () => {
            box.classList.replace('shaking', 'popping');

            const chosen = pickRandomPony();
            localStorage.setItem(STORAGE_KEY, chosen);
            showPony(chosen);

            pony.src = chosen;
            pony.hidden = false;
            title.textContent = 'Meet your new pony!';
            hint.textContent = '';
            launchConfetti(confettiLayer);
            playSound(wow_sound);

            setTimeout(() => {
                box.remove();
                accept.hidden = false;
                accept.focus();
            }, 500);
        }, { once: true });
    }, { once: true });

    accept.addEventListener('click', () => {
        overlay.classList.add('closing');
        overlay.addEventListener('animationend', () => overlay.remove(), { once: true });
    });
}

function init() {
    const savedPony = localStorage.getItem(STORAGE_KEY);
    if (savedPony) {
        showPony(savedPony);
    } else {
        openGiftPopup();
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
