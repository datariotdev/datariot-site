import React, { memo, useEffect, useImperativeHandle, useState, type Ref } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { usePalette } from '../../design-system/palette';
import { activityCount, type ActivityVideo } from '../../lib/utils/creatorActivity';
import { dialIndex, dialMarks, dialMonths, dialRest, dialTarget, dialValue, rayShare, REACTIONS, type DialMetric } from '../../lib/utils/clipDial';

export interface DialHandle { goTo: (index: number) => void }
export type DialColors = Record<'likes' | 'comments' | 'saved' | 'views' | 'mark' | 'free' | 'window' | 'face' | 'hub' | 'ring' | 'text', string>;
type Props = {
    clips: ActivityVideo[]; metric: DialMetric; size: number; colors: DialColors; start: number;
    label: string; valueText: string; onClip: (index: number) => void; dialRef?: Ref<DialHandle>; children: React.ReactNode;
};
const LONGEST = 0.21;
const MARK = 13;

/** Every clip is a ray of one round scale. Turning the scale brings a clip under the window at the top. */
export function ClipDial({ clips, metric, size, colors, start, label, valueText, onClip, dialRef, children }: Props) {
    const still = useReducedMotion();
    const count = clips.length;
    const step = 360 / dialMarks(count);
    const long = Math.round(size * LONGEST);
    const inner = Math.round(size / 2 - long - 8);
    const turn = useSharedValue(still ? start : start - 26);
    const last = useSharedValue(0);
    const [grown, setGrown] = useState(still);

    useEffect(() => {
        if (still) return;
        const frame = requestAnimationFrame(() => setGrown(true));
        turn.set(withTiming(start, { duration: 1500, easing: Easing.out(Easing.exp) }));
        return () => cancelAnimationFrame(frame);
        // Only the opening turn: later the owner's hand decides.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const settle = (to: number, velocity = 0) => {
        turn.set(still ? to : withSpring(to, { damping: 26, stiffness: 120, mass: 0.9, velocity }));
        onClip(dialIndex(to, count));
    };
    useImperativeHandle(dialRef, () => ({ goTo: index => settle(dialTarget(turn.get(), index, count)) }));

    const angleAt = (x: number, y: number) => (Math.atan2(y - size / 2, x - size / 2) * 180) / Math.PI;
    const spin = Gesture.Pan().runOnJS(true).minDistance(4).enabled(count > 1)
        .onStart(event => { last.set(angleAt(event.x, event.y)); })
        .onUpdate(event => {
            const now = angleAt(event.x, event.y);
            const moved = ((now - last.get() + 540) % 360) - 180;
            last.set(now);
            const before = dialIndex(turn.get(), count);
            const free = turn.get() - moved / step;
            const to = dialRest(free, count) === Math.round(free) ? free : turn.get() - (moved / step) * 0.2;
            turn.set(to);
            const at = dialIndex(to, count);
            if (at === before) return;
            onClip(at);
            // A light click under the finger when a ray passes the window.
            if (Platform.OS === 'web' && dialValue(clips[at], metric) > 0) navigator.vibrate?.(6);
        })
        .onEnd(event => {
            const dx = event.x - size / 2, dy = event.y - size / 2;
            const radius = Math.max(40, Math.hypot(dx, dy));
            const speed = -((dx * event.velocityY - dy * event.velocityX) / (radius * radius)) * (180 / Math.PI) / step;
            settle(dialRest(turn.get() + Math.max(-30, Math.min(30, speed * 0.22)), count), Math.max(-90, Math.min(90, speed)));
        });
    const rotation = useAnimatedStyle(() => ({ transform: [{ rotate: `${-turn.value * step}deg` }] }));

    return <GestureDetector gesture={spin} touchAction="none">
        <View accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: valueText }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={event => settle(dialRest(turn.get() + (event.nativeEvent.actionName === 'increment' ? 1 : -1), count))}
            style={[s.dial, { width: size, height: size }]}>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: size / 2, backgroundColor: colors.face, borderWidth: 1, borderColor: colors.ring }]} />
            <View pointerEvents="none" style={[s.scale, { left: size / 2 - inner - long / 2, top: size / 2 - inner - long / 2, width: inner * 2 + long, height: inner * 2 + long, borderRadius: size, borderColor: colors.ring }]} />
            <View pointerEvents="none" style={[s.window, { backgroundColor: colors.window, height: long + 16, left: size / 2 - 14, top: 0 }]} />
            <View pointerEvents="none" style={[s.hub, { left: size / 2 - inner + 9, top: size / 2 - inner + 9, width: inner * 2 - 18, height: inner * 2 - 18, borderRadius: inner, backgroundColor: colors.hub }]} />
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, rotation]}>
                <Rays clips={clips} metric={metric} grown={grown} step={step} inner={inner} long={long} center={size / 2} colors={colors} />
            </Animated.View>
            <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, s.center]}>{children}</View>
        </View>
    </GestureDetector>;
}

