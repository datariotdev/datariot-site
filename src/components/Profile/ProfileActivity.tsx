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
    { key: 'views', label: 'Views', singular: 'view' },
    { key: 'comments', label: 'Replies', singular: 'reply' },
    { key: 'saved', label: 'Saves', singular: 'save' },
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
    const selectedSort = sorts.find(item => item.key === sort)!;
    const highest = ranked.length ? activityCount(ranked[0][sort]) : 0;
    const unavailable = loading || !!error;
    const ink = p.isDark ? '#DBE8F8' : '#345983';
    const ice = p.isDark ? '#28364C' : '#DBE8F8';
    const summaryNumber = (value: number) => unavailable ? '—' : value < 10000 ? value.toLocaleString('en') : formatActivity(value);
    const compactMetrics = width < 390 && Math.max(totals.likes, totals.replies, totals.saves) >= 10000;
    const metricSize = compactMetrics ? (narrow ? 14 : 17) : compact ? 19 : 23;
    const hoverStyle = ({ hovered, pressed }: any) => ({ opacity: pressed ? 0.65 : 1, backgroundColor: hovered ? p.soft : 'transparent' });
    const metrics = [
        { label: 'Likes', value: totals.likes, icon: null },
        { label: 'Replies', value: totals.replies, icon: 'chatbubble-outline' },
        { label: 'Video saves', value: totals.saves, icon: 'bookmark-outline' },
    ] as const;

    return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <View style={[s.backdrop, { paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close creator activity" onPress={onClose} style={StyleSheet.absoluteFill} />
            <View accessibilityViewIsModal style={[s.panel, { backgroundColor: p.card }]}>
                <View style={[s.header, { paddingHorizontal: gutter }]}>
                    <Text accessibilityRole="header" style={[s.heading, { color: p.text, fontFamily: p.fonts.semibold, fontSize: compact ? 22 : 26 }]}>Creator activity</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Close activity" onPress={onClose}
                        style={({ pressed }) => [s.close, pressed && s.pressed]}>
                        <Ionicons name="close" size={21} color={p.text} />
                    </Pressable>
                </View>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: gutter }}>
                    <LinearGradient colors={['#0E1C30', '#192E49', '#36587B']} locations={[0, 0.62, 1]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }}
                        style={[s.overview, { padding: compact ? 16 : 24 }]}>
                        <ActivityStar narrow={narrow} />
                        <View style={s.heroCopy}>
                            <View style={s.titleRow}>
                                <Ionicons name="play-circle-outline" size={16} color="#DBE8F8" />
                                <Text style={{ color: '#DBE8F8', fontFamily: p.fonts.medium, fontSize: 14 }}>Video views</Text>
                            </View>
                            <Text numberOfLines={1} adjustsFontSizeToFit accessibilityLabel={unavailable ? undefined : totals.views.toLocaleString('en') + ' video views'}
                                style={[s.viewCount, { fontFamily: p.fonts.semibold, fontSize: narrow ? 37 : compact ? 44 : 54 }]}>
                                {summaryNumber(totals.views)}
                            </Text>
                        </View>
                        <View style={s.metricRow}>
                            {metrics.map(({ label, value, icon }) => <View key={label} style={s.metric}
                                accessible accessibilityLabel={label + ', ' + (unavailable ? 'Unavailable' : value.toLocaleString('en'))}>
                                <View style={s.metricValue}>
                                    {icon ? <Ionicons name={icon} size={16} color="#C6DFFE" /> : <Text style={s.star}>✦</Text>}
                                    <Text numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, color: '#FFF', fontFamily: p.fonts.semibold, fontSize: metricSize }}>
                                        {summaryNumber(value)}
                                    </Text>
                                </View>
                                <Text style={{ color: '#D4E4F8', fontFamily: p.fonts.regular, fontSize: 12 }}>{label}</Text>
                            </View>)}
                        </View>
                    </LinearGradient>
                    <View style={s.scope}>
                        <Ionicons name="lock-closed-outline" size={13} color={p.sub} />
                        <Text style={{ flex: 1, color: p.sub, fontFamily: p.fonts.regular, fontSize: 12, lineHeight: 17 }}>
                            {error ? 'Could not update activity. Try again.' : loading ? 'Updating activity…' :
                                `Only you  ·  All time  ·  ${videos.length} ${hasMore ? 'loaded ' : ''}${videos.length === 1 ? 'clip' : 'clips'}  ·  ${posts.length} ${posts.length === 1 ? 'thesis' : 'theses'}`}
                        </Text>
                        {loading && <ActivityIndicator size="small" color={ink} />}
                    </View>
                    {!!error && <Pressable accessibilityRole="button" disabled={loading} onPress={onRetry} style={[s.loadMore, { backgroundColor: p.cardHigh }]}>
                        <Ionicons name="refresh-outline" size={16} color={ink} /><Text style={{ color: ink, fontFamily: p.fonts.medium }}>Retry activity</Text>
                    </Pressable>}
                    <View style={s.sectionHead}>
                        <Text accessibilityRole="header" style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 18, letterSpacing: -0.4 }}>
                            {highest > 0 && !unavailable ? 'Top clips' : 'Your clips'}
                        </Text>
                        {!!ranked.length && <View accessibilityRole="tablist" accessibilityLabel="Sort clips by" style={s.sorts}>
                            {sorts.map(item => <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: sort === item.key }}
                                onPress={() => setSort(item.key)}
                                style={({ pressed }) => [s.sort, pressed && s.pressed]}>
                                <Text style={{ color: sort === item.key ? ink : p.sub, fontFamily: sort === item.key ? p.fonts.semibold : p.fonts.medium, fontSize: 13 }}>{item.label}</Text>
                                {sort === item.key && <View style={[s.underline, { backgroundColor: ink }]} />}
                            </Pressable>)}
                        </View>}
                    </View>
                    {ranked.map(video => {
                        const value = activityCount(video[sort]);
                        const likes = activityCount(video.likes);
                        const replies = activityCount(video.comments);
                        const saves = activityCount(video.saved);
                        const views = activityCount(video.views);
                        const hasDetails = likes > 0 || (sort !== 'views' && views > 0) ||
                            (sort !== 'comments' && replies > 0) || (sort !== 'saved' && saves > 0);
                        return <Pressable key={video.id} accessibilityRole="button"
                            accessibilityLabel={unavailable ? `Play ${video.title}` : `Play ${video.title}, ${views} views, ${likes} likes, ${replies} replies, ${saves} saves`}
                            onPress={() => onVideo(video.id)} style={state => [s.clip, { borderBottomColor: p.border }, hoverStyle(state)]}>
                            <View style={s.preview}>
                                <ProfilePreview thumbnail={video.thumbnailUrl} videoUrl={video.videoUrl} title={video.title} />
                                <View style={s.play}><Ionicons name="play" size={10} color="#FFF" /></View>
                            </View>
                            <View style={s.clipCopy}>
                                <Text numberOfLines={2} style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 14, lineHeight: 18 }}>
                                    {video.title}
                                </Text>
                                {!unavailable && hasDetails && <View style={s.details}>
                                    {sort !== 'views' && views > 0 && <ClipStat icon="play-outline" value={views} color={p.sub} />}
                                    {likes > 0 && <ClipStat value={likes} color={ink} />}
                                    {sort !== 'comments' && replies > 0 && <ClipStat icon="chatbubble-outline" value={replies} color={p.sub} />}
                                    {sort !== 'saved' && saves > 0 && <ClipStat icon="bookmark-outline" value={saves} color={p.sub} />}
                                </View>}
                                {!unavailable && highest > 0 && value > 0 && <View style={[s.track, { backgroundColor: p.soft }]}>
                                    <View style={{ height: '100%', width: `${value / highest * 100}%`, backgroundColor: p.isDark ? '#AEC5EF' : '#789FCB', borderRadius: 2 }} />
                                </View>}
                            </View>
                            <View style={s.rowValue}>
                                <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 17 }}>{unavailable ? '—' : formatActivity(value)}</Text>
                                <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 11 }}>{value === 1 && !unavailable ? selectedSort.singular : selectedSort.label.toLowerCase()}</Text>
                            </View>
                        </Pressable>;
                    })}
                    {!ranked.length && !loading && !error && <View style={[s.empty, { backgroundColor: p.cardHigh }]}>
                        <View style={[s.emptyIcon, { backgroundColor: p.card }]}><Ionicons name="play-outline" size={24} color={ink} /></View>
                        <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 18 }}>No clips yet</Text>
                        <Text style={{ color: p.sub, fontFamily: p.fonts.regular, lineHeight: 20, fontSize: 13, textAlign: 'center' }}>Publish a clip. Its views, replies and saves will appear here.</Text>
                        <Pressable accessibilityRole="button" onPress={onCreate} style={[s.primary, { backgroundColor: p.isDark ? ice : '#182940' }]}>
                            <Ionicons name="add" size={17} color="#FFFFFF" /><Text style={{ color: '#FFFFFF', fontFamily: p.fonts.medium, fontSize: 13 }}>Create a clip</Text>
                        </Pressable>
                    </View>}
                    {hasMore && !error && <Pressable accessibilityRole="button" accessibilityState={{ disabled: loading }} disabled={loading} onPress={onLoadMore} style={[s.loadMore, { backgroundColor: p.cardHigh }]}>
                        <Ionicons name="add-outline" size={16} color={ink} /><Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 12 }}>{loading ? 'Loading…' : 'Include more clips in your activity'}</Text>
                    </Pressable>}
                    <Pressable accessibilityRole="button" onPress={onTheses} style={state => [s.conversations, { borderTopColor: p.border }, hoverStyle(state)]}>
                        <View style={[s.conversationIcon, { backgroundColor: p.cardHigh }]}><Ionicons name="document-text-outline" size={22} color={ink} /></View>
                        <View style={{ flex: 1, gap: 5 }}>
                            <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 15 }}>Your theses</Text>
                            <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 12 }}>{loading ? 'Updating theses…' : `${posts.length} ${posts.length === 1 ? 'thesis' : 'theses'} · ${totals.thesisReplies.toLocaleString('en')} replies`}</Text>
                        </View>
                        {!compact && <Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 12 }}>View theses</Text>}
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

