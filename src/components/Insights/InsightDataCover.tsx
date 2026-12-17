import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Insight, InsightFigure } from '@lib/insights';
import { useInsightColors } from './insightTheme';

/**
 * A poster made of the article's own evidence: its lead number and its figure, in the
 * platform's two colours: the logo's ice and ink. No decoration the article doesn't back up.
 * `ice` is the everyday cover; `ink` is the brighter one the featured story wears.
 */
type Tone = 'ice' | 'ink';
const ICE = '#D9E4FF';
const INK = '#07080C';

export function posterColors(tone: Tone, isDark: boolean) {
    // The featured poster is the logo's ice in both themes, with ink type.
    // Bars never go solid black: on an ice ground the story's bar is white, the rest a faint wash.
    const onIce = { bar: '#FFFFFF', barSoft: 'rgba(7,8,12,0.1)' };
    if (tone === 'ink') return { bg: ICE, fg: INK, soft: 'rgba(7,8,12,0.28)', muted: 'rgba(7,8,12,0.66)', ...onIce };
    return isDark
        ? { bg: '#171A23', fg: ICE, soft: 'rgba(217,228,255,0.26)', muted: 'rgba(217,228,255,0.62)', bar: ICE, barSoft: 'rgba(217,228,255,0.2)' }
        : { bg: '#DAE6F7', fg: INK, soft: 'rgba(7,8,12,0.2)', muted: 'rgba(7,8,12,0.6)', ...onIce };
}

