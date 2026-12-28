/** @jsxImportSource react */
import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather, FontAwesome5 } from '@expo/vector-icons';
import { usePathname, useRouter, type Href } from 'expo-router';
import { AppNavigationIcon, type NavigationDestination } from '../Navigation/AppNavigationIcon';
import { LOGO_ICE, navigationColors } from '../Navigation/navigationColors';
import { useTheme } from '../Theme/ThemeProvider';
import { usePalette } from '../../design-system/palette';
import { useLayoutViewport } from '../Layout/useLayoutViewport';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { openDiscordFeedback } from '../../lib/utils/discord';
import { TopicNavigation } from './TopicNavigation';

const SIDEBAR_STYLE_ID = 'datariot-web-sidebar-css';
const SIDEBAR_CSS = `
[data-testid="sidebar-create"],
[data-testid="sidebar-settings"],
[data-testid="sidebar-theme"],
[data-testid="sidebar-account"],
[data-testid="sidebar-signout"] {
    transition: background-color 150ms cubic-bezier(0.23, 1, 0.32, 1),
                border-color 150ms cubic-bezier(0.23, 1, 0.32, 1),
                transform 130ms cubic-bezier(0.23, 1, 0.32, 1);
}
[data-testid="sidebar-create"]:active,
[data-testid="sidebar-settings"]:active,
[data-testid="sidebar-theme"]:active,
[data-testid="sidebar-account"]:active,
[data-testid="sidebar-signout"]:active {
    transform: scale(0.96);
}
[data-testid="sidebar-create"]:focus-visible,
[data-testid="sidebar-settings"]:focus-visible,
[data-testid="sidebar-theme"]:focus-visible,
[data-testid="sidebar-account"]:focus-visible,
[data-testid="sidebar-signout"]:focus-visible {
    outline-offset: 2px;
}
[data-testid="sidebar-tooltip"] {
    width: max-content;
    white-space: nowrap;
}
@media (hover: hover) and (pointer: fine) {
    [data-testid="sidebar-create"]:hover,
    [data-testid="sidebar-settings"]:hover,
    [data-testid="sidebar-theme"]:hover,
    [data-testid="sidebar-account"]:hover,
    [data-testid="sidebar-signout"]:hover {
        filter: none;
    }
}
@media (prefers-reduced-motion: reduce) {
    [data-testid="sidebar-create"],
    [data-testid="sidebar-settings"],
    [data-testid="sidebar-theme"],
    [data-testid="sidebar-account"],
    [data-testid="sidebar-signout"] {
        transition: background-color 120ms ease, border-color 120ms ease !important;
        transform: none !important;
    }
}
`;

const PRIMARY_NAV = [
    { label: 'Feed', path: '/', icon: 'feed' },
    { label: 'Insights', path: '/insights', icon: 'insights' },
    { label: 'Orvelis AI', path: '/ai', icon: 'ai' },
    { label: 'Inbox', path: '/inbox', icon: 'inbox' },
    { label: 'Profile', path: '/profile', icon: 'profile' },
] as const satisfies ReadonlyArray<{ label: string; path: Href; icon: NavigationDestination }>;

const SECONDARY_NAV = [
    { label: 'Notifications', path: '/notifications', icon: 'notifications' },
    { label: 'Saved clips', path: '/profile?tab=saved', icon: 'saved' },
] as const satisfies ReadonlyArray<{ label: string; path: Href; icon: NavigationDestination }>;

/** Every link shows without scrolling down to a 640 px window: rows close up as the window gets shorter. */
const ROOMY_HEIGHT = 850, TIGHTEST_HEIGHT = 640;

