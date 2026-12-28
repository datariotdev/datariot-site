/** @jsxImportSource react */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { createClipTouch, createTaps, type TouchActions } from '../../lib/utils/clipGestures';

type Icon = React.ComponentProps<typeof Feather>['name'];
type Touches = { nativeEvent: { touches: unknown } };
const points = (event: Touches) => Array.from(event.nativeEvent.touches as ArrayLike<{ clientX?: number; clientY?: number; pageX: number; pageY: number }>,
    touch => ({ x: touch.clientX ?? touch.pageX, y: touch.clientY ?? touch.pageY }));

/** Touch props for a clip that fills the screen, and `click` for a mouse in a narrow window. */
export function useClipGestures(next: TouchActions) {
    const handlers = useRef(next);
    useEffect(() => { handlers.current = next; });
    // eslint-disable-next-line react-hooks/refs -- read only when a finger lands, never during render.
    const [{ props, click, dispose }] = useState(() => {
        let touchedAt = 0;
        const touch = createClipTouch({
            width: () => handlers.current.width(),
            onTap: () => handlers.current.onTap(),
            onDoubleTap: (x, y) => handlers.current.onDoubleTap(x, y),
            onHold: holding => handlers.current.onHold(holding),
            onComments: () => handlers.current.onComments(),
            onSave: () => handlers.current.onSave(),
            onMute: () => handlers.current.onMute(),
        });
        return {
            dispose: touch.dispose,
            props: {
                onTouchStart: (event: Touches) => { touchedAt = Date.now(); touch.start(points(event)); },
                onTouchMove: (event: Touches) => touch.move(points(event)),
                onTouchEnd: (event: Touches) => { touchedAt = Date.now(); touch.end(points(event).length); },
                onTouchCancel: () => { touchedAt = Date.now(); touch.cancel(); },
            },
            // Browsers send a click after every touch; that one is already counted.
            click: (x: number, y: number) => { if (Date.now() - touchedAt > 800) touch.click({ x, y }); },
        };
    });
    useEffect(() => dispose, [dispose]);
    return { props, click };
}

type Taps = Parameters<typeof createTaps>[0];

/** The same single and double taps for places that only get ordinary clicks. */
export function useTaps(next: Taps) {
    const handlers = useRef(next);
    useEffect(() => { handlers.current = next; });
    // eslint-disable-next-line react-hooks/refs -- read only when a tap lands, never during render.
    const [taps] = useState(() => createTaps({ single: point => handlers.current.single(point), double: point => handlers.current.double(point) }));
    useEffect(() => taps.cancel, [taps]);
    return taps;
}

/** The site's like star, where the clip was tapped. */
export function LikeBurst({ x, y, visible, onDone }: { x: number; y: number; visible: boolean; onDone: () => void }) {
    const [progress] = useState(() => new Animated.Value(0));
    const done = useRef(onDone);
    useEffect(() => { done.current = onDone; });
    useEffect(() => {
        const animation = Animated.timing(progress, { toValue: 1, duration: 720, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
        animation.start(({ finished }) => { if (finished) done.current(); });
        return () => animation.stop();
    }, [progress]);
    return (
        <Animated.View pointerEvents="none" testID="like-burst" style={[s.burst, { left: x - 60, top: y - 70,
            opacity: visible ? progress.interpolate({ inputRange: [0, 0.12, 0.6, 1], outputRange: [0, 1, 1, 0] }) : 0,
            transform: [
                { translateY: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, -34] }) },
                { scale: progress.interpolate({ inputRange: [0, 0.25, 0.42, 1], outputRange: [0.4, 1.18, 1, 1] }) },
            ] }]}>
            <Text style={s.star}>✦</Text>
        </Animated.View>
    );
}

export function GestureNote({ icon, text, top }: { icon: Icon; text: string; top: number }) {
    return (
        <View pointerEvents="none" accessibilityLiveRegion="polite" testID="gesture-note" style={[s.noteRow, { top }]}>
            <View style={s.note}>
                <Feather name={icon} size={15} color="#182940" />
                <Text style={s.noteText}>{text}</Text>
            </View>
        </View>
    );
}

const s = StyleSheet.create({
    burst: { position: 'absolute', width: 120, height: 120, alignItems: 'center', justifyContent: 'center' },
    star: { color: '#DBE8F8', fontSize: 104, lineHeight: 120, includeFontPadding: false,
        textShadowColor: 'rgba(8,9,13,0.55)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 16 },
    noteRow: { position: 'absolute', left: 0, right: 0, zIndex: 210, alignItems: 'center' },
    note: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 34, paddingHorizontal: 13, borderRadius: 11, backgroundColor: '#DBE8F8' },
    noteText: { color: '#182940', fontFamily: 'Outfit_600SemiBold', fontSize: 14 },
});