export const InsightDataCover = memo(({ insight, size = 'card', tone = 'ice' }: { insight: Insight; size?: 'card' | 'hero' | 'mini'; tone?: Tone }) => {
    const c = useInsightColors();
    const p = posterColors(tone, c.isDark);
    const lead = insight.stats[0];
    const hero = size === 'hero';
    if (size === 'mini') {
        const value = fitMini(lead.value);
        return (
            <View style={[StyleSheet.absoluteFill, styles.fieldMini, { backgroundColor: p.bg }]}>
                <Text numberOfLines={2} style={[styles.valueCard, styles.valueMini, { color: p.fg, fontSize: value, lineHeight: value * 1.05 }]}>{lead.value}</Text>
                <View style={styles.chartMini} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <Figure figure={insight.figure} hero={false} mini colors={p} />
                </View>
            </View>
        );
    }
    return (
        <View style={[StyleSheet.absoluteFill, styles.field, hero ? styles.fieldHero : styles.fieldCard, { backgroundColor: p.bg }]}>
            <View style={styles.lead}>
                <Text numberOfLines={1} style={[hero ? styles.valueHero : styles.valueCard, { color: p.fg, fontSize: fit(lead.value, hero), lineHeight: fit(lead.value, hero) * 1.08 }]}>{lead.value}</Text>
                <Text numberOfLines={hero ? 3 : 2} style={[hero ? styles.labelHero : styles.labelCard, { color: p.muted }]}>{lead.label}</Text>
            </View>
            <View style={[styles.chart, hero ? styles.chartHero : styles.chartCard]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Figure figure={insight.figure} hero={hero} colors={p} />
            </View>
            {hero && <Text numberOfLines={1} style={[styles.source, { color: p.muted }]}>{insight.figure.title}</Text>}
        </View>
    );
});
InsightDataCover.displayName = 'InsightDataCover';

const fitMini = (value: string) => (value.length <= 4 ? 30 : value.length <= 6 ? 24 : value.length <= 8 ? 19 : 17);

/** Long figures ("Up to 2 nights") step down a size instead of being cut off. */
const fit = (value: string, hero: boolean) => {
    const n = value.length;
    if (hero) return n <= 6 ? 76 : n <= 10 ? 54 : 40;
    return n <= 5 ? 38 : n <= 8 ? 27 : 22;
};

function Figure({ figure, hero, mini = false, colors }: { figure: InsightFigure; hero: boolean; mini?: boolean; colors: ReturnType<typeof posterColors> }) {
    const ink = colors.fg;
    const soft = colors.soft;
    const c = { muted: colors.muted };
    if (figure.type === 'signal') {
        // A schematic trace per situation: baseline, then a spike, a flat stretch or a dip.
        return <View style={styles.traces}>
            {(mini ? figure.rows.filter(row => row.direction !== 'flat').slice(0, 1) : figure.rows).map(row => {
                const strong = row.direction !== 'flat';
                const color = strong ? ink : soft;
                const offset = row.direction === 'up' ? -12 : row.direction === 'down' ? 9 : 0;
                return <View key={row.label} style={styles.traceRow}>
                    <View style={styles.trace}>
                        <View style={[styles.base, { backgroundColor: color }]} />
                        <View style={[styles.peak, { backgroundColor: color, transform: [{ translateY: offset }] }]} />
                        {offset !== 0 && <View style={[styles.riser, { backgroundColor: color, height: Math.abs(offset), top: offset < 0 ? 15 + offset : 15 }]} />}
                        {offset !== 0 && <View style={[styles.riser, styles.riserRight, { backgroundColor: color, height: Math.abs(offset), top: offset < 0 ? 15 + offset : 15 }]} />}
                        <View style={[styles.base, { backgroundColor: color }]} />
                    </View>
                    {hero && <Text numberOfLines={1} style={[styles.traceLabel, { color: c.muted }]}>{row.label}</Text>}
                </View>;
            })}
        </View>;
    }
    const max = Math.max(...figure.bars.map(bar => bar.value));
    const short = figure.bars.every(bar => bar.label.length <= 11);
    if (hero && !short) {
        return <View style={styles.rows}>
            {figure.bars.map(bar => <View key={bar.label} style={styles.hRow}>
                <Text numberOfLines={1} style={[styles.hLabel, { color: c.muted }]}>{bar.label}</Text>
                <View style={styles.hTrack}>
                    <View style={[styles.hBar, { width: `${(bar.value / max) * 82}%`, backgroundColor: bar.highlight ? colors.bar : colors.barSoft }]} />
                    <Text style={[styles.hValue, { color: bar.highlight ? ink : c.muted }]}>{bar.display}</Text>
                </View>
            </View>)}
        </View>;
    }
    // Columns always grow from zero so heights stay honest.
    return <View style={[styles.columns, { height: hero ? 132 : mini ? 30 : 64, gap: mini ? 3 : 6 }]}>
        {figure.bars.map(bar => <View key={bar.label} style={styles.column}>
            {hero && <Text style={[styles.colValue, { color: bar.highlight ? ink : c.muted }]}>{bar.display}</Text>}
            <View style={[styles.col, { height: `${(bar.value / max) * (hero ? 72 : 100)}%`, backgroundColor: bar.highlight ? colors.bar : colors.barSoft, borderRadius: hero ? 6 : 3 }]} />
            {hero && <Text numberOfLines={1} style={[styles.colLabel, { color: c.muted }]}>{bar.label.replace(/^(\d{4})–\d{4}$/, '$1')}</Text>}
        </View>)}
    </View>;
}

const styles = StyleSheet.create({
    field: { justifyContent: 'space-between' },
    fieldCard: { padding: 14 },
    fieldMini: { padding: 10, justifyContent: 'space-between' },
    valueMini: { maxWidth: '100%', letterSpacing: -0.6 },
    chartMini: { height: 30, justifyContent: 'flex-end' },
    fieldHero: { padding: 22, gap: 18 },
    lead: { gap: 4, maxWidth: '100%' },
    valueHero: { fontFamily: 'Outfit_800ExtraBold', fontSize: 58, lineHeight: 62, letterSpacing: -2.4 },
    valueCard: { fontFamily: 'Outfit_800ExtraBold', fontSize: 30, lineHeight: 34, letterSpacing: -1.1, maxWidth: '62%' },
    labelHero: { fontFamily: 'Inter_500Medium', fontSize: 12.5, lineHeight: 18, maxWidth: 300 },
    labelCard: { fontFamily: 'Inter_500Medium', fontSize: 11.5, lineHeight: 15, maxWidth: '58%' },
    chart: { justifyContent: 'flex-end' },
    chartHero: { flex: 1, minHeight: 120 },
    chartCard: { position: 'absolute', right: 14, bottom: 14, width: '34%', height: '52%' },
    source: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 15 },
    columns: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
    column: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 5, minWidth: 0 },
    col: { width: '100%' },
    colValue: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
    colLabel: { fontFamily: 'Inter_400Regular', fontSize: 9.5 },
    rows: { gap: 10 },
    hRow: { gap: 4 },
    hLabel: { fontFamily: 'Inter_400Regular', fontSize: 11 },
    hTrack: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    hBar: { height: 12, borderRadius: 4 },
    hValue: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
    traces: { gap: 10 },
    traceRow: { gap: 3 },
    trace: { flexDirection: 'row', alignItems: 'center', height: 30, position: 'relative' },
    base: { flex: 1, height: 2.5, borderRadius: 2 },
    peak: { flex: 0.5, height: 2.5, borderRadius: 2 },
    riser: { position: 'absolute', width: 2.5, left: '40%' },
    riserRight: { left: '60%' },
    traceLabel: { fontFamily: 'Inter_400Regular', fontSize: 10.5 },
});
