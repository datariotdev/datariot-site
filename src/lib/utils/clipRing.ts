/** Fewer clips than this stand in an arc with two ends instead of a closed ring. */
export const CLOSED_FROM = 5;

export function ringStep(count: number) {
    return count >= CLOSED_FROM ? (Math.PI * 2) / count : 0.95;
}
/** Which clip is in front at a position that may have gone round several times. */
export function ringIndex(position: number, count: number) {
    const at = Math.round(position);
    return count >= CLOSED_FROM ? ((at % count) + count) % count : Math.min(count - 1, Math.max(0, at));
}
/** Where a flick comes to rest: at most three clips further on. */
export function ringRest(position: number, clipsPerSecond: number, count: number) {
    const rest = Math.round(position + Math.min(3, Math.max(-3, clipsPerSecond * 0.22)));
    return count >= CLOSED_FROM ? rest : Math.min(count - 1, Math.max(0, rest));
}
/** The shortest way round to a clip. */
export function ringTarget(position: number, index: number, count: number) {
    if (count < CLOSED_FROM) return index;
    const at = Math.round(position);
    const ahead = (((index - at) % count) + count) % count;
    return at + (ahead > count / 2 ? ahead - count : ahead);
}
