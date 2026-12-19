import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';

const TECH = 'SpaceGrotesk_500Medium';
const TICKS = 41;

export function balanceVerdict(forShare: number) {
    const lead = Math.round(forShare - 50);
    if (Math.abs(lead) < 6) return 'TOO CLOSE TO CALL';
    return lead > 0 ? `LEANS FOR +${lead}` : `LEANS AGAINST +${-lead}`;
}

/** An instrument-style scale: a row of ticks with a needle where the argument currently stands. */
export function BalanceMeter({ forShare, forLabel = 'FOR', againstLabel = 'AGAINST', caption, compact }: {
    /** null draws an idle scale with no needle, for a debate nobody has argued yet. */
    forShare: number | null; forLabel?: string; againstLabel?: string; caption?: string; compact?: boolean;
}) {
    const p = usePalette();
    const ink = navigationColors(p.isDark).ink;
    const idle = forShare === null;
    const share = idle ? 50 : Math.max(0, Math.min(100, Math.round(forShare)));
    const filled = idle ? -1 : Math.round((share / 100) * (TICKS - 1));
    return (
        <View style={{ gap: compact ? 6 : 8 }}>
            {idle
                ? <Text style={[styles.meta, { color: p.faint }]}>{caption ?? 'NO ARGUMENTS YET'}</Text>
                : <View style={styles.row}>
                    <Text style={[styles.meta, { color: ink }]}>{forLabel} {share}</Text>
                    <Text style={[styles.meta, { color: p.faint }]}>{caption ?? balanceVerdict(share)}</Text>
                    <Text style={[styles.meta, { color: p.sub }]}>{100 - share} {againstLabel}</Text>
                </View>}
            <View style={{ height: compact ? 16 : 20, justifyContent: 'flex-end' }}>
                <View style={styles.ticks}>
                    {Array.from({ length: TICKS }, (_, i) => {
                        const major = i % 10 === 0;
                        const mid = i % 5 === 0;
                        return <View key={i} style={{
                            width: major ? 2 : 1.5,
                            height: (major ? 12 : mid ? 9 : 6) * (compact ? 0.8 : 1),
                            backgroundColor: i <= filled ? ink : idle && mid ? p.faint : p.soft,
                            opacity: i <= filled || major ? 1 : 0.9,
                        }} />;
                    })}
                </View>
                {!idle && <View pointerEvents="none" style={[styles.needle, { left: `${share}%` }]}>
                    <View style={[styles.cap, { backgroundColor: p.text }]} />
                    <View style={[styles.stem, { backgroundColor: p.text, height: compact ? 14 : 18 }]} />
                </View>}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
    meta: { fontFamily: TECH, fontSize: 11, letterSpacing: 0.9 },
    ticks: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    needle: { position: 'absolute', bottom: -3, width: 8, marginLeft: -4, alignItems: 'center' },
    cap: { width: 6, height: 6, transform: [{ rotate: '45deg' }], marginBottom: -3 },
    stem: { width: 2 },
});
