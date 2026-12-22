/** @jsxImportSource react */
import React from 'react';
import { View, StyleSheet, ActivityIndicator, Text, Pressable, StatusBar } from 'react-native';
import { useLocalSearchParams, useRouter, Stack, useIsFocused } from 'expo-router';
import { useVideos, FeedType } from '@lib/supabase/hooks/useVideos';
import { useMemberAction } from '@lib/supabase/hooks/useMemberAction';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../design-system/palette';
import { FullScreenVideoModal } from '../components/VideoFeed/FullScreenVideoModal';

export default function VideoPlayerScreen() {
    const focused = useIsFocused();
    const params = useLocalSearchParams<{
        type?: FeedType; userId?: string; hashtag?: string; searchQuery?: string;
        initialVideoId?: string; videoId?: string; openComments?: string; sort?: 'recent' | 'popular';
    }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const p = usePalette();

    const value = (param: string | string[] | undefined) => {
        const text = Array.isArray(param) ? param[0] : param;
        return text && text !== 'undefined' ? text : undefined;
    };
    const type = (value(params.type) || 'trending') as FeedType;
    const search = value(params.searchQuery);
    const videoId = value(params.videoId);
    const initialId = value(params.initialVideoId) || videoId;

    const { videos, loading, error, loadMore, refresh, toggleLike, toggleFollow, toggleSave } = useVideos(
        videoId
            ? { type: 'trending', videoId }
            : {
                type,
                userId: value(params.userId),
                hashtag: value(params.hashtag),
                searchQuery: search,
                sort: value(params.sort) as 'recent' | 'popular' | undefined,
            }
    );

    const asMember = useMemberAction();

    const back = () => router.canGoBack() ? router.back() : router.replace('/(tabs)');
    const background = p.isDark ? '#08090D' : '#F7F8FA';
    const collectionTitle = type === 'user'
        ? 'Video library'
        : type === 'saved'
            ? 'Saved clips'
        : search
            ? `Search: "${search}"`
            : type === 'ai'
                ? 'Arena'
                : type === 'following'
                    ? 'Circle'
                    : 'Watch';

    return (
        <View style={[s.root, { backgroundColor: background }]}>
            <Stack.Screen options={{ headerShown: false }} />
            <StatusBar barStyle={p.isDark ? 'light-content' : 'dark-content'} />

            {loading && videos.length === 0 ? (
                <View style={[s.center, { paddingTop: insets.top + 20 }]}>
                    <View style={s.toolbar}>
                        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Go back" style={s.back} hitSlop={4}>
                            <Feather name="arrow-left" size={22} color={p.text} />
                        </Pressable>
                        <Text style={[s.wordmark, { color: p.text, fontFamily: p.fonts.semibold }]}>
                            datariot<Text style={{ color: p.faint, fontFamily: p.fonts.regular }}> / watch</Text>
                        </Text>
                        <View style={{ width: 44 }} />
                    </View>
                    <View style={s.loaderWrap}>
                        <ActivityIndicator size="large" color={p.accent} />
                        <Text style={[s.loadingText, { color: p.sub, fontFamily: p.fonts.medium }]}>
                            Loading video player…
                        </Text>
                    </View>
                </View>
            ) : videos.length === 0 ? (
                <View style={[s.center, { paddingTop: insets.top + 20 }]}>
                    <View style={s.toolbar}>
                        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Go back" style={s.back} hitSlop={4}>
                            <Feather name="arrow-left" size={22} color={p.text} />
                        </Pressable>
                        <Text style={[s.wordmark, { color: p.text, fontFamily: p.fonts.semibold }]}>
                            datariot<Text style={{ color: p.faint, fontFamily: p.fonts.regular }}> / watch</Text>
                        </Text>
                        <View style={{ width: 44 }} />
                    </View>
                    <View style={s.emptyWrap}>
                        <View style={[s.emptyIcon, { backgroundColor: p.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)' }]}>
                            <Feather name={error ? 'alert-circle' : 'play-circle'} size={32} color={p.faint} />
                        </View>
                        <Text style={[s.emptyTitle, { color: p.text, fontFamily: p.fonts.semibold }]}>
                            {error ? 'Couldn’t load these videos' : 'No videos found'}
                        </Text>
                        <Text style={[s.emptyText, { color: p.sub, fontFamily: p.fonts.regular }]}>
                            {error ? 'Please check your connection and give it another try.' : 'This clip or collection might have been removed.'}
                        </Text>
                        <View style={s.btnRow}>
                            <Pressable onPress={error ? refresh : back} accessibilityRole="button" style={[s.primaryBtn, { backgroundColor: p.accent }]}>
                                <Text style={[s.primaryBtnText, { color: p.onAccent, fontFamily: p.fonts.medium }]}>
                                    {error ? 'Try again' : 'Back to library'}
                                </Text>
                            </Pressable>
                            <Pressable onPress={back} accessibilityRole="button" style={[s.secondaryBtn, { borderColor: p.border }]}>
                                <Text style={[s.secondaryBtnText, { color: p.text, fontFamily: p.fonts.medium }]}>
                                    Go back
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            ) : (
                <FullScreenVideoModal
                    visible={focused}
                    videos={videos}
                    initialVideoId={initialId || (videos[0]?.id ?? null)}
                    collectionTitle={collectionTitle}
                    onClose={back}
                    onLike={id => asMember(() => { void toggleLike(id); })}
                    onSave={id => asMember(() => { void toggleSave(id); })}
                    onFollow={id => asMember(() => { void toggleFollow(id); })}
                    onEndReached={loadMore}
                    openOptionsOnMount={false}
                />
            )}
        </View>
    );
}

const s = StyleSheet.create({
    root: { flex: 1 },
    toolbar: {
        width: '100%',
        maxWidth: 1200,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    wordmark: { fontSize: 16, letterSpacing: -0.4 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', paddingHorizontal: 24 },
    loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingBottom: 80 },
    loadingText: { fontSize: 14, letterSpacing: -0.2 },
    emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 80, maxWidth: 440 },
    emptyIcon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
    emptyTitle: { fontSize: 22, letterSpacing: -0.5, textAlign: 'center' },
    emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 21 },
    btnRow: { flexDirection: 'row', gap: 12, marginTop: 16 },
    primaryBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
    primaryBtnText: { fontSize: 14 },
    secondaryBtn: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, borderWidth: 1 },
    secondaryBtnText: { fontSize: 14 },
});
