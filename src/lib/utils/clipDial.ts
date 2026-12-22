import { activityCount, type ActivitySort, type ActivityVideo } from './creatorActivity.ts';

export type DialMetric = 'all' | ActivitySort;
export const REACTIONS = ['likes', 'comments', 'saved'] as const;
/** The dial always has at least this many marks; the free ones wait for the next clips. */
export const MIN_MARKS = 40;
const MOST_MARKS = 144;

export function dialValue(clip: ActivityVideo, metric: DialMetric) {
    return metric === 'all' ? REACTIONS.reduce((sum, key) => sum + activityCount(clip[key]), 0) : activityCount(clip[metric]);
}
/** Clips in the order they were published. A large library keeps its strongest and its newest. */
export function dialClips(videos: readonly ActivityVideo[]) {
    const time = (clip: ActivityVideo) => Date.parse(clip.createdAt ?? '') || 0;
    const newest = [...videos].sort((a, b) => time(b) - time(a));
    if (newest.length <= MOST_MARKS) return newest.reverse();
    const weight = (clip: ActivityVideo) => dialValue(clip, 'all') * 1000 + activityCount(clip.views);
    const strongest = [...newest].sort((a, b) => weight(b) - weight(a)).slice(0, MOST_MARKS / 2).filter(clip => weight(clip) > 0);
    const kept = new Set(strongest);
    for (const clip of newest) { if (kept.size >= MOST_MARKS) break; kept.add(clip); }
    return newest.filter(clip => kept.has(clip)).reverse();
}
/** 0 for nothing, otherwise from a clearly visible ray up to the full length. */
export function rayShare(value: number, most: number) {
    return value > 0 && most > 0 ? 0.3 + 0.7 * Math.sqrt(value / most) : 0;
}
export function dialMarks(count: number) { return Math.max(MIN_MARKS, count); }

/** A full dial goes round for ever; one with free marks stops at its first and last clip. */
export function dialRest(turn: number, count: number) {
    return count >= MIN_MARKS ? Math.round(turn) : Math.max(0, Math.min(count - 1, Math.round(turn)));
}
export function dialIndex(turn: number, count: number) {
    const at = dialRest(turn, count);
    return ((at % count) + count) % count;
}
/** The shortest way from here to a clip. */
export function dialTarget(turn: number, index: number, count: number) {
    if (count < MIN_MARKS) return index;
    const at = Math.round(turn);
    const ahead = (((index - at) % count) + count) % count;
    return at + (ahead > count / 2 ? ahead - count : ahead);
}
/** The month names of a dial, each at the first clip of its month and at least `room` marks apart. */
export function dialMonths(dates: readonly (string | undefined)[], room: number, round: boolean) {
    const names: Record<number, string> = {};
    let written = -Infinity, before = '';
    dates.forEach((value, i) => {
        if (!value) return;
        const date = new Date(value), month = `${date.getFullYear()}-${date.getMonth()}`;
        if (month === before) return;
        before = month;
        if (i - written < room || (round && i > 0 && dates.length - i < room)) return;
        written = i;
        names[i] = date.toLocaleDateString('en', { month: 'short' });
    });
    // One name alone tells nothing about the order.
    return Object.keys(names).length > 1 ? names : {};
}
/** The next clip in a direction that has something to show. */
export function dialNext(values: readonly number[], from: number, direction: 1 | -1) {
    for (let step = 1; step <= values.length; step++) {
        const at = (((from + step * direction) % values.length) + values.length) % values.length;
        if (values[at] > 0) return at;
    }
    return from;
}
