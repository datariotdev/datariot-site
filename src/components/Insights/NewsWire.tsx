import React, { useEffect, useState } from 'react';
import { Animated, Easing, Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { OrvelisMark } from '@components/UI/OrvelisMark';
import { TechIcon } from '@components/UI/TechIcon';
import { timeAgo, useNewsWire, useWireBrief, type WireItem } from '@lib/insights/useNewsWire';
import { coverLift } from './InsightCard';
import { ICE, INK, useInsightColors } from './insightTheme';

/** A slow breathing dot: the wire is live, without a red "breaking" alarm. */
function LiveDot({ color }: { color: string }) {
    const [pulse] = useState(() => new Animated.Value(0));
    useEffect(() => {
        const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }));
        loop.start();
        return () => loop.stop();
    }, [pulse]);
    return (
        <View style={styles.dotWrap}>
            <Animated.View style={[styles.dotRing, { borderColor: color, opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.9] }) }] }]} />
            <View style={[styles.dot, { backgroundColor: color }]} />
        </View>
    );
}

function useNow(intervalMs: number) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), intervalMs);
        return () => clearInterval(timer);
    }, [intervalMs]);
    return now;
}

export function NewsWire({ wide, signedIn }: { wide: boolean; signedIn: boolean }) {
    const c = useInsightColors();
    const router = useRouter();
    const now = useNow(30_000);
    const { items, updatedAt, status, reload } = useNewsWire();
    const brief = useWireBrief(items, signedIn);
    const [expanded, setExpanded] = useState(false);
    const lead = items[0];
    const rest = items.slice(1, expanded ? 13 : wide ? 7 : 6);
    const sources = new Set(items.map(item => item.source)).size;

    const open = (item: WireItem) => { void Linking.openURL(item.url); };
    const ask = (item: WireItem) => router.push({
        pathname: '/ai',
        params: { ask: `Explain this news simply and tell me what is still uncertain: "${item.title}" (${item.source}). ${item.summary}`.slice(0, 500) },
    });

    const header = (
        <View style={styles.header}>
            <View style={styles.headerTitle}>
                <LiveDot color={c.accent} />
                <Text accessibilityRole="header" aria-level={2} style={[styles.title, wide && styles.titleWide, { color: c.text }]}>Science, live</Text>
            </View>
            <Text style={[styles.updated, { color: c.faint }]}>
                {status === 'ready' && updatedAt ? `${sources} newsrooms · updated ${timeAgo(new Date(updatedAt).toISOString(), now)}${timeAgo(new Date(updatedAt).toISOString(), now) === 'now' ? '' : ' ago'}` : status === 'loading' ? 'connecting…' : ''}
            </Text>
        </View>
    );

    const briefCard = (
        <View style={[styles.brief, { backgroundColor: c.surface }, !c.isDark && coverLift]}>
            <View style={styles.briefHead}>
                <View style={styles.iceChip}>
                    <OrvelisMark size={14} color={INK} />
                </View>
                <Text style={[styles.briefLabel, { color: c.text }]}>Orvelis brief</Text>
                <Text style={[styles.briefNote, { color: c.sub }]}>written from the stories below</Text>
            </View>
            {!signedIn ? (
                <View style={styles.briefSignIn}>
                    <Text style={[styles.briefText, { color: c.text }]}>Sign in and Orvelis will sum up what’s happening in science right now, in three sentences.</Text>
                    <Pressable accessibilityRole="button" onPress={() => router.push('/auth/login')}
                        style={({ pressed }) => [styles.pill, { backgroundColor: c.accent }, pressed && styles.pressed]}>
                        <Text style={[styles.pillLabel, { color: c.onAccent }]}>Sign in</Text>
                    </Pressable>
                </View>
            ) : brief.text ? (
                <Text style={[styles.briefText, { color: c.text }]}>{brief.text}</Text>
            ) : brief.loading || status === 'loading' ? (
                <View style={styles.skeletonGroup} accessibilityLabel="Orvelis is reading the wire">
                    {[100, 92, 64].map(w => <View key={w} style={[styles.skeleton, { width: `${w}%`, backgroundColor: c.chip }]} />)}
                </View>
            ) : (
                <Text style={[styles.briefText, { color: c.sub }]}>Orvelis couldn’t write a brief just now. The stories are below.</Text>
            )}
        </View>
    );

    if (status === 'error' && !items.length) {
        return (
            <View style={styles.wrap}>
                {header}
                <View style={[styles.brief, { backgroundColor: c.surface }, !c.isDark && coverLift]}>
                    <Text style={[styles.briefText, { color: c.text }]}>The wire is quiet right now.</Text>
                    <Pressable accessibilityRole="button" onPress={reload} style={({ pressed }) => [styles.pill, { backgroundColor: c.accent }, pressed && styles.pressed]}>
                        <Text style={[styles.pillLabel, { color: c.onAccent }]}>Try again</Text>
                    </Pressable>
                </View>
            </View>
        );
    }

    const leadStory = lead ? (
        <View style={[styles.lead, wide && styles.leadWide]}>
            <Pressable accessibilityRole="link" accessibilityLabel={`${lead.title}, ${lead.source}`} onPress={() => open(lead)}
                style={({ pressed }) => [styles.leadLink, pressed && styles.pressed]}>
                {lead.image ? (
                    <Image source={{ uri: lead.image }} style={[styles.leadImage, { backgroundColor: c.chip }]} resizeMode="cover" accessibilityIgnoresInvertColors />
                ) : null}
                <Text style={[styles.meta, { color: c.sub }]}>
                    <Text style={[styles.metaSource, { color: c.text }]}>{lead.source}</Text>  ·  {timeAgo(lead.publishedAt, now)}
                </Text>
                <Text style={[styles.leadTitle, wide && styles.leadTitleWide, { color: c.text }]}>{lead.title}</Text>
                {!!lead.summary && <Text numberOfLines={3} style={[styles.leadSummary, { color: c.sub }]}>{lead.summary}</Text>}
            </Pressable>
            <View style={styles.actions}>
                <Pressable accessibilityRole="link" onPress={() => open(lead)} style={({ pressed }) => [styles.action, { backgroundColor: c.accent }, pressed && styles.pressed]}>
                    <Text style={[styles.actionLabel, { color: c.onAccent }]}>Read at {lead.source}</Text>
                    <TechIcon name="external" size={15} color={c.onAccent} strokeWidth={1.8} />
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => ask(lead)} style={({ pressed }) => [styles.action, styles.actionAsk, { backgroundColor: c.chip }, pressed && styles.pressed]}>
                    <View style={styles.iceChip}>
                        <OrvelisMark size={13} color={INK} />
                    </View>
                    <Text style={[styles.actionLabel, { color: c.text }]}>Ask Orvelis</Text>
                </Pressable>
            </View>
        </View>
    ) : (
        <View style={[styles.lead, wide && styles.leadWide]}>
            <View style={[styles.leadImage, { backgroundColor: c.chip }]} />
            {[70, 96, 82].map(w => <View key={w} style={[styles.skeleton, styles.skeletonTall, { width: `${w}%`, backgroundColor: c.chip }]} />)}
        </View>
    );

    const list = (
        <View style={[styles.list, wide && styles.listWide]}>
            {(rest.length ? rest : status === 'loading' ? Array.from({ length: 4 }, () => null) : []).map((item, index) => item ? (
                <Pressable key={item.id} accessibilityRole="link" accessibilityLabel={`${item.title}, ${item.source}, ${timeAgo(item.publishedAt, now)}`}
                    onPress={() => open(item)}
                    style={({ hovered, pressed }: any) => [styles.row, (hovered || pressed) && { backgroundColor: c.quiet }]}>
                    <Text style={[styles.rowTime, { color: c.faint }]}>{timeAgo(item.publishedAt, now)}</Text>
                    <View style={styles.rowText}>
                        <Text style={[styles.rowSource, { color: c.sub }]}>{item.source}</Text>
                        <Text numberOfLines={3} style={[styles.rowTitle, { color: c.text }]}>{item.title}</Text>
                    </View>
                    {item.image ? <Image source={{ uri: item.image }} style={[styles.thumb, { backgroundColor: c.chip }]} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
                </Pressable>
            ) : (
                <View key={index} style={styles.row}>
                    <View style={[styles.skeleton, { width: 30, backgroundColor: c.chip }]} />
                    <View style={[styles.rowText, styles.skeletonGroup]}>
                        <View style={[styles.skeleton, { width: '40%', backgroundColor: c.chip }]} />
                        <View style={[styles.skeleton, { width: '92%', backgroundColor: c.chip }]} />
                    </View>
                </View>
            ))}
            {items.length > rest.length + 1 && (
                <Pressable accessibilityRole="button" onPress={() => setExpanded(value => !value)}
                    style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
                    <Text style={[styles.moreLabel, { color: c.text }]}>{expanded ? 'Fewer stories' : `${Math.min(items.length, 13) - rest.length - 1} more stories`}</Text>
                    <TechIcon name={expanded ? 'close' : 'plus'} size={14} color={c.text} strokeWidth={1.8} />
                </Pressable>
            )}
        </View>
    );

    return (
        <View style={styles.wrap}>
            {header}
            {briefCard}
            <View style={[styles.body, wide && styles.bodyWide]}>
                {leadStory}
                {list}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    pressed: { opacity: 0.8 },
    wrap: { marginHorizontal: 16, gap: 16 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
    headerTitle: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    title: { fontFamily: 'Outfit_700Bold', fontSize: 28, lineHeight: 32, letterSpacing: -1 },
    titleWide: { fontSize: 34, lineHeight: 38, letterSpacing: -1.3 },
    updated: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 12 },
    dotWrap: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
    dot: { width: 8, height: 8, borderRadius: 4 },
    dotRing: { position: 'absolute', width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
    brief: { borderRadius: 22, paddingHorizontal: 18, paddingVertical: 16, gap: 10 },
    briefHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    iceChip: { width: 24, height: 24, borderRadius: 12, backgroundColor: ICE, alignItems: 'center', justifyContent: 'center' },
    actionAsk: { paddingLeft: 8 },
    briefLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    briefNote: { fontFamily: 'Inter_400Regular', fontSize: 12 },
    briefText: { fontFamily: 'Outfit_500Medium', fontSize: 18, lineHeight: 25, letterSpacing: -0.2 },
    briefSignIn: { gap: 12, alignItems: 'flex-start' },
    pill: { borderRadius: 999, paddingHorizontal: 16, minHeight: 38, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
    pillLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    skeletonGroup: { gap: 9 },
    skeleton: { height: 12, borderRadius: 6 },
    skeletonTall: { height: 16, marginTop: 6 },
    body: { gap: 18 },
    bodyWide: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
    lead: { gap: 10 },
    leadWide: { flex: 1.25, minWidth: 0 },
    leadLink: { gap: 9 },
    leadImage: { width: '100%', aspectRatio: 16 / 9, borderRadius: 20, marginBottom: 4 },
    meta: { fontFamily: 'Inter_500Medium', fontSize: 12.5 },
    metaSource: { fontFamily: 'Inter_600SemiBold' },
    leadTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 24, lineHeight: 29, letterSpacing: -0.6 },
    leadTitleWide: { fontSize: 28, lineHeight: 33, letterSpacing: -0.8 },
    leadSummary: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21 },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
    action: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 999, paddingHorizontal: 15, minHeight: 40 },
    actionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    list: { gap: 2 },
    listWide: { flex: 1, minWidth: 0 },
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 11, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: 14 },
    rowTime: { width: 40, fontFamily: 'SpaceGrotesk_500Medium', fontSize: 12, lineHeight: 18 },
    rowText: { flex: 1, minWidth: 0, gap: 3 },
    rowSource: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5, lineHeight: 16 },
    rowTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14.5, lineHeight: 20 },
    thumb: { width: 64, height: 64, borderRadius: 12 },
    more: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, alignSelf: 'flex-start' },
    moreLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
