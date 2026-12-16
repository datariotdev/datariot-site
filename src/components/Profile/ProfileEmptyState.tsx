import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';
import type { ProfileTab } from './ProfileTabs';

const states = {
    videos: { icon: 'play-box-outline', title: 'No clips yet', action: 'Create clip', button: 'plus' },
    posts: { icon: 'comment-quote-outline', title: 'No theses yet', action: 'Write a thesis', button: 'edit-3' },
    saved: { icon: 'bookmark-multiple-outline', title: 'No saved clips', action: 'Explore feed', button: 'arrow-right' },
} as const;

export function ProfileEmptyState({ tab, onPress }: { tab: ProfileTab; onPress: () => void }) {
    const p = usePalette();
    const colors = navigationColors(p.isDark);
    const state = states[tab];
    return (
        <View style={s.empty}>
            <View aria-hidden style={s.stack}>
                <View style={[s.cover, s.left, { backgroundColor: colors.tile }]} />
                <View style={[s.cover, s.right, { backgroundColor: p.isDark ? '#456185' : '#C2D6F3' }]} />
                <View style={[s.cover, s.front, { backgroundColor: p.card, borderColor: colors.tile }]}>
                    <MaterialCommunityIcons name={state.icon} size={23} color={colors.ink} />
                </View>
            </View>
            <Text accessibilityRole="header" style={[s.title, { color: p.text, fontFamily: p.fonts.semibold }]}>{state.title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={state.action} onPress={onPress}
                style={({ pressed }) => [s.action, { backgroundColor: pressed ? colors.createActive : colors.create }]}>
                <Feather name={state.button} color={colors.createInk} size={17} />
                <Text style={{ color: colors.createInk, fontFamily: p.fonts.semibold, fontSize: 14 }}>{state.action}</Text>
            </Pressable>
        </View>
    );
}

const s = StyleSheet.create({
    empty: { paddingHorizontal: 16, paddingVertical: 34, alignItems: 'center', gap: 14 },
    stack: { width: 88, height: 56, alignItems: 'center' },
    cover: { position: 'absolute', width: 40, height: 49, borderRadius: 11, top: 4 },
    left: { left: 9, transform: [{ rotate: '-16deg' }] },
    right: { right: 9, transform: [{ rotate: '16deg' }] },
    front: { top: 0, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
    title: { fontSize: 18, lineHeight: 23, letterSpacing: -0.3, textAlign: 'center' },
    action: { flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', minHeight: 44, paddingHorizontal: 18, borderRadius: 12 },
});
