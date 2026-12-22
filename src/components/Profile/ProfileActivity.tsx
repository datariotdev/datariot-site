import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../../design-system/palette';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import type { Post } from '../../lib/supabase/hooks/usePosts';
import { activityCount, formatActivity, rankActivity, summarizeActivity, type ActivityVideo, type ActivitySort } from '../../lib/utils/creatorActivity';
import { TechIcon } from '../UI/TechIcon';
import { ClipRing } from './ClipRing';

type Props = {
    onClose: () => void; videos: ActivityVideo[]; posts: Post[]; loading: boolean;
    error: boolean; onRetry: () => void; onVideo: (id: string) => void;
    onTheses: () => void; onCreate: () => void;
};
const metrics = [
    { key: 'views', one: 'view', many: 'views', icon: 'play' },
    { key: 'likes', one: 'like', many: 'likes', icon: 'spark' },
    { key: 'comments', one: 'reply', many: 'replies', icon: 'reply' },
    { key: 'saved', one: 'save', many: 'saves', icon: 'bookmark' },
] as const;
const MOST_CLIPS = 12;

/** Runs up to the number once; screen readers get the final value from the tab's label. */
function CountUp({ value, format }: { value: number; format: (value: number) => string }) {
    const still = useReducedMotion();
    const [share, setShare] = useState(still ? 1 : 0);
    useEffect(() => {
        if (still) return;
        let frame = 0;
        const start = Date.now();
        const tick = () => {
            const t = Math.min(1, (Date.now() - start) / 900);
            setShare(1 - Math.pow(1 - t, 4));
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [still]);
    return <>{format(Math.round(value * share))}</>;
}

export function ProfileActivity({ onClose, videos, posts, loading, error, onRetry, onVideo, onTheses, onCreate }: Props) {
    const p = usePalette();
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const compact = width < 620;
    const gutter = compact ? 20 : 32;
    const totals = summarizeActivity(videos, []);
    const thesisReplies = summarizeActivity([], posts).thesisReplies;
    const total = { views: totals.views, likes: totals.likes, comments: totals.replies, saved: totals.saves };
    // Open on something that has happened; until the owner picks, follow the data as it loads.
    const [picked, setPicked] = useState<ActivitySort>();
    const sort = picked ?? metrics.find(metric => total[metric.key] > 0)?.key ?? 'views';
    const metric = metrics.find(item => item.key === sort)!;
    const [chosen, setChosen] = useState<string>();

    const counted = videos.filter(video => activityCount(video[sort]) > 0).length;
    const clips = rankActivity(videos, sort, MOST_CLIPS).filter(video => activityCount(video[sort]) > 0);
    const selected = clips.find(clip => clip.id === chosen) ?? clips[0];
    // A refresh keeps the last numbers on screen; only a first load or a failure hides them.
    const waiting = loading && !videos.length;
    const unavailable = waiting || error;

    const ink = p.isDark ? LOGO_ICE : LOGO_INK;
    const quiet = p.isDark ? 'rgba(219,232,248,0.68)' : 'rgba(40,54,76,0.80)';
    const line = p.isDark ? 'rgba(219,232,248,0.14)' : 'rgba(40,54,76,0.14)';
    const raised = p.isDark ? 'rgba(219,232,248,0.12)' : '#FFFFFF';
    const shown = (value: number) => unavailable ? '–' : value < 10000 ? value.toLocaleString('en') : formatActivity(value);
    const longest = Math.max(...metrics.map(item => shown(total[item.key]).length));
    const tight = longest > 3 && width < 350;
    const big = tight ? 36 : longest > 3 && width < 480 ? 46 : compact ? 64 : 80;
    const small = tight ? 16 : longest > 3 && width < 480 ? 19 : 26;
    const field = Math.round(Math.min(compact ? 330 : 360, Math.max(200, height * 0.42)));
    const ground = p.isDark ? '#141C29' : LOGO_ICE;

    const about = waiting ? 'Counting…'
        : unavailable ? 'Couldn’t load your video stats.'
        : !videos.length ? 'Publish a clip and its numbers will show up here.'
        : videos.length === 1 ? (counted ? 'On your first clip.' : `Your clip has no ${metric.many} yet.`)
        : !counted ? `None of your ${videos.length.toLocaleString('en')} clips have ${metric.many} yet.`
        : `${counted.toLocaleString('en')} of your ${videos.length.toLocaleString('en')} clips ${counted === 1 ? 'has' : 'have'} ${metric.many}.`
            + (counted > MOST_CLIPS ? ` Here are the top ${MOST_CLIPS}.` : '');
    const button = (label: string, onPress: () => void) => <Pressable accessibilityRole="button" onPress={onPress}
        style={({ pressed }) => [s.button, { backgroundColor: raised }, pressed && s.pressed]}>
        <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 14 }}>{label}</Text>
    </Pressable>;

    return <Modal visible transparent animationType={compact ? 'slide' : 'fade'} onRequestClose={onClose}>
        <View style={[s.stage, compact ? s.stageSheet : { padding: 24 }, compact && { paddingTop: insets.top + 20 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close analytics" onPress={onClose} style={StyleSheet.absoluteFill} />
            <View accessibilityViewIsModal style={[s.panel, compact ? s.sheet : s.dialog, { backgroundColor: ground }]}>
                <View style={[s.header, { paddingHorizontal: gutter }]}>
                    <Text accessibilityRole="header" style={[s.title, { color: ink, fontFamily: p.fonts.semibold }]}>Video analytics</Text>
                    {loading && <ActivityIndicator size="small" color={ink} />}
                    <Pressable accessibilityRole="button" accessibilityLabel="Close analytics" onPress={onClose} hitSlop={6}
                        style={({ pressed }) => [s.close, { backgroundColor: raised }, pressed && s.pressed]}>
                        <Ionicons name="close" size={20} color={ink} />
                    </Pressable>
                </View>
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: Math.max(insets.bottom, 14) }}>
                    <View accessibilityRole="tablist" accessibilityLabel="Show clips by" style={[s.totals, tight && { gap: 10 }]}>
                        {metrics.map(item => {
                            const on = item.key === sort;
                            const value = total[item.key];
                            return <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: on }}
                                accessibilityLabel={unavailable ? `${item.many}, unavailable` : `${value.toLocaleString('en')} ${value === 1 ? item.one : item.many}`}
                                onPress={() => { setPicked(item.key); setChosen(undefined); }}
                                style={({ pressed }) => [s.total, pressed && !on && s.pressed]}>
                                <Text style={{ color: ink, fontFamily: on ? p.fonts.semibold : p.fonts.medium, fontSize: on ? big : small,
                                    lineHeight: on ? big : small + 6, letterSpacing: on ? -big * 0.035 : -0.4, fontVariant: ['tabular-nums'] }}>
                                    {on && !unavailable && value > 0 ? <CountUp value={value} format={shown} /> : shown(value)}</Text>
                                <Text style={{ color: on ? ink : quiet, fontFamily: on ? p.fonts.semibold : p.fonts.regular, fontSize: 14, lineHeight: 20 }}>
                                    {value === 1 && !unavailable ? item.one : item.many}</Text>
                            </Pressable>;
                        })}
                    </View>
                    <Text style={[s.about, { color: quiet, fontFamily: p.fonts.regular }]}>{about}</Text>

                    {unavailable && !waiting ? button('Try again', onRetry) : !videos.length && !waiting ? button('Publish a clip', onCreate) : null}

                    {!unavailable && !!selected && <>
                        <View style={{ marginHorizontal: -gutter }}>
                            <ClipRing key={sort} clips={clips} sort={sort} icon={metric.icon} unit={value => value === 1 ? metric.one : metric.many}
                                height={field} ground={ground} onFront={setChosen} onOpen={onVideo} />
                        </View>
                        <View style={s.clip}>
                            <View style={s.clipText}>
                                <Text numberOfLines={2} style={[s.clipTitle, { color: ink, fontFamily: p.fonts.semibold }]}>{selected.title}</Text>
                                <View style={s.clipCounts}>
                                    {metrics.map(item => {
                                        const value = activityCount(selected[item.key]);
                                        return <View key={item.key} accessible accessibilityLabel={`${value} ${value === 1 ? item.one : item.many}`} style={s.clipCount}>
                                            <TechIcon name={item.icon} size={15} color={value ? ink : quiet} filled={item.icon === 'spark' && value > 0} />
                                            <Text style={{ color: value ? ink : quiet, fontFamily: p.fonts.medium, fontSize: 14, fontVariant: ['tabular-nums'] }}>{formatActivity(value)}</Text>
                                        </View>;
                                    })}
                                </View>
                            </View>
                            <View>{button('Watch', () => onVideo(selected.id))}</View>
                        </View>
                    </>}

                    <View style={[s.footer, { borderTopColor: line }]}>
                        <Pressable accessibilityRole="button" onPress={onTheses} style={({ pressed }) => [s.theses, pressed && s.pressed]}>
                            <Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 14 }}>
                                {posts.length} {posts.length === 1 ? 'thesis' : 'theses'}{thesisReplies > 0 ? `, ${thesisReplies.toLocaleString('en')} ${thesisReplies === 1 ? 'reply' : 'replies'}` : ''}
                            </Text>
                            <TechIcon name="out" size={14} color={ink} />
                        </Pressable>
                        <Text style={{ color: quiet, fontFamily: p.fonts.regular, fontSize: 13 }}>Only you see this</Text>
                    </View>
                </ScrollView>
            </View>
        </View>
    </Modal>;
}

