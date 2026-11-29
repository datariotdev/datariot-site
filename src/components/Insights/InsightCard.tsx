import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { CATEGORY_LABELS, readMinutes, type Insight } from '@lib/insights';
import { InsightCover } from './InsightCover';
import { useInsightColors } from './insightTheme';

export function InsightCard({ insight, wide }: { insight: Insight; wide: boolean }) {
    const c = useInsightColors();
    const router = useRouter();
    return (
        <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${insight.title}. ${CATEGORY_LABELS[insight.category]}, ${readMinutes(insight)} minute read`}
            onPress={() => router.push({ pathname: '/insights/[slug]', params: { slug: insight.slug } })}
            style={({ pressed }) => [
                styles.card, wide && styles.cardWide,
                { backgroundColor: c.card, borderColor: c.line },
                pressed && styles.pressed,
            ]}
        >
            <View style={styles.cover}>
                <InsightCover insight={insight} />
                <Text style={styles.coverLabel}>{CATEGORY_LABELS[insight.category]}</Text>
            </View>
            <View style={styles.copy}>
                <Text style={[styles.title, { color: c.text }]}>{insight.title}</Text>
                <Text numberOfLines={3} style={[styles.dek, { color: c.muted }]}>{insight.dek}</Text>
                <View style={[styles.meta, { borderColor: c.line }]}>
                    <Ionicons name="time-outline" size={14} color={c.muted} />
                    <Text style={[styles.metaText, { color: c.muted }]}>{readMinutes(insight)} min</Text>
                    <Ionicons name="document-text-outline" size={14} color={c.muted} style={styles.metaGap} />
                    <Text style={[styles.metaText, { color: c.muted }]}>{insight.sources.length} sources</Text>
                    <Ionicons name="arrow-forward" size={16} color={c.accent} style={styles.arrow} />
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: { borderWidth: 1, borderRadius: 20, overflow: 'hidden' },
    cardWide: { flexBasis: '48%', flexGrow: 1, maxWidth: '49%', minWidth: 0 },
    pressed: { opacity: 0.8 },
    cover: { height: 132, justifyContent: 'flex-end', padding: 14 },
    coverLabel: { color: '#D6E4F7', fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: 0.6, textTransform: 'uppercase' },
    copy: { padding: 16, paddingTop: 14, gap: 7, flex: 1 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 21, lineHeight: 25, letterSpacing: -0.4 },
    dek: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
    meta: { marginTop: 'auto', paddingTop: 10, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
    metaText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
    metaGap: { marginLeft: 8 },
    arrow: { marginLeft: 'auto' },
});
