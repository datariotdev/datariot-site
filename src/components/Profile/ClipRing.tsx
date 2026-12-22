import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { usePalette } from '../../design-system/palette';
import { activityCount, formatActivity, type ActivitySort, type ActivityVideo } from '../../lib/utils/creatorActivity';
import { CLOSED_FROM, ringIndex, ringRest, ringStep, ringTarget } from '../../lib/utils/clipRing';
import { TechIcon, type TechIconName } from '../UI/TechIcon';
import { InlineVideo } from '../VideoPlayer/InlineVideo';
import { ProfilePreview } from './ProfilePreview';

type Props = {
    clips: ActivityVideo[]; sort: ActivitySort; icon: TechIconName; unit: (value: number) => string;
    height: number; ground: string; onFront: (id: string) => void; onOpen: (id: string) => void;
};
const PERSPECTIVE = 900;

/** The clips stand in a ring that turns under the finger; the one in front comes alive. */
export function ClipRing({ clips: ranked, sort, icon, unit, height, ground, onFront, onOpen }: Props) {
    const still = useReducedMotion();
    const count = ranked.length;
    // An open arc has the leader in its middle; a closed ring starts from it.
    const start = count >= 3 && count < CLOSED_FROM ? 1 : 0;
    const clips = useMemo(() => start ? [ranked[1], ranked[0], ...ranked.slice(2)] : ranked, [ranked, start]);
    const cardHeight = Math.round(height / 1.14);
    const cardWidth = Math.round(cardHeight * 0.68);
    const step = ringStep(count);
    const radius = count >= CLOSED_FROM ? Math.max(cardWidth * 0.95, (cardWidth * 1.06) / (2 * Math.tan(step / 2))) : cardWidth * 1.12;
    const position = useSharedValue(still ? start : start - Math.min(count - 1, 4) * (count >= CLOSED_FROM ? 1 : 0.35));
    const grabbed = useSharedValue(0);
    const dragged = useSharedValue(false);
    const [front, setFront] = useState(start);
    const [live, setLive] = useState(false);

    useEffect(() => {
        if (!still) position.set(withTiming(start, { duration: 1100, easing: Easing.out(Easing.exp) }));
    }, [position, start, still]);
    // The front clip plays silently once the ring has come to rest.
    useEffect(() => {
        if (still) return;
        const timer = setTimeout(() => setLive(true), 900);
        return () => { clearTimeout(timer); setLive(false); };
    }, [front, still]);

    const face = (index: number) => {
        if (index === front) return;
        setFront(index);
        onFront(clips[index].id);
    };
    const settle = (to: number, velocity = 0) => {
        position.set(still ? to : withSpring(to, { damping: 22, stiffness: 150, mass: 0.9, velocity }));
        face(ringIndex(to, count));
    };
    const perClip = cardWidth * 0.8;
    const pan = Gesture.Pan().runOnJS(true).activeOffsetX([-8, 8]).failOffsetY([-14, 14]).enabled(count > 1)
        .onBegin(() => { dragged.set(false); })
        .onStart(() => { dragged.set(true); grabbed.set(position.get()); })
        .onUpdate(event => {
            let to = grabbed.get() - event.translationX / perClip;
            // An open arc resists at its ends.
            if (count < CLOSED_FROM) to = to < 0 ? to * 0.3 : to > count - 1 ? count - 1 + (to - count + 1) * 0.3 : to;
            position.set(to);
            face(ringIndex(to, count));
        })
        .onEnd(event => { const speed = -event.velocityX / perClip; settle(ringRest(position.get(), speed, count), speed); });

    const press = (index: number) => {
        if (dragged.get()) { dragged.set(false); return; }
        if (index === front) onOpen(clips[index].id);
        else settle(ringTarget(position.get(), index, count));
    };

    return <GestureHandlerRootView style={{ height }}>
        {Platform.OS === 'web' && <View key={clips[front].id} pointerEvents="none" style={[s.glow, { left: '6%', right: '6%' }, glow]}>
            <ProfilePreview thumbnail={clips[front].thumbnailUrl} videoUrl={clips[front].videoUrl} title="" />
        </View>}
        <GestureDetector gesture={pan} touchAction="pan-y">
            <View style={s.stage}>
                {clips.map((clip, i) => <RingCard key={clip.id} clip={clip} index={i} position={position} step={step} radius={radius}
                    width={cardWidth} height={cardHeight} ground={ground} icon={icon} value={activityCount(clip[sort])} unit={unit}
                    front={i === front} live={live && i === front} onPress={() => press(i)} />)}
            </View>
        </GestureDetector>
    </GestureHandlerRootView>;
}

