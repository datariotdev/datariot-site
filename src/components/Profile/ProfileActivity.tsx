import { navigationColors } from '../Navigation/navigationColors';
import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../../design-system/palette';
import type { Video } from '../../lib/supabase/hooks/useVideos';
import type { Post } from '../../lib/supabase/hooks/usePosts';
import { activityCount, formatActivity, rankActivity, summarizeActivity, type ActivitySort } from '../../lib/utils/creatorActivity';

type Props = {
    visible: boolean; onClose: () => void; videos: Video[]; posts: Post[]; loading: boolean; hasMore: boolean;
    error?: string | null; onRetry: () => void; onLoadMore: () => void; onVideo: (id: string) => void;
    onTheses: () => void; onCreate: () => void;
};
const sorts = [
    { key: 'views', label: 'Views' },
    { key: 'comments', label: 'Replies' },
    { key: 'saved', label: 'Saves' },
] as const;

export function ProfileActivity({ visible, onClose, videos, posts, loading, hasMore, error, onRetry, onLoadMore, onVideo, onTheses, onCreate }: Props) {
    const p = usePalette();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const compact = width < 620;
    const gutter = compact ? 16 : 24;
    const narrow = width < 360;
    const [sort, setSort] = useState<ActivitySort>('views');
    const totals = summarizeActivity(videos, posts);
    const ranked = rankActivity(videos, sort);
    const highest = ranked.length ? activityCount(ranked[0][sort]) : 0;
    const unavailable = loading || !!error;
    const { ink } = navigationColors(p.isDark);
    const summaryNumber = (value: number) => unavailable ? '—' : value < 10000 ? value.toLocaleString('en') : formatActivity(value);
    const compactMetrics = width < 390 && Math.max(totals.likes, totals.replies, totals.saves) >= 10000;
    const metricSize = compactMetrics ? (narrow ? 14 : 17) : compact ? 19 : 23;

    const leader = ranked[0];
    const leaderValue = leader ? activityCount(leader[sort]) : 0;
    const noun = sort === 'views' ? 'views' : sort === 'comments' ? 'replies' : 'saves';
    const headline = unavailable ? (error ? 'Couldn’t update your numbers just now.' : 'Counting…')
        : !videos.length ? 'Nothing published yet. Your first clip starts the count.'
        : totals.views === 0 ? `${videos.length} ${videos.length === 1 ? 'clip is' : 'clips are'} live. The first views will show up here.`
        : `${videos.length}${hasMore ? '+' : ''} ${videos.length === 1 ? 'clip' : 'clips'}, watched ${totals.views.toLocaleString('en')} ${totals.views === 1 ? 'time' : 'times'}.` +
            (leader && leaderValue > 0 ? ` “${leader.title}” leads with ${leaderValue.toLocaleString('en')} ${noun}.` : '');
    const stats = [
        { label: 'likes', value: totals.likes },
        { label: 'replies', value: totals.replies },
        { label: 'saves', value: totals.saves },
    ];
    const tint = p.isDark ? 'rgba(14,16,23,0.62)' : 'rgba(238,243,252,0.74)';

    return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <View style={[s.backdrop, { paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close creator activity" onPress={onClose} style={StyleSheet.absoluteFill} />
            <View accessibilityViewIsModal style={[s.panel, { backgroundColor: p.card }]}>
                <View style={[s.header, { paddingHorizontal: gutter }]}>
                    <Text style={[s.kicker, { color: p.sub, fontFamily: p.fonts.medium }]}>Creator activity · only you</Text>
                    {loading && <ActivityIndicator size="small" color={ink} />}
                    <Pressable accessibilityRole="button" accessibilityLabel="Close activity" onPress={onClose} hitSlop={8}
                        style={({ pressed }) => [s.close, pressed && s.pressed]}>
                        <Ionicons name="close" size={22} color={p.text} />
                    </Pressable>
                </View>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: gutter }}>
                    <View style={s.hero}>
                        <Text numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header"
                            accessibilityLabel={unavailable ? 'Video views unavailable' : totals.views.toLocaleString('en') + ' video views'}
                            style={[s.big, { color: p.text, fontFamily: p.fonts.semibold, fontSize: narrow ? 64 : compact ? 76 : 92, lineHeight: narrow ? 66 : compact ? 78 : 94 }]}>
                            {summaryNumber(totals.views)}
                        </Text>
                        <Text style={[s.bigLabel, { color: p.sub, fontFamily: p.fonts.medium }]}>views, all time</Text>
                    </View>
                    <Text style={[s.sentence, { color: p.text, fontFamily: p.fonts.regular }]}>{headline}</Text>

                    <View style={[s.stats, { borderColor: p.border }]}>
                        {stats.map((stat, i) => <View key={stat.label} style={[s.stat, i > 0 && [s.statDivider, { borderColor: p.border }]]}
                            accessible accessibilityLabel={stat.label + ', ' + (unavailable ? 'unavailable' : stat.value.toLocaleString('en'))}>
                            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: metricSize + 4, letterSpacing: -0.6 }}>{summaryNumber(stat.value)}</Text>
                            <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 13 }}>{stat.label}</Text>
                        </View>)}
                    </View>

                    {!!error && <Pressable accessibilityRole="button" disabled={loading} onPress={onRetry} style={[s.textButton, s.pressable]}>
                        <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 14 }}>Try again →</Text>
                    </Pressable>}

                    {!!ranked.length && <View accessibilityRole="tablist" accessibilityLabel="Rank clips by" style={s.rankBy}>
                        <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 14 }}>Ranked by</Text>
                        {sorts.map(item => {
                            const on = sort === item.key;
                            return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setSort(item.key)} hitSlop={6}
                                style={({ pressed }) => [s.rankOption, pressed && s.pressed]}>
                                <Text style={{ color: on ? p.text : p.faint, fontFamily: on ? p.fonts.semibold : p.fonts.regular, fontSize: 14,
                                    textDecorationLine: on ? 'underline' : 'none' }}>{item.label.toLowerCase()}</Text>
                            </Pressable>;
                        })}
                    </View>}

                    <View style={s.rows}>
                        {ranked.map((video, index) => {
                            const value = activityCount(video[sort]);
                            const share = highest > 0 && !unavailable ? value / highest : 0;
                            const views = activityCount(video.views), likes = activityCount(video.likes);
                            const replies = activityCount(video.comments), saves = activityCount(video.saved);
                            return <Pressable key={video.id} accessibilityRole="button"
                                accessibilityLabel={unavailable ? `Play ${video.title}` : `Play ${video.title}, ${views} views, ${likes} likes, ${replies} replies, ${saves} saves`}
                                onPress={() => onVideo(video.id)} style={({ pressed }) => [s.row, { backgroundColor: p.soft }, pressed && s.pressed]}>
                                {/* the clip's own cover is the bar: its width is the clip's share of the leader */}
                                {share > 0 && <View style={[s.fill, { width: `${Math.max(share * 100, 6)}%` }]}>
                                    {video.thumbnailUrl
                                        ? <Image source={{ uri: video.thumbnailUrl }} resizeMode="cover" style={s.cover} />
                                        : <View style={[StyleSheet.absoluteFill, { backgroundColor: ink, opacity: 0.28 }]} />}
                                    <View style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} />
                                    <View style={[s.fillEdge, { backgroundColor: ink }]} />
                                </View>}
                                <Text style={[s.place, { color: index === 0 && share > 0 ? ink : p.faint, fontFamily: p.fonts.semibold }]}>{index + 1}</Text>
                                <Text numberOfLines={1} style={[s.rowTitle, { color: p.text, fontFamily: p.fonts.medium }]}>{video.title}</Text>
                                <Text style={[s.rowValue, { color: p.text, fontFamily: p.fonts.semibold }]}>{unavailable ? '—' : formatActivity(value)}</Text>
                            </Pressable>;
                        })}
                    </View>

                    {!ranked.length && !loading && !error && <Pressable accessibilityRole="button" onPress={onCreate} style={[s.textButton, s.pressable]}>
                        <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 15 }}>Publish your first clip →</Text>
                    </Pressable>}
                    {hasMore && !error && <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} disabled={loading} onPress={onLoadMore} style={[s.textButton, s.pressable]}>
                        <Text style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 13 }}>{loading ? 'Loading…' : 'Count older clips too'}</Text>
                    </Pressable>}

                    <Pressable accessibilityRole="button" onPress={onTheses} style={({ pressed }) => [s.theses, { borderTopColor: p.border }, pressed && s.pressed]}>
                        <Text style={{ flex: 1, color: p.text, fontFamily: p.fonts.regular, fontSize: 15 }}>
                            <Text style={{ fontFamily: p.fonts.semibold }}>{posts.length} {posts.length === 1 ? 'thesis' : 'theses'}</Text>
                            <Text style={{ color: p.sub }}>{loading ? '' : `, ${totals.thesisReplies.toLocaleString('en')} ${totals.thesisReplies === 1 ? 'reply' : 'replies'}`}</Text>
                        </Text>
                        <Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 14 }}>Open →</Text>
                    </Pressable>
                </ScrollView>
            </View>
        </View>
    </Modal>;
}

