import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { OrvelisMark } from '@components/UI/OrvelisMark';
import { CATEGORY_LABELS, readMinutes, type Insight } from '@lib/insights';
import { InsightDataCover } from './InsightDataCover';
import { useInsightColors } from './insightTheme';

const ORVELIS_INK = '#587EB5';

/** Laid out like a clip in the feed grid: 16:9 cover, title, editorial byline, an Orvelis row. */
export function InsightCard({ insight, columns }: { insight: Insight; columns: number }) {
    const c = useInsightColors();
    const router = useRouter();
    const open = () => router.push({ pathname: '/insights/[slug]', params: { slug: insight.slug } });
    return (
        <View style={[styles.cell, { width: `${100 / columns}%` }]}>
            <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${insight.title}. ${CATEGORY_LABELS[insight.category]}, ${readMinutes(insight)} minute read`}
                onPress={open}
                style={({ pressed }) => pressed && styles.pressed}
            >
                <View style={[styles.cover, { backgroundColor: c.surface, borderColor: c.line }]}>
                    <InsightDataCover insight={insight} />
                    <View style={[styles.readTag, { backgroundColor: c.isDark ? 'rgba(14,16,23,0.86)' : 'rgba(255,255,255,0.9)', borderColor: c.line }]}>
                        <Ionicons name="time-outline" size={12} color={c.muted} />
                        <Text style={[styles.readTagText, { color: c.text }]}>{readMinutes(insight)} min read</Text>
                    </View>
                </View>
                <View style={styles.details}>
                    <Text style={[styles.title, { color: c.text }]}>{insight.title}</Text>
                    <Text numberOfLines={1} style={[styles.meta, { color: c.muted }]}>
                        Datariot Editorial · {CATEGORY_LABELS[insight.category]} · {insight.sources.length} sources
                    </Text>
                    <Text numberOfLines={2} style={[styles.dek, { color: c.muted }]}>{insight.dek}</Text>
                </View>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Discuss ${insight.title} with Orvelis`}
                onPress={() => router.push({ pathname: '/ai', params: { insight: insight.slug } })}
                style={({ pressed }) => [styles.orvelis, pressed && styles.pressed]}>
                <OrvelisMark size={15} color={ORVELIS_INK} />
                <Text style={styles.orvelisLabel}>Discuss with Orvelis</Text>
                <Ionicons name="arrow-forward" size={15} color={ORVELIS_INK} />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    cell: { paddingHorizontal: 9, marginBottom: 18 },
    pressed: { opacity: 0.8 },
    cover: { aspectRatio: 16 / 9, borderRadius: 15, borderWidth: 1, overflow: 'hidden' },
    readTag: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 5,
        borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
    readTagText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
    details: { paddingTop: 11, paddingHorizontal: 1, gap: 5 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 18, lineHeight: 23, letterSpacing: -0.25 },
    meta: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    dek: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
    orvelis: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 10, paddingHorizontal: 1 },
    orvelisLabel: { flex: 1, fontSize: 11, color: ORVELIS_INK },
});
