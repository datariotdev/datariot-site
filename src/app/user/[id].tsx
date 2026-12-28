import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';
import { LOGO_ICE, LOGO_INK } from '../../components/Navigation/navigationColors';
import { MobileProfileHeader } from '../../components/Profile/MobileProfileHeader';
import { ProfileClipCard } from '../../components/Profile/ProfileClipCard';
import { realThumb } from '../../components/VideoFeed/feedMedia';
import { usePalette } from '../../design-system/palette';
import { useAuth } from '@lib/supabase/hooks/useAuth';
import { useVideos, type Video } from '@lib/supabase/hooks/useVideos';
import { usePosts, type Post } from '@lib/supabase/hooks/usePosts';
import { supabase } from '@lib/supabase/client';
import { notify } from '@lib/utils/dialog';
import { isServiceOutage } from '@lib/feed/backupClips';
import { memberClips } from '@lib/feed/memberClips';
import { offlineProfile } from '@lib/feed/offlineProfile';

interface ProfileData {
    username: string;
    display_name: string;
    avatar_url: string | null;
    banner_url: string | null;
    bio: string | null;
    /** Missing while the main database is offline. */
    followers_count?: number;
    following_count?: number;
    videos_count: number;
}

function ClipPreview({ videoUrl }: { videoUrl: string }) {
    const player = useVideoPlayer(videoUrl, player => {
        player.muted = true;
        player.pause();
    });

    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
        </View>
    );
}

export default function UserProfileScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { user } = useAuth();
    if (!id) return <Redirect href="/" />;
    if (user?.id === id) return <Redirect href="/profile" />;
    return <PublicProfileScreen key={id} id={id} currentUserId={user?.id} />;
}

