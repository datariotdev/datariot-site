import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { navigationColors } from '../Navigation/navigationColors';

const tabs = [
    { key: 'videos', label: 'Videos', icon: 'play-box-outline', selected: 'play-box' },
    { key: 'posts', label: 'Theses', icon: 'comment-quote-outline', selected: 'comment-quote' },
    { key: 'saved', label: 'Saved', icon: 'bookmark-multiple-outline', selected: 'bookmark-multiple' },
] as const;

export type ProfileTab = typeof tabs[number]['key'];

type Props = {
    active: ProfileTab;
    onChange: (tab: ProfileTab) => void;
    compact?: boolean;
    showSaved?: boolean;
};

export function ProfileTabs({ active, onChange, compact, showSaved = true }: Props) {
    const p = usePalette();
    const colors = navigationColors(p.isDark);
    return (
        <View accessibilityRole="tablist" style={[s.row, compact ? s.mobile : s.desktop,
            { backgroundColor: p.isDark ? '#171F2B' : '#F0F3F7' }]}>
            {tabs.map(tab => {
                if (tab.key === 'saved' && !showSaved) return null;
                const selected = active === tab.key;
                const color = selected ? colors.ink : p.sub;
                return (
                    <Pressable key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label}
                        accessibilityState={{ selected }} aria-selected={selected} onPress={() => onChange(tab.key)}
                        style={({ pressed }) => [
                            s.tab, compact && s.stretch,
                            selected && { backgroundColor: colors.tile },
                            pressed && { opacity: 0.7 },
                        ]}>
                        <MaterialCommunityIcons name={selected ? tab.selected : tab.icon} size={19} color={color} />
                        <Text style={[s.label, { color, fontFamily: selected ? p.fonts.semibold : p.fonts.medium }]}>
                            {tab.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const s = StyleSheet.create({
    row: { flexDirection: 'row', padding: 3, borderRadius: 26 },
    mobile: { marginHorizontal: 16, marginTop: 12, marginBottom: 12 },
    desktop: { alignSelf: 'flex-start', marginBottom: 14 },
    tab: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 18, borderRadius: 24 },
    stretch: { flex: 1, minWidth: 0, paddingHorizontal: 2, paddingVertical: 7, flexWrap: 'wrap', rowGap: 2 },
    label: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
});
