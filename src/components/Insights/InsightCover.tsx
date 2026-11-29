import React, { memo } from 'react';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { Insight } from '@lib/insights';
import { COVER_GRADIENTS } from './insightTheme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * Article artwork drawn in code: a dark field, faint orbit rings and the article's glyph.
 * We don't borrow stock photos, so every cover is ours and loads instantly.
 */
export const InsightCover = memo(({ insight, size = 'card' }: { insight: Insight; size?: 'card' | 'hero' | 'banner' }) => {
    const [from, to] = COVER_GRADIENTS[insight.category];
    const card = size === 'card';
    const glyph = card ? 64 : 132;
    const ring = card ? 150 : 300;
    // On large covers text runs over the art, so the glyph and rings recede to a watermark.
    const glyphColor = card ? 'rgba(232, 240, 252, 0.88)' : 'rgba(232, 240, 252, 0.14)';
    const ringColor = card ? 'rgba(214, 228, 248, 0.12)' : 'rgba(214, 228, 248, 0.07)';
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <LinearGradient colors={[from, to]} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={[styles.orbit, card ? styles.orbitCard : styles.orbitLarge]}>
                {[1, 0.72, 0.44].map(scale => (
                    <View key={scale} style={[styles.ring, {
                        width: ring * scale, height: ring * scale, borderRadius: (ring * scale) / 2, borderColor: ringColor,
                    }]} />
                ))}
                <Ionicons name={insight.icon as IconName} size={glyph} color={glyphColor} />
            </View>
            <LinearGradient
                colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 0.7 }}
                style={StyleSheet.absoluteFill}
            />
        </View>
    );
});
InsightCover.displayName = 'InsightCover';

const styles = StyleSheet.create({
    orbit: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
    orbitCard: { right: -18, top: 0, bottom: 0, width: 190 },
    orbitLarge: { right: -40, top: -30, bottom: -30, width: 360 },
    ring: { position: 'absolute', borderWidth: 1 },
});
