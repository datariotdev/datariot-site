import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../../design-system/palette';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import type { Post } from '../../lib/supabase/hooks/usePosts';
import { activityCount, formatActivity, summarizeActivity, type ActivityVideo } from '../../lib/utils/creatorActivity';
import { piecesFor, type Piece, type PieceKind } from '../../lib/utils/reactionPile';
import { TechIcon } from '../UI/TechIcon';
import { ReactionPile, type PileHandle } from './ReactionPile';

type Props = {
    onClose: () => void; videos: ActivityVideo[]; posts: Post[]; loading: boolean;
    error: boolean; onRetry: () => void; onVideo: (id: string) => void;
    onTheses: () => void; onCreate: () => void;
};
type Filter = 'all' | PieceKind;
const kinds = [
    { key: 'likes', one: 'like', many: 'likes', icon: 'spark' },
    { key: 'comments', one: 'reply', many: 'replies', icon: 'reply' },
    { key: 'saved', one: 'save', many: 'saves', icon: 'bookmark' },
    { key: 'views', one: 'view', many: 'views', icon: 'play' },
] as const;
const REACTIONS: PieceKind[] = ['likes', 'comments', 'saved'];

export function ProfileActivity({ onClose, videos, posts, loading, error, onRetry, onVideo, onTheses, onCreate }: Props) {
    const p = usePalette();
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const compact = width < 620;
    const gutter = compact ? 20 : 32;
    const pile = useRef<PileHandle>(null);
    const [filter, setFilter] = useState<Filter>('all');
    const [chosen, setChosen] = useState<string>();

    const totals = summarizeActivity(videos, []);
    const thesisReplies = summarizeActivity([], posts).thesisReplies;
    const total = { likes: totals.likes, comments: totals.replies, saved: totals.saves, views: totals.views,
        all: totals.likes + totals.replies + totals.saves };
    const { pieces, unit, partial, grouped } = useMemo(() => {
        const made = filter === 'all' ? REACTIONS.map(kind => piecesFor(videos, kind, 12)) : [piecesFor(videos, filter, 22)];
        // Kinds are dealt in turn, so the pile is mixed rather than layered.
        const deepest = Math.max(...made.map(part => part.pieces.length));
        const dealt = Array.from({ length: deepest }, (_, i) => made.map(part => part.pieces[i])).flat().filter(Boolean);
        return { pieces: dealt, unit: made[0].unit, partial: made[0].partial, grouped: made.some(part => part.unit > 1 || part.partial) };
    }, [videos, filter]);
    const selected = pieces.find(piece => piece.id === chosen);
    const waiting = loading && !videos.length;
    const failed = error && !loading;
    const unavailable = waiting || error;

    const kind = kinds.find(item => item.key === filter);
    const name = (key: PieceKind, value: number) => { const item = kinds.find(k => k.key === key)!; return value === 1 ? item.one : item.many; };
    const counted = videos.filter(video => filter === 'all' ? REACTIONS.some(key => activityCount(video[key]) > 0) : activityCount(video[filter]) > 0).length;
    const ink = p.isDark ? LOGO_ICE : LOGO_INK;
    const quiet = p.isDark ? 'rgba(219,232,248,0.68)' : 'rgba(40,54,76,0.78)';
    const tile = p.isDark ? '#1D2838' : '#E9F1FB';
    const shown = (value: number) => unavailable ? '–' : value < 10000 ? value.toLocaleString('en') : formatActivity(value);
    const headline = shown(total[filter]);
    const field = Math.round(Math.min(compact ? 460 : 470, Math.max(250, height * (compact ? 0.55 : 0.5))));
    const numeral = Math.min(compact ? 148 : 190, Math.floor((Math.min(width, 780) - gutter * 2) / (headline.length * 0.56)));

    const about = waiting ? 'Counting…' : failed ? 'Couldn’t load your video stats.'
        : !videos.length ? 'Publish a clip and its reactions will land here.'
        : `${headline} ${filter === 'all' ? (total.all === 1 ? 'reaction' : 'reactions') : name(filter, total[filter])}${counted
            ? ` on ${counted.toLocaleString('en')} of your ${videos.length.toLocaleString('en')} ${videos.length === 1 ? 'clip' : 'clips'}` : ' so far'}`;
    const hint = unavailable || !pieces.length ? ''
        : filter !== 'all' && unit > 1 ? `Each piece is ${unit.toLocaleString('en')} ${kind!.many}. Tap one to see its clip.`
        : partial || grouped ? 'The pile shows part of them. Tap one to see its clip.'
        : 'Each piece is one reaction. Tap it, or throw it.';
    const button = (label: string, onPress: () => void) => <Pressable accessibilityRole="button" onPress={onPress}
        style={({ pressed }) => [s.button, { backgroundColor: LOGO_ICE }, pressed && s.pressed]}>
        <Text style={{ color: LOGO_INK, fontFamily: p.fonts.semibold, fontSize: 15 }}>{label}</Text>
    </Pressable>;
    const describe = (piece: Piece) => `${kinds.find(item => item.key === piece.kind)!.one}, ${piece.clip.title}`;

    return <Modal visible transparent animationType={compact ? 'slide' : 'fade'} onRequestClose={onClose}>
        <View style={[s.stage, compact ? { justifyContent: 'flex-end', paddingTop: insets.top + 14 } : { padding: 20 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close analytics" onPress={onClose} style={StyleSheet.absoluteFill} />
            <View accessibilityViewIsModal style={[s.panel, compact ? s.sheet : s.dialog, { backgroundColor: p.isDark ? '#111823' : '#FFFFFF' }]}>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 10) }}>
                    <View>
                        <View style={[s.behind, { left: gutter, right: gutter }]}>
                            <Text accessibilityRole="header" style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 16, lineHeight: 22 }}>Video analytics</Text>
                            <Text style={{ color: quiet, fontFamily: p.fonts.regular, fontSize: 15, lineHeight: 21, paddingRight: compact ? 84 : 0 }}>{about}</Text>
                            <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: numeral, lineHeight: numeral * 0.94, letterSpacing: -numeral * 0.04, marginTop: 8 }}>{headline}</Text>
                            {failed && button('Try again', onRetry)}
                            {!unavailable && !videos.length && button('Publish a clip', onCreate)}
                        </View>
                        <View pointerEvents={pieces.length ? 'auto' : 'none'}>
                            <ReactionPile pieces={pieces} height={field} selected={selected?.id} onSelect={setChosen} label={describe} pileRef={pile} />
                        </View>
                        <View style={[s.tools, { right: gutter - 6 }]}>
                            {loading && <ActivityIndicator size="small" color={ink} />}
                            {pieces.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel="Shake the pile" onPress={() => pile.current?.shake()}
                                style={({ pressed }) => [s.round, { backgroundColor: tile }, pressed && s.pressed]}>
                                <Ionicons name="shuffle" size={19} color={ink} />
                            </Pressable>}
                            <Pressable accessibilityRole="button" accessibilityLabel="Close analytics" onPress={onClose}
                                style={({ pressed }) => [s.round, { backgroundColor: tile }, pressed && s.pressed]}>
                                <Ionicons name="close" size={21} color={ink} />
                            </Pressable>
                        </View>
                    </View>

                    <View style={{ backgroundColor: tile, paddingHorizontal: gutter }}>
                        <View style={s.clip} accessibilityLiveRegion="polite">
                            {selected ? <>
                                <View style={s.clipText}>
                                    <Text numberOfLines={2} style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 }}>{selected.clip.title}</Text>
                                    <Text style={{ color: quiet, fontFamily: p.fonts.regular, fontSize: 14, lineHeight: 20 }}>
                                        {kinds.map(item => ({ item, value: activityCount(selected.clip[item.key]) })).filter(({ value }) => value > 0)
                                            .map(({ item, value }) => `${formatActivity(value)} ${value === 1 ? item.one : item.many}`).join(', ')}
                                    </Text>
                                </View>
                                <Pressable accessibilityRole="button" onPress={() => onVideo(selected.clip.id)}
                                    style={({ pressed }) => [s.watch, { backgroundColor: p.isDark ? LOGO_ICE : '#FFFFFF' }, pressed && s.pressed]}>
                                    <Ionicons name="play" size={14} color={LOGO_INK} />
                                    <Text style={{ color: LOGO_INK, fontFamily: p.fonts.semibold, fontSize: 15 }}>Watch</Text>
                                </Pressable>
                            </> : <Text style={{ flex: 1, color: quiet, fontFamily: p.fonts.regular, fontSize: 15, lineHeight: 21 }}>{hint}</Text>}
                        </View>
                    </View>

                    <View accessibilityRole="tablist" accessibilityLabel="Show in the pile" style={[s.filters, { paddingHorizontal: gutter - 8 }]}>
                        {[{ key: 'all', one: 'all', many: 'all', icon: null } as const, ...kinds].map(item => {
                            const on = item.key === filter;
                            const value = total[item.key];
                            const word = value === 1 ? item.one : item.many;
                            return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: on }}
                                accessibilityLabel={unavailable ? `${item.many}, unavailable` : `${value.toLocaleString('en')} ${word}`}
                                onPress={() => { setFilter(item.key); setChosen(undefined); }}
                                style={({ pressed }) => [s.filter, on && { backgroundColor: p.isDark ? LOGO_INK : LOGO_ICE }, pressed && !on && s.pressed]}>
                                <View style={s.filterCount}>
                                    {item.icon && width >= 350 && <TechIcon name={item.icon} size={15} color={on ? ink : quiet} filled={item.icon === 'spark'} />}
                                    <Text numberOfLines={1} style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 17, lineHeight: 22 }}>{unavailable ? '–' : formatActivity(value)}</Text>
                                </View>
                                <Text numberOfLines={1} style={{ color: on ? ink : quiet, fontFamily: on ? p.fonts.medium : p.fonts.regular, fontSize: 13, lineHeight: 18 }}>{word}</Text>
                            </Pressable>;
                        })}
                    </View>
                    <View style={[s.footer, { paddingHorizontal: gutter }]}>
                        <Pressable accessibilityRole="button" onPress={onTheses} style={({ pressed }) => [s.theses, pressed && s.pressed]}>
                            <Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 14 }}>
                                {posts.length} {posts.length === 1 ? 'thesis' : 'theses'}{thesisReplies > 0 ? `, ${thesisReplies.toLocaleString('en')} ${thesisReplies === 1 ? 'reply' : 'replies'}` : ''}
                            </Text>
                            <TechIcon name="out" size={14} color={ink} />
                        </Pressable>
                        <Text style={{ color: quiet, fontFamily: p.fonts.regular, fontSize: 13 }}>Only you see this</Text>
                    </View>
                </ScrollView>
            </View>
        </View>
    </Modal>;
}

const s = StyleSheet.create({
    stage: { flex: 1, backgroundColor: 'rgba(20,30,46,0.46)', justifyContent: 'center', alignItems: 'center' },
    panel: { width: '100%', maxHeight: '100%', overflow: 'hidden' },
    sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28 },
    dialog: { maxWidth: 780, borderRadius: 28 },
    behind: { position: 'absolute', top: 14 },
    tools: { position: 'absolute', top: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
    round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.6 },
    button: { alignSelf: 'flex-start', minHeight: 46, borderRadius: 23, paddingHorizontal: 22, justifyContent: 'center', marginTop: 16 },
    clip: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 78, paddingVertical: 8 },
    clipText: { flex: 1, minWidth: 0, gap: 2 },
    watch: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, borderRadius: 22, paddingHorizontal: 18 },
    filters: { flexDirection: 'row', gap: 2, paddingTop: 10 },
    filter: { flex: 1, minWidth: 0, minHeight: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    filterCount: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    theses: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 46 },
});
