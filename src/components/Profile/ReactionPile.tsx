import React, { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { pieceRadius, stepPile, type Body, type Piece, type PieceKind } from '../../lib/utils/reactionPile';
import { ProfilePreview } from './ProfilePreview';

export interface PileHandle { shake: () => void }
type Props = {
    pieces: Piece[]; height: number; selected?: string; label: (piece: Piece) => string;
    onSelect: (id: string) => void; pileRef?: Ref<PileHandle>;
};
/** The platform's own marks as solid shapes; the clip shows through them. */
export const SHAPES: Record<PieceKind, string> = {
    likes: 'M50 3C55 31 69 45 97 50C69 55 55 69 50 97C45 69 31 55 3 50C31 45 45 31 50 3Z',
    comments: 'M20 10H80Q95 10 95 25V63Q95 78 80 78H50L30 95V78H20Q5 78 5 63V25Q5 10 20 10Z',
    saved: 'M30 4H70Q82 4 82 16V96L50 74L18 96V16Q18 4 30 4Z',
    views: 'M24 8Q18 4 18 13V87Q18 96 26 91L90 55Q97 50 90 45Z',
};
const mask = (kind: PieceKind) => {
    const image = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${SHAPES[kind]}' stroke='#000' stroke-width='5' stroke-linejoin='round'/></svg>`)}")`;
    return { maskImage: image, WebkitMaskImage: image, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' } as object;
};
const MASKS = { likes: mask('likes'), comments: mask('comments'), saved: mask('saved'), views: mask('views') };
// A star is mostly points: it is drawn larger than the round body that carries it.
const DRAWN: Record<PieceKind, number> = { likes: 1.42, comments: 1.08, saved: 1.16, views: 1.14 };
const TICK = 1 / 120;
type ViewNode = React.ElementRef<typeof View>;

/** Every reaction is a thing cut out of its clip. They fall, pile up and can be thrown about. */
export function ReactionPile({ pieces, height, selected, label, onSelect, pileRef }: Props) {
    const still = useReducedMotion();
    const [width, setWidth] = useState(0);
    const [shown, setShown] = useState<Piece[]>([]);
    const choosing = !!selected;
    const radius = pieceRadius(pieces.length, width, height);
    const sim = useRef({ bodies: new Map<string, Body>(), nodes: new Map<string, ViewNode>(), frame: 0, last: 0, rest: 0, tilt: 0, held: '', dragged: false,
        field: { width: 0, height: 0 } });

    const draw = useCallback(() => {
        for (const [id, body] of sim.current.bodies) {
            const node = sim.current.nodes.get(id);
            if (!node) continue;
            const base = body.size || 1, scale = body.r / base;
            if (Platform.OS === 'web') {
                (node as unknown as HTMLElement).style.transform = `translate3d(${body.x}px,${body.y}px,0) rotate(${body.angle}rad) scale(${scale})`;
            } else node.setNativeProps({ style: { transform: [{ translateX: body.x }, { translateY: body.y }, { rotate: `${body.angle}rad` }, { scale }] } });
        }
    }, []);
    const wake = useCallback(() => {
        const state = sim.current;
        state.rest = 0;
        const step = () => stepPile([...state.bodies.values()], { ...state.field, tiltX: state.tilt }, TICK);
        const sweep = () => {
            const gone = [...state.bodies].filter(([, b]) => b.leaving && b.y - b.r * 2 > state.field.height).map(([id]) => id);
            if (!gone.length) return;
            gone.forEach(id => state.bodies.delete(id));
            setShown(list => list.filter(piece => !gone.includes(piece.id)));
        };
        if (still) {
            for (let i = 0; i < 700; i++) step();
            sweep(); draw();
            return;
        }
        if (state.frame) return;
        state.last = 0;
        const run = (now: number) => {
            const passed = state.last ? Math.min(0.05, (now - state.last) / 1000) : TICK;
            state.last = now;
            let fastest = 0;
            for (let i = 0, n = Math.max(1, Math.round(passed / TICK)); i < n; i++) fastest = step();
            draw(); sweep();
            state.rest = fastest < 14 ? state.rest + 1 : 0;
            state.frame = state.rest > 30 && !state.held ? 0 : requestAnimationFrame(run);
        };
        state.frame = requestAnimationFrame(run);
    }, [draw, still]);
    useEffect(() => { const state = sim.current; return () => { cancelAnimationFrame(state.frame); state.frame = 0; }; }, []);

    // New pieces come in from above; those no longer wanted drop out through the floor.
    useLayoutEffect(() => {
        if (!width) return;
        const state = sim.current;
        state.field = { width, height };
        const wanted = new Set(pieces.map(piece => piece.id));
        state.bodies.forEach((body, id) => { if (!wanted.has(id)) { body.leaving = true; body.held = undefined; } });
        let queue = 0;
        for (const piece of pieces) {
            const body = state.bodies.get(piece.id);
            if (body) { body.leaving = false; continue; }
            // Spread by the golden ratio: even, but never in rows.
            const at = (queue * 0.618 + 0.3) % 1;
            const x = radius + at * (width - radius * 2), y = -radius * 1.5 - queue * radius * 1.1;
            state.bodies.set(piece.id, { x, y, px: x - (at - 0.5) * 2, py: y - 3, r: radius, size: radius, angle: (at - 0.5) * 2.4, spin: (0.5 - at) * 8 });
            queue++;
        }
        setShown(list => [...pieces, ...list.filter(piece => !wanted.has(piece.id) && state.bodies.has(piece.id))]);
    }, [pieces, width, height, radius]);
    useLayoutEffect(() => {
        if (!width) return;
        sim.current.bodies.forEach((body, id) => { body.size = id === selected && !body.leaving ? radius * 1.45 : radius; });
        draw(); wake();
    }, [shown, selected, radius, width, draw, wake]);

    // Tilting a phone tips the pile, where the browser shares that without asking.
    useEffect(() => {
        if (Platform.OS !== 'web' || still || typeof window === 'undefined' || !('ontouchstart' in window)) return;
        const tip = (event: DeviceOrientationEvent) => {
            const next = Math.max(-0.6, Math.min(0.6, (event.gamma ?? 0) / 45));
            const settled = Math.abs(next) < 0.12 ? 0 : next;
            if (Math.abs(settled - sim.current.tilt) < 0.05) return;
            sim.current.tilt = settled; wake();
        };
        window.addEventListener('deviceorientation', tip);
        return () => window.removeEventListener('deviceorientation', tip);
    }, [still, wake]);

    const kick = useCallback((only?: string) => {
        sim.current.bodies.forEach((body, id) => {
            if (only && id !== only) return;
            const at = ((body.x * 7.3 + body.y) % 100) / 100 - 0.5;
            body.py = body.y + (only ? 5 : 9 + Math.abs(at) * 6); body.px = body.x - (only ? 0 : at * 12);
        });
        wake();
    }, [wake]);
    useImperativeHandle(pileRef, () => ({ shake: () => kick() }), [kick]);

    const [pan] = useState(() => ({
        begin() { sim.current.dragged = false; },
        start(x: number, y: number) {
            const state = sim.current;
            let near = '', best = Infinity;
            state.bodies.forEach((body, id) => {
                const d = Math.hypot(body.x - x, body.y - y) - body.r;
                if (!body.leaving && d < best) { best = d; near = id; }
            });
            if (best > 14) return;
            state.dragged = true; state.held = near;
            state.bodies.get(near)!.held = { x, y };
        },
        move(x: number, y: number) {
            const state = sim.current, body = state.bodies.get(state.held);
            if (body?.held) body.held = { x: Math.max(0, Math.min(state.field.width, x)), y: Math.max(body.r, Math.min(state.field.height, y)) };
        },
        end(vx: number, vy: number) {
            const state = sim.current, body = state.bodies.get(state.held);
            state.held = '';
            if (!body) return;
            body.held = undefined;
            body.px = body.x - vx * TICK; body.py = body.y - vy * TICK;
        },
    }));
    // The callbacks read the simulation only when a finger moves, never while rendering.
    /* eslint-disable react-hooks/refs */
    const drag = Gesture.Pan().runOnJS(true).minDistance(6)
        .onBegin(() => pan.begin())
        .onStart(event => { pan.start(event.x - event.translationX, event.y - event.translationY); wake(); })
        .onUpdate(event => { pan.move(event.x, event.y); wake(); })
        .onFinalize(event => { pan.end(event.velocityX, event.velocityY); wake(); });
    /* eslint-enable react-hooks/refs */
    const press = (id: string) => {
        if (sim.current.dragged) { sim.current.dragged = false; return; }
        onSelect(id); kick(id);
    };

    return <GestureHandlerRootView style={{ height }} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        <GestureDetector gesture={drag} touchAction="none">
            <View style={s.field}>
                {shown.map(piece => {
                    const on = piece.id === selected;
                    const side = radius * 2 * DRAWN[piece.kind];
                    return <View key={piece.id} ref={node => { if (node) sim.current.nodes.set(piece.id, node); else sim.current.nodes.delete(piece.id); }}
                        style={[s.piece, { zIndex: on ? 3 : 1, opacity: on || !choosing ? 1 : 0.42 }, Platform.OS === 'web' && (on ? s.raised : s.resting)]}>
                        <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label(piece)} onPress={() => press(piece.id)}
                            style={[{ position: 'absolute', left: -side / 2, top: -side / 2, width: side, height: side, overflow: 'hidden' },
                                Platform.OS === 'web' ? MASKS[piece.kind] : { borderRadius: piece.kind === 'likes' ? side / 2 : side / 5 }]}>
                            <ProfilePreview thumbnail={piece.clip.thumbnailUrl} videoUrl={piece.clip.videoUrl} title={piece.clip.title} />
                        </Pressable>
                    </View>;
                })}
            </View>
        </GestureDetector>
    </GestureHandlerRootView>;
}

const s = StyleSheet.create({
    field: { flex: 1, overflow: 'hidden', ...(Platform.OS === 'web' ? { cursor: 'grab', userSelect: 'none' } as object : null) },
    piece: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
    resting: { filter: 'drop-shadow(0px 5px 7px rgba(40,54,76,0.28))', willChange: 'transform', transitionProperty: 'opacity', transitionDuration: '220ms' } as object,
    raised: { filter: 'drop-shadow(0px 0px 1px #FFFFFF) drop-shadow(0px 12px 14px rgba(40,54,76,0.45))', willChange: 'transform', transitionProperty: 'opacity', transitionDuration: '220ms' } as object,
});
