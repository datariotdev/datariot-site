/** @jsxImportSource react */
import React, { useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useTheme, type ThemeMode } from '../components/Theme/ThemeProvider';
import { usePalette } from '../design-system/palette';
import { navigationColors } from '../components/Navigation/navigationColors';
import { useAuth } from '../lib/supabase/hooks/useAuth';

type Icon = keyof typeof Ionicons.glyphMap;

export default function SettingsScreen() {
    const router = useRouter();
    const p = usePalette();
    const { mode, setThemeMode } = useTheme();
    const nav = navigationColors(p.isDark);
    const { user, signOut } = useAuth();
    const wide = useWindowDimensions().width > 900;
    const desktop = Platform.OS !== 'web' && wide;
    const [accountOpen, setAccountOpen] = useState(false);
    const [signingOut, setSigningOut] = useState(false);
    const [feedback, setFeedback] = useState('');
    const [avatarFailed, setAvatarFailed] = useState(false);
    const name = user?.user_metadata?.display_name || user?.user_metadata?.username || user?.email?.split('@')[0] || 'Your account';
    const username = user?.user_metadata?.username || user?.email?.split('@')[0];
    const avatar = user?.user_metadata?.avatar_url;
    const version = Constants.expoConfig?.version || '1.0.0';
    const editProfile = () => router.push(user ? '/edit-profile' : '/auth/login');
    const openAccount = () => user ? setAccountOpen(true) : router.push('/auth/login');
    const openLink = (url: string) => {
        setFeedback('');
        void Linking.openURL(url).catch(() => setFeedback('Couldn’t open the link. Please try again.'));
    };
    const logout = async () => {
        setSigningOut(true);
        setFeedback('');
        try { await signOut(); router.replace('/auth/login'); }
        catch { setFeedback('Couldn’t sign out. Please try again.'); }
        finally { setSigningOut(false); }
    };
    const confirmLogout = () => {
        if (Platform.OS === 'web') {
            if (window.confirm('Log out of Datariot?')) void logout();
        } else Alert.alert('Log out', 'Log out of Datariot on this device?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log out', style: 'destructive', onPress: () => { void logout(); } },
        ]);
    };

    return <View style={[s.root, { backgroundColor: p.bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={s.safeArea}>
            <View style={s.shell}>
                <View style={s.toolbar}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')}
                        style={({ pressed }) => [s.back, { backgroundColor: pressed ? p.soft : 'transparent' }]}><Ionicons name="arrow-back" size={23} color={p.text} /></Pressable>
                    <Text accessibilityRole="header" style={[s.pageTitle, { color: p.text }]}>Settings</Text>
                    <View style={s.back} pointerEvents="none" />
                </View>
                <ScrollView style={s.scroll} contentContainerStyle={[s.scrollContent, !desktop && { paddingHorizontal: 20 }]} showsVerticalScrollIndicator={false}>
                    <View style={[s.columns, !desktop && { flexDirection: 'column' }]}>
                        <View style={[s.mainColumn, desktop && { flex: 1.45 }]}>
                            <Pressable accessibilityRole="button" accessibilityLabel={user ? 'Edit your profile' : 'Sign in'} onPress={editProfile}
                                style={({ pressed }) => [s.profileCard, { backgroundColor: pressed ? nav.tile : nav.selection }]}>
                                <View style={[s.avatar, { backgroundColor: nav.tile }]}>
                                    <Text style={[s.initial, { color: nav.ink }]}>{String(name)[0]?.toUpperCase()}</Text>
                                    {avatar && !avatarFailed && <Image source={{ uri: avatar }} style={StyleSheet.absoluteFill} onError={() => setAvatarFailed(true)} />}
                                </View>
                                <View style={s.profileText}>
                                    <Text numberOfLines={1} style={[s.profileName, { color: p.text }]}>{user ? name : 'Your account'}</Text>
                                    <Text numberOfLines={1} style={[s.profileHandle, { color: p.sub }]}>{user ? `@${username}` : 'Sign in to your Datariot account'}</Text>
                                </View>
                                <View style={s.profileEdit}><Ionicons name={user ? 'create-outline' : 'arrow-forward'} size={20} color={nav.ink} /></View>
                            </Pressable>
                            <SettingsGroup title="Account">
                                <SettingRow icon="create-outline" title="Edit profile" subtitle="Your name, bio and profile photo" onPress={editProfile} />
                                <SettingRow icon="bookmark-outline" title="Saved clips" subtitle="Your bookmarked videos" onPress={() => router.push(user ? { pathname: '/profile', params: { tab: 'saved' } } : '/auth/login')} />
                                <SettingRow icon="notifications-outline" title="Notifications" subtitle="Likes, replies, follows and updates" onPress={() => router.push('/notifications')} />
                                {user?.app_metadata?.datariot_owner === true && <SettingRow icon="stats-chart-outline" title="Site analytics" subtitle="Sign-ups, videos and activity on Datariot" onPress={() => router.push('/stats')} />}
                                <SettingRow icon="shield-checkmark-outline" title="Account details" subtitle="Email and account information" onPress={openAccount} last />
                            </SettingsGroup>
                            <SettingsGroup title="Appearance">
                                <View style={s.appearanceContent}>
                                    <View accessibilityRole="radiogroup" accessibilityLabel="Colour theme" style={s.themeOptions}>
                                        <ThemeOption value="light" selected={mode === 'light'} onSelect={setThemeMode} />
                                        <ThemeOption value="dark" selected={mode === 'dark'} onSelect={setThemeMode} />
                                    </View>
                                    <Text style={[s.themeHint, { color: p.faint }]}>Theme is saved on this device.</Text>
                                </View>
                            </SettingsGroup>
                        </View>
                        <View style={[s.sideColumn, desktop && { flex: 1 }]}>
                            
                            <SettingsGroup title="Support">
                                <SettingRow icon="book-outline" title="Help & documentation" subtitle="Guides for Datariot and Orvelis" external onPress={() => openLink('https://info.datariot.xyz')} />
                                <SettingRow icon="flag-outline" title="Report a problem" subtitle="Report bugs or send feedback" external onPress={() => openLink('https://github.com/datariotdev/datariot-app/issues/new')} last />
                            </SettingsGroup>
                        </View>
                    </View>
                    {!!feedback && <Text accessibilityLiveRegion="polite" style={[s.feedback, { color: p.danger }]}>{feedback}</Text>}
                    <View style={[s.footer, { borderTopColor: p.border }]}>
                        <Pressable accessibilityRole="button" accessibilityLabel={user ? 'Log out' : 'Sign in'} accessibilityState={{ disabled: signingOut, busy: signingOut }} aria-disabled={signingOut} aria-busy={signingOut}
                            disabled={signingOut} onPress={user ? confirmLogout : () => router.push('/auth/login')} style={s.logout}>
                            {signingOut ? <ActivityIndicator size="small" color={p.danger} /> : <Ionicons name={user ? 'log-out-outline' : 'log-in-outline'} size={18} color={user ? p.danger : p.accent} />}
                            <Text style={[s.logoutText, { color: user ? p.danger : p.accent }]}>{signingOut ? 'Signing out…' : user ? 'Log out' : 'Sign in'}</Text>
                        </Pressable>
                        <Text style={[s.footerText, { color: p.faint }]}>Datariot · v{version}</Text>
                    </View>
                </ScrollView>
            </View>
        </SafeAreaView>
        <Modal visible={accountOpen} transparent animationType="fade" onRequestClose={() => setAccountOpen(false)}>
            <View style={s.backdrop}>
                <Pressable accessibilityRole="button" accessibilityLabel="Close account details" style={StyleSheet.absoluteFill} onPress={() => setAccountOpen(false)} />
                <View style={[s.accountSheet, { backgroundColor: p.card, borderColor: p.border }]}>
                    <View style={s.sheetHeader}><Text style={[s.sheetTitle, { color: p.text }]}>Account details</Text>
                        <Pressable accessibilityRole="button" accessibilityLabel="Close account details" onPress={() => setAccountOpen(false)} style={s.sheetClose}><Ionicons name="close" size={22} color={p.text} /></Pressable></View>
                    <Text style={[s.detailLabel, { color: p.faint }]}>SIGN-IN EMAIL</Text>
                    <Text selectable style={[s.detailValue, { color: p.text }]}>{user?.email || 'Not signed in'}</Text>
                    {user?.email && <View style={[s.emailStatus, { backgroundColor: p.soft }]}><Ionicons name={user.email_confirmed_at ? 'checkmark-circle-outline' : 'mail-outline'} size={16} color={p.accent} />
                        <Text style={[s.emailStatusText, { color: p.sub }]}>{user.email_confirmed_at ? 'Email verified' : 'Email not verified'}</Text></View>}
                    <Text style={[s.detailLabel, { color: p.faint, marginTop: 24 }]}>USERNAME</Text>
                    <Text selectable style={[s.detailValue, { color: p.text }]}>{username ? `@${username}` : '—'}</Text>
                </View>
            </View>
        </Modal>
    </View>;
}

function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
    const p = usePalette();
    return <View style={s.group}>
        <Text accessibilityRole="header" style={[s.groupTitle, { color: p.sub }]}>{title.toUpperCase()}</Text>
        <View style={[s.groupBody, { borderTopColor: p.border }]}>{children}</View>
    </View>;
}

function SettingRow({ icon, title, subtitle, onPress, external, last }: { icon: Icon; title: string; subtitle: string; onPress: () => void; external?: boolean; last?: boolean }) {
    const p = usePalette();
    return <Pressable accessibilityRole={external ? 'link' : 'button'} accessibilityLabel={title} onPress={onPress}
        style={({ pressed }) => [s.row, { backgroundColor: pressed ? p.soft : 'transparent' }]}>
        <View style={s.rowIcon}><Ionicons name={icon} size={21} color={p.text} /></View>
        <View style={s.rowText}><Text style={[s.rowTitle, { color: p.text }]}>{title}</Text><Text style={[s.rowSubtitle, { color: p.sub }]}>{subtitle}</Text></View>
        <Ionicons name={external ? 'arrow-up-right-box-outline' : 'chevron-forward'} size={16} color={p.faint} />
        {!last && <View style={[s.rowRule, { backgroundColor: p.border }]} />}
    </Pressable>;
}

function ThemeOption({ value, selected, onSelect }: { value: ThemeMode; selected: boolean; onSelect: (mode: ThemeMode) => void }) {
    const p = usePalette();
    const nav = navigationColors(p.isDark);
    const dark = value === 'dark';
    return <Pressable accessibilityRole="radio" accessibilityLabel={`${dark ? 'Dark' : 'Light'} theme`} accessibilityState={{ checked: selected }} aria-checked={selected} onPress={() => onSelect(value)}
        style={({ pressed }) => [s.themeOption, { backgroundColor: selected ? nav.selection : pressed ? p.soft : 'transparent' }]}>
        <Ionicons name={dark ? 'moon-outline' : 'sunny-outline'} size={19} color={selected ? nav.ink : p.sub} />
        <Text style={[s.themeName, { color: selected ? nav.ink : p.text }]}>{dark ? 'Dark' : 'Light'}</Text>
        {selected && <Ionicons name="checkmark" size={17} color={nav.ink} />}
    </Pressable>;
}

const s = StyleSheet.create({
    root: { flex: 1 }, safeArea: { flex: 1 }, shell: { flex: 1, width: '100%', maxWidth: 840, alignSelf: 'center' },
    toolbar: { minHeight: 58, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 },
    back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    pageTitle: { flex: 1, textAlign: 'center', fontFamily: 'Outfit_600SemiBold', fontSize: 21, letterSpacing: -0.45 },
    scroll: { flex: 1 }, scrollContent: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 32 },
    columns: { flexDirection: 'row', alignItems: 'stretch', gap: 26 },
    mainColumn: { gap: 26, minWidth: 0 }, sideColumn: { gap: 24, minWidth: 0 },
    profileCard: { minHeight: 82, borderRadius: 14, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
    avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    initial: { fontFamily: 'Outfit_500Medium', fontSize: 22 },
    profileText: { flex: 1, minWidth: 0 }, profileName: { fontFamily: 'Outfit_600SemiBold', fontSize: 18, letterSpacing: -0.4 },
    profileHandle: { fontFamily: 'Outfit_400Regular', fontSize: 12, marginTop: 3 },
    profileEdit: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    group: { minWidth: 0 },
    groupTitle: { fontFamily: 'Outfit_500Medium', fontSize: 10, letterSpacing: 1.5, marginBottom: 10, marginLeft: 2 },
    groupBody: { borderTopWidth: StyleSheet.hairlineWidth },
    row: { position: 'relative', minHeight: 60, paddingHorizontal: 2, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 8 },
    rowIcon: { width: 28, height: 32, alignItems: 'center', justifyContent: 'center' },
    rowText: { flex: 1, minWidth: 0 }, rowTitle: { fontFamily: 'Outfit_500Medium', fontSize: 15, lineHeight: 20 },
    rowSubtitle: { fontFamily: 'Outfit_400Regular', fontSize: 12, lineHeight: 16, marginTop: 2 },
    rowRule: { position: 'absolute', left: 42, right: 2, bottom: 0, height: StyleSheet.hairlineWidth },
    appearanceContent: { paddingTop: 12 },
    themeOptions: { flexDirection: 'row', gap: 6 },
    themeOption: { flex: 1, minWidth: 0, minHeight: 46, borderRadius: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
    themeName: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 14 },
    themeHint: { fontFamily: 'Outfit_400Regular', fontSize: 11, marginTop: 10 },
    footer: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: 24, paddingTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
    logout: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9 }, logoutText: { fontFamily: 'Outfit_500Medium', fontSize: 12 },
    footerText: { flexShrink: 1, fontFamily: 'Outfit_400Regular', fontSize: 11, textAlign: 'right' },
    feedback: { fontSize: 12, marginTop: 20, fontFamily: 'Outfit_400Regular' },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: 24 },
    accountSheet: { width: '100%', maxWidth: 440, borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 22 },
    sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 20 },
    sheetTitle: { fontFamily: 'Outfit_500Medium', fontSize: 23, letterSpacing: -0.5 }, sheetClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    detailLabel: { fontFamily: 'Outfit_500Medium', fontSize: 9, letterSpacing: 1.4, marginBottom: 9 }, detailValue: { fontFamily: 'Outfit_400Regular', fontSize: 15, lineHeight: 22 },
    emailStatus: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 7, borderRadius: 8, padding: 8, marginTop: 12 },
    emailStatusText: { fontFamily: 'Outfit_400Regular', fontSize: 11 },
});
