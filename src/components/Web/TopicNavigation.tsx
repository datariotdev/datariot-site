import { navigationColors } from '../Navigation/navigationColors';
import React, { useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { usePalette } from '../../design-system/palette';
import { SIDEBAR_TOPICS, resolveFeedTopic } from '../../lib/constants/sidebarTopics';

const icons = { engineering: 'layers', education: 'book-open', ai: 'cpu', debate: 'message-circle' } as const;

export function TopicNavigation({ compact }: { compact: boolean }) {
    const p = usePalette();
    const router = useRouter();
    const path = usePathname();
    const { topic, section } = useGlobalSearchParams<{ topic?: string | string[]; section?: string | string[] }>();
    const current = (path === '/' || path === '/index') && section !== 'circle' && section !== 'arena' ? resolveFeedTopic(topic) : null;
    const [hovered, setHovered] = useState<string | null>(null);
    const [focused, setFocused] = useState<string | null>(null);
    const { ink, selection } = navigationColors(p.isDark);
    return <View style={s.group}>
        {!compact && <View style={s.heading}>
            <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 12 }}>Topics</Text>
            <Pressable accessibilityRole="link" accessibilityLabel={current ? 'Clear topic filter' : 'Browse all topics'} onPress={() => router.push(current ? '/' : '/insights')}
                style={({ pressed }) => [s.browse, { opacity: pressed ? 0.65 : 1 }]}>
                <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 10 }}>{current ? 'Clear' : 'Browse'}</Text>
                <Feather name={current ? 'x' : 'arrow-up-right'} size={11} color={p.sub} />
            </Pressable>
        </View>}
        <View style={s.list}>
            {SIDEBAR_TOPICS.map(item => {
                const selected = current === item.key;
                const active = hovered === item.key || focused === item.key;
                return <Pressable key={item.key} accessibilityRole="link" accessibilityLabel={`Explore ${item.label}${selected ? ', selected. Activate to clear filter' : ''}`}
                    aria-current={selected ? 'page' : undefined} testID="topic-link"
                    onPress={() => router.push(selected ? '/' : { pathname: '/', params: { topic: item.key } })}
                    onHoverIn={() => setHovered(item.key)} onHoverOut={() => setHovered(null)} onFocus={() => setFocused(item.key)} onBlur={() => setFocused(null)}
                    style={({ pressed }) => [s.topic, compact && s.compact, { backgroundColor: selected ? selection : active ? p.cardHigh : 'transparent', opacity: pressed ? 0.7 : 1 }]}>
                    {selected && <View pointerEvents="none" style={[s.marker, { backgroundColor: ink }]} />}
                    <View style={s.icon}><Feather name={icons[item.artwork]} size={19} color={selected ? ink : p.sub} /></View>
                    {!compact && <>
                        <Text numberOfLines={1} style={{ flex: 1, color: selected ? ink : p.text, fontFamily: selected ? p.fonts.semibold : p.fonts.medium, fontSize: 12, letterSpacing: -0.15 }}>{item.label}</Text>
                        <View style={{ opacity: selected || active ? 1 : 0 }}><Feather name={selected ? 'check' : 'arrow-right'} size={13} color={ink} /></View>
                    </>}
                </Pressable>;
            })}
        </View>
    </View>;
}
const s = StyleSheet.create({
    group: { paddingVertical: 6 },
    heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, marginBottom: 5 },
    browse: { flexDirection: 'row', alignItems: 'center', gap: 3, minHeight: 30 },
    list: { gap: 3 },
    topic: { minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 11 },
    icon: { width: 23, alignItems: 'center', justifyContent: 'center' },
    marker: { position: 'absolute', left: 0, top: 13, bottom: 13, width: 2, borderRadius: 1 },
    compact: { justifyContent: 'center', paddingHorizontal: 0 },
});
