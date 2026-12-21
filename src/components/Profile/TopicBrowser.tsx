/** @jsxImportSource react */
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useIsFocused, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../../design-system/palette';
import { useVideos } from '../../lib/supabase/hooks/useVideos';
import type { CreatorTopic } from '../../lib/utils/creatorTopics';
import { useLayoutViewport } from '../Layout/useLayoutViewport';
import { navigationColors } from '../Navigation/navigationColors';
import { ProfileClipCard } from './ProfileClipCard';

type Props = {
    userId: string;
    topics: CreatorTopic[];
    initial: CreatorTopic | 'all';
    onClose: () => void;
};

export function TopicBrowser({ userId, topics, initial, onClose }: Props) {
    const p = usePalette();
    const nav = navigationColors(p.isDark);
    const focused = useIsFocused();
    const { width, layoutHeight } = useLayoutViewport();
    const insets = useSafeAreaInsets();
    const [topic, setTopic] = useState(initial === 'all' ? null : initial);
    const height = Math.min(680, Math.max(160, layoutHeight - insets.top - insets.bottom - 40));
    const panelWidth = Math.min(680, width - 24);
    const back = () => topic ? setTopic(null) : onClose();

    return (
        <Modal visible={focused} transparent animationType="fade" onRequestClose={back}>
            <View style={[s.scrim, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close topics" />
                <View accessibilityViewIsModal style={[s.panel, { width: panelWidth, height, backgroundColor: p.bg }]}>
                    <View style={[s.toolbar, { borderBottomColor: p.border }]}>
                        {topic && <Pressable accessibilityRole="button" accessibilityLabel="All topics" onPress={back} style={s.icon}>
                            <Feather name="arrow-left" color={p.text} size={21} />
                        </Pressable>}
                        <Text numberOfLines={1} accessibilityRole="header" style={[s.title, { color: p.text, marginLeft: topic ? 2 : 12 }]}>
                            {topic ? topic.category.replace(/_/g, ' ') : 'All topics'}
                        </Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={s.icon}>
                            <Feather name="x" color={p.text} size={21} />
                        </Pressable>
                    </View>
                    {topic ? (
                        <TopicClips key={topic.category} category={topic.category} userId={userId} width={panelWidth} />
                    ) : (
                        <ScrollView contentContainerStyle={s.list}>
                            {topics.map(item => (
                                <Pressable key={item.category} accessibilityRole="button"
                                    onPress={() => setTopic(item)}
                                    style={({ pressed }) => [s.item, { borderBottomColor: p.border, backgroundColor: pressed ? p.cardHigh : 'transparent' }]}>
                                    <Feather name="folder" color={nav.ink} size={20} />
                                    <Text numberOfLines={1} style={[s.topic, { color: p.text }]}>{item.category.replace(/_/g, ' ')}</Text>
                                    <Text style={[s.quantity, { color: p.sub }]}>{item.count} {item.count === 1 ? 'clip' : 'clips'}</Text>
                                    <Feather name="chevron-right" color={p.sub} size={16} />
                                </Pressable>
                            ))}
                        </ScrollView>
                    )}
                </View>
            </View>
        </Modal>
    );
}

// Only mount a filtered query after a topic is opened. The main profile grid keeps its own cursor.
function TopicClips({ userId, category, width }: { userId: string; category: string; width: number }) {
    const p = usePalette();
    const router = useRouter();
    const { videos, loading, fetchError, refreshing, refresh, loadMore, hasMore } = useVideos({ type: 'user', userId, category });
    const columns = width >= 540 ? 3 : 2;
    const gap = 10;
    const tileWidth = Math.floor((width - 32 - gap * (columns - 1)) / columns);
    const busy = loading || refreshing;
    return (
        <FlatList
            key={columns} numColumns={columns}
            data={videos.filter(v => v.authorId === userId && v.category === category)}
            keyExtractor={item => item.id}
            initialNumToRender={6} windowSize={3}
            contentContainerStyle={s.grid} columnWrapperStyle={{ gap, marginBottom: gap }}
            renderItem={({ item }) => (
                <ProfileClipCard item={item} width={tileWidth} compact={tileWidth < 155}
                    onPress={() => router.push({ pathname: '/video-player', params: { videoId: item.id } })} />
            )}
            ListEmptyComponent={!busy && !fetchError && !hasMore ? (
                <Text style={[s.message, { color: p.sub }]}>No clips in this topic.</Text>
            ) : null}
            ListFooterComponent={busy ? <ActivityIndicator color={p.sub} style={s.more} /> : fetchError || hasMore ? (
                <Pressable accessibilityRole="button" style={s.more} onPress={fetchError ? refresh : loadMore}>
                    <Text style={[s.quantity, { color: p.text }]}>{fetchError ? 'Couldn’t load clips. Try again' : 'Load more clips'}</Text>
                </Pressable>
            ) : null}
        />
    );
}

const s = StyleSheet.create({
    scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(7,14,26,0.44)' },
    panel: { maxWidth: '100%', maxHeight: '100%', borderRadius: 22, overflow: 'hidden' },
    toolbar: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: 10, borderBottomWidth: 1 },
    icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, fontFamily: 'Outfit_600SemiBold', fontSize: 21, letterSpacing: -0.4 },
    list: { paddingHorizontal: 20, paddingBottom: 16 },
    item: { flexDirection: 'row', minHeight: 58, alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth },
    topic: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 16 },
    quantity: { fontFamily: 'Inter_500Medium', fontSize: 13 },
    grid: { padding: 16 },
    message: { fontFamily: 'Inter_400Regular', fontSize: 14, paddingVertical: 32, textAlign: 'center' },
    more: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
});
