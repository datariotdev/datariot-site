/** @jsxImportSource react */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LOGO_ICE, navigationColors } from './navigationColors';
import { useTheme } from '../Theme/ThemeProvider';
import { OrvelisMark } from '../UI/OrvelisMark';
import { NotificationBellIcon } from '../Notifications/NotificationBell';

export type NavigationDestination =
    | 'feed'
    | 'insights'
    | 'create'
    | 'ai'
    | 'inbox'
    | 'profile'
    | 'notifications'
    | 'settings'
    | 'saved'
    | 'business'
    | 'sun'
    | 'moon';

export function AppNavigationIcon({
    name,
    selected = false,
    color,
    size = 24,
}: {
    name: NavigationDestination;
    selected?: boolean;
    color?: string;
    size?: number;
}) {
    const { theme, mode } = useTheme();
    const ink = color || (selected ? theme.colors.primary.DEFAULT : theme.colors.text.secondary);

    switch (name) {
        case 'feed':
            return (
                <MaterialCommunityIcons
                    name={selected ? 'home-variant' : 'home-variant-outline'}
                    size={size}
                    color={ink}
                />
            );
        case 'insights':
            return (
                <Ionicons
                    name={selected ? 'reader' : 'reader-outline'}
                    size={size}
                    color={ink}
                />
            );
        case 'ai':
            return <OrvelisMark size={size} color={ink} coreColor={selected ? navigationColors(mode === 'dark').orbitActive : LOGO_ICE} />;
        case 'inbox':
            return (
                <Ionicons
                    name={selected ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline'}
                    size={size}
                    color={ink}
                />
            );
        case 'profile':
            return <Feather name="user" size={size} color={ink} />;
        case 'notifications':
            return <NotificationBellIcon color={ink} size={size} />;
        case 'saved':
            return (
                <MaterialCommunityIcons
                    name={selected ? 'bookmark' : 'bookmark-outline'}
                    size={size}
                    color={ink}
                />
            );
        case 'business':
            return <Feather name="trending-up" size={size} color={ink} />;
        case 'settings':
            return <Ionicons name="options-outline" size={size} color={ink} />;
        case 'sun':
            return <Feather name="sun" size={size} color={ink} />;
        case 'moon':
            return <Feather name="moon" size={size} color={ink} />;
        case 'create': {
            const colors = navigationColors(mode === 'dark');
            return (
                <View style={[s.create, {
                    width: size,
                    height: size,
                    backgroundColor: selected ? colors.createActive : colors.create,
                }]}>
                    <Feather name="plus" size={Math.round(size * 0.55)} color={colors.createInk} />
                </View>
            );
        }
    }
}

const s = StyleSheet.create({
    create: {
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
    },
});
