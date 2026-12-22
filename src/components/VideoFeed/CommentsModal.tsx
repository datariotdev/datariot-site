import { MOBILE_CONTENT_WIDTH } from '../Layout/ScreenFrame';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    Modal,
    View,
    Text,
    StyleSheet,
    TextInput,
    Pressable,
    FlatList,
    Animated,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useComments, Comment } from '@lib/supabase/hooks/useComments';
import { useAuth } from '@lib/supabase/hooks/useAuth';
import { readReply, shareURL } from '../WhatIf/model';
import { useTheme } from '../Theme/ThemeProvider';
import { Avatar } from '../UI/Avatar';
import { confirmAction } from '../../lib/utils/dialog';
import { useRouter } from 'expo-router';

interface CommentsModalProps {
    focusComposer?: boolean;
    visible: boolean;
    videoId: string | null;
    onClose: () => void;
}

function CommentRow({
    comment,
    clipId,
    isDark,
    viewerId,
    onLike,
    onReply,
    onDelete,
}: {
    comment: Comment;
    clipId: string;
    isDark: boolean;
    viewerId?: string;
    onLike: (id: string) => void;
    onReply: (id: string, name: string) => void;
    onDelete: (id: string) => void;
}) {
    const experiment = Platform.OS === 'web' ? readReply(comment.content, clipId) : undefined;
    const heartScale = useRef(new Animated.Value(1)).current;

    const handleLike = () => {
        Animated.sequence([
            Animated.spring(heartScale, { toValue: 1.5, useNativeDriver: true, speed: 60, bounciness: 12 }),
            Animated.spring(heartScale, { toValue: 1, useNativeDriver: true, speed: 60, bounciness: 8 }),
        ]).start();
        onLike(comment.id);
    };

    const accent = isDark ? '#D9E4FF' : '#345983';
    const deleteButton = (id: string, authorId: string) => !!viewerId && authorId === viewerId && (
        <Pressable accessibilityRole="button" accessibilityLabel="Delete comment" hitSlop={12} style={styles.deleteBtn}
            onPress={() => confirmAction('Delete comment?', 'This cannot be undone.', 'Delete', () => onDelete(id))}>
            <Ionicons name="trash-outline" size={17} color={isDark ? 'rgba(255,80,80,0.85)' : 'rgba(200,0,0,0.7)'} />
        </Pressable>
    );

    return (
        <View style={styles.commentRow}>
            <Avatar uri={comment.authorAvatar} name={comment.authorName} size={36} />
            <View style={styles.commentBody}>
                <View style={styles.commentBubble}>
                    <Text style={[styles.commentAuthor, { color: isDark ? '#fff' : '#111' }]}>
                        {comment.authorName}
                    </Text>
                    <Text style={[styles.commentText, { color: isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.8)' }]}>
                        {experiment ? comment.content.split('\nhttps://')[0] : comment.content}
                    </Text>
                    {experiment && <a href={shareURL(experiment.run, clipId, experiment.reference)} target="_blank" rel="noopener noreferrer"
                        style={{ display: 'inline-block', padding: '8px 0', fontSize: 14, color: isDark ? '#DBE8F8' : '#345983', fontFamily: 'Outfit_600SemiBold' }}>
                        Open experiment ↗
                    </a>}
                </View>
                <View style={styles.commentMeta}>
                    <Text style={styles.commentTime}>{comment.timestamp}</Text>
                    <Pressable onPress={() => onReply(comment.id, comment.authorName)} hitSlop={12}>
                        <Text style={[styles.replyBtn, { color: accent }]}>Reply</Text>
                    </Pressable>
                    <Pressable onPress={handleLike} style={[styles.commentLike, comment.isLiked && styles.commentLikePill]} hitSlop={16}>
                        <Animated.View style={{ transform: [{ scale: heartScale }] }}>
                            <Text style={[styles.sparkle, comment.isLiked && { color: accent }]}>✦</Text>
                        </Animated.View>
                        {comment.likes > 0 && (
                            <Text style={[styles.commentLikeCount, comment.isLiked && { color: accent }]}>
                                {comment.likes}
                            </Text>
                        )}
                    </Pressable>
                    {deleteButton(comment.id, comment.authorId)}
                </View>

                {/* Replies */}
                {comment.replies && comment.replies.length > 0 && (
                    <View style={styles.repliesContainer}>
                        {comment.replies.map(reply => (
                            <View key={reply.id} style={styles.replyRow}>
                                <Avatar uri={reply.authorAvatar} name={reply.authorName} size={26} />
                                <View style={[styles.commentBubble, { flex: 1 }]}>
                                    <Text style={[styles.commentAuthor, { color: isDark ? '#fff' : '#111' }]}>
                                        {reply.authorName}
                                    </Text>
                                    <Text style={[styles.commentText, { color: isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.75)' }]}>
                                        {reply.content}
                                    </Text>
                                </View>
                                {deleteButton(reply.id, reply.authorId)}
                            </View>
                        ))}
                    </View>
                )}
            </View>
        </View>
    );
}

export function CommentsModal({ visible, videoId, onClose, focusComposer = false }: CommentsModalProps) {
    const { mode } = useTheme();
    const isDark = mode === 'dark';
    const insets = useSafeAreaInsets();
    const { user } = useAuth();
    const router = useRouter();
    const { comments, loading, posting, error, loaded, fetchComments, postComment, toggleLikeComment, deleteComment } = useComments(videoId);
    const [text, setText] = useState('');
    const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
    const slideAnim = useRef(new Animated.Value(0)).current;
    const inputRef = useRef<any>(null);

    useEffect(() => {
        if (visible && videoId) {
            fetchComments();
            Animated.spring(slideAnim, {
                toValue: 1,
                useNativeDriver: true,
                speed: 14,
                bounciness: 5,
            }).start();
        } else {
            slideAnim.setValue(0);
        }
    }, [visible, videoId]);

    const signIn = useCallback(() => { onClose(); router.push('/auth/login'); }, [onClose, router]);
    const handleReply = useCallback((id: string, name: string) => {
        if (!user) { signIn(); return; }
        setReplyTo({ id, name });
        inputRef.current?.focus();
    }, [user, signIn]);

    const handleSend = async () => {
        if (!text.trim() || !user) return;
        // Keep the text when it could not be posted.
        if (!await postComment(text, replyTo?.id)) return;
        setText('');
        setReplyTo(null);
    };

    const bg = isDark ? '#111' : '#f9f9f9';
    const handleBg = isDark ? '#333' : '#ddd';

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}
            onShow={focusComposer && user ? () => inputRef.current?.focus() : undefined}>
            <View style={styles.modalContainer}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                    style={[styles.sheet, Platform.OS === 'web' && { width: '100%', maxWidth: MOBILE_CONTENT_WIDTH, alignSelf: 'center' }, { backgroundColor: bg }]}
                    keyboardVerticalOffset={0}
                >
                    {/* Handle bar */}
                    <View style={[styles.handle, { backgroundColor: handleBg }]} />

                    {/* Header */}
                    <View style={styles.sheetHeader}>
                        <Text style={[styles.sheetTitle, { color: isDark ? '#fff' : '#111' }]}>
                            Comments
                        </Text>
                        <Pressable onPress={onClose} hitSlop={12}>
                            <Ionicons name="close" size={22} color={isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)'} />
                        </Pressable>
                    </View>

                    {/* Comments list — flex:1 so it fills space and pushes input to bottom */}
                    <View style={styles.listWrapper}>
                        {loading ? (
                            <View style={styles.loader}>
                                <ActivityIndicator color="#D9E4FF" />
                            </View>
                        ) : comments.length === 0 && !error ? (
                            <View style={styles.empty}>
                                <Text style={[styles.emptyText, { color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.35)' }]}>
                                    No comments yet. Be the first!
                                </Text>
                            </View>
                        ) : (
                            <FlatList
                                data={comments}
                                keyExtractor={c => c.id}
                                renderItem={({ item }) => (
                                    <CommentRow
                                        comment={item}
                                        clipId={videoId ?? ''}
                                        isDark={isDark}
                                        viewerId={user?.id}
                                        onLike={id => user ? void toggleLikeComment(id) : signIn()}
                                        onReply={handleReply}
                                        onDelete={deleteComment}
                                    />
                                )}
                                contentContainerStyle={styles.listContent}
                                showsVerticalScrollIndicator={false}
                            />
                        )}
                    </View>

                    {!!error && (
                        <View accessibilityRole="alert" style={styles.errorRow}>
                            <Text style={{ flex: 1, fontSize: 13, color: isDark ? '#FFB4B4' : '#A12626' }}>{error}</Text>
                            {!loaded && <Pressable accessibilityRole="button" onPress={() => { void fetchComments(); }} hitSlop={10}>
                                <Text style={{ fontSize: 13, fontWeight: '600', color: isDark ? '#D9E4FF' : '#345983' }}>Retry</Text>
                            </Pressable>}
                        </View>
                    )}

                    {/* Reply indicator */}
                    {replyTo && (
                        <View style={[styles.replyIndicator, { backgroundColor: isDark ? 'rgba(217, 228, 255, 0.15)' : '#E5EDF9' }]}>
                            <Text style={[styles.replyIndicatorText, { color: isDark ? '#D9E4FF' : '#345983' }]}>Replying to @{replyTo.name}</Text>
                            <Pressable onPress={() => setReplyTo(null)} hitSlop={8}>
                                <Ionicons name="close" size={16} color={isDark ? 'rgba(217, 228, 255, 0.8)' : '#345983'} />
                            </Pressable>
                        </View>
                    )}

                    {/* Input row: guests get a way in instead of a dead field */}
                    {!user ? <View style={[styles.inputRow, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)', paddingBottom: insets.bottom + 8 }]}>
                        <Pressable accessibilityRole="button" onPress={signIn} style={({ pressed }) => [styles.signIn, pressed && { opacity: 0.8 }]}>
                            <Text style={styles.signInText}>Sign in to comment</Text>
                        </Pressable>
                    </View> : <View style={[styles.inputRow, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)', paddingBottom: insets.bottom + 8 }]}>
                        <TextInput
                            ref={inputRef}
                            value={text}
                            onChangeText={setText}
                            placeholder="Write a comment..."
                            placeholderTextColor={isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)'}
                            style={[
                                styles.input,
                                {
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
                                    color: isDark ? '#fff' : '#111',
                                },
                                Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
                            ]}
                            multiline
                            maxLength={500}
                            returnKeyType="send"
                            onSubmitEditing={handleSend}
                        />
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Send comment"
                            onPress={handleSend}
                            disabled={posting || !text.trim()}
                            style={[
                                styles.sendBtn,
                                {
                                    backgroundColor: text.trim() ? '#D9E4FF' : isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                                }
                            ]}
                        >
                            {posting ? (
                                <ActivityIndicator size="small" color="#000" />
                            ) : (
                                <Ionicons name="arrow-up" size={18} color={text.trim() ? '#000' : isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)'} />
                            )}
                        </Pressable>
                    </View>}
                </KeyboardAvoidingView>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    sheet: {
        height: '70%',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
    },
    listWrapper: {
        flex: 1,
    },
    handle: {
        width: 40,
        height: 4,
        borderRadius: 2,
        alignSelf: 'center',
        marginTop: 12,
        marginBottom: 4,
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 14,
    },
    sheetTitle: {
        fontSize: 17,
        fontWeight: '700',
        letterSpacing: -0.3,
    },
    loader: {
        padding: 40,
        alignItems: 'center',
    },
    empty: {
        padding: 40,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 15,
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 8,
        gap: 4,
    },
    commentRow: {
        flexDirection: 'row',
        gap: 10,
        paddingVertical: 8,
    },
    commentBody: {
        flex: 1,
        gap: 4,
    },
    commentBubble: {
        gap: 2,
    },
    commentAuthor: {
        fontSize: 13,
        fontWeight: '700',
    },
    commentText: {
        fontSize: 14,
        lineHeight: 20,
    },
    commentMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },
    commentTime: {
        fontSize: 12,
        color: 'rgba(140,140,150,0.9)',
    },
    replyBtn: {
        fontSize: 12,
        fontWeight: '600',
        color: '#D9E4FF',
    },
    commentLike: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        marginLeft: 'auto',
        paddingHorizontal: 8,
        paddingVertical: 5,
        borderRadius: 12,
    },
    commentLikePill: {
        backgroundColor: 'rgba(217, 228, 255, 0.1)',
    },
    sparkle: {
        fontSize: 14,
        color: 'rgba(150,150,160,0.8)',
        fontWeight: '700',
    },
    commentLikeCount: {
        fontSize: 12,
        fontWeight: '600',
        color: 'rgba(140,140,150,0.9)',
    },
    repliesContainer: {
        marginTop: 6,
        gap: 8,
        paddingLeft: 4,
        borderLeftWidth: 2,
        borderLeftColor: 'rgba(217, 228, 255, 0.2)',
    },
    replyRow: {
        flexDirection: 'row',
        gap: 8,
    },
    replyIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginHorizontal: 16,
        borderRadius: 10,
        marginBottom: 4,
    },
    replyIndicatorText: {
        fontSize: 13,
        color: '#D9E4FF',
        fontWeight: '600',
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 10,
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 8,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    input: {
        flex: 1,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 15,
        maxHeight: 100,
    },
    sendBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        marginBottom: 2,
    },
    deleteBtn: { padding: 4 },
    errorRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 10 },
    signIn: { flex: 1, minHeight: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#DBE8F8' },
    signInText: { color: '#28364C', fontSize: 15, fontWeight: '600' },
});
