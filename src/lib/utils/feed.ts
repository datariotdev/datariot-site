const DATARIOT_STORAGE_HOST = (() => {
    try {
        return new URL(process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://uycrtobdewnscwazshcu.supabase.co').hostname.toLowerCase();
    } catch {
        return 'uycrtobdewnscwazshcu.supabase.co';
    }
})();

/** Second home for clips: Datariot's Cloudflare R2 bucket, with the same paths as the storage bucket. */
export const DATARIOT_MEDIA_HOST = 'pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev';

/** Only remote HTTPS media from database records may be opened by a player. */
export function remoteMediaUrl(value: unknown): string | undefined {
    if (typeof value !== 'string' || value.length > 8192) return undefined;
    try {
        const url = new URL(value.trim());
        if (url.protocol !== 'https:' || url.username || url.password) return undefined;
        return url.href;
    } catch {
        return undefined;
    }
}

/** Only videos in Datariot's own two stores are playable; external sources are excluded. */
export function isDatariotVideoUrl(value: unknown): boolean {
    const href = remoteMediaUrl(value);
    if (!href) return false;
    const url = new URL(href);
    if (url.port) return false;
    const host = url.hostname.toLowerCase();
    return (host === DATARIOT_STORAGE_HOST && url.pathname.startsWith('/storage/v1/object/public/videos/'))
        || (host === DATARIOT_MEDIA_HOST && url.pathname.startsWith('/videos/'));
}

/** PostgREST's OR expression is a filter language, so never interpolate raw input. */
export function feedSearchTerm(value: string): string {
    return value.normalize('NFKC').replace(/[^\p{L}\p{N}\s#-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

export function playableFeedRecord(record: { url?: unknown; s3_url?: unknown; user_id?: unknown }): boolean {
    const url = remoteMediaUrl(record.url || record.s3_url);
    if (!url || typeof record.user_id !== 'string' || !record.user_id || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(record.user_id)) return false;
    return isDatariotVideoUrl(url)
        && !/BigBuckBunny|ElephantsDream|\/sample\/|big-buck-bunny|placeholder|имя-бакета/i.test(`${record.url || record.s3_url} ${url}`);
}

export function uniqueById<T extends { id: string }>(items: T[]): T[] {
    const unique = new Map<string, T>();
    for (const item of items) if (!unique.has(item.id)) unique.set(item.id, item);
    return Array.from(unique.values());
}

export async function collectPlayablePages<T extends { url?: unknown; s3_url?: unknown; user_id?: unknown }>(
    startPage: number,
    fetchPage: (page: number) => Promise<T[]>,
    signal: AbortSignal,
) {
    let cursor = startPage;
    const rows: T[] = [];
    let hasMore = true;
    do {
        if (signal.aborted) throw new Error('Request cancelled');
        const page = await fetchPage(cursor);
        if (signal.aborted) throw new Error('Request cancelled');
        rows.push(...page.filter(playableFeedRecord));
        hasMore = page.length === 12;
        cursor++;
    } while (!rows.length && hasMore);
    return { rows, nextPage: cursor, hasMore };
}
