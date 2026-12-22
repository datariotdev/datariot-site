import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../../design-system/palette';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import { formatActivity, type ActivityVideo } from '../../lib/utils/creatorActivity';
import {
    clipRows, dateRange, formatWatch, METRICS, periodBars, PERIODS, periodStart, periodTotal, watching,
    type ClipMetric, type CreatorAnalytics, type Metric, type PeriodDays,
} from '../../lib/utils/creatorAnalytics';
import { AnalyticsChart } from './AnalyticsChart';

type Props = {
    onClose: () => void; videos: ActivityVideo[]; analytics: CreatorAnalytics | null; loading: boolean;
    onRetry: () => void; onVideo: (id: string) => void; onCreate: () => void;
};
const names: Record<Metric, readonly [string, string]> = {
    views: ['view', 'views'], likes: ['like', 'likes'], replies: ['reply', 'replies'], saves: ['save', 'saves'], followers: ['new follower', 'new followers'],
};
const titles: Record<Metric, string> = { views: 'Views', likes: 'Likes', replies: 'Replies', saves: 'Saves', followers: 'Followers' };
const columns: ClipMetric[] = ['views', 'likes', 'replies', 'saves'];
const FIRST_ROWS = 8;
const longDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
/** 157.4K does not fit a phone tile; 157K does. */
const short = (value: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: value >= 1000 ? 3 : undefined }).format(value);

