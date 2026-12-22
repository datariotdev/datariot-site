import React, { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { usePalette } from '../../design-system/palette';
import { formatActivity } from '../../lib/utils/creatorActivity';
import { dateRange, scaleTicks, type Bar } from '../../lib/utils/creatorAnalytics';

type Props = {
    bars: Bar[]; months: boolean; height: number; label: string; empty: string;
    colors: { bar: string; quietBar: string; grid: string; text: string; ink: string };
    active: number | null; onActive: (index: number | null) => void;
};
const AXIS = 34;

/** Columns over time. Point at one, or slide a finger along them, to read its value. */
export function AnalyticsChart({ bars, months, height, label, empty, colors, active, onActive }: Props) {
    const p = usePalette();
    const plot = useRef<React.ComponentRef<typeof View>>(null);
    const left = useRef(0);
    const [width, setWidth] = useState(0);
    const most = Math.max(0, ...bars.map(bar => bar.value));
    const ticks = scaleTicks(most);
    const top = ticks[ticks.length - 1];
    const slot = width / Math.max(1, bars.length);
    const thick = Math.max(3, Math.min(34, slot * 0.66));
    // Dates stand under evenly spaced columns, counted back from the latest.
    const every = Math.max(1, Math.ceil((months ? 42 : 56) / Math.max(1, slot)));
    const slide = (event: GestureResponderEvent) => {
        const x = event.nativeEvent.touches[0]?.pageX;
        if (x === undefined || !slot) return;
        onActive(Math.max(0, Math.min(bars.length - 1, Math.floor((x - left.current) / slot))));
    };
    const name = (bar: Bar) => months ? new Date(`${bar.to}T00:00:00Z`).toLocaleDateString('en', { month: 'short', timeZone: 'UTC' }) : dateRange(bar.to, bar.to);

    return <View accessible accessibilityRole="image" accessibilityLabel={label}>
        <View style={{ height, marginRight: AXIS }}>
            {ticks.map(tick => <View key={tick} pointerEvents="none" style={[s.line, { right: -AXIS, bottom: (tick / top) * (height - 12) }]}>
                <View style={{ flex: 1, height: 1, backgroundColor: colors.grid }} />
                <Text style={[s.tick, { color: colors.text, fontFamily: p.fonts.regular }]}>{formatActivity(tick)}</Text>
            </View>)}
            <View ref={plot} style={s.plot} onLayout={event => setWidth(event.nativeEvent.layout.width)}
                onTouchStart={event => { event.persist?.(); plot.current?.measureInWindow(x => { left.current = x; slide(event); }); }} onTouchMove={slide}
                {...(Platform.OS === 'web' ? { onPointerLeave: () => onActive(null) } : null)}>
                {bars.map((bar, i) => <View key={bar.from} style={s.slot} {...(Platform.OS === 'web' ? { onPointerEnter: (event: any) => { if (event.nativeEvent.pointerType === 'mouse') onActive(i); } } : null)}>
                    {active === i && <View style={[s.guide, { backgroundColor: colors.grid }]} />}
                    <View style={[{ width: thick, height: bar.value ? Math.max(4, (bar.value / top) * (height - 12)) : 0, borderTopLeftRadius: Math.min(6, thick / 2), borderTopRightRadius: Math.min(6, thick / 2),
                        backgroundColor: active === null || active === i ? colors.bar : colors.quietBar }, grow]} />
                </View>)}
            </View>
            {!most && <View pointerEvents="none" style={s.empty}><Text style={{ color: colors.text, fontFamily: p.fonts.regular, fontSize: 15, textAlign: 'center' }}>{empty}</Text></View>}
        </View>
        <View style={{ height: 22, marginRight: AXIS }}>
            {width > 0 && bars.map((bar, i) => (bars.length - 1 - i) % every || (i + 0.5) * slot < 16 ? null : <Text key={bar.from} numberOfLines={1}
                style={[s.date, { left: (i + 0.5) * slot - 28, color: colors.text, fontFamily: p.fonts.regular }]}>{name(bar)}</Text>)}
        </View>
    </View>;
}

const grow = Platform.OS === 'web' ? { transitionProperty: 'height, background-color', transitionDuration: '260ms, 120ms', transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' } as object : null;
const s = StyleSheet.create({
    line: { position: 'absolute', left: 0, height: 0, flexDirection: 'row', alignItems: 'center' },
    tick: { width: AXIS, paddingLeft: 8, fontSize: 12, lineHeight: 14, fontVariant: ['tabular-nums'] },
    plot: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
    slot: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
    guide: { position: 'absolute', top: 0, bottom: 0, width: 1 },
    empty: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
    date: { position: 'absolute', top: 6, width: 56, textAlign: 'center', fontSize: 12, lineHeight: 16 },
});
