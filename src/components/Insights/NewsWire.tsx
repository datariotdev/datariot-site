import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { OrvelisMark } from '@components/UI/OrvelisMark';
import { TechIcon } from '@components/UI/TechIcon';
import { timeAgo, useNewsWire, useWireBrief, type WireItem } from '@lib/insights/useNewsWire';
import { ICE, INK, useInsightColors } from './insightTheme';

const NATIVE_DRIVER = Platform.OS !== 'web';
// The screen follows the theme: a white sheet on the light page, graphite on the dark one.
// The logo's ice and ink carry the signals (live dot, source tags, buttons).
const DARK = { surface: '#111318', text: '#FFFFFF', sub: 'rgba(255,255,255,0.66)', faint: 'rgba(255,255,255,0.42)', line: 'rgba(255,255,255,0.1)', chip: 'rgba(255,255,255,0.08)', signal: ICE, liveBg: 'rgba(217,228,255,0.12)', liveText: ICE };
const LIGHT = { surface: '#FFFFFF', text: INK, sub: 'rgba(7,8,12,0.62)', faint: 'rgba(7,8,12,0.4)', line: 'rgba(7,8,12,0.08)', chip: 'rgba(7,8,12,0.05)', signal: INK, liveBg: ICE, liveText: INK };
// Type over the lead photo stays white: the photo is always shaded dark at the bottom.
const PHOTO = { text: '#FFFFFF', sub: 'rgba(255,255,255,0.72)' };
const LIFT = { boxShadow: '0 1px 2px rgba(7,8,12,0.05), 0 12px 32px rgba(7,8,12,0.07)' } as const;

function useNow(intervalMs: number) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), intervalMs);
        return () => clearInterval(timer);
    }, [intervalMs]);
    return now;
}

/** A slow breathing dot in the logo's ice: live, without a red "breaking" alarm. */
function LiveBadge() {
    const { styles } = useScreen();
    const [pulse] = useState(() => new Animated.Value(0));
    useEffect(() => {
        const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE_DRIVER }));
        loop.start();
        return () => loop.stop();
    }, [pulse]);
    return (
        <View style={styles.live}>
            <View style={styles.dotWrap}>
                <Animated.View style={[styles.dotRing, {
                    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }),
                    transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2] }) }],
                }]} />
                <View style={styles.dot} />
            </View>
            <Text style={styles.liveLabel}>LIVE</Text>
        </View>
    );
}

/** The screen's clock, ticking on its own so the rest of the wire doesn't re-render every second. */
function Clock() {
    const { styles } = useScreen();
    const now = useNow(1000);
    const time = new Date(now);
    const pad = (n: number) => String(n).padStart(2, '0');
    return <Text style={styles.clock}>{pad(time.getHours())}:{pad(time.getMinutes())}<Text style={styles.clockSeconds}>:{pad(time.getSeconds())}</Text></Text>;
}

/** Headlines crawling along the bottom of the screen, like a newsroom ticker. Tap one to open it. */
function Ticker({ items, onOpen }: { items: WireItem[]; onOpen: (item: WireItem) => void }) {
    const { styles } = useScreen();
    const [x] = useState(() => new Animated.Value(0));
    const [width, setWidth] = useState(0);
    const [still, setStill] = useState(false);
    useEffect(() => {
        AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {});
    }, []);
    useEffect(() => {
        if (!width || still) return;
        x.setValue(0);
        const loop = Animated.loop(Animated.timing(x, { toValue: -width, duration: width * 28, easing: Easing.linear, useNativeDriver: NATIVE_DRIVER }));
        loop.start();
        return () => loop.stop();
    }, [width, still, x]);
    const run = (copy: number) => (
        <View style={styles.tickerRun} onLayout={copy === 0 ? event => setWidth(event.nativeEvent.layout.width) : undefined}
            accessibilityElementsHidden={copy > 0} importantForAccessibility={copy > 0 ? 'no-hide-descendants' : 'auto'}>
            {items.map(item => (
                <Pressable key={`${copy}-${item.id}`} onPress={() => onOpen(item)} accessibilityRole="link" style={styles.tickerItem}>
                    <Text style={styles.tickerSource}>{item.source.toUpperCase()}</Text>
                    <Text numberOfLines={1} style={styles.tickerTitle}>{item.title}</Text>
                    <Text style={styles.tickerSep}>/</Text>
                </Pressable>
            ))}
        </View>
    );
    return (
        <View style={styles.ticker}>
            <Animated.View style={[styles.tickerTrack, { transform: [{ translateX: x }] }]}>
                {run(0)}
                {run(1)}
            </Animated.View>
        </View>
    );
}

