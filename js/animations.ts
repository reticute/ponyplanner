export function createAnimatedCounter(element: HTMLElement, duration = 500): (value: number) => void {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let target: number | undefined;
    let displayed = 0;
    let frameId = 0;

    function show(value: number): void {
        if (value === displayed && element.textContent === String(value)) return;
        displayed = value;
        element.textContent = String(value);
    }

    function finish(value: number): void {
        show(value);
        delete element.dataset.counterDirection;
    }

    return value => {
        const previousTarget = target;
        if (value === previousTarget) return;
        target = value;
        window.cancelAnimationFrame(frameId);

        if (previousTarget === undefined || reducedMotion.matches || document.hidden || duration <= 0) {
            finish(value);
            return;
        }

        const change = value - previousTarget;
        // If a new change reverses the direction, finish the old change when needed.
        const from = Math.sign(value - displayed) === Math.sign(change) ? displayed : previousTarget;
        show(from);
        element.dataset.counterDirection = change > 0 ? 'increase' : 'decrease';
        const startedAt = performance.now();

        function step(now: number): void {
            const progress = Math.min(1, Math.max(0, (now - startedAt) / duration));
            if (progress === 1 || reducedMotion.matches) {
                finish(value);
                return;
            }
            const eased = 1 - (1 - progress) ** 2;
            show(from + Math.trunc((value - from) * eased));
            frameId = window.requestAnimationFrame(step);
        }

        frameId = window.requestAnimationFrame(step);
    };
}
