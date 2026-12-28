import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AnalyticsChart } from '../components/Profile/AnalyticsChart';
import { LOGO_ICE, LOGO_INK } from '../components/Navigation/navigationColors';
import { usePalette } from '../design-system/palette';
import { supabase } from '../lib/supabase/client';
import { useAuth } from '../lib/supabase/hooks/useAuth';
import { dateRange, periodBars, PERIODS, periodTotal, type PeriodDays } from '../lib/utils/creatorAnalytics';
import { OWNER_METRICS, ownerSeries, readOwnerStats, type OwnerMetric, type OwnerStats } from '../lib/utils/ownerStats';

const titles: Record<OwnerMetric, string> = { signups: 'Sign-ups', uploads: 'Videos', likes: 'Likes', comments: 'Comments' };
const names: Record<OwnerMetric, readonly [string, string]> = {
    signups: ['person joined', 'people joined'], uploads: ['video uploaded', 'videos uploaded'], likes: ['like', 'likes'], comments: ['comment', 'comments'],
};

/** Site-wide numbers. The database answers only the owner's account; everybody else sees a plain "not found". */
export default function SiteAnalyticsScreen() {
    const p = usePalette();
    const router = useRouter();
    const { user, loading: signingIn } = useAuth();
    const compact = useWindowDimensions().width < 760;
    const [stats, setStats] = useState<OwnerStats | null>(null);
    const [state, setState] = useState<'loading' | 'ready' | 'refused' | 'failed'>('loading');
    const [period, setPeriod] = useState<PeriodDays>(28);
    const [metric, setMetric] = useState<OwnerMetric>('signups');
    const [active, setActive] = useState<number | null>(null);
    const isOwner = user?.app_metadata?.datariot_owner === true;

    const load = useCallback(async (alive: () => boolean) => {
        setState('loading');
        const { data, error } = supabase ? await supabase.rpc('owner_stats') : { data: null, error: true };
        if (!alive()) return;
        const next = error ? null : readOwnerStats(data);
        setStats(next);
        setState(error ? 'failed' : next ? 'ready' : 'refused');
    }, []);
    useEffect(() => {
        if (signingIn) return;
        if (!isOwner) { setState('refused'); return; }
        let alive = true;
        void load(() => alive);
        return () => { alive = false; };
    }, [signingIn, isOwner, load]);

    const totals = useMemo(() => stats && OWNER_METRICS.map(key => ({ key, ...periodTotal(ownerSeries(stats, key), 'followers', period) })), [stats, period]);
    const bars = useMemo(() => stats ? periodBars(ownerSeries(stats, metric), 'followers', period) : [], [stats, metric, period]);

    const ink = p.isDark ? '#E9F1FC' : LOGO_INK;
    const sub = p.isDark ? '#A3B6D1' : '#566681';
    const line = p.isDark ? '#26334A' : '#E3EBF6';
    const tile = p.isDark ? '#1D293C' : '#EFF4FB';
    const chart = { bar: p.isDark ? '#7FAEF5' : '#3F78D8', quietBar: p.isDark ? '#3C5682' : '#B5CDF1', grid: line, text: sub, ink };
    const months = period === 0;
    const count = (value: number) => `${value.toLocaleString('en')} ${names[metric][value === 1 ? 0 : 1]}`;
    const span = months ? 'All time' : `Last ${period} days`;
    const bar = active === null ? undefined : bars[active];
    const total = totals?.find(item => item.key === metric)?.now ?? 0;

    const message = (title: string, text: string, label: string, onPress: () => void) => <View style={s.message}>
        <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 24, lineHeight: 30, textAlign: 'center' }}>{title}</Text>
        <Text style={{ color: sub, fontFamily: p.fonts.regular, fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: 6 }}>{text}</Text>
        <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.primary, { backgroundColor: ink }, pressed && s.pressed]}>
            <Text style={{ color: p.isDark ? LOGO_INK : '#FFFFFF', fontFamily: p.fonts.semibold, fontSize: 16 }}>{label}</Text>
        </Pressable>
    </View>;

    return <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[s.header, { paddingHorizontal: compact ? 8 : 24 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} style={({ pressed }) => [s.back, pressed && s.pressed]}>
                <Ionicons name="arrow-back" size={23} color={ink} />
            </Pressable>
            <Text accessibilityRole="header" style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: compact ? 22 : 26, lineHeight: 34, letterSpacing: -0.6 }}>Site analytics</Text>
        </View>
        <ScrollView contentContainerStyle={[s.content, { paddingHorizontal: compact ? 16 : 32 }]}>
            {state === 'loading' ? <View accessibilityLabel="Loading analytics" style={{ gap: 14 }}>
                {[44, 84, 220, 160].map(size => <View key={size} style={{ height: size, borderRadius: 14, backgroundColor: tile }} />)}
            </View> : state === 'refused' ? message('Page not found', 'There is nothing to see at this address.', 'Go to the feed', () => router.replace('/'))
                : !stats || !totals ? message('Analytics didn’t load', 'The database didn’t answer. Try once more.', 'Try again', () => { void load(() => true); })
                    : <>
                        <View accessibilityRole="radiogroup" accessibilityLabel="Period" style={[s.periods, { backgroundColor: tile }]}>
                            {PERIODS.map(item => <Pressable key={item.days} accessibilityRole="radio" aria-checked={period === item.days} onPress={() => { setPeriod(item.days); setActive(null); }}
                                style={[s.period, compact && { flex: 1, paddingHorizontal: 4 }, period === item.days && { backgroundColor: p.isDark ? '#3A4F72' : '#FFFFFF' }]}>
                                <Text numberOfLines={1} style={{ color: period === item.days ? ink : sub, fontFamily: p.fonts.medium, fontSize: 14 }}>{item.label}</Text>
                            </Pressable>)}
                        </View>
                        <View accessibilityRole="tablist" accessibilityLabel="What the chart shows" style={s.metrics}>
                            {totals.map(({ key, now, before }) => {
                                const change = before === null ? 0 : now - before;
                                return <Pressable key={key} accessibilityRole="tab" aria-selected={metric === key} onPress={() => { setMetric(key); setActive(null); }}
                                    style={[s.metric, { padding: compact ? 9 : 16 }, metric === key && { backgroundColor: p.isDark ? '#2A3B57' : LOGO_ICE }]}>
                                    <Text numberOfLines={1} style={{ color: metric === key ? ink : sub, fontFamily: p.fonts.medium, fontSize: compact ? 12.5 : 15, lineHeight: 20 }}>{titles[key]}</Text>
                                    <Text numberOfLines={1} style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: compact ? 23 : 34, lineHeight: compact ? 30 : 42 }}>{now.toLocaleString('en')}</Text>
                                    {!months && <Text numberOfLines={1} style={{ color: sub, fontFamily: p.fonts.medium, fontSize: compact ? 12 : 14, lineHeight: 18 }}>{change ? `${change > 0 ? '+' : '−'}${Math.abs(change).toLocaleString('en')}` : ' '}</Text>}
                                </Pressable>;
                            })}
                        </View>
                        <View style={{ marginTop: 22, marginBottom: 14 }}>
                            <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 19, lineHeight: 25 }}>{count(bar ? bar.value : total)}</Text>
                            <Text style={{ color: sub, fontFamily: p.fonts.regular, fontSize: 14, lineHeight: 20 }}>{bar ? dateRange(bar.from, bar.to, months) : span}</Text>
                        </View>
                        <AnalyticsChart bars={bars} months={months} height={compact ? 168 : 220} colors={chart} active={active} onActive={setActive}
                            empty={`No ${titles[metric].toLowerCase()} in this period`} label={`${titles[metric]} over time. ${count(total)}. ${span}.`} />
                        <Text accessibilityRole="header" style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 19, lineHeight: 25, marginTop: 34, marginBottom: 6 }}>People so far</Text>
                        {([['Registered', stats.people], ['Signed in at least once', stats.signedIn], ['Signed in during the last 7 days', stats.active7],
                            ['Signed in during the last 30 days', stats.active30], ['Uploaded at least one video', stats.uploaders]] as const).map(([label, value]) =>
                            <View key={label} style={[s.fact, { borderBottomColor: line }]}>
                                <Text style={{ flex: 1, color: sub, fontFamily: p.fonts.regular, fontSize: 15, lineHeight: 21 }}>{label}</Text>
                                <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 15, lineHeight: 21 }}>{value.toLocaleString('en')}</Text>
                            </View>)}
                        <Text style={{ color: sub, fontFamily: p.fonts.regular, fontSize: 13, lineHeight: 19, marginTop: 14 }}>
                            Your own account and Datariot’s own channels are not counted. Days are in UTC.
                        </Text>
                    </>}
        </ScrollView>
    </SafeAreaView>;
}

const s = StyleSheet.create({
    header: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 6 },
    back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    content: { width: '100%', maxWidth: 900, alignSelf: 'center', flexGrow: 1, paddingTop: 6, paddingBottom: 48 },
    periods: { flexDirection: 'row', alignSelf: 'stretch', padding: 4, borderRadius: 14, gap: 2 },
    period: { flex: 1, minHeight: 40, paddingHorizontal: 14, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    metrics: { flexDirection: 'row', gap: 4, marginTop: 16 },
    metric: { flex: 1, minWidth: 0, borderRadius: 16 },
    fact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, borderBottomWidth: 1 },
    message: { flex: 1, minHeight: 320, alignItems: 'center', justifyContent: 'center' },
    primary: { minHeight: 48, borderRadius: 24, paddingHorizontal: 24, marginTop: 20, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.7 },
});
