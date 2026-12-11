import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { CODE_LENGTH, normalizeCode, previewInvite, savePendingCode, useAccess, type CodeResult, type InvitePreview } from '../../lib/access/AccessProvider';
import { InviteBackdrop, INVITE_BG } from './InviteBackdrop';
import { PixelDecode } from './PixelDecode';
import { OrvelisMark } from '../UI/OrvelisMark';

const DISCORD_URL = 'https://discord.gg/V3DWFyddt';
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
    const { status, checkCode, redeemCode, refresh, justJoined } = useAccess();
    const [code, setCode] = useState(typeof inviteCode === 'string' ? cleanCode(inviteCode) : '');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [done, setDone] = useState(false);
    const [inviter, setInviter] = useState<NonNullable<InvitePreview['inviter']> | null>(null);
    const [demo, setDemo] = useState(false);
    const submitting = useRef(false);
    useEffect(() => { if (!embedded && status === 'granted') router.replace(justJoined ? '/welcome' : '/(tabs)'); }, [embedded, status, router, justJoined]);
    useEffect(() => {
        setInviter(null);
        const linked = typeof inviteCode === 'string' ? cleanCode(inviteCode) : '';
        if (linked.length !== CODE_LENGTH) return;
        let live = true;
        previewInvite(linked).then(r => {
            if (!live) return;
            if (r.status === 'ok') setInviter(r.inviter?.name ? r.inviter : null);
            else if (r.status !== 'error') setMessage(MESSAGES[r.status]);
        });
        return () => { live = false; };
    }, [inviteCode]);
    useEffect(() => { if (typeof inviteCode === 'string' && inviteCode) setCode(cleanCode(inviteCode)); }, [inviteCode]);
    const submit = async (value = code) => {
        const clean = cleanCode(value);
        if (clean.length < CODE_LENGTH || submitting.current || status === 'loading') return;
        submitting.current = true;
        setBusy(true); setMessage(''); setDone(false);
        try {
            if (user) {
                const result = await redeemCode(clean);
                if (result !== 'ok') setMessage(MESSAGES[result]); else setDone(true);
            } else {
                const result = await checkCode(clean);
                if (result === 'ok') { await savePendingCode(clean); setDone(true); await new Promise<void>(resolve => setTimeout(resolve, 650)); router.push('/auth/signup-form'); }
                else setMessage(MESSAGES[result]);
            }
        } finally { submitting.current = false; setBusy(false); }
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
        ? { bg: INVITE_BG.dark, text: '#F4F7FC', sub: 'rgba(244,247,252,0.6)', faint: 'rgba(244,247,252,0.4)', line: 'rgba(218,230,247,0.16)', box: 'rgba(7,8,12,0.6)', cell: 'rgba(218,230,247,0.09)', plate: '#D9E4FF', onPlate: '#07080C', mark: '#DAE6F7' }
        : { bg: INVITE_BG.light, text: '#07080C', sub: 'rgba(7,8,12,0.6)', faint: 'rgba(7,8,12,0.42)', line: 'rgba(7,8,12,0.14)', box: 'rgba(255,255,255,0.7)', cell: '#FFFFFF', plate: '#07080C', onPlate: '#DAE6F7', mark: '#365A80' };
    return <View style={[s.root, { backgroundColor: c.bg }]}>
        <InviteBackdrop wide={wide} stageEnd={stageEnd} height={height} />
        <SafeAreaView style={s.root}>
            <View style={s.top}>
                <Image source={p.isDark ? require('../../../assets/logo.png') : require('../../../assets/logo-dark.png')} style={s.logo} resizeMode="contain" />
                <Text style={[s.brandText, { color: c.text }]}>datariot</Text>
                <View style={s.chip}><View style={[s.mark, { backgroundColor: c.mark }]} /><Text style={[s.mono, { color: c.faint }]}>V0.1 BETA</Text></View>
            </View>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.bottom, wide && s.bottomWide]}>
                <View ref={col} onLayout={measure} style={[s.col, wide && s.colWide]}>
                    {inviter && !user ? <View style={[s.from, { borderColor: c.line, backgroundColor: c.box }]}>
                        {inviter.avatar_url ? <Image source={{ uri: inviter.avatar_url }} style={s.avatar} /> : <View style={[s.avatar, { backgroundColor: c.plate, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: c.onPlate }}>{(inviter.name ?? '?').slice(0, 1).toUpperCase()}</Text></View>}
                        <Text numberOfLines={1} style={[s.fromText, { color: c.text }]}><Text style={{ fontWeight: '700' }}>{inviter.name}</Text> invited you{inviter.username ? <Text style={{ color: c.faint }}>  @{inviter.username}</Text> : null}</Text>
                    </View> : <View style={s.kicker}><View style={[s.mark, { backgroundColor: c.mark }]} /><Text style={[s.mono, { color: c.text, fontWeight: '700' }]}>00</Text><Text style={[s.mono, { color: c.faint }]}>SHORT-FORM VIDEO</Text></View>}
                    <Text style={[s.title, wide && s.titleWide, { color: c.text }]}>{user ? 'One step left.' : inviter ? 'You’re invited.' : 'Short videos.'}</Text>
                    <PixelDecode text={user ? 'Your code.' : inviter ? 'Welcome in.' : 'Sharper minds.'} style={[s.title, wide && s.titleWide]}
                        plate={c.plate} ink={c.onPlate} noise={p.isDark ? '#365A80' : '#9DB7E3'} glint={p.isDark ? 1 : 0.45} notch={c.bg} />
                    <Text style={[s.sub, { color: c.sub }]}>Discover ideas worth your attention. Explore beyond the clip with Orvelis.</Text>
                    <Pressable accessibilityRole="button" onPress={() => setDemo(true)} style={[s.demo, { borderColor: c.line }]}>
                        <OrvelisMark size={18} mode="ambient" />
                        <Text style={[s.demoText, { color: c.text }]}>Meet Orvelis <Text style={{ color: c.sub }}>· See an example</Text></Text>
                        <Ionicons name="arrow-up-outline" color={c.sub} size={15} style={{ transform: [{ rotate: '45deg' }] }} />
                    </Pressable>
                    <View style={s.labelRow}><Text style={[s.mono, { color: c.faint }]}>6-CHARACTER INVITE CODE</Text><Ionicons name="lock-closed-outline" size={13} color={c.faint} /></View>
                    <CodeCells value={code} error={!!message} done={done} locked={loading || done} c={c} danger={p.danger} plate={c.plate} onPlate={c.onPlate}
                        onChange={t => { if (submitting.current || done) return; const v = cleanCode(t); if (v !== code) setInviter(null); setCode(v); setMessage(''); if (v.length === CODE_LENGTH && v !== code) void submit(v); }}
                        onDone={() => { void submit(); }} />
                    <Pressable accessibilityRole="button" disabled={loading || !ready} onPress={() => { void submit(); }} style={({ pressed }) => [s.button, { backgroundColor: c.plate, opacity: pressed ? 0.85 : 1 }]}>
                        {done ? <><Ionicons name="checkmark-circle-outline" size={20} color={c.onPlate}/><Text style={[s.buttonText, { color: c.onPlate }]}>Code accepted</Text></> : loading ? <ActivityIndicator color={c.onPlate} /> : <><Text style={[s.buttonText, { color: c.onPlate, opacity: ready ? 1 : 0.5 }]}>{user ? 'Unlock Datariot' : 'Enter Datariot'}</Text><Ionicons name="arrow-forward" size={17} color={c.onPlate} style={{ opacity: ready ? 1 : 0.5 }} /></>}
                        <Notches color={c.bg} />
                    </Pressable>
                    {!!message && <Text accessibilityLiveRegion="polite" style={[s.error, { color: p.danger }]}>{message}</Text>}
                    {!user && <Pressable accessibilityRole="button" accessibilityLabel="Sign in to your existing Datariot account" disabled={loading || done} onPress={() => router.push('/auth/login-form')} style={({ pressed }) => [s.returning, { borderColor: c.line, backgroundColor: c.box, opacity: loading || done ? 0.5 : pressed ? 0.75 : 1 }]}>
                        <Ionicons name="person-outline" size={17} color={c.mark} />
                        <Text style={[s.returningText, { color: c.sub }]}>Already have an account?</Text>
                        <Text style={[s.signInText, { color: c.text }]}>Sign in</Text>
                        <Ionicons name="arrow-forward" size={16} color={c.mark} />
                    </Pressable>}
                    <View style={s.links}>
                        {user ? <>
                            <Pressable onPress={() => { void signOut(); }} style={s.link}><Text numberOfLines={1} style={[s.mono, s.small, { color: c.faint }]}>{user.email} · <Text style={{ color: c.text, fontWeight: '700' }}>LOG OUT</Text></Text></Pressable>
                            <Pressable onPress={() => { void refresh(); }} style={s.link}><Text style={[s.mono, s.small, { color: c.text, fontWeight: '700' }]}>CHECK AGAIN ↻</Text></Pressable>
                        </> : <>
                            <Pressable onPress={() => { void Linking.openURL(DISCORD_URL); }} style={s.link}><Text style={[s.linkText, { color: c.sub }]}>No code yet? <Text style={{ color: c.text, fontFamily: 'Inter_500Medium' }}>Get one in Discord →</Text></Text></Pressable>
                        </>}
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
        <Modal visible={demo} transparent animationType="fade" onRequestClose={() => setDemo(false)}>
            <View style={s.modalOverlay}>
                <View style={[s.modalCard, { backgroundColor: c.bg, borderColor: c.line }]}>
                    <View style={s.labelRow}><Text style={[s.mono, { color: c.mark }]}>ORVELIS · EXAMPLE</Text><Pressable accessibilityLabel="Close example" accessibilityRole="button" onPress={() => setDemo(false)} hitSlop={12}><Ionicons name="close" size={23} color={c.text}/></Pressable></View>
                    <Text style={[s.demoTitle, { color: c.text }]}>Go beyond the video.</Text>
                    <Text style={[s.question, { color: c.text }]}>How does a 3D-printed rocket engine work?</Text>
                    <Text style={[s.demoAnswer, { color: c.sub }]}>Metal additive manufacturing can build complex cooling channels directly into engine parts. Fuel flowing through these channels helps protect the combustion chamber from extreme heat.</Text>
                    <Text style={[s.mono, { color: c.faint, marginTop: 14 }]}>ILLUSTRATIVE ANSWER · NOT A LIVE AI RESPONSE</Text>
                    <Pressable accessibilityRole="button" onPress={() => setDemo(false)} style={[s.button, { backgroundColor: c.plate }]}><Text style={[s.buttonText, { color: c.onPlate }]}>Back to Datariot</Text></Pressable>
                </View>
            </View>
        </Modal>
    </View>;
}

