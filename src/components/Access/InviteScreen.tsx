import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { CODE_LENGTH, normalizeCode, savePendingCode, useAccess, type CodeResult } from '../../lib/access/AccessProvider';
import { InviteBackdrop, INVITE_BG } from './InviteBackdrop';

const DISCORD_URL = 'https://discord.gg/SKWCux4bb';
/** What can go in a code: letters and digits only, upper case, six at most. */
const cleanCode = (t: string) => normalizeCode(t).replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
const MESSAGES: Record<Exclude<CodeResult, 'ok'>, string> = {
    invalid: 'That code doesn’t exist or is no longer active.',
    full: 'All invites for this code have been used.',
    own: 'That’s your own invite code. Ask a friend for theirs.',
    signed_out: 'Please sign in again and re-enter the code.',
    slow: 'Too many tries. Wait a few minutes and try again.',
    error: 'Couldn’t check the code. Please try again.',
};
export function InviteScreen({ inviteCode, embedded = false }: { inviteCode?: string; embedded?: boolean }) {
    const p = usePalette();
    const router = useRouter();
    const { user, signOut } = useAuth();
    const { status, checkCode, redeemCode, refresh } = useAccess();
    const [code, setCode] = useState(typeof inviteCode === 'string' ? cleanCode(inviteCode) : '');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    useEffect(() => { if (!embedded && status === 'granted') router.replace('/(tabs)'); }, [embedded, status, router]);
    useEffect(() => { if (typeof inviteCode === 'string' && inviteCode) setCode(cleanCode(inviteCode)); }, [inviteCode]);
    const submit = async (value = code) => {
        const clean = cleanCode(value);
        if (clean.length < CODE_LENGTH || busy || status === 'loading') return;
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
    const { width, height } = useWindowDimensions();
    const wide = width >= 900;
    const ready = code.length === CODE_LENGTH;
    // the spiral fills the room above the text block; measure where that block starts
    const col = useRef<View>(null);
    const [stageEnd, setStageEnd] = useState(height * 0.5);
    const measure = () => col.current?.measureInWindow((_x, y) => { if (y > 0) setStageEnd(y); });
    const loading = busy || status === 'loading';
    const c = p.isDark
        ? { bg: INVITE_BG.dark, text: '#F4F7FC', sub: 'rgba(244,247,252,0.6)', faint: 'rgba(244,247,252,0.4)', line: 'rgba(218,230,247,0.16)', box: 'rgba(7,8,12,0.6)', cell: 'rgba(218,230,247,0.09)', plate: '#DAE6F7', onPlate: '#07080C', mark: '#DAE6F7' }
        : { bg: INVITE_BG.light, text: '#07080C', sub: 'rgba(7,8,12,0.6)', faint: 'rgba(7,8,12,0.42)', line: 'rgba(7,8,12,0.14)', box: 'rgba(255,255,255,0.7)', cell: '#FFFFFF', plate: '#07080C', onPlate: '#FFFFFF', mark: '#365A80' };
    return <View style={[s.root, { backgroundColor: c.bg }]}>
        <InviteBackdrop wide={wide} stageEnd={stageEnd} height={height} />
        <SafeAreaView style={s.root}>
            <View style={s.top}>
                <Image source={p.isDark ? require('../../../assets/logo.png') : require('../../../assets/logo-dark.png')} style={s.logo} resizeMode="contain" />
                <Text style={[s.brandText, { color: c.text }]}>datariot</Text>
                <View style={s.chip}><View style={[s.mark, { backgroundColor: c.mark }]} /><Text style={[s.mono, { color: c.faint }]}>V0.1 · PRIVATE BETA</Text></View>
            </View>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.bottom, wide && s.bottomWide]}>
                <View ref={col} onLayout={measure} style={[s.col, wide && s.colWide]}>
                    <View style={s.kicker}><View style={[s.mark, { backgroundColor: c.mark }]} /><Text style={[s.mono, { color: c.text, fontWeight: '700' }]}>00</Text><Text style={[s.mono, { color: c.faint }]}>BY INVITE</Text></View>
                    <Text style={[s.title, wide && s.titleWide, { color: c.text }]}>{user ? 'One step left.' : 'Private beta.'}</Text>
                    <View style={[s.plate, { backgroundColor: c.plate }]}>
                        <Text style={[s.title, wide && s.titleWide, { color: c.onPlate }]}>{user ? 'Enter your code.' : 'Invite only.'}</Text>
                        <Notches color={c.bg} />
                    </View>
                    <Text style={[s.sub, { color: c.sub }]}>Datariot is a short-form video platform for useful ideas and AI-assisted exploration with Orvelis. Enter your invite code to join.</Text>
                    <Text style={[s.mono, s.label, { color: c.faint }]}>INVITE CODE · 6 CHARACTERS</Text>
                    <CodeCells value={code} error={!!message} c={c} danger={p.danger}
                        onChange={t => { const v = cleanCode(t); setCode(v); setMessage(''); if (v.length === CODE_LENGTH && v !== code) void submit(v); }}
                        onDone={() => { void submit(); }} />
                    <Pressable accessibilityRole="button" disabled={loading || !ready} onPress={() => { void submit(); }} style={({ pressed }) => [s.button, { backgroundColor: c.plate, opacity: !ready && !loading ? 0.4 : pressed ? 0.85 : 1 }]}>
                        {loading ? <ActivityIndicator color={c.onPlate} /> : <><Text style={[s.buttonText, { color: c.onPlate }]}>{user ? 'Unlock Datariot' : 'Continue'}</Text><Ionicons name="arrow-forward" size={17} color={c.onPlate} /></>}
                        <Notches color={c.bg} />
                    </Pressable>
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

