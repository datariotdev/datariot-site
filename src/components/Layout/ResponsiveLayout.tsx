import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { usePathname } from 'expo-router';
import { WebSidebar } from '../Web/WebSidebar';
import { WebDiscordFloatingButton } from '../Web/WebDiscordFloatingButton';
import { GlobalWebStyles } from '../UI/GlobalWebStyles';
import { useTheme } from '../Theme/ThemeProvider';

export const ResponsiveLayout = ({ children }: { children: React.ReactNode }) => {
    const { width } = useLayoutViewport();
    const pathname = usePathname();
    const { theme } = useTheme();
    const isDesktop = Platform.OS === 'web' && width > 768;
    const cleanPath = (pathname || '').replace(/^\/+|\/+$/g, '').replace(/^\(tabs\)\/?/, '');
    const isFeed = !cleanPath || cleanPath === 'index';
    const isInsightsHub = cleanPath === 'insights';
    const maxWidth = isFeed || isInsightsHub || cleanPath === 'create' ? undefined : cleanPath.startsWith('insights/') ? 1040 : cleanPath === 'profile' ? 1160 : cleanPath === 'inbox' ? 1420 : cleanPath === 'notifications' || cleanPath === 'ai' ? 1200 : 760;

    return (
        <View style={[styles.container, { backgroundColor: theme.colors.background.primary }]}>
            <GlobalWebStyles />
            <View style={[styles.shell, isDesktop && styles.desktopShell]}>
                {isDesktop && <WebSidebar compact={width < 1100} />}
                <View style={styles.content}>
                    <View style={[styles.page, isDesktop && { maxWidth, alignSelf: 'center' as const }]}>
                        {children}
                    </View>
                </View>
            </View>
            {isDesktop && <WebDiscordFloatingButton />}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, minHeight: 0, overflow: 'hidden' },
    shell: { flex: 1, minHeight: 0, width: '100%' },
    desktopShell: { flexDirection: 'row', width: '100%', flex: 1 },
    content: { flex: 1, minWidth: 0, minHeight: 0 },
    page: { flex: 1, minHeight: 0, width: '100%', alignSelf: 'stretch' },
});
