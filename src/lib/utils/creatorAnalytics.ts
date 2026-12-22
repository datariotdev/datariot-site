import type { ActivityVideo } from './creatorActivity.ts';

export const METRICS = ['views', 'likes', 'replies', 'saves', 'followers'] as const;
export type Metric = typeof METRICS[number];
export type ClipMetric = Exclude<Metric, 'followers'>;
type Counted = ClipMetric | 'shown' | 'watchMs' | 'finished';
export type AnalyticsDay = { day: string; video: string } & Partial<Record<Counted, number>>;
export interface CreatorAnalytics { today: string; viewsSince: string | null; guestsSince?: string | null; days: AnalyticsDay[]; followers: { day: string; n: number }[] }

export const PERIODS = [{ days: 7, label: '7 days' }, { days: 28, label: '28 days' }, { days: 90, label: '90 days' }, { days: 0, label: 'All time' }] as const;
export type PeriodDays = typeof PERIODS[number]['days'];
export interface Bar { from: string; to: string; value: number }

const DAY = 86400000;
const parse = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => new Date(parse(day) + n * DAY).toISOString().slice(0, 10);
const n = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;

/** Keeps only what the screen understands; anything unexpected becomes an error, not a wrong number. */
export function readAnalytics(data: unknown, videos: readonly ActivityVideo[]): CreatorAnalytics | null {
    const raw = data as CreatorAnalytics | null;
    if (!raw || typeof raw.today !== 'string' || !Array.isArray(raw.days) || !Array.isArray(raw.followers)) return null;
    // Clips that are switched off on the site stay out of every number.
    const visible = new Set(videos.map(video => video.id));
    return { today: raw.today, viewsSince: raw.viewsSince ?? null, guestsSince: raw.guestsSince ?? null, days: raw.days.filter(row => visible.has(row.video)), followers: raw.followers };
}
function points(data: CreatorAnalytics, metric: Metric) {
    return metric === 'followers' ? data.followers.map(row => ({ day: row.day, value: n(row.n) })) : data.days.map(row => ({ day: row.day, value: n(row[metric]) }));
}
const sumBetween = (list: { day: string; value: number }[], from: string, to: string) => list.reduce((sum, { day, value }) => day >= from && day <= to ? sum + value : sum, 0);

export function periodStart(data: CreatorAnalytics, period: PeriodDays) {
    return period ? addDays(data.today, 1 - period) : '0000-01-01';
}
/** The total of a period and of the equally long one before it; `before` is null when that was not counted. */
export function periodTotal(data: CreatorAnalytics, metric: Metric, period: PeriodDays) {
    const list = points(data, metric), from = periodStart(data, period);
    const now = sumBetween(list, from, data.today);
    if (!period) return { now, before: null };
    const start = addDays(from, -period);
    // Days before guests were counted would make any growth look larger than it is.
    const comparable = [data.viewsSince, data.guestsSince].filter(Boolean).sort().pop();
    if (metric === 'views' && (!comparable || start < comparable)) return { now, before: null };
    return { now, before: sumBetween(list, start, addDays(from, -1)) };
}
/** Days for short periods, weeks for a quarter, months for all time. */
export function periodBars(data: CreatorAnalytics, metric: Metric, period: PeriodDays): Bar[] {
    const list = points(data, metric), bars: Bar[] = [];
    const add = (from: string, to: string) => bars.push({ from, to, value: sumBetween(list, from, to) });
    if (period) {
        const step = period > 28 ? 7 : 1;
        for (let to = data.today; to >= periodStart(data, period); to = addDays(to, -step)) {
            const from = addDays(to, 1 - step), first = periodStart(data, period);
            add(from < first ? first : from, to);
        }
        return bars.reverse();
    }
    const earliest = [...data.days.map(row => row.day), ...data.followers.map(row => row.day), addDays(data.today, -150)].sort()[0];
    let year = Number(earliest.slice(0, 4)), month = Number(earliest.slice(5, 7));
    const [lastYear, lastMonth] = data.today.split('-').map(Number);
    // Two years fit; what is older goes into the first bar, so the bars always add up to the total.
    const spare = (lastYear - year) * 12 + lastMonth - month - 23;
    if (spare > 0) { month += spare; year += Math.floor((month - 1) / 12); month = ((month - 1) % 12) + 1; }
    for (let first = true; year < lastYear || (year === lastYear && month <= lastMonth); first = false) {
        const from = `${year}-${String(month).padStart(2, '0')}-01`;
        month += 1; if (month > 12) { month = 1; year += 1; }
        const end = addDays(`${year}-${String(month).padStart(2, '0')}-01`, -1);
        add(first && spare > 0 ? earliest : from, end > data.today ? data.today : end);
    }
    return bars;
}
/** A round top of the scale and its whole-number lines. */
export function scaleTicks(most: number) {
    if (most <= 4) return Array.from({ length: Math.max(1, most) + 1 }, (_, i) => i);
    const rough = most / 4, power = 10 ** Math.floor(Math.log10(rough));
    const step = Math.max(1, [1, 2, 2.5, 5, 10].map(k => k * power).find(k => k >= rough && Number.isInteger(k)) ?? 10 * power);
    return Array.from({ length: Math.ceil(most / step) + 1 }, (_, i) => i * step);
}
export function watching(data: CreatorAnalytics, period: PeriodDays) {
    const from = periodStart(data, period), total = { shown: 0, views: 0, watchMs: 0, finished: 0 };
    for (const row of data.days) if (row.day >= from) for (const key of ['shown', 'views', 'watchMs', 'finished'] as const) total[key] += n(row[key]);
    return { ...total, averageMs: total.views ? total.watchMs / total.views : null, finishedShare: total.views ? total.finished / total.views : null };
}
export type ClipRow = Record<ClipMetric, number> & { id: string; title: string; createdAt?: string };
export function clipRows(data: CreatorAnalytics, videos: readonly ActivityVideo[], period: PeriodDays, sort: ClipMetric): ClipRow[] {
    const from = periodStart(data, period);
    const rows = new Map<string, ClipRow>(videos.map(({ id, title, createdAt }) => [id, { id, title, createdAt, views: 0, likes: 0, replies: 0, saves: 0 }]));
    for (const row of data.days) {
        const clip = row.day >= from ? rows.get(row.video) : undefined;
        if (clip) for (const key of ['views', 'likes', 'replies', 'saves'] as const) clip[key] += n(row[key]);
    }
    const all = (row: ClipRow) => row.views + row.likes + row.replies + row.saves;
    return [...rows.values()].sort((a, b) => b[sort] - a[sort] || all(b) - all(a) || (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
}
export function formatWatch(ms: number) {
    const seconds = Math.round(ms / 1000);
    if (seconds < 60) return `${seconds} sec`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return minutes < 10 && seconds % 60 ? `${minutes} min ${seconds % 60} sec` : `${minutes} min`;
    return `${(minutes / 60).toLocaleString('en', { maximumFractionDigits: 1 })} h`;
}
export function dateRange(from: string, to: string, months = false) {
    const show = (day: string, options: Intl.DateTimeFormatOptions) => new Date(parse(day)).toLocaleDateString('en', { ...options, timeZone: 'UTC' });
    if (months) return show(to, { month: 'long', year: 'numeric' });
    return from === to ? show(from, { month: 'short', day: 'numeric' }) : `${show(from, { month: 'short', day: 'numeric' })} – ${show(to, { month: 'short', day: 'numeric' })}`;
}
