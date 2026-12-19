import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { TechIcon } from '../UI/TechIcon';
import { useRouter } from 'expo-router';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import { ProfileEmptyState } from './ProfileEmptyState';
import { BalanceMeter, balanceVerdict } from '../Debate/BalanceMeter';
import type { Post } from '../../lib/supabase/hooks/usePosts';

export function ProfileTheses({ posts, loading, onDelete }: { posts: Post[]; loading: boolean; onDelete: (id: string) => void }) {
    const p = usePalette();
    const colors = navigationColors(p.isDark);
    const router = useRouter();
    const [sort, setSort] = useState<'latest' | 'discussed'>('latest');
    const [showPrompts, setShowPrompts] = useState(false);
    const sorted = useMemo(() => [...posts].sort((a, b) => sort === 'discussed' ? b.comments - a.comments : Date.parse(b.createdAt) - Date.parse(a.createdAt)), [posts, sort]);
    const totals = useMemo(() => posts.reduce((t, post) => ({ replies: t.replies + post.comments, likes: t.likes + post.likes }), { replies: 0, likes: 0 }), [posts]);
    const create = (thesis = '') => router.push({ pathname: '/publish', params: { thesis } });
    return <View style={{ paddingBottom: 20 }}>
        {posts.length > 0 ? <>
            <View style={s.heading}>
                <View style={s.inline}>
                    <Text accessibilityRole="header" style={[s.title, { color: p.text, fontFamily: p.fonts.semibold }]}>Your theses</Text>
                    <View style={[s.count, { backgroundColor: colors.selection }]}>
                        <Text style={{ color: colors.ink, fontFamily: p.fonts.semibold, fontSize: 13 }}>{posts.length}</Text>
                    </View>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Write a thesis" onPress={() => create()}
                    style={({ pressed }) => [s.button, { backgroundColor: pressed ? colors.createActive : colors.create }]}>
                    <TechIcon name="pen" size={16} color={colors.createInk} />
                    <Text style={{ color: colors.createInk, fontFamily: p.fonts.semibold, fontSize: 14 }}>Write a thesis</Text>
                </Pressable>
            </View>
            <Text style={[s.meta, { color: p.faint, marginTop: 4 }]}>{posts.length} {posts.length === 1 ? 'THESIS' : 'THESES'} · {totals.replies} REPLIES · {totals.likes} LIKES</Text>
            <View style={[s.filters, { borderBottomColor: p.border }]}>
                {(['latest', 'discussed'] as const).map(key => {
                    const selected = sort === key;
                    const color = selected ? p.text : p.faint;
                    return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSort(key)}
                        style={({ pressed }) => [s.sort, pressed && s.pressed]}>
                        <TechIcon name={key === 'latest' ? 'clock' : 'reply'} color={color} size={15} />
                        <Text style={{ color, fontFamily: selected ? p.fonts.semibold : p.fonts.medium, fontSize: 13 }}>
                            {key === 'latest' ? 'Latest' : 'Most discussed'}
                        </Text>
                        {selected && <View style={[s.sortLine, { backgroundColor: colors.ink }]} />}
                    </Pressable>;
                })}
            </View>
        </> : !loading && <ProfileEmptyState tab="posts" onPress={() => create()} />}
        {sorted.map(post => {
            const score = post.logicStats;
            const hasSignals = !!score && score.forScore + score.againstScore > 0;
            const date = new Date(post.createdAt);
            const valid = !Number.isNaN(date.getTime());
            const status = post.comments === 0 ? 'AWAITING FIRST REPLY' : hasSignals ? balanceVerdict(score!.forPercentage) : 'OPEN';
            return <Pressable key={post.id} accessibilityRole="button" accessibilityLabel="Open thesis discussion" onPress={() => router.push(`/debate/${post.id}`)}
                style={({ pressed }) => [s.card, { backgroundColor: p.card }, pressed && s.pressed]}>
                <View style={s.main}>
                    <View style={s.cardTop}>
                        <View style={[s.statusDot, { backgroundColor: post.comments === 0 ? p.faint : colors.ink }]} />
                        <Text numberOfLines={1} style={[s.meta, { color: p.sub, flexShrink: 1 }]}>{status}</Text>
                        {valid && <Text style={[s.meta, { color: p.faint, marginLeft: 'auto' }]}>{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</Text>}
                        <Pressable accessibilityRole="button" accessibilityLabel="Delete thesis" onPress={() => onDelete(post.id)} hitSlop={6}
                            style={({ pressed }) => [s.delete, pressed && { backgroundColor: p.soft }]}>
                            <TechIcon name="trash" size={16} color={p.faint} />
                        </Pressable>
                    </View>
                    <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.3 }}>{post.content}</Text>
                    {!!post.imageUrl && <Image source={{ uri: post.imageUrl }} resizeMode="cover" style={{ width: '100%', height: 170, borderRadius: 12, marginTop: 12 }} />}
                    {hasSignals && <View style={{ marginTop: 14 }}><BalanceMeter compact forShare={score!.forPercentage} forLabel="SUPPORT" againstLabel="CHALLENGE" caption="" /></View>}
                    <View style={s.footer}>
                        <View style={s.inline}><TechIcon name="reply" size={15} color={p.sub} /><Text style={[s.meta, { color: p.sub }]}>{post.comments.toLocaleString()}</Text></View>
                        <View style={s.inline}><TechIcon name="spark" size={14} color={p.sub} filled /><Text style={[s.meta, { color: p.sub }]}>{post.likes.toLocaleString()}</Text></View>
                        {post.isAiAssisted && <Text style={[s.meta, { color: p.faint }]}>ORVELIS</Text>}
                        <View style={[s.inline, { marginLeft: 'auto' }]}>
                            <Text style={{ color: colors.ink, fontFamily: p.fonts.semibold, fontSize: 13 }}>Discuss</Text>
                            <TechIcon name="out" size={15} color={colors.ink} strokeWidth={1.9} />
                        </View>
                    </View>
                </View>
            </Pressable>;
        })}
        {!posts.length && !loading && <View>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showPrompts }}
                onPress={() => setShowPrompts(current => !current)} style={[s.inline, { alignSelf: 'center', minHeight: 44 }]}>
                <Text style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 13 }}>Writing prompts</Text>
                <TechIcon name={showPrompts ? 'close' : 'plus'} size={14} color={p.sub} />
            </Pressable>
            {showPrompts && ['A common belief I would challenge is…', 'One thing this video left out is…', 'An idea that changed my mind is…'].map(text => <Pressable key={text} accessibilityRole="button" onPress={() => create(text)} style={[s.prompt, { borderColor: p.border }]}>
                <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 14, flex: 1 }}>{text}</Text><TechIcon name="go" size={17} color={p.sub} />
            </Pressable>)}
        </View>}
    </View>;
}
const s = StyleSheet.create({
    heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 16 },
    title: { fontSize: 21, lineHeight: 27, letterSpacing: -0.5 },
    count: { minWidth: 24, minHeight: 24, borderRadius: 12, paddingHorizontal: 7, alignItems: 'center', justifyContent: 'center' },
    button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 15, minHeight: 42, borderRadius: 24 },
    filters: { flexDirection: 'row', gap: 18, marginTop: 12, marginBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
    sort: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 },
    sortLine: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 2 },
    pressed: { opacity: 0.65 },
    card: { borderRadius: 20, marginBottom: 12 },
    main: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 36 },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    delete: { height: 32, width: 32, marginLeft: 4, marginRight: -6, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    footer: { marginTop: 12, paddingVertical: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    meta: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 11, letterSpacing: 0.9 },
    prompt: { flexDirection: 'row', gap: 15, alignItems: 'center', minHeight: 54, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
});
