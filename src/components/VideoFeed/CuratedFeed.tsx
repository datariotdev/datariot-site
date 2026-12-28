/** @jsxImportSource react */
import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    FlatList, Image, Linking, Modal, Platform, Pressable, StyleSheet,
    Text, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused, useRouter } from 'expo-router';
import { cancelAnimation, Easing, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../Theme/ThemeProvider';
import { social } from '../../lib/firebase/social';
import { publishingOpen } from '../../lib/feed/memberClips';
import { usePalette } from '../../design-system/palette';
import type { Video } from '../../lib/supabase/hooks/useVideos';
import { CuratedFeedEntry, CuratedReel, mergeFeedEntries } from '../../lib/curated/reels';
import { hasRecentClipAnalysis } from '../../lib/ai/client';
import InstagramEmbed from './InstagramEmbed';
import { VideoThumbnail } from './VideoThumbnail';
import { PosterArt } from '../UI/PosterArt';
import { OrvelisMark } from '../UI/OrvelisMark';
import { useNavVisibility } from '../../context/NavVisibilityContext';
import { ViewerPicks } from './ViewerPicks';

interface Props {
    videos: Video[];
    fetchError?: string | null;
    /** The library is unavailable and only backup clips are shown. */
    offline?: boolean;
    loading?: boolean;
    reels: CuratedReel[];
    grid: boolean;
    desktop?: boolean;
    onRetry?: () => void;
    isFocused: boolean;
    paddingTop: number;
    onEndReached: () => void;
    onSelectNative: (id: string) => void;
    onOpenOrvelis?: (video: Video) => void;
    category?: string | null;
}

// The opening animation (web-intro/intro.js) flies its video tiles onto the covers marked with this.
const introCard = Platform.OS === 'web' ? { dataSet: { introCard: '' } } as object : undefined;

function FeedCard({ entry, onPress, grid, columns, desktop, active }: {
    entry: CuratedFeedEntry; onPress: () => void; grid: boolean; columns: number; desktop: boolean; active: boolean;
}) {
    const p = usePalette();
    const external = entry.kind === 'instagram';
    const title = external ? entry.reel.title : entry.video.title;
    const creator = external ? entry.reel.creator : entry.video.author;
    const topic = external ? entry.reel.topic || entry.reel.category : entry.video.category;
    const thumbnail = entry.kind === 'native' ? entry.video.thumbnailUrl : null;
    const videoUrl = entry.kind === 'native' ? entry.video.videoUrl : null;

    const storedDuration = external ? entry.reel.duration_seconds : entry.video.duration;
    const [mediaDuration, setMediaDuration] = useState(0);
    const [hovered, setHovered] = useState(false);
    // Some older uploads store milliseconds in the duration column. Read their media metadata.
    const catalogSeconds = Number(storedDuration);
    const knownDuration = catalogSeconds > 0 && catalogSeconds <= 3600 ? catalogSeconds : 0;
    const seconds = Math.max(0, Math.round(mediaDuration || knownDuration));
    const time = Number.isFinite(seconds) && seconds > 0
        ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : '';
    const enter = () => {
        if (Platform.OS === 'web' && window.matchMedia('(any-hover: hover)').matches &&
            !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setHovered(true);
    };
    const watchLabel = [`Watch ${title} by ${creator}`, time].filter(Boolean).join(', ');
    const cover = <VideoThumbnail thumbnailUrl={thumbnail} videoUrl={videoUrl} title={title} style={styles.cover}
        preview={hovered && active} onDuration={videoUrl && (!knownDuration || hovered) ? setMediaDuration : undefined} />;
    const durationBadge = !!time && <View pointerEvents="none" style={[styles.duration, !desktop && styles.mobileDuration]}>
        <Text style={styles.durationLabel}>{time}</Text>
    </View>;

    if (desktop) {
        const likes = entry.kind === 'native' ? entry.video.likes : 0;
        const metadata = [creator || 'Datariot', topic].filter(Boolean).join(' · ');

        return (
            <Pressable accessibilityRole="button" onHoverIn={enter} onHoverOut={() => setHovered(false)} accessibilityLabel={watchLabel} onPress={onPress}
                style={({ pressed }) => [styles.webCard, { opacity: pressed ? 0.8 : 1 }]}>
                <View {...introCard} style={styles.webCover}>
                    {cover}
                    {durationBadge || <View style={styles.webPlay}>
                        <Ionicons name="play" size={16} color="#FFFFFF" />
                    </View>}
                </View>
                <View style={styles.webDetails}>
                    <Text numberOfLines={2} style={[styles.webCardTitle, { color: p.text }]}>{title}</Text>
                    <View style={styles.cardMeta}>
                        <Text numberOfLines={1} style={[styles.webMeta, { color: p.sub }]}>{metadata}</Text>
                        {likes > 0 && (
                            <View style={styles.likes} accessibilityLabel={`${likes} likes`}>
                                <Text style={[styles.likeSparkle, { color: p.sub }]}>✦</Text>
                                <Text style={[styles.webMeta, styles.webLikeCount, { color: p.sub }]}>{likes}</Text>
                            </View>
                        )}
                    </View>
                </View>
            </Pressable>
        );
    }

    const cardStyle = grid ? styles.squareCard : (columns > 1 ? styles.compactCard : Platform.OS === 'web' ? styles.webMobileCard : styles.mobileCard);

    return (
        <Pressable {...introCard} onPress={onPress} accessibilityRole="button"
            onHoverIn={enter} onHoverOut={() => setHovered(false)} accessibilityLabel={watchLabel}
            style={[styles.card, cardStyle]}>
            {cover}
            <LinearGradient
                colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.06)', 'rgba(0,0,0,0.52)', 'rgba(0,0,0,0.88)']}
                locations={[0, 0.35, 0.7, 1]}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
            />
            <View style={styles.categoryBadge}>
                <Text style={styles.categoryText} numberOfLines={1}>{String(topic || 'VIDEO').toUpperCase()}</Text>
            </View>
            {durationBadge}
            <View style={styles.cardBottom}>
                <Text style={styles.cardTitle} numberOfLines={2}>{title}</Text>
                <View style={styles.cardMeta}>
                    <View style={styles.creatorRow}>
                        <View style={styles.creatorAvatar}><Ionicons name="play" size={10} color="#8BB8F3" /></View>
                        <Text style={styles.creatorName} numberOfLines={1}>{creator || 'Datariot'}</Text>
                    </View>
                    <View style={styles.likes}>
                        <Text style={styles.likeSparkle}>✦</Text>
                        <Text style={styles.likesText}>{external ? 0 : (entry.video.likes || 0)}</Text>
                    </View>
                </View>
            </View>
        </Pressable>
    );
}

export function CuratedFeedIntro({ desktop = false }: { desktop?: boolean }) {
    const { theme, mode } = useTheme();
    const router = useRouter();
    const isFocused = useIsFocused();
    const dark = mode === 'dark';
    const motion = useSharedValue(1);
    const ink = dark ? '#D9E8FF' : '#365C8A';

    useEffect(() => {
        if (isFocused) {
            motion.set(0);
            motion.set(withTiming(1, {
                duration: 1600, easing: Easing.inOut(Easing.cubic), reduceMotion: ReduceMotion.System,
            }));
        }
        return () => cancelAnimation(motion);
    }, [isFocused, motion]);

    const animateMark = () => {
        motion.set(0);
        motion.set(withTiming(1, {
            duration: 1200, easing: Easing.inOut(Easing.cubic), reduceMotion: ReduceMotion.System,
        }));
    };

    return (
        <View style={[styles.heading, desktop ? styles.webIntro : styles.mobileIntro]}>
            <View style={styles.introCopy}>
                <Text accessibilityRole="header" aria-level={desktop ? 1 : undefined}
                    style={[styles.headingTitle, desktop && styles.webIntroTitle, { color: theme.colors.text.primary }]}>
                    Follow your curiosity.
                </Text>
                <Text style={[styles.headingSubtitle, { color: theme.colors.text.secondary }]}>
                    Ideas worth a closer look.
                </Text>
            </View>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Unpack it with Orvelis AI"
                accessibilityHint="Open Orvelis to explore ideas, explanations and other perspectives"
                onPress={() => router.push('/(tabs)/ai')}
                onHoverIn={animateMark}
                onPressIn={animateMark}
                style={({ pressed }) => [styles.editorialNote, { opacity: pressed ? 0.65 : 1 }]}
            >
                <View pointerEvents="none" style={styles.noteMark}>
                    <OrvelisMark size={27} color={ink} coreColor={dark ? '#A9D0FF' : '#6F9CD3'} pressProgress={motion} />
                </View>
                <View style={styles.noteCopy}>
                    <Text style={[styles.noteTitle, { color: theme.colors.text.primary }]}>Unpack it with Orvelis</Text>
                    <Text style={[styles.noteSubtitle, { color: theme.colors.text.secondary }]}>The context. The why. Another perspective.</Text>
                </View>
                <View pointerEvents="none" style={styles.noteArrow}>
                    <Ionicons name="arrow-forward" size={16} color={ink} />
                </View>
            </Pressable>
        </View>
    );
}

function OfflineNotice({ onRetry }: { onRetry?: () => void }) {
    const p = usePalette();
    const [open, setOpen] = useState(false);
    useEffect(() => {
        let current = true;
        void publishingOpen().then(value => { if (current) setOpen(value); });
        return () => { current = false; };
    }, []);
    return (
        <View accessibilityLiveRegion="polite" style={styles.offline}>
            <Text style={[styles.offlineText, { color: p.sub }]}>
                A small selection for now. {open ? 'You can join, publish, like and comment today; chats and Orvelis' : social.available ? 'You can join, like and comment today; chats, uploads and Orvelis' : 'You can create an account today; likes, comments and Orvelis'} return in early January.
            </Text>
            {onRetry && (
                <Pressable accessibilityRole="button" onPress={onRetry} hitSlop={8} style={({ pressed }) => [styles.offlineRetry, { opacity: pressed ? 0.6 : 1 }]}>
                    <Text style={[styles.offlineRetryText, { color: p.text }]}>Try again</Text>
                </Pressable>
            )}
        </View>
    );
}

function FeedSkeletonGrid({ columns, desktop, grid, isDark }: { columns: number; desktop: boolean; grid?: boolean; isDark: boolean }) {
    const items = Array.from({ length: Math.max(columns * 2, 4) }, (_, i) => i);
    if (desktop) {
        return (
            <View style={styles.webRow}>
                {items.map(i => (
                    <View key={`skel-${i}`} style={[styles.webCell, { width: `${100 / columns}%` }]}>
                        <View style={styles.webCard}>
                            <View style={styles.webCover}>
                                <PosterArt isDark={isDark} glyph={false} />
                            </View>
                            <View style={styles.webDetails}>
                                <View style={[styles.skeletonLine, { width: '80%', height: 16, backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]} />
                                <View style={[styles.skeletonLine, { width: '45%', height: 12, marginTop: 7, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }]} />
                            </View>
                        </View>
                    </View>
                ))}
            </View>
        );
    }
    const cardStyle = grid ? styles.squareCard : (columns > 1 ? styles.compactCard : Platform.OS === 'web' ? styles.webMobileCard : styles.mobileCard);
    return (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {items.map(i => (
                <View key={`skel-m-${i}`} style={{ width: `${100 / columns}%`, padding: 6 }}>
                    <View style={[styles.card, cardStyle]}>
                        <PosterArt isDark={isDark} glyph={false} />
                    </View>
                </View>
            ))}
        </View>
    );
}

export function CuratedFeed({ videos, reels, grid, isFocused, paddingTop, onEndReached, onSelectNative, fetchError, offline = false, loading, desktop = false, onRetry, onOpenOrvelis, category }: Props) {
    const { theme } = useTheme();
    const p = usePalette();
    const { width } = useLayoutViewport();
    const insets = useSafeAreaInsets();
    const { handleScroll } = useNavVisibility();
    const listRef = useRef<FlatList<CuratedFeedEntry>>(null);
    const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const [openingError, setOpeningError] = useState(false);
    const data = useMemo(() => mergeFeedEntries(videos, reels), [videos, reels]);
    const [listWidth, setListWidth] = useState(0);
    // Paging only fires on scroll, so a tall screen whose first page fits never asked for more.
    const listHeight = useRef(0);
    const contentHeight = useRef(0);
    const fillScreen = () => {
        if (!loading && data.length > 0 && listHeight.current > 0 && contentHeight.current > 0
            && contentHeight.current < listHeight.current + 400) onEndReached();
    };
    useEffect(() => {
        const timer = setTimeout(fillScreen, 120);
        return () => clearTimeout(timer);
    });
    const availableWidth = Platform.OS === 'web' && listWidth > 0 ? listWidth : width;
    const columns = desktop ? (grid ? (availableWidth >= 840 ? 4 : availableWidth >= 744 ? 3 : 2) : 2)
        : grid ? (availableWidth > 1000 ? 3 : 2) : (availableWidth > 560 ? 2 : 1);
    const selectedIndex = reels.findIndex(reel => reel.source_url === selectedUrl);
    const selected = reels[selectedIndex];

    useEffect(() => {
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
    }, [category]);

    useEffect(() => {
        if (!isFocused) setSelectedUrl(null);
    }, [isFocused]);
    useEffect(() => { setFailed(false); setOpeningError(false); }, [selectedUrl]);

    const openOriginal = async () => {
        if (!selected) return;
        try { await Linking.openURL(selected.source_url); }
        catch { setOpeningError(true); }
    };

    return (
        <>
            <FlatList
                ref={listRef}
                key={`curated-${desktop}-${columns}`}
                data={data}
                keyExtractor={entry => entry.key}
                numColumns={columns}
                onLayout={event => {
                    listHeight.current = event.nativeEvent.layout.height;
                    if (Platform.OS === 'web') setListWidth(event.nativeEvent.layout.width);
                }}
                onContentSizeChange={(_, height) => { contentHeight.current = height; fillScreen(); }}
                contentContainerStyle={desktop ? styles.webList : { paddingTop, paddingBottom: 120, paddingHorizontal: 8 }}
                columnWrapperStyle={desktop && columns > 1 ? styles.webRow : undefined}
                showsVerticalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                onEndReached={onEndReached}
                onEndReachedThreshold={0.3}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                windowSize={5}
                ListHeaderComponent={<>{!desktop && <CuratedFeedIntro />}{offline && <OfflineNotice onRetry={onRetry} />}</>}
                ListFooterComponent={category && !offline && !loading && data.length > 0 ? <ViewerPicks category={category} desktop={desktop} /> : undefined}
                ListEmptyComponent={loading ? (
                    <FeedSkeletonGrid columns={columns} desktop={desktop} grid={grid} isDark={p.isDark} />
                ) : category && !fetchError && !offline ? (
                    <ViewerPicks category={category} desktop={desktop} empty />
                ) : desktop ? (
                    <View accessibilityLiveRegion="polite" style={styles.webEmpty}>
                        <Text style={[styles.webMeta, { color: theme.colors.text.secondary }]}>
                            {fetchError ? 'Couldn’t load videos.' : 'No videos in this topic yet.'}
                        </Text>
                        {!loading && fetchError && onRetry && (
                            <Pressable accessibilityRole="button" style={styles.webRetry} onPress={onRetry}>
                                <Text style={[styles.webMeta, { color: theme.colors.text.primary }]}>Try again</Text>
                            </Pressable>
                        )}
                    </View>
                ) : <Text style={[styles.heading, { color: theme.colors.text.secondary }]}>{fetchError ? `Could not load videos: ${fetchError}` : 'No playable videos available.'}</Text>}
                renderItem={({ item }) => (
                    <View style={desktop ? [styles.webCell, { width: `${100 / columns}%` }] : { width: `${100 / columns}%`, padding: 6 }}>
                        <FeedCard entry={item} grid={grid} columns={columns} desktop={desktop} active={isFocused && !selected} onPress={() => {
                            if (item.kind === 'instagram') setSelectedUrl(item.reel.source_url);
                            else onSelectNative(item.video.id);
                        }} />
                        {item.kind === 'native' && onOpenOrvelis && ((Date.parse(item.video.analysisExpiresAt || '') > Date.now() || hasRecentClipAnalysis(item.video.id)) ? (
                            <Pressable accessibilityRole="button" accessibilityLabel={`Open Orvelis analysis for ${item.video.title}`}
                                onPress={() => onOpenOrvelis(item.video)} style={[styles.analysisBadge, !desktop && { top: 46 }]}>
                                <OrvelisMark mode="static" size={15} color="#365C8A" />
                                <Text style={styles.analysisLabel}>Orvelis analysis</Text>
                            </Pressable>
                        ) : <Pressable accessibilityRole="button"
                            accessibilityLabel={`Analyze ${item.video.title} with Orvelis`} onPress={() => onOpenOrvelis(item.video)}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 7, padding: 10 }}>
                            <OrvelisMark size={15} color="#587EB5" /><Text style={{ fontSize: 11, color: '#587EB5', flex: 1 }}>Unpack this clip</Text>
                            <Ionicons name="arrow-forward" size={15} color="#587EB5" />
                        </Pressable>)}
                    </View>
                )}
            />
            {selected && isFocused && (
                <Modal visible animationType="slide" onRequestClose={() => setSelectedUrl(null)}>
                    <View style={[styles.modal, { backgroundColor: theme.colors.background.primary,
                        paddingTop: insets.top, paddingBottom: insets.bottom }]}>
                        <View style={styles.toolbar}>
                            <Pressable accessibilityRole="button" accessibilityLabel="Close Instagram player"
                                onPress={() => setSelectedUrl(null)} style={styles.iconButton}>
                                <Ionicons name="close" size={25} color={theme.colors.text.primary} />
                            </Pressable>
                            <Text style={[styles.source, { color: theme.colors.text.secondary }]}>INSTAGRAM · {selectedIndex + 1} / {reels.length}</Text>
                            <Pressable accessibilityRole="link" accessibilityLabel="Open original on Instagram"
                                onPress={openOriginal} style={styles.iconButton}>
                                <Ionicons name="open-outline" size={22} color={theme.colors.text.primary} />
                            </Pressable>
                        </View>
                        <View style={styles.caption}>
                            <Text style={[styles.modalTitle, { color: theme.colors.text.primary }]} numberOfLines={2}>{selected.title}</Text>
                            <Text style={{ color: theme.colors.text.secondary }} numberOfLines={1}>{selected.creator}</Text>
                        </View>
                        <View style={styles.embed}>
                            {failed ? (
                                <View style={[styles.fallback, { backgroundColor: theme.colors.surface.card }]}>
                                    <Ionicons name="logo-instagram" size={36} color={theme.colors.primary.DEFAULT} />
                                    <Text style={[styles.failureText, { color: theme.colors.text.primary }]}>Instagram couldn’t load this reel here.</Text>
                                    <Pressable accessibilityRole="link" onPress={openOriginal} style={styles.openButton}>
                                        <Text style={{ color: theme.colors.primary.DEFAULT }}>Open original on Instagram ↗</Text>
                                    </Pressable>
                                </View>
                            ) : (
                                <InstagramEmbed key={selected.source_url} sourceUrl={selected.source_url}
                                    title={selected.title} onError={() => setFailed(true)} />
                            )}
                        </View>
                        <View style={styles.playerFooter}>
                            <Pressable accessibilityRole="button" accessibilityLabel="Previous reel" disabled={selectedIndex === 0}
                                onPress={() => setSelectedUrl(reels[selectedIndex - 1].source_url)}
                                style={[styles.iconButton, selectedIndex === 0 && styles.disabled]}>
                                <Ionicons name="chevron-back" size={25} color={theme.colors.text.primary} />
                            </Pressable>
                            <Pressable accessibilityRole="link" onPress={openOriginal} style={styles.openButton}>
                                <Text style={{ color: theme.colors.primary.DEFAULT }}>Open Instagram ↗</Text>
                            </Pressable>
                            <Pressable accessibilityRole="button" accessibilityLabel="Next reel" disabled={selectedIndex === reels.length - 1}
                                onPress={() => setSelectedUrl(reels[selectedIndex + 1].source_url)}
                                style={[styles.iconButton, selectedIndex === reels.length - 1 && styles.disabled]}>
                                <Ionicons name="chevron-forward" size={25} color={theme.colors.text.primary} />
                            </Pressable>
                        </View>
                        {openingError && <Text style={[styles.failureText, { color: theme.colors.text.secondary }]}>Couldn’t open Instagram. Please try again.</Text>}
                    </View>
                </Modal>
            )}
        </>
    );
}

