import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
    EVIDENCE_LABELS, INSIGHTS, citationOrder,
    type EvidenceLevel, type Insight,
} from '@lib/insights';
import { EVIDENCE_INK, useInsightColors } from './insightTheme';

const LEVELS: EvidenceLevel[] = ['established', 'hypothesis', 'opinion'];
const STRENGTH: Record<EvidenceLevel, number> = { established: 3, hypothesis: 2, opinion: 1 };
const SHORT: Record<EvidenceLevel, string> = { established: 'ESTABLISHED', hypothesis: 'HYPOTHESIS', opinion: 'OUR VIEW' };

interface Excerpt { level: EvidenceLevel; text: string; refs: number[]; insight: Insight }

/** The shortest real sentence at each level, so the specimen is the library itself, not copy about it. */
const EXCERPTS: Excerpt[] = LEVELS.flatMap(level => {
    let best: Excerpt | null = null;
    for (const insight of INSIGHTS) {
        const order = citationOrder(insight);
        for (const block of insight.body) {
            if (block.kind !== 'claim' || block.level !== level) continue;
            if (level !== 'opinion' && !block.cite?.length) continue;
            if (best && block.text.length >= best.text.length) continue;
            best = { level, text: block.text, refs: (block.cite ?? []).map(id => order.indexOf(id) + 1).filter(n => n > 0), insight };
        }
    }
    return best ? [best] : [];
});

const CLAIMS: Record<EvidenceLevel, number> = { established: 0, hypothesis: 0, opinion: 0 };
INSIGHTS.forEach(insight => insight.body.forEach(block => { if (block.kind === 'claim') CLAIMS[block.level] += 1; }));
const TOTAL_CLAIMS = LEVELS.reduce((sum, level) => sum + CLAIMS[level], 0);
const SOURCES = new Map(INSIGHTS.flatMap(insight => insight.sources).map(source => [source.url, source]));
const PEER_REVIEWED = [...SOURCES.values()].filter(source => source.kind !== 'report').length;

/** Three rising bars: how sure the science is, readable without colour. */
export function Confidence({ level, ink, empty }: { level: EvidenceLevel; ink: string; empty: string }) {
    return (
        <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {[0, 1, 2].map(i => (
                <View key={i} style={[styles.bar, { height: 6 + i * 4, backgroundColor: i < STRENGTH[level] ? ink : empty }]} />
            ))}
        </View>
    );
}

