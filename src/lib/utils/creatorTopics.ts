import type { SupabaseClient } from '@supabase/supabase-js';
import { ANIMATED_SHORTS_CATEGORY, ANIMATED_SHORTS_ENABLED } from '../constants/categories';

export type CreatorTopic = { category: string; count: number };

// Reuse the profile's exact video count request. Fetch only category names,
// independently of the twelve playable clips loaded for each page of the grid.
export async function fetchCreatorTopics(client: SupabaseClient, userId: string, alive: () => boolean) {
    const counts = new Map<string, number>();
    const pageSize = 1000;
    let offset = 0;
    let count = 0;
    do {
        let query = client.from('videos').select('category', { count: 'exact' }).eq('user_id', userId);
        if (!ANIMATED_SHORTS_ENABLED) {
            query = query.or(`category.is.null,category.neq.${ANIMATED_SHORTS_CATEGORY}`);
        }
        const result = await query.order('id').range(offset, offset + pageSize - 1);
        if (result.error) throw result.error;
        const rows = result.data ?? [];
        count = result.count ?? rows.length;
        for (const { category } of rows) {
            if (category?.trim()) counts.set(category, (counts.get(category) ?? 0) + 1);
        }
        if (!rows.length) break;
        offset += rows.length;
    } while (offset < count && alive());

    const topics = Array.from(counts, ([category, count]) => ({ category, count }))
        .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
    return { count, topics, error: null };
}
