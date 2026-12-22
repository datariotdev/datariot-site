import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase/client';
import { useAuth } from '../supabase/hooks/useAuth';

export interface VideoSuggestion {
    id: string;
    url: string;
    note: string | null;
    created_at: string;
    username: string | null;
    display_name: string | null;
    stars: number;
    starred: boolean;
    mine: boolean;
}

export function suggestionHost(url: string) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}

/** A loose check before the database's own: a web link, with a dot in the host. */
export function normalizeSuggestionUrl(input: string): string | null {
    const raw = input.trim();
    if (!raw) return null;
    try {
        const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
        if (!/^https?:$/.test(url.protocol) || !url.hostname.includes('.')) return null;
        return url.toString();
    } catch {
        return null;
    }
}

/** Viewer picks for one feed category: list, suggest, star. Quietly unavailable until the tables exist. */
export function useVideoSuggestions(category: string | null | undefined) {
    const { user } = useAuth();
    const [items, setItems] = useState<VideoSuggestion[]>([]);
    const [available, setAvailable] = useState(true);
    const [loading, setLoading] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!category || !user || !supabase) return;
        let active = true;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loading flag for a new category
        setLoading(true);
        supabase.rpc('category_suggestions', { p_category: category }).then(({ data, error }: { data: VideoSuggestion[] | null; error: unknown }) => {
            if (!active) return;
            setLoading(false);
            if (error) {
                // The feature ships before its migration runs everywhere: hide it instead of erroring.
                setAvailable(false);
                return;
            }
            setAvailable(true);
            setItems(((data ?? []) as VideoSuggestion[]).map(item => ({ ...item, stars: Number(item.stars) || 0 })));
        });
        return () => { active = false; };
    }, [category, user, attempt]);

    const suggest = useCallback(async (url: string, note: string) => {
        if (!category || !user || !supabase) throw new Error('Sign in to suggest a video.');
        const { error } = await supabase.from('video_suggestions').insert({ category, url, note: note.trim() || null });
        if (error) {
            if (error.code === '23505') throw new Error('Someone already suggested this one — give it a star.');
            throw new Error('Couldn’t send your suggestion. Try again.');
        }
        setAttempt(value => value + 1);
    }, [category, user]);

    const toggleStar = useCallback(async (item: VideoSuggestion) => {
        if (!user || !supabase) return;
        const starred = !item.starred;
        setItems(list => list.map(entry => entry.id === item.id ? { ...entry, starred, stars: entry.stars + (starred ? 1 : -1) } : entry));
        const { error } = starred
            ? await supabase.from('video_suggestion_votes').insert({ suggestion_id: item.id })
            : await supabase.from('video_suggestion_votes').delete().eq('suggestion_id', item.id).eq('user_id', user.id);
        if (error) setItems(list => list.map(entry => entry.id === item.id ? item : entry));
    }, [user]);

    return { items: category ? items : [], available: Boolean(category && user && available), loading, suggest, toggleStar };
}