type RaysProps = { clips: ActivityVideo[]; metric: DialMetric; grown: boolean; step: number; inner: number; long: number; center: number; colors: DialColors };
const Rays = memo(function Rays({ clips, metric, grown, step, inner, long, center, colors }: RaysProps) {
    const p = usePalette();
    const marks = dialMarks(clips.length);
    const values = clips.map(clip => dialValue(clip, metric));
    const most = Math.max(...values);
    const width = Math.max(2, Math.min(7, ((2 * Math.PI * inner) / marks) * 0.56));
    // A month is written where it begins, if there is room for the word.
    const months = dialMonths(clips.map(clip => clip.createdAt), Math.ceil(19 / step), clips.length >= marks);

    return <>{Array.from({ length: marks }, (_, i) => {
        const clip = clips[i];
        const share = clip ? rayShare(values[i], most) : 0;
        const length = !clip ? 4 : share ? Math.round(long * share) : MARK;
        const parts = !share ? [] : metric === 'all' ? REACTIONS.map(key => ({ key, value: activityCount(clip[key]) })).filter(part => part.value > 0) : [{ key: metric, value: values[i] }];
        return <View key={clip?.id ?? `free-${i}`} style={[s.spoke, { left: center, top: center, transform: [{ rotate: `${i * step}deg` }] }]}>
            <View style={[s.ray, glide, { width: share ? width * 1.7 : width, left: share ? -width * 0.85 : -width / 2, bottom: inner, height: grown ? length : 0, borderRadius: width,
                backgroundColor: share ? 'transparent' : clip ? colors.mark : colors.free, ...(Platform.OS === 'web' ? { transitionDelay: `${Math.round((i / marks) * 420)}ms` } as object : null) }]}>
                {parts.map(part => <View key={part.key} style={{ flexGrow: part.value, flexBasis: 0, minHeight: width, borderRadius: width, backgroundColor: colors[part.key] }} />)}
            </View>
            {months[i] && <Text style={[s.month, { bottom: inner - 29, color: colors.text, fontFamily: p.fonts.medium }]}>{months[i]}</Text>}
        </View>;
    })}</>;
});

const glide = Platform.OS === 'web' ? { transitionProperty: 'height, background-color', transitionDuration: '700ms', transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' } as object : null;
const s = StyleSheet.create({
    dial: { alignSelf: 'center', ...(Platform.OS === 'web' ? { cursor: 'grab', userSelect: 'none' } as object : null) },
    window: { position: 'absolute', width: 28, borderRadius: 14, boxShadow: '0px 8px 18px -6px rgba(40, 54, 76, 0.35)' },
    spoke: { position: 'absolute', width: 0, height: 0 },
    ray: { position: 'absolute', flexDirection: 'column-reverse', gap: 2 },
    month: { position: 'absolute', width: 40, left: -20, textAlign: 'center', fontSize: 11, lineHeight: 14 },
    hub: { position: 'absolute', boxShadow: '0px 18px 34px -12px rgba(40, 54, 76, 0.38), 0px 2px 5px rgba(40, 54, 76, 0.10)' },
    scale: { position: 'absolute', borderWidth: 1 },
    center: { alignItems: 'center', justifyContent: 'center' },
});
