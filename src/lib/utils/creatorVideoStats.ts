import type { SupabaseClient } from '@supabase/supabase-js';
import { ANIMATED_SHORTS_CATEGORY, ANIMATED_SHORTS_ENABLED } from '../constants/categories';
import { activityCount, type ActivityVideo } from './creatorActivity';
import { clipRows, readAnalytics } from './creatorAnalytics';

// Request per-clip counts only. Never download viewers, reactions or comment text.
// The legacy numeric fields "views" and "likes" also have namesakes in the schema.
const projection = `
    id, title, created_at, thumbnail_url, views_count, views,
    plays:views!fk_views_videos(count),
    stars:likes!likes_video_id_fkey(count),
    replies:comments!comments_video_id_fkey(count),
    saves:save_actions!save_actions_video_id_fkey(count)
`;

function countOf(rows: unknown) {
    const n = Array.isArray(rows) ? rows[0]?.count : undefined;
    if (!Number.isSafeInteger(n) || n < 0) throw new Error('Missing activity count');
    return n as number;
}

export async function fetchCreatorVideoStats(client: SupabaseClient, userId: string, alive: () => boolean) {
    const videos: ActivityVideo[] = [];
    const pageSize = 1000;
    let count: number | null = null;
    // The daily results may be missing without hiding the plain totals.
    const daily = client.rpc('creator_analytics').then(result => result.error ? null : result.data, () => null);
    try {
        do {
            let query = client.from('videos').select(projection, { count: 'exact' }).eq('user_id', userId);
            if (!ANIMATED_SHORTS_ENABLED) query = query.or(`category.is.null,category.neq.${ANIMATED_SHORTS_CATEGORY}`);
            const result = await query.order('id').range(videos.length, videos.length + pageSize - 1);
            if (result.error || result.count === null || !result.data) throw new Error('Video statistics unavailable');
            count = result.count;
            if (!result.data.length && videos.length < count) throw new Error('Incomplete statistics');
            for (const row of result.data) {
                videos.push({
                    id: row.id, title: row.title?.trim() || 'Untitled clip', thumbnailUrl: row.thumbnail_url || undefined,
                    createdAt: row.created_at || undefined,
                    // Event rows and legacy counters may describe the same playback.
                    views: Math.max(activityCount(row.views_count), activityCount(row.views), countOf(row.plays)),
                    likes: countOf(row.stars), comments: countOf(row.replies), saved: countOf(row.saves),
                });
            }
        } while (videos.length < count && alive());
        if (videos.length !== count || new Set(videos.map(video => video.id)).size !== count) {
            throw new Error('Video library changed while loading');
        }
        const analytics = readAnalytics(await daily, videos);
        if (analytics) {
            // The profile and the analytics screen show the same number of views.
            const views = new Map(clipRows(analytics, videos, 0, 'views').map(row => [row.id, row.views]));
            for (const video of videos) video.views = Math.max(activityCount(video.views), views.get(video.id) ?? 0);
        }
        return { videos, analytics, count, error: null };
    } catch {
        // A failed analytics request must not turn the profile into an empty account.
        if (count !== null || !alive()) return { videos: null, analytics: null, count, error: null };
        let fallback = client.from('videos').select('id', { head: true, count: 'exact' }).eq('user_id', userId);
        if (!ANIMATED_SHORTS_ENABLED) fallback = fallback.or(`category.is.null,category.neq.${ANIMATED_SHORTS_CATEGORY}`);
        const result = await fallback;
        return { videos: null, analytics: null, count: result.count, error: result.error };
    }
}
