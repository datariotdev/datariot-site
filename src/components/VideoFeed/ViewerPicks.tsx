import React, { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { usePalette } from '../../design-system/palette';
import { CATEGORY_DISPLAY_NAMES, type VideoCategory } from '../../lib/constants/categories';
import { normalizeSuggestionUrl, suggestionHost, useVideoSuggestions, type VideoSuggestion } from '../../lib/curated/useVideoSuggestions';

const ICE = '#D9E4FF';
const INK = '#07080C';

/** "Suggested by viewers": a link box and the community's starred picks for one feed category. */
export function ViewerPicks({ category, empty = false, desktop = false }: { category: string; empty?: boolean; desktop?: boolean }) {
    const p = usePalette();
    const { items, available, loading, suggest, toggleStar } = useVideoSuggestions(category);
    const [url, setUrl] = useState('');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
    const [focused, setFocused] = useState(false);
    if (!available) return null;

    const name = CATEGORY_DISPLAY_NAMES[category as VideoCategory] ?? category;
    const chip = p.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(7,8,12,0.05)';
    const canSend = !!url.trim() && !busy;

    const send = async () => {
        const link = normalizeSuggestionUrl(url);
        if (!link) { setMessage({ text: 'That doesn’t look like a link.', ok: false }); return; }
        setBusy(true);
        setMessage(null);
        try {
            await suggest(link, note);
            setUrl('');
            setNote('');
            setMessage({ text: 'Thanks — it’s on the list. Stars decide what goes into the feed.', ok: true });
        } catch (error) {
            setMessage({ text: error instanceof Error ? error.message : 'Couldn’t send your suggestion.', ok: false });
        } finally {
            setBusy(false);
        }
    };

    return (
        <View style={[styles.wrap, desktop && styles.wrapDesktop]}>
            <Text accessibilityRole="header" aria-level={2} style={[styles.title, { color: p.text }]}>
                {empty ? `Be the first to fill ${name}` : 'Suggested by viewers'}
            </Text>
            <Text style={[styles.lede, { color: p.sub }]}>
                {empty
                    ? `Seen a video about ${name.toLowerCase() === 'ai' ? 'AI' : name.toLowerCase()} worth a closer look? Drop the link. The most-starred picks get added here, with your name on them.`
                    : `Know a video that belongs in ${name}? Drop the link. The most-starred picks get added to the feed, with your name on them.`}
            </Text>

            <View style={[styles.form, { backgroundColor: chip }]}>
                <TextInput
                    accessibilityLabel={`Link to a video for ${name}`}
                    placeholder="Paste a link to a video"
                    placeholderTextColor={p.faint}
                    value={url}
                    onChangeText={setUrl}
                    onFocus={() => setFocused(true)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    returnKeyType="next"
                    style={[styles.input, { color: p.text }]}
                />
                {(focused || !!url) && (
                    <TextInput
                        accessibilityLabel="Why is it worth watching? (optional)"
                        placeholder="Why is it worth watching? (optional)"
                        placeholderTextColor={p.faint}
                        value={note}
                        onChangeText={value => setNote(value.slice(0, 160))}
                        returnKeyType="send"
                        onSubmitEditing={send}
                        style={[styles.input, styles.noteInput, { color: p.text, borderTopColor: p.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(7,8,12,0.07)' }]}
                    />
                )}
                <Pressable accessibilityRole="button" accessibilityLabel="Suggest this video" onPress={send} disabled={!canSend}
                    style={({ pressed }) => [styles.send, { backgroundColor: canSend ? p.accent : 'transparent' }, pressed && styles.pressed]}>
                    {busy ? <ActivityIndicator size="small" color={p.onAccent} />
                        : <Text style={[styles.sendLabel, { color: canSend ? p.onAccent : p.faint }]}>Suggest</Text>}
                </Pressable>
            </View>
            {!!message && <Text accessibilityRole="alert" style={[styles.message, { color: message.ok ? p.text : p.sub }]}>{message.text}</Text>}

            {loading && !items.length ? <ActivityIndicator color={p.sub} style={styles.loading} /> : items.length > 0 && (
                <View style={styles.list}>
                    {items.map(item => <PickRow key={item.id} item={item} onStar={() => toggleStar(item)} />)}
                </View>
            )}
        </View>
    );
}

function PickRow({ item, onStar }: { item: VideoSuggestion; onStar: () => void }) {
    const p = usePalette();
    const host = suggestionHost(item.url);
    const who = item.username ? `@${item.username}` : 'a viewer';
    return (
        <View style={styles.row}>
            <Pressable accessibilityRole="link" accessibilityLabel={`Open suggestion from ${who}: ${item.note || host}`}
                onPress={() => { void Linking.openURL(item.url); }}
                style={({ hovered, pressed }: any) => [styles.rowMain, (hovered || pressed) && { opacity: 0.75 }]}>
                <View style={[styles.mark, { backgroundColor: p.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(7,8,12,0.06)' }]}>
                    <Text style={[styles.markLetter, { color: p.text }]}>{host.charAt(0).toUpperCase()}</Text>
                </View>
                <View style={styles.rowText}>
                    <Text numberOfLines={2} style={[styles.rowTitle, { color: p.text }]}>{item.note || host}</Text>
                    <Text numberOfLines={1} style={[styles.rowMeta, { color: p.sub }]}>{host}  ·  {item.mine ? 'your pick' : `suggested by ${who}`}</Text>
                </View>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityState={{ selected: item.starred }}
                accessibilityLabel={`${item.starred ? 'Remove your star' : 'Star this pick'}, ${item.stars} stars`} onPress={onStar}
                style={({ pressed }) => [styles.star, { backgroundColor: item.starred ? ICE : (p.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(7,8,12,0.05)') }, pressed && styles.pressed]}>
                <Text style={[styles.starGlyph, { color: item.starred ? INK : p.sub }]}>✦</Text>
                <Text style={[styles.starCount, { color: item.starred ? INK : p.text }]}>{item.stars}</Text>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    pressed: { opacity: 0.8 },
    wrap: { paddingHorizontal: 10, paddingTop: 22, paddingBottom: 12, gap: 10 },
    wrapDesktop: { paddingHorizontal: 4, maxWidth: 720 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 22, letterSpacing: -0.5 },
    lede: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21 },
    form: { borderRadius: 22, paddingLeft: 16, paddingRight: 6, paddingVertical: 4, marginTop: 4 },
    input: { minHeight: 44, fontFamily: 'Inter_400Regular', fontSize: 15, paddingRight: 92 },
    noteInput: { borderTopWidth: StyleSheet.hairlineWidth, paddingRight: 6 },
    send: { position: 'absolute', top: 5, right: 6, height: 36, minWidth: 82, borderRadius: 18, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
    sendLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13.5 },
    message: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, paddingHorizontal: 4 },
    loading: { marginTop: 12 },
    list: { marginTop: 6, gap: 2 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    rowMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
    mark: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    markLetter: { fontFamily: 'Outfit_700Bold', fontSize: 18 },
    rowText: { flex: 1, minWidth: 0, gap: 3 },
    rowTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14.5, lineHeight: 20 },
    rowMeta: { fontFamily: 'Inter_400Regular', fontSize: 12 },
    star: { flexDirection: 'row', alignItems: 'center', gap: 5, minWidth: 54, height: 36, borderRadius: 18, paddingHorizontal: 12, justifyContent: 'center' },
    starGlyph: { fontSize: 13 },
    starCount: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
