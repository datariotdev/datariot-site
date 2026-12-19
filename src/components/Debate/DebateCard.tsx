import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import { TechIcon } from '../UI/TechIcon';
import { Post } from '@lib/supabase/hooks/usePosts';

interface DebateCardProps {
    item: Post;
    onPress?: () => void;
    onDelete?: (id: string) => void;
    isOwnPost?: boolean;
}

const TECH = 'SpaceGrotesk_500Medium';

/** The thesis at the top of a debate thread: author, the claim itself, and how the argument is going. */
export function DebateCard({ item, onPress, onDelete, isOwnPost }: DebateCardProps) {
    const p = usePalette();
    const ink = navigationColors(p.isDark).ink;
    const date = new Date(item.createdAt);
    const dateLabel = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
    const stats = item.logicStats;
    const forShare = stats ? Math.max(0, Math.min(100, Math.round(stats.forPercentage))) : 0;
    const hasStats = !!stats && stats.forScore + stats.againstScore > 0;

    return (
        <Pressable onPress={onPress} disabled={!onPress}
            style={({ pressed }) => [styles.card, { backgroundColor: p.card, borderColor: p.border }, pressed && { opacity: 0.85 }]}>
            <View style={styles.header}>
                <View style={[styles.avatar, { backgroundColor: p.soft }]}>
                    {item.authorAvatar
                        ? <Image source={{ uri: item.authorAvatar }} style={styles.avatarImage} />
                        : <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 15 }}>{item.authorName ? item.authorName[0].toUpperCase() : '?'}</Text>}
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 15 }}>{item.authorName}</Text>
                    {!!dateLabel && <Text style={[styles.meta, { color: p.faint }]}>{dateLabel}</Text>}
                </View>
                {isOwnPost && onDelete && (
                    <Pressable accessibilityRole="button" accessibilityLabel="Delete thesis" onPress={() => onDelete(item.id)}
                        style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: p.soft }]}>
                        <TechIcon name="trash" size={18} color={p.sub} />
                    </Pressable>
                )}
            </View>

            <View style={styles.label}>
                <TechIcon name="quote" size={14} color={ink} />
                <Text style={[styles.meta, { color: ink }]}>THESIS</Text>
                {item.isAiAssisted && <Text style={[styles.meta, { color: p.faint }]}>· ORVELIS CONTEXT</Text>}
            </View>
            <Text style={[styles.content, { color: p.text, fontFamily: p.fonts.semibold }]}>{item.content}</Text>

            {!!item.imageUrl && <Image source={{ uri: item.imageUrl }} resizeMode="cover" style={styles.media} />}

            {hasStats && (
                <View style={{ marginTop: 16, gap: 7 }}>
                    <View style={styles.between}>
                        <Text style={[styles.meta, { color: ink }]}>FOR {forShare}%</Text>
                        <Text style={[styles.meta, { color: p.sub }]}>AGAINST {100 - forShare}%</Text>
                    </View>
                    <View style={[styles.track, { backgroundColor: p.soft }]}>
                        <View style={{ width: `${forShare}%`, backgroundColor: ink }} />
                    </View>
                </View>
            )}

            <View style={[styles.footer, { borderColor: p.border }]}>
                <View style={styles.stat}>
                    <TechIcon name="bulb" size={16} color={p.sub} />
                    <Text style={{ color: p.sub, fontSize: 13, fontFamily: p.fonts.regular }}>
                        <Text style={{ color: p.text, fontFamily: p.fonts.semibold }}>{item.likes}</Text> reputation
                    </Text>
                </View>
                <View style={styles.stat}>
                    <TechIcon name="reply" size={16} color={p.sub} />
                    <Text style={{ color: p.sub, fontSize: 13, fontFamily: p.fonts.regular }}>
                        <Text style={{ color: p.text, fontFamily: p.fonts.semibold }}>{item.comments}</Text> {item.comments === 1 ? 'argument' : 'arguments'}
                    </Text>
                </View>
                {onPress && <View style={{ marginLeft: 'auto' }}><TechIcon name="go" size={17} color={p.faint} /></View>}
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: { marginHorizontal: 16, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 4 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
    avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarImage: { width: '100%', height: '100%' },
    iconButton: { width: 40, height: 40, marginRight: -8, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    meta: { fontFamily: TECH, fontSize: 11, letterSpacing: 0.9 },
    label: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 18, marginBottom: 8 },
    content: { fontSize: 21, lineHeight: 28, letterSpacing: -0.35 },
    media: { width: '100%', height: 200, borderRadius: 14, marginTop: 14 },
    between: { flexDirection: 'row', justifyContent: 'space-between' },
    track: { height: 4, borderRadius: 2, overflow: 'hidden', flexDirection: 'row' },
    footer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginTop: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
    stat: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
