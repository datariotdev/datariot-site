import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { LikeStar } from '../Notifications/ActivityBell';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { usePalette } from '../../design-system/palette';
import { useCircleFeed, type CircleMode } from '../../lib/circle/useCircleFeed';
import type { Video } from '../../lib/supabase/hooks/useVideos';
import { CommentsModal } from '../VideoFeed/CommentsModal';
import { FullScreenVideoModal } from '../VideoFeed/FullScreenVideoModal';
import { DeepDiveModal } from '../VideoFeed/DeepDiveModal';
import { OrvelisMark } from '../UI/OrvelisMark';
import { formatClock, formatNumber, realThumb } from '../VideoFeed/feedMedia';
import { VideoThumbnail } from '../VideoFeed/VideoThumbnail';

const TOPICS = [
    { label: 'All topics', value: null },
    { label: 'Space', value: 'Space' },
    { label: 'Engineering', value: 'Engineering' },
    { label: 'Education', value: 'Education' },
    { label: 'Our planet', value: 'Earth Science' },
    { label: 'Nature', value: 'Nature' },
    { label: 'Sport', value: 'Sport' },
] as const;
const MODES: { key: CircleMode; label: string }[] = [
    { key: 'explore', label: 'Explore' }, { key: 'following', label: 'Following' }, { key: 'saved', label: 'Saved' },
];

function Avatar({ name, uri, size = 34 }: { name: string; uri?: string; size?: number }) {
    const p = usePalette();
    const [failedUri, setFailedUri] = useState<string | null>(null);
    return uri && uri !== failedUri
        ? <Image accessibilityLabel={name} source={{ uri }} onError={() => setFailedUri(uri)} style={{ width: size, height: size, borderRadius: size / 2 }} />
        : <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: p.cardHigh, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: p.sub, fontSize: size * .38, fontFamily: 'Inter_600SemiBold' }}>{name.slice(0, 1).toUpperCase()}</Text></View>;
}

interface ClipCardProps {
    video: Video;
    onWatch: () => void;
    onDiscuss: () => void;
    onContext?: () => void;
    onSave: () => void;
    onLike: () => void;
    onProfile: () => void;
    saving: boolean;
    liking: boolean;
    relationsDisabled: boolean;
}

