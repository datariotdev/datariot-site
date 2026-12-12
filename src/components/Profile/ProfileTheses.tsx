import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { usePalette } from '../../design-system/palette';
import { ProfileEmptyState } from './ProfileEmptyState';
import type { Post } from '../../lib/supabase/hooks/usePosts';

export function ProfileTheses({ posts, loading, onDelete }: { posts: Post[]; loading: boolean; onDelete: (id: string) => void }) {
    const p = usePalette();
    const router = useRouter();
    const [sort, setSort] = useState<'latest' | 'discussed'>('latest');
    const [showPrompts, setShowPrompts] = useState(false);
    const sorted = useMemo(() => [...posts].sort((a, b) => sort === 'discussed' ? b.comments - a.comments : Date.parse(b.createdAt) - Date.parse(a.createdAt)), [posts, sort]);
    const create = (thesis = '') => router.push({ pathname: '/publish', params: { thesis } });
    return <View style={{ paddingTop: 8, paddingBottom: 20 }}>
        {posts.length > 0 ? <View style={[s.hero, { backgroundColor: p.cardHigh }]}>
            <View style={{ flex: 1, minWidth: 180, gap: 10 }}>
                <Text style={[s.kicker, { color: p.sub, fontFamily: p.fonts.medium }]}>IDEAS WORTH DISCUSSING</Text>
                <Text accessibilityRole="header" style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 28, lineHeight: 33, letterSpacing: -0.7 }}>Give your thinking a voice.</Text>
                <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 14, lineHeight: 21 }}>Share a claim, explain your reasoning, and see what others bring to it.</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={() => create()} style={[s.button, { backgroundColor: '#D9E4FF' }]}>
                <Ionicons name="add" size={18} color="#15243B" /><Text style={{ color: '#15243B', fontFamily: p.fonts.semibold }}>Write a thesis</Text>
            </Pressable>
        </View> : !loading && <ProfileEmptyState tab="posts" onPress={() => create()} />}
        {!!posts.length && <View style={s.heading}>
            <Text style={{ color: p.sub, fontFamily: p.fonts.medium, fontSize: 13 }}>{posts.length} {posts.length === 1 ? 'thesis' : 'theses'}</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
                {(['latest', 'discussed'] as const).map(key => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: sort === key }} onPress={() => setSort(key)}
                    style={[s.sort, { backgroundColor: sort === key ? p.soft : 'transparent' }]}><Text style={{ color: sort === key ? p.text : p.sub, fontFamily: p.fonts.medium, fontSize: 12 }}>{key === 'latest' ? 'Latest' : 'Most discussed'}</Text></Pressable>)}
            </View>
        </View>}
        {sorted.map((post, index) => {
            const score = post.logicStats;
            const hasSignals = !!score && score.forScore + score.againstScore > 0;
            const percentage = Math.max(0, Math.min(100, Math.round(score?.forPercentage ?? 0)));
            const date = new Date(post.createdAt);
            return <View key={post.id} style={[s.card, { backgroundColor: p.card, borderColor: p.border }]}>
                <View style={s.cardTop}>
                    <Text style={[s.kicker, { color: p.sub, fontFamily: p.fonts.medium }]}>THESIS {String(index + 1).padStart(2, '0')} {Number.isNaN(date.getTime()) ? '' : ` · ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel="Delete thesis" onPress={() => onDelete(post.id)} style={s.delete}><Ionicons name="trash-outline" size={16} color={p.sub} /></Pressable>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Open thesis discussion" onPress={() => router.push(`/debate/${post.id}`)}>
                    <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 21, lineHeight: 29, letterSpacing: -0.3 }}>{post.content}</Text>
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
                        <View style={{ flex: 1 }} /><Ionicons name="arrow-forward" size={18} color={p.text} />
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
    hero: { borderRadius: 20, padding: 24, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 24 },
    kicker: { fontSize: 10, letterSpacing: 1.1 },
    button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 16, minHeight: 44, borderRadius: 12 },
    heading: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 22 },
    sort: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 20 },
    card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 22, marginBottom: 14 },
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    delete: { minHeight: 36, minWidth: 36, alignItems: 'center', justifyContent: 'center' },
    footer: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 22, paddingTop: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 15 },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    prompt: { flexDirection: 'row', gap: 15, alignItems: 'center', minHeight: 54, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
});