export function WebSidebar({ compact = false }: { compact?: boolean }) {
    const { layoutHeight } = useLayoutViewport();
    const squeeze = Math.max(0, Math.min(1, (ROOMY_HEIGHT - layoutHeight) / (ROOMY_HEIGHT - TIGHTEST_HEIGHT)));
    const rowHeight = Math.floor(40 - 12 * squeeze);
    const groupSpace = { height: Math.floor(8 - 6 * squeeze) };
    const router = useRouter();
    const pathname = usePathname();
    const { user, signOut } = useAuth();
    const { toggleTheme } = useTheme();
    const p = usePalette();
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);
    const [focusedKey, setFocusedKey] = useState<string | null>(null);

    useEffect(() => {
        if (Platform.OS !== 'web' || typeof document === 'undefined' || document.getElementById(SIDEBAR_STYLE_ID)) return;
        const el = document.createElement('style');
        el.id = SIDEBAR_STYLE_ID;
        el.textContent = SIDEBAR_CSS;
        document.head.appendChild(el);
    }, []);

    const isHighlighted = (key: string) => hoveredKey === key || focusedKey === key;
    const bindInteraction = (key: string) => ({
        onHoverIn: () => setHoveredKey(key),
        onHoverOut: () => setHoveredKey(prev => (prev === key ? null : prev)),
        onFocus: () => setFocusedKey(key),
        onBlur: () => setFocusedKey(prev => (prev === key ? null : prev)),
    });

    const { ink: iconColor, selection, tile: activeTile, create, createActive: activeCreate, createInk } = navigationColors(p.isDark);
    const selectionBorder = activeTile;
    const quiet = activeTile + '40';
    const quietHover = activeTile + '80';
    const controlBorder = p.isDark ? LOGO_ICE + '1C' : 'rgba(7, 8, 12, 0.09)';
    const controlHoverBorder = p.isDark ? LOGO_ICE + '33' : 'rgba(7, 8, 12, 0.16)';
    const username = user?.user_metadata?.username || user?.email?.split('@')[0] || 'Your account';
    const avatar = user?.user_metadata?.avatar_url;

    const createActive = pathname === '/create' || pathname.startsWith('/create/');
    const settingsActive = pathname === '/settings' || pathname.startsWith('/settings/');
    const createBg = createActive || isHighlighted('create') ? activeCreate : create;
    const themeLabel = p.isDark ? 'Light mode' : 'Dark mode';

    const renderTooltip = (key: string, label: string) => {
        if (!isHighlighted(key)) return null;
        return (
            <View
                testID="sidebar-tooltip"
                pointerEvents="none"
                style={[
                    styles.tooltip,
                    compact ? styles.tooltipCompact : styles.tooltipWide,
                    {
                        backgroundColor: iconColor,
                        boxShadow: p.isDark
                            ? '0 4px 12px rgba(0, 0, 0, 0.35)'
                            : '0 4px 12px rgba(7, 11, 18, 0.18)',
                    },
                ]}
            >
                <Text style={[styles.tooltipText, { color: activeTile }]}>
                    {label}
                </Text>
            </View>
        );
    };

    const renderLink = (
        entry: { label: string; path: Href; icon: NavigationDestination },
        active = false,
    ) => (
        <Pressable
            key={entry.label}
            accessibilityRole="link"
            accessibilityLabel={entry.label}
            aria-current={active ? 'page' : undefined}
            onPress={() => router.push(entry.path)}
            {...bindInteraction(entry.label)}
            style={({ pressed }) => [
                styles.navItem,
                compact && styles.centered,
                {
                    minHeight: rowHeight,
                    backgroundColor: active ? selection : isHighlighted(entry.label) ? quiet : 'transparent',
                    opacity: pressed ? 0.72 : 1,
                },
            ]}
        >
            <View style={[styles.navIcon, active && { backgroundColor: activeTile }]}>
                <AppNavigationIcon name={entry.icon} selected={active} color={active ? iconColor : p.sub} size={19} />
            </View>
            {!compact && <Text style={[styles.label, { color: active ? iconColor : p.sub }]}>{entry.label}</Text>}
        </Pressable>
    );

    return (
        <View style={[styles.rail, compact && styles.compactRail]}>
            <View role="navigation" accessibilityLabel="Datariot navigation"
                style={[styles.sidebar, compact && styles.compactSidebar, {
                    borderColor: activeTile + '80',
                    borderRightColor: activeTile + '80',
                    backgroundColor: p.isDark ? '#121823' : p.card,
                }]}>
                <Pressable accessibilityRole="link" accessibilityLabel="Datariot home" onPress={() => router.push('/')}
                    style={[styles.brand, compact && styles.centered, { marginBottom: Math.floor(12 - 8 * squeeze) }]}>
                    <Image source={p.isDark ? require('../../../assets/logo.png') : require('../../../assets/logo-dark.png')} style={styles.logo} resizeMode="contain" />
                    {!compact && <Text style={[styles.wordmark, { color: p.text }]}>Datariot</Text>}
                </Pressable>

                <ScrollView style={styles.links} contentContainerStyle={styles.linkList} showsVerticalScrollIndicator={false}>
                    {PRIMARY_NAV.map(entry => renderLink(entry, entry.path === '/'
                        ? pathname === '/' || pathname === '/index'
                        : pathname === entry.path || pathname.startsWith(entry.path + '/')))}

                    <View style={groupSpace} />
                    {!compact && <Text style={[styles.sectionHeader, { color: p.faint }]}>LIBRARY</Text>}
                    {SECONDARY_NAV.map(entry => renderLink(entry))}

                    <View style={groupSpace} />
                    <TopicNavigation compact={compact} squeeze={squeeze} />

                    <View style={groupSpace} />
                    {!compact && <Text style={[styles.sectionHeader, { color: p.faint }]}>COMMUNITY</Text>}
                    <Pressable
                        accessibilityRole="link"
                        accessibilityLabel="Join Discord"
                        onPress={openDiscordFeedback}
                        {...bindInteraction('discord')}
                        style={({ pressed }) => [
                            styles.navItem,
                            compact && styles.centered,
                            {
                                minHeight: rowHeight,
                                backgroundColor: isHighlighted('discord') ? quiet : 'transparent',
                                opacity: pressed ? 0.72 : 1,
                            },
                        ]}
                    >
                        <View style={[styles.navIcon, { backgroundColor: activeTile }]}>
                            <FontAwesome5 name="discord" size={14} color={iconColor} />
                        </View>
                        {!compact && (
                            <View style={styles.externalLinkRow}>
                                <Text style={[styles.label, { color: p.sub }]}>Discord</Text>
                                <Feather name="arrow-up-right" size={13} color={p.faint} />
                            </View>
                        )}
                    </Pressable>
                </ScrollView>

                <View style={[styles.footer, compact && styles.compactFooter, { borderTopColor: p.border }]}>
                    <View style={[styles.footerControls, compact && styles.compactFooterControls]}>
                        <Pressable
                            testID="sidebar-create"
                            accessibilityRole="link"
                            accessibilityLabel="Create clip"
                            aria-current={createActive ? 'page' : undefined}
                            onPress={() => router.push('/create')}
                            {...bindInteraction('create')}
                            style={({ pressed }) => [
                                styles.createButton,
                                compact && styles.compactCreateButton,
                                isHighlighted('create') && styles.raisedControl,
                                {
                                    backgroundColor: createBg,
                                    opacity: pressed ? 0.84 : 1,
                                },
                            ]}
                        >
                            <Feather name="plus" size={compact ? 17 : 15} color={createInk} />
                            {!compact && (
                                <Text numberOfLines={1} style={[styles.createLabel, { color: createInk }]}>
                                    Create clip
                                </Text>
                            )}
                            {compact && renderTooltip('create', 'Create clip')}
                        </Pressable>

                        <Pressable
                            testID="sidebar-settings"
                            accessibilityRole="link"
                            accessibilityLabel="Settings"
                            aria-current={settingsActive ? 'page' : undefined}
                            onPress={() => router.push('/settings')}
                            {...bindInteraction('settings')}
                            style={({ pressed }) => [
                                styles.utilityButton,
                                isHighlighted('settings') && styles.raisedControl,
                                {
                                    backgroundColor: settingsActive ? selection : isHighlighted('settings') ? quiet : 'transparent',
                                    borderColor: settingsActive ? selectionBorder : isHighlighted('settings') ? controlHoverBorder : controlBorder,
                                    opacity: pressed ? 0.74 : 1,
                                },
                            ]}
                        >
                            <Feather
                                name="settings"
                                size={16}
                                color={settingsActive ? iconColor : isHighlighted('settings') ? p.text : p.sub}
                            />
                            {renderTooltip('settings', 'Settings')}
                        </Pressable>

                        <Pressable
                            testID="sidebar-theme"
                            accessibilityRole="button"
                            accessibilityLabel={p.isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                            onPress={toggleTheme}
                            {...bindInteraction('theme')}
                            style={({ pressed }) => [
                                styles.utilityButton,
                                isHighlighted('theme') && styles.raisedControl,
                                {
                                    backgroundColor: isHighlighted('theme') ? quiet : 'transparent',
                                    borderColor: isHighlighted('theme') ? controlHoverBorder : controlBorder,
                                    opacity: pressed ? 0.74 : 1,
                                },
                            ]}
                        >
                            <AppNavigationIcon
                                name={p.isDark ? 'sun' : 'moon'}
                                size={16}
                                color={isHighlighted('theme') ? p.text : p.sub}
                            />
                            {renderTooltip('theme', themeLabel)}
                        </Pressable>
                    </View>

                    <View style={[
                        styles.account,
                        compact && styles.compactAccount,
                        { backgroundColor: quiet, borderColor: p.border },
                    ]}>
                        <Pressable
                            testID="sidebar-account"
                            accessibilityRole="link"
                            accessibilityLabel={user ? 'Your account' : 'Sign in'}
                            onPress={() => router.push(user ? '/profile' : '/auth/login')}
                            {...bindInteraction('account')}
                            style={({ pressed }) => [
                                styles.accountLink,
                                compact && styles.compactAccountLink,
                                isHighlighted('account') && styles.raisedControl,
                                {
                                    backgroundColor: isHighlighted('account') ? quietHover : 'transparent',
                                    opacity: pressed ? 0.78 : 1,
                                },
                            ]}
                        >
                            {avatar ? <Image source={{ uri: avatar }} style={styles.avatar} /> : (
                                <View style={[styles.avatar, styles.centered, { backgroundColor: selection }]}>
                                    {user ? <Text style={[styles.avatarInitial, { color: iconColor }]}>{username.charAt(0).toUpperCase()}</Text>
                                        : <Feather name="user" size={13} color={iconColor} />}
                                </View>
                            )}
                            {!compact && <Text style={[styles.accountText, styles.accountLabel, { color: p.text }]} numberOfLines={1}>
                                {user ? username : 'Sign in'}
                            </Text>}
                            {compact && renderTooltip('account', user ? username : 'Sign in')}
                        </Pressable>
                        {user && !compact && (
                            <Pressable
                                testID="sidebar-signout"
                                accessibilityRole="button"
                                accessibilityLabel="Sign out"
                                {...bindInteraction('signout')}
                                style={({ pressed }) => [
                                    styles.signOut,
                                    isHighlighted('signout') && styles.raisedControl,
                                    {
                                        backgroundColor: isHighlighted('signout') ? quietHover : 'transparent',
                                        opacity: pressed ? 0.72 : 1,
                                    },
                                ]}
                                onPress={async () => {
                                    await signOut();
                                    router.replace('/auth/login');
                                }}
                            >
                                <Feather name="log-out" size={14} color={isHighlighted('signout') ? p.text : p.sub} />
                                {renderTooltip('signout', 'Sign out')}
                            </Pressable>
                        )}
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    rail: { width: 232, flexShrink: 0 },
    compactRail: { width: 72, flexShrink: 0 },
    sidebar: {
        flex: 1,
        minHeight: 0,
        borderWidth: 0,
        borderRightWidth: 1,
        borderRadius: 0,
        paddingHorizontal: 12,
        paddingTop: 18,
        paddingBottom: 12,
    },
    compactSidebar: {
        borderRadius: 0,
        borderWidth: 0,
        borderRightWidth: 1,
        paddingHorizontal: 8,
        paddingTop: 16,
        paddingBottom: 12,
    },
    brand: { height: 50, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 6, marginBottom: 12 },
    logo: { width: 36, height: 36 },
    wordmark: { fontFamily: 'Outfit_700Bold', fontSize: 24, letterSpacing: -0.75 },
    links: { flex: 1, minHeight: 0 },
    linkList: { gap: 2, paddingBottom: 4 },
    sectionHeader: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 10,
        letterSpacing: 0.9,
        paddingHorizontal: 10,
        paddingTop: 8,
        paddingBottom: 4,
    },
    externalLinkRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingRight: 4,
    },
    navItem: { borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
    navIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    centered: { alignItems: 'center', justifyContent: 'center' },
    label: { fontFamily: 'Inter_600SemiBold', fontSize: 13, letterSpacing: -0.1 },
    footer: {
        borderTopWidth: StyleSheet.hairlineWidth,
        paddingTop: 10,
        gap: 6,
        zIndex: 40,
    },
    compactFooter: {
        alignItems: 'center',
    },
    raisedControl: {
        zIndex: 50,
    },
    tooltip: {
        position: 'absolute',
        zIndex: 60,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 7,
    },
    tooltipWide: {
        bottom: '100%',
        right: 0,
        marginBottom: 6,
    },
    tooltipCompact: {
        left: '100%',
        marginLeft: 10,
        top: 6,
    },
    tooltipText: {
        fontFamily: 'Inter_500Medium',
        fontSize: 11,
        lineHeight: 15,
    },
    footerControls: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    compactFooterControls: {
        flexDirection: 'column',
        alignItems: 'center',
        gap: 5,
    },
    createButton: {
        flex: 1,
        minWidth: 0,
        height: 36,
        borderRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 10,
    },
    compactCreateButton: {
        flex: 0,
        width: 38,
        height: 38,
        paddingHorizontal: 0,
    },
    createLabel: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12.5,
        letterSpacing: -0.15,
    },
    utilityButton: {
        width: 36,
        height: 36,
        borderRadius: 10,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    account: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 10,
        borderWidth: 1,
        padding: 3,
        gap: 2,
    },
    compactAccount: {
        width: 38,
        height: 38,
        padding: 0,
        justifyContent: 'center',
    },
    accountLink: {
        flex: 1,
        minWidth: 0,
        minHeight: 34,
        gap: 8,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 5,
        borderRadius: 7,
    },
    compactAccountLink: {
        flex: 0,
        width: 36,
        height: 36,
        minHeight: 36,
        paddingHorizontal: 0,
        justifyContent: 'center',
    },
    avatar: { width: 26, height: 26, borderRadius: 13 },
    avatarInitial: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    accountText: { fontFamily: 'Inter_600SemiBold', fontSize: 12.5, letterSpacing: -0.1 },
    accountLabel: { flexShrink: 1 },
    signOut: {
        height: 30,
        width: 30,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
