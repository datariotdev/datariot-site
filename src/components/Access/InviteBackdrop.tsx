import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Asset } from 'expo-asset';
import { usePalette } from '../../design-system/palette';
import { HELIX_DARK, HELIX_LIGHT, startClipHelix } from './clipHelix';
import { startBirds } from './birds';

export const INVITE_BG = { light: '#F7F9FC', dark: '#07080C' };

// real Datariot clips from the feed (NASA science shorts), nine vertical cards side by side
const CLIPS = require('../../../assets/invite/clips.jpg');
const CLIP_COUNT = 9;

/** Behind the invite screen (web): an endless spiral of real clips that swipes up like the feed, with the landing's gulls. */
export function InviteBackdrop({ wide }: { wide: boolean }) {
    const p = usePalette();
    const feed = useRef<HTMLCanvasElement | null>(null);
    const sky = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        if (Platform.OS !== 'web' || !feed.current || !sky.current) return;
        const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const stopFeed = startClipHelix(feed.current, p.isDark ? HELIX_DARK : HELIX_LIGHT, {
            atlas: Asset.fromModule(CLIPS).uri, count: CLIP_COUNT, still,
            center: wide ? [0.7, 0.5] : [0.5, 0.3], fill: wide ? 0.95 : 0.6,
        });
        const stopSky = startBirds(sky.current, p.isDark ? 'rgba(232,239,250,0.95)' : 'rgba(7,8,12,0.85)', { still, band: wide ? [0.06, 0.24] : [0.08, 0.34] });
        return () => { stopFeed(); stopSky(); };
    }, [p.isDark, wide]);

    if (Platform.OS !== 'web') return null;
    const solid = p.isDark ? INVITE_BG.dark : INVITE_BG.light;
    const clear = p.isDark ? 'rgba(7,8,12,0)' : 'rgba(247,249,252,0)';
    const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' };
    return <View pointerEvents="none" style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants" aria-hidden>
        {React.createElement('canvas', { ref: feed, style: fill })}
        {!wide && <LinearGradient colors={[clear, clear, solid]} locations={[0, 0.52, 0.66]} style={StyleSheet.absoluteFill} />}
        {React.createElement('canvas', { ref: sky, style: fill })}
    </View>;
}
