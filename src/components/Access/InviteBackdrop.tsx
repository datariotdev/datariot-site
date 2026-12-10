import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { usePalette } from '../../design-system/palette';
import { startVoxelField, VOXEL_DARK, VOXEL_LIGHT } from './voxelField';

/** Behind the invite card: an orbiting field of pixel columns (web), with a fade so the card reads. */
export function InviteBackdrop() {
    const p = usePalette();
    const ref = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        if (Platform.OS !== 'web' || !ref.current) return;
        const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        return startVoxelField(ref.current, p.isDark ? VOXEL_DARK : VOXEL_LIGHT, { still });
    }, [p.isDark]);

    return <View pointerEvents="none" style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants" aria-hidden>
        {Platform.OS === 'web' && React.createElement('canvas', { ref, style: { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' } })}
        <LinearGradient colors={[p.bg, p.isDark ? 'rgba(7,8,12,0.55)' : 'rgba(244,247,252,0.5)', 'rgba(0,0,0,0)']} locations={[0, 0.2, 0.42]} style={StyleSheet.absoluteFill} />
    </View>;
}
