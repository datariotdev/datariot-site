import { useEffect, useState } from 'react';
import { supabase } from '../supabase/client';
import { BUNDLED_REELS, BUNDLED_YOUTUBE, CuratedReel, combineCuratedSources, curatedSource } from './reels';

const BUNDLED_SELECTION = combineCuratedSources(BUNDLED_REELS, BUNDLED_YOUTUBE);

export function useCuratedReels(enabled: boolean, category?: string | null) {
    const [selection, setSelection] = useState<CuratedReel[]>(BUNDLED_SELECTION);

    useEffect(() => {
        if (!enabled || !supabase) return;
        let cancelled = false;
        const load = async () => {
            try {
                const { data, error } = await supabase.from('curated_reels')
                    .select('source_url,title,title_ru,creator,category,topic,language,duration_seconds,position')
                    .eq('is_active', true).order('position', { ascending: true }).limit(500);
                if (error) throw error;
                if (!cancelled) {
                    const rows: CuratedReel[] = data ?? [];
                    const kind = (row: CuratedReel) => curatedSource(row.source_url)?.kind;
                    // The table moderates the Instagram selection: an empty answer stays empty.
                    // YouTube rows from the table come first; the shipped YouTube selection follows.
                    setSelection(combineCuratedSources(
                        rows.filter(row => kind(row) === 'instagram'),
                        [...rows.filter(row => kind(row) === 'youtube'), ...BUNDLED_YOUTUBE],
                    ));
                }
            } catch {
                // The shipped public selection keeps Expo/offline previews useful.
            }
        };
        void load();
        return () => { cancelled = true; };
    }, [enabled]);

    return enabled ? selection.filter(reel => !category || reel.category === category) : [];
}