export function ProfileActivity({ onClose, videos, analytics, loading, onRetry, onVideo, onCreate }: Props) {
    const p = usePalette();
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const compact = width < 760;
    const [period, setPeriod] = useState<PeriodDays>(28);
    const [picked, setPicked] = useState<Metric>();
    const [active, setActive] = useState<number | null>(null);
    const [showAll, setShowAll] = useState(false);

    const totals = useMemo(() => analytics && METRICS.map(key => ({ key, ...periodTotal(analytics, key, period) })), [analytics, period]);
    // Open on something worth reading: the first number that is not zero.
    const metric = picked ?? totals?.find(item => item.now > 0)?.key ?? 'views';
    const sort: ClipMetric = metric === 'followers' ? 'views' : metric;
    const bars = useMemo(() => analytics ? periodBars(analytics, metric, period) : [], [analytics, metric, period]);
    const rows = useMemo(() => analytics ? clipRows(analytics, videos, period, sort) : [], [analytics, videos, period, sort]);
    const seen = useMemo(() => analytics && watching(analytics, period), [analytics, period]);

    const ink = p.isDark ? '#E9F1FC' : LOGO_INK;
    const sub = p.isDark ? '#A3B6D1' : '#566681';
    const ground = p.isDark ? '#131C2B' : '#FFFFFF';
    const chosen = p.isDark ? '#2A3B57' : LOGO_ICE;
    const line = p.isDark ? '#26334A' : '#E3EBF6';
    const chart = { bar: p.isDark ? '#7FAEF5' : '#3F78D8', quietBar: p.isDark ? '#3C5682' : '#B5CDF1', grid: line, text: sub, ink };
    const months = period === 0;
    const count = (key: Metric, value: number) => `${value.toLocaleString('en')} ${names[key][value === 1 ? 0 : 1]}`;
    const span = months ? 'all time' : `last ${period} days`;
    const choosePeriod = (next: PeriodDays) => { setPeriod(next); setActive(null); };
    const chooseMetric = (next: Metric) => { setPicked(next); setActive(null); };

    const total = totals?.find(item => item.key === metric);
    const compared = !total || total.before === null ? '' : total.now === total.before ? `same as the ${period} days before`
        : `${Math.abs(total.now - total.before).toLocaleString('en')} ${total.now > total.before ? 'more' : 'fewer'} than the ${period} days before`;
    const bar = active === null ? undefined : bars[active];
    const reading = bar ? { value: count(metric, bar.value), when: dateRange(bar.from, bar.to, months) }
        : { value: count(metric, total?.now ?? 0), when: `${span[0].toUpperCase()}${span.slice(1)}${compared ? `, ${compared}` : ''}` };

    const periods = <View accessibilityRole="radiogroup" accessibilityLabel="Period" style={[s.periods, { backgroundColor: p.isDark ? '#1D293C' : '#EFF4FB' }]}>
        {PERIODS.map(item => <Pressable key={item.days} accessibilityRole="radio" accessibilityState={{ checked: period === item.days }} aria-checked={period === item.days} onPress={() => choosePeriod(item.days)}
            style={({ pressed }) => [s.period, compact && { flex: 1, paddingHorizontal: 4 }, period === item.days && { backgroundColor: p.isDark ? '#3A4F72' : '#FFFFFF', boxShadow: '0px 1px 4px rgba(40, 54, 76, 0.14)' }, pressed && s.pressed]}>
            <Text numberOfLines={1} style={{ color: period === item.days ? ink : sub, fontFamily: period === item.days ? p.fonts.semibold : p.fonts.medium, fontSize: 14 }}>{item.label}</Text>
        </Pressable>)}
    </View>;
    const close = <Pressable accessibilityRole="button" accessibilityLabel="Close analytics" onPress={onClose} style={({ pressed }) => [s.close, { backgroundColor: p.isDark ? '#1D293C' : '#EFF4FB' }, pressed && s.pressed]}>
        <Ionicons name="close" size={20} color={ink} />
    </Pressable>;
    const heading = (text: string) => <Text accessibilityRole="header" style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 }}>{text}</Text>;
    const message = (title: string, text: string, label: string, onPress: () => void) => <View style={s.message}>
        <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, textAlign: 'center' }}>{title}</Text>
        <Text style={{ color: sub, fontFamily: p.fonts.regular, fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: 6 }}>{text}</Text>
        <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.primary, { backgroundColor: ink }, pressed && s.pressed]}>
            <Text style={{ color: p.isDark ? LOGO_INK : '#FFFFFF', fontFamily: p.fonts.semibold, fontSize: 16 }}>{label}</Text>
        </Pressable>
    </View>;

    const report = analytics && totals && seen && <>
        <View accessibilityRole="tablist" accessibilityLabel="What the chart shows" style={[s.metrics, { marginTop: compact ? 14 : 20, gap: compact ? 2 : 8 }]}>
            {totals.map(({ key, now, before }) => {
                const on = metric === key, change = before === null ? null : now - before;
                return <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} onPress={() => chooseMetric(key)}
                    accessibilityLabel={`${count(key, now)}${change ? `, ${Math.abs(change)} ${change > 0 ? 'more' : 'fewer'} than before` : ''}`}
                    style={({ pressed }) => [s.metric, { paddingHorizontal: compact ? (width < 360 ? 4 : 8) : 16, paddingVertical: compact ? 10 : 14 }, on && { backgroundColor: chosen }, pressed && !on && s.pressed]}>
                    <Text numberOfLines={1} style={{ color: on ? ink : sub, fontFamily: p.fonts.medium, fontSize: compact ? (width < 360 ? 11 : 12.5) : 15, lineHeight: 20 }}>{titles[key]}</Text>
                    <View style={compact ? undefined : { flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                        <Text numberOfLines={1} style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: compact ? (short(now).length > 4 || width < 360 ? 19 : 23) : 34, lineHeight: compact ? 30 : 42, letterSpacing: compact ? -0.5 : -1.2 }}>{short(now)}</Text>
                        {!months && <Text numberOfLines={1} style={{ color: change && change > 0 ? (p.isDark ? '#9CC2FA' : '#2459AE') : sub, fontFamily: p.fonts.medium, fontSize: compact ? 12 : 14, lineHeight: 17 }}>
                            {change ? `${change > 0 ? '+' : '−'}${formatActivity(Math.abs(change))}` : change === 0 && now ? 'same' : ' '}</Text>}
                    </View>
                </Pressable>;
            })}
        </View>

        <View style={{ marginTop: compact ? 18 : 24, marginBottom: 14, minHeight: 46 }}>
            <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 }}>{reading.value}</Text>
            <Text numberOfLines={1} style={{ color: sub, fontFamily: p.fonts.regular, fontSize: 14, lineHeight: 20 }}>{reading.when}</Text>
        </View>
        <AnalyticsChart bars={bars} months={months} height={compact ? 168 : 220} colors={chart} active={active} onActive={setActive}
            empty={`No ${names[metric][1]} in this period`} label={`${titles[metric]} over time. ${count(metric, total?.now ?? 0)}, ${span}.`} />

        <View style={compact ? { gap: 30, marginTop: 30 } : { flexDirection: 'row-reverse', gap: 48, marginTop: 36 }}>
            <View style={compact ? undefined : { width: 270 }}>
                {heading('How people watch')}
                <View style={{ marginTop: 6 }}>
                    {([['Shown in the feed', seen.shown.toLocaleString('en')], ['Started watching', seen.views.toLocaleString('en')], ['Watched to the end', seen.finishedShare === null ? '–' : `${Math.round(seen.finishedShare * 100)}%`],
                        ['Average watch', seen.averageMs === null ? '–' : formatWatch(seen.averageMs)], ['Total watch time', formatWatch(seen.watchMs)]] as const).map(([label, value]) =>
                        <View key={label} style={[s.fact, { borderBottomColor: line }]}>
                            <Text style={{ flex: 1, color: sub, fontFamily: p.fonts.regular, fontSize: 15, lineHeight: 21 }}>{label}</Text>
                            <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 15, lineHeight: 21, fontVariant: ['tabular-nums'] }}>{value}</Text>
                        </View>)}
                </View>
                <Text style={{ color: sub, fontFamily: p.fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 12 }}>
                    {analytics.viewsSince ? `Views count signed-in people since ${longDate(analytics.viewsSince)}` : 'Views count signed-in people'}{analytics.guestsSince ? ` and guests since ${longDate(analytics.guestsSince)}` : ''}, but not you while you are signed in. Likes, replies and saves include your own.
                </Text>
            </View>
            <View style={{ flex: compact ? undefined : 1, minWidth: 0 }}>
                {heading('Clips')}
                <View style={[s.row, { minHeight: 44, borderBottomColor: line }]}>
                    <Text style={{ flex: 1, color: sub, fontFamily: p.fonts.regular, fontSize: 13 }}>{months ? 'All time' : dateRange(periodStart(analytics, period), analytics.today)}</Text>
                    {columns.map(key => <Pressable key={key} accessibilityRole="button" accessibilityLabel={`Sort by ${key}`} onPress={() => chooseMetric(key)} style={({ pressed }) => [s.cell, { width: compact ? 47 : 66 }, pressed && s.pressed]}>
                        <Text numberOfLines={1} style={{ color: sort === key ? ink : sub, fontFamily: sort === key ? p.fonts.semibold : p.fonts.regular, fontSize: 13 }}>{titles[key]}</Text>
                    </Pressable>)}
                </View>
                {(showAll ? rows : rows.slice(0, FIRST_ROWS)).map(row => <Pressable key={row.id} accessibilityRole="button" onPress={() => onVideo(row.id)}
                    accessibilityLabel={`${row.title}, ${columns.map(key => count(key, row[key])).join(', ')}. Watch`}
                    style={(({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.row, { borderBottomColor: line }, (pressed || hovered) && { backgroundColor: p.isDark ? '#1A2538' : '#F5F9FE' }]) as never}>
                    <View style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                        <Text numberOfLines={compact ? 2 : 1} style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 15, lineHeight: 20 }}>{row.title}</Text>
                        {!!row.createdAt && <Text style={{ color: sub, fontFamily: p.fonts.regular, fontSize: 13, lineHeight: 18 }}>{new Date(row.createdAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>}
                    </View>
                    {columns.map(key => <Text key={key} numberOfLines={1} style={[s.number, { width: compact ? 47 : 66, color: row[key] ? ink : sub, fontFamily: row[key] && sort === key ? p.fonts.semibold : p.fonts.regular }]}>{formatActivity(row[key])}</Text>)}
                </Pressable>)}
                {rows.length > FIRST_ROWS && <Pressable accessibilityRole="button" onPress={() => setShowAll(!showAll)} style={({ pressed }) => [s.more, pressed && s.pressed]}>
                    <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 15 }}>{showAll ? 'Show fewer' : `Show all ${rows.length.toLocaleString('en')} clips`}</Text>
                </Pressable>}
            </View>
        </View>
    </>;

    return <Modal visible transparent animationType={compact ? 'slide' : 'fade'} onRequestClose={onClose}>
        <View style={[s.stage, !compact && { padding: 24 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close analytics" onPress={onClose} style={StyleSheet.absoluteFill} />
            <View accessibilityViewIsModal style={[{ width: '100%', maxWidth: compact ? undefined : 1000, height: compact ? '100%' : Math.min(860, height - 48), backgroundColor: ground, overflow: 'hidden' }, !compact && s.dialog]}>
                <View style={[s.header, { paddingTop: compact ? insets.top + 10 : 22, paddingHorizontal: compact ? 16 : 32 }]}>
                    <Text accessibilityRole="header" style={{ flex: 1, color: ink, fontFamily: p.fonts.semibold, fontSize: compact ? 22 : 26, lineHeight: 34, letterSpacing: -0.6 }}>Video analytics</Text>
                    {!compact && !!report && videos.length > 0 && periods}
                    {close}
                </View>
                <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: compact ? 16 : 32, paddingBottom: insets.bottom + 24 }}>
                    {loading && !analytics ? <View accessibilityLabel="Loading analytics" style={{ gap: 14, marginTop: 14 }}>
                        {[44, 84, 220, 160].map(size => <View key={size} style={{ height: size, borderRadius: 14, backgroundColor: p.isDark ? '#1D293C' : '#EFF4FB' }} />)}
                    </View> : !report ? message('Analytics didn’t load', 'Your numbers are safe. Try once more.', 'Try again', onRetry)
                        : !videos.length ? message('No clips yet', 'Publish a clip and its results will appear here.', 'Publish a clip', onCreate)
                            : <>{compact && periods}{report}</>}
                </ScrollView>
            </View>
        </View>
    </Modal>;
}

