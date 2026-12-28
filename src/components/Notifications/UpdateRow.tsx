/** @jsxImportSource react */
import React, { useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import type { Update } from '../../lib/activity/updates';
import { notificationTime } from '../../lib/supabase/notifications';

const ICONS: Record<Update['kind'], React.ComponentProps<typeof Feather>['name']> = {
    clips: 'play', thesis: 'edit-3', insight: 'book-open', news: 'globe', welcome: 'heart',
};

function Cover({ uri }: { uri: string }) {
    const p = usePalette();
    const [failed, setFailed] = useState(false);
    if (failed) return null;
    return <Image aria-hidden source={{ uri }} onError={() => setFailed(true)} style={[s.cover, { backgroundColor: p.soft }]} />;
}

/** One piece of news in the activity list: a person or Datariot, what is new, and its covers. */
export function UpdateRow({ item, isNew, onPress }: { item: Update; isNew: boolean; onPress: () => void }) {
    const p = usePalette();
    const [hovered, setHovered] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const time = notificationTime(item.created_at);
    const chip = p.isDark ? '#263650' : '#DAE6F7';
    // Rows without an avatar field come from Datariot itself.
    const ours = item.avatarUrl === undefined;
    return (
        <Pressable
            testID="update-row"
            accessibilityRole="button"
            accessibilityLabel={[`${item.name} ${item.action}`.trim(), item.body, time, isNew && 'new'].filter(Boolean).join(', ')}
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            style={({ pressed }) => [s.row, { backgroundColor: pressed || hovered ? p.cardHigh : p.bg }]}
        >
            <View style={[s.avatar, { backgroundColor: ours ? p.cardHigh : chip }]}>
                {ours ? (
                    <Image source={p.isDark ? require('../../../assets/logo.png') : require('../../../assets/logo-dark.png')} style={s.logo} resizeMode="contain" />
                ) : item.avatarUrl && !avatarFailed ? (
                    <Image source={{ uri: item.avatarUrl }} style={s.photo} onError={() => setAvatarFailed(true)} />
                ) : <Text style={[s.initial, { color: p.text }]}>{Array.from(item.name)[0]?.toUpperCase()}</Text>}
                <View style={[s.badge, { backgroundColor: chip, borderColor: hovered ? p.cardHigh : p.bg }]}>
                    <Feather aria-hidden name={ICONS[item.kind]} color={p.text} size={12} />
                </View>
            </View>
            <View style={s.copy}>
                <View style={s.head}>
                    <Text numberOfLines={2} style={[s.action, { color: isNew ? p.text : p.sub }]}>
                        <Text style={[s.name, { color: p.text }]}>{item.name}</Text> {item.action}
                    </Text>
                    <Text style={[s.time, { color: p.sub }]}>{time}</Text>
                    {isNew && <View style={[s.dot, { backgroundColor: p.isDark ? '#B7D0F6' : '#436898' }]} />}
                </View>
                {!!item.body && <Text numberOfLines={2} style={[s.body, { color: p.sub }]}>{item.body}</Text>}
                {item.covers.length > 0 && <View style={s.covers}>{item.covers.map(uri => <Cover key={uri} uri={uri} />)}</View>}
            </View>
        </Pressable>
    );
}

const s = StyleSheet.create({
    row: { minHeight: 84, flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 16, paddingHorizontal: 6, gap: 16, borderRadius: 14 },
    avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
    photo: { width: 46, height: 46, borderRadius: 23 },
    logo: { width: 26, height: 26 },
    initial: { fontFamily: 'Outfit_600SemiBold', fontSize: 19 },
    badge: { position: 'absolute', bottom: -4, right: -5, width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
    copy: { flex: 1, minWidth: 0, gap: 4 },
    head: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
    action: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 14.5, lineHeight: 21, letterSpacing: -0.14 },
    name: { fontFamily: 'Inter_600SemiBold' },
    body: { fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 19 },
    time: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 21, fontVariant: ['tabular-nums'] },
    dot: { width: 7, height: 7, borderRadius: 4, marginTop: 7 },
    covers: { flexDirection: 'row', gap: 6, marginTop: 8, maxWidth: 460 },
    cover: { flex: 1, maxWidth: 111, aspectRatio: 16 / 9, borderRadius: 8, ...Platform.select({ web: { objectFit: 'cover' } as object, default: {} }) },
});
