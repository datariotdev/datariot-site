import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../design-system/palette';
import { useAuth } from '../lib/supabase/hooks/useAuth';
import { normalizeCode, savePendingCode, useAccess, type CodeResult } from '../lib/access/AccessProvider';
import { InviteBackdrop, INVITE_BG } from '../components/Access/InviteBackdrop';

const DISCORD_URL = 'https://discord.gg/SKWCux4bb';
const MESSAGES: Record<Exclude<CodeResult, 'ok'>, string> = {
    invalid: 'That code doesn’t exist or is no longer active.',
    full: 'All invites for this code have been used.',
    own: 'That’s your own invite code. Ask a friend for theirs.',
    signed_out: 'Please sign in again and re-enter the code.',
    error: 'Couldn’t check the code. Please try again.',
};
export default function InviteScreen() {
    const p = usePalette();
    const router = useRouter();
    const params = useLocalSearchParams<{ code?: string }>();
    const { user, signOut } = useAuth();
    const { status, checkCode, redeemCode, refresh } = useAccess();
    const [code, setCode] = useState(typeof params.code === 'string' ? normalizeCode(params.code) : '');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    useEffect(() => { if (status === 'granted') router.replace('/(tabs)'); }, [status, router]);
    useEffect(() => { if (typeof params.code === 'string' && params.code) setCode(normalizeCode(params.code)); }, [params.code]);
    const submit = async () => {
        const clean = normalizeCode(code);
        if (clean.length < 4 || busy || status === 'loading') return;
        setBusy(true); setMessage('');
        try {
            if (user) {
                const result = await redeemCode(clean);
                if (result !== 'ok') setMessage(MESSAGES[result]);
            } else {
                const result = await checkCode(clean);
                if (result === 'ok') { await savePendingCode(clean); router.push('/auth/signup-form'); }
                else setMessage(MESSAGES[result]);
            }
        } finally { setBusy(false); }
    };
    const wide = useWindowDimensions().width >= 900;
    const ready = normalizeCode(code).length >= 4;
    const loading = busy || status === 'loading';
    const c = p.isDark
        ? { bg: INVITE_BG.dark, text: '#F4F7FC', sub: 'rgba(244,247,252,0.6)', faint: 'rgba(244,247,252,0.4)', line: 'rgba(218,230,247,0.16)', box: 'rgba(7,8,12,0.6)', plate: '#DAE6F7', onPlate: '#07080C', mark: '#DAE6F7' }
        : { bg: INVITE_BG.light, text: '#07080C', sub: 'rgba(7,8,12,0.6)', faint: 'rgba(7,8,12,0.42)', line: 'rgba(7,8,12,0.14)', box: 'rgba(247,249,252,0.7)', plate: '#07080C', onPlate: '#FFFFFF', mark: '#365A80' };
    return <View style={[s.root, { backgroundColor: c.bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <InviteBackdrop wide={wide} />
        <SafeAreaView style={s.root}>
            <View style={s.top}>
                <Image source={p.isDark ? require('../../assets/logo.png') : require('../../assets/logo-dark.png')} style={s.logo} resizeMode="contain" />
                <Text style={[s.brandText, { color: c.text }]}>datariot</Text>
                <View style={s.chip}><View style={[s.mark, { backgroundColor: c.mark }]} /><Text style={[s.mono, { color: c.faint }]}>V0.1 · PRIVATE BETA</Text></View>
            </View>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.bottom, wide && s.bottomWide]}>
                <View style={[s.col, wide && s.colWide]}>
                    <View style={s.kicker}><View style={[s.mark, { backgroundColor: c.mark }]} /><Text style={[s.mono, { color: c.text, fontWeight: '700' }]}>00</Text><Text style={[s.mono, { color: c.faint }]}>BY INVITE</Text></View>
                    <Text style={[s.title, wide && s.titleWide, { color: c.text }]}>{user ? 'One step left.' : 'Private beta.'}</Text>
                    <View style={[s.plate, { backgroundColor: c.plate }]}>
                        <Text style={[s.title, wide && s.titleWide, { color: c.onPlate }]}>{user ? 'Enter your code.' : 'Invite only.'}</Text>
                        <Notches color={c.bg} />
                    </View>
                    <Text style={[s.sub, { color: c.sub }]}>Enter an access key or an invite code from a friend. Every member can bring in a few people.</Text>
                    <View style={s.row}>
                        <TextInput value={code} onChangeText={t => { setCode(t.toUpperCase()); setMessage(''); }} onSubmitEditing={submit} placeholder="DR-XXXXXXXXXXXX" placeholderTextColor={c.faint} autoCapitalize="characters" autoCorrect={false} autoComplete="off" returnKeyType="go" accessibilityLabel="Invite code" maxLength={32}
                            style={[s.input, { color: c.text, borderColor: message ? p.danger : c.line, backgroundColor: c.box }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)]} />
                        <Pressable accessibilityRole="button" disabled={loading || !ready} onPress={submit} style={({ pressed }) => [s.button, { backgroundColor: c.plate, opacity: !ready && !loading ? 0.45 : pressed ? 0.85 : 1 }]}>
                            {loading ? <ActivityIndicator color={c.onPlate} /> : <><Text style={[s.buttonText, { color: c.onPlate }]}>{user ? 'Unlock' : 'Continue'}</Text><Ionicons name="arrow-forward" size={17} color={c.onPlate} /></>}
                            <Notches color={c.bg} />
                        </Pressable>
                    </View>
                    {!!message && <Text accessibilityLiveRegion="polite" style={[s.error, { color: p.danger }]}>{message}</Text>}
                    <View style={s.links}>
                        {user ? <>
                            <Pressable onPress={() => { void signOut(); }} style={s.link}><Text numberOfLines={1} style={[s.mono, s.small, { color: c.faint }]}>{user.email} · <Text style={{ color: c.text, fontWeight: '700' }}>LOG OUT</Text></Text></Pressable>
                            <Pressable onPress={() => { void refresh(); }} style={s.link}><Text style={[s.mono, s.small, { color: c.text, fontWeight: '700' }]}>CHECK AGAIN ↻</Text></Pressable>
                        </> : <>
                            <Pressable onPress={() => router.push('/auth/login')} style={s.link}><Text style={[s.mono, s.small, { color: c.faint }]}>MEMBER? <Text style={{ color: c.text, fontWeight: '700' }}>LOG IN</Text></Text></Pressable>
                            <Pressable onPress={() => { void Linking.openURL(DISCORD_URL); }} style={s.link}><Text style={[s.mono, s.small, { color: c.faint }]}>NO CODE? <Text style={{ color: c.text, fontWeight: '700' }}>DISCORD ↗</Text></Text></Pressable>
                        </>}
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    </View>;
}