const s = StyleSheet.create({
    stage: { flex: 1, backgroundColor: 'rgba(20,30,46,0.5)', justifyContent: 'center', alignItems: 'center' },
    dialog: { borderRadius: 24, boxShadow: '0px 40px 80px -30px rgba(20, 30, 46, 0.55)' },
    header: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingBottom: 12 },
    close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.6 },
    periods: { flexDirection: 'row', borderRadius: 14, padding: 4 },
    period: { minHeight: 38, borderRadius: 10, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
    metrics: { flexDirection: 'row' },
    metric: { flex: 1, minWidth: 0, borderRadius: 14 },
    fact: { flexDirection: 'row', gap: 12, paddingVertical: 11, borderBottomWidth: 1 },
    row: { flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingVertical: 8, borderBottomWidth: 1 },
    cell: { minHeight: 44, justifyContent: 'center', alignItems: 'flex-end' },
    number: { textAlign: 'right', fontSize: 15, lineHeight: 20, fontVariant: ['tabular-nums'] },
    more: { minHeight: 52, justifyContent: 'center', alignItems: 'center' },
    message: { flex: 1, minHeight: 340, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
    primary: { minHeight: 48, borderRadius: 24, paddingHorizontal: 24, justifyContent: 'center', marginTop: 20 },
});
