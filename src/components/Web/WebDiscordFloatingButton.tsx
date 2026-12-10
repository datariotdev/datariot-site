/** @jsxImportSource react */
import React, { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5, Feather } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';

export const DISCORD_FEEDBACK_URL = 'https://discord.gg/V3DWFyddt';

const STYLE_ID = 'datariot-discord-floating-css';
const DISCORD_FLOATING_CSS = `
[data-testid="discord-feedback-pill"] {
    position: relative;
    overflow: hidden;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    transition: background-color 160ms cubic-bezier(0.23, 1, 0.32, 1),
                border-color 160ms cubic-bezier(0.23, 1, 0.32, 1),
                box-shadow 180ms cubic-bezier(0.23, 1, 0.32, 1),
                transform 130ms cubic-bezier(0.23, 1, 0.32, 1);
}
[data-testid="discord-feedback-pill"]:active {
    transform: scale(0.97);
}
[data-testid="discord-feedback-pill"]:focus-visible {
    outline-offset: 2px;
}
[data-testid="discord-feedback-badge"],
[data-testid="discord-feedback-arrow"],
[data-testid="discord-feedback-arrow-chip"] {
    transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1),
                background-color 160ms cubic-bezier(0.23, 1, 0.32, 1),
                border-color 160ms cubic-bezier(0.23, 1, 0.32, 1);
}
@media (hover: hover) and (pointer: fine) {
    [role="link"][data-testid="discord-feedback-pill"]:hover {
        filter: none;
    }
    [data-testid="discord-feedback-pill"]:hover [data-testid="discord-feedback-badge"] {
        transform: scale(1.05) rotate(-4deg);
    }
    [data-testid="discord-feedback-pill"]:hover [data-testid="discord-feedback-arrow"] {
        transform: translate3d(1.5px, -1.5px, 0);
    }
}
@media (prefers-reduced-motion: reduce) {
    [data-testid="discord-feedback-pill"],
    [data-testid="discord-feedback-badge"],
    [data-testid="discord-feedback-arrow"],
    [data-testid="discord-feedback-arrow-chip"] {
        transition: background-color 140ms ease, border-color 140ms ease !important;
        transform: none !important;
    }
}
`;

export function openDiscordFeedback() {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.open(DISCORD_FEEDBACK_URL, '_blank', 'noopener,noreferrer');
    } else {
        Linking.openURL(DISCORD_FEEDBACK_URL).catch((err) => console.error("Couldn't open Discord", err));
    }
}

export function WebDiscordFloatingButton() {
    const p = usePalette();
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        if (Platform.OS !== 'web' || typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
        const el = document.createElement('style');
        el.id = STYLE_ID;
        el.textContent = DISCORD_FLOATING_CSS;
        document.head.appendChild(el);
    }, []);

    const active = hovered || focused;
    const shellBg = p.isDark
        ? (active ? '#172132' : '#121925')
        : (active ? '#F5F9FF' : p.card);
    const shellBorder = p.isDark
        ? (active ? '#3B5276' : '#243247')
        : (active ? '#B6CBE8' : '#DCE6F4');
    const shellShadow = p.isDark
        ? (active
            ? '0 14px 30px rgba(0, 0, 0, 0.48), 0 2px 8px rgba(0, 0, 0, 0.28)'
            : '0 10px 24px rgba(0, 0, 0, 0.36)')
        : (active
            ? '0 14px 30px rgba(32, 57, 89, 0.14), 0 3px 8px rgba(32, 57, 89, 0.06)'
            : '0 10px 24px rgba(32, 57, 89, 0.085), 0 2px 5px rgba(32, 57, 89, 0.035)');

    const tileBg = p.isDark
        ? (active ? '#273954' : '#1F2D43')
        : (active ? '#DCE9FC' : '#EAF2FD');
    const tileBorder = p.isDark
        ? (active ? '#425E88' : '#2E4260')
        : (active ? '#B2C9EA' : '#D3E2F7');
    const iconColor = p.isDark ? '#D9E4FF' : '#2E527D';

    const chipBg = active
        ? (p.isDark ? '#D9E4FF' : '#182940')
        : (p.isDark ? 'rgba(217, 228, 255, 0.08)' : '#F2F6FC');
    const chipBorder = active
        ? 'transparent'
        : (p.isDark ? 'rgba(217, 228, 255, 0.1)' : 'rgba(7, 8, 12, 0.06)');
    const arrowColor = active
        ? (p.isDark ? '#15243B' : '#F7FAFF')
        : (p.isDark ? '#BDD1F1' : '#3D5F8A');

    return (
        <View style={styles.floatingContainer} pointerEvents="box-none">
            <Pressable
                testID="discord-feedback-pill"
                accessibilityRole="link"
                accessibilityLabel="Leave feedback on Discord"
                onPress={openDiscordFeedback}
                onHoverIn={() => setHovered(true)}
                onHoverOut={() => setHovered(false)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                style={({ pressed }) => [
                    styles.button,
                    {
                        backgroundColor: shellBg,
                        borderColor: shellBorder,
                        boxShadow: shellShadow,
                        opacity: pressed ? 0.88 : 1,
                    },
                ]}
            >
                <View
                    testID="discord-feedback-badge"
                    style={[styles.discordBadge, { backgroundColor: tileBg, borderColor: tileBorder }]}
                >
                    <FontAwesome5 name="discord" size={14} color={iconColor} />
                </View>

                <View style={styles.labelColumn}>
                    <View style={styles.titleRow}>
                        <Text style={[styles.title, { color: p.text }]}>Feedback</Text>
                        <View aria-hidden style={styles.onlineDot} />
                    </View>
                    <Text style={[styles.subtitle, { color: p.sub }]}>Discord</Text>
                </View>

                <View
                    testID="discord-feedback-arrow-chip"
                    style={[styles.arrowChip, { backgroundColor: chipBg, borderColor: chipBorder }]}
                >
                    <View testID="discord-feedback-arrow">
                        <Feather name="arrow-up-right" size={13} color={arrowColor} />
                    </View>
                </View>
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    floatingContainer: {
        position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as 'absolute',
        bottom: 18,
        right: 20,
        zIndex: 9999,
    },
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingLeft: 6,
        paddingRight: 7,
        borderRadius: 14,
        borderWidth: 1,
        gap: 9,
    },
    discordBadge: {
        width: 32,
        height: 32,
        borderRadius: 9,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    labelColumn: {
        justifyContent: 'center',
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    title: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 13,
        lineHeight: 16,
        letterSpacing: -0.2,
    },
    onlineDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: '#10B981',
    },
    subtitle: {
        fontFamily: 'Inter_500Medium',
        fontSize: 10.5,
        lineHeight: 13,
    },
    arrowChip: {
        width: 26,
        height: 26,
        borderRadius: 8,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 2,
    },
});