export function NewsWire({ wide, signedIn, wire }: { wide: boolean; signedIn: boolean; wire: ReturnType<typeof useNewsWire> }) {
    const c = useInsightColors();
    const { t: ON, styles, isDark } = useScreen();
    const router = useRouter();
    const now = useNow(30_000);
    const { items, updatedAt, status, reload } = wire;
    const brief = useWireBrief(items, signedIn);
    const [expanded, setExpanded] = useState(false);
    const lead = items[0];
    const upNext = wide ? items.slice(1, 4) : [];
    const listStart = wide ? 4 : 1;
    const list = items.slice(listStart, listStart + (expanded ? 12 : wide ? 6 : 5));
    const hidden = Math.max(0, Math.min(items.length, listStart + 12) - listStart - list.length);
    const updated = updatedAt ? timeAgo(new Date(updatedAt).toISOString(), now) : '';

    const open = (item: WireItem) => { void Linking.openURL(item.url); };
    const ask = (item: WireItem) => router.push({
        pathname: '/ai',
        params: { ask: `Explain this news simply and tell me what is still uncertain: "${item.title}" (${item.source}). ${item.summary}`.slice(0, 500) },
    });

    const topBar = (
        <View style={styles.topBar}>
            <LiveBadge />
            <Text accessibilityRole="header" aria-level={2} numberOfLines={1} style={styles.screenTitle}>Science wire</Text>
            <View style={styles.flex} />
            {wide && !!updated && <Text style={styles.updated}>{updated === 'now' ? 'just updated' : `updated ${updated} ago`}</Text>}
            <Clock />
        </View>
    );

    const briefBlock = (
        <View style={[styles.brief, wide && styles.briefWide]}>
            <View style={styles.briefHead}>
                <View style={styles.iceChip}><OrvelisMark size={13} color={INK} /></View>
                <Text style={styles.briefLabel}>Orvelis brief</Text>
            </View>
            {!signedIn ? (
                <View style={styles.briefSignIn}>
                    <Text style={styles.briefText}>Sign in and Orvelis will sum up what’s happening in science right now.</Text>
                    <Pressable accessibilityRole="button" onPress={() => router.push('/auth/login')}
                        style={({ pressed }) => [styles.icePill, pressed && styles.pressed]}>
                        <Text style={styles.icePillLabel}>Sign in</Text>
                    </Pressable>
                </View>
            ) : brief.text ? (
                <Text style={[styles.briefText, !wide && styles.briefTextCompact]}>{brief.text}</Text>
            ) : brief.loading || status === 'loading' ? (
                <View style={styles.skeletonGroup} accessibilityLabel="Orvelis is reading the wire">
                    {[100, 90, 58].map(w => <View key={w} style={[styles.skeleton, { width: `${w}%` }]} />)}
                </View>
            ) : (
                <Text style={[styles.briefText, { color: ON.sub }]}>Orvelis couldn’t write a brief just now. The stories are below.</Text>
            )}
        </View>
    );

    const leadBlock = lead ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`${lead.title}, ${lead.source}, ${timeAgo(lead.publishedAt, now)}`} onPress={() => open(lead)}
            style={({ pressed }) => [styles.lead, wide && styles.leadWide, pressed && styles.pressed]}>
            {lead.image ? <Image source={{ uri: lead.image }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
            <LinearGradient colors={['rgba(7,8,12,0)', 'rgba(7,8,12,0.45)', 'rgba(7,8,12,0.86)']} locations={[0.3, 0.62, 1]} style={StyleSheet.absoluteFill} />
            <View style={styles.leadText}>
                <Text style={styles.leadMeta}>
                    <Text style={styles.leadSource}>{lead.source}</Text>  ·  {timeAgo(lead.publishedAt, now)}
                </Text>
                <Text numberOfLines={4} style={[styles.leadTitle, wide && styles.leadTitleWide]}>{lead.title}</Text>
            </View>
        </Pressable>
    ) : (
        <View style={[styles.lead, wide && styles.leadWide, { backgroundColor: ON.chip }]} />
    );

    const leadActions = lead && (
        <View style={styles.actions}>
            <Pressable accessibilityRole="link" onPress={() => open(lead)} style={({ pressed }) => [styles.icePill, styles.action, pressed && styles.pressed]}>
                <Text style={styles.icePillLabel}>Read at {lead.source}</Text>
                <TechIcon name="external" size={14} color={INK} strokeWidth={1.8} />
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => ask(lead)} style={({ pressed }) => [styles.ghostPill, styles.action, pressed && styles.pressed]}>
                <OrvelisMark size={14} color={ON.text} />
                <Text style={styles.ghostPillLabel}>Ask Orvelis</Text>
            </Pressable>
        </View>
    );

    if (status === 'error' && !items.length) {
        return (
            <View style={[styles.screen, !isDark && LIFT]}>
                {topBar}
                <View style={styles.quiet}>
                    <Text style={styles.briefText}>The wire is quiet right now.</Text>
                    <Pressable accessibilityRole="button" onPress={reload} style={({ pressed }) => [styles.icePill, pressed && styles.pressed]}>
                        <Text style={styles.icePillLabel}>Try again</Text>
                    </Pressable>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.wrap}>
            <View style={[styles.screen, !isDark && LIFT]}>
                {topBar}
                <View style={[styles.stage, wide && styles.stageWide]}>
                    <View style={[styles.leadColumn, wide && styles.leadColumnWide]}>
                        {leadBlock}
                        {!!lead?.summary && <Text numberOfLines={wide ? 2 : 3} style={styles.leadSummary}>{lead.summary}</Text>}
                        {leadActions}
                    </View>
                    <View style={[styles.side, wide && styles.sideWide]}>
                        {briefBlock}
                        {upNext.length > 0 && (
                            <View style={styles.upNext}>
                                <Text style={styles.upNextLabel}>UP NEXT</Text>
                                {upNext.map(item => (
                                    <Pressable key={item.id} accessibilityRole="link" onPress={() => open(item)}
                                        style={({ hovered, pressed }: any) => [styles.upNextRow, (hovered || pressed) && { backgroundColor: ON.chip }]}>
                                        <Text style={styles.upNextTime}>{timeAgo(item.publishedAt, now)}</Text>
                                        <View style={styles.flex}>
                                            <Text style={styles.upNextSource}>{item.source}</Text>
                                            <Text numberOfLines={2} style={styles.upNextTitle}>{item.title}</Text>
                                        </View>
                                    </Pressable>
                                ))}
                            </View>
                        )}
                    </View>
                </View>
                {items.length > 1 && <Ticker items={items.slice(1, 10)} onOpen={open} />}
            </View>

            {(list.length > 0 || status === 'loading') && (
                <View style={[styles.list, wide && styles.listWide]}>
                    {(list.length ? list : Array.from({ length: 3 }, () => null)).map((item, index) => item ? (
                        <Pressable key={item.id} accessibilityRole="link" accessibilityLabel={`${item.title}, ${item.source}, ${timeAgo(item.publishedAt, now)}`}
                            onPress={() => open(item)}
                            style={({ hovered, pressed }: any) => [styles.row, wide && styles.rowWide, (hovered || pressed) && { backgroundColor: c.quiet }]}>
                            {item.image
                                ? <Image source={{ uri: item.image }} style={[styles.thumb, { backgroundColor: c.chip }]} resizeMode="cover" accessibilityIgnoresInvertColors />
                                : <View style={[styles.thumb, styles.thumbEmpty, { backgroundColor: c.chip }]}><Text style={[styles.thumbLetter, { color: c.text }]}>{item.source.charAt(0)}</Text></View>}
                            <View style={styles.rowText}>
                                <Text style={[styles.rowMeta, { color: c.sub }]}><Text style={{ color: c.text }}>{item.source}</Text>  ·  {timeAgo(item.publishedAt, now)}</Text>
                                <Text numberOfLines={3} style={[styles.rowTitle, { color: c.text }]}>{item.title}</Text>
                            </View>
                        </Pressable>
                    ) : (
                        <View key={index} style={[styles.row, wide && styles.rowWide]}>
                            <View style={[styles.thumb, { backgroundColor: c.chip }]} />
                            <View style={[styles.rowText, styles.skeletonGroup]}>
                                <View style={[styles.skeleton, { width: '40%', backgroundColor: c.chip }]} />
                                <View style={[styles.skeleton, { width: '90%', backgroundColor: c.chip }]} />
                            </View>
                        </View>
                    ))}
                </View>
            )}
            {(hidden > 0 || expanded) && (
                <Pressable accessibilityRole="button" onPress={() => setExpanded(value => !value)}
                    style={({ pressed }) => [styles.more, { backgroundColor: c.chip }, pressed && styles.pressed]}>
                    <Text style={[styles.moreLabel, { color: c.text }]}>{expanded ? 'Show fewer' : `${hidden} more from the wire`}</Text>
                    <TechIcon name={expanded ? 'close' : 'plus'} size={14} color={c.text} strokeWidth={1.8} />
                </Pressable>
            )}
        </View>
    );
}

