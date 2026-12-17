import { LOGO_ICE, LOGO_INK, navigationColors } from '../Navigation/navigationColors';
import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../../design-system/palette';
import type { Video } from '../../lib/supabase/hooks/useVideos';
import type { Post } from '../../lib/supabase/hooks/usePosts';
import { activityCount, formatActivity, rankActivity, summarizeActivity, type ActivitySort } from '../../lib/utils/creatorActivity';
import { ProfilePreview } from './ProfilePreview';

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
    const hoverStyle = ({ hovered, pressed }: any) => ({ opacity: pressed ? 0.65 : 1, backgroundColor: hovered ? p.soft : 'transparent' });

    // The hero chart: one bar per loaded clip, in feed order, scaled to the busiest clip.
    const bars = videos.slice(0, 14).map(video => activityCount(video.views));
    const peak = Math.max(1, ...bars);
    const tiles = [
        { label: 'Likes', value: totals.likes, icon: 'sparkles' as const },
        { label: 'Replies', value: totals.replies, icon: 'chatbubble' as const },
        { label: 'Saves', value: totals.saves, icon: 'bookmark' as const },
    ];

    return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <View style={[s.backdrop, { paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close creator activity" onPress={onClose} style={StyleSheet.absoluteFill} />
            <View accessibilityViewIsModal style={[s.panel, { backgroundColor: p.card }]}>
                <View style={[s.header, { paddingHorizontal: gutter }]}>
                    <View style={{ flex: 1, gap: 2 }}>
                        <Text accessibilityRole="header" style={[s.heading, { color: p.text, fontFamily: p.fonts.semibold, fontSize: compact ? 22 : 26 }]}>Creator activity</Text>
                        <View style={s.scopeInline}>
                            <Ionicons name="lock-closed" size={11} color={p.faint} />
                            <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 12 }}>Only you · All time</Text>
                            {loading && <ActivityIndicator size="small" color={ink} style={{ marginLeft: 4, transform: [{ scale: 0.7 }] }} />}
                        </View>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel="Close activity" onPress={onClose}
                        style={({ pressed }) => [s.close, { backgroundColor: p.soft }, pressed && s.pressed]}>
                        <Ionicons name="close" size={19} color={p.text} />
                    </Pressable>
                </View>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: gutter }}>
                    <LinearGradient colors={['#34486A', LOGO_INK, '#1B2537']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={[s.hero, { padding: compact ? 18 : 24 }]}>
                        <View style={s.heroGlow} />
                        <View style={s.heroTop}>
                            <View style={{ flex: 1, gap: 2 }}>
                                <Text style={{ color: LOGO_ICE + 'CC', fontFamily: p.fonts.medium, fontSize: 13 }}>Total views</Text>
                                <Text numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={unavailable ? undefined : totals.views.toLocaleString('en') + ' video views'}
                                    style={[s.viewCount, { fontFamily: p.fonts.semibold, fontSize: narrow ? 40 : compact ? 50 : 60 }]}>
                                    {summaryNumber(totals.views)}
                                </Text>
                            </View>
                            <View style={s.clipsPill}>
                                <Ionicons name="film-outline" size={13} color={LOGO_ICE} />
                                <Text style={{ color: LOGO_ICE, fontFamily: p.fonts.medium, fontSize: 12 }}>{videos.length}{hasMore ? '+' : ''} {videos.length === 1 ? 'clip' : 'clips'}</Text>
                            </View>
                        </View>
                        <View accessible accessibilityLabel={bars.length ? `Views per clip: ${bars.join(', ')}` : 'No clips yet'} style={s.chart}>
                            {(bars.length ? bars : Array.from({ length: 10 }, () => 0)).map((v, i) => (
                                <View key={i} style={s.barSlot}>
                                    <View style={[s.bar, { height: `${Math.max(8, (v / peak) * 100)}%`, backgroundColor: v > 0 ? LOGO_ICE : LOGO_ICE + '30' }]} />
                                </View>
                            ))}
                        </View>
                        <Text style={{ color: LOGO_ICE + '99', fontFamily: p.fonts.regular, fontSize: 11, marginTop: 8 }}>
                            {unavailable ? (error ? 'Couldn’t update activity' : 'Updating…') : totals.views > 0 ? 'Views per clip, newest first' : 'Your first views will light up these bars'}
                        </Text>
                    </LinearGradient>

                    <View style={s.tiles}>
                        {tiles.map(tile => <View key={tile.label} style={[s.tile, { backgroundColor: p.cardHigh }]}
                            accessible accessibilityLabel={tile.label + ', ' + (unavailable ? 'Unavailable' : tile.value.toLocaleString('en'))}>
                            <View style={[s.tileIcon, { backgroundColor: p.isDark ? '#2B3B55' : '#DDE8F7' }]}>
                                <Ionicons name={tile.icon} size={14} color={ink} />
                            </View>
                            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: metricSize + 3, marginTop: 10 }}>{summaryNumber(tile.value)}</Text>
                            <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 12 }}>{tile.label}</Text>
                        </View>)}
                    </View>

                    {!!error && <Pressable accessibilityRole="button" disabled={loading} onPress={onRetry} style={[s.loadMore, { backgroundColor: p.cardHigh }]}>
                        <Ionicons name="refresh-outline" size={16} color={ink} /><Text style={{ color: ink, fontFamily: p.fonts.medium }}>Retry activity</Text>
                    </Pressable>}

                    <View style={s.sectionHead}>
                        <Text accessibilityRole="header" style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 18, letterSpacing: -0.4 }}>
                            {highest > 0 && !unavailable ? 'Top clips' : 'Your clips'}
                        </Text>
                        {!!ranked.length && <View accessibilityRole="tablist" accessibilityLabel="Sort clips by" style={[s.segment, { backgroundColor: p.soft }]}>
                            {sorts.map(item => {
                                const on = sort === item.key;
                                return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setSort(item.key)}
                                    style={({ pressed }) => [s.segmentItem, on && [s.segmentOn, { backgroundColor: p.card }], pressed && s.pressed]}>
                                    <Text style={{ color: on ? p.text : p.sub, fontFamily: on ? p.fonts.semibold : p.fonts.medium, fontSize: 12 }}>{item.label}</Text>
                                </Pressable>;
                            })}
                        </View>}
                    </View>
                    {ranked.map((video, index) => {
                        const value = activityCount(video[sort]);
                        const likes = activityCount(video.likes);
                        const replies = activityCount(video.comments);
                        const saves = activityCount(video.saved);
                        const views = activityCount(video.views);
                        const lead = highest > 0 && index === 0 && value > 0 && !unavailable;
                        return <Pressable key={video.id} accessibilityRole="button"
                            accessibilityLabel={unavailable ? `Play ${video.title}` : `Play ${video.title}, ${views} views, ${likes} likes, ${replies} replies, ${saves} saves`}
                            onPress={() => onVideo(video.id)} style={state => [s.clip, hoverStyle(state)]}>
                            <Text style={[s.rank, { color: lead ? ink : p.faint, fontFamily: p.fonts.semibold }]}>{String(index + 1).padStart(2, '0')}</Text>
                            <View style={s.preview}>
                                <ProfilePreview thumbnail={video.thumbnailUrl} videoUrl={video.videoUrl} title={video.title} />
                                <View style={s.play}><Ionicons name="play" size={9} color="#FFF" /></View>
                            </View>
                            <View style={s.clipCopy}>
                                <Text numberOfLines={2} style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 14, lineHeight: 18 }}>{video.title}</Text>
                                {!unavailable && <View style={s.details}>
                                    <ClipStat icon="play-outline" value={views} color={sort === 'views' ? p.text : p.sub} />
                                    <ClipStat icon="chatbubble-outline" value={replies} color={sort === 'comments' ? p.text : p.sub} />
                                    <ClipStat icon="bookmark-outline" value={saves} color={sort === 'saved' ? p.text : p.sub} />
                                </View>}
                                {!unavailable && highest > 0 && <View style={[s.track, { backgroundColor: p.soft }]}>
                                    <View style={{ height: '100%', width: `${(value / highest) * 100}%`, backgroundColor: ink, borderRadius: 2 }} />
                                </View>}
                            </View>
                            {lead && <View style={[s.leadBadge, { backgroundColor: p.isDark ? '#2B3B55' : '#DDE8F7' }]}>
                                <Ionicons name="trophy" size={12} color={ink} />
                            </View>}
                        </Pressable>;
                    })}
                    {!ranked.length && !loading && !error && <View style={[s.empty, { backgroundColor: p.cardHigh }]}>
                        <View style={[s.emptyIcon, { backgroundColor: p.card }]}><Ionicons name="play-outline" size={24} color={ink} /></View>
                        <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 18 }}>No clips yet</Text>
                        <Text style={{ color: p.sub, fontFamily: p.fonts.regular, lineHeight: 20, fontSize: 13, textAlign: 'center' }}>Publish a clip. Its views, replies and saves will appear here.</Text>
                        <Pressable accessibilityRole="button" onPress={onCreate} style={[s.primary, { backgroundColor: LOGO_INK }]}>
                            <Ionicons name="add" size={17} color={LOGO_ICE} /><Text style={{ color: LOGO_ICE, fontFamily: p.fonts.medium, fontSize: 13 }}>Create a clip</Text>
                        </Pressable>
                    </View>}
                    {hasMore && !error && <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} disabled={loading} onPress={onLoadMore} style={[s.loadMore, { backgroundColor: p.cardHigh }]}>
                        <Ionicons name="add-outline" size={16} color={ink} /><Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 12 }}>{loading ? 'Loading…' : 'Include more clips in your activity'}</Text>
                    </Pressable>}
                    <Pressable accessibilityRole="button" onPress={onTheses} style={({ pressed }) => [s.conversations, { backgroundColor: p.cardHigh }, pressed && s.pressed]}>
                        <View style={[s.conversationIcon, { backgroundColor: p.card }]}><Ionicons name="document-text-outline" size={20} color={ink} /></View>
                        <View style={{ flex: 1, gap: 3 }}>
                            <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 15 }}>Your theses</Text>
                            <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 12 }}>{loading ? 'Updating theses…' : `${posts.length} ${posts.length === 1 ? 'thesis' : 'theses'} · ${totals.thesisReplies.toLocaleString('en')} replies`}</Text>
                        </View>
                        <Ionicons name="arrow-forward" size={17} color={ink} />
                    </Pressable>
                </ScrollView>
            </View>
        </View>
    </Modal>;
}