const styles = StyleSheet.create({
    offline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, paddingHorizontal: 6, marginBottom: 10 },
    offlineText: { flexShrink: 1, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    offlineRetry: { minHeight: 24, justifyContent: 'center' },
    offlineRetryText: { fontFamily: 'Inter_500Medium', fontSize: 12, textDecorationLine: 'underline' },
    webList: { paddingBottom: 32 },
    webRow: { marginHorizontal: -9 },
    webCell: { paddingHorizontal: 9, marginBottom: 24 },
    webCard: { width: '100%', borderRadius: 15 },
    webCover: { aspectRatio: 16 / 9, borderRadius: 15, overflow: 'hidden', backgroundColor: '#172132' },
    webMissing: { alignItems: 'center', justifyContent: 'center' },
    duration: { position: 'absolute', right: 9, bottom: 9, backgroundColor: 'rgba(12, 19, 31, 0.82)', borderRadius: 5, paddingVertical: 2, paddingHorizontal: 6 },
    mobileDuration: { top: 10, bottom: undefined, alignSelf: 'flex-start' },
    durationLabel: { color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', fontVariant: ['tabular-nums'], fontSize: 12, lineHeight: 17 },
    analysisBadge: { position: 'absolute', left: 17, top: 9, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 7, minHeight: 26, borderRadius: 7, backgroundColor: '#E5EFFF' },
    analysisLabel: { color: '#29466B', fontFamily: 'Inter_600SemiBold', fontSize: 11 },
    webPlay: { position: 'absolute', bottom: 11, right: 11, width: 35, height: 35, borderRadius: 18, backgroundColor: 'rgba(13, 23, 38, 0.72)', borderColor: 'rgba(255, 255, 255, 0.45)', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    webDetails: { paddingTop: 11, paddingHorizontal: 1, gap: 5 },
    webCardTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 18, lineHeight: 23, letterSpacing: -0.25 },
    webMeta: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, flexShrink: 1 },
    webLikeCount: { flexShrink: 0 },
    webEmpty: { minHeight: 120, gap: 6, alignItems: 'center', justifyContent: 'center' },
    webRetry: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 16 },
    squareCard: { aspectRatio: 1 },
    compactCard: { aspectRatio: 16 / 10, minHeight: 150 },
    mobileCard: { aspectRatio: 16 / 9, maxHeight: 200, minHeight: 150 },
    webMobileCard: { aspectRatio: 16 / 9 },
    wideCard: { height: 190 },
    cover: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
    missingCover: { ...StyleSheet.absoluteFill, backgroundColor: '#202A39', alignItems: 'center', justifyContent: 'center' },
    categoryBadge: { position: 'absolute', top: 10, left: 10, maxWidth: '82%', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
    categoryText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
    cardBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 10, paddingBottom: 10 },
    cardTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', lineHeight: 17, marginBottom: 6 },
    cardMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    creatorRow: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 6 },
    creatorAvatar: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#F7FAFF', alignItems: 'center', justifyContent: 'center' },
    creatorName: { color: '#FFFFFF', fontSize: 11, fontWeight: '600', flexShrink: 1 },
    likes: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    likeSparkle: { fontSize: 12, lineHeight: 13, includeFontPadding: false, color: '#D5E2FF' },
    likesText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
    heading: { gap: 12, minWidth: 0 },
    introCopy: { gap: 3 },
    mobileIntro: { paddingHorizontal: 8, paddingTop: 4, paddingBottom: 14 },
    webIntro: { flex: 1, minWidth: 0 },
    webIntroTitle: { fontSize: 19, lineHeight: 24, letterSpacing: -0.45 },
    headingSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16 },
    editorialNote: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, minHeight: 48 },
    noteMark: { width: 34, height: 34, flexShrink: 0, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-7deg' }] },
    noteCopy: { flex: 1, minWidth: 0, gap: 3 },
    noteArrow: { width: 24, height: 28, flexShrink: 0, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-45deg' }] },
    noteTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 13, lineHeight: 17, letterSpacing: -0.1 },
    noteSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 10.5, lineHeight: 15 },
    headingTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 21, lineHeight: 26, letterSpacing: -0.5 },
    card: { borderRadius: 14, overflow: 'hidden', backgroundColor: '#202A39' },
    source: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
    modal: { flex: 1 },
    toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
    iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    caption: { paddingHorizontal: 20, paddingBottom: 12, gap: 4 },
    modalTitle: { fontSize: 18, fontWeight: '700' },
    embed: { flex: 1, width: '100%', maxWidth: 540, alignSelf: 'center', minHeight: 250, backgroundColor: '#fff' },
    fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
    failureText: { textAlign: 'center', paddingHorizontal: 20, paddingBottom: 8 },
    playerFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
    openButton: { padding: 14, minHeight: 44, justifyContent: 'center' },
    disabled: { opacity: 0.3 },
    skeletonLine: {
        borderRadius: 4,
        overflow: 'hidden',
    },
});