function ClipCard({ video, onWatch, onDiscuss, onContext, onSave, onLike, onProfile, saving, liking, relationsDisabled }: ClipCardProps) {
    const p = usePalette();
    const [hovered, setHovered] = useState(false);
    const blue = p.isDark ? '#ABC9EF' : '#496D9D';
    return <View style={[s.clipCard, { backgroundColor: p.card }]}>
        <View style={s.cardHeader}>
            <Pressable accessibilityRole="button" accessibilityLabel={`View ${video.author}'s profile`} onPress={onProfile} style={s.personProfile}>
                <Avatar name={video.author} uri={video.avatarUrl} size={32} />
                <View style={s.personInfo}>
                    <Text numberOfLines={1} style={[s.authorName, { color: p.text }]}>{video.author}</Text>
                    {!!video.category && <Text numberOfLines={1} style={[s.personTopic, { color: p.sub }]}>{video.category}</Text>}
                </View>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={video.isSaved ? `Unsave ${video.title}` : `Save ${video.title}`}
                accessibilityState={{ selected: video.isSaved, disabled: saving || relationsDisabled }} disabled={saving || relationsDisabled}
                onPress={onSave} style={[s.iconButton, { backgroundColor: video.isSaved ? p.cardHigh : 'transparent', opacity: relationsDisabled ? .4 : 1 }]}>
                {saving ? <ActivityIndicator size="small" color={blue} /> : <Feather name={video.isSaved ? 'check' : 'bookmark'} size={17} color={video.isSaved ? blue : p.sub} />}
            </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Watch ${video.title}`} onPress={onWatch}
            onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)} style={[s.poster, { backgroundColor: p.cardHigh }]}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <VideoThumbnail thumbnailUrl={realThumb(video.thumbnailUrl)} videoUrl={video.videoUrl} title={video.title} resizeMode="contain" />
            </View>
            <View style={[s.play, { backgroundColor: hovered ? '#DCE9FA' : 'rgba(255,255,255,.95)' }]}><Feather name="play" size={17} color="#22364F" /></View>
            {!!video.duration && video.duration > 0 && <View style={s.duration}><Text style={s.durationText}>{formatClock(video.duration * 1000)}</Text></View>}
        </Pressable>
        <View style={s.clipBody}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Watch ${video.title}`} onPress={onWatch}><Text numberOfLines={2} style={[s.clipTitle, { color: p.text }]}>{video.title}</Text></Pressable>
            {!!video.description.trim() && <Text numberOfLines={2} style={[s.clipDescription, { color: p.sub }]}>{video.description.trim()}</Text>}
            <View style={[s.cardActions, { borderColor: p.border }]}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${video.isLiked ? 'Unlike' : 'Like'} ${video.title}`}
                    accessibilityState={{ selected: video.isLiked, disabled: liking || relationsDisabled }} disabled={liking || relationsDisabled} onPress={onLike} style={[s.action, { opacity: relationsDisabled ? .4 : 1 }]}>
                    {liking ? <ActivityIndicator size="small" color={blue} /> : <LikeStar size={19} color={video.isLiked ? blue : p.sub} />}
                    <Text style={[s.actionText, { color: video.isLiked ? blue : p.sub }]}>{video.likes > 0 ? formatNumber(video.likes) : 'Like'}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={onDiscuss} accessibilityLabel={`Discuss ${video.title}`} style={s.action}>
                    <Feather name="message-circle" size={16} color={p.sub} /><Text style={[s.actionText, { color: p.sub }]}>{video.comments > 0 ? `${formatNumber(video.comments)} ${video.comments === 1 ? 'comment' : 'comments'}` : 'Discuss'}</Text>
                </Pressable>
                {onContext && <Pressable accessibilityRole="button" onPress={onContext} accessibilityLabel={`Ask Orvelis about ${video.title}`} style={[s.action, s.contextButton]}>
                    <OrvelisMark size={18} color={blue} /><Text style={[s.actionText, { color: blue }]}>Ask Orvelis</Text>
                </Pressable>}
            </View>
        </View>
    </View>;
}

export function CircleFeed({ desktop = false, paddingTop = 0 }: { desktop?: boolean; paddingTop?: number }) {
    const p = usePalette();
    const router = useRouter();
    const [mode, setMode] = useState<CircleMode>('explore');
    const [category, setCategory] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [availableWidth, setAvailableWidth] = useState(0);
    const [selected, setSelected] = useState<Video | null>(null);
    const [discussion, setDiscussion] = useState<string | null>(null);
    const [context, setContext] = useState<Video | null>(null);
    const feed = useCircleFeed(mode, category, search);
    const wide = desktop && availableWidth >= 1020;
    const mainWidth = wide ? availableWidth - 280 : availableWidth - (desktop ? 0 : 32);
    const twoColumns = mainWidth >= 620;
    const creators = useMemo(() => [...new Map(feed.videos.filter(video => video.authorId && video.authorId !== feed.userId).map(video => [video.authorId, video])).values()].slice(0, 4), [feed.videos, feed.userId]);
    const clipVideos = selected && !feed.videos.some(video => video.id === selected.id) ? [selected, ...feed.videos] : feed.videos;
    const signIn = () => router.push('/auth/login');
    const save = (id: string) => feed.userId ? feed.toggleSave(id) : signIn();
    const like = (id: string) => feed.userId ? feed.toggleLike(id) : signIn();
    const follow = (id: string) => feed.userId ? feed.toggleFollow(id) : signIn();
    // Datariot's own backup clips have no profile page.
    const profile = (id: string) => { if (id) router.push({ pathname: '/user/[id]', params: { id } }); };
    const reset = () => { setSearch(''); setCategory(null); setMode('explore'); };
    const blue = p.isDark ? '#ABC9EF' : '#496D9D';
    const relationsDisabled = feed.relationsLoading || !!feed.relationsError;

    return <View style={s.root} onLayout={event => setAvailableWidth(event.nativeEvent.layout.width)}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[s.content, { paddingTop: paddingTop + (desktop ? 25 : 14), paddingHorizontal: desktop ? 0 : 16 }]} keyboardShouldPersistTaps="handled">
            <View style={s.headingRow}>
                <View style={s.personInfo}>
                    <Text accessibilityRole="header" aria-level={1} style={[s.title, { color: p.text }]}>Circle</Text>
                    <Text style={[s.headingNote, { color: p.sub }]}>Clips and conversations.</Text>
                </View>
                <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/create')} style={[s.shareButton, { backgroundColor: p.cardHigh }]}>
                    <Feather name="plus" size={16} color={p.text} /><Text style={[s.smallBold, { color: p.text }]}>Share a clip</Text>
                </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.topics}>
                {TOPICS.map(topic => <Pressable key={topic.label} accessibilityRole="button" accessibilityState={{ selected: category === topic.value }}
                    onPress={() => setCategory(topic.value)} style={[s.topic, { backgroundColor: category === topic.value ? p.cardHigh : 'transparent' }]}>
                    <Text style={[s.topicText, { color: category === topic.value ? p.text : p.sub }]}>{topic.label}</Text>
                </Pressable>)}
            </ScrollView>

            <View style={[s.columns, !wide && { flexDirection: 'column' }]}>
                <View style={s.main}>
                    <View style={[s.toolbar, !twoColumns && { flexDirection: 'column', alignItems: 'stretch', gap: 14 }, { borderColor: p.border }]}>
                        <View accessibilityRole="tablist" style={s.tabs}>
                            {MODES.map(tab => <Pressable key={tab.key} accessibilityRole="tab" accessibilityState={{ selected: mode === tab.key }} onPress={() => setMode(tab.key)} style={[s.tab, { borderBottomColor: mode === tab.key ? blue : 'transparent' }]}>
                                <Text style={[s.tabText, { color: mode === tab.key ? p.text : p.faint }]}>{tab.label}</Text>
                            </Pressable>)}
                        </View>
                        <View style={[s.search, { backgroundColor: p.card }, !twoColumns && { width: '100%', marginBottom: 13 }]}>
                            <Feather name="search" size={15} color={p.faint} />
                            <TextInput accessibilityLabel="Search Circle clips" placeholder="Search clips" placeholderTextColor={p.sub} value={search} onChangeText={setSearch} style={[s.searchInput, { color: p.text }]} returnKeyType="search" />
                            {!!search && <Pressable accessibilityRole="button" accessibilityLabel="Clear Circle search" onPress={() => setSearch('')} hitSlop={8}><Feather name="x" size={14} color={p.sub} /></Pressable>}
                        </View>
                    </View>
                    {(feed.actionError || feed.relationsError) && <View accessibilityRole="alert" style={[s.notice, { backgroundColor: p.cardHigh }]}><Text style={[s.noticeText, { color: p.sub }]}>{feed.actionError || feed.relationsError}</Text>
                        <Pressable accessibilityRole="button" onPress={feed.refresh}><Text style={[s.smallBold, { color: blue }]}>Retry</Text></Pressable></View>}
                    {feed.loading && feed.videos.length === 0 ? <View accessibilityLabel="Loading Circle" style={s.loading}><ActivityIndicator color={blue} /><Text style={[s.sectionDescription, { color: p.sub }]}>Loading clips…</Text></View>
                        : !feed.videos.length ? <View style={[s.empty, { backgroundColor: p.card }]}>
                            <View style={[s.emptyIcon, { backgroundColor: p.cardHigh }]}><Feather name={feed.error ? 'wifi-off' : mode === 'saved' ? 'bookmark' : mode === 'following' ? 'users' : 'search'} size={25} color={blue} /></View>
                            <Text style={[s.emptyTitle, { color: p.text }]}>{feed.error ? 'Clips couldn’t load' : mode !== 'explore' && !feed.userId ? 'Sign in to see your clips' : search || category ? 'No clips found' : mode === 'saved' ? 'No saved clips yet' : mode === 'following' ? 'Follow a creator to get started' : 'No clips here yet'}</Text>
                            <Text style={[s.emptyText, { color: p.sub }]}>{feed.error ? 'Please check your connection and try again.' : mode !== 'explore' && !feed.userId ? 'Follow creators and save clips to find them here.' : search || category ? 'Try another topic or a different search.' : mode === 'saved' ? 'Tap the bookmark on a clip to save it here.' : mode === 'following' ? 'Their new clips will appear here.' : 'Share a clip to start a conversation.'}</Text>
                            <Pressable accessibilityRole="button" onPress={feed.error ? feed.refresh : mode !== 'explore' && !feed.userId ? signIn : !search && !category && mode === 'explore' ? () => router.push('/(tabs)/create') : reset} style={[s.emptyButton, { backgroundColor: p.cardHigh }]}><Text style={[s.smallBold, { color: blue }]}>{feed.error ? 'Try again' : mode !== 'explore' && !feed.userId ? 'Sign in' : mode === 'explore' && !search && !category ? 'Share a clip' : 'Explore all clips'}</Text><Feather name="arrow-right" size={15} color={blue} /></Pressable>
                        </View> : <>
                            <View style={s.grid}>{feed.videos.map(video => <View key={video.id} style={{ width: twoColumns ? '48.8%' : '100%' }}>
                                <ClipCard video={video} onWatch={() => setSelected(video)} onDiscuss={() => setDiscussion(video.id)} onContext={feed.offline ? undefined : () => setContext(video)}
                                    onSave={() => save(video.id)} onLike={() => like(video.id)} saving={feed.pending.has(`save:${video.id}`)} liking={feed.pending.has(`like:${video.id}`)} relationsDisabled={relationsDisabled}
                                    onProfile={() => profile(video.authorId || video.profileId || '')} />
                            </View>)}</View>
                            {!!feed.error && <Text accessibilityRole="alert" style={[s.emptyText, { color: p.sub, marginTop: 18 }]}>More clips couldn’t load. Your current clips are still here.</Text>}
                            {(feed.hasMore || feed.error) && <Pressable accessibilityRole="button" disabled={feed.loading} onPress={feed.loadMore} style={[s.loadMore, { backgroundColor: p.card, opacity: feed.loading ? .6 : 1 }]}>{feed.loading ? <ActivityIndicator color={blue} /> : <><Text style={[s.smallBold, { color: p.sub }]}>{feed.error ? 'Try loading more' : 'Load more'}</Text><Feather name="arrow-down" size={15} color={p.sub} /></>}</Pressable>}
                        </>}
                </View>
                <View style={[s.sidebar, { width: wide ? 248 : '100%' }]}>
                    {creators.length > 0 && <View style={[s.people, { borderColor: p.border }]}>
                        <Text accessibilityRole="header" aria-level={2} style={[s.sidebarTitle, { color: p.text }]}>People in Circle</Text>
                        {creators.map(creator => <View key={creator.authorId} style={s.person}>
                            <Pressable accessibilityRole="button" accessibilityLabel={`View ${creator.author}'s profile`} onPress={() => profile(creator.authorId)} style={s.personProfile}>
                                <Avatar name={creator.author} uri={creator.avatarUrl} size={37} /><View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={[s.personName, { color: p.text }]}>{creator.author}</Text><Text numberOfLines={1} style={[s.personTopic, { color: p.faint }]}>{creator.category || 'Creator'}</Text></View>
                            </Pressable>
                            {creator.authorId !== feed.userId && <Pressable accessibilityRole="button" accessibilityLabel={`${creator.isFollowing ? 'Unfollow' : 'Follow'} ${creator.author}`}
                                accessibilityState={{ selected: creator.isFollowing, disabled: feed.pending.has(`follow:${creator.authorId}`) || feed.relationsLoading || !!feed.relationsError }}
                                disabled={feed.pending.has(`follow:${creator.authorId}`) || feed.relationsLoading || !!feed.relationsError} onPress={() => follow(creator.authorId)} style={[s.follow, { backgroundColor: creator.isFollowing ? p.cardHigh : p.card }]}>
                                {feed.pending.has(`follow:${creator.authorId}`) ? <ActivityIndicator size="small" color={blue} /> : <Feather name={creator.isFollowing ? 'check' : 'plus'} size={16} color={blue} />}
                            </Pressable>}
                        </View>)}
                    </View>}
                    {!feed.offline && <View style={s.contextSection}>
                        <View style={s.contextHeading}><OrvelisMark size={23} color={blue} /><Text accessibilityRole="header" aria-level={2} style={[s.sidebarTitle, { color: p.text }]}>Have a question?</Text></View>
                        <Text style={[s.sidebarDescription, { color: p.sub }]}>Tap Ask Orvelis on any clip to get an explanation or check a claim.</Text>
                        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/ai')} style={s.contextAction}><Text style={[s.smallBold, { color: blue }]}>Open Orvelis</Text><Feather name="arrow-up-right" size={15} color={blue} /></Pressable>
                    </View>}
                </View>
            </View>
        </ScrollView>
        <CommentsModal visible={!!discussion} videoId={discussion} focusComposer onClose={() => setDiscussion(null)} />
        <DeepDiveModal visible={!!context} video={context} onClose={() => setContext(null)} />
        <FullScreenVideoModal visible={!!selected} videos={clipVideos} initialVideoId={selected?.id || null} onClose={() => setSelected(null)} onSave={save} activeTab="following" onEndReached={feed.loadMore} onLike={like} watchSurface="feed" />
    </View>;
}