function ClipStat({ icon, value, color }: { icon?: 'play-outline' | 'chatbubble-outline' | 'bookmark-outline'; value: number; color: string }) {
    return <View style={s.detail}>
        {icon ? <Ionicons name={icon} size={13} color={color} /> : <Text style={{ color, fontSize: 15, lineHeight: 16 }}>✦</Text>}
        <Text style={{ color, fontSize: 12 }}>{formatActivity(value)}</Text>
    </View>;
}

const s = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(10,20,37,0.42)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
    panel: { width: '100%', maxWidth: 680, maxHeight: '100%', borderRadius: 28, overflow: 'hidden' },
    header: { flexDirection: 'row', alignItems: 'center', paddingTop: 18, paddingBottom: 14, gap: 12 },
    heading: { letterSpacing: -0.65 },
    scopeInline: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    pressed: { opacity: 0.55 },
    close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    hero: { borderRadius: 22, overflow: 'hidden', backgroundColor: LOGO_INK },
    heroGlow: { position: 'absolute', top: -80, right: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: LOGO_ICE + '14' },
    heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    viewCount: { color: '#FFF', letterSpacing: -2 },
    clipsPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: LOGO_ICE + '1A' },
    chart: { height: 64, flexDirection: 'row', alignItems: 'flex-end', gap: 5, marginTop: 14 },
    barSlot: { flex: 1, maxWidth: 26, height: '100%', justifyContent: 'flex-end' },
    bar: { width: '100%', borderRadius: 4 },
    tiles: { flexDirection: 'row', gap: 8, marginTop: 10 },
    tile: { flex: 1, minWidth: 0, borderRadius: 18, padding: 12 },
    tileIcon: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    sectionHead: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 22, marginBottom: 6 },
    segment: { flexDirection: 'row', padding: 3, borderRadius: 12 },
    segmentItem: { paddingHorizontal: 11, minHeight: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
    segmentOn: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
    clip: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 6, marginHorizontal: -6, borderRadius: 14 },
    rank: { width: 22, fontSize: 13, letterSpacing: 0.3, fontVariant: ['tabular-nums'] },
    preview: { width: 48, height: 64, borderRadius: 10, overflow: 'hidden' },
    play: { position: 'absolute', bottom: 4, left: 4, width: 17, height: 17, borderRadius: 9, backgroundColor: 'rgba(9,18,33,0.72)', alignItems: 'center', justifyContent: 'center' },
    clipCopy: { flex: 1, minWidth: 0, gap: 6 },
    details: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    detail: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    track: { height: 3, borderRadius: 2, overflow: 'hidden', width: '100%' },
    leadBadge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    empty: { padding: 26, borderRadius: 18, gap: 12, marginTop: 8, alignItems: 'center' },
    emptyIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    primary: { minHeight: 42, paddingHorizontal: 18, borderRadius: 21, flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 },
    loadMore: { flexDirection: 'row', minHeight: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14, paddingHorizontal: 12 },
    conversations: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginTop: 18, borderRadius: 18 },
    conversationIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
