import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, KeyboardAvoidingView, Platform, Pressable, ActivityIndicator, Image, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, withSpring, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useLocalSearchParams, useRouter, Stack, useFocusEffect } from 'expo-router';
import { useAuth } from '@lib/supabase/hooks/useAuth';
import { useMemberAction } from '@lib/supabase/hooks/useMemberAction';
import { supabase } from '@lib/supabase/client';
import { confirmAction, notify } from '@lib/utils/dialog';
import { embeddedCount, POST_COUNTS } from '@lib/utils/engagement';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DebateCard } from '@components/Debate/DebateCard';
import { BalanceMeter, balanceVerdict } from '@components/Debate/BalanceMeter';
import { Post } from '@lib/supabase/hooks/usePosts';
import { useDebateArguments, Argument } from '@lib/supabase/hooks/useDebateArguments';
import { usePalette } from '../../design-system/palette';
import { LOGO_INK, navigationColors } from '../../components/Navigation/navigationColors';
import { TechIcon } from '../../components/UI/TechIcon';

const TECH = 'SpaceGrotesk_500Medium';

const VoteButton = ({ isVoted, score, onPress }: { isVoted: boolean; score: number; onPress: () => void }) => {
    const p = usePalette();
    const ink = navigationColors(p.isDark).ink;
    const scale = useSharedValue(1);
    const handlePress = () => {
        scale.value = withSequence(withTiming(1.2, { duration: 100 }), withSpring(1));
        onPress();
    };
    const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
    const color = isVoted ? ink : p.sub;
    return (
        <Pressable accessibilityRole="button" accessibilityState={{ selected: isVoted }} accessibilityLabel="Strong argument"
            style={({ pressed }) => [styles.chip, isVoted && { backgroundColor: p.soft }, pressed && { opacity: 0.6 }]} onPress={handlePress}>
            <Animated.View style={animatedStyle}><TechIcon name="bulb" size={16} color={color} filled={isVoted} strokeWidth={isVoted ? 1.4 : 1.6} /></Animated.View>
            <Text style={[styles.chipText, { color, fontFamily: p.fonts.medium }]}>{score}</Text>
        </Pressable>
    );
};