/** The landing's pixel-notched corners: four 4px squares in the page colour. */
function Notches({ color }: { color: string }) {
    return <>{NOTCH.map((pos, i) => <View key={i} pointerEvents="none" style={[s.notch, pos, { backgroundColor: color }]} />)}</>;
}
const NOTCH = [{ top: 0, left: 0 }, { top: 0, right: 0 }, { bottom: 0, left: 0 }, { bottom: 0, right: 0 }];
const MONO = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', ios: 'Menlo', default: 'monospace' });

const s = StyleSheet.create({
    root: { flex: 1 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 22, paddingTop: 18 },
    logo: { width: 24, height: 24 },
    brandText: { fontFamily: 'Inter_600SemiBold', fontSize: 18, letterSpacing: -0.5, flex: 1 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    mark: { width: 6, height: 6 },
    mono: { fontFamily: MONO, fontSize: 10, letterSpacing: 1.8 },
    small: { fontSize: 9.5 },
    bottom: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 22, paddingBottom: 26 },
    bottomWide: { justifyContent: 'center', alignItems: 'flex-start', paddingHorizontal: '7%', paddingBottom: 40 },
    col: { width: '100%', maxWidth: 470 },
    colWide: { maxWidth: 520 },
    kicker: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 16 },
    title: { fontFamily: 'Inter_600SemiBold', fontSize: 46, lineHeight: 48, letterSpacing: -2.2 },
    titleWide: { fontSize: 68, lineHeight: 70, letterSpacing: -3.4 },
    plate: { alignSelf: 'flex-start', marginTop: 4, marginLeft: -4, paddingHorizontal: 10, paddingBottom: 3 },
    notch: { position: 'absolute', width: 4, height: 4 },
    sub: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, marginTop: 16, marginBottom: 26, maxWidth: 360 },
    row: { flexDirection: 'row', gap: 10 },
    input: { flex: 1, minWidth: 0, height: 54, borderWidth: 1, paddingHorizontal: 16, fontFamily: MONO, fontSize: 15, letterSpacing: 2 },
    button: { height: 54, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    buttonText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
    error: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17, marginTop: 10 },
    links: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 16 },
    link: { minHeight: 32, justifyContent: 'center', flexShrink: 1 },
});
