/** @jsxImportSource react */
import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    Image,
    Pressable,
    FlatList,
    StatusBar,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useEventListener } from 'expo';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useIsFocused } from 'expo-router';
import { enterVideoFullscreen, isVideoFullscreen } from '../../lib/utils/videoFullscreen';
import { encodeVideoUrl } from '../../lib/utils/url';
import { isAutoplayBlocked, prefersMuted, rememberMuted } from '../../lib/utils/soundPreference';
import { editorialPresentation, getEditorialFrameLayout } from '../../lib/utils/editorialPresentation';
import { theme } from '../../design-system/theme';
import { VideoControls } from '../VideoPlayer/VideoControls';
import { DesktopVideoViewer } from './DesktopVideoViewer';
import { useWatchSample, type WatchSurface } from '../../lib/feed/watchSample';
import { CommentsModal } from './CommentsModal';
import { DeepDiveModal } from './DeepDiveModal';
import { LiveAnalysisButton } from './LiveAnalysisButton';
import { MoreOptionsModal } from './MoreOptionsModal';
import { GestureHint, GestureNote, LikeBurst, useClipGestures } from './ClipGestures';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import type { FeedType, Video as FeedVideo } from '../../lib/supabase/hooks/useVideos';

import { LabModal } from '../WhatIf/Lab';
import { defaults, matchClip, type LabId } from '../WhatIf/model';

const DATARIOT_LOGO = require('../../../assets/logo.png');

const FEED_TABS = [
    { key: 'ai', label: 'ARENA' },
    { key: 'trending', label: 'FEED' },
    { key: 'following', label: 'CIRCLE' },
] as const;

export interface FullScreenVideoModalProps {
    visible: boolean;
    videos: FeedVideo[];
    initialVideoId: string | null;
    onClose: () => void;
    onLike: (id: string) => void;
    onSave: (id: string) => void;
    openOptionsOnMount?: boolean;
    activeTab?: FeedType;
    onSelectTab?: (tab: FeedType) => void;
    onEndReached?: () => void;
    collectionTitle?: string;
    onFollow?: (authorId: string) => void;
    /** Where these clips are watched, for the feed ranking. */
    watchSurface?: WatchSurface;
}

