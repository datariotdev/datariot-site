/** @jsxImportSource react */
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { usePalette } from '../../design-system/palette';
import { useMessages } from '../../lib/supabase/hooks/useMessages';
import { supabase } from '../../lib/supabase/client';
import { Avatar } from '../UI/Avatar';
import { ChatVideo } from './ChatVideo';

const VIDEO_LABEL = 'Sent a video';
const MAX_VIDEO_MB = 50;
const EXT_BY_MIME: Record<string, string> = { 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/x-matroska': 'mkv', 'video/3gpp': '3gp', 'video/mp4': 'mp4' };

/** A safe file extension: phones hand the web picker blob:/data: URIs, so the URI itself can't be trusted for one. */
function videoExtension(mime?: string | null, fileName?: string | null) {
    if (mime && EXT_BY_MIME[mime]) return EXT_BY_MIME[mime];
    const fromName = fileName?.split('.').pop()?.toLowerCase();
    return fromName && /^[a-z0-9]{2,5}$/.test(fromName) ? fromName : 'mp4';
}

export interface ChatTarget {
    id: string;
    name?: string;
    userId?: string;
    avatarUrl?: string | null;
    initialMessage?: string;
}

export function ChatThread({ id, name, userId, avatarUrl, initialMessage, onBack }: ChatTarget & { onBack?: () => void }) {
    const p = usePalette();
    const ice = p.isDark ? '#253850' : '#E7F0FD';
    const accent = p.isDark ? '#D9E4FF' : '#34577D';
    const [inputText, setInputText] = useState(initialMessage ?? '');
    const { chatId, messages, loading, error, retry, sendMessage } = useMessages(id, userId);
    const [sendError, setSendError] = useState('');
    const [sending, setSending] = useState(false);
    const busy = React.useRef(false);
    const [uploading, setUploading] = useState(false);
    const [inputHeight, setInputHeight] = useState(INPUT_MIN);
    const flatListRef = React.useRef<FlatList>(null);
    const insets = useSafeAreaInsets();

    const handleSend = async () => {
        const draft = inputText;
        if (!draft.trim() || !chatId || busy.current) return;

        busy.current = true;
        setSending(true);
        setSendError('');
        try {
            await sendMessage(draft.trim());
            setInputText(current => current === draft ? '' : current);
        } catch {
            setSendError('Message couldn’t be sent. Tap send to try again.');
        } finally {
            busy.current = false;
            setSending(false);
        }
    };

    const attachMedia = async () => {
        if (!chatId || !supabase || busy.current) return;
        busy.current = true;
        setUploading(true);
        setSendError('');
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['videos'],
                allowsEditing: true,
                quality: 0.8,
            });
            const asset = result.assets?.[0];
            if (result.canceled || !asset) return;

            if (asset.fileSize && asset.fileSize > MAX_VIDEO_MB * 1024 * 1024) {
                setSendError(`This video is over ${MAX_VIDEO_MB} MB. Pick a shorter one.`);
                return;
            }
            const response = await fetch(asset.uri);
            const blob = await response.blob();
            if (blob.size > MAX_VIDEO_MB * 1024 * 1024) {
                setSendError(`This video is over ${MAX_VIDEO_MB} MB. Pick a shorter one.`);
                return;
            }
            const mime = asset.mimeType || blob.type || null;
            const fileExt = videoExtension(mime, asset.fileName);
            const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
            const filePath = `${chatId}/${fileName}`;
            const bucket = supabase.storage.from('chat-media');
            const { error: uploadError } = await bucket.upload(filePath, blob, {
                contentType: mime || `video/${fileExt === 'mov' ? 'quicktime' : fileExt}`,
            });
            if (uploadError) throw uploadError;

            // Text typed before attaching goes along as the caption.
            const caption = inputText.trim();
            await sendMessage(caption || VIDEO_LABEL, bucket.getPublicUrl(filePath).data.publicUrl, 'video');
            if (caption) setInputText(current => current.trim() === caption ? '' : current);
        } catch (error) {
            console.warn('Video upload failed:', error);
            setSendError('Video couldn’t be sent. Check your connection and try again.');
        } finally {
            busy.current = false;
            setUploading(false);
        }
    };

    const canSend = Boolean(chatId && inputText.trim() && !uploading && !sending);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: p.card }]} edges={onBack ? ['top'] : []}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
                <View style={styles.header}>
                    {onBack && (
                        <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} style={styles.iconButton}>
                            <Feather name="arrow-left" size={20} color={p.text} />
                        </Pressable>
                    )}
                    <Avatar name={name} uri={avatarUrl} size={34} />
                    <Text numberOfLines={1} accessibilityRole="header" aria-level={2} style={[styles.title, { color: p.text }]}>
                        {name || 'Conversation'}
                    </Text>
                </View>

                {error ? (
                    <View style={styles.empty}>
                        <Text style={[styles.secondary, { color: p.sub }]}>{error}</Text>
                        <Pressable accessibilityRole="button" onPress={retry} style={[styles.retry, { backgroundColor: ice }]}>
                            <Text style={[styles.secondary, { color: accent }]}>Try again</Text>
                        </Pressable>
                    </View>
                ) : (
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={item => item.id}
                        contentContainerStyle={styles.messages}
                        keyboardShouldPersistTaps="handled"
                        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                        onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
                        ListEmptyComponent={
                            <View style={styles.empty}>
                                {loading ? <ActivityIndicator color={accent} /> : (
                                    <Text style={[styles.secondary, { color: p.sub }]}>Send the first message.</Text>
                                )}
                            </View>
                        }
                        renderItem={({ item }) => {
                            const mine = item.sender === 'me';
                            return (
                                <View style={[styles.message, mine && styles.outgoing]}>
                                    {item.media_url ? (
                                        <>
                                            <ChatVideo url={item.media_url} />
                                            {!!item.content && item.content !== VIDEO_LABEL && (
                                                <View style={[styles.bubble, { backgroundColor: mine ? ice : p.soft }]}>
                                                    <Text selectable style={[styles.messageText, { color: p.text }]}>{item.content}</Text>
                                                </View>
                                            )}
                                        </>
                                    ) : (
                                        <View style={[styles.bubble, { backgroundColor: mine ? ice : p.soft }]}>
                                            <Text selectable style={[styles.messageText, { color: p.text }]}>{item.content}</Text>
                                        </View>
                                    )}
                                    <Text style={[styles.time, { color: p.sub }]}>{item.time}</Text>
                                </View>
                            );
                        }}
                    />
                )}

                <View style={[styles.composerWrap, { paddingBottom: Math.max(insets.bottom, 14) }]}>
                    {Boolean(sendError) && <Text accessibilityRole="alert" style={[styles.secondary, { color: p.text }]}>{sendError}</Text>}
                    <View style={[styles.composer, { backgroundColor: p.soft }]}>
                        <Pressable accessibilityRole="button" accessibilityLabel="Send a video" onPress={attachMedia}
                            disabled={!chatId || uploading || sending} style={styles.composerButton}>
                            {uploading ? <ActivityIndicator size="small" color={p.text} /> : <Feather name="video" size={19} color={p.sub} />}
                        </Pressable>
                        <TextInput
                            accessibilityLabel="Message"
                            style={[styles.input, { color: p.text, height: inputHeight }]}
                            placeholder="Write a message"
                            placeholderTextColor={p.sub}
                            editable={Boolean(chatId)}
                            value={inputText}
                            onChangeText={setInputText}
                            onContentSizeChange={event => setInputHeight(Math.min(INPUT_MAX, Math.max(INPUT_MIN, Math.ceil(event.nativeEvent.contentSize.height))))}
                            numberOfLines={Platform.OS === 'web' ? 1 : undefined}
                            multiline
                        />
                        <Pressable accessibilityRole="button" accessibilityLabel="Send message"
                            accessibilityState={{ busy: sending }} onPress={handleSend} disabled={!canSend}
                            style={[styles.send, { backgroundColor: canSend || sending ? p.accent : 'transparent' }]}>
                            {sending ? <ActivityIndicator size="small" color={p.onAccent} /> : <Feather name="arrow-up" size={19} color={canSend ? p.onAccent : p.faint} />}
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const INPUT_MIN = 38;
const INPUT_MAX = 110;

