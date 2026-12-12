import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Platform, Pressable, Share, StatusBar, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { useVideos, Video } from '../../lib/supabase/hooks/useVideos';
import { usePosts } from '../../lib/supabase/hooks/usePosts';
import { supabase } from '../../lib/supabase/client';
import { usePalette } from '../../design-system/palette';
import { MobileProfileHeader } from '../../components/Profile/MobileProfileHeader';
import { DesktopProfileHeader } from '../../components/Profile/DesktopProfileHeader';
import { ProfileEmptyState } from '../../components/Profile/ProfileEmptyState';
import { formatActivity, summarizeActivity } from '../../lib/utils/creatorActivity';
import { ProfileClipCard } from '../../components/Profile/ProfileClipCard';
import { ProfileTheses } from '../../components/Profile/ProfileTheses';
import { ProfileActivity } from '../../components/Profile/ProfileActivity';

type Tab = 'videos' | 'posts' | 'saved';
interface Profile {
    username: string; display_name: string; avatar_url: string | null; banner_url: string | null; bio: string | null;
    followers_count: number; following_count: number; videos_count: number; theses_count: number;
}

export default function ProfileScreen() {
    const auth = useAuth();
    return <ProfileContent key={auth.user?.id || 'guest'} user={auth.user} loadingAuth={auth.loading} />;
}