type Colors = { bg: string; text: string; faint: string; line: string; box: string; cell: string };

/**
 * Six pixel cells over one hidden field: typing, pasting and the keyboard's own autofill all go through the
 * field; the cells only draw it. The next empty cell blinks a block cursor; a wrong code shakes the row.
 */
function CodeCells({ value, onChange, onDone, error, done, locked, c, danger, plate, onPlate }: { value: string; onChange: (t: string) => void; onDone: () => void; error: boolean; done: boolean; locked: boolean; c: Colors; danger: string; plate: string; onPlate: string }) {
    const input = useRef<TextInput>(null);
    const [focused, setFocused] = useState(false);
    const blink = useRef(new Animated.Value(1)).current;
    const shake = useRef(new Animated.Value(0)).current;
    const pops = useRef(Array.from({ length: CODE_LENGTH }, () => new Animated.Value(1))).current;
    const prevLen = useRef(value.length);
    useEffect(() => {
        if (value.length > prevLen.current) {
            for (let j = prevLen.current; j < Math.min(value.length, CODE_LENGTH); j++) {
                const v = pops[j]; v.setValue(1.12);
                Animated.spring(v, { toValue: 1, friction: 5, tension: 260, useNativeDriver: Platform.OS !== 'web' }).start();
            }
        }
        prevLen.current = value.length;
    }, [value, pops]);
    const [filled, setFilled] = useState(0);
    useEffect(() => {
        if (!done) { setFilled(0); return; }
        const ids = Array.from({ length: CODE_LENGTH }, (_, j) => setTimeout(() => setFilled(j + 1), j * 70));
        return () => ids.forEach(clearTimeout);
    }, [done]);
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
                const ch = value[i], active = focused && i === at && !done, lit = i < filled;
                return <React.Fragment key={i}>
                    {i === CODE_LENGTH / 2 && <View style={[s.dash, { backgroundColor: c.faint }]} />}
                    <Animated.View style={[s.cell, { transform: [{ scale: pops[i] }], backgroundColor: lit ? plate : ch ? c.cell : c.box, borderColor: lit ? plate : error ? danger : active ? c.text : c.line, borderWidth: active || error ? 1.5 : 1 }]}>
                        {ch ? <Text style={[s.cellText, { color: lit ? onPlate : c.text }]}>{ch}</Text>
                            : active ? <Animated.View style={[s.caret, { backgroundColor: c.text, opacity: blink }]} />
                                : <View style={[s.dot, { backgroundColor: c.faint }]} />}
                        <Notches color={c.bg} />
                    </Animated.View>
                </React.Fragment>;
            })}
        </Animated.View>
        <TextInput ref={input} editable={!locked} value={value} onChangeText={onChange} onSubmitEditing={onDone} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            autoCapitalize="characters" autoCorrect={false} autoComplete="off" spellCheck={false} returnKeyType="go" caretHidden selectionColor="transparent"
            accessibilityLabel="Invite code, six characters" style={[StyleSheet.absoluteFill, s.hidden, Platform.OS === 'web' && ({ outlineStyle: 'none', caretColor: 'transparent' } as any)]} />
    </Pressable>;
}

