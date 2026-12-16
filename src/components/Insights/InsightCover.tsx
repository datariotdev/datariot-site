import React, { memo } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Insight } from '@lib/insights';
import { COVER_GRADIENTS } from './insightTheme';

const photos: Partial<Record<string, ImageSourcePropType>> = {
    'is-testosterone-really-declining': require('../../../assets/insights/testosterone.webp'),
    'the-dopamine-myth': require('../../../assets/insights/dopamine.webp'),
    'the-science-of-human-endurance': require('../../../assets/insights/endurance.webp'),
    'what-happens-when-you-dont-sleep-enough': require('../../../assets/insights/sleep.webp'),
    'can-you-actually-become-smarter': require('../../../assets/insights/intelligence.webp'),
};

export const HERO_INK = '#0C151F';

export const InsightCover = memo(({ insight, size = 'card' }: { insight: Insight; size?: 'card' | 'hero' | 'banner' }) => {
    const photo = photos[insight.slug];
    return (
        <View style={size === 'hero' ? styles.hero : StyleSheet.absoluteFill} pointerEvents="none">
            {photo ? (
                <Image source={photo} accessible={false} resizeMode="cover" style={StyleSheet.absoluteFill} />
            ) : (
                <LinearGradient colors={COVER_GRADIENTS[insight.category]} style={StyleSheet.absoluteFill} />
            )}
            {size === 'hero' && (
                <LinearGradient colors={['rgba(12,21,31,0)', 'rgba(12,21,31,0.78)', HERO_INK]}
                    locations={[0, 0.65, 1]} style={styles.fade} />
            )}
            {size === 'banner' && (
                <LinearGradient colors={['rgba(9,17,27,0.72)', 'rgba(9,17,27,0.9)']} style={StyleSheet.absoluteFill} />
            )}
        </View>
    );
});
InsightCover.displayName = 'InsightCover';

const styles = StyleSheet.create({
    hero: { width: '100%', aspectRatio: 16 / 9, minHeight: 164, maxHeight: 300 },
    fade: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 110 },
});
