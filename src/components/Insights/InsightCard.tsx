import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OrvelisMark } from '@components/UI/OrvelisMark';
import { TechIcon } from '@components/UI/TechIcon';
import { CATEGORY_LABELS, readMinutes, type Insight } from '@lib/insights';
import { InsightDataCover } from './InsightDataCover';
import { ICE, INK, useInsightColors } from './insightTheme';

/** White cards sit on the page with a soft shadow, never an outline. */
export const coverLift = { boxShadow: '0 1px 2px rgba(7,8,12,0.06), 0 10px 28px rgba(7,8,12,0.07)' } as const;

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
                <View style={[styles.cover, !c.isDark && coverLift]}>
                    <InsightDataCover insight={insight} />
                    <View style={[styles.readTag, { backgroundColor: c.chip }]}>
                        <TechIcon name="history" size={13} color={c.text} strokeWidth={1.7} />
                        <Text style={[styles.readTagText, { color: c.text }]}>{readMinutes(insight)} min read</Text>
                    </View>
                </View>
                <View style={styles.details}>
                    <Text style={[styles.title, { color: c.text }]}>{insight.title}</Text>
                    <Text numberOfLines={1} style={[styles.meta, { color: c.muted }]}>
                        {CATEGORY_LABELS[insight.category]} · {insight.sources.length} sources
                    </Text>
                    <Text numberOfLines={2} style={[styles.dek, { color: c.muted }]}>{insight.dek}</Text>
                </View>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Discuss ${insight.title} with Orvelis`}
                onPress={() => router.push({ pathname: '/ai', params: { insight: insight.slug } })}
                style={({ pressed }) => [styles.orvelis, pressed && styles.pressed]}>
                <View style={styles.orvelisChip}>
                    <OrvelisMark size={13} color={INK} />
                </View>
                <Text style={[styles.orvelisLabel, { color: c.text }]}>Discuss with Orvelis</Text>
                <TechIcon name="go" size={16} color={c.text} strokeWidth={1.7} />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    cell: { paddingHorizontal: 9, marginBottom: 18 },
    pressed: { opacity: 0.8 },
    cover: { aspectRatio: 16 / 9, borderRadius: 18, overflow: 'hidden' },
    readTag: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 5,
        borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
    readTagText: { fontFamily: 'Inter_500Medium', fontSize: 11 },
    details: { paddingTop: 11, paddingHorizontal: 1, gap: 5 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 18, lineHeight: 23, letterSpacing: -0.25 },
    meta: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    dek: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
    orvelis: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 10, paddingHorizontal: 1 },
    orvelisChip: { width: 24, height: 24, borderRadius: 12, backgroundColor: ICE, alignItems: 'center', justifyContent: 'center' },
    orvelisLabel: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12.5 },
});

/** The phone layout: a small poster beside the headline, so the list reads like a contents page. */
export function InsightRow({ insight }: { insight: Insight }) {
    const c = useInsightColors();
    const router = useRouter();
    return (
        <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${insight.title}. ${CATEGORY_LABELS[insight.category]}, ${readMinutes(insight)} minute read`}
            onPress={() => router.push({ pathname: '/insights/[slug]', params: { slug: insight.slug } })}
            style={({ pressed }) => [rowStyles.row, pressed && styles.pressed]}
        >
            <View style={[rowStyles.thumb, !c.isDark && coverLift]}>
                <InsightDataCover insight={insight} size="mini" />
            </View>
            <View style={rowStyles.text}>
                <Text style={[rowStyles.kicker, { color: c.sub }]}>{CATEGORY_LABELS[insight.category]}</Text>
                <Text numberOfLines={3} style={[rowStyles.title, { color: c.text }]}>{insight.title}</Text>
                <Text style={[rowStyles.meta, { color: c.muted }]}>{readMinutes(insight)} min read · {insight.sources.length} sources</Text>
            </View>
        </Pressable>
    );
}

const rowStyles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9 },
    thumb: { width: 108, height: 108, borderRadius: 16, overflow: 'hidden' },
    text: { flex: 1, minWidth: 0, gap: 4 },
    kicker: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5, letterSpacing: 0.2 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 18, lineHeight: 22, letterSpacing: -0.3 },
    meta: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16, marginTop: 2 },
});