const s = StyleSheet.create({
    root: { flex: 1, minHeight: 0, minWidth: 0 }, content: { paddingBottom: 100 },
    headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 34, lineHeight: 40, letterSpacing: -1.1 },
    headingNote: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 19, marginTop: 3 },
    shareButton: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 9, minHeight: 40, paddingHorizontal: 14 },
    smallBold: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    topics: { flexDirection: 'row', gap: 4, paddingTop: 20, paddingBottom: 14 },
    topic: { justifyContent: 'center', borderRadius: 8, paddingHorizontal: 14, minHeight: 36 }, topicText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
    columns: { flexDirection: 'row', gap: 32, alignItems: 'flex-start' }, main: { flex: 1, minWidth: 0, width: '100%' },
    toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, marginBottom: 20 },
    tabs: { flexDirection: 'row', gap: 26 }, tab: { borderBottomWidth: 2, minHeight: 46, justifyContent: 'center' }, tabText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    search: { flexDirection: 'row', alignItems: 'center', gap: 9, height: 34, borderRadius: 8, width: 205, paddingHorizontal: 11 },
    searchInput: { flex: 1, minWidth: 0, fontFamily: 'Inter_400Regular', fontSize: 12, padding: 0, height: 34, ...(Platform.OS === 'web' ? { outlineWidth: 0 } : {}) },
    sectionDescription: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 19 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 22 }, clipCard: { overflow: 'hidden', borderRadius: 12 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
    personProfile: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }, personInfo: { flex: 1, minWidth: 0 },
    authorName: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 }, personTopic: { fontFamily: 'Inter_400Regular', fontSize: 10, lineHeight: 16 },
    iconButton: { width: 36, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
    poster: { width: '100%', aspectRatio: 1.6, overflow: 'hidden' },
    play: { position: 'absolute', left: 12, bottom: 12, width: 34, height: 34, borderRadius: 18, justifyContent: 'center', alignItems: 'center', paddingLeft: 2 },
    duration: { position: 'absolute', right: 12, bottom: 14, backgroundColor: 'rgba(15,24,38,.75)', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 }, durationText: { fontSize: 10, color: '#fff', fontFamily: 'Inter_500Medium' },
    clipBody: { paddingHorizontal: 15, paddingTop: 14 }, clipTitle: { fontFamily: 'Outfit_500Medium', fontSize: 20, lineHeight: 25, letterSpacing: -.35 },
    clipDescription: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 19, marginTop: 6 },
    cardActions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 6, marginTop: 14, columnGap: 16, rowGap: 2 },
    action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 }, actionText: { fontFamily: 'Inter_500Medium', fontSize: 11 }, contextButton: { marginLeft: 'auto' },
    sidebar: { flexShrink: 0, gap: 23, paddingTop: 14 }, people: { paddingBottom: 23, borderBottomWidth: StyleSheet.hairlineWidth },
    sidebarTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 21 }, sidebarDescription: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 20 },
    person: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 }, personName: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 },
    follow: { width: 36, height: 36, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
    contextSection: { gap: 10 }, contextHeading: { flexDirection: 'row', alignItems: 'center', gap: 9 }, contextAction: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 36, alignSelf: 'flex-start' },
    loading: { paddingVertical: 75, gap: 15, alignItems: 'center' }, empty: { alignItems: 'center', paddingHorizontal: 22, paddingVertical: 47, borderRadius: 12 },
    emptyIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 18 }, emptyTitle: { fontFamily: 'Outfit_500Medium', fontSize: 23, lineHeight: 29, textAlign: 'center', letterSpacing: -.4 },
    emptyText: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 21, maxWidth: 360, textAlign: 'center', marginTop: 10 },
    emptyButton: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, minHeight: 42, borderRadius: 9, marginTop: 22 },
    loadMore: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 43, paddingHorizontal: 22, borderRadius: 10, marginTop: 26 },
    notice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 9, marginBottom: 17 }, noticeText: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 17 },
});
