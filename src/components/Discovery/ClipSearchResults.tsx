/** @jsxImportSource react */
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useInsightColors } from '../Insights/insightTheme';
import { VideoThumbnail } from '../VideoFeed/VideoThumbnail';
import { supabase } from '../../lib/supabase/client';
import { ANIMATED_SHORTS_CATEGORY } from '../../lib/constants/categories';
import { DATARIOT_MEDIA_HOST, feedSearchTerm, isDatariotVideoUrl } from '../../lib/utils/feed';

type Clip = { id: string; title: string; category: string | null; thumbnail_url: string | null; url: string; s3_url: string };
type Results = { term: string; clips: Clip[]; failed?: boolean; more?: boolean };

export function ClipSearchResults({ query }: { query: string }) {
    const c = useInsightColors();
    const router = useRouter();
    const term = feedSearchTerm(query);
    const [limit, setLimit] = useState(6);
    const [attempt, retry] = useState(0);
    const [result, setResult] = useState<Results | null>(null);

    useEffect(() => {
        if (!term) return;
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const prefix = (process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://uycrtobdewnscwazshcu.supabase.co') + '/storage/v1/object/public/videos/*';
                const { data, error } = await supabase.from('videos')
                    .select('id,title,category,thumbnail_url,url,s3_url')
                    .or(`title.ilike.%${term}%,description.ilike.%${term}%,category.ilike.%${term}%`)
                    .or([prefix, `https://${DATARIOT_MEDIA_HOST}/videos/*`].flatMap(p => [`url.like.${p}`, `s3_url.like.${p}`]).join(','))
                    .or(`category.is.null,category.neq.${ANIMATED_SHORTS_CATEGORY}`)
                    .not('user_id', 'is', null).neq('user_id', '00000000-0000-0000-0000-000000000000')
                    .order('created_at', { ascending: false }).order('id').limit(limit + 1).abortSignal(controller.signal);
                if (error) throw error;
                const clips = (data as Clip[]).filter(row => isDatariotVideoUrl(row.url) || isDatariotVideoUrl(row.s3_url));
                if (!controller.signal.aborted) setResult({ term, clips: clips.slice(0, limit), more: clips.length > limit });
            } catch {
                if (!controller.signal.aborted) setResult({ term, clips: [], failed: true });
            }
        }, 250);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [term, limit, attempt]);

    const current = result?.term === term ? result : null;
    return (
        <View style={s.section}>
            <Text accessibilityRole="header" aria-level={2} style={[s.heading, { color: c.text }]}>Clips</Text>
            {current?.clips.map(clip => (
                <Pressable key={clip.id} accessibilityRole="link" accessibilityLabel={`Watch ${clip.title}`}
                    onPress={() => router.push({ pathname: '/video-player', params: { videoId: clip.id } })}
                    style={[s.row, { borderColor: c.line }]}>
                    <View style={s.thumb}><VideoThumbnail thumbnailUrl={clip.thumbnail_url} title={clip.title}
                        videoUrl={isDatariotVideoUrl(clip.url) ? clip.url : clip.s3_url} /></View>
                    <View style={s.copy}>
                        <Text numberOfLines={2} style={[s.title, { color: c.text }]}>{clip.title || 'Untitled clip'}</Text>
                        {!!clip.category && <Text style={{ color: c.muted }}>{clip.category}</Text>}
                    </View>
                </Pressable>
            ))}
            {!current?.clips.length && <Text accessibilityLiveRegion="polite" style={{ color: c.muted }}>
                {current?.failed ? 'Couldn’t load clips.' : term && !current ? 'Searching clips…' : 'No matching clips.'}
            </Text>}
            {(current?.more || current?.failed) && <Pressable accessibilityRole="button" style={s.action}
                onPress={() => {
                    if (current.failed) {
                        setResult(null);
                        retry(value => value + 1);
                    } else {
                        setLimit(value => value + 6);
                    }
                }}>
                <Text style={[s.title, { color: c.accent }]}>{current.failed ? 'Try again' : 'More clips'}</Text>
            </Pressable>}
        </View>
    );
}

const s = StyleSheet.create({
    section: { marginHorizontal: 16, gap: 8 },
    heading: { fontFamily: 'Outfit_600SemiBold', fontSize: 26, marginBottom: 4 },
    row: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
    thumb: { width: 92, aspectRatio: 16 / 9, overflow: 'hidden', borderRadius: 8 },
    copy: { flex: 1, minWidth: 0, gap: 4 },
    title: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    action: { alignSelf: 'flex-start', paddingVertical: 10 },
});
