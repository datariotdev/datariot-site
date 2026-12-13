/** @jsxImportSource react */
import React, { useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import { useTheme, type ThemeMode } from '../components/Theme/ThemeProvider';
import { usePalette } from '../design-system/palette';
import { useAuth } from '../lib/supabase/hooks/useAuth';
import { ReferralCard } from '../components/Access/ReferralCard';

type Icon = keyof typeof Ionicons.glyphMap;

export default function SettingsScreen() {
    const router = useRouter();
    const p = usePalette();
    const { mode, setThemeMode } = useTheme();
    const { user, signOut } = useAuth();
    const wide = useWindowDimensions().width > 900;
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

    const hero = <ProfileHero name={String(name)} handle={user ? `@${username}` : 'Sign in to your Datariot account'} signedIn={!!user}
        avatar={avatar && !avatarFailed ? avatar : undefined} onAvatarError={() => setAvatarFailed(true)}
        onEdit={editProfile} onView={() => router.push(user ? '/profile' : '/auth/login')} />;
    const account = <SettingsGroup title="Account">
        <SettingRow icon="create-outline" tint="#4C7BD9" title="Edit profile" subtitle="Your name, bio and profile photo" onPress={editProfile} />
        <SettingRow icon="bookmark-outline" tint="#8B6CF0" title="Saved clips" subtitle="Keep your favourite ideas close" onPress={() => router.push(user ? { pathname: '/profile', params: { tab: 'saved' } } : '/auth/login')} />
        <SettingRow icon="notifications-outline" tint="#E8913A" title="Notifications" subtitle="Likes, replies, follows and updates" onPress={() => router.push('/notifications')} />
        <SettingRow icon="shield-checkmark-outline" tint="#2FA58C" title="Account details" subtitle="Your sign-in email and account information" onPress={openAccount} last />
    </SettingsGroup>;
    const appearance = <SettingsGroup title="Appearance">
        <View style={s.appearanceContent}>
            <Text style={[s.appearanceHint, { color: p.sub }]}>Pick your kind of atmosphere.</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="Colour theme" style={s.themeOptions}>
                <ThemeOption value="light" selected={mode === 'light'} onSelect={setThemeMode} />
                <ThemeOption value="dark" selected={mode === 'dark'} onSelect={setThemeMode} />
            </View>
            <Text style={[s.themeHint, { color: p.faint }]}>Saved on this device.</Text>
        </View>
    </SettingsGroup>;
    const help = <SettingsGroup title="A little help">
        <SettingRow icon="book-outline" tint="#587EB5" title="Help & documentation" subtitle="Get to know Datariot and Orvelis" external onPress={() => openLink('https://info.datariot.xyz')} />
        <SettingRow icon="flag-outline" tint="#D9556A" title="Report a problem" subtitle="Tell us what needs a closer look" external onPress={() => openLink('https://github.com/datariotdev/datariot-app/issues/new')} last />
    </SettingsGroup>;
    const session = <SettingsGroup title="Session">
        <Pressable accessibilityRole="button" accessibilityLabel={user ? 'Log out' : 'Sign in'} accessibilityState={{ disabled: signingOut, busy: signingOut }} aria-disabled={signingOut} aria-busy={signingOut}
            disabled={signingOut} onPress={user ? confirmLogout : () => router.push('/auth/login')}
            style={({ pressed, hovered }: any) => [s.row, { backgroundColor: pressed || hovered ? p.soft : 'transparent' }]}>
            <View style={[s.rowIcon, { backgroundColor: user ? 'rgba(240,97,109,0.13)' : p.soft }]}>
                {signingOut ? <ActivityIndicator size="small" color={p.danger} /> : <Ionicons name={user ? 'log-out-outline' : 'log-in-outline'} size={18} color={user ? p.danger : p.accent} />}
            </View>
            <View style={s.rowText}>
                <Text style={[s.rowTitle, { color: user ? p.danger : p.text }]}>{signingOut ? 'Signing out…' : user ? 'Log out' : 'Sign in'}</Text>
                <Text numberOfLines={1} style={[s.rowSubtitle, { color: p.faint }]}>{user?.email ? `Signed in as ${user.email}` : 'Pick up where you left off'}</Text>
            </View>
        </Pressable>
    </SettingsGroup>;

    return <View style={[s.root, { backgroundColor: p.bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={s.safeArea}>
            <View style={s.shell}>
                <View style={[s.toolbar, !wide && { paddingHorizontal: 16 }]}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.canGoBack() ? router.back() : router.replace('/profile')}
                        style={({ hovered }: any) => [s.back, { borderColor: p.border, backgroundColor: hovered ? p.soft : p.card }]}><Ionicons name="arrow-back" size={19} color={p.text} /></Pressable>
                    <Text style={[s.breadcrumb, { color: p.text }]}>datariot<Text style={{ color: p.faint, fontFamily: 'Outfit_400Regular' }}> / settings</Text></Text>
                </View>
                <ScrollView style={s.scroll} contentContainerStyle={[s.scrollContent, !wide && { paddingHorizontal: 16 }]} showsVerticalScrollIndicator={false}>
                    <View style={s.intro}>
                        <Text style={[s.headline, { color: p.text }, !wide && { fontSize: 30, lineHeight: 35 }]}>Make Datariot yours.</Text>
                        <Text style={[s.subtitle, { color: p.sub }]}>The details that make it feel like you.</Text>
                    </View>
                    {wide ? <View style={s.columns}>
                        <View style={[s.column, { flex: 1.3 }]}>{hero}{account}{help}</View>
                        <View style={[s.column, { flex: 1 }]}>{user && <ReferralCard />}{appearance}{session}</View>
                    </View> : <View style={s.column}>{hero}{user && <ReferralCard />}{account}{appearance}{help}{session}</View>}
                    {!!feedback && <Text accessibilityLiveRegion="polite" style={[s.feedback, { color: p.danger }]}>{feedback}</Text>}
                    <Text style={[s.footerText, { color: p.faint }]}>Datariot v{version} · A little more curious, every day.</Text>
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

function ProfileHero({ name, handle, signedIn, avatar, onAvatarError, onEdit, onView }: { name: string; handle: string; signedIn: boolean; avatar?: string; onAvatarError: () => void; onEdit: () => void; onView: () => void }) {
    const p = usePalette();
    const cover = p.isDark ? ['#0B1020', '#1B2C4A', '#3D5F8A'] as const : ['#587EB5', '#9DB8E3', '#D9E4FF'] as const;
    return <View style={[s.hero, { backgroundColor: p.card, borderColor: p.border }]}>
        <View style={s.cover}>
            <LinearGradient colors={cover} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View pointerEvents="none" style={[s.ring, { width: 300, height: 300, right: -70, top: -170 }]} />
            <View pointerEvents="none" style={[s.ring, { width: 190, height: 190, right: -10, top: -110, opacity: 0.7 }]} />
            <View pointerEvents="none" style={[s.ring, { width: 120, height: 120, left: '38%', top: 34, opacity: 0.45 }]} />
        </View>
        <View style={s.heroBody}>
            <View style={[s.avatarRing, { backgroundColor: p.card }]}>
                <View style={[s.avatar, { backgroundColor: p.isDark ? '#1B2537' : '#E4ECFA' }]}>
                    <Text style={[s.initial, { color: p.isDark ? '#D9E4FF' : '#3D5F8A' }]}>{signedIn ? name[0]?.toUpperCase() : '?'}</Text>
                    {avatar && <Image source={{ uri: avatar }} style={StyleSheet.absoluteFill} onError={onAvatarError} />}
                </View>
            </View>
            <View style={s.heroText}>
                <Text numberOfLines={1} style={[s.profileName, { color: p.text }]}>{signedIn ? name : 'Your next idea starts here.'}</Text>
                <Text numberOfLines={1} style={[s.profileHandle, { color: p.sub }]}>{handle}</Text>
            </View>
            <View style={s.heroActions}>
                <Pressable accessibilityRole="button" accessibilityLabel={signedIn ? 'Edit your profile' : 'Sign in'} onPress={onEdit}
                    style={({ pressed, hovered }: any) => [s.pill, { backgroundColor: p.accent, opacity: pressed ? 0.85 : hovered ? 0.92 : 1 }]}>
                    <Ionicons name={signedIn ? 'create-outline' : 'log-in-outline'} size={15} color={p.onAccent} />
                    <Text style={[s.pillText, { color: p.onAccent }]}>{signedIn ? 'Edit profile' : 'Sign in'}</Text>
                </Pressable>
                {signedIn && <Pressable accessibilityRole="button" accessibilityLabel="View your profile" onPress={onView}
                    style={({ pressed, hovered }: any) => [s.pill, { borderWidth: 1, borderColor: p.border, backgroundColor: pressed || hovered ? p.soft : 'transparent' }]}>
                    <Text style={[s.pillText, { color: p.text }]}>View profile</Text>
                    <Ionicons name="arrow-forward" size={14} color={p.text} />
                </Pressable>}
            </View>
        </View>
    </View>;
}

function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
    const p = usePalette();
    return <View>
        <Text accessibilityRole="header" style={[s.groupTitle, { color: p.faint }]}>{title.toUpperCase()}</Text>
        <View style={[s.group, { backgroundColor: p.card, borderColor: p.border }]}>{children}</View>
    </View>;
}

function SettingRow({ icon, tint, title, subtitle, onPress, external, last }: { icon: Icon; tint: string; title: string; subtitle: string; onPress: () => void; external?: boolean; last?: boolean }) {
    const p = usePalette();
    return <Pressable accessibilityRole={external ? 'link' : 'button'} accessibilityLabel={title} onPress={onPress}
        style={({ pressed, hovered }: any) => [s.row, { backgroundColor: pressed || hovered ? p.soft : 'transparent' }]}>
        <View style={[s.rowIcon, { backgroundColor: tint + (p.isDark ? '2E' : '1A') }]}><Ionicons name={icon} size={18} color={tint} /></View>
        <View style={s.rowText}><Text style={[s.rowTitle, { color: p.text }]}>{title}</Text><Text numberOfLines={1} style={[s.rowSubtitle, { color: p.faint }]}>{subtitle}</Text></View>
        <Ionicons name={external ? 'arrow-up-right-box-outline' : 'chevron-forward'} size={16} color={p.faint} />
        {!last && <View style={[s.rowRule, { backgroundColor: p.border }]} />}
    </Pressable>;
}

function ThemeOption({ value, selected, onSelect }: { value: ThemeMode; selected: boolean; onSelect: (mode: ThemeMode) => void }) {
    const p = usePalette();
    const dark = value === 'dark';
    const previewBackground = dark ? '#08090D' : '#DAE6F7';
    const previewCard = dark ? '#252D3A' : '#FFFFFF';
    const previewInk = dark ? '#B1C1D8' : '#7C93B3';
    return <Pressable accessibilityRole="radio" accessibilityLabel={`${dark ? 'Dark' : 'Light'} theme`} accessibilityState={{ checked: selected }} aria-checked={selected} onPress={() => onSelect(value)}
        style={({ pressed }) => [s.themeOption, { borderColor: selected ? p.accent : p.border, backgroundColor: selected ? p.soft : 'transparent', opacity: pressed ? 0.8 : 1 }]}>
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.themePreview, { backgroundColor: previewBackground }]}>
            <View style={[s.previewSidebar, { backgroundColor: previewCard }]}><View style={[s.previewDot, { backgroundColor: previewInk }]} /><View style={[s.previewLine, { backgroundColor: previewInk }]} /><View style={[s.previewLine, { backgroundColor: previewInk }]} /></View>
            <View style={s.previewBody}><View style={[s.previewHeading, { backgroundColor: previewInk }]} /><View style={s.previewTiles}>{[0, 1, 2].map(i => <View key={i} style={[s.previewTile, { backgroundColor: previewCard }]} />)}</View></View>
        </View>
        <View style={s.themeLabel}><Ionicons name={dark ? 'moon-outline' : 'sunny-outline'} size={15} color={p.text} /><Text style={[s.themeName, { color: p.text }]}>{dark ? 'Dark' : 'Light'}</Text>
            <View style={[s.radio, { borderColor: selected ? p.accent : p.faint }]}>{selected && <View style={[s.radioDot, { backgroundColor: p.accent }]} />}</View></View>
    </Pressable>;
}

const s = StyleSheet.create({
    root: { flex: 1 }, safeArea: { flex: 1 }, shell: { flex: 1, width: '100%', maxWidth: 1080, alignSelf: 'center' },
    toolbar: { minHeight: 70, paddingHorizontal: 28, flexDirection: 'row', alignItems: 'center', gap: 13 },
    back: { width: 40, height: 40, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    breadcrumb: { flex: 1, fontFamily: 'Outfit_600SemiBold', fontSize: 19, letterSpacing: -0.5 },
    scroll: { flex: 1 }, scrollContent: { paddingHorizontal: 28, paddingTop: 8, paddingBottom: 40 },
    intro: { marginBottom: 24 },
    headline: { fontFamily: 'Outfit_600SemiBold', fontSize: 38, lineHeight: 44, letterSpacing: -1.4 },
    subtitle: { fontFamily: 'Outfit_400Regular', fontSize: 14.5, lineHeight: 21, marginTop: 6 },
    columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 22 },
    column: { gap: 22, minWidth: 0 },
    hero: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
    cover: { height: 112, overflow: 'hidden' },
    ring: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
    heroBody: { paddingHorizontal: 20, paddingBottom: 20, marginTop: -40 },
    avatarRing: { width: 84, height: 84, borderRadius: 28, padding: 4 },
    avatar: { flex: 1, borderRadius: 24, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    initial: { fontFamily: 'Outfit_600SemiBold', fontSize: 32 },
    heroText: { marginTop: 12, minWidth: 0 },
    profileName: { fontFamily: 'Outfit_600SemiBold', fontSize: 24, letterSpacing: -0.7 },
    profileHandle: { fontFamily: 'Outfit_400Regular', fontSize: 13, marginTop: 3 },
    heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
    pill: { height: 40, borderRadius: 999, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 7 },
    pillText: { fontFamily: 'Outfit_500Medium', fontSize: 13 },
    groupTitle: { fontFamily: 'Outfit_500Medium', fontSize: 10.5, letterSpacing: 1.6, marginBottom: 9, marginLeft: 4 },
    group: { borderWidth: 1, borderRadius: 20, overflow: 'hidden', paddingVertical: 4 },
    row: { position: 'relative', minHeight: 66, paddingHorizontal: 16, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 13 },
    rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    rowText: { flex: 1, minWidth: 0 }, rowTitle: { fontFamily: 'Outfit_500Medium', fontSize: 14.5, lineHeight: 19 },
    rowSubtitle: { fontFamily: 'Outfit_400Regular', fontSize: 12, lineHeight: 16, marginTop: 2 },
    rowRule: { position: 'absolute', left: 67, right: 16, bottom: 0, height: 1 },
    appearanceContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 }, appearanceHint: { fontFamily: 'Outfit_400Regular', fontSize: 12.5, lineHeight: 18, marginBottom: 12 },
    themeOptions: { flexDirection: 'row', gap: 10 }, themeOption: { flex: 1, minWidth: 0, padding: 7, borderWidth: 1, borderRadius: 13 },
    themePreview: { height: 78, flexShrink: 0, borderRadius: 8, padding: 9, flexDirection: 'row', gap: 8, overflow: 'hidden' },
    previewSidebar: { width: 16, height: 60, borderRadius: 3, paddingTop: 7, alignItems: 'center', gap: 6 },
    previewDot: { width: 6, height: 6, borderRadius: 2 }, previewLine: { width: 7, height: 2, borderRadius: 1 },
    previewBody: { flex: 1, paddingTop: 7, minWidth: 0 }, previewHeading: { width: '70%', height: 4, borderRadius: 2, marginBottom: 9 },
    previewTiles: { flexDirection: 'row', gap: 4 }, previewTile: { flex: 1, height: 32, borderRadius: 3 },
    themeLabel: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 3, paddingTop: 11, paddingBottom: 5 },
    themeName: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 12 },
    radio: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, radioDot: { width: 6, height: 6, borderRadius: 3 },
    themeHint: { fontFamily: 'Outfit_400Regular', fontSize: 10, marginTop: 12 },
    footerText: { fontFamily: 'Outfit_400Regular', fontSize: 11.5, textAlign: 'center', marginTop: 30 },
    feedback: { fontSize: 12, marginTop: 20, fontFamily: 'Outfit_400Regular' },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center', padding: 24 },
    accountSheet: { width: '100%', maxWidth: 440, borderWidth: 1, borderRadius: 23, padding: 24 },
    sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 20 },
    sheetTitle: { fontFamily: 'Outfit_500Medium', fontSize: 23, letterSpacing: -0.5 }, sheetClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    detailLabel: { fontFamily: 'Outfit_500Medium', fontSize: 9, letterSpacing: 1.4, marginBottom: 9 }, detailValue: { fontFamily: 'Outfit_400Regular', fontSize: 15, lineHeight: 22 },
    emailStatus: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 7, borderRadius: 8, padding: 8, marginTop: 12 },
    emailStatusText: { fontFamily: 'Outfit_400Regular', fontSize: 11 },
});
