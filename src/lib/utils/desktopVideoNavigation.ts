/** One step per physical wheel gesture, including long trackpad momentum. */
export function createDesktopWheelGesture() {
    let accumulated = 0;
    let lastEventAt = -Infinity;
    let consumed = false;
    return (delta: number, mode: number, now: number): -1 | 0 | 1 => {
        if (!Number.isFinite(delta) || delta === 0) return 0;
        const gap = now - lastEventAt;
        const pixels = delta * (mode === 1 ? 16 : mode === 2 ? 720 : 1);
        // Trackpad inertia arrives in a tight stream. A distinct wheel tick or
        // a deliberate reversal should not be swallowed by the previous swipe.
        const reversed = Math.sign(pixels) !== Math.sign(accumulated);
        if (gap > 125 || (gap >= 75 && Math.abs(pixels) >= 48) || (reversed && Math.abs(pixels) >= 16)) {
            accumulated = 0;
            consumed = false;
        }
        lastEventAt = now;
        if (consumed) return 0;
        if (Math.sign(pixels) !== Math.sign(accumulated)) accumulated = 0;
        accumulated += pixels;
        if (Math.abs(accumulated) < 36) return 0;
        consumed = true;
        return accumulated > 0 ? 1 : -1;
    };
}

export function adjacentDesktopVideoId(ids: readonly string[], currentId: string, direction: -1 | 1): string | null {
    const current = ids.indexOf(currentId);
    const next = current < 0 ? (direction === 1 ? 0 : -1) : current + direction;
    return ids[next] ?? null;
}