function ActivityStar({ narrow }: { narrow: boolean }) {
    return <View pointerEvents="none" aria-hidden style={[s.artwork, narrow && s.smallArtwork]}>
        <View style={s.trails}>
            {[62, 108, 78].map(length => (
                <LinearGradient key={length} colors={['rgba(176,213,255,0)', 'rgba(201,227,255,0.55)']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: length, height: 1 }} />
            ))}
        </View>
        <Text style={s.signature}>✦</Text>
    </View>;
}

const s = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(10,20,37,0.42)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
    panel: { width: '100%', maxWidth: 680, maxHeight: '100%', borderRadius: 24, overflow: 'hidden' },
    header: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
    heading: { flex: 1, letterSpacing: -0.65 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    pressed: { opacity: 0.55 },
    close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    overview: { borderRadius: 14, overflow: 'hidden', backgroundColor: '#182940' },
    heroCopy: { width: '62%', gap: 2 },
    viewCount: { color: '#FFF', letterSpacing: -1.5 },
    artwork: { position: 'absolute', top: 0, right: 0, width: 132, height: 98 },
    smallArtwork: { right: -12, transform: [{ scale: 0.78 }] },
    trails: { position: 'absolute', top: 53, right: 52, gap: 6, alignItems: 'flex-end', transform: [{ rotate: '-19deg' }] },
    signature: { position: 'absolute', top: 9, right: 23, fontSize: 56, lineHeight: 64, color: '#F5FAFF' },
    metricRow: { flexDirection: 'row', gap: 6, marginTop: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(220,233,249,0.2)' },
    metric: { flex: 1, minWidth: 0, gap: 2 },
    metricValue: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    star: { fontSize: 21, lineHeight: 23, color: '#C6DFFE' },
    scope: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 },
    sectionHead: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, marginTop: 20, marginBottom: 4 },
    sorts: { flexDirection: 'row', gap: 2 },
    sort: { paddingHorizontal: 9, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
    underline: { position: 'absolute', bottom: 2, width: 24, height: 3, borderRadius: 2 },
    clip: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
    preview: { width: 68, height: 60, borderRadius: 12, overflow: 'hidden' },
    play: { position: 'absolute', bottom: 5, left: 5, width: 19, height: 19, borderRadius: 10, backgroundColor: 'rgba(9,18,33,0.72)', alignItems: 'center', justifyContent: 'center' },
    clipCopy: { flex: 1, minWidth: 0, gap: 5 },
    details: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    detail: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    track: { height: 3, borderRadius: 2, overflow: 'hidden', width: '100%' },
    rowValue: { minWidth: 38, alignItems: 'flex-end', gap: 2 },
    empty: { padding: 26, borderRadius: 18, gap: 12, marginTop: 8, alignItems: 'center' },
    emptyIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    primary: { minHeight: 42, paddingHorizontal: 18, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 },
    loadMore: { flexDirection: 'row', minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14, paddingHorizontal: 12 },
    conversations: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 22, paddingBottom: 6, marginTop: 24, borderTopWidth: StyleSheet.hairlineWidth },
    conversationIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
