import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideos, type Video } from '../../lib/supabase/hooks/useVideos';
import { feedSearchTerm } from '../../lib/utils/feed';
import { VideoThumbnail } from '../VideoFeed/VideoThumbnail';
import { orvelisPalette } from './OrvelisWelcome';

export type Clip = Pick<Video, 'id' | 'title'>;
type Props = { dark: boolean; onChoose: (clip: Clip) => void; onClose: () => void };

function ClipList({ dark, query, onChoose }: Omit<Props, 'onClose'> & { query: string }) {
  const c = orvelisPalette(dark);
  const { videos, loading, fetchError, loadMore, hasMore, refresh } = useVideos({ type: 'search', searchQuery: query });
  return <FlatList
    data={videos} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled"
    initialNumToRender={7} windowSize={3} showsVerticalScrollIndicator={false}
    renderItem={({ item }) => (
      <Pressable accessibilityRole="button" accessibilityLabel={'Select ' + item.title} onPress={() => onChoose({ id: item.id, title: item.title })}
        style={({ pressed }) => [styles.row, { borderColor: c.line, opacity: pressed ? .55 : 1 }]}>
        <View style={[styles.thumb, { backgroundColor: c.wash }]}>
          <VideoThumbnail title={item.title} thumbnailUrl={item.thumbnailUrl} videoUrl={item.videoUrl} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text numberOfLines={2} style={[styles.label, { color: c.ink }]}>{item.title}</Text>
          <Text numberOfLines={1} style={{ fontSize: 12, color: c.muted }}>{[item.author.split(' | ')[0], item.category].filter(Boolean).join(' · ')}</Text>
        </View>
        <Feather name="plus" size={18} color={c.accent} />
      </Pressable>
    )}
    ListFooterComponent={<View style={styles.footer}>
      {loading ? <ActivityIndicator color={c.accent} /> : fetchError ?
        <Pressable accessibilityRole="button" onPress={refresh}><Text style={{ color: c.accent }}>Couldn’t load videos. Try again</Text></Pressable>
        : hasMore ? <Pressable accessibilityRole="button" onPress={loadMore}><Text style={[styles.label, { color: c.accent }]}>Show more videos</Text></Pressable>
        : !videos.length ? <Text style={{ color: c.muted }}>No videos found. Try a different title.</Text> : null}
    </View>}
  />;
}

export function OrvelisVideoPicker({ dark, onChoose, onClose }: Props) {
  const c = orvelisPalette(dark);
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQuery(feedSearchTerm(text)), 280);
    return () => clearTimeout(timer);
  }, [text]);
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.backdrop, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
      <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.surface }]}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: c.ink }]}>Choose a video</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close video picker" hitSlop={10} onPress={onClose}><Feather name="x" size={21} color={c.ink} /></Pressable>
        </View>
        <View style={[styles.field, { borderColor: c.border }]}>
          <Feather name="search" size={16} color={c.muted} />
          <TextInput accessibilityLabel="Search Datariot videos" placeholder="Search Datariot videos" placeholderTextColor={c.muted}
            style={[styles.input, { color: c.ink }]} value={text} onChangeText={setText} maxLength={80} />
        </View>
        {query === feedSearchTerm(text) ? <ClipList key={query} dark={dark} query={query} onChoose={onChoose} /> : <ActivityIndicator color={c.accent} />}
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(12,22,34,0.32)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14 },
  sheet: { width: '100%', maxWidth: 540, height: '88%', maxHeight: 650, paddingHorizontal: 18, paddingBottom: 12, borderRadius: 22 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 62 },
  title: { fontFamily: 'Outfit_500Medium', fontSize: 23, letterSpacing: -.6 },
  field: { flexDirection: 'row', gap: 9, paddingHorizontal: 12, alignItems: 'center', borderRadius: 13, borderWidth: 1, marginBottom: 8 },
  input: { fontSize: 16, flex: 1, minWidth: 0, height: 44 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  thumb: { width: 66, height: 49, overflow: 'hidden', borderRadius: 9 },
  label: { fontSize: 14, lineHeight: 19, fontFamily: 'Inter_500Medium' },
  footer: { paddingVertical: 18, alignItems: 'center' },
});
