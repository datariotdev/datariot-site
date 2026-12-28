import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import type { Video } from '../../lib/supabase/hooks/useVideos';
import { VideoThumbnail } from '../VideoFeed/VideoThumbnail';
import { OrvelisMark } from '../UI/OrvelisMark';
import { WebFeedViewSwitch } from '../Web/WebFeedHeader';

type Order = 'recent' | 'discussed';

interface Props {
    videos: Video[];
    loading: boolean;
    hasMore: boolean;
    error?: string | null;
    query: string;
    compact: boolean;
    onCompactChange: (compact: boolean) => void;
    onWatch: (id: string) => void;
    onDiscuss: (id: string) => void;
    /** Left out while Orvelis is offline. */
    onExplore?: (video: Video) => void;
    onLoadMore: () => void;
    onRetry: () => void;
}

function durationLabel(seconds?: number) {
    if (!seconds || !Number.isFinite(seconds) || seconds < 1) return null;
    const rounded = Math.floor(seconds);
    return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
}

function ArenaClip({ video, featured, onWatch, onDiscuss, onExplore }: {
    video: Video;
    featured: boolean;
    onWatch: Props['onWatch'];
    onDiscuss: Props['onDiscuss'];
    onExplore: Props['onExplore'];
}) {
    const p = usePalette();
    const [hovered, setHovered] = useState(false);
    const duration = durationLabel(video.duration);
    const ink = p.isDark ? '#C8DCF7' : '#496B91';
    const comments = Math.max(0, video.comments || 0);

    return (
        <View style={s.clip}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Watch ${video.title}`}
                onPress={() => onWatch(video.id)} onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
                style={({ pressed }) => [s.watch, { opacity: pressed ? 0.85 : 1 }]}>
                <View style={[s.cover, { backgroundColor: p.cardHigh }]}>
                    <VideoThumbnail thumbnailUrl={video.thumbnailUrl} videoUrl={video.videoUrl}
                        title={video.title} resizeMode="contain" />
                    <View aria-hidden style={[s.play, { opacity: hovered ? 1 : 0.85 }]}>
                        <Feather name="play" size={16} color="#FFFFFF" />
                    </View>
                    {duration && <View style={s.duration}><Text style={s.durationText}>{duration}</Text></View>}
                </View>
                <View style={s.clipCopy}>
                    <Text numberOfLines={1} style={[s.category, { color: ink }]}>{video.category || 'Perspectives'}</Text>
                    <Text numberOfLines={2} style={[s.clipTitle, featured && s.featuredTitle, { color: p.text }]}>{video.title}</Text>
                    <Text numberOfLines={1} style={[s.author, { color: p.sub }]}>{video.author}</Text>
                </View>
            </Pressable>
            <View style={s.clipActions}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Discuss ${video.title}, ${comments} comments`}
                    onPress={() => onDiscuss(video.id)}
                    style={({ pressed }) => [s.textAction, { opacity: pressed ? 0.6 : 1 }]}>
                    <Feather name="message-circle" size={15} color={p.sub} />
                    <Text style={[s.actionLabel, { color: p.sub }]}>{comments > 0 ? `${comments} ${comments === 1 ? 'comment' : 'comments'}` : 'Start the discussion'}</Text>
                </Pressable>
                {onExplore && <Pressable accessibilityRole="button" accessibilityLabel={`Explore ${video.title} with Orvelis`}
                    onPress={() => onExplore(video)} style={({ pressed }) => [s.textAction, { opacity: pressed ? 0.6 : 1 }]}>
                    <OrvelisMark size={16} color={ink} />
                    <Text style={[s.actionLabel, { color: ink }]}>Go deeper</Text>
                </Pressable>}
            </View>
        </View>
    );
}

