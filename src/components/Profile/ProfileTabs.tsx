import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';

const tabs = [
    { key: 'videos', label: 'Videos', icon: 'play-circle-outline', selected: 'play-circle' },
    { key: 'posts', label: 'Theses', icon: 'note-text-outline', selected: 'note-text' },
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
    return (
        <View accessibilityRole="tablist" style={[s.row, !compact && s.desktop, { borderColor: p.border }]}>
            {tabs.map(tab => {
                if (tab.key === 'saved' && !showSaved) return null;
                const selected = active === tab.key;
                const color = selected ? p.text : p.faint;
                return (
                    <Pressable key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label}
                        accessibilityState={{ selected }} onPress={() => onChange(tab.key)}
                        style={({ pressed }) => [s.tab, compact && s.stretch, pressed && { opacity: 0.6 }]}>
                        <MaterialCommunityIcons name={selected ? tab.selected : tab.icon} size={19} color={color} />
                        <Text style={{ color, fontFamily: selected ? p.fonts.semibold : p.fonts.medium,
                            fontSize: 14, letterSpacing: -0.1, flexShrink: 1 }}>{tab.label}</Text>
                        {selected && <View style={[s.indicator, compact && s.indicatorFull, { backgroundColor: p.text }]} />}
                    </Pressable>
                );
            })}
        </View>
    );
}

const s = StyleSheet.create({
    row: { flexDirection: 'row', borderBottomWidth: 1, marginTop: 10, paddingHorizontal: 10 },
    desktop: { gap: 28, marginTop: 0, marginBottom: 14, paddingHorizontal: 0 },
    tab: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 10, paddingHorizontal: 4 },
    stretch: { flex: 1, minWidth: 0 },
    indicator: { position: 'absolute', bottom: -1, left: 4, right: 4, height: 2, borderRadius: 1 },
    indicatorFull: { left: 18, right: 18 },
});
