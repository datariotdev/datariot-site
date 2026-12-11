import React, { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { useRootNavigationState, useRouter, useSegments, usePathname } from 'expo-router';
import { usePalette } from '../../design-system/palette';
import { useAccess } from '../../lib/access/AccessProvider';
import { InviteScreen } from './InviteScreen';
const OPEN = new Set(['auth', 'invite']);
export function AccessGate({ children }: { children: ReactNode }) {
    const p = usePalette();
    const router = useRouter();
    const nav = useRootNavigationState();
    const segments = useSegments() as string[];
    const pathname = usePathname();
    const publicHome = Platform.OS === 'web' && pathname === '/';
    const { status, justJoined } = useAccess();
    const top = segments[0] ?? '';
    const open = OPEN.has(top);
    const blocked = status === 'guest' || status === 'locked';
    useEffect(() => {
        if (!nav?.key) return;
        if ((blocked && !open && !publicHome) || (status === 'locked' && top === 'auth')) router.replace('/invite');
        else if (status === 'granted' && justJoined && top !== 'welcome') router.replace('/welcome');
        else if (status === 'granted' && top === 'auth' && segments[1] === 'login-form') router.replace('/(tabs)');
    }, [nav?.key, blocked, open, publicHome, status, top, segments[1], router, justJoined]);
    const cover = !open && status !== 'granted';
    return <View style={s.fill}>
        <View style={s.fill} pointerEvents={cover ? 'none' : 'auto'} importantForAccessibility={cover ? 'no-hide-descendants' : 'auto'} aria-hidden={cover}>
            {children}
        </View>
        {cover && <View style={[StyleSheet.absoluteFill, { backgroundColor: p.bg, zIndex: 1000 }]}>{publicHome && blocked ? <InviteScreen embedded /> : <View style={s.cover}><ActivityIndicator color={p.accent} /></View>}</View>}
    </View>;
}
const s = StyleSheet.create({ fill: { flex: 1 }, cover: { flex: 1, alignItems: 'center', justifyContent: 'center', zIndex: 1000 } });