const styles = StyleSheet.create({
    container: { flex: 1, minHeight: 0 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12 },
    title: { flex: 1, minWidth: 0, fontFamily: 'Outfit_600SemiBold', fontSize: 17, letterSpacing: -0.2 },
    iconButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    empty: { flex: 1, minHeight: 100, alignItems: 'center', justifyContent: 'center', padding: 16, gap: 9 },
    secondary: { fontFamily: 'Inter_400Regular', fontSize: 13, textAlign: 'center' },
    retry: { minHeight: 40, borderRadius: 9, paddingHorizontal: 13, justifyContent: 'center' },
    messages: { flexGrow: 1, paddingHorizontal: 18, paddingVertical: 14 },
    message: { alignSelf: 'flex-start', maxWidth: '83%', gap: 4, marginBottom: 13 },
    outgoing: { alignSelf: 'flex-end', alignItems: 'flex-end' },
    bubble: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9 },
    messageText: { flexShrink: 1, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21 },
    time: { fontFamily: 'Inter_400Regular', fontSize: 11, marginHorizontal: 3 },
    composerWrap: { paddingHorizontal: 12, paddingTop: 8, gap: 7 },
    composer: { flexDirection: 'row', alignItems: 'flex-end', padding: 5, borderRadius: 25, gap: 2 },
    composerButton: { width: INPUT_MIN, height: INPUT_MIN, borderRadius: INPUT_MIN / 2, alignItems: 'center', justifyContent: 'center' },
    input: { flex: 1, minWidth: 0, minHeight: INPUT_MIN, maxHeight: INPUT_MAX, paddingVertical: 9, paddingHorizontal: 6, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 20, textAlignVertical: 'center' },
    send: { width: INPUT_MIN, height: INPUT_MIN, borderRadius: INPUT_MIN / 2, alignItems: 'center', justifyContent: 'center' },
});
