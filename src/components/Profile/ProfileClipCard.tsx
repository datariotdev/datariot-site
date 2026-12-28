import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePalette } from '../../design-system/palette';
import { LikeStar } from '../Notifications/ActivityBell';
import { ProfilePreview } from './ProfilePreview';
import type { Video } from '../../lib/supabase/hooks/useVideos';

export interface ProfileClipCardProps {
    item: Video | {
        id?: string;
        title?: string;
        thumbnailUrl?: string;
        videoUrl?: string;
        views?: number;
        likes?: number;
        duration?: number;
        category?: string;
    };
    width: number;
    compact?: boolean;
    onPress: () => void;
    fallback?: React.ReactNode;
}

function formatCount(count?: number): string {
    if (!count) return '0';
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toLocaleString();
}

function formatDuration(seconds?: number): string | null {
    if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return null;
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function ProfileClipCard({ item, width, compact = false, onPress, fallback }: ProfileClipCardProps) {
    const p = usePalette();
    const [hovered, setHovered] = useState(false);
    const duration = formatDuration(item.duration);
    const category = item.category ? item.category.replace(/[_-]/g, ' ') : null;
    const likes = 'likes' in item && typeof item.likes === 'number' ? item.likes : 0;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Play ${item.title || 'clip'}`}
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            style={({ pressed }) => [
                styles.card,
                compact ? styles.compact : styles.desktopCard,
                {
                    width,
                    backgroundColor: p.cardHigh,
                    borderColor: hovered
                        ? LOGO_ICE
                        : (compact ? 'transparent' : p.border),
                    shadowColor: p.isDark ? '#000000' : LOGO_INK,
                    shadowOpacity: hovered ? (p.isDark ? 0.45 : 0.16) : 0,
                    shadowRadius: hovered ? 18 : 0,
                    shadowOffset: { width: 0, height: hovered ? 6 : 0 },
                    transform: [
                        { translateY: hovered && !compact ? -3 : 0 },
                        { scale: pressed ? 0.98 : hovered && !compact ? 1.01 : 1 },
                    ],
                },
            ]}
        >
            {/* Media Content */}
            <View style={StyleSheet.absoluteFill}>
                {item.thumbnailUrl || item.videoUrl ? (
                    <ProfilePreview
                        key={`${item.id}-${item.thumbnailUrl}-${item.videoUrl}`}
                        thumbnail={item.thumbnailUrl}
                        videoUrl={item.videoUrl}
                        title={item.title || 'clip'}
                    />
                ) : fallback ?? (
                    <View style={[styles.placeholderCard, { backgroundColor: p.cardHigh }]}>
                        <Feather name="play" size={24} color={p.faint} />
                    </View>
                )}
            </View>

            {/* Gradient Overlay */}
            <LinearGradient
                colors={['transparent', 'rgba(0, 0, 0, 0.25)', 'rgba(0, 0, 0, 0.88)']}
                locations={[0.25, 0.6, 1]}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
            />

            {/* Top Badges */}
            <View style={styles.topRow} pointerEvents="none">
                {category && !compact ? (
                    <View style={styles.categoryBadge}>
                        <Text numberOfLines={1} style={[styles.categoryText, { fontFamily: p.fonts.medium }]}>
                            {category}
                        </Text>
                    </View>
                ) : <View />}

                {duration && (
                    <View style={styles.durationBadge}>
                        <Text style={[styles.durationText, { fontFamily: p.fonts.tech }]}>
                            {duration}
                        </Text>
                    </View>
                )}
            </View>

            {/* Hover Center Play Button (Web) */}
            {hovered && !compact && (
                <View style={styles.centerPlay} pointerEvents="none">
                    <View style={styles.playCircle}>
                        <Ionicons name="play" size={18} color="#FFFFFF" style={{ marginLeft: 2 }} />
                    </View>
                </View>
            )}

            {/* Bottom Content: Title & Views */}
            <View style={styles.bottomContent} pointerEvents="none">
                {!compact && item.title ? (
                    <Text
                        numberOfLines={2}
                        style={[
                            styles.title,
                            { fontFamily: p.fonts.semibold },
                        ]}
                    >
                        {item.title}
                    </Text>
                ) : null}

                <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                        <Ionicons name="play" size={10} color="#FFFFFF" />
                        <Text style={[styles.metaText, { fontFamily: p.fonts.medium }]}>
                            {formatCount(item.views)}
                        </Text>
                    </View>

                    {likes > 0 && !compact ? (
                        <>
                            <View style={styles.metaDot} />
                            <View style={styles.metaItem}>
                                <LikeStar size={13} color={LOGO_ICE} />
                                <Text style={[styles.metaText, { fontFamily: p.fonts.medium }]}>
                                    {formatCount(likes)}
                                </Text>
                            </View>
                        </>
                    ) : null}
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        aspectRatio: 1 / 1.35,
        overflow: 'hidden',
        position: 'relative',
        cursor: 'pointer' as any,
    },
    desktopCard: {
        borderRadius: 14,
        borderWidth: 1,
    },
    compact: {
        borderRadius: 0,
        borderWidth: 0,
    },
    placeholderCard: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    topRow: {
        position: 'absolute',
        top: 8,
        left: 8,
        right: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 2,
    },
    categoryBadge: {
        backgroundColor: 'rgba(10, 15, 26, 0.65)',
        backdropFilter: 'blur(8px)' as any,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.14)',
        paddingHorizontal: 7,
        paddingVertical: 3,
        borderRadius: 6,
        maxWidth: '70%',
    },
    categoryText: {
        color: '#FFFFFF',
        fontSize: 9.5,
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },
    durationBadge: {
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)' as any,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        paddingHorizontal: 6,
        paddingVertical: 2.5,
        borderRadius: 5,
    },
    durationText: {
        color: '#FFFFFF',
        fontSize: 10,
    },
    centerPlay: {
        ...(StyleSheet.absoluteFill as any),
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 3,
    },
    playCircle: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
        backdropFilter: 'blur(10px)' as any,
        borderWidth: 1.5,
        borderColor: 'rgba(255, 255, 255, 0.35)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    bottomContent: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 9,
        paddingBottom: 9,
        zIndex: 2,
        gap: 4,
    },
    title: {
        color: '#FFFFFF',
        fontSize: 12.5,
        lineHeight: 16.5,
        textShadowColor: 'rgba(0, 0, 0, 0.6)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    metaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3.5,
    },
    metaText: {
        color: '#FFFFFF',
        fontSize: 10.5,
    },
    metaDot: {
        width: 3,
        height: 3,
        borderRadius: 1.5,
        backgroundColor: 'rgba(255, 255, 255, 0.4)',
    },
});
