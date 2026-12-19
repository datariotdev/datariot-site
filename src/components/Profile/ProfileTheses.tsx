import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { TechIcon } from '../UI/TechIcon';
import { useRouter } from 'expo-router';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import { ProfileEmptyState } from './ProfileEmptyState';
import { BalanceMeter } from '../Debate/BalanceMeter';
import type { Post } from '../../lib/supabase/hooks/usePosts';

const PROMPTS = ['What do most people get wrong?', 'A belief you would defend on camera…', 'What did a video leave out?', 'An idea that changed your mind…'];

export function ProfileTheses({ posts, loading, onDelete }: { posts: Post[]; loading: boolean; onDelete: (id: string) => void }) {
    const p = usePalette();
    const colors = navigationColors(p.isDark);
    const router = useRouter();
    const [sort, setSort] = useState<'latest' | 'discussed'>('latest');
    const [showPrompts, setShowPrompts] = useState(false);
    const sorted = useMemo(() => [...posts].sort((a, b) => sort === 'discussed' ? b.comments - a.comments : Date.parse(b.createdAt) - Date.parse(a.createdAt)), [posts, sort]);
    const totals = useMemo(() => posts.reduce((t, post) => ({ replies: t.replies + post.comments, likes: t.likes + post.likes }), { replies: 0, likes: 0 }), [posts]);
    const create = (thesis = '') => router.push({ pathname: '/publish', params: { thesis } });
    const [prompt] = useState(() => PROMPTS[Math.floor(Date.now() / 86400000) % PROMPTS.length]);
    const onInk = p.isDark ? colors.createInk : '#FFFFFF';
    return <View style={{ paddingBottom: 20 }}>
        {posts.length > 0 ? <>
            <Pressable accessibilityRole="button" accessibilityLabel="Write a thesis" onPress={() => create()}
                style={({ pressed }) => [s.composer, { backgroundColor: p.card }, pressed && s.pressed]}>
                <View style={[s.composerIcon, { backgroundColor: colors.selection }]}><TechIcon name="pen" size={17} color={colors.ink} /></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[s.meta, { color: p.faint, fontSize: 10 }]}>NEW THESIS</Text>
                    <Text numberOfLines={1} style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 15, marginTop: 2 }}>{prompt}</Text>
                </View>
                <View style={[s.composerGo, { backgroundColor: colors.ink }]}><TechIcon name="go" size={17} color={onInk} strokeWidth={1.9} /></View>
            </Pressable>

            <View style={s.readouts}>
                {[['THESES', posts.length], ['REPLIES', totals.replies], ['LIKES', totals.likes]].map(([label, value], i) => (
                    <View key={label} style={[s.readout, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: p.border, paddingLeft: 16 }]}>
                        <Text style={[s.readoutValue, { color: p.text }]}>{Number(value).toLocaleString()}</Text>
                        <Text style={[s.meta, { color: p.faint, fontSize: 10 }]}>{label}</Text>
                    </View>
                ))}
            </View>

            <View style={s.listHead}>
                <Text accessibilityRole="header" style={[s.title, { color: p.text, fontFamily: p.fonts.semibold }]}>Your theses</Text>
                <View style={[s.toggle, { backgroundColor: p.soft }]}>
                    {(['latest', 'discussed'] as const).map(key => {
                        const selected = sort === key;
                        return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSort(key)}
                            style={[s.toggleItem, selected && { backgroundColor: p.card }]}>
                            <Text style={{ color: selected ? p.text : p.sub, fontFamily: selected ? p.fonts.semibold : p.fonts.medium, fontSize: 12.5 }}>
                                {key === 'latest' ? 'Latest' : 'Discussed'}
                            </Text>
                        </Pressable>;
                    })}
                </View>
            </View>
        </> : !loading && <ProfileEmptyState tab="posts" onPress={() => create()} />}
        {sorted.map(post => {
            const score = post.logicStats;
            const hasSignals = !!score && score.forScore + score.againstScore > 0;
            const date = new Date(post.createdAt);
            const valid = !Number.isNaN(date.getTime());
            return <Pressable key={post.id} accessibilityRole="button" accessibilityLabel="Open thesis discussion" onPress={() => router.push(`/debate/${post.id}`)}
                style={({ pressed }) => [s.card, { backgroundColor: p.card }, pressed && s.pressed]}>
                <View style={s.cardTop}>
                    <TechIcon name="quote" size={22} color={colors.ink} />
                    {valid && <Text style={[s.meta, { color: p.faint, marginLeft: 'auto' }]}>{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}</Text>}
                    <Pressable accessibilityRole="button" accessibilityLabel="Delete thesis" onPress={() => onDelete(post.id)} hitSlop={6}
                        style={({ pressed }) => [s.delete, !valid && { marginLeft: 'auto' }, pressed && { backgroundColor: p.soft }]}>
                        <TechIcon name="trash" size={16} color={p.faint} />
                    </Pressable>
                </View>
                <Text style={[s.thesis, { color: p.text, fontFamily: p.fonts.semibold }]}>{post.content}</Text>
                {!!post.imageUrl && <Image source={{ uri: post.imageUrl }} resizeMode="cover" style={s.image} />}
                <View style={{ marginTop: 16 }}>
                    <BalanceMeter compact forShare={hasSignals ? score!.forPercentage : null} forLabel="SUPPORT" againstLabel="CHALLENGE"
                        caption={hasSignals ? undefined : post.comments ? 'NO VOTES ON ARGUMENTS YET' : 'WAITING FOR THE FIRST ARGUMENT'} />
                </View>
                <View style={s.footer}>
                    <View style={s.inline}><TechIcon name="reply" size={15} color={p.sub} /><Text style={[s.meta, { color: p.sub }]}>{post.comments.toLocaleString()}</Text></View>
                    <View style={s.inline}><TechIcon name="spark" size={14} color={p.sub} filled /><Text style={[s.meta, { color: p.sub }]}>{post.likes.toLocaleString()}</Text></View>
                    {post.isAiAssisted && <Text style={[s.meta, { color: p.faint }]}>ORVELIS</Text>}
                    <View style={[s.discuss, { backgroundColor: p.soft }]}>
                        <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 13 }}>Discuss</Text>
                        <TechIcon name="out" size={14} color={p.text} strokeWidth={1.9} />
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
    composer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, padding: 12, paddingLeft: 12, borderRadius: 20 },
    composerIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    composerGo: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    readouts: { flexDirection: 'row', marginTop: 18, paddingHorizontal: 4 },
    readout: { flex: 1, gap: 2 },
    readoutValue: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 26, lineHeight: 30, letterSpacing: -1 },
    listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 24, marginBottom: 12 },
    title: { fontSize: 20, lineHeight: 26, letterSpacing: -0.4 },
    toggle: { flexDirection: 'row', padding: 3, borderRadius: 16 },
    toggleItem: { height: 28, paddingHorizontal: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.7 },
    card: { borderRadius: 22, marginBottom: 12, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 12 },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
    delete: { height: 32, width: 32, marginRight: -8, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    thesis: { fontSize: 20, lineHeight: 27, letterSpacing: -0.4, marginTop: 8 },
    image: { width: '100%', height: 170, borderRadius: 14, marginTop: 12 },
    footer: { marginTop: 14, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14 },
    discuss: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 32, paddingHorizontal: 13, borderRadius: 16, marginLeft: 'auto' },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    meta: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 11, letterSpacing: 0.9 },
    prompt: { flexDirection: 'row', gap: 15, alignItems: 'center', minHeight: 54, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
});
