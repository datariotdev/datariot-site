import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '../../design-system/palette';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import type { Post } from '../../lib/supabase/hooks/usePosts';
import { activityCount, formatActivity, summarizeActivity, type ActivityVideo } from '../../lib/utils/creatorActivity';
import { dialClips, dialNext, dialValue, type DialMetric } from '../../lib/utils/clipDial';
import { TechIcon } from '../UI/TechIcon';
import { ClipDial, type DialColors, type DialHandle } from './ClipDial';

type Props = {
    onClose: () => void; videos: ActivityVideo[]; posts: Post[]; loading: boolean;
    error: boolean; onRetry: () => void; onVideo: (id: string) => void;
    onTheses: () => void; onCreate: () => void;
};
const kinds = [
    { key: 'likes', one: 'like', many: 'likes' },
    { key: 'comments', one: 'reply', many: 'replies' },
    { key: 'saved', one: 'save', many: 'saves' },
    { key: 'views', one: 'view', many: 'views' },
] as const;
const LIGHT: DialColors = { likes: '#3F78D8', comments: '#28364C', saved: '#8DB6EE', views: '#3F78D8', mark: '#B4CBE9', free: '#D6E3F4', window: '#FFFFFF', face: 'rgba(255,255,255,0.45)', hub: '#FFFFFF', ring: 'rgba(63,120,216,0.16)', text: '#4C5F7D' };
const DARK: DialColors = { likes: '#7FAEF5', comments: '#FFFFFF', saved: '#4F7FCB', views: '#7FAEF5', mark: '#3D506D', free: '#263347', window: '#30435F', face: 'rgba(219,232,248,0.04)', hub: '#1D2A3E', ring: 'rgba(219,232,248,0.11)', text: '#A9BDD9' };