type Colors = { bg: string; text: string; faint: string; line: string; box: string; cell: string };

/**
 * Six pixel cells over one hidden field: typing, pasting and the keyboard's own autofill all go through the
 * field; the cells only draw it. The next empty cell blinks a block cursor; a wrong code shakes the row.
 */
function CodeCells({ value, onChange, onDone, error, c, danger }: { value: string; onChange: (t: string) => void; onDone: () => void; error: boolean; c: Colors; danger: string }) {
    const input = useRef<TextInput>(null);
    const [focused, setFocused] = useState(false);
    const blink = useRef(new Animated.Value(1)).current;
    const shake = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(blink, { toValue: 0, duration: 1, delay: 520, useNativeDriver: Platform.OS !== 'web' }),
            Animated.timing(blink, { toValue: 1, duration: 1, delay: 520, useNativeDriver: Platform.OS !== 'web' }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [blink]);
    useEffect(() => {
        if (!error) return;
        const step = (x: number) => Animated.timing(shake, { toValue: x, duration: 55, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' });
        Animated.sequence([step(-7), step(7), step(-5), step(5), step(0)]).start();
    }, [error, shake]);
    const at = Math.min(value.length, CODE_LENGTH - 1);
    return <Pressable onPress={() => input.current?.focus()} style={s.cellsWrap} accessible={false}>
        <Animated.View style={[s.cells, { transform: [{ translateX: shake }] }]}>
            {Array.from({ length: CODE_LENGTH }, (_, i) => {
                const ch = value[i], active = focused && i === at;
                return <React.Fragment key={i}>
                    {i === CODE_LENGTH / 2 && <View style={[s.dash, { backgroundColor: c.faint }]} />}
                    <View style={[s.cell, { backgroundColor: ch ? c.cell : c.box, borderColor: error ? danger : active ? c.text : c.line, borderWidth: active || error ? 1.5 : 1 }]}>
                        {ch ? <Text style={[s.cellText, { color: c.text }]}>{ch}</Text>
                            : active ? <Animated.View style={[s.caret, { backgroundColor: c.text, opacity: blink }]} />
                                : <View style={[s.dot, { backgroundColor: c.faint }]} />}
                        <Notches color={c.bg} />
                    </View>
                </React.Fragment>;
            })}
        </Animated.View>
        <TextInput ref={input} value={value} onChangeText={onChange} onSubmitEditing={onDone} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            maxLength={CODE_LENGTH} autoCapitalize="characters" autoCorrect={false} autoComplete="off" spellCheck={false} returnKeyType="go" caretHidden selectionColor="transparent"
            accessibilityLabel="Invite code, six characters" style={[StyleSheet.absoluteFill, s.hidden, Platform.OS === 'web' && ({ outlineStyle: 'none', caretColor: 'transparent' } as any)]} />
    </Pressable>;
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
    title: { fontFamily: 'Inter_600SemiBold', fontSize: 42, lineHeight: 45, letterSpacing: -2 },
    titleWide: { fontSize: 68, lineHeight: 70, letterSpacing: -3.4 },
    plate: { alignSelf: 'flex-start', marginTop: 4, marginLeft: -4, paddingHorizontal: 10, paddingBottom: 3 },
    notch: { position: 'absolute', width: 4, height: 4 },
    sub: { fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, marginTop: 14, marginBottom: 22, maxWidth: 380 },
    label: { marginBottom: 10 },
    cellsWrap: { alignSelf: 'stretch' },
    cells: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    cell: { flex: 1, maxWidth: 62, aspectRatio: 0.8, alignItems: 'center', justifyContent: 'center' },
    cellText: { fontFamily: MONO, fontSize: 26, fontWeight: '700' },
    caret: { width: 12, height: 22 },
    dot: { width: 4, height: 4 },
    dash: { width: 10, height: 2 },
    hidden: { opacity: 0.011, color: 'transparent', fontSize: 1 },
    button: { height: 54, marginTop: 14, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    buttonText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
    error: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17, marginTop: 10 },
    links: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 16 },
    link: { minHeight: 32, justifyContent: 'center', flexShrink: 1 },
});