function FullScreenVideoItem({
    item,
    isActive,
    height,
    topPadding,
    bottomPadding,
    clearDisplay,
    muted,
    rate,
    restart,
    onToggleMute,
    onAutoplayBlocked,
    onLike,
    onComment,
    onSave,
    onComposeComment,
    onMore,
    videoRef,
    onFullscreen,
    onExperiment,
    onPlaybackTime,
    seekTo,
    watchSurface,
}: {
    item: FeedVideo;
    isActive: boolean;
    height: number;
    topPadding: number;
    bottomPadding: number;
    clearDisplay: boolean;
    muted: boolean;
    rate: number;
    restart: { id: string } | null;
    onToggleMute: () => void;
    /** The browser would not start this clip with sound, so it should play muted instead */
    onAutoplayBlocked: () => void;
    onLike: () => void;
    onComment: () => void;
    onSave: () => void;
    onComposeComment: () => void;
    onMore: () => void;
    videoRef?: React.Ref<VideoView>;
    onFullscreen: () => void;
    onExperiment: (id: LabId) => void;
    onPlaybackTime: (videoId: string, seconds: number) => void;
    seekTo?: { seconds: number; nonce: number };
    watchSurface: WatchSurface;
}) {
    const router = useRouter();
    const recordWatch = useWatchSample(item.id, isActive, watchSurface);
    const { width: windowWidth } = useLayoutViewport();
    const author = item.author.split(' | ')[0];
    const [isPaused, setIsPaused] = useState(false);
    const [holding, setHolding] = useState(false);
    const [burst, setBurst] = useState<{ x: number; y: number; id: number } | null>(null);
    // What a gesture just did. A save is only announced once it has really changed.
    const [note, setNote] = useState<{ kind: 'save' | 'sound'; wasSaved: boolean; id: number } | null>(null);
    useEffect(() => {
        if (!note) return;
        const timer = setTimeout(() => setNote(null), 1300);
        return () => clearTimeout(timer);
    }, [note]);
    const fast = holding && isActive && !isPaused;
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [stageSize, setStageSize] = useState({ width: windowWidth, height });

    const experiment = useMemo(() => Platform.OS === 'web' ? matchClip(item) : undefined, [item]);
    const editorial = useMemo(
        () => editorialPresentation(item.videoUrl, item.description),
        [item.videoUrl, item.description],
    );
    const editorialLayout = useMemo(() => {
        if (!editorial) return null;
        return getEditorialFrameLayout(
            stageSize.width > 0 ? stageSize.width : windowWidth,
            stageSize.height > 0 ? stageSize.height : height,
        );
    }, [editorial, stageSize.width, stageSize.height, windowWidth, height]);

    const player = useVideoPlayer(encodeVideoUrl(item.videoUrl) || '', (p) => {
        p.loop = true;
        p.muted = muted;
        p.playbackRate = rate;
        if (isActive && !isPaused) {
            p.play();
        }
    });

    useEffect(() => {
        // Only the foreground player needs a progress timer.
        player.timeUpdateEventInterval = isActive && !isPaused ? 0.2 : 0;
        if (isActive && !isPaused) {
            player.play();
        } else {
            player.pause();
        }
    }, [isActive, isPaused, player]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/immutability -- Expo VideoPlayer is an imperative SharedObject.
        player.muted = muted;
        player.playbackRate = fast ? 2 : rate;
    }, [muted, player, rate, fast]);

    // On the web, start with sound. Browsers can refuse that until the page has been tapped;
    // then the clip carries on muted instead of standing still.
    const stage = useRef<React.ElementRef<typeof View>>(null);
    useEffect(() => {
        if (Platform.OS !== 'web' || !isActive || isPaused) return;
        const element = (stage.current as unknown as HTMLElement | null)?.querySelector?.('video');
        if (!element) return;
        let cancelled = false;
        element.play().catch(error => {
            if (cancelled) return;
            if (!element.muted && isAutoplayBlocked(error)) {
                element.muted = true;
                onAutoplayBlocked();
                void element.play().catch(() => {});
            }
        });
        return () => { cancelled = true; };
    }, [isActive, isPaused, muted, onAutoplayBlocked]);

    useEffect(() => {
        if (!restart) return;
        player.currentTime = 0;
        setIsPaused(false);
    }, [player, restart]);

    useEffect(() => { if (seekTo) { player.currentTime = seekTo.seconds; setIsPaused(false); } }, [player, seekTo]);

    useEventListener(player, 'timeUpdate', (event: any) => {
        const current = Number(event?.currentTime ?? player.currentTime ?? 0);
        const total = Number(player.duration ?? 0);
        setCurrentTime(Number.isFinite(current) && current >= 0 ? current * 1000 : 0);
        setDuration(Number.isFinite(total) && total > 0 ? total * 1000 : 0);
        if (isActive) {
            onPlaybackTime(item.id, Number.isFinite(current) && current >= 0 ? Math.floor(current) : 0);
            recordWatch(current, total);
        }
    });

    const togglePlayback = () => {
        if (isVideoFullscreen()) return;
        setIsPaused(!isPaused);
    };

    const handleSeek = (value: number) => {
        try {
            // eslint-disable-next-line react-hooks/immutability -- Seeking is part of Expo's imperative player API.
            player.currentTime = value / 1000;
        } catch (e) {
            console.warn('Video seek failed:', e);
        }
    };

    const gesture = useClipGestures({
        width: () => stageSize.width,
        onTap: togglePlayback,
        // Like only: another double tap never takes the like back.
        onDoubleTap: (x, y) => {
            setBurst({ x, y, id: Date.now() });
            if (!item.isLiked) onLike();
        },
        onHold: setHolding,
        onComments: onComment,
        onSave: () => { setNote({ kind: 'save', wasSaved: item.isSaved, id: Date.now() }); onSave(); },
        onMute: () => { setNote({ kind: 'sound', wasSaved: item.isSaved, id: Date.now() }); onToggleMute(); },
    });

    // Holding a finger down would otherwise open the browser's own video menu.
    useEffect(() => {
        if (Platform.OS !== 'web') return;
        const element = stage.current as unknown as HTMLElement | null;
        if (!element) return;
        const stop = (event: Event) => event.preventDefault();
        element.addEventListener('contextmenu', stop);
        element.style.setProperty('-webkit-touch-callout', 'none');
        return () => element.removeEventListener('contextmenu', stop);
    }, []);

    const availableTop = editorialLayout ? Math.max(0, editorialLayout.footageTop - topPadding) : 0;
    const compactEditorialTop = availableTop < 110;

    return (
        <View
            style={[styles.page, { height }]}
            onLayout={({ nativeEvent }) => {
                const { width: w, height: h } = nativeEvent.layout;
                if (w !== stageSize.width || h !== stageSize.height) {
                    setStageSize({ width: w, height: h });
                }
            }}
        >
            {!editorial && item.thumbnailUrl && (
                <Image source={{ uri: item.thumbnailUrl }} blurRadius={32} style={styles.ambientPoster} />
            )}
            {!editorial && (
                <LinearGradient
                    colors={['rgba(11,13,20,0.25)', 'rgba(8,10,16,0.72)', '#08090D']}
                    locations={[0, 0.67, 1]}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                />
            )}

            <View ref={stage} style={styles.stage}>
                <View {...gesture.props} style={[StyleSheet.absoluteFill, styles.touchArea]}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={isPaused ? 'Play video' : 'Pause video'}
                        style={StyleSheet.absoluteFill}
                        // Fingers are read by the view around this; keyboards and screen readers toggle at once.
                        onPress={Platform.OS === 'web' ? event => {
                            const click = event.nativeEvent as unknown as MouseEvent;
                            if (click.detail > 0) gesture.click(click.clientX, click.clientY); else togglePlayback();
                        } : undefined}
                        onAccessibilityTap={togglePlayback}
                    >
                        <VideoView
                            ref={videoRef}
                            player={player}
                            playsInline
                            fullscreenOptions={{ enable: true }}
                            style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
                            contentFit="contain"
                            nativeControls={false}
                            surfaceType="textureView"
                        />
                        {isPaused && !clearDisplay && (
                            <View style={styles.pauseOverlay}>
                                <Ionicons name="play" size={54} color="#FFF" />
                            </View>
                        )}
                    </Pressable>
                </View>

                {!clearDisplay && (
                    <Pressable accessibilityRole="button" accessibilityLabel={muted ? 'Unmute video' : 'Mute video'}
                        style={[styles.iconButton, styles.muteButton]} onPress={onToggleMute}>
                        <Ionicons name={muted ? 'volume-mute' : 'volume-medium'} size={19} color="#FFF" />
                    </Pressable>
                )}
                {burst && <LikeBurst key={burst.id} x={burst.x} y={burst.y} visible={item.isLiked} onDone={() => setBurst(null)} />}
            </View>

            {editorial && editorialLayout && (
                <>
                    {/* Conceal baked-in slate letterbox margins so the entire phone is one seamless #08090D ground. */}
                    <View
                        pointerEvents="none"
                        style={[styles.editorialMask, { top: 0, left: 0, right: 0, height: editorialLayout.footageTop + 2 }]}
                    />
                    <View
                        pointerEvents="none"
                        style={[styles.editorialMask, { top: editorialLayout.footageBottom - 2, left: 0, right: 0, bottom: 0 }]}
                    />
                    {editorialLayout.videoLeft > 0.5 && (
                        <>
                            <View
                                pointerEvents="none"
                                style={[styles.editorialMask, { top: 0, bottom: 0, left: 0, width: editorialLayout.videoLeft + 1 }]}
                            />
                            <View
                                pointerEvents="none"
                                style={[styles.editorialMask, { top: 0, bottom: 0, right: 0, width: editorialLayout.videoLeft + 1 }]}
                            />
                        </>
                    )}
                    <View
                        pointerEvents="none"
                        style={[
                            styles.editorialHairline,
                            { top: editorialLayout.footageTop, left: editorialLayout.videoLeft, width: editorialLayout.renderedWidth },
                        ]}
                    />
                    <View
                        pointerEvents="none"
                        style={[
                            styles.editorialHairline,
                            { top: editorialLayout.footageBottom, left: editorialLayout.videoLeft, width: editorialLayout.renderedWidth },
                        ]}
                    />
                </>
            )}

            {editorial && editorialLayout && !clearDisplay && availableTop > 48 && (
                <View pointerEvents="none" style={[styles.editorialTop, { top: topPadding, height: availableTop }]}>
                    <View style={[styles.editorialTopInner, compactEditorialTop && styles.editorialTopInnerCompact]}>
                        <View style={styles.editorialBrandRow}>
                            <View style={styles.editorialBrandLockup}>
                                <Image source={DATARIOT_LOGO} style={styles.editorialLogo} resizeMode="contain" />
                                <Text style={styles.editorialWordmark}>DATARIOT</Text>
                            </View>
                            {!!item.category && (
                                <View style={styles.editorialCategoryPill}>
                                    <Text numberOfLines={1} style={styles.editorialCategoryText}>
                                        {item.category.toUpperCase()}
                                    </Text>
                                </View>
                            )}
                        </View>
                        <Text
                            numberOfLines={compactEditorialTop ? 1 : 2}
                            style={[styles.editorialTitle, compactEditorialTop && styles.editorialTitleCompact]}
                        >
                            {item.title}
                        </Text>
                    </View>
                </View>
            )}

            {fast ? <GestureNote icon="fast-forward" text="2× speed" top={topPadding + 10} />
                : note?.kind === 'sound' ? <GestureNote icon={muted ? 'volume-x' : 'volume-2'} text={muted ? 'Sound off' : 'Sound on'} top={topPadding + 10} />
                    : note && item.isSaved !== note.wasSaved ? <GestureNote icon="bookmark" text={item.isSaved ? 'Saved' : 'Removed from saved'} top={topPadding + 10} />
                        : null}

            {!clearDisplay && <VideoControls
                attribution={(
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Open ${author}'s profile`}
                            disabled={!item.authorId && !item.profileId}
                            onPress={() => router.push({ pathname: '/user/[id]', params: { id: item.authorId || item.profileId! } })}
                            style={styles.attribution}
                        >
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>{author[0]?.toUpperCase()}</Text>
                                {item.avatarUrl && !avatarFailed && (
                                    <Image source={{ uri: item.avatarUrl }} onError={() => setAvatarFailed(true)} style={StyleSheet.absoluteFill} />
                                )}
                            </View>
                            <Text style={styles.author} numberOfLines={1}>@{author}</Text>
                        </Pressable>
                        {experiment && <Pressable accessibilityRole="button" accessibilityLabel="What if? Open experiment"
                            onPress={() => onExperiment(experiment)}
                            style={({ pressed }) => [styles.experiment, { opacity: pressed ? .75 : 1 }]}>
                            <Ionicons name="flask-outline" size={16} color="#182940" />
                            <Text style={{ color: '#182940', fontFamily: 'Outfit_600SemiBold', fontSize: 14 }}>What if?</Text>
                        </Pressable>}
                    </View>
                )}
                bottomPadding={bottomPadding}
                title={editorial ? editorial.context : item.title}
                hashtag={editorial && !editorial.context ? undefined : item.hashtag}
                credit={editorial?.credit ? `Footage · ${editorial.credit}` : undefined}
                flatBackground={!!editorial}
                currentTime={currentTime}
                duration={duration}
                onSeek={handleSeek}
                likes={item.likes}
                comments={item.comments}
                isLiked={item.isLiked}
                isSaved={item.isSaved}
                onLike={onLike}
                onComment={onComment}
                onSave={onSave}
                onComposeComment={onComposeComment}
                onMore={onMore}
                onFullscreen={onFullscreen}
            />}
        </View>
    );
}