/** Runs from the number on screen to the next one. */
function Rolling({ value }: { value: number }) {
    const still = useReducedMotion();
    const [now, setNow] = useState(still ? value : 0);
    const shown = useRef(now);
    useEffect(() => {
        const from = shown.current, start = Date.now();
        let frame = 0;
        const tick = () => {
            const t = still ? 1 : Math.min(1, (Date.now() - start) / 800);
            shown.current = Math.round(from + (value - from) * (1 - Math.pow(1 - t, 4)));
            setNow(shown.current);
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [value, still]);
    return <>{now < 10000 ? now.toLocaleString('en') : formatActivity(now)}</>;
}

function Round({ icon, label, onPress, color, ground }: { icon: 'chevron-back' | 'chevron-forward' | 'close'; label: string; onPress: () => void; color: string; ground: string }) {
    return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
        style={({ pressed }) => [s.round, { backgroundColor: ground }, pressed && s.pressed]}><Ionicons name={icon} size={20} color={color} /></Pressable>;
}

export function ProfileActivity({ onClose, videos, posts, loading, error, onRetry, onVideo, onTheses, onCreate }: Props) {
    const p = usePalette();
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const compact = width < 860;
    const panel = compact ? width : 880;
    const gutter = compact ? 20 : 36;
    const dial = Math.round(compact ? Math.min(width - 24, height * 0.485, 420) : Math.min(470, height - 150));
    const handle = useRef<DialHandle>(null);

    const clips = useMemo(() => dialClips(videos), [videos]);
    const [metric, setMetric] = useState<DialMetric>('all');
    const values = useMemo(() => clips.map(clip => dialValue(clip, metric)), [clips, metric]);
    const leader = Math.max(0, values.indexOf(Math.max(...values)));
    const [picked, setPicked] = useState<number>();
    const at = Math.min(picked ?? leader, Math.max(0, clips.length - 1));
    const clip = clips[at];

    const totals = summarizeActivity(videos, []);
    const total = { likes: totals.likes, comments: totals.replies, saved: totals.saves, views: totals.views, all: totals.likes + totals.replies + totals.saves };
    const waiting = loading && !videos.length;
    const failed = error && !loading;
    const ready = !waiting && !failed && clips.length > 0;

    const colors = p.isDark ? DARK : LIGHT;
    const ink = p.isDark ? LOGO_ICE : LOGO_INK;
    const quiet = colors.text;
    const lifted = p.isDark ? '#1D2A3E' : '#FFFFFF';
    const word = (key: DialMetric, value: number) => {
        const kind = kinds.find(item => item.key === key);
        return kind ? (value === 1 ? kind.one : kind.many) : value === 1 ? 'reaction' : 'reactions';
    };
    const digits = (total[metric] < 10000 ? total[metric].toLocaleString('en') : formatActivity(total[metric])).length;
    const hub = dial * 0.46;
    const numeral = Math.round(Math.min(dial * 0.27, hub / (Math.max(1.6, digits) * 0.58)));
    const choose = (next: DialMetric) => {
        setMetric(next);
        const list = clips.map(item => dialValue(item, next));
        const best = Math.max(...list);
        if (best > 0) handle.current?.goTo(list.indexOf(best));
    };
    const jump = (direction: 1 | -1) => handle.current?.goTo(dialNext(values, at, direction));
    useEffect(() => {
        if (Platform.OS !== 'web') return;
        const key = (event: KeyboardEvent) => {
            const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
            if (direction && clips.length) handle.current?.goTo((at + direction + clips.length) % clips.length);
        };
        document.addEventListener('keydown', key);
        return () => document.removeEventListener('keydown', key);
    }, [at, clips.length]);

    const got = clip ? kinds.map(kind => ({ kind, value: activityCount(clip[kind.key]) })).filter(({ value }) => value > 0) : [];
    const published = clip?.createdAt ? new Date(clip.createdAt).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
    const several = values.filter(value => value > 0).length > 1;
    const primary = (label: string, onPress: () => void) => <Pressable accessibilityRole="button" onPress={onPress}
        style={({ pressed }) => [s.primary, { backgroundColor: ink }, pressed && s.pressed]}>
        <Text style={{ color: p.isDark ? LOGO_INK : '#FFFFFF', fontFamily: p.fonts.semibold, fontSize: 16 }}>{label}</Text></Pressable>;

    const scale = <View style={{ width: dial, height: dial, alignSelf: 'center' }}>
        <ClipDial key={ready ? 'clips' : 'empty'} clips={ready ? clips : []} metric={metric} size={dial} colors={colors} start={ready ? leader : 0} dialRef={handle} onClip={setPicked}
            label="Clips by publishing date" valueText={clip ? `${clip.title}, ${dialValue(clip, metric)} ${word(metric, dialValue(clip, metric))}` : 'No clips'}>
            {waiting ? <ActivityIndicator color={ink} /> : <View pointerEvents="none" style={{ alignItems: 'center' }}
                accessible accessibilityLabel={ready ? `${total[metric].toLocaleString('en')} ${word(metric, total[metric])}` : undefined}>
                <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: numeral, lineHeight: numeral, letterSpacing: -numeral * 0.045, fontVariant: ['tabular-nums'] }}>
                    {ready ? <Rolling value={total[metric]} /> : failed ? '–' : 0}</Text>
                <Text style={{ color: quiet, fontFamily: p.fonts.medium, fontSize: 16, lineHeight: 22 }}>{word(metric, ready ? total[metric] : 0)}</Text>
            </View>}
        </ClipDial>
    </View>;
    const story = ready ? <View style={[s.story, compact ? { minHeight: 162 } : { minHeight: 232 }]}>
        <Text accessibilityRole="header" numberOfLines={compact ? 2 : 3} style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: compact ? 25 : 34, lineHeight: compact ? 29 : 38, letterSpacing: -0.8 }}>{clip.title}</Text>
        <Text style={{ color: quiet, fontFamily: p.fonts.regular, fontSize: 15, lineHeight: 21, marginTop: 6 }}>
            {got.length ? got.map(({ kind, value }) => `${formatActivity(value)} ${value === 1 ? kind.one : kind.many}`).join(', ') : 'No reactions yet'}{published ? `\n${published}` : ''}</Text>
        <View style={s.actions}>
            {primary('Watch clip', () => onVideo(clip.id))}
            <View style={{ flex: 1 }} />
            {several && <Round icon="chevron-back" label="Previous clip with a result" onPress={() => jump(-1)} color={ink} ground={lifted} />}
            {several && <Round icon="chevron-forward" label="Next clip with a result" onPress={() => jump(1)} color={ink} ground={lifted} />}
        </View>
    </View> : <View style={[s.story, { minHeight: 150 }]}>
        {!waiting && <>
            <Text style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 25, lineHeight: 29, letterSpacing: -0.8 }}>{failed ? 'Your stats didn’t load' : 'The scale is ready for your first clip'}</Text>
            <View style={s.actions}>{failed ? primary('Try again', onRetry) : primary('Publish a clip', onCreate)}</View>
        </>}
    </View>;
    const picker = <View accessibilityRole="tablist" accessibilityLabel="What the rays show" style={[s.picker, { backgroundColor: lifted }]}>
        {[{ key: 'all' as const, one: 'all', many: 'all' }, ...kinds].map(kind => {
            const on = metric === kind.key;
            const value = total[kind.key];
            const name = value === 1 ? kind.one : kind.many;
            return <Pressable key={kind.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={ready ? `${value.toLocaleString('en')} ${name}` : `${kind.many}, unavailable`}
                disabled={!ready} onPress={() => choose(kind.key)} style={({ pressed }) => [s.option, on && { backgroundColor: p.isDark ? '#33476A' : LOGO_ICE }, pressed && !on && s.pressed]}>
                <Text numberOfLines={1} style={{ color: ink, fontFamily: p.fonts.semibold, fontSize: 18, lineHeight: 23, letterSpacing: -0.3 }}>{ready ? formatActivity(value) : '–'}</Text>
                <View style={s.legend}>
                    {kind.key !== 'all' && kind.key !== 'views' && width >= 350 && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors[kind.key] }} />}
                    <Text numberOfLines={1} style={{ color: on ? ink : quiet, fontFamily: on ? p.fonts.medium : p.fonts.regular, fontSize: 13, lineHeight: 17 }}>{name}</Text>
                </View>
            </Pressable>;
        })}
    </View>;
    const foot = <View style={s.foot}>
        <Pressable accessibilityRole="button" onPress={onTheses} style={({ pressed }) => [s.theses, pressed && s.pressed]}>
            <Text style={{ color: ink, fontFamily: p.fonts.medium, fontSize: 14 }}>{posts.length.toLocaleString('en')} {posts.length === 1 ? 'thesis' : 'theses'}</Text>
            <TechIcon name="out" size={14} color={ink} />
        </Pressable>
        <Text style={{ color: quiet, fontFamily: p.fonts.regular, fontSize: 13 }}>Only you see this</Text>
    </View>;
    const top = <View style={s.header}>
        <Text style={{ flex: 1, color: ink, fontFamily: p.fonts.semibold, fontSize: 17, lineHeight: 24 }}>Video analytics</Text>
        {loading && !waiting && <ActivityIndicator size="small" color={ink} />}
        <Round icon="close" label="Close analytics" onPress={onClose} color={ink} ground={lifted} />
    </View>;

    return <Modal visible transparent animationType={compact ? 'slide' : 'fade'} onRequestClose={onClose}>
        <GestureHandlerRootView style={[s.stage, !compact && { padding: 24 }]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Close analytics" onPress={onClose} style={StyleSheet.absoluteFill} />
            <View accessibilityViewIsModal style={[{ width: panel, maxHeight: '100%', overflow: 'hidden' }, compact ? { height: '100%' } : s.dialog]}>
                <LinearGradient colors={p.isDark ? ['#101826', '#182338'] : ['#F7FAFF', LOGO_ICE]} style={StyleSheet.absoluteFill} />
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: gutter, paddingTop: compact ? insets.top + 10 : 20, paddingBottom: Math.max(insets.bottom, compact ? 6 : 14) }}>
                    {compact ? <>
                        {top}
                        <View style={{ flex: 1, justifyContent: 'center', marginHorizontal: -gutter, paddingVertical: 6 }}>{scale}</View>
                        {story}{picker}{foot}
                    </> : <>
                        {top}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 40, paddingVertical: 6 }}>
                            {scale}
                            <View style={{ flex: 1, minWidth: 0, gap: 22 }}>{story}<View>{picker}{foot}</View></View>
                        </View>
                    </>}
                </ScrollView>
            </View>
        </GestureHandlerRootView>
    </Modal>;
}

const s = StyleSheet.create({
    stage: { flex: 1, backgroundColor: 'rgba(20,30,46,0.5)', justifyContent: 'center', alignItems: 'center' },
    dialog: { borderRadius: 30, boxShadow: '0px 40px 80px -30px rgba(20, 30, 46, 0.6)' },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
    round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.6 },
    story: { justifyContent: 'flex-end' },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
    primary: { minHeight: 46, borderRadius: 23, paddingHorizontal: 22, justifyContent: 'center' },
    picker: { flexDirection: 'row', borderRadius: 22, padding: 5, marginTop: 16 },
    option: { flex: 1, minWidth: 0, minHeight: 54, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
    legend: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 4 },
    theses: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
});
