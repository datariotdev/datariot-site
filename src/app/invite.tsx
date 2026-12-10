import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../design-system/palette';
import { useAuth } from '../lib/supabase/hooks/useAuth';
import { normalizeCode, savePendingCode, useAccess, type CodeResult } from '../lib/access/AccessProvider';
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
    return <View style={[s.root, { backgroundColor: p.bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <SafeAreaView style={s.root}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.center}>
                <View style={[s.card, { backgroundColor: p.card, borderColor: p.border }]}>
                    <View style={s.brand}>
                        <Image source={p.isDark ? require('../../assets/logo.png') : require('../../assets/logo-dark.png')} style={s.logo} resizeMode="contain" />
                        <Text style={[s.brandText, { color: p.text }]}>Datariot</Text>
                        <View style={[s.badge, { backgroundColor: p.soft }]}><Text style={[s.badgeText, { color: p.accent }]}>PRIVATE BETA</Text></View>
                    </View>
                    <Text style={[s.title, { color: p.text }]}>{user ? 'One step left.' : 'Datariot is invite-only for now.'}</Text>
                    <Text style={[s.sub, { color: p.sub }]}>Enter an access key or an invite code from a friend. Every member can bring in a few people.</Text>
                    <Text style={[s.label, { color: p.faint }]}>INVITE CODE</Text>
                    <TextInput value={code} onChangeText={t => { setCode(t.toUpperCase()); setMessage(''); }} onSubmitEditing={submit} placeholder="DR-XXXXXXXXXXXX" placeholderTextColor={p.faint} autoCapitalize="characters" autoCorrect={false} autoComplete="off" returnKeyType="go" accessibilityLabel="Invite code" maxLength={32} style={[s.input, { color: p.text, borderColor: message ? p.danger : p.border, backgroundColor: p.cardHigh }]} />
                    {!!message && <Text accessibilityLiveRegion="polite" style={[s.error, { color: p.danger }]}>{message}</Text>}
                    <Pressable accessibilityRole="button" disabled={busy || status === 'loading' || normalizeCode(code).length < 4} onPress={submit} style={({ pressed }) => [s.button, { backgroundColor: p.accent, opacity: pressed || normalizeCode(code).length < 4 ? 0.7 : 1 }]}>
                        {busy || status === 'loading' ? <ActivityIndicator color={p.onAccent} /> : <><Text style={[s.buttonText, { color: p.onAccent }]}>{user ? 'Unlock Datariot' : 'Continue'}</Text><Ionicons name="arrow-forward" size={17} color={p.onAccent} /></>}
                    </Pressable>
                    <View style={[s.rule, { backgroundColor: p.border }]} />
                    {user ? <><Pressable onPress={() => { void refresh(); }} style={s.link}><Text style={[s.linkText, { color: p.sub }]}>Already have access? Check again</Text></Pressable><Pressable onPress={() => { void signOut(); }} style={s.link}><Text style={[s.linkText, { color: p.sub }]}>Signed in as {user.email}. <Text style={{ color: p.accent }}>Log out</Text></Text></Pressable></> : <Pressable onPress={() => router.push('/auth/login')} style={s.link}><Text style={[s.linkText, { color: p.sub }]}>Already a member? <Text style={{ color: p.accent }}>Log in</Text></Text></Pressable>}
                </View>
                <Text style={[s.footer, { color: p.faint }]}>No code yet? Ask in our Discord or keep an eye on info.datariot.xyz.</Text>
            </KeyboardAvoidingView>
        </SafeAreaView>
    </View>;
}
const s = StyleSheet.create({
    root: { flex: 1 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
    card: { width: '100%', maxWidth: 440, borderWidth: 1, borderRadius: 23, padding: 26 },
    brand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 26 }, logo: { width: 28, height: 28 },
    brandText: { fontFamily: 'Outfit_600SemiBold', fontSize: 20, letterSpacing: -0.4, flex: 1 },
    badge: { borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 }, badgeText: { fontFamily: 'Outfit_500Medium', fontSize: 9, letterSpacing: 1.4 },
    title: { fontFamily: 'Outfit_500Medium', fontSize: 30, lineHeight: 35, letterSpacing: -1 },
    sub: { fontFamily: 'Outfit_400Regular', fontSize: 14, lineHeight: 21, marginTop: 10, marginBottom: 24 },
    label: { fontFamily: 'Outfit_500Medium', fontSize: 9, letterSpacing: 1.4, marginBottom: 9 },
    input: { height: 54, borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, fontFamily: 'Outfit_500Medium', fontSize: 18, letterSpacing: 1.5 },
    error: { fontFamily: 'Outfit_400Regular', fontSize: 12, lineHeight: 17, marginTop: 9 },
    button: { height: 52, borderRadius: 14, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
    buttonText: { fontFamily: 'Outfit_500Medium', fontSize: 15 }, rule: { height: 1, marginVertical: 20 },
    link: { minHeight: 32, justifyContent: 'center' }, linkText: { fontFamily: 'Outfit_400Regular', fontSize: 13, textAlign: 'center' },
    footer: { fontFamily: 'Outfit_400Regular', fontSize: 11, textAlign: 'center', marginTop: 16, maxWidth: 360 },
});
