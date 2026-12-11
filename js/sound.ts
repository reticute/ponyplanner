// Програвання звуків. Кожен файл завантажується один раз, а для кожного програвання
// робиться копія, щоб швидкі повторні кліки не обривали попередній звук.

const cache = new Map<string, HTMLAudioElement>();

export function playSound(src: string | undefined, volume = 0.6): void {
    if (!src) return;

    let base = cache.get(src);
    if (!base) {
        base = new Audio(src);
        base.preload = 'auto';
        cache.set(src, base);
    }

    const audio = base.cloneNode() as HTMLAudioElement;
    audio.volume = volume;
    // браузер може заборонити звук (наприклад, без кліку користувача): просто мовчимо
    audio.play().catch(() => {});
}