export function InsightLedger({ wide, featured }: { wide: boolean; featured: Insight }) {
    const c = useInsightColors();
    const router = useRouter();
    const ink = (level: EvidenceLevel) => EVIDENCE_INK[level][c.isDark ? 1 : 0];
    const mono = { color: c.muted };
    const question = featured.orvelisQuestions[0];

    const specimen = (
        <View style={[styles.specimen, wide && styles.flex]}>
            <View style={styles.head}>
                <Text style={[styles.key, mono]}>HOW WE WRITE</Text>
                <Text accessibilityRole="header" aria-level={2} style={[styles.title, wide && styles.titleWide, { color: c.text }]}>
                    Every sentence shows how sure we are.
                </Text>
            </View>
            {EXCERPTS.map(excerpt => (
                <Pressable key={excerpt.level} accessibilityRole="link"
                    accessibilityLabel={`${EVIDENCE_LABELS[excerpt.level].label}: ${excerpt.text} From ${excerpt.insight.title}`}
                    onPress={() => router.push({ pathname: '/insights/[slug]', params: { slug: excerpt.insight.slug } })}
                    style={({ hovered, pressed }: any) => [styles.excerpt, { borderTopColor: c.line }, (hovered || pressed) && { backgroundColor: c.quiet }]}>
                    <View style={styles.excerptHead}>
                        <Confidence level={excerpt.level} ink={ink(excerpt.level)} empty={c.line} />
                        <Text style={[styles.key, { color: ink(excerpt.level) }]}>{SHORT[excerpt.level]}</Text>
                        {wide && <Text numberOfLines={1} style={[styles.keyDetail, { color: c.muted }]}>{EVIDENCE_LABELS[excerpt.level].description}</Text>}
                    </View>
                    <View style={[styles.quote, { borderLeftColor: ink(excerpt.level) }]}>
                        <Text style={[styles.quoteText, { color: c.text }]}>
                            {excerpt.text}
                            {excerpt.refs.length > 0 && <Text style={[styles.ref, { color: ink(excerpt.level) }]}>{` [${excerpt.refs.join(', ')}]`}</Text>}
                        </Text>
                        <Text numberOfLines={1} style={[styles.from, { color: c.muted }]}>FROM · {excerpt.insight.title.toUpperCase()}</Text>
                    </View>
                </Pressable>
            ))}
        </View>
    );

    const ledger = (
        <View style={[styles.ledger, wide && [styles.ledgerWide, { borderLeftColor: c.line }], !wide && { borderTopColor: c.line, borderTopWidth: 1 }]}>
            <Text style={[styles.key, mono]}>THE LEDGER</Text>
            <View style={styles.figures}>
                {[
                    [String(INSIGHTS.length).padStart(2, '0'), 'articles'],
                    [String(TOTAL_CLAIMS), 'labelled claims'],
                    [String(SOURCES.size), 'sources cited'],
                ].map(([value, label]) => (
                    <View key={label} style={styles.figure}>
                        <Text style={[styles.figureValue, { color: c.text }]}>{value}</Text>
                        <Text style={[styles.figureLabel, { color: c.muted }]}>{label}</Text>
                    </View>
                ))}
            </View>
            <View style={styles.split} accessibilityLabel={LEVELS.map(level => `${CLAIMS[level]} ${EVIDENCE_LABELS[level].label}`).join(', ')}>
                {LEVELS.map(level => (
                    <View key={level} style={[styles.segment, { flex: CLAIMS[level], backgroundColor: ink(level) }]} />
                ))}
            </View>
            <View style={styles.splitKey}>
                {LEVELS.map(level => (
                    <View key={level} style={styles.splitItem}>
                        <Confidence level={level} ink={ink(level)} empty={c.line} />
                        <Text style={[styles.splitCount, { color: c.text }]}>{CLAIMS[level]}</Text>
                        <Text style={[styles.splitLabel, { color: c.muted }]}>{SHORT[level]}</Text>
                    </View>
                ))}
            </View>
            <Text style={[styles.note, { color: c.muted }]}>
                {PEER_REVIEWED} of {SOURCES.size} sources are studies, reviews or consensus statements. Every number links its study, not another blog.
            </Text>
            {!!question && (
                <Pressable accessibilityRole="button" accessibilityLabel={`Ask Orvelis: ${question}`}
                    onPress={() => router.push({ pathname: '/ai', params: { insight: featured.slug, ask: question } })}
                    style={({ hovered, pressed }: any) => [styles.ask, wide && styles.askWide, { borderColor: c.line, backgroundColor: hovered || pressed ? c.quiet : 'transparent' }]}>
                    <Ionicons name="sparkles" size={15} color={c.accent} />
                    <View style={styles.flex}>
                        <Text style={[styles.key, { color: c.accent }]}>ASK ORVELIS</Text>
                        <Text numberOfLines={3} style={[styles.askText, { color: c.text }]}>“{question}”</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={16} color={c.text} />
                </Pressable>
            )}
        </View>
    );

    return (
        <View style={[styles.card, wide && styles.cardWide, { backgroundColor: c.surface, borderColor: c.line }]}>
            {specimen}
            {ledger}
        </View>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1, minWidth: 0 },
    card: { marginHorizontal: 16, borderRadius: 20, borderWidth: 1, overflow: 'hidden' },
    cardWide: { flexDirection: 'row' },
    specimen: { paddingTop: 20 },
    head: { paddingHorizontal: 18, gap: 8, paddingBottom: 16 },
    key: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 10.5, letterSpacing: 1.3 },
    keyDetail: { flex: 1, minWidth: 0, fontFamily: 'Inter_400Regular', fontSize: 11.5 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 26, lineHeight: 30, letterSpacing: -0.7 },
    titleWide: { fontSize: 32, lineHeight: 36, letterSpacing: -1.1, maxWidth: 520 },
    excerpt: { borderTopWidth: 1, paddingHorizontal: 18, paddingVertical: 15, gap: 10 },
    excerptHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 9 },
    bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 14 },
    bar: { width: 4, borderRadius: 1 },
    quote: { borderLeftWidth: 2, paddingLeft: 13, gap: 7 },
    quoteText: { fontFamily: 'Inter_500Medium', fontSize: 15, lineHeight: 23 },
    ref: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 12 },
    from: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 9.5, letterSpacing: 1 },
    ledger: { padding: 18, paddingTop: 20, gap: 16 },
    ledgerWide: { width: 340, borderLeftWidth: 1, paddingTop: 22 },
    figures: { flexDirection: 'row', gap: 18 },
    figure: { flex: 1, minWidth: 0, gap: 2 },
    figureValue: { fontFamily: 'Outfit_600SemiBold', fontSize: 34, lineHeight: 38, letterSpacing: -1.2 },
    figureLabel: { fontFamily: 'Inter_500Medium', fontSize: 11.5, lineHeight: 15 },
    split: { flexDirection: 'row', height: 10, gap: 3 },
    segment: { borderRadius: 2 },
    splitKey: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 8 },
    splitItem: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
    splitCount: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 13, lineHeight: 14 },
    splitLabel: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 9.5, letterSpacing: 1, lineHeight: 12 },
    note: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    ask: { flexDirection: 'row', alignItems: 'center', gap: 11, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 11 },
    askWide: { marginTop: 'auto' },
    askText: { fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 18, marginTop: 3 },
});
