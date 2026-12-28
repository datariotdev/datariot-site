import type { CreatorAnalytics } from './creatorAnalytics.ts';

export const OWNER_METRICS = ['signups', 'uploads', 'likes', 'comments'] as const;
export type OwnerMetric = typeof OWNER_METRICS[number];
const COUNTS = ['people', 'signedIn', 'active7', 'active30', 'uploaders'] as const;
export type OwnerStats = { today: string; days: { day: string; kind: OwnerMetric; n: number }[] } & Record<typeof COUNTS[number], number>;

/** Keeps only what the screen understands; null also when the database says this account is not the owner's. */
export function readOwnerStats(data: unknown): OwnerStats | null {
    const raw = data as OwnerStats | null;
    if (!raw || typeof raw.today !== 'string' || !Array.isArray(raw.days) || COUNTS.some(key => typeof raw[key] !== 'number')) return null;
    return raw;
}

/** One number over time, in the shape the period and chart helpers of the creator analytics already read. */
export const ownerSeries = (stats: OwnerStats, metric: OwnerMetric): CreatorAnalytics => ({
    today: stats.today, viewsSince: null, days: [],
    followers: stats.days.filter(row => row.kind === metric).map(({ day, n }) => ({ day, n })),
});