export function ArenaFeed({ videos, loading, hasMore, error, query, compact, onCompactChange,
    onWatch, onDiscuss, onExplore, onLoadMore, onRetry }: Props) {
    const p = usePalette();
    const [topic, setTopic] = useState<string | null>(null);
    const [order, setOrder] = useState<Order>('recent');
    const [width, setWidth] = useState(0);
    const ink = p.isDark ? '#C8DCF7' : '#496B91';
    const soft = p.isDark ? '#1B2A3C' : '#E8F0FA';
    const unique = useMemo(() => Array.from(new Map(videos.map(video => [video.id, video])).values()), [videos]);
    const topics = useMemo(() => Array.from(new Set(unique.map(video => video.category).filter((category): category is string => !!category))), [unique]);
    const effectiveTopic = topic && topics.includes(topic) ? topic : null;
    const filtered = useMemo(() => {
        const search = query.trim().toLowerCase();
        const matches = unique.filter(video => (!effectiveTopic || video.category === effectiveTopic) &&
            (!search || `${video.title} ${video.author} ${video.category || ''} ${video.description || ''}`.toLowerCase().includes(search)));
        return order === 'discussed' ? matches.sort((a, b) => b.comments - a.comments) : matches;
    }, [unique, query, effectiveTopic, order]);
    // Use the content's measured width, including the sidebar and browser zoom.
    const columns = width < 570 ? 1 : width < 900 ? 2 : compact && width >= 1150 ? 4 : 3;
    const featured = filtered.slice(0, columns);
    const remaining = filtered.slice(columns);
    const gap = 24;
    const cardWidth = width > 0 ? (width - gap * (columns - 1)) / columns : undefined;
    const actions = { onWatch, onDiscuss, onExplore };
    const hasFilter = !!query.trim() || !!effectiveTopic;

    return (
        <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={s.content} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
                <View style={s.heading}>
                    <View style={s.headingCopy}>
                        <Text accessibilityRole="header" aria-level={1} style={[s.title, { color: p.text }]}>Arena</Text>
                        <Text style={[s.subtitle, { color: p.sub }]}>A good clip is just the start of a conversation.</Text>
                    </View>
                    <WebFeedViewSwitch grid={compact} onChange={onCompactChange} />
                </View>

                <View style={[s.toolbar, { borderBottomColor: p.border }]}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.topicsScroll}
                        contentContainerStyle={s.topics} accessibilityRole="tablist" accessibilityLabel="Arena topics">
                        {[null, ...topics].map(category => {
                            const selected = category === effectiveTopic;
                            return (
                                <Pressable key={category || 'all'} accessibilityRole="tab" accessibilityState={{ selected }}
                                    onPress={() => setTopic(category)} style={[s.topic, { backgroundColor: selected ? soft : 'transparent' }]}>
                                    <Text style={[s.topicLabel, { color: selected ? ink : p.sub }]}>{category || 'All topics'}</Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                    <View style={s.sorts} accessibilityRole="tablist" accessibilityLabel="Arena order">
                        {([{ key: 'recent', label: 'Latest' }, { key: 'discussed', label: 'Most discussed' }] as const).map(item => (
                            <Pressable key={item.key} onPress={() => setOrder(item.key)} accessibilityRole="tab"
                                accessibilityState={{ selected: order === item.key }} style={s.sort}>
                                <Text style={[s.sortLabel, { color: order === item.key ? p.text : p.faint }]}>{item.label}</Text>
                                {order === item.key && <View style={[s.sortUnderline, { backgroundColor: ink }]} />}
                            </Pressable>
                        ))}
                    </View>
                </View>

                {filtered.length > 0 ? (
                    <>
                        <View style={s.sectionHeading}>
                            <Text accessibilityRole="header" aria-level={2} style={[s.sectionTitle, { color: p.text }]}>
                                {hasFilter ? 'Your selection' : order === 'discussed' ? 'In the conversation' : 'Open for discussion'}
                            </Text>
                            <Text style={[s.sectionNote, { color: p.faint }]}>{hasFilter ? `${filtered.length} ${filtered.length === 1 ? 'clip' : 'clips'} loaded` : 'Watch. Question. Share your take.'}</Text>
                        </View>
                        <View style={[s.grid, { gap }]}>
                            {featured.map(video => (
                                <View key={video.id} style={{ width: cardWidth || '100%' }}>
                                    <ArenaClip video={video} featured {...actions} />
                                </View>
                            ))}
                        </View>

                        <View style={[s.invitation, { backgroundColor: soft }]}>
                            <Feather aria-hidden name="message-circle" size={20} color={ink} />
                            <View style={s.invitationCopy}>
                                <Text style={[s.invitationTitle, { color: p.text }]}>See it differently?</Text>
                                <Text style={[s.invitationText, { color: p.sub }]}>Ask a question, add some context or challenge an idea in the comments.</Text>
                            </View>
                            <Pressable onPress={() => onDiscuss(featured[0].id)} accessibilityRole="button"
                                style={({ pressed }) => [s.join, { opacity: pressed ? 0.6 : 1 }]}>
                                <Text style={[s.joinLabel, { color: ink }]}>Join in</Text>
                                <Feather name="arrow-up-right" size={17} color={ink} />
                            </Pressable>
                        </View>

                        {remaining.length > 0 && (
                            <>
                                <View style={s.moreHeading}>
                                    <Text accessibilityRole="header" aria-level={2} style={[s.sectionTitle, { color: p.text }]}>More to explore</Text>
                                </View>
                                <View style={[s.grid, { gap }]}>
                                    {remaining.map(video => (
                                        <View key={video.id} style={{ width: cardWidth || '100%' }}>
                                            <ArenaClip video={video} featured={false} {...actions} />
                                        </View>
                                    ))}
                                </View>
                            </>
                        )}
                    </>
                ) : (
                    <View style={s.empty}>
                        {loading ? <ActivityIndicator color={ink} /> : (
                            <>
                                <Text style={[s.emptyTitle, { color: p.text }]}>{error ? 'Arena couldn’t load.' : hasFilter ? 'No matching clips in this selection.' : 'The floor is open.'}</Text>
                                <Text style={[s.emptyText, { color: p.sub }]}>{error ? 'Try loading the clips again.' : hasFilter ? `Try another topic or search${hasMore ? ', or load more clips below.' : '.'}` : 'New clips will appear here when they’re shared.'}</Text>
                            </>
                        )}
                    </View>
                )}

                {error && filtered.length > 0 && <Text accessibilityRole="alert" style={[s.loadError, { color: p.sub }]}>Couldn’t load more clips. Your current selection is still here.</Text>}
                {((hasMore && unique.length > 0) || error) && (
                    <Pressable accessibilityRole="button" disabled={loading} onPress={error ? onRetry : onLoadMore}
                        style={({ pressed }) => [s.loadMore, { borderColor: p.border, opacity: loading || pressed ? 0.6 : 1 }]}>
                        {loading ? <ActivityIndicator size="small" color={ink} /> : <Feather name={error ? 'rotate-cw' : 'plus'} size={16} color={ink} />}
                        <Text style={[s.joinLabel, { color: ink }]}>{loading ? 'Loading clips' : error ? 'Try again' : 'Explore more clips'}</Text>
                    </Pressable>
                )}
            </View>
        </ScrollView>
    );
}

const s = StyleSheet.create({
    scroll: { flex: 1, minHeight: 0 },
    scrollContent: { paddingTop: 30, paddingBottom: 70, alignItems: 'center' },
    content: { width: '100%', maxWidth: 1440, minWidth: 0 },
    heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 20, marginBottom: 28 },
    headingCopy: { flex: 1, minWidth: 0, gap: 7 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 40, lineHeight: 44, letterSpacing: -1.5 },
    subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 22 },
    toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14, paddingBottom: 16, borderBottomWidth: 1 },
    topicsScroll: { flexGrow: 1, flexShrink: 1, flexBasis: 240, minWidth: 0 },
    topics: { gap: 4, alignItems: 'center' },
    topic: { paddingHorizontal: 13, minHeight: 36, borderRadius: 8, justifyContent: 'center' },
    topicLabel: { fontFamily: 'Inter_500Medium', fontSize: 12 },
    sorts: { flexDirection: 'row', gap: 20, alignItems: 'center' },
    sort: { minHeight: 36, justifyContent: 'center' },
    sortLabel: { fontFamily: 'Inter_500Medium', fontSize: 12 },
    sortUnderline: { height: 2, position: 'absolute', bottom: 0, left: 0, right: 0, borderRadius: 1 },
    sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginTop: 28, marginBottom: 19 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 22, lineHeight: 28, letterSpacing: -0.5 },
    sectionNote: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
    clip: { width: '100%', minWidth: 0, gap: 13 },
    watch: { gap: 14 },
    cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, overflow: 'hidden' },
    play: { position: 'absolute', left: 12, bottom: 12, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,18,28,0.65)' },
    duration: { position: 'absolute', right: 10, bottom: 10, borderRadius: 4, paddingVertical: 3, paddingHorizontal: 6, backgroundColor: 'rgba(10,18,28,0.7)' },
    durationText: { fontFamily: 'Inter_500Medium', fontSize: 10, color: '#FFFFFF', fontVariant: ['tabular-nums'] },
    clipCopy: { gap: 6 },
    category: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 16 },
    clipTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 20, lineHeight: 25, letterSpacing: -0.35 },
    featuredTitle: { fontSize: 23, lineHeight: 28, letterSpacing: -0.5 },
    author: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    clipActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 14, rowGap: 2 },
    textAction: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
    actionLabel: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16 },
    invitation: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginTop: 30, paddingHorizontal: 22, paddingVertical: 20, borderRadius: 12 },
    invitationCopy: { flex: 1, minWidth: 180, gap: 4 },
    invitationTitle: { fontFamily: 'Outfit_500Medium', fontSize: 18, lineHeight: 24 },
    invitationText: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 19 },
    join: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36 },
    joinLabel: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 },
    moreHeading: { marginTop: 32, marginBottom: 19 },
    empty: { alignItems: 'center', justifyContent: 'center', gap: 9, paddingVertical: 80, paddingHorizontal: 16 },
    emptyTitle: { fontFamily: 'Outfit_500Medium', fontSize: 24, textAlign: 'center' },
    emptyText: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20, textAlign: 'center' },
    loadError: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20, marginTop: 28, textAlign: 'center' },
    loadMore: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: 18, marginTop: 36, borderWidth: 1, borderRadius: 9 },
});