function makeStyles(ON: typeof DARK) {
    return StyleSheet.create({
    flex: { flex: 1, minWidth: 0 },
    pressed: { opacity: 0.8 },
    wrap: { marginHorizontal: 16, gap: 14 },
    screen: { borderRadius: 26, overflow: 'hidden', backgroundColor: ON.surface },
    topBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12 },
    live: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: ON.liveBg, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
    liveLabel: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 11, letterSpacing: 1.4, color: ON.liveText },
    dotWrap: { width: 10, height: 10, alignItems: 'center', justifyContent: 'center' },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: ON.liveText },
    dotRing: { position: 'absolute', width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: ON.liveText },
    screenTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 16, color: ON.text, letterSpacing: -0.2 },
    updated: { fontFamily: 'Inter_400Regular', fontSize: 11.5, color: ON.faint },
    clock: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 13, color: ON.text, letterSpacing: 0.4 },
    clockSeconds: { color: ON.faint },
    stage: { gap: 14, paddingHorizontal: 12, paddingBottom: 14 },
    stageWide: { flexDirection: 'row', alignItems: 'stretch', gap: 22, paddingHorizontal: 14 },
    leadColumn: { gap: 12 },
    leadColumnWide: { flex: 1.45, minWidth: 0 },
    lead: { aspectRatio: 4 / 3, borderRadius: 18, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#1A1D24' },
    leadWide: { aspectRatio: 16 / 10 },
    leadText: { padding: 16, gap: 6 },
    leadMeta: { fontFamily: 'Inter_500Medium', fontSize: 12, color: PHOTO.sub },
    leadSource: { fontFamily: 'Inter_600SemiBold', color: PHOTO.text },
    leadTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 24, lineHeight: 28, letterSpacing: -0.6, color: PHOTO.text },
    leadTitleWide: { fontSize: 32, lineHeight: 36, letterSpacing: -1 },
    leadSummary: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, color: ON.sub, paddingHorizontal: 4 },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 4 },
    action: { flexDirection: 'row', gap: 7 },
    icePill: { backgroundColor: ICE, borderRadius: 999, paddingHorizontal: 15, minHeight: 38, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
    icePillLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: INK },
    ghostPill: { backgroundColor: ON.chip, borderRadius: 999, paddingHorizontal: 15, minHeight: 38, alignItems: 'center', justifyContent: 'center' },
    ghostPillLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: ON.text },
    side: { gap: 14 },
    sideWide: { flex: 1, minWidth: 0, justifyContent: 'space-between' },
    brief: { gap: 9, borderTopWidth: 1, borderTopColor: ON.line, paddingTop: 14, paddingHorizontal: 4 },
    briefWide: { borderTopWidth: 0, paddingTop: 4 },
    briefHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    iceChip: { width: 22, height: 22, borderRadius: 11, backgroundColor: ICE, alignItems: 'center', justifyContent: 'center' },
    briefLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12.5, color: ON.text },
    briefText: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 23, color: ON.text },
    briefTextCompact: { fontSize: 14, lineHeight: 21 },
    briefSignIn: { gap: 12 },
    skeletonGroup: { gap: 9 },
    skeleton: { height: 11, borderRadius: 6, backgroundColor: ON.chip },
    upNext: { gap: 2 },
    upNextLabel: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 10.5, letterSpacing: 1.3, color: ON.faint, paddingHorizontal: 4, marginBottom: 4 },
    upNextRow: { flexDirection: 'row', gap: 12, paddingVertical: 9, paddingHorizontal: 4, borderRadius: 10 },
    upNextTime: { width: 38, fontFamily: 'SpaceGrotesk_500Medium', fontSize: 11.5, lineHeight: 17, color: ON.faint },
    upNextSource: { fontFamily: 'Inter_500Medium', fontSize: 11.5, color: ON.sub },
    upNextTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 19, color: ON.text },
    ticker: { borderTopWidth: 1, borderTopColor: ON.line, height: 40, overflow: 'hidden', justifyContent: 'center' },
    tickerTrack: { flexDirection: 'row' },
    tickerRun: { flexDirection: 'row' },
    tickerItem: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 16 },
    tickerSource: { fontFamily: 'SpaceGrotesk_700Bold', fontSize: 10.5, letterSpacing: 1.2, color: ON.signal },
    tickerTitle: { fontFamily: 'Inter_500Medium', fontSize: 13, color: ON.text, maxWidth: 420 },
    tickerSep: { fontFamily: 'Inter_400Regular', fontSize: 13, color: ON.faint, paddingLeft: 8 },
    quiet: { gap: 12, padding: 16, paddingTop: 4 },
    list: { gap: 4 },
    listWide: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: 14 },
    rowWide: { width: '48%', marginHorizontal: 0 },
    thumb: { width: 72, height: 72, borderRadius: 14 },
    thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
    thumbLetter: { fontFamily: 'Outfit_700Bold', fontSize: 26 },
    rowText: { flex: 1, minWidth: 0, gap: 4 },
    rowMeta: { fontFamily: 'Inter_500Medium', fontSize: 11.5 },
    rowTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14.5, lineHeight: 20 },
    more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999, minHeight: 42 },
    moreLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
}

const STYLES = { dark: makeStyles(DARK), light: makeStyles(LIGHT) };
function useScreen() {
    const { isDark } = useInsightColors();
    return { t: isDark ? DARK : LIGHT, styles: isDark ? STYLES.dark : STYLES.light, isDark };
}
