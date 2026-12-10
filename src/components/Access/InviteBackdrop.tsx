import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Asset } from 'expo-asset';
import { usePalette } from '../../design-system/palette';
import { HELIX_DARK, HELIX_LIGHT, startClipHelix } from './clipHelix';
import { startBirds } from './birds';

export const INVITE_BG = { light: '#F7F9FC', dark: '#07080C' };

// real Datariot clips from the feed (NASA science shorts), nine vertical cards side by side, in this order
const CLIPS = require('../../../assets/invite/clips.jpg');
const TITLES = [
    'Lava Fountains at Kīlauea', 'A 3D-Printed Rocket Engine Fires', 'A Hurricane Seen in 3D', 'How Alaska’s Columbia Glacier Changed',
    'How Solar Flares Affect Earth', 'Ingenuity’s Third Flight on Mars', 'Asteroid Bennu in 3D', 'Webb Unfolds Its Solar Array', 'A Hurricane Seen in 3D',
];
const MONO = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', default: 'monospace' });
const TOP = 64;   // px kept clear for the brand row

/**
 * Behind the invite screen (web): an endless spiral of real clips that swipes up like the feed, the landing's
 * gulls, and a "now playing" caption that decodes the title of the clip in front. On phones the spiral lives
 * in the space above the text (`stageEnd`, px from the top), and follows it when the keyboard opens.
 */
export function InviteBackdrop({ wide, stageEnd, height }: { wide: boolean; stageEnd: number; height: number }) {
    const p = usePalette();
    const feed = useRef<HTMLCanvasElement | null>(null);
    const sky = useRef<HTMLCanvasElement | null>(null);
    const stage = useRef({ end: stageEnd, height, wide });
    stage.current = { end: stageEnd, height, wide };
    const [focus, setFocus] = useState(0);

    useEffect(() => {
        if (Platform.OS !== 'web' || !feed.current || !sky.current) return;
        const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const stopFeed = startClipHelix(feed.current, p.isDark ? HELIX_DARK : HELIX_LIGHT, {
            atlas: Asset.fromModule(CLIPS).uri, count: TITLES.length, still, onFocus: setFocus,
            layout: () => {
                const { end, height: h, wide: w } = stage.current;
                if (w || !h) return { center: [0.7, 0.5], fill: 0.95 };
                const top = TOP / h, room = Math.max(0.22, Math.min(end / h, 0.7) - top - 0.06);
                return { center: [0.5, top + room * 0.52], fill: room * 1.75 };   // bigger than the room: the fade and the brand row trim it
            },
        });
        const stopSky = startBirds(sky.current, p.isDark ? 'rgba(232,239,250,0.95)' : 'rgba(7,8,12,0.85)', { still, band: wide ? [0.06, 0.24] : [0.09, 0.26] });
        return () => { stopFeed(); stopSky(); };
    }, [p.isDark, wide]);

    if (Platform.OS !== 'web') return null;
    const solid = p.isDark ? INVITE_BG.dark : INVITE_BG.light;
    const clear = p.isDark ? 'rgba(7,8,12,0)' : 'rgba(247,249,252,0)';
    const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' };
    const end = height ? Math.min(0.98, Math.max(0.2, stageEnd / height)) : 0.62;
    const text = p.isDark ? '#F4F7FC' : '#07080C', faint = p.isDark ? 'rgba(244,247,252,0.42)' : 'rgba(7,8,12,0.45)';
    return <View pointerEvents="none" style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants" aria-hidden>
        {React.createElement('canvas', { ref: feed, style: fill })}
        {/* phones melt away under the brand row and above the caption */}
        {!wide && <LinearGradient colors={[solid, clear, clear, solid]} locations={[TOP / Math.max(1, height), (TOP + 36) / Math.max(1, height), Math.max(0.2, end - 0.15), Math.max(0.21, end - 0.07)]} style={StyleSheet.absoluteFill} />}
        {React.createElement('canvas', { ref: sky, style: fill })}
        <View style={[s.playing, wide ? s.playingWide : { top: Math.max(TOP + 40, stageEnd - 60) }]}>
            <Text style={[s.mono, { color: faint }]}>▶ NOW PLAYING · {String(focus + 1).padStart(2, '0')}/{String(TITLES.length).padStart(2, '0')}</Text>
            <Decode text={TITLES[focus]} style={[s.mono, s.title, { color: text }]} />
        </View>
    </View>;
}

/** The landing's decode: the new title resolves out of scrambled glyphs, left to right. */
function Decode({ text, style }: { text: string; style: any }) {
    const [shown, setShown] = useState(text);
    useEffect(() => {
        const glyphs = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789#%&*+=/<>';
        const up = text.toUpperCase();
        let frame = 0;
        const id = setInterval(() => {
            frame++;
            const solved = Math.floor(frame * 1.6);
            setShown(up.split('').map((ch, i) => i < solved || ch === ' ' ? ch : glyphs[(Math.random() * glyphs.length) | 0]).join(''));
            if (solved >= up.length) clearInterval(id);
        }, 28);
        return () => clearInterval(id);
    }, [text]);
    return <Text numberOfLines={1} style={style}>{shown}</Text>;
}

const s = StyleSheet.create({
    playing: { position: 'absolute', left: 22, right: 22, alignItems: 'center', gap: 5 },
    playingWide: { left: '50%', right: '10%', bottom: '7%' },
    mono: { fontFamily: MONO, fontSize: 9.5, letterSpacing: 1.8 },
    title: { fontSize: 11, fontWeight: '700' },
});
