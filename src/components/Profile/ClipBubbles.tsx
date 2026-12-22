import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import { activityCount, formatActivity, type ActivitySort, type ActivityVideo } from '../../lib/utils/creatorActivity';
import { packCircles } from '../../lib/utils/packCircles';
import { ProfilePreview } from './ProfilePreview';

type Props = {
    clips: ActivityVideo[]; sort: ActivitySort; unit: (value: number) => string; height: number;
    selected?: string; onSelect: (id: string) => void; onOpen: (id: string) => void;
};
const GAP = 4;
const calm = Platform.OS === 'web' && typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const glide = Platform.OS === 'web' && !calm ? {
    transitionProperty: 'transform, width, height, border-radius', transitionDuration: '480ms',
    transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
} as object : null;

/** The clips themselves as a chart: the area of a cover follows its count. */
export function ClipBubbles({ clips, sort, unit, height, selected, onSelect, onOpen }: Props) {
    const p = usePalette();
    const [width, setWidth] = useState(0);
    const values = clips.map(clip => activityCount(clip[sort]));
    const circles = packCircles(values, width, height, Math.min(height / 2, 118));
    const uneven = values.some(value => value !== values[0]);

    return <View style={{ height }} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        {circles.map((circle, i) => {
            const clip = clips[i];
            const on = clip.id === selected;
            const size = Math.max(0, circle.r * 2 - GAP * 2);
            return <Pressable key={clip.id} accessibilityRole="button" accessibilityState={{ selected: on }}
                accessibilityLabel={`${on ? 'Play' : 'Show'} ${clip.title}, ${values[i].toLocaleString('en')} ${unit(values[i])}`}
                // The first press shows the clip below, the second plays it.
                onPress={() => on ? onOpen(clip.id) : onSelect(clip.id)}
                style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [s.bubble, glide, {
                    width: size, height: size, borderRadius: size / 2, zIndex: on ? 2 : 1,
                    transform: [{ translateX: circle.x - size / 2 }, { translateY: circle.y - size / 2 }, { scale: pressed ? 0.96 : hovered && !on ? 1.04 : 1 }],
                }]}>
                <View style={[s.cover, { borderRadius: size / 2 }]}>
                    <ProfilePreview thumbnail={clip.thumbnailUrl} videoUrl={clip.videoUrl} title={clip.title} />
                </View>
                {on && <View pointerEvents="none" style={[s.ring, { borderRadius: size / 2 + GAP, borderColor: p.isDark ? LOGO_ICE : '#FFFFFF' }]} />}
                {on && size > 56 && <View pointerEvents="none" style={s.play}><Ionicons name="play" size={16} color={LOGO_INK} style={{ marginLeft: 2 }} /></View>}
                {uneven && size > 40 && <View pointerEvents="none" style={[s.count, { backgroundColor: LOGO_INK }]}>
                    <Text style={[s.countText, { fontFamily: p.fonts.semibold }]}>{formatActivity(values[i])}</Text>
                </View>}
            </Pressable>;
        })}
    </View>;
}

const s = StyleSheet.create({
    bubble: { position: 'absolute', left: 0, top: 0 },
    cover: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
    ring: { position: 'absolute', left: -GAP, right: -GAP, top: -GAP, bottom: -GAP, borderWidth: GAP },
    play: { position: 'absolute', left: '50%', top: '50%', width: 36, height: 36, marginLeft: -18, marginTop: -18, borderRadius: 18,
        backgroundColor: LOGO_ICE, alignItems: 'center', justifyContent: 'center' },
    count: { position: 'absolute', alignSelf: 'center', bottom: -2, minWidth: 24, height: 22, paddingHorizontal: 7, borderRadius: 11,
        alignItems: 'center', justifyContent: 'center' },
    countText: { color: LOGO_ICE, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
});
