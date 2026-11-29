import { useEffect, useState } from 'react';
import { supabase } from '../supabase/client';
import { ANIMATED_SHORTS_CATEGORY } from '../constants/categories';
import type { Insight } from './types';

export interface RelatedClip {
    id: string;
    title: string;
    author: string;
    thumbnailUrl?: string;
    /** Published with the article's response tag. */
    isResponse: boolean;
}

// PostgREST filter syntax treats these as operators; article terms never need them.
const safe = (term: string) => term.replace(/[%,()*\\.:]/g, ' ').trim();

/** Datariot clips that mention the article's topic or were posted as a response to it. */
export function useRelatedClips(insight: Insight | undefined) {
    const [result, setResult] = useState<{ slug: string; clips: RelatedClip[]; failed: boolean } | null>(null);
    const slug = insight?.slug;

    useEffect(() => {
        if (!insight || !supabase) return;
        let cancelled = false;
        const tag = insight.responseTag;
        const terms = [...insight.relatedTerms, tag].map(safe).filter(Boolean);
        const matches = terms.flatMap(term => [`title.ilike.%${term}%`, `description.ilike.%${term}%`]).join(',');
        (async () => {
            try {
                const { data, error } = await supabase
                    .from('videos')
                    .select('id,title,description,thumbnail_url,user_id')
                    .or(matches)
                    .or(`category.is.null,category.neq.${ANIMATED_SHORTS_CATEGORY}`)
                    .order('created_at', { ascending: false })
                    .limit(8);
                if (error) throw error;
                const rows: any[] = data ?? [];
                const ids = [...new Set(rows.map(row => row.user_id).filter(Boolean))];
                const names: Record<string, string> = {};
                if (ids.length) {
                    const { data: profiles } = await supabase.from('profiles').select('id,username,display_name').in('id', ids);
                    for (const profile of profiles ?? []) names[profile.id] = profile.display_name || profile.username || 'Datariot creator';
                }
                const clips = rows.map(row => ({
                    id: row.id,
                    title: (row.title || '').trim() || 'Untitled clip',
                    author: names[row.user_id] || 'Datariot creator',
                    thumbnailUrl: row.thumbnail_url || undefined,
                    isResponse: `${row.title ?? ''} ${row.description ?? ''}`.toLowerCase().includes(tag),
                }));
                clips.sort((a, b) => Number(b.isResponse) - Number(a.isResponse));
                if (!cancelled) setResult({ slug: insight.slug, clips, failed: false });
            } catch {
                if (!cancelled) setResult({ slug: insight.slug, clips: [], failed: true });
            }
        })();
        return () => { cancelled = true; };
        // The article object is static per slug.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slug]);

    const current = result && result.slug === slug ? result : null;
    return {
        clips: current?.clips ?? [],
        failed: current?.failed ?? false,
        loading: !!insight && !!supabase && !current,
    };
}
