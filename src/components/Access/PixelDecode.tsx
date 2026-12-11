import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

/**
 * The landing's "Sharper minds." headline (hx-decode.js), for the app: the plate grows from the left in ten
 * pixel steps, then each letter flickers through pixel noise and lands, left to right with a little jitter.
 * Every few seconds a two-bar glint sweeps the plate. Hover or tap plays it again. Every glyph's width is
 * locked to its final letter first, so the noise never shifts the line. Reduced motion: shown as is.
 */
const NOISE = '█▓▒░▚▞▙▟#%&*+=/<>01';

type Props = {
    text: string;
    style: StyleProp<TextStyle>;   // the headline's type: family, size, line height, tracking
    plate: string;                 // plate colour
    ink: string;                   // letters on the plate
    noise: string;                 // colour of the pixel noise
    glint: number;                 // glint strength, 0..1
    notch: string;                 // page colour for the pixel-notched corners
    align?: 'flex-start' | 'center';
};

export function PixelDecode({ text, style, plate, ink, noise, glint, notch, align = 'flex-start' }: Props) {
    const chars = Array.from(text);
    const [widths, setWidths] = useState<number[]>([]);
    const [shown, setShown] = useState<(string | null)[]>(() => chars.map(() => null));   // null = hidden (armed), else the glyph drawn
    const [noisy, setNoisy] = useState<boolean[]>(() => chars.map(() => false));
    const [steps, setSteps] = useState(0);                                     // plate width in tenths
    const [plateW, setPlateW] = useState(0);
    const [glintX, setGlintX] = useState<number | null>(null);
    const reduce = useRef(false);
    const raf = useRef<number | null>(null);
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
    const measured = useRef<number[]>([]);

    useEffect(() => {
        measured.current = []; setWidths([]); setSteps(0);
        setShown(Array.from(text).map(() => null)); setNoisy(Array.from(text).map(() => false));
    }, [text]);
    useEffect(() => { AccessibilityInfo.isReduceMotionEnabled?.().then(v => { reduce.current = !!v; }).catch(() => {}); }, []);

    const stop = () => {
        if (raf.current != null) cancelAnimationFrame(raf.current);
        raf.current = null;
        timers.current.forEach(clearTimeout); timers.current = [];
    };

    const play = useCallback(() => {
        if (raf.current != null) return;
        stop();
        if (reduce.current) { setSteps(10); setShown(chars); return; }
        // plate: 0 → 10 tenths in 0.5s, in steps
        setSteps(0);
        for (let i = 1; i <= 10; i++) timers.current.push(setTimeout(() => setSteps(i), i * 50));
        // letters: hidden for 120ms, then noise until each one's moment, then the letter
        const plan = chars.map((_, i) => 260 + i * 48 + Math.random() * 220);
        const start = Date.now();
        let last = 0;
        setShown(chars.map(() => null));
        const frame = () => {
            const t = Date.now() - start, tick = t - last > 55;
            let done = true;
            if (tick || t >= plan[plan.length - 1]) {
                last = t;
                setShown(chars.map((ch, i) => ch === ' ' ? ' ' : t >= plan[i] ? ch : t <= 120 ? null : NOISE[(Math.random() * NOISE.length) | 0]));
                setNoisy(chars.map((ch, i) => ch !== ' ' && t > 120 && t < plan[i]));
            }
            chars.forEach((ch, i) => { if (ch !== ' ' && t < plan[i]) done = false; });
            if (done) { setShown(chars); setNoisy(chars.map(() => false)); raf.current = null; return; }
            raf.current = requestAnimationFrame(frame);
        };
        raf.current = requestAnimationFrame(frame);
    }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

    // first play once the glyph widths are locked; replay on a new text
    useEffect(() => {
        if (widths.length !== chars.length) return;
        const id = setTimeout(play, 150);
        return () => { clearTimeout(id); stop(); };
    }, [widths.length, text]); // eslint-disable-line react-hooks/exhaustive-deps

    // glint: after 1.8s, then every 7s, crosses the plate in 24 steps over ~1s
    useEffect(() => {
        if (!plateW || !glint) return;
        let sweep: ReturnType<typeof setInterval> | null = null;
        const run = () => {
            let k = 0;
            sweep = setInterval(() => {
                k++;
                if (k > 24) { if (sweep) clearInterval(sweep); sweep = null; setGlintX(null); return; }
                setGlintX(-0.3 + (k / 24) * 1.4);
            }, 41);
        };
        const first = setTimeout(run, 1800);
        const every = setInterval(run, 7000);
        return () => { clearTimeout(first); clearInterval(every); if (sweep) clearInterval(sweep); };
    }, [plateW, glint]);

    const flat = StyleSheet.flatten(style) ?? {};
    const size = (flat.fontSize as number) ?? 40;
    return <Pressable onHoverIn={play} onPress={play} accessibilityRole="header" accessibilityLabel={text} style={[s.wrap, { alignSelf: align }]}>
        <View style={[s.plateBox, { paddingHorizontal: size * 0.16, paddingTop: size * 0.02, paddingBottom: size * 0.06, marginLeft: -size * 0.16 }]}
            onLayout={e => setPlateW(e.nativeEvent.layout.width)}>
            <View pointerEvents="none" style={[s.plate, { backgroundColor: plate, width: plateW * steps / 10 }]}>
                {steps === 10 && <>{CORNERS.map((pos, i) => <View key={i} style={[s.notch, pos, { backgroundColor: notch }]} />)}</>}
            </View>
            {glintX != null && <View pointerEvents="none" style={[s.glint, { left: glintX * plateW, width: size * 0.16, backgroundColor: `rgba(255,255,255,${0.55 * glint})` }]}>
                <View style={[s.glint2, { left: size * 0.24, width: size * 0.16, backgroundColor: `rgba(255,255,255,${0.3 * glint})` }]} />
            </View>}
            <View style={s.row} aria-hidden importantForAccessibility="no-hide-descendants">
                {chars.map((ch, i) => {
                    const g = shown[i];
                    return <View key={i} style={[s.cell, widths[i] ? { width: widths[i] } : null]}
                        onLayout={widths.length ? undefined : e => {
                            measured.current[i] = e.nativeEvent.layout.width;
                            if (chars.every((_, k) => measured.current[k] != null)) setWidths(chars.map((_, k) => measured.current[k]));
                        }}>
                        <Text style={[style, { color: ink, opacity: g == null ? 0 : 1 },
                            noisy[i] && { fontFamily: 'Doto_900Black', color: noise, transform: [{ scale: 0.8 }] }]}>{g ?? ch}</Text>
                    </View>;
                })}
            </View>
        </View>
    </Pressable>;
}

const CORNERS = [{ top: 0, left: 0 }, { top: 0, right: 0 }, { bottom: 0, left: 0 }, { bottom: 0, right: 0 }];
const s = StyleSheet.create({
    wrap: { alignSelf: 'flex-start', marginTop: 4 },
    plateBox: { position: 'relative', overflow: 'hidden' },
    plate: { position: 'absolute', left: 0, top: 0, bottom: 0 },
    notch: { position: 'absolute', width: 4, height: 4 },
    glint: { position: 'absolute', top: 0, bottom: 0 },
    glint2: { position: 'absolute', top: 0, bottom: 0 },
    row: { flexDirection: 'row' },
    cell: { alignItems: 'center' },
});
