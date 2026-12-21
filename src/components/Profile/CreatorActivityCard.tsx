/** @jsxImportSource react */
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePalette } from '../../design-system/palette';
import { LOGO_ICE, LOGO_INK, navigationColors } from '../Navigation/navigationColors';
import { formatActivity } from '../../lib/utils/creatorActivity';
import type { CreatorTopic } from '../../lib/utils/creatorTopics';
import { TopicBrowser } from './TopicBrowser';

type Props = {
    userId: string;
    topics: CreatorTopic[];
    compact: boolean;
    loading: boolean;
    error: boolean;
    onRetry: () => void;
    onPress: () => void;
    onCreate: () => void;
};

const icons: Record<string, React.ComponentProps<typeof Ionicons>['name']> = {
    sport: 'basketball-outline', education: 'school-outline', lifestyle: 'camera-outline',
    engineering: 'construct-outline', ai: 'hardware-chip-outline', gaming: 'game-controller-outline',
    'e-sports': 'trophy-outline', logic: 'extension-puzzle-outline', politics: 'globe-outline',
    debate: 'chatbubbles-outline', comedy: 'happy-outline', viral: 'flash-outline', trending: 'trending-up-outline',
};

const covers = [
    { back: '#1B2A40', top: '#465E7E', bottom: LOGO_INK, label: '#F2F7FF' },
    { back: '#8CA9CD', top: '#E2EFFD', bottom: '#C2D7F0', label: '#243951' },
    { back: '#4B6485', top: '#91AECE', bottom: '#7594BA', label: '#0B1B31' },
    { back: '#98A7BC', top: '#EDF1F7', bottom: '#CFD9E7', label: '#263952' },
];

function Folder({ topic, position, onPress }: { topic: CreatorTopic; position: number; onPress: () => void }) {
    const p = usePalette();
    const [active, setActive] = useState(false);
    const tone = covers[position % covers.length];
    const name = topic.category.replace(/_/g, ' ');
    return (
        <Pressable accessibilityRole="button"
            accessibilityLabel={`${name}, ${topic.count} ${topic.count === 1 ? 'clip' : 'clips'}`}
            onHoverIn={() => setActive(true)} onHoverOut={() => setActive(false)}
            onFocus={() => setActive(true)} onBlur={() => setActive(false)} onPress={onPress}
            style={({ pressed }) => [s.tile, { opacity: pressed ? 0.78 : 1 }]}>
            <View aria-hidden style={s.folder}>
                <View style={[s.tab, { backgroundColor: tone.back }]} />
                <View style={[s.back, { backgroundColor: tone.back }]} />
                <View style={[s.leaf, { backgroundColor: '#BDD0E8', transform: [{ rotate: '4deg' }] }]} />
                <View style={[s.leaf, { backgroundColor: '#FFFFFF', top: active ? 3 : 8, transform: [{ rotate: '-4deg' }] }]} />
                <LinearGradient colors={[tone.top, tone.bottom]} start={{ x: 0.3, y: 0 }} end={{ x: 0.6, y: 1 }} style={s.cover}>
                    <Ionicons name={icons[topic.category.toLowerCase()] || 'film-outline'} color={tone.label} size={19} />
                    <Text numberOfLines={1} style={[s.count, { color: tone.label }]}>{formatActivity(topic.count)}</Text>
                </LinearGradient>
            </View>
            <Text numberOfLines={1} style={[s.label, { color: p.text }]}>{name}</Text>
        </Pressable>
    );
}

