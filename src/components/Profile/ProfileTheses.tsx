import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import { ProfileEmptyState } from './ProfileEmptyState';
import type { Post } from '../../lib/supabase/hooks/usePosts';

export function ProfileTheses({ posts, loading, onDelete }: { posts: Post[]; loading: boolean; onDelete: (id: string) => void }) {
    const p = usePalette();
    const router = useRouter();
    const colors = navigationColors(p.isDark);
    const [sort, setSort] = useState<'latest' | 'discussed'>('latest');
    const [showPrompts, setShowPrompts] = useState(false);
    const sorted = useMemo(() => [...posts].sort((a, b) => sort === 'discussed' ? b.comments - a.comments : Date.parse(b.createdAt) - Date.parse(a.createdAt)), [posts, sort]);
    const create = (thesis = '') => router.push({ pathname: '/publish', params: { thesis } });
    return <View style={{ paddingBottom: 20 }}>
        {posts.length > 0 ? (
            <View style={s.heading}>
                <View style={s.order}>
                    <Text accessibilityRole="header" style={[s.count, { color: p.text, fontFamily: p.fonts.semibold }]}>
                        {posts.length} {posts.length === 1 ? 'thesis' : 'theses'}
                    </Text>
                    <Pressable accessibilityRole="button"
                        accessibilityLabel={sort === 'latest' ? 'Latest first. Show most discussed' : 'Most discussed first. Show latest'}
                        onPress={() => setSort(current => current === 'latest' ? 'discussed' : 'latest')}
                        style={({ pressed }) => [s.sort, pressed && s.pressed]}>
                        <MaterialCommunityIcons name="sort-variant" size={16} color={p.sub} />
                        <Text style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 12 }}>
                            {sort === 'latest' ? 'Latest' : 'Most discussed'}
                        </Text>
                    </Pressable>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Write a thesis" onPress={() => create()}
                    style={({ pressed }) => [s.button, { backgroundColor: pressed ? colors.createActive : colors.create }]}>
                    <Feather name="edit-3" size={15} color={colors.createInk} />
                    <Text style={{ color: colors.createInk, fontFamily: p.fonts.semibold, fontSize: 13 }}>Write</Text>
                </Pressable>
            </View>
        ) : !loading && <ProfileEmptyState tab="posts" onPress={() => create()} />}
        {sorted.map(post => {
            const score = post.logicStats;
            const hasSignals = !!score && score.forScore + score.againstScore > 0;
            const percentage = Math.max(0, Math.min(100, Math.round(score?.forPercentage ?? 0)));
            const date = new Date(post.createdAt);
            return <View key={post.id} style={[s.card, { backgroundColor: p.card, borderColor: p.border }]}>
                <View style={s.cardTop}>
                    <View style={s.inline}>
                        <MaterialCommunityIcons name="format-quote-open" size={23} color={colors.ink} />
                        <Text style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 12 }}>
                            {Number.isNaN(date.getTime()) ? 'Thesis' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </Text>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel="Delete thesis" onPress={() => onDelete(post.id)}
                        style={({ pressed }) => [s.delete, pressed && { backgroundColor: p.soft }]}>
                        <Feather name="trash-2" size={15} color={p.sub} />
                    </Pressable>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Open thesis discussion" onPress={() => router.push(`/debate/${post.id}`)}>
                    <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 18, lineHeight: 25, letterSpacing: -0.25 }}>{post.content}</Text>
                    {!!post.imageUrl && <Image source={{ uri: post.imageUrl }} resizeMode="cover" style={{ width: '100%', height: 190, borderRadius: 14, marginTop: 15 }} />}
                    {hasSignals && <View style={{ marginTop: 20, gap: 8 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={{ color: p.sub, fontSize: 12 }}>Support {percentage}%</Text><Text style={{ color: p.sub, fontSize: 12 }}>Challenge {100 - percentage}%</Text>
                        </View>
                        <View style={{ height: 4, borderRadius: 3, backgroundColor: p.soft, overflow: 'hidden' }}><View style={{ width: `${percentage}%`, height: 4, backgroundColor: '#98B4DE' }} /></View>
                        <Text style={{ color: p.faint, fontSize: 11 }}>Share of likes on supporting and challenging arguments</Text>
                    </View>}
                    <View style={[s.footer, { borderColor: p.border }]}>
                        <View style={s.inline}><Ionicons name="chatbubble-outline" size={16} color={p.sub} /><Text style={{ color: p.sub, fontSize: 12 }}>{post.comments.toLocaleString()} {post.comments === 1 ? 'reply' : 'replies'}</Text></View>
                        <View style={s.inline}><Ionicons name="heart-outline" size={16} color={p.sub} /><Text style={{ color: p.sub, fontSize: 12 }}>{post.likes.toLocaleString()}</Text></View>
                        {post.isAiAssisted && <Text style={{ color: p.sub, fontSize: 11 }}>Orvelis context</Text>}
                        <Feather name="arrow-up-right" size={17} color={colors.ink} style={{ marginLeft: 'auto' }} />
                    </View>
                </Pressable>
            </View>;
        })}
        {!posts.length && !loading && <View>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showPrompts }}
                onPress={() => setShowPrompts(current => !current)} style={[s.inline, { alignSelf: 'center', minHeight: 44 }]}>
                <Text style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 13 }}>Writing prompts</Text>
                <Ionicons name={showPrompts ? 'chevron-up' : 'chevron-down'} size={14} color={p.sub} />
            </Pressable>
            {showPrompts && ['A common belief I would challenge is…', 'One thing this video left out is…', 'An idea that changed my mind is…'].map(text => <Pressable key={text} accessibilityRole="button" onPress={() => create(text)} style={[s.prompt, { borderColor: p.border }]}>
                <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 14, flex: 1 }}>{text}</Text><Ionicons name="arrow-forward" size={17} color={p.sub} />
            </Pressable>)}
        </View>}
    </View>;
}
const s = StyleSheet.create({
    heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 },
    order: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 12 },
    count: { fontSize: 16, letterSpacing: -0.3 },
    sort: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 42 },
    pressed: { opacity: 0.65 },
    button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 16, minHeight: 40, borderRadius: 22 },
    card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingBottom: 15, paddingTop: 6, marginBottom: 12 },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    delete: { height: 40, width: 40, marginRight: -9, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    footer: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 15, paddingTop: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 13 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    prompt: { flexDirection: 'row', gap: 15, alignItems: 'center', minHeight: 54, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
});