function ProfileContent({ user, loadingAuth }: { user: ReturnType<typeof useAuth>['user']; loadingAuth: boolean }) {
    const { width } = useLayoutViewport();
    const desktop = Platform.OS === 'web' && width > 768;
    const p = usePalette();
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loadingProfile, setLoadingProfile] = useState(true);
    const [profileError, setProfileError] = useState(false);
    const [activeTab, setActiveTab] = useState<Tab>('videos');
    const [showActivity, setShowActivity] = useState(false);
    const [shareStatus, setShareStatus] = useState('');
    const [gridWidth, setGridWidth] = useState(0);
    const list = useRef<FlatList<Video>>(null);
    const mounted = useRef(true);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
    const { videos, loading: loadingVideos, fetchError, refreshing, refresh, loadMore, hasMore } = useVideos({ type: 'user', userId: user?.id });
    const { posts, loading: loadingPosts, refresh: refreshPosts, deletePost } = usePosts(user?.id);
    const refreshOnFocus = useRef(() => {});
    const hasFocused = useRef(false);
    useEffect(() => { refreshOnFocus.current = () => { void refresh(); void refreshPosts(); }; }, [refresh, refreshPosts]);
    const ownVideos = useMemo(() => videos.filter(video => video.authorId === user?.id), [videos, user?.id]);
    const ownPosts = useMemo(() => posts.filter(post => post.userId === user?.id), [posts, user?.id]);
    const activityDetail = useMemo(() => {
        if (desktop) return undefined;
        if (fetchError) return 'Couldn’t update · Open to retry';
        if (loadingVideos || refreshing || loadingPosts) return 'Updating activity…';
        if (!ownVideos.length && !ownPosts.length) return 'Track views, likes and replies';
        const totals = summarizeActivity(ownVideos, ownPosts);
        const count = (value: number, label: string, plural = label + 's') =>
            `${formatActivity(value)}${hasMore ? '+' : ''} ${value === 1 && !hasMore ? label : plural}`;
        return [count(totals.views, 'view'), count(totals.likes, 'like'), count(totals.replies, 'reply', 'replies')].join(' · ');
    }, [desktop, fetchError, loadingVideos, refreshing, loadingPosts, ownVideos, ownPosts, hasMore]);
    const padding = desktop ? 32 : 0;
    const gap = desktop ? 14 : 2;
    const columns = useMemo(() => {
        if (!desktop) return 3;
        if (gridWidth >= 1000) return 5;
        if (gridWidth >= 780) return 4;
        return 3;
    }, [desktop, gridWidth]);
    const tileWidth = Math.max(0, Math.floor((gridWidth - gap * (columns - 1)) / columns));

    const fetchProfile = useCallback(async (alive: () => boolean) => {
        if (!user || !supabase) { if (alive()) setLoadingProfile(false); return; }
        if (alive()) { setLoadingProfile(true); setProfileError(false); }
        try {
            const results = await Promise.all([
                supabase.from('profiles').select('*').eq('id', user.id).single(),
                supabase.from('videos').select('id', { head: true, count: 'exact' }).eq('user_id', user.id),
                supabase.from('posts').select('id', { head: true, count: 'exact' }).eq('user_id', user.id).eq('is_published', true),
                supabase.from('follows').select('*', { head: true, count: 'exact' }).eq('following_id', user.id),
                supabase.from('follows').select('*', { head: true, count: 'exact' }).eq('follower_id', user.id),
            ]);
            const [identity, clips, theses, followers, following] = results;
            if (results.some(result => result.error)) throw new Error('Profile unavailable');
            if (alive()) setProfile({ ...identity.data, videos_count: clips.count ?? 0, theses_count: theses.count ?? 0,
                followers_count: followers.count ?? 0, following_count: following.count ?? 0 });
        } catch { if (alive()) setProfileError(true); }
        finally { if (alive()) setLoadingProfile(false); }
    }, [user]);
    useFocusEffect(useCallback(() => {
        let alive = true;
        void fetchProfile(() => alive);
        if (hasFocused.current) refreshOnFocus.current();
        hasFocused.current = true;
        return () => { alive = false; };
    }, [fetchProfile]));
    const retryProfile = () => { void fetchProfile(() => mounted.current); };
    const changeTab = (tab: Tab) => { setActiveTab(tab); list.current?.scrollToOffset({ offset: 0, animated: false }); };
    const openVideo = (id: string) => {
        setShowActivity(false);
        router.push({ pathname: '/video-player', params: { type: 'user', userId: user?.id, initialVideoId: id } });
    };
    const handleDelete = (id: string) => {
        const remove = async () => {
            try { await deletePost(id); setProfile(current => current ? { ...current, theses_count: Math.max(0, current.theses_count - 1) } : current); }
            catch { if (Platform.OS === 'web') window.alert('Couldn’t delete the thesis. Please try again.'); else Alert.alert('Couldn’t delete thesis', 'Please try again.'); }
        };
        if (Platform.OS === 'web') { if (window.confirm('Delete this thesis? This cannot be undone.')) void remove(); }
        else Alert.alert('Delete thesis?', 'This cannot be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { void remove(); } }]);
    };
    const share = async () => {
        const url = `https://datariot.xyz/user/${encodeURIComponent(user?.id || '')}`;
        try {
            if (Platform.OS === 'web' && navigator.share) await navigator.share({ title: 'Datariot profile', url });
            else if (Platform.OS === 'web' && navigator.clipboard) { await navigator.clipboard.writeText(url); setShareStatus('Link copied'); }
            else await Share.share({ message: url });
        } catch (error: any) { if (error?.name !== 'AbortError') { if (Platform.OS === 'web') window.alert('Couldn’t share the profile. Please try again.'); else Alert.alert('Couldn’t share', 'Please try again.'); } }
    };
    const refreshAll = () => { void refresh(); void refreshPosts(); };
    const action = (label: string, onPress: () => void) => <Pressable accessibilityRole="button" onPress={onPress} style={s.action}>
        <Text style={{ color: '#15243B', fontFamily: p.fonts.semibold, fontSize: 14 }}>{label}</Text><Ionicons name="arrow-forward" size={16} color="#15243B" />
    </Pressable>;

    if (loadingAuth) return <View style={[s.center, { backgroundColor: p.bg }]}><ActivityIndicator color={p.text} /></View>;
    if (!user) return <View style={[s.center, { backgroundColor: p.bg, gap: 16, padding: 28 }]}>
        <Ionicons name="person-circle-outline" size={56} color={p.sub} /><Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 25 }}>Your corner of Datariot</Text>
        <Text style={{ color: p.sub, textAlign: 'center' }}>Sign in to share your ideas and build your library.</Text>{action('Sign in', () => router.push('/auth/login'))}
    </View>;
    return <View style={[s.container, { backgroundColor: p.bg, paddingHorizontal: padding }]} onLayout={event => setGridWidth(event.nativeEvent.layout.width - padding * 2)}>
        <StatusBar barStyle={p.isDark ? 'light-content' : 'dark-content'} />
        <FlatList<Video>
            ref={list}
            key={`profile-videos-${columns}`}
            data={activeTab === 'videos' && gridWidth > 0 ? ownVideos : []}
            numColumns={columns}
            keyExtractor={item => item.id}
            columnWrapperStyle={{ gap, marginBottom: gap }}
            renderItem={({ item }) => (
                <ProfileClipCard
                    item={item}
                    width={tileWidth}
                    compact={!desktop}
                    onPress={() => openVideo(item.id)}
                />
            )}
            ListHeaderComponent={<>
                {desktop ? <DesktopProfileHeader userId={user.id} profile={profile} fallbackName={user.email?.split('@')[0] || 'Creator'} activeTab={activeTab} onTab={changeTab}
                    onActivity={() => setShowActivity(true)} onShare={() => { void share(); }} shareStatus={shareStatus} loading={loadingProfile}
                    videos={ownVideos} posts={ownPosts} activityLoading={loadingVideos || refreshing || loadingPosts} activityError={!!fetchError} hasMore={hasMore} />
                    : <MobileProfileHeader profile={profile} userId={user.id} fallbackName={user.email?.split('@')[0]} own activityDetail={activityDetail} activeTab={activeTab} onTab={changeTab}
                        onEdit={() => router.push('/edit-profile')} onSettings={() => router.push('/settings')} onActivity={() => setShowActivity(true)} />}
                {profileError && <View style={[s.notice, { backgroundColor: p.cardHigh }]}><Text style={{ color: p.sub }}>Couldn’t update profile details.</Text><Pressable accessibilityRole="button" onPress={retryProfile} style={s.action}><Text style={{ color: '#15243B', fontFamily: p.fonts.semibold }}>Retry</Text></Pressable></View>}
                {activeTab === 'posts' && <View style={{ paddingHorizontal: desktop ? 0 : 16 }}>
                    <ProfileTheses posts={ownPosts} loading={loadingPosts} onDelete={handleDelete} />
                </View>}
                {activeTab === 'posts' && loadingPosts && <ActivityIndicator style={{ padding: 24 }} color={p.text} />}
                {activeTab === 'saved' && <ProfileEmptyState tab="saved" onPress={() => router.push('/')} />}
                {activeTab === 'videos' && !ownVideos.length && !loadingVideos && !fetchError &&
                    <ProfileEmptyState tab="videos" onPress={() => router.push('/create')} />}
            </>}
            ListFooterComponent={activeTab === 'videos' ? <View style={{ paddingVertical: 16, gap: 12 }}>
                {loadingVideos && <ActivityIndicator color={p.text} />}
                {fetchError && <View style={s.empty}><Text style={{ color: p.sub }}>Couldn’t load your clips.</Text>{action('Try again', () => { void refresh(); })}</View>}
                {hasMore && !loadingVideos && !fetchError && action('Load more clips', loadMore)}
            </View> : undefined}
            onEndReached={() => { if (activeTab === 'videos' && !loadingVideos && hasMore && !fetchError) loadMore(); }}
            onEndReachedThreshold={0.5}
            contentContainerStyle={{ paddingBottom: 88 + insets.bottom }}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={false}
            initialNumToRender={12}
            maxToRenderPerBatch={9}
            windowSize={5}
            refreshing={refreshing}
            onRefresh={refreshAll}
        />
        <ProfileActivity visible={showActivity} onClose={() => setShowActivity(false)} videos={ownVideos} posts={ownPosts} loading={loadingVideos || refreshing || loadingPosts}
            hasMore={hasMore} error={fetchError} onRetry={refreshAll} onLoadMore={loadMore} onVideo={openVideo} onTheses={() => { setShowActivity(false); changeTab('posts'); }}
            onCreate={() => { setShowActivity(false); router.push('/create'); }} />
    </View>;
}
const s = StyleSheet.create({
    container: { flex: 1, width: '100%', minHeight: 0 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    action: { alignSelf: 'center', minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 18, borderRadius: 12, backgroundColor: '#D9E4FF' },
    empty: { paddingHorizontal: 24, paddingVertical: 48, gap: 15, alignItems: 'center' },
    notice: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, padding: 18, marginBottom: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'space-between' },
    tileGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '48%' },
    tileText: { position: 'absolute', bottom: 12, left: 12, right: 12 },
    category: { position: 'absolute', top: 12, left: 12, maxWidth: '80%', backgroundColor: 'rgba(18,31,51,0.4)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
});