type CardProps = {
    clip: ActivityVideo; index: number; position: SharedValue<number>; step: number; radius: number; width: number; height: number;
    ground: string; icon: TechIconName; value: number; unit: (value: number) => string; front: boolean; live: boolean; onPress: () => void;
};
function RingCard({ clip, index, position, step, radius, width, height, ground, icon, value, unit, front, live, onPress }: CardProps) {
    const p = usePalette();
    const [playing, setPlaying] = useState(false);
    const place = useAnimatedStyle(() => {
        const angle = (index - position.value) * step;
        const depth = 1 - Math.cos(angle);
        const scale = PERSPECTIVE / (PERSPECTIVE + radius * depth);
        return {
            zIndex: Math.round(200 - depth * 100),
            transform: [
                { perspective: PERSPECTIVE },
                { translateX: radius * Math.sin(angle) * scale },
                // Seen a little from above, so the far side of the ring shows over the front.
                { translateY: height * (0.06 - depth * 0.14) },
                { scale },
                { rotateY: `${angle}rad` },
            ],
        };
    });
    const haze = useAnimatedStyle(() => ({ opacity: Math.min(0.8, Math.pow(1 - Math.cos((index - position.value) * step), 1.4) * 0.42) }));
    const label = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.cos((index - position.value) * step) * 1.6 - 0.6) }));

    return <Animated.View style={[s.card, { width, height, marginLeft: -width / 2, marginTop: -height / 2 }, place]}>
        <Pressable accessibilityRole="button" onPress={onPress} accessibilityState={{ selected: front }}
            accessibilityLabel={`${front ? 'Play' : 'Show'} ${clip.title}, ${value.toLocaleString('en')} ${unit(value)}`}
            style={[s.face, { backgroundColor: p.cardHigh }, front && s.lifted]}>
            <View style={s.media}>
                <ProfilePreview thumbnail={clip.thumbnailUrl} videoUrl={clip.videoUrl} title={clip.title} />
                {live && !!clip.videoUrl && <View style={[StyleSheet.absoluteFill, { opacity: playing ? 1 : 0 }]}>
                    <InlineVideo url={clip.videoUrl} playing muted onFirstFrame={() => setPlaying(true)} onError={() => setPlaying(false)} />
                </View>}
                <LinearGradient pointerEvents="none" colors={['rgba(20,28,41,0)', 'rgba(20,28,41,0.78)']} style={s.shade} />
                <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ground }, haze]} />
                <Animated.View pointerEvents="none" style={[s.value, label]}>
                    <Text style={[s.valueText, { fontFamily: p.fonts.semibold, fontSize: Math.round(width * 0.2), lineHeight: Math.round(width * 0.23) }]}>{formatActivity(value)}</Text>
                    <TechIcon name={icon} size={Math.round(width * 0.11)} color="#FFFFFF" filled={icon === 'spark'} />
                </Animated.View>
            </View>
        </Pressable>
    </Animated.View>;
}

const glow = {
    filter: 'blur(44px) saturate(1.5)', opacity: 0.62,
    animationKeyframes: { from: { opacity: 0 }, to: { opacity: 0.62 } }, animationDuration: '700ms', animationTimingFunction: 'ease-out',
} as object;
const s = StyleSheet.create({
    glow: { position: 'absolute', top: '12%', bottom: '6%', borderRadius: 999, overflow: 'hidden' },
    stage: { flex: 1, ...(Platform.OS === 'web' ? { cursor: 'grab', userSelect: 'none' } as object : null) },
    card: { position: 'absolute', left: '50%', top: '50%' },
    face: { flex: 1, borderRadius: 20 },
    lifted: { boxShadow: '0px 22px 34px -14px rgba(20, 30, 46, 0.55)' },
    media: { flex: 1, borderRadius: 20, overflow: 'hidden' },
    shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' },
    value: { position: 'absolute', left: 14, right: 14, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
    valueText: { color: '#FFFFFF', letterSpacing: -0.8 },
});