const s = StyleSheet.create({
    stage: { flex: 1, backgroundColor: 'rgba(20,30,46,0.46)', justifyContent: 'center', alignItems: 'center' },
    stageSheet: { justifyContent: 'flex-end' },
    panel: { width: '100%', maxHeight: '100%', overflow: 'hidden' },
    sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28 },
    dialog: { maxWidth: 780, borderRadius: 28 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 16 },
    title: { flex: 1, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
    close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.6 },
    totals: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginTop: 10, zIndex: 2 },
    total: { minHeight: 48, minWidth: 40, justifyContent: 'flex-end', ...(Platform.OS === 'web' ? { cursor: 'pointer' } as object : null) },
    about: { fontSize: 15, lineHeight: 21, marginTop: 8, marginBottom: 14, zIndex: 2 },
    button: { alignSelf: 'flex-start', minHeight: 44, borderRadius: 22, paddingHorizontal: 20, justifyContent: 'center' },
    clip: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 14, minHeight: 72, zIndex: 2 },
    clipText: { flex: 1, minWidth: 0, gap: 6 },
    clipTitle: { fontSize: 18, lineHeight: 23, letterSpacing: -0.3 },
    clipCounts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2 },
    clipCount: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14, borderTopWidth: StyleSheet.hairlineWidth },
    theses: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48 },
});