export function CreatorActivityCard({ userId, topics, compact, loading, error, onPress, onCreate, onRetry }: Props) {
    const p = usePalette();
    const nav = navigationColors(p.isDark);
    const [browser, setBrowser] = useState<CreatorTopic | 'all' | null>(null);
    const more = topics.length > 4;
    const visible = topics.slice(0, more ? 3 : 4);
    return (
        <View testID="creator-activity" style={[s.panel, compact && s.mobile]}>
            <View style={s.heading}>
                <Text accessibilityRole="header" style={[s.title, { color: p.text }]}>Your topics</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Open private analytics" onPress={onPress}
                    style={({ pressed }) => [s.analytics, { opacity: pressed ? 0.6 : 1 }]}>
                    <Feather name="bar-chart-2" size={15} color={nav.ink} />
                    <Text style={[s.linkLabel, { color: nav.ink }]}>Analytics</Text>
                    <Feather name="arrow-up-right" size={13} color={nav.ink} />
                </Pressable>
            </View>
            {loading ? <View style={s.loading}><ActivityIndicator color={nav.ink} /></View> : !topics.length ? (
                <Pressable accessibilityRole="button" onPress={error ? onRetry : onCreate}
                    style={({ pressed }) => [s.empty, { backgroundColor: nav.selection, opacity: pressed ? 0.7 : 1 }]}>
                    <Feather name={error ? 'refresh-cw' : 'plus'} size={18} color={nav.ink} />
                    <Text style={[s.linkLabel, { flex: 1, color: nav.ink }]}>{error ? 'Reload topics' : 'Publish a clip to start a topic'}</Text>
                    <Feather name="arrow-right" color={nav.ink} size={16} />
                </Pressable>
            ) : (
                <View style={s.shelf}>
                    {visible.map((topic, i) => (
                        <Folder key={topic.category} topic={topic} position={i} onPress={() => setBrowser(topic)} />
                    ))}
                    {more && (
                        <Pressable accessibilityRole="button" accessibilityLabel={`Browse all ${topics.length} topics`}
                            onPress={() => setBrowser('all')} style={({ pressed }) => [s.tile, { opacity: pressed ? 0.7 : 1 }]}>
                            <View style={s.folder}>
                                <View style={[s.all, { backgroundColor: nav.selection }]}>
                                    <View style={s.mosaic}>
                                        {[LOGO_INK, '#799ABC', '#93ADCE', p.isDark ? LOGO_ICE : '#476283'].map((color, i) =>
                                            <View key={i} style={[s.square, { backgroundColor: p.isDark && !i ? '#B1C7E3' : color }]} />
                                        )}
                                    </View>
                                </View>
                            </View>
                            <Text numberOfLines={1} style={[s.label, { color: p.text }]}>All topics</Text>
                        </Pressable>
                    )}
                </View>
            )}
            {browser && <TopicBrowser topics={topics} initial={browser} userId={userId} onClose={() => setBrowser(null)} />}
        </View>
    );
}

const s = StyleSheet.create({
    panel: { width: 332, maxWidth: '100%', gap: 3 },
    mobile: { width: '100%', maxWidth: 408, marginTop: 10, marginBottom: 4, alignSelf: 'center' },
    heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 },
    title: { fontSize: 16, fontFamily: 'Outfit_600SemiBold', letterSpacing: -0.25 },
    analytics: { flexDirection: 'row', gap: 5, alignItems: 'center', minHeight: 40, paddingHorizontal: 3 },
    linkLabel: { fontFamily: 'Outfit_500Medium', fontSize: 13 },
    shelf: { flexDirection: 'row', gap: 9 },
    tile: { flex: 1, maxWidth: 96, minWidth: 0, alignItems: 'center', gap: 7, paddingBottom: 3 },
    folder: { width: '96%', maxWidth: 80, aspectRatio: 1.28 },
    tab: { position: 'absolute', top: 0, left: 0, width: '48%', height: '35%', borderTopLeftRadius: 7, borderTopRightRadius: 9 },
    back: { position: 'absolute', top: '10%', bottom: 0, left: 0, right: 0, borderRadius: 8, borderTopLeftRadius: 2 },
    leaf: { position: 'absolute', top: 8, left: '8%', width: '84%', height: '63%', borderRadius: 4 },
    cover: { position: 'absolute', top: '24%', bottom: 0, left: 0, right: 0, borderRadius: 8, borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.52)', paddingHorizontal: '10%', paddingBottom: '9%', flexDirection: 'row',
        alignItems: 'flex-end', justifyContent: 'space-between', shadowColor: '#12283E', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
    count: { fontSize: 12, flexShrink: 1, fontVariant: ['tabular-nums'], fontFamily: 'SpaceGrotesk_500Medium', lineHeight: 18 },
    label: { fontFamily: 'Outfit_500Medium', fontSize: 12.5, maxWidth: '100%', textAlign: 'center' },
    all: { position: 'absolute', top: '8%', bottom: 0, left: 0, right: 0, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    mosaic: { width: 25, height: 25, flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
    square: { width: 11, height: 11, borderRadius: 3 },
    loading: { minHeight: 80, alignItems: 'center', justifyContent: 'center' },
    empty: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, gap: 10, padding: 15, minHeight: 56 },
});
