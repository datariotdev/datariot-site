import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { useRouter } from 'expo-router';
import { ProfileTabs } from './ProfileTabs';
import { Connections } from './MobileProfileHeader';
import { CreatorActivityCard } from './CreatorActivityCard';
import type { Video } from '../../lib/supabase/hooks/useVideos';
import type { Post } from '../../lib/supabase/hooks/usePosts';

type Tab = 'videos' | 'posts' | 'saved';
type Props = {
    profile: { display_name?: string; username?: string; bio?: string | null; banner_url?: string | null; avatar_url?: string | null;
        followers_count?: number; following_count?: number; videos_count?: number; theses_count?: number } | null;
    userId: string; fallbackName: string; activeTab: Tab; onTab: (tab: Tab) => void; onActivity: () => void;
    onShare: () => void; shareStatus: string; loading: boolean;
    videos: Video[]; posts: Post[]; activityLoading: boolean; activityError: boolean; hasMore: boolean;
};
export function DesktopProfileHeader({ profile, userId, fallbackName, activeTab, onTab, onActivity, onShare, shareStatus, loading, videos, posts, activityLoading, activityError, hasMore }: Props) {
    const p = usePalette();
    const router = useRouter();
    const [connections, setConnections] = React.useState<'followers' | 'following' | null>(null);
    const name = profile?.display_name || fallbackName;
    const [failedAvatar, setFailedAvatar] = React.useState<string | null>(null);
    return <View>
        <View style={s.identityRow}>
            <View style={[s.avatar, { backgroundColor: p.cardHigh }]}>
                {profile?.avatar_url && profile.avatar_url !== failedAvatar ? <Image source={{ uri: profile.avatar_url }} style={StyleSheet.absoluteFill} onError={() => setFailedAvatar(profile.avatar_url || null)} />
                    : <Text style={{ fontFamily: p.fonts.semibold, fontSize: 29, color: p.text }}>{name[0]?.toUpperCase()}</Text>}
            </View>
            <View style={s.identityText}>
                <Text accessibilityRole="header" numberOfLines={2} style={[s.name, { color: p.text, fontFamily: p.fonts.semibold }]}>{name}</Text>
                <Text numberOfLines={1} style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 14, marginTop: 5 }}>@{profile?.username || fallbackName}</Text>
            </View>
            <View style={s.actions}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/edit-profile')} style={[s.action, { backgroundColor: LOGO_ICE }]}>
                <Ionicons name="create-outline" size={16} color={LOGO_INK} /><Text style={{ color: LOGO_INK, fontFamily: p.fonts.semibold, fontSize: 13 }}>Edit profile</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={shareStatus || 'Copy profile link'} onPress={onShare} style={[s.iconButton, { backgroundColor: p.soft, borderRadius: 12 }]}>
                <Ionicons name={shareStatus ? 'checkmark' : 'share-outline'} size={18} color={p.text} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Profile settings" onPress={() => router.push('/settings')} style={s.iconButton}>
                <Ionicons name="options-outline" size={20} color={p.sub} />
            </Pressable>
            </View>
        </View>
        <View style={s.summaryRow}>
            <View style={s.details}>
                {profile?.bio ? <Text style={[s.bio, { color: p.text, fontFamily: p.fonts.regular }]}>{profile.bio}</Text>
                    : <Pressable accessibilityRole="button" onPress={() => router.push('/edit-profile')}><Text style={[s.bio, { color: p.sub, fontFamily: p.fonts.regular }]}>Add a little about yourself <Ionicons name="arrow-forward" size={13} /></Text></Pressable>}
                <View style={s.stats}>
                    {([
                        ['Videos', profile?.videos_count], ['Theses', profile?.theses_count], ['Followers', profile?.followers_count], ['Following', profile?.following_count],
                    ] as const).map(([label, count]) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={`${count ?? 0} ${label}`} onPress={() => label === 'Followers' || label === 'Following' ? setConnections(label === 'Followers' ? 'followers' : 'following') : onTab(label === 'Videos' ? 'videos' : 'posts')} style={{ gap: 4 }}>
                        <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 21 }}>{loading ? '—' : (count ?? 0).toLocaleString()}</Text>
                        <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 12 }}>{label}</Text>
                    </Pressable>)}
                </View>
            </View>
            <CreatorActivityCard videos={videos} posts={posts} loading={activityLoading} error={activityError} partial={hasMore} onPress={onActivity}
                onTheses={() => onTab('posts')} onCreate={() => router.push('/create')} />
        </View>
        <ProfileTabs active={activeTab} onChange={onTab} />
        <Connections visible={connections} userId={userId} onClose={() => setConnections(null)} />
    </View>;
}
const s = StyleSheet.create({
    iconButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
    identityRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16, paddingTop: 24, paddingBottom: 4 },
    identityText: { flex: 1, minWidth: 160 },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    avatar: { width: 72, height: 72, borderRadius: 36, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    action: { minHeight: 38, borderRadius: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 7 },
    name: { fontSize: 24, lineHeight: 28, letterSpacing: -0.5 },
    bio: { fontSize: 14, lineHeight: 20, maxWidth: 640 },
    summaryRow: { flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, justifyContent: 'space-between', marginTop: 12, marginBottom: 12 },
    details: { flexGrow: 1, flexBasis: 280, gap: 12, paddingVertical: 2 },
    stats: { flexDirection: 'row', gap: 28 },
});
