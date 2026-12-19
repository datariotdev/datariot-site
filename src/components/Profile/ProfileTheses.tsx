import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { TechIcon } from '../UI/TechIcon';
import { useRouter } from 'expo-router';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import { ProfileEmptyState } from './ProfileEmptyState';
import type { Post } from '../../lib/supabase/hooks/usePosts';

export function ProfileTheses({ posts, loading, onDelete }: { posts: Post[]; loading: boolean; onDelete: (id: string) => void }) {
    const p = usePalette();
    const colors = navigationColors(p.isDark);
    const router = useRouter();
    const [sort, setSort] = useState<'latest' | 'discussed'>('latest');
    const [showPrompts, setShowPrompts] = useState(false);
    const sorted = useMemo(() => [...posts].sort((a, b) => sort === 'discussed' ? b.comments - a.comments : Date.parse(b.createdAt) - Date.parse(a.createdAt)), [posts, sort]);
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
            <View style={s.filters}>
                {(['latest', 'discussed'] as const).map(key => {
                    const selected = sort === key;
                    const color = selected ? colors.ink : p.sub;
                    return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setSort(key)}
                        style={({ pressed }) => [s.sort, { backgroundColor: selected ? colors.selection : 'transparent' }, pressed && s.pressed]}>
                        <TechIcon name={key === 'latest' ? 'clock' : 'reply'} color={color} size={15} />
                        <Text style={{ color, fontFamily: selected ? p.fonts.semibold : p.fonts.medium, fontSize: 13 }}>
                            {key === 'latest' ? 'Latest' : 'Most discussed'}
                        </Text>
                    </Pressable>;
                })}
            </View>
        </> : !loading && <ProfileEmptyState tab="posts" onPress={() => create()} />}
        {sorted.map(post => {
            const score = post.logicStats;
            const hasSignals = !!score && score.forScore + score.againstScore > 0;
            const percentage = Math.max(0, Math.min(100, Math.round(score?.forPercentage ?? 0)));
            const date = new Date(post.createdAt);
            return <View key={post.id} style={[s.card, { backgroundColor: p.card, borderColor: p.border }]}>
                <View style={s.cardTop}>
                    <View style={s.inline}>
                        <TechIcon name="quote" size={16} color={colors.ink} />
                        <Text style={[s.meta, { color: p.sub }]}>
                            {Number.isNaN(date.getTime()) ? 'THESIS' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}
                        </Text>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel="Delete thesis" onPress={() => onDelete(post.id)}
                        style={({ pressed }) => [s.delete, pressed && { backgroundColor: p.soft }]}>
                        <TechIcon name="trash" size={17} color={p.sub} />
                    </Pressable>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Open thesis discussion" style={({ pressed }) => pressed && s.pressed} onPress={() => router.push(`/debate/${post.id}`)}>
                    <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 18, lineHeight: 25, letterSpacing: -0.25 }}>{post.content}</Text>
                    {!!post.imageUrl && <Image source={{ uri: post.imageUrl }} resizeMode="cover" style={{ width: '100%', height: 190, borderRadius: 14, marginTop: 15 }} />}
                    {hasSignals && <View style={{ marginTop: 16, gap: 8 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={[s.meta, { color: colors.ink }]}>SUPPORT {percentage}%</Text><Text style={[s.meta, { color: p.sub }]}>CHALLENGE {100 - percentage}%</Text>
                        </View>
                        <View style={s.segments}>
                            {Array.from({ length: 20 }, (_, i) => <View key={i} style={[s.segment, { backgroundColor: i < Math.round(percentage / 5) ? colors.ink : p.soft }]} />)}
                        </View>
                        <Text style={{ color: p.faint, fontSize: 11, fontFamily: p.fonts.regular }}>Share of likes on supporting and challenging arguments</Text>
                    </View>}
                    <View style={[s.footer, { borderColor: p.border }]}>
                        <View style={s.inline}><TechIcon name="reply" size={16} color={p.sub} /><Text style={{ color: p.sub, fontSize: 12 }}>{post.comments.toLocaleString()} {post.comments === 1 ? 'reply' : 'replies'}</Text></View>
                        <View style={s.inline}><TechIcon name="heart" size={16} color={p.sub} /><Text style={{ color: p.sub, fontSize: 12 }}>{post.likes.toLocaleString()}</Text></View>
                        {post.isAiAssisted && <Text style={{ color: p.sub, fontSize: 11 }}>Orvelis context</Text>}
                        <View style={[s.inline, { marginLeft: 'auto' }]}>
                            <Text style={{ color: colors.ink, fontFamily: p.fonts.semibold, fontSize: 13 }}>Discuss</Text>
                            <TechIcon name="out" size={15} color={colors.ink} strokeWidth={1.9} />
                        </View>
                    </View>
                </Pressable>
            </View>;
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
    filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingVertical: 12 },
    sort: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 36, borderRadius: 20 },
    pressed: { opacity: 0.65 },
    card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14, marginBottom: 12 },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
    delete: { height: 44, width: 44, marginRight: -12, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    footer: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 14, paddingTop: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    segments: { flexDirection: 'row', gap: 3 },
    segment: { flex: 1, height: 8 },
    meta: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 11, letterSpacing: 0.9 },
    prompt: { flexDirection: 'row', gap: 15, alignItems: 'center', minHeight: 54, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
});