const s = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(10,20,37,0.42)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
    panel: { width: '100%', maxWidth: 640, maxHeight: '100%', borderRadius: 26, overflow: 'hidden' },
    header: { flexDirection: 'row', alignItems: 'center', paddingTop: 16, paddingBottom: 2, gap: 8 },
    kicker: { flex: 1, fontSize: 13, letterSpacing: 0.1 },
    pressed: { opacity: 0.55 },
    pressable: {},
    close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', marginRight: -8 },
    hero: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 6, flexWrap: 'wrap' },
    big: { letterSpacing: -4 },
    bigLabel: { fontSize: 15, paddingBottom: 12 },
    sentence: { fontSize: 17, lineHeight: 25, letterSpacing: -0.2, marginTop: 6 },
    stats: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, marginTop: 20, paddingVertical: 14 },
    stat: { flex: 1, minWidth: 0, gap: 1, paddingLeft: 0 },
    statDivider: { borderLeftWidth: StyleSheet.hairlineWidth, paddingLeft: 14 },
    textButton: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', marginTop: 10 },
    rankBy: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 24, marginBottom: 10 },
    rankOption: { minHeight: 32, justifyContent: 'center' },
    rows: { gap: 6 },
    row: { height: 54, borderRadius: 12, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 },
    fill: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
    // the cover spans the whole row; the fill only reveals the clip's share of it
    cover: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 640 },
    fillEdge: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 2 },
    place: { width: 16, fontSize: 14, fontVariant: ['tabular-nums'] },
    rowTitle: { flex: 1, minWidth: 0, fontSize: 14 },
    rowValue: { fontSize: 15, fontVariant: ['tabular-nums'] },
    theses: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, marginTop: 22, borderTopWidth: StyleSheet.hairlineWidth },
});
