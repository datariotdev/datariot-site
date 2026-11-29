import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { InsightFigure } from '@lib/insights';
import { useInsightColors } from './insightTheme';

const BAR = 18;

/**
 * Single-series figures. Bars start at zero, the story's bar takes the strong step of the
 * accent, every value is printed at the bar's tip, and the accessible label carries the
 * full data so nothing depends on seeing the marks.
 */
export function InsightFigureView({ figure, citations }: { figure: InsightFigure; citations: React.ReactNode }) {
    const c = useInsightColors();
    const summary = figure.type === 'bars'
        ? figure.bars.map(bar => `${bar.label}: ${bar.display}`).join('; ')
        : figure.rows.map(row => `${row.label}: ${row.text}`).join('; ');

    return (
        <View style={[styles.frame, { backgroundColor: c.surface, borderColor: c.line }]}>
            <View style={styles.head}>
                <Text style={[styles.title, { color: c.text }]}>{figure.title}</Text>
                <Text style={[styles.caption, { color: c.muted }]}>{figure.caption}</Text>
            </View>
            <View accessible accessibilityRole="image" accessibilityLabel={`${figure.title}. ${summary}`} style={styles.plot}>
                {figure.type === 'bars' ? <Bars figure={figure} /> : <Signal figure={figure} />}
            </View>
            <Text style={[styles.note, { color: c.muted, borderColor: c.line }]}>
                {figure.note} <Text style={{ color: c.muted }}>Source </Text>{citations}
            </Text>
        </View>
    );
}

function Bars({ figure }: { figure: Extract<InsightFigure, { type: 'bars' }> }) {
    const c = useInsightColors();
    const max = Math.max(...figure.bars.map(bar => bar.value)) * 1.12;
    return (
        <View style={styles.bars}>
            {figure.bars.map(bar => (
                <View key={bar.label} style={styles.barRow}>
                    <Text style={[styles.barLabel, { color: c.text }, bar.highlight && styles.barLabelStrong]}>{bar.label}</Text>
                    <View style={styles.barLine}>
                        <View style={[styles.bar, {
                            width: `${(bar.value / max) * 82}%`,
                            backgroundColor: bar.highlight ? c.markStrong : c.markSoft,
                        }]} />
                        <Text style={[styles.value, { color: c.text }, bar.highlight && styles.valueStrong]}>{bar.display}</Text>
                    </View>
                </View>
            ))}
        </View>
    );
}

function Signal({ figure }: { figure: Extract<InsightFigure, { type: 'signal' }> }) {
    const c = useInsightColors();
    return (
        <View style={styles.signals}>
            {figure.rows.map((row, index) => (
                <View key={row.label} style={[styles.signalRow, index > 0 && { borderTopWidth: 1, borderColor: c.line }]}>
                    <View style={[styles.trace, { backgroundColor: c.track }]}>
                        <View style={[styles.traceBase, { backgroundColor: c.markSoft }]} />
                        {row.direction !== 'flat' && (
                            <View style={[
                                styles.spike,
                                row.direction === 'up' ? styles.spikeUp : styles.spikeDown,
                                { backgroundColor: c.markStrong },
                            ]} />
                        )}
                    </View>
                    <View style={styles.signalCopy}>
                        <Text style={[styles.barLabel, styles.barLabelStrong, { color: c.text }]}>{row.label}</Text>
                        <Text style={[styles.caption, { color: c.muted }]}>{row.text}</Text>
                    </View>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    frame: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 14, marginVertical: 6 },
    head: { gap: 3 },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 18, lineHeight: 23, letterSpacing: -0.2 },
    caption: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    plot: { gap: 10 },
    bars: { gap: 12, paddingLeft: 2 },
    barRow: { gap: 5 },
    barLabel: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 16 },
    barLabelStrong: { fontFamily: 'Inter_600SemiBold' },
    barLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    bar: { height: BAR, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
    value: { fontFamily: 'Inter_500Medium', fontSize: 13, fontVariant: ['tabular-nums'] },
    valueStrong: { fontFamily: 'Inter_600SemiBold' },
    signals: { gap: 0 },
    signalRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
    trace: { width: 72, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    traceBase: { position: 'absolute', left: 8, right: 8, height: 2, borderRadius: 1, top: 21 },
    spike: { position: 'absolute', width: 8, left: 32 },
    spikeUp: { height: 16, top: 6, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
    spikeDown: { height: 14, top: 23, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
    signalCopy: { flex: 1, minWidth: 0, gap: 2 },
    note: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, borderTopWidth: 1, paddingTop: 10 },
});
