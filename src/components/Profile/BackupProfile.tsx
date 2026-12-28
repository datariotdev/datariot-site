import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { User } from '@supabase/supabase-js';
import { usePalette } from '../../design-system/palette';
import { BACKUP_CLIPS } from '../../lib/feed/backupClips';
import { social } from '../../lib/firebase/social';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import type { Video } from '../../lib/supabase/hooks/useVideos';
import { useLayoutViewport } from '../Layout/useLayoutViewport';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import { ProfileClipCard } from './ProfileClipCard';

/** The profile of someone who signed in while the main service is offline: who they are and the clips they liked. */
export function BackupProfile({ user }: { user: User }) {
    const p = usePalette();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { signOut } = useAuth();
    const { width } = useLayoutViewport();
    const desktop = Platform.OS === 'web' && width > 768;
    const [gridWidth, setGridWidth] = useState(0);
    const [liked, setLiked] = useState<readonly Video[] | null>(null);
    const [failed, setFailed] = useState(false);
    const [attempt, retry] = useState(0);

    // Coming back from a clip shows a like given or taken there.
    useFocusEffect(useCallback(() => {
        let active = true;
        social.likes().then(({ mine }) => {
            if (!active) return;
            setLiked(BACKUP_CLIPS.filter(clip => mine.has(clip.id)));
            setFailed(false);
        }).catch(() => { if (active) setFailed(true); });
        return () => { active = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `attempt` asks again after an error.
    }, [attempt]));

    const name: string = user.user_metadata.username;
    const gap = desktop ? 14 : 2;
    const columns = desktop ? Math.max(3, Math.min(5, Math.floor(gridWidth / 210))) : 3;
    const tile = Math.max(0, Math.floor((gridWidth - gap * (columns - 1)) / columns));
    const inset = { paddingHorizontal: desktop ? 0 : 16 };
    const action = (label: string, onPress: () => void) => (
        <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.action, { opacity: pressed ? 0.8 : 1 }]}>
            <Text style={{ color: LOGO_INK, fontFamily: p.fonts.semibold, fontSize: 14 }}>{label}</Text>
        </Pressable>
    );

    return (
        <View style={{ flex: 1, backgroundColor: p.bg, paddingHorizontal: desktop ? 32 : 0 }}>
            <FlatList
                key={columns}
                data={gridWidth > 0 ? liked ?? [] : []}
                numColumns={columns}
                keyExtractor={clip => clip.id}
                onLayout={event => setGridWidth(event.nativeEvent.layout.width)}
                columnWrapperStyle={{ gap, marginBottom: gap }}
                contentContainerStyle={{ paddingTop: insets.top + (desktop ? 40 : 28), paddingBottom: 88 + insets.bottom }}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                    <ProfileClipCard
                        // View counts live in the main database, so none is shown.
                        item={{ id: item.id, title: item.title, thumbnailUrl: item.thumbnailUrl, videoUrl: item.videoUrl, duration: item.duration, category: item.category }}
                        width={tile}
                        compact={!desktop}
                        onPress={() => router.push({ pathname: '/video-player', params: { videoId: item.id } })}
                    />
                )}
                ListHeaderComponent={
                    <View style={[s.header, inset]}>
                        <View style={s.identity}>
                            <View style={s.avatar}>
                                <Text style={{ color: LOGO_INK, fontFamily: p.fonts.semibold, fontSize: 28 }}>{Array.from(name)[0]?.toUpperCase()}</Text>
                            </View>
                            <View style={s.names}>
                                <Text accessibilityRole="header" numberOfLines={1} style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 24 }}>{name}</Text>
                                <Text numberOfLines={1} style={{ color: p.sub, fontSize: 14 }}>{user.email}</Text>
                            </View>
                            <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={() => { void signOut(); }} hitSlop={4}
                                style={({ pressed }) => [s.signOut, { backgroundColor: p.soft, opacity: pressed ? 0.7 : 1 }]}>
                                <Ionicons name="log-out-outline" size={20} color={p.text} />
                            </Pressable>
                        </View>
                        <Text style={{ color: p.sub, fontSize: 14, lineHeight: 21, maxWidth: 560 }}>
                            Chats, Orvelis, uploads and earlier profiles are offline until early January. When they are back, sign in again {user.app_metadata.google ? 'with the same Google account' : 'with the same email and password'}.
                        </Text>
                        <Text accessibilityRole="header" style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 17, marginTop: 8 }}>
                            Liked clips{liked?.length ? <Text style={{ color: p.sub }}>  {liked.length}</Text> : null}
                        </Text>
                    </View>
                }
                ListEmptyComponent={
                    <View style={[s.empty, inset]}>
                        {failed ? <>
                            <Text style={{ color: p.sub, fontSize: 15 }}>Couldn’t load your liked clips.</Text>
                            {action('Try again', () => { setFailed(false); retry(n => n + 1); })}
                        </> : !liked ? <ActivityIndicator color={p.text} /> : <>
                            <Text style={{ color: p.sub, fontSize: 15, textAlign: 'center' }}>Clips you like are kept here.</Text>
                            {action('Watch the feed', () => router.push('/'))}
                        </>}
                    </View>
                }
            />
        </View>
    );
}

const s = StyleSheet.create({
    header: { gap: 16, paddingBottom: 16 },
    identity: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    avatar: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: LOGO_ICE },
    names: { flex: 1, minWidth: 0, gap: 4 },
    signOut: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    empty: { alignItems: 'center', gap: 18, paddingVertical: 44 },
    action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 12, backgroundColor: LOGO_ICE },
});