/** The landing's pixel-notched corners: four 4px squares in the page colour. */
export function Notches({ color }: { color: string }) {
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
    mono: { fontFamily: MONO, fontSize: 10.5, letterSpacing: 1.2 },
    small: { fontSize: 9.5 },
    bottom: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 22, paddingBottom: 18 },
    bottomWide: { justifyContent: 'center', alignItems: 'flex-start', paddingHorizontal: '7%', paddingBottom: 40 },
    col: { width: '100%', maxWidth: 470 },
    colWide: { maxWidth: 520 },
    from: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', maxWidth: '100%', borderWidth: 1, borderRadius: 24, padding: 5, paddingRight: 12, marginBottom: 12 },
    avatar: { width: 30, height: 30, borderRadius: 15 },
    fromText: { fontFamily: 'Inter_500Medium', fontSize: 13, flexShrink: 1 },
    demo: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, minHeight: 34, marginBottom: 12, alignSelf: 'flex-start' },
    demoText: { fontFamily: 'Inter_500Medium', fontSize: 12 },
    labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(7,8,12,0.55)', padding: 24, alignItems: 'center', justifyContent: 'center' },
    modalCard: { width: '100%', maxWidth: 430, borderWidth: 1, borderRadius: 16, padding: 22 },
    demoTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 25, letterSpacing: -0.8, marginVertical: 12 },
    question: { fontFamily: 'Inter_600SemiBold', fontSize: 16, lineHeight: 23 },
    demoAnswer: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, marginTop: 12 },
    kicker: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 12 },
    title: { fontFamily: 'Inter_600SemiBold', fontSize: 32, lineHeight: 35, letterSpacing: -1.4 },
    titleWide: { fontSize: 54, lineHeight: 57, letterSpacing: -2.6 },
    notch: { position: 'absolute', width: 4, height: 4 },
    sub: { fontFamily: 'Inter_400Regular', fontSize: 14.5, lineHeight: 21, marginTop: 12, marginBottom: 14, maxWidth: 360 },
    label: { marginBottom: 8 },
    cellsWrap: { alignSelf: 'stretch' },
    cells: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    cell: { flex: 1, maxWidth: 58, aspectRatio: 0.95, alignItems: 'center', justifyContent: 'center' },
    cellText: { fontFamily: MONO, fontSize: 26, fontWeight: '700' },
    caret: { width: 12, height: 22 },
    dot: { width: 4, height: 4 },
    dash: { width: 10, height: 2 },
    linkText: { fontFamily: 'Inter_400Regular', fontSize: 13.5 },
    hidden: { opacity: 0.011, color: 'transparent', fontSize: 1 },
    button: { height: 50, marginTop: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    buttonText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
    error: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17, marginTop: 10 },
    returning: { minHeight: 44, borderWidth: 1, borderRadius: 8, marginTop: 10, paddingHorizontal: 10, gap: 7, flexDirection: 'row', alignItems: 'center' },
    returningText: { flex: 1, flexShrink: 1, fontFamily: 'Inter_400Regular', fontSize: 12.5 },
    signInText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    links: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 8 },
    link: { minHeight: 32, justifyContent: 'center', flexShrink: 1 },
});