export default function DebateThreadScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { user } = useAuth();
    const p = usePalette();
    const ink = navigationColors(p.isDark).ink;
    const onInk = p.isDark ? LOGO_INK : '#FFFFFF';
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();

    const [post, setPost] = useState<Post | null>(null);
    const [loadingPost, setLoadingPost] = useState(true);
    const [deleting, setDeleting] = useState(false);

    const { argumentsList, loading, posting, error: argumentError, fetchArguments, postArgument, toggleVoteArgument, deleteArgument } = useDebateArguments(id as string);

    const asMember = useMemberAction();
    const [newArgument, setNewArgument] = useState('');
    const [selectedSide, setSelectedSide] = useState<'FOR' | 'AGAINST' | null>(null);
    const [replyingTo, setReplyingTo] = useState<Argument | null>(null);

    // Like thesis
    const handleLikePost = async () => {
        if (!user || !post) return;
        const wasLiked = post.isLiked;
        setPost({ ...post, isLiked: !wasLiked, likes: Math.max(0, post.likes + (wasLiked ? -1 : 1)) });
        const { error } = wasLiked
            ? await supabase.from('post_likes').delete().eq('user_id', user.id).eq('post_id', post.id)
            : await supabase.from('post_likes').insert({ user_id: user.id, post_id: post.id });
        if (error) setPost(post); // Take it back if the server refused
    };

    useFocusEffect(
        React.useCallback(() => {
            if (id) {
                fetchPost();
                fetchArguments();
            }
        }, [id, fetchArguments])
    );

    const fetchPost = async () => {
        setLoadingPost(true);
        try {
            const { data: p, error } = await supabase
                .from('posts')
                .select(`*,${POST_COUNTS}`)
                .eq('id', id)
                .maybeSingle();

            if (error) throw error;
            if (p) {
                let profile: any = {};
                if (p.user_id) {
                    const { data: profileData } = await supabase
                        .from('profiles')
                        .select('id, username, display_name, avatar_url')
                        .eq('id', p.user_id)
                        .maybeSingle();
                    if (profileData) profile = profileData;
                }


                const likes = embeddedCount(p.stars);
                let isLiked = false;
                if (user) {
                    const { data: l } = await supabase.from('post_likes').select('id').eq('user_id', user.id).eq('post_id', id);
                    if (l && l.length > 0) isLiked = true;
                }

                setPost({
                    id: p.id,
                    userId: p.user_id,
                    authorName: profile.display_name ||
                        profile.username ||
                        (user?.id === p.user_id ? (user?.user_metadata?.display_name || user?.user_metadata?.username || user?.email?.split('@')[0]) : 'User'),
                    authorAvatar: profile.avatar_url,
                    content: p.content,
                    imageUrl: p.image_url || undefined,
                    likes,
                    comments: embeddedCount(p.replies),
                    isLiked,
                    createdAt: p.created_at,
                    timestamp: '' // Not strict needed here
                });
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoadingPost(false);
        }
    };

    const handlePostArgument = async () => {
        if (!selectedSide || !newArgument.trim()) return;
        // Keep the text when it could not be posted.
        if (!await postArgument(newArgument, selectedSide)) return;
        setNewArgument('');
        setSelectedSide(null);
        setReplyingTo(null);
    };

    const handleReply = (arg: Argument) => {
        setReplyingTo(arg);
        setSelectedSide(arg.side === 'FOR' ? 'AGAINST' : 'FOR'); // Default to opposing side
    };

    const handleDeletePost = async () => {
        if (!post) return;
        setDeleting(true);
        try {
            const { error } = await supabase.from('posts').delete().eq('id', post.id);
            if (error) throw error;
            if (router.canGoBack()) router.back();
            else router.replace('/profile');
        } catch (err) {
            console.error(err);
            notify('Couldn’t delete the thesis', 'Please try again.');
        } finally {
            setDeleting(false);
        }
    };

    const confirmDeletePost = () => {
        confirmAction('Delete thesis?', 'The thesis and its arguments will be removed. This cannot be undone.', 'Delete', () => { void handleDeletePost(); });
    };

    const stats = useMemo(() => {
        let forCount = 0;
        let againstCount = 0;
        let forScore = 0;
        let againstScore = 0;

        argumentsList.forEach(arg => {
            if (arg.side === 'FOR') {
                forCount++;
                forScore += arg.strength;
            } else if (arg.side === 'AGAINST') {
                againstCount++;
                againstScore += arg.strength;
            }
        });

        const totalScore = forScore + againstScore;
        const forPercentage = totalScore > 0 ? (forScore / totalScore) * 100 : 50;

        return { forCount, againstCount, forScore, againstScore, forPercentage };
    }, [argumentsList]);

    const sideColor = (side: Argument['side']) => side === 'FOR' ? ink : p.faint;

    const maxStrength = Math.max(1, ...argumentsList.map(arg => arg.strength));

    const renderArgument = ({ item, index }: { item: Argument; index: number }) => {
        const isFor = item.side === 'FOR';
        const isAgainst = item.side === 'AGAINST';
        const pips = item.strength > 0 ? Math.max(1, Math.round((item.strength / maxStrength) * 5)) : 0;
        return (
            <View style={[styles.argRow, isFor && { paddingRight: 34 }, isAgainst && { paddingLeft: 34 }]}>
                <View style={[styles.argumentCard, { backgroundColor: p.card },
                    isFor && { borderTopLeftRadius: 4 }, isAgainst && { borderTopRightRadius: 4 }]}>
                    <View style={[styles.argHeader, isAgainst && { flexDirection: 'row-reverse' }]}>
                        <View style={[styles.sideTag, { backgroundColor: isFor ? ink : p.soft }]}>
                            {item.side !== 'NEUTRAL' && <TechIcon name={isFor ? 'check' : 'close'} size={11} strokeWidth={2.4} color={isFor ? onInk : p.text} />}
                            <Text style={[styles.meta, { fontSize: 10, color: isFor ? onInk : p.text }]}>{item.side}</Text>
                        </View>
                        <Text style={[styles.meta, { color: p.faint }]}>#{String(index + 1).padStart(2, '0')}</Text>
                        {index === 0 && item.strength > 0 && <Text style={[styles.meta, { color: ink }]}>STRONGEST</Text>}
                        <View style={{ flex: 1 }} />
                        {user && item.authorId === user.id && (
                            <Pressable accessibilityRole="button" accessibilityLabel="Delete argument"
                                onPress={() => confirmAction('Delete argument?', 'This cannot be undone.', 'Delete', () => { void deleteArgument(item.id); })}
                                style={({ pressed }) => [styles.argDeleteBtn, pressed && { backgroundColor: p.soft }]}>
                                <TechIcon name="trash" size={15} color={p.faint} />
                            </Pressable>
                        )}
                    </View>

                    <Text style={[styles.argText, { color: p.text, fontFamily: p.fonts.regular }]}>{item.content}</Text>

                    {item.videoUrl && (
                        <View style={[styles.argVideoContainer, { backgroundColor: p.soft }]}>
                            <Image source={{ uri: item.videoUrl.replace('.mp4', '.jpg') }} style={styles.argVideoThumbnail} />
                            <View style={styles.playOverlay}><TechIcon name="play" size={28} color="#FFFFFF" /></View>
                        </View>
                    )}

                    <View style={styles.argAuthor}>
                        {item.authorAvatar
                            ? <Image source={{ uri: item.authorAvatar }} style={styles.argAvatar} />
                            : <View style={[styles.argAvatar, { backgroundColor: p.soft }]}>
                                <Text style={{ fontSize: 9, fontFamily: p.fonts.semibold, color: p.text }}>{(item.authorName?.[0] ?? '?').toUpperCase()}</Text>
                            </View>}
                        <Text numberOfLines={1} style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 12, flexShrink: 1 }}>{item.authorName}</Text>
                        <Text style={[styles.meta, { color: p.faint, fontSize: 10 }]}>· {item.timestamp.toUpperCase()}</Text>
                    </View>

                    <View style={[styles.argFooter, { borderTopColor: p.border }]}>
                        <VoteButton isVoted={item.isVoted} score={item.strength} onPress={() => asMember(() => { void toggleVoteArgument(item.id); })} />
                        <View style={styles.pips} accessibilityLabel={`Strength ${pips} of 5`}>
                            {Array.from({ length: 5 }, (_, i) => <View key={i} style={[styles.pip, { backgroundColor: i < pips ? (isFor ? ink : p.sub) : p.soft }]} />)}
                        </View>
                        <Pressable accessibilityRole="button" style={({ pressed }) => [styles.chip, { marginLeft: 'auto' }, pressed && { opacity: 0.6 }]} onPress={() => asMember(() => handleReply(item))}>
                            <TechIcon name="reply" size={15} color={p.sub} />
                            <Text style={[styles.chipText, { color: p.sub, fontFamily: p.fonts.medium }]}>Counter</Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        );
    };

    const header = (
        <View style={styles.listHeader}>
            {loadingPost ? (
                <ActivityIndicator color={ink} style={{ marginVertical: 40 }} />
            ) : post ? (
                <View>
                    <DebateCard item={post} isOwnPost={post.userId === user?.id}
                        onDelete={post.userId === user?.id ? confirmDeletePost : undefined} />
                    {deleting && <ActivityIndicator color={p.danger} style={{ marginTop: 8 }} />}

                    {argumentsList.length > 0 && (
                        <View style={[styles.statsContainer, { backgroundColor: p.card }]}>
                            <View style={[styles.between, { marginBottom: 6 }]}>
                                <Text style={[styles.meta, { color: p.text }]}>LOGIC BALANCE</Text>
                                <Text style={[styles.meta, { color: p.faint }]}>{stats.forCount} FOR · {stats.againstCount} AGAINST · {stats.forScore + stats.againstScore} PTS</Text>
                            </View>
                            <BalanceMeter forShare={stats.forPercentage} />
                        </View>
                    )}
                </View>
            ) : (
                <Text style={[styles.errorText, { color: p.sub, fontFamily: p.fonts.regular }]}>Thesis not found.</Text>
            )}
            <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: p.text, fontFamily: p.fonts.semibold }]}>Arguments</Text>
                <View style={[styles.argCountBadge, { backgroundColor: p.soft }]}>
                    <Text style={{ color: p.sub, fontFamily: p.fonts.semibold, fontSize: 12 }}>{argumentsList.length}</Text>
                </View>
                <View style={styles.legend}>
                    <View style={[styles.legendDot, { backgroundColor: ink }]} /><Text style={[styles.meta, { color: p.faint }]}>FOR</Text>
                    <View style={[styles.legendDot, { backgroundColor: p.faint, marginLeft: 6 }]} /><Text style={[styles.meta, { color: p.faint }]}>AGAINST</Text>
                </View>
            </View>
        </View>
    );

    const empty = !loading && post ? (
        <View style={[styles.empty, { borderColor: p.faint }]}>
            <TechIcon name="reply" size={22} color={p.faint} />
            <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 15 }}>No arguments yet</Text>
            <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 13, textAlign: 'center' }}>Pick a side below and make the first case.</Text>
        </View>
    ) : <ActivityIndicator color={ink} style={{ marginVertical: 30 }} />;

    const openVideo = (side: 'FOR' | 'AGAINST') => router.push({ pathname: '/(tabs)/create', params: { debateId: id, side } });
    const narrow = width < 370;
    const canSend = !!newArgument.trim() && !posting;

    return (
        <KeyboardAvoidingView style={[styles.container, { backgroundColor: p.bg }]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
            <Stack.Screen options={{ headerShown: false }} />

            <View style={[styles.header, { paddingTop: insets.top + 6, borderBottomColor: p.border }]}>
                <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
                    style={({ pressed }) => [styles.iconButton, { marginLeft: -8 }, pressed && { backgroundColor: p.soft }]}>
                    <TechIcon name="back" size={22} color={p.text} />
                </Pressable>
                <View style={styles.headerCenter}>
                    <Text style={[styles.headerTitle, { color: p.text, fontFamily: p.fonts.semibold }]}>Debate</Text>
                    <Text style={[styles.meta, { color: p.faint }]}>{argumentsList.length} {argumentsList.length === 1 ? 'ARGUMENT' : 'ARGUMENTS'}</Text>
                </View>
                {post ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={post.isLiked ? 'Unlike thesis' : 'Like thesis'} accessibilityState={{ selected: post.isLiked }}
                        onPress={() => asMember(() => { void handleLikePost(); })}
                        style={({ pressed }) => [styles.likeButton, { borderColor: post.isLiked ? ink : p.border, backgroundColor: post.isLiked ? p.soft : 'transparent' }, pressed && { opacity: 0.6 }]}>
                        <TechIcon name="spark" size={15} color={post.isLiked ? ink : p.sub} filled />
                        <Text style={{ color: post.isLiked ? ink : p.sub, fontFamily: p.fonts.semibold, fontSize: 13 }}>{post.likes}</Text>
                    </Pressable>
                ) : <View style={{ width: 40 }} />}
            </View>

            <FlatList
                data={argumentsList}
                keyExtractor={item => item.id}
                renderItem={renderArgument}
                style={{ flex: 1 }}
                contentContainerStyle={[styles.listContent, { paddingBottom: 190 + insets.bottom }]}
                ListHeaderComponent={header}
                ListEmptyComponent={empty}
            />

            {(post || loadingPost) && <View style={[styles.dock, { backgroundColor: p.bg, borderTopColor: p.border, paddingBottom: 12 + insets.bottom }]}>
                <View style={styles.dockInner}>
                    {!!argumentError && <Text accessibilityRole="alert" style={{ color: p.danger, fontFamily: p.fonts.medium, fontSize: 13, marginBottom: 8 }}>{argumentError}</Text>}
                    {selectedSide === null ? (
                        <>
                            <View style={[styles.between, { marginBottom: 10 }]}>
                                <Text style={[styles.meta, { color: p.faint }]}>TAKE A STANCE</Text>
                                {argumentsList.length > 0 && <Text style={[styles.meta, { color: p.faint }]}>{balanceVerdict(stats.forPercentage)}</Text>}
                            </View>
                            <View style={styles.stanceButtons}>
                                <Pressable accessibilityRole="button" accessibilityLabel="Argue for" onPress={() => asMember(() => setSelectedSide('FOR'))}
                                    style={({ pressed }) => [styles.stanceBtn, { backgroundColor: ink }, pressed && { opacity: 0.8 }]}>
                                    <TechIcon name="check" size={17} color={onInk} strokeWidth={2} />
                                    <Text style={[styles.stanceText, { color: onInk, fontFamily: p.fonts.semibold }]}>Argue for</Text>
                                    {stats.forCount > 0 && <Text style={[styles.meta, { color: onInk, opacity: 0.6 }]}>{stats.forCount}</Text>}
                                </Pressable>
                                <Pressable accessibilityRole="button" accessibilityLabel="Argue against" onPress={() => asMember(() => setSelectedSide('AGAINST'))}
                                    style={({ pressed }) => [styles.stanceBtn, { backgroundColor: p.soft }, pressed && { opacity: 0.7 }]}>
                                    <TechIcon name="close" size={17} color={p.text} strokeWidth={2} />
                                    <Text style={[styles.stanceText, { color: p.text, fontFamily: p.fonts.semibold }]}>Argue against</Text>
                                    {stats.againstCount > 0 && <Text style={[styles.meta, { color: p.faint }]}>{stats.againstCount}</Text>}
                                </Pressable>
                            </View>
                            <View style={styles.videoRow}>
                                <TechIcon name="clip" size={16} color={p.sub} />
                                <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 13 }}>{narrow ? 'Video:' : 'Answer with a video:'}</Text>
                                {(['FOR', 'AGAINST'] as const).map(side => (
                                    <Pressable key={side} accessibilityRole="button" accessibilityLabel={`Video ${side.toLowerCase()}`} onPress={() => asMember(() => openVideo(side))}
                                        style={({ pressed }) => [styles.videoLink, { borderColor: p.border }, pressed && { backgroundColor: p.soft }]}>
                                        <View style={[styles.dot, { backgroundColor: sideColor(side) }]} />
                                        <Text style={{ color: p.text, fontFamily: p.fonts.medium, fontSize: 13 }}>{side === 'FOR' ? 'For' : 'Against'}</Text>
                                    </Pressable>
                                ))}
                            </View>
                        </>
                    ) : (
                        <>
                            {replyingTo && (
                                <View style={[styles.replyingBar, { backgroundColor: p.soft }]}>
                                    <TechIcon name="reply" size={14} color={p.sub} />
                                    <Text style={{ color: p.sub, fontSize: 13, flex: 1, fontFamily: p.fonts.regular }} numberOfLines={1}>
                                        <Text style={{ fontFamily: p.fonts.semibold, color: p.text }}>{replyingTo.authorName}</Text>: {replyingTo.content}
                                    </Text>
                                </View>
                            )}
                            <View style={styles.typeHead}>
                                <View style={[styles.sideChip, { backgroundColor: selectedSide === 'FOR' ? ink : p.soft }]}>
                                    <TechIcon name={selectedSide === 'FOR' ? 'check' : 'close'} size={13} strokeWidth={2.2} color={selectedSide === 'FOR' ? onInk : p.text} />
                                    <Text style={[styles.meta, { color: selectedSide === 'FOR' ? onInk : p.text }]}>{selectedSide}</Text>
                                </View>
                                <Pressable accessibilityRole="button" accessibilityLabel="Switch side"
                                    onPress={() => setSelectedSide(selectedSide === 'FOR' ? 'AGAINST' : 'FOR')} hitSlop={8}>
                                    <Text style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 13 }}>Switch side</Text>
                                </Pressable>
                                <Pressable accessibilityRole="button" accessibilityLabel="Cancel" style={({ pressed }) => [styles.iconButton, { marginLeft: 'auto', marginRight: -8 }, pressed && { backgroundColor: p.soft }]}
                                    onPress={() => { setSelectedSide(null); setReplyingTo(null); setNewArgument(''); }}>
                                    <TechIcon name="close" size={18} color={p.sub} />
                                </Pressable>
                            </View>
                            <View style={[styles.typeRow, { backgroundColor: p.soft }]}>
                                <TextInput
                                    style={[styles.textInput, { color: p.text, fontFamily: p.fonts.regular }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
                                    placeholder={selectedSide === 'FOR' ? 'Why is this true?' : 'Where does this break?'}
                                    placeholderTextColor={p.faint}
                                    value={newArgument}
                                    onChangeText={setNewArgument}
                                    multiline
                                    autoFocus
                                    maxLength={500}
                                />
                                <Pressable accessibilityRole="button" accessibilityLabel="Post argument" onPress={handlePostArgument} disabled={!canSend}
                                    style={[styles.sendButton, { backgroundColor: canSend ? ink : 'transparent' }]}>
                                    {posting ? <ActivityIndicator size="small" color={onInk} /> : <TechIcon name="send" size={19} color={canSend ? onInk : p.faint} strokeWidth={1.9} />}
                                </Pressable>
                            </View>
                            <Text style={[styles.meta, { color: p.faint, alignSelf: 'flex-end', marginTop: 6 }]}>{newArgument.length}/500</Text>
                        </>
                    )}
                </View>
            </View>}
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
    headerCenter: { flex: 1, alignItems: 'center', gap: 1 },
    headerTitle: { fontSize: 17, letterSpacing: -0.2 },
    iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    likeButton: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1 },
    meta: { fontFamily: TECH, fontSize: 11, letterSpacing: 0.9 },
    between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    listContent: { width: '100%', maxWidth: 680, alignSelf: 'center' },
    listHeader: { paddingTop: 16 },
    errorText: { textAlign: 'center', marginVertical: 20 },

    statsContainer: { marginHorizontal: 16, marginTop: 10, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 16, borderRadius: 22 },

    sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, marginTop: 26, marginBottom: 12 },
    sectionTitle: { fontSize: 18, letterSpacing: -0.3 },
    argCountBadge: { minWidth: 22, height: 22, paddingHorizontal: 7, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    empty: { marginHorizontal: 16, paddingVertical: 28, paddingHorizontal: 20, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', gap: 6 },

    legend: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 'auto' },
    legendDot: { width: 6, height: 6, borderRadius: 3 },
    argRow: { paddingHorizontal: 16, marginBottom: 10 },
    argumentCard: { borderRadius: 20, paddingHorizontal: 16, paddingTop: 12 },
    sideTag: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 8, borderRadius: 11 },
    argHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
    argAvatar: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    argAuthor: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
    argDeleteBtn: { width: 32, height: 32, marginRight: -6, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    argText: { fontSize: 15.5, lineHeight: 23, marginTop: 8 },
    argVideoContainer: { width: '100%', height: 180, borderRadius: 12, overflow: 'hidden', marginTop: 10 },
    argVideoThumbnail: { width: '100%', height: '100%' },
    playOverlay: { ...StyleSheet.absoluteFill, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.25)' },
    argFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, marginHorizontal: -6, paddingVertical: 4, borderTopWidth: StyleSheet.hairlineWidth },
    pips: { flexDirection: 'row', gap: 2 },
    pip: { width: 8, height: 4 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 10, borderRadius: 17 },
    chipText: { fontSize: 13 },

    dock: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, paddingHorizontal: 16 },
    dockInner: { width: '100%', maxWidth: 648, alignSelf: 'center' },
    stanceButtons: { flexDirection: 'row', gap: 8 },
    stanceBtn: { flex: 1, minWidth: 0, height: 46, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
    stanceText: { fontSize: 15 },
    videoRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' },
    videoLink: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 11, borderRadius: 15, borderWidth: 1 },
    dot: { width: 6, height: 6, borderRadius: 3 },

    replyingBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, marginBottom: 8 },
    typeHead: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 },
    sideChip: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 26, paddingHorizontal: 9, borderRadius: 13 },
    typeRow: { flexDirection: 'row', alignItems: 'flex-end', borderRadius: 18, paddingLeft: 14, paddingRight: 5, paddingVertical: 5 },
    textInput: { flex: 1, minHeight: 38, maxHeight: 110, fontSize: 15, paddingTop: 9, paddingBottom: 9 },
    sendButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
