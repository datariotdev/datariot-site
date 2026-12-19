import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import { TechIcon } from '../UI/TechIcon';
import { BalanceMeter } from './BalanceMeter';
import { Post } from '@lib/supabase/hooks/usePosts';

interface DebateCardProps {
    item: Post;
    onPress?: () => void;
    onDelete?: (id: string) => void;
    isOwnPost?: boolean;
}

const TECH = 'SpaceGrotesk_500Medium';

/** The thesis at the top of a debate thread, author, the claim and how the argument is going. */
export function DebateCard({ item, onPress, onDelete, isOwnPost }: DebateCardProps) {
    const p = usePalette();
    const ink = navigationColors(p.isDark).ink;
    const date = new Date(item.createdAt);
    const dateLabel = Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
    const stats = item.logicStats;
    const hasStats = !!stats && stats.forScore + stats.againstScore > 0;

    return (
        <Pressable onPress={onPress} disabled={!onPress}
            style={({ pressed }) => [styles.card, { backgroundColor: p.card }, pressed && { opacity: 0.85 }]}>
            <View style={styles.body}>
                <View style={styles.author}>
                    <View style={[styles.avatar, { backgroundColor: p.soft }]}>
                        {item.authorAvatar
                            ? <Image source={{ uri: item.authorAvatar }} style={styles.avatarImage} />
                            : <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 14 }}>{item.authorName ? item.authorName[0].toUpperCase() : '?'}</Text>}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 15 }}>{item.authorName}</Text>
                        <Text style={[styles.meta, { color: p.faint }]}>{dateLabel}{item.isAiAssisted ? ' · ORVELIS CONTEXT' : ''}</Text>
                    </View>
                    {isOwnPost && onDelete && (
                        <Pressable accessibilityRole="button" accessibilityLabel="Delete thesis" onPress={() => onDelete(item.id)} hitSlop={6}
                            style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: p.soft }]}>
                            <TechIcon name="trash" size={17} color={p.faint} />
                        </Pressable>
                    )}
                </View>

                <View style={styles.claim}>
                    <View style={{ paddingTop: 5 }}><TechIcon name="quote" size={18} color={ink} /></View>
                    <Text style={[styles.content, { color: p.text, fontFamily: p.fonts.semibold }]}>{item.content}</Text>
                </View>

                {!!item.imageUrl && <Image source={{ uri: item.imageUrl }} resizeMode="cover" style={styles.media} />}

                {hasStats && <View style={{ marginTop: 18 }}><BalanceMeter forShare={stats!.forPercentage} /></View>}

                <View style={styles.footer}>
                    <View style={styles.stat}>
                        <TechIcon name="bulb" size={15} color={p.sub} />
                        <Text style={[styles.meta, { color: p.sub }]}><Text style={{ color: p.text }}>{item.likes}</Text> REP</Text>
                    </View>
                    <View style={styles.stat}>
                        <TechIcon name="reply" size={15} color={p.sub} />
                        <Text style={[styles.meta, { color: p.sub }]}><Text style={{ color: p.text }}>{item.comments}</Text> {item.comments === 1 ? 'ARGUMENT' : 'ARGUMENTS'}</Text>
                    </View>
                    {onPress && <View style={{ marginLeft: 'auto' }}><TechIcon name="go" size={17} color={p.faint} /></View>}
                </View>
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: { marginHorizontal: 16, borderRadius: 22, overflow: 'hidden' },
    iconButton: { width: 36, height: 36, marginRight: -8, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    meta: { fontFamily: TECH, fontSize: 11, letterSpacing: 0.9 },
    body: { paddingHorizontal: 18, paddingTop: 16 },
    author: { flexDirection: 'row', alignItems: 'center', gap: 11 },
    avatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarImage: { width: '100%', height: '100%' },
    claim: { flexDirection: 'row', gap: 10, marginTop: 16 },
    content: { flex: 1, fontSize: 22, lineHeight: 29, letterSpacing: -0.4 },
    media: { width: '100%', height: 200, borderRadius: 14, marginTop: 14 },
    footer: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 18, marginTop: 16, paddingVertical: 14 },
    stat: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