function PublicProfileScreen({ id, currentUserId }: { id: string; currentUserId?: string }) {
    const { width: windowWidth } = useWindowDimensions();
    const compact = windowWidth <= 768;
    const contentWidth = compact ? windowWidth : Math.min(windowWidth - 64, 1080);
    const columns = contentWidth >= 1000 ? 5 : contentWidth >= 780 ? 4 : 3;
    const gap = compact ? 3 : 14;
    const gridPadding = compact ? 16 : 0;
    const itemWidth = Math.max(0, (contentWidth - gridPadding * 2 - gap * (columns - 1)) / columns);
    const p = usePalette();
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [missing, setMissing] = useState(false);
    const [failed, setFailed] = useState(false);
    /** Shown from the clips alone: following and messages need the main database. */
    const [offline, setOffline] = useState(false);
    const [activeTab, setActiveTab] = useState<'posts' | 'videos'>('videos');
    const [isFollowing, setIsFollowing] = useState(false);
    const followPendingRef = useRef(false);
    const [followPending, setFollowPending] = useState(false);
    const { videos, loading: loadingVideos, fetchError, hasMore, loadMore } = useVideos({ type: 'user', userId: id });
    const { posts, loading: loadingPosts } = usePosts(id);

    const fetchProfile = useCallback(async () => {
        if (!supabase) return;
        // Anything but a real account id cannot match a profile, unless it belongs to someone who joined during the outage.
        if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
            const stored = offlineProfile(id, await memberClips());
            if (stored) { setProfile(stored); setOffline(true); } else setMissing(true);
            return;
        }

        setFailed(false);
        try {
            const { data: profileData, error: profileError } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', id)
                .maybeSingle();

            if (profileError) throw profileError;
            if (!profileData) { setMissing(true); return; }

            const { count } = await supabase
                .from('videos')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', id);

            const [followers, following] = await Promise.all([
                supabase.from('follows').select('*', { count: 'exact', head: true }).eq('following_id', id),
                supabase.from('follows').select('*', { count: 'exact', head: true }).eq('follower_id', id),
            ]);
            if (profileData) {
                setOffline(false);
                setProfile({
                    ...profileData,
                    followers_count: followers.count ?? profileData.followers_count,
                    following_count: following.count ?? profileData.following_count,
                    videos_count: count || 0
                });
            }
        } catch (error) {
            const stored = isServiceOutage((error as Error)?.message) ? offlineProfile(id, await memberClips()) : null;
            if (stored) { setProfile(stored); setOffline(true); return; }
            console.error('Error fetching profile:', error);
            setFailed(true);
        }
    }, [id]);

    const checkIfFollowing = useCallback(async () => {
        if (!supabase || !currentUserId) return;

        const { data } = await supabase
            .from('follows')
            .select('*')
            .eq('follower_id', currentUserId)
            .eq('following_id', id)
            .limit(1)
            .maybeSingle();

        if (data) {
            setIsFollowing(true);
        } else {
            setIsFollowing(false);
        }
    }, [currentUserId, id]);

    useEffect(() => {
        fetchProfile();
    }, [fetchProfile]);

    useEffect(() => {
        checkIfFollowing();
    }, [checkIfFollowing]);

    const handleFollow = async () => {
        if (!currentUserId) {
            router.push('/auth/login');
            return;
        }

        if (!supabase || followPendingRef.current) return;
        followPendingRef.current = true;
        setFollowPending(true);
        const wasFollowing = isFollowing;
        setIsFollowing(!wasFollowing);
        try {
            const result = wasFollowing
                ? await supabase.from('follows').delete().eq('follower_id', currentUserId).eq('following_id', id)
                : await supabase.from('follows').insert({ follower_id: currentUserId, following_id: id });
            if (result.error) throw result.error;
            setProfile(previous => previous ? {
                ...previous,
                followers_count: Math.max(0, (previous.followers_count || 0) + (wasFollowing ? -1 : 1)),
            } : previous);
        } catch {
            setIsFollowing(wasFollowing);
            notify('Couldn’t update follow', 'Please try again.');
        } finally {
            followPendingRef.current = false;
            setFollowPending(false);
        }
    };

    const handleMessage = () => {
        if (!currentUserId) {
            router.push('/auth/login');
            return;
        }
        router.push({
            pathname: '/chat/[id]',
            params: {
                id,
                name: profile?.display_name || profile?.username || 'User',
                userId: id
            }
        });
    };

    const renderVideo = (item: Video) => {
        const thumbnailUrl = realThumb(item.thumbnailUrl) ?? undefined;
        return (
            <ProfileClipCard
                item={{ ...item, thumbnailUrl }}
                width={itemWidth}
                compact={compact}
                fallback={!thumbnailUrl && item.videoUrl ? <ClipPreview videoUrl={item.videoUrl} /> : undefined}
                onPress={() => router.push({
                    pathname: '/video-player',
                    params: { type: 'user', userId: id, initialVideoId: item.id },
                })}
            />
        );
    };

    const renderPost = (item: Post) => (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open thesis"
            onPress={() => router.push({ pathname: '/debate/[id]', params: { id: item.id } })}
            style={[styles.post, { borderColor: p.border, backgroundColor: p.card }]}
        >
            <Text style={{ color: p.text, fontFamily: p.fonts.regular, fontSize: 16, lineHeight: 23 }}>
                {item.content}
            </Text>
            <Text style={{ color: p.faint, marginTop: 10 }}>
                {item.timestamp} · {item.comments} {item.comments === 1 ? 'argument' : 'arguments'}
            </Text>
        </Pressable>
    );

    if (missing || (failed && !profile)) return (
        <View style={[styles.container, styles.missing, { backgroundColor: p.bg }]}>
            <Stack.Screen options={{ headerShown: false }} />
            <Text accessibilityRole="header" style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 22, textAlign: 'center' }}>
                {missing ? 'This profile doesn’t exist' : 'Couldn’t load this profile'}
            </Text>
            <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 15, textAlign: 'center' }}>
                {missing ? 'The link may be wrong, or the account was removed.' : 'Check your connection and try again.'}
            </Text>
            <Pressable accessibilityRole="button" onPress={() => { if (missing) router.replace('/'); else void fetchProfile(); }}
                style={({ pressed }) => [styles.missingAction, { backgroundColor: LOGO_ICE, opacity: pressed ? 0.8 : 1 }]}>
                <Text style={{ color: LOGO_INK, fontFamily: p.fonts.semibold, fontSize: 14 }}>{missing ? 'Back to feed' : 'Try again'}</Text>
            </Pressable>
        </View>
    );

    const showVideos = activeTab === 'videos';
    const loading = showVideos ? loadingVideos : loadingPosts;
    return (
        <View style={[styles.container, { backgroundColor: p.bg }]}>
            <Stack.Screen options={{ headerShown: false }} />
            <FlatList<Video | Post>
                key={showVideos ? columns : 'posts'}
                data={showVideos ? videos : posts}
                keyExtractor={item => item.id}
                renderItem={({ item }) => 'userId' in item ? renderPost(item) : renderVideo(item)}
                numColumns={showVideos ? columns : 1}
                style={{ width: contentWidth }}
                contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 24, 40), gap }}
                columnWrapperStyle={showVideos ? { paddingHorizontal: gridPadding, gap } : undefined}
                ListHeaderComponent={
                    <View style={{ marginBottom: 18 - gap }}>
                        <MobileProfileHeader
                            profile={profile}
                            userId={id}
                            activeTab={activeTab}
                            onTab={setActiveTab}
                            onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
                            onFollow={offline ? undefined : handleFollow}
                            onMessage={offline ? undefined : handleMessage}
                            isFollowing={isFollowing}
                            followPending={followPending}
                        />
                    </View>
                }
                onEndReached={showVideos ? loadMore : undefined}
                onEndReachedThreshold={0.6}
                ListFooterComponent={showVideos && hasMore && !fetchError && videos.length > 0
                    ? <ActivityIndicator style={{ paddingVertical: 20 }} color={p.accent} /> : undefined}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        {loading ? <ActivityIndicator color={p.accent} /> : (
                            <Text style={{ color: p.sub, fontFamily: p.fonts.regular }}>
                                {showVideos ? 'No clips yet.' : offline ? 'Theses are back in early January.' : 'No theses yet.'}
                            </Text>
                        )}
                    </View>
                }
                showsVerticalScrollIndicator={false}
                removeClippedSubviews={Platform.OS === 'android'}
                windowSize={5}
                initialNumToRender={12}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, alignItems: 'center' },
    post: { marginHorizontal: 20, padding: 16, borderRadius: 16, borderWidth: 1 },
    empty: { padding: 40, alignItems: 'center' },
    missing: { justifyContent: 'center', gap: 12, paddingHorizontal: 28 },
    missingAction: { minHeight: 44, marginTop: 8, paddingHorizontal: 20, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