export function FullScreenVideoModal(props: FullScreenVideoModalProps) {
    const { width } = useLayoutViewport();
    // Rotating a fullscreen phone can cross the desktop breakpoint. Keep the playing video mounted.
    const wide = Platform.OS === 'web' && width > 768;
    const [desktop, setDesktop] = useState(wide);
    useEffect(() => {
        if (!props.visible || !isVideoFullscreen()) setDesktop(wide);
    }, [props.visible, wide]);
    if (!props.visible) return null;
    if (desktop) {
        return <DesktopVideoViewer key={props.initialVideoId ?? 'feed'} {...props} />;
    }
    return <FullScreenVideoSession key={props.initialVideoId ?? 'feed'} {...props} />;
}

function FullScreenVideoSession({
    videos,
    initialVideoId,
    onClose,
    onLike,
    onSave,
    openOptionsOnMount = false,
    activeTab = 'trending',
    onSelectTab,
    onEndReached,
    watchSurface = 'other',
}: FullScreenVideoModalProps) {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const [listStart, setListStart] = useState<{ index: number; version: number }>();
    const [expanded, setExpanded] = useState(false);
    const exitingClip = useRef<string | null>(null);
    const [viewportHeight, setViewportHeight] = useState(0);
    const initialIndex = Math.max(0, videos.findIndex((video) => video.id === initialVideoId));
    const [viewableIndex, setViewableIndex] = useState<number | null>(null);
    const activeIndex = viewableIndex ?? initialIndex;
    const [commentSheet, setCommentSheet] = useState<{ videoId: string; compose: boolean } | null>(null);
    const [deepDiveVideo, setDeepDiveVideo] = useState<FeedVideo | null>(null);
    const [analysisSeconds, setAnalysisSeconds] = useState(0);
    const playbackTime = useRef({ videoId: '', seconds: 0 });
    const rememberPlaybackTime = useCallback((videoId: string, seconds: number) => {
        playbackTime.current = { videoId, seconds };
    }, []);
    const [seekRequest, setSeekRequest] = useState<{ id: string; seconds: number; nonce: number }>();
    const [moreOptionsId, setMoreOptionsId] = useState(openOptionsOnMount ? initialVideoId : null);
    const [clearDisplay, setClearDisplay] = useState(false);
    const [muted, setMuted] = useState(() => Platform.OS === 'web' && prefersMuted());
    const [rate, setRate] = useState(1);
    const [restart, setRestart] = useState<{ id: string } | null>(null);
    const moreOptionsVideo = videos.find(item => item.id === moreOptionsId);
    const [lab, setLab] = useState<{ video: FeedVideo; id: LabId } | null>(null);
    const playerIsVisible = !lab && !commentSheet && !moreOptionsVideo && !deepDiveVideo;
    const activeVideo = useRef<VideoView>(null);
    const [fullscreenFailed, setFullscreenFailed] = useState(false);
    const closeOptions = () => { setFullscreenFailed(false); setMoreOptionsId(null); };
    const openFullscreen = async () => {
        const view = activeVideo.current;
        const id = videos[activeIndex]?.id;
        if (!id) return;
        closeOptions();
        try {
            if (!view) throw new Error('Video unavailable');
            if (Platform.OS === 'web') {
                // Freeze the list under the native player so a resize cannot recycle the playing row.
                setExpanded(true);
                await enterVideoFullscreen(view.nativeRef.current, element => {
                    exitingClip.current = id;
                    setExpanded(false);
                    setMuted(element.muted);
                    setRate(element.playbackRate);
                });
            } else {
                await view.enterFullscreen();
            }
        } catch {
            setExpanded(false);
            setFullscreenFailed(true);
            setMoreOptionsId(id);
        }
    };
    const resizeFrame = (height: number) => {
        if (expanded || height === viewportHeight) return;
        // Rebase the paged list if the browser returns at a different height.
        // Otherwise the previous pixel offset can point to an entirely different clip.
        const element = activeVideo.current?.nativeRef.current as HTMLVideoElement | null;
        if (element && activeIndex > 0 && exitingClip.current === videos[activeIndex]?.id) {
            setSeekRequest({ id: videos[activeIndex].id, seconds: element.currentTime, nonce: Date.now() });
            setListStart(previous => ({ index: activeIndex, version: (previous?.version ?? 0) + 1 }));
        }
        exitingClip.current = null;
        setViewportHeight(height);
    };
    const toggleMute = () => { rememberMuted(!muted); setMuted(!muted); };
    const autoplayBlocked = useCallback(() => setMuted(true), []);
    const openAnalysis = (video: FeedVideo) => {
        setAnalysisSeconds(playbackTime.current.videoId === video.id ? playbackTime.current.seconds : 0);
        setDeepDiveVideo(video);
    };

    const viewabilityConfig = useMemo(() => ({ itemVisiblePercentThreshold: 51 }), []);
    const isFocused = useIsFocused();

    const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: any[] }) => {
        if (viewableItems.length > 0 && viewableItems[0].index != null) {
            setViewableIndex(viewableItems[0].index);
        }
    }, []);

    const handleBack = () => {
        if (isVideoFullscreen()) return;
        if (moreOptionsVideo) closeOptions();
        else if (clearDisplay) setClearDisplay(false);
        else onClose();
    };

    return (
        <Modal
            visible={isFocused}
            animationType="fade"
            onRequestClose={handleBack}
        >
            <StatusBar barStyle="light-content" />
            <GestureHandlerRootView style={styles.container}>
                <View style={[styles.frame, expanded ? { width: '100%', height: viewportHeight } : styles.mobileFrame]}
                    accessibilityElementsHidden={!!moreOptionsVideo} importantForAccessibility={moreOptionsVideo ? 'no-hide-descendants' : 'auto'}
                    aria-hidden={!!moreOptionsVideo} onLayout={(event) => resizeFrame(event.nativeEvent.layout.height)}>
                {clearDisplay ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Restore video controls" onPress={() => setClearDisplay(false)}
                        style={[styles.iconButton, styles.restoreButton, { top: Math.max(insets.top, 8) }]}>
                        <Ionicons name="scan-outline" size={20} color="#FFF" />
                    </Pressable>
                ) : <View style={[styles.header, { top: Math.max(insets.top, 8) }]}>
                    <View style={!onSelectTab && styles.balancedLeading}>
                        <Pressable accessibilityRole="button" accessibilityLabel="Close full-screen feed" style={styles.iconButton} onPress={onClose}>
                            <Ionicons name="close" size={24} color="#FFF" />
                        </Pressable>
                    </View>
                    <View style={styles.tabs}>
                        {(onSelectTab ? FEED_TABS : FEED_TABS.slice(1, 2)).map((tab) => (
                            <Pressable
                                key={tab.key}
                                accessibilityRole="tab"
                                accessibilityState={{ selected: activeTab === tab.key }}
                                style={[styles.tab, activeTab === tab.key && styles.activeTab]}
                                onPress={onSelectTab ? () => {
                                    if (tab.key !== activeTab) onSelectTab(tab.key);
                                } : undefined}
                            >
                                <Text style={[styles.tabLabel, activeTab === tab.key && styles.activeTabLabel]}>{tab.label}</Text>
                            </Pressable>
                        ))}
                    </View>
                    <View style={styles.headerActions}>
                        <LiveAnalysisButton dark active={isFocused && playerIsVisible} disabled={!videos[activeIndex]}
                            onOpen={() => { if (videos[activeIndex]) openAnalysis(videos[activeIndex]); }} />
                        <Pressable accessibilityRole="button" accessibilityLabel="More options" style={styles.iconButton}
                            disabled={!videos[activeIndex]} onPress={() => setMoreOptionsId(videos[activeIndex]?.id ?? null)}>
                            <Ionicons name="ellipsis-horizontal" size={23} color="#FFF" />
                        </Pressable>
                    </View>
                </View>}

                {viewportHeight > 0 && <FlatList
                    key={listStart?.version ?? 0}
                    scrollEnabled={!expanded && playerIsVisible}
                    style={styles.pager}
                    scrollEventThrottle={16}
                    initialScrollIndex={listStart?.index ?? initialIndex}
                    data={videos}
                    keyExtractor={item => item.id}
                    pagingEnabled
                    onEndReached={onEndReached}
                    onEndReachedThreshold={2}
                    initialNumToRender={2}
                    maxToRenderPerBatch={2}
                    windowSize={3}
                    showsVerticalScrollIndicator={false}
                    getItemLayout={(_, index) => ({
                        length: viewportHeight,
                        offset: viewportHeight * index,
                        index,
                    })}
                    viewabilityConfig={viewabilityConfig}
                    onViewableItemsChanged={onViewableItemsChanged}
                    renderItem={({ item, index }) => Math.abs(index - activeIndex) > 1 ? (
                        <View style={[styles.page, { height: viewportHeight }]} />
                    ) : (
                        <FullScreenVideoItem
                            item={item}
                            videoRef={index === activeIndex ? activeVideo : undefined}
                            onFullscreen={openFullscreen}
                            isActive={index === activeIndex && isFocused && playerIsVisible}
                            height={viewportHeight}
                            topPadding={clearDisplay ? 0 : Math.max(insets.top, 8) + 52}
                            bottomPadding={clearDisplay ? 0 : Math.max(insets.bottom, 8)}
                            clearDisplay={clearDisplay}
                            muted={muted}
                            rate={rate}
                            restart={restart?.id === item.id ? restart : null}
                            onToggleMute={toggleMute}
                            onAutoplayBlocked={autoplayBlocked}
                            onLike={() => onLike(item.id)}
                            onComment={() => setCommentSheet({ videoId: item.id, compose: false })}
                            onComposeComment={() => setCommentSheet({ videoId: item.id, compose: true })}
                            onSave={() => onSave(item.id)}
                            onMore={() => setMoreOptionsId(item.id)}
                            onExperiment={id => setLab({ video: item, id })}
                            onPlaybackTime={rememberPlaybackTime}
                            seekTo={seekRequest?.id === item.id ? seekRequest : undefined}
                            watchSurface={watchSurface}
                        />
                    )}
                />}
                </View>
                {!moreOptionsVideo && <GestureHint />}
                {moreOptionsVideo && (
                    <MoreOptionsModal
                        key={moreOptionsVideo.id}
                        video={moreOptionsVideo}
                        muted={muted}
                        rate={rate}
                        onClose={closeOptions}
                        onFullscreen={openFullscreen}
                        fullscreenFailed={fullscreenFailed}
                        onClearDisplay={() => { closeOptions(); setClearDisplay(true); }}
                        onRestart={() => { closeOptions(); setRestart({ id: moreOptionsVideo.id }); }}
                        onToggleMute={() => { closeOptions(); toggleMute(); }}
                        onRateChange={speed => { setRate(speed); closeOptions(); }}
                        onComments={() => { closeOptions(); setCommentSheet({ videoId: moreOptionsVideo.id, compose: false }); }}
                        onAuthor={moreOptionsVideo.authorId || moreOptionsVideo.profileId ? () => {
                            closeOptions();
                            onClose();
                            router.push({ pathname: '/user/[id]', params: { id: moreOptionsVideo.authorId || moreOptionsVideo.profileId! } });
                        } : undefined}
                        onDeepDive={() => { closeOptions(); openAnalysis(moreOptionsVideo); }}
                    />
                )}
            </GestureHandlerRootView>
            {lab && <LabModal initial={defaults(lab.id)} clip={lab.video} onClose={() => setLab(null)} />}
            <CommentsModal
                visible={!!commentSheet}
                videoId={commentSheet?.videoId ?? null}
                focusComposer={commentSheet?.compose}
                onClose={() => setCommentSheet(null)}
            />
            <DeepDiveModal
                visible={deepDiveVideo !== null}
                video={deepDiveVideo}
                seconds={analysisSeconds}
                onSeek={seconds => {
                    if (deepDiveVideo) setSeekRequest({ id: deepDiveVideo.id, seconds, nonce: Date.now() });
                    setDeepDiveVideo(null);
                }}
                onClose={() => setDeepDiveVideo(null)}
            />
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#08090D' },
    frame: { minHeight: 0, position: 'relative', overflow: 'hidden', backgroundColor: '#08090D' },
    mobileFrame: { flex: 1, width: '100%' },
    pager: { flex: 1, ...Platform.select({ web: { overscrollBehaviorY: 'contain' } }) },
    page: { width: '100%', backgroundColor: '#08090D', overflow: 'hidden',
        ...Platform.select({ web: { scrollSnapStop: 'always', scrollSnapAlign: 'start' } }) },
    ambientPoster: { ...StyleSheet.absoluteFill, opacity: 0.54 },
    header: {
        position: 'absolute', left: 10, right: 10, zIndex: 200,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    },
    tabs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 8 },
    headerActions: { flexDirection: 'row', alignItems: 'center' },
    balancedLeading: { width: 88 },
    tab: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 2, borderBottomWidth: 2, borderBottomColor: 'transparent' },
    activeTab: { borderBottomColor: '#FFF' },
    tabLabel: { color: '#C1C2C7', fontSize: 12, fontWeight: '700', letterSpacing: 1.7 },
    activeTabLabel: { color: '#FFF' },
    iconButton: {
        width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(8,9,13,0.45)',
    },
    restoreButton: { position: 'absolute', right: 10, zIndex: 200 },
    muteButton: {
        position: 'absolute',
        right: 14,
        bottom: 12,
        zIndex: 20,
    },
    stage: { ...StyleSheet.absoluteFill },
    touchArea: { ...Platform.select({ web: { touchAction: 'pan-y', userSelect: 'none' } as object }) },
    stageFooter: {
        position: 'absolute', left: 14, right: 14, bottom: 9,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
    },
    experiment: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginLeft: 'auto', gap: 5,
        minHeight: 40, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#DBE8F8' },
    attribution: { flexDirection: 'row', flexShrink: 1, alignItems: 'center', gap: 8, minHeight: 44 },
    avatar: {
        width: 37, height: 37, borderRadius: 19, borderWidth: 1, borderColor: '#FFF', overflow: 'hidden',
        backgroundColor: '#D9E4FF', alignItems: 'center', justifyContent: 'center',
    },
    avatarText: { color: '#101521', fontSize: 15, fontWeight: '700' },
    author: {
        flexShrink: 1, color: '#FFF', fontSize: 17, fontWeight: '700',
        textShadowColor: 'rgba(0,0,0,0.85)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
    },
    pauseOverlay: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)' },
    editorialMask: { position: 'absolute', backgroundColor: '#08090D' },
    editorialHairline: { position: 'absolute', height: 1, backgroundColor: 'rgba(217, 228, 255, 0.09)' },
    editorialTop: {
        position: 'absolute',
        left: 0,
        right: 0,
        justifyContent: 'flex-end',
        paddingHorizontal: 16,
    },
    editorialTopInner: {
        width: '100%',
        maxWidth: 560,
        alignSelf: 'center',
        paddingBottom: 18,
        gap: 11,
    },
    editorialTopInnerCompact: {
        paddingBottom: 10,
        gap: 6,
    },
    editorialBrandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    editorialBrandLockup: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    editorialLogo: {
        width: 19,
        height: 19,
    },
    editorialWordmark: {
        color: '#D9E4FF',
        fontSize: 11.5,
        letterSpacing: 3.4,
        fontFamily: theme.typography.fontFamilies.brand,
        includeFontPadding: false,
    },
    editorialCategoryPill: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor: 'rgba(217, 228, 255, 0.07)',
        borderWidth: 1,
        borderColor: 'rgba(217, 228, 255, 0.15)',
    },
    editorialCategoryText: {
        color: '#C6D7F5',
        fontSize: 10,
        letterSpacing: 1.5,
        fontFamily: theme.typography.fontFamilies.tech,
        includeFontPadding: false,
    },
    editorialTitle: {
        color: '#F4F7FF',
        fontSize: 22,
        lineHeight: 27,
        letterSpacing: -0.5,
        fontFamily: theme.typography.fontFamilies.semibold,
    },
    editorialTitleCompact: {
        fontSize: 18,
        lineHeight: 22,
        letterSpacing: -0.3,
    },
});
