import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { CODE_LENGTH, normalizeCode, previewInvite, savePendingCode, useAccess, type CodeResult, type InvitePreview } from '../../lib/access/AccessProvider';
import { OrvelisMark } from '../UI/OrvelisMark';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';

const DISCORD_URL = 'https://discord.gg/V3DWFyddt';
const INFO_URL = 'https://info.datariot.xyz';
// real Datariot clips from the feed, nine vertical cards side by side (same atlas as the old backdrop)
const CLIPS = require('../../../assets/invite/clips.jpg');
const CLIP_COUNT = 9;
const SHOWCASE = [1, 5, 6];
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
    const { width } = useWindowDimensions();
    const wide = width >= 900;
    const ready = code.length === CODE_LENGTH;
    const loading = busy || status === 'loading';
    // The stage is the Datariot logo itself: its ice as the ground, its ink navy for type and the button.
    const c = { bg: LOGO_ICE, text: '#17233A', sub: 'rgba(23,35,58,0.66)', faint: 'rgba(23,35,58,0.46)', line: 'rgba(40,54,76,0.16)',
        box: 'rgba(255,255,255,0.5)', cell: 'rgba(255,255,255,0.85)', plate: LOGO_INK, onPlate: LOGO_ICE, mark: LOGO_INK, card: 'rgba(255,255,255,0.42)' };
    const title = user ? 'one step left.' : inviter ? 'you’re invited.' : 'short videos.\nsharper minds.';
    const showcase = <Showcase wide={wide} card={c.card} line={c.line} />;
    const form = <View style={[s.form, wide && s.formWide]}>
        <Text style={[s.label, { color: c.faint }, wide && s.left]}>Invite code</Text>
        <CodeCells value={code} error={!!message} done={done} locked={loading || done} c={c} danger={p.danger} plate={c.plate} onPlate={c.onPlate}
            onChange={t => { if (submitting.current || done) return; const v = cleanCode(t); if (v !== code) setInviter(null); setCode(v); setMessage(''); if (v.length === CODE_LENGTH && v !== code) void submit(v); }}
            onDone={() => { void submit(); }} />
        <Pressable accessibilityRole="button" disabled={loading || !ready} onPress={() => { void submit(); }}
            style={({ pressed }) => [s.button, { backgroundColor: c.plate, opacity: !ready && !loading && !done ? 0.42 : pressed ? 0.85 : 1 }]}>
            {done ? <><Ionicons name="checkmark-circle" size={19} color={c.onPlate}/><Text style={[s.buttonText, { color: c.onPlate }]}>Code accepted</Text></>
                : loading ? <ActivityIndicator color={c.onPlate} />
                : <Text style={[s.buttonText, { color: c.onPlate }]}>{user ? 'Unlock Datariot' : 'Enter Datariot'}</Text>}
        </Pressable>
        {!!message && <Text accessibilityLiveRegion="polite" style={[s.error, { color: p.danger }, wide && s.left]}>{message}</Text>}
        {user ? <View style={[s.row, wide && s.rowLeft]}>
            <Pressable onPress={() => { void signOut(); }} style={s.link}><Text numberOfLines={1} style={[s.linkText, { color: c.faint }]}>{user.email} · <Text style={{ color: c.text }}>Log out</Text></Text></Pressable>
            <Pressable onPress={() => { void refresh(); }} style={s.link}><Text style={[s.linkText, { color: c.text }]}>Check again</Text></Pressable>
        </View> : <Pressable accessibilityRole="button" accessibilityLabel="Sign in to your existing Datariot account" disabled={loading || done}
            onPress={() => router.push('/auth/login-form')} style={({ pressed }) => [s.link, s.signIn, wide && s.leftSelf, { opacity: loading || done ? 0.5 : pressed ? 0.6 : 1 }]}>
            <Text style={[s.linkText, { color: c.sub }]}>Already have an account? <Text style={{ color: c.text, fontFamily: 'Inter_600SemiBold' }}>Sign in</Text></Text>
        </Pressable>}
    </View>;
    return <View style={[s.root, { backgroundColor: c.bg }]}>
        <View pointerEvents="none" style={s.glow} />
        <SafeAreaView style={s.root}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.root}>
            <ScrollView contentContainerStyle={[s.scroll, wide && s.scrollWide]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <View style={[s.top, wide && s.topWide]}>
                    <Image source={require('../../../assets/logo-dark.png')} style={s.logo} resizeMode="contain" />
                    <Text style={[s.brandText, { color: c.text }]}>datariot</Text>
                    <Pressable accessibilityRole="link" accessibilityLabel="About Datariot on info.datariot.xyz" onPress={() => { void Linking.openURL(INFO_URL); }}
                        style={({ pressed }) => [s.about, { borderColor: c.line, opacity: pressed ? 0.6 : 1 }]}>
                        <Text style={[s.aboutText, { color: c.text }]}>About</Text>
                        <Ionicons name="arrow-up-outline" size={13} color={c.sub} style={{ transform: [{ rotate: '45deg' }] }} />
                    </Pressable>
                </View>
                <View style={[s.main, wide && s.mainWide]}>
                    <View style={[s.copy, wide && s.copyWide]}>
                        {inviter && !user && <View style={[s.from, { borderColor: c.line, backgroundColor: c.box }, wide && s.leftSelf]}>
                            {inviter.avatar_url ? <Image source={{ uri: inviter.avatar_url }} style={s.avatar} /> : <View style={[s.avatar, { backgroundColor: c.plate, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ color: c.onPlate }}>{(inviter.name ?? '?').slice(0, 1).toUpperCase()}</Text></View>}
                            <Text numberOfLines={1} style={[s.fromText, { color: c.text }]}><Text style={{ fontWeight: '700' }}>{inviter.name}</Text> invited you</Text>
                        </View>}
                        <Text accessibilityRole="header" style={[s.title, wide && s.titleWide, { color: c.text }]}>{title}</Text>
                        <Text style={[s.sub, wide && s.subWide, { color: c.sub }]}>Ideas worth your attention — and Orvelis to take you beyond the clip.</Text>
                        {wide && <Pressable accessibilityRole="button" onPress={() => setDemo(true)} style={({ pressed }) => [s.demo, s.leftSelf, { backgroundColor: c.box, borderColor: c.line, opacity: pressed ? 0.7 : 1 }]}>
                            <OrvelisMark size={16} mode="ambient" />
                            <Text style={[s.demoText, { color: c.text }]}>See Orvelis in action</Text>
                        </Pressable>}
                        {!wide && showcase}
                        {form}
                    </View>
                    {wide && showcase}
                </View>
                <View style={[s.footer, wide && s.footerWide, { borderColor: c.line }]}>
                    {!user && <Pressable onPress={() => { void Linking.openURL(DISCORD_URL); }} style={s.link}>
                        <Text style={[s.footText, { color: c.faint }]}>{wide ? 'No code yet? ' : ''}<Text style={{ color: c.sub }}>{wide ? 'Get one in Discord' : 'Get a code'}</Text></Text>
                    </Pressable>}
                    {!wide && <Pressable accessibilityRole="button" onPress={() => setDemo(true)} style={s.link}>
                        <Text style={[s.footText, { color: c.sub }]}>See Orvelis</Text>
                    </Pressable>}
                    <Pressable onPress={() => { void Linking.openURL(INFO_URL); }} style={s.link}>
                        <Text style={[s.footText, { color: c.faint }]}>info.datariot.xyz ↗</Text>
                    </Pressable>
                </View>
            </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
        <Modal visible={demo} transparent animationType="fade" onRequestClose={() => setDemo(false)}>
            <View style={s.modalOverlay}>
                <View style={[s.modalCard, { backgroundColor: c.card, borderColor: c.line }]}>
                    <View style={s.labelRow}><Text style={[s.modalKicker, { color: c.mark }]}>Orvelis · example</Text><Pressable accessibilityLabel="Close example" accessibilityRole="button" onPress={() => setDemo(false)} hitSlop={12}><Ionicons name="close" size={22} color={c.text}/></Pressable></View>
                    <Text style={[s.demoTitle, { color: c.text }]}>go beyond the video.</Text>
                    <Text style={[s.question, { color: c.text }]}>How does a 3D-printed rocket engine work?</Text>
                    <Text style={[s.demoAnswer, { color: c.sub }]}>Metal additive manufacturing can build complex cooling channels directly into engine parts. Fuel flowing through these channels helps protect the combustion chamber from extreme heat.</Text>
                    <Text style={[s.modalNote, { color: c.faint }]}>Illustrative answer · not a live AI response</Text>
                    <Pressable accessibilityRole="button" onPress={() => setDemo(false)} style={[s.button, { backgroundColor: c.plate }]}><Text style={[s.buttonText, { color: c.onPlate }]}>Back to Datariot</Text></Pressable>
                </View>
            </View>
        </Modal>
    </View>;
}

/** Three phones showing real clips; the middle one quietly cycles through the feed. */
function Showcase({ wide, card, line }: { wide: boolean; card: string; line: string }) {
    const [index, setIndex] = useState(0);
    const [boxH, setBoxH] = useState(0);
    const [fade] = useState(() => new Animated.Value(1));
    useEffect(() => {
        const id = setInterval(() => {
            Animated.timing(fade, { toValue: 0, duration: 260, useNativeDriver: Platform.OS !== 'web' }).start(() => {
                setIndex(i => (i + 1) % CLIP_COUNT);
                Animated.timing(fade, { toValue: 1, duration: 420, useNativeDriver: Platform.OS !== 'web' }).start();
            });
        }, 3200);
        return () => clearInterval(id);
    }, [fade]);
    // On phones the card takes whatever height is left, so the phones are sized from it.
    const mid = wide ? 172 : Math.max(70, Math.min(150, (boxH - 26) / 2.05));
    const center = SHOWCASE[0] === index ? index : (SHOWCASE[1] + index) % CLIP_COUNT;
    return <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none"
        onLayout={event => setBoxH(event.nativeEvent.layout.height)}
        style={[s.showcase, wide && s.showcaseWide, { backgroundColor: card, borderColor: line }]}>
        <View style={s.showGlow} />
        {(wide || boxH > 0) && <>
            <View style={{ zIndex: 1 }}><Phone clip={SHOWCASE[1] - 4} w={mid * 0.79} side="left" /></View>
            <Animated.View style={{ opacity: fade, zIndex: 3 }}><Phone clip={center} w={mid} /></Animated.View>
            <View style={{ zIndex: 1 }}><Phone clip={SHOWCASE[2] + 1} w={mid * 0.79} side="right" /></View>
        </>}
    </View>;
}

function Phone({ clip, w, side }: { clip: number; w: number; side?: 'left' | 'right' }) {
    const h = w * 2.05;
    const bezel = Math.round(w * 0.045);
    const screenW = w - bezel * 2, screenH = h - bezel * 2;
    const offset = side === 'left' ? { marginRight: -w * 0.28, transform: [{ rotate: '-6deg' }, { translateY: 14 }] }
        : side === 'right' ? { marginLeft: -w * 0.28, transform: [{ rotate: '6deg' }, { translateY: 14 }] } : {};
    return <View style={[s.phone, { width: w, height: h, borderRadius: w * 0.17, padding: bezel, opacity: side ? 0.8 : 1 }, offset]}>
        <View style={{ width: screenW, height: screenH, borderRadius: w * 0.14, overflow: 'hidden', backgroundColor: '#000' }}>
            <Image source={CLIPS} resizeMode="stretch" style={{ width: screenW * CLIP_COUNT, height: screenH, marginLeft: -screenW * ((clip % CLIP_COUNT + CLIP_COUNT) % CLIP_COUNT) }} />
            <View style={[s.island, { width: w * 0.3, top: bezel * 1.6 }]} />
        </View>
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

const s = StyleSheet.create({
    root: { flex: 1 },
    glow: { position: 'absolute', top: -220, alignSelf: 'center', width: 620, height: 420, borderRadius: 310, backgroundColor: 'rgba(255,255,255,0.55)',
        ...(Platform.OS === 'web' ? ({ filter: 'blur(60px)' } as object) : {}) },
    scroll: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 10 },
    scrollWide: { paddingHorizontal: '6%' },
    top: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingTop: 10, paddingBottom: 4 },
    topWide: { paddingTop: 26 },
    logo: { width: 24, height: 24 },
    brandText: { fontFamily: 'Inter_600SemiBold', fontSize: 18, letterSpacing: -0.5, flex: 1 },
    about: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 18, paddingHorizontal: 13, minHeight: 34 },
    aboutText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
    main: { flex: 1 },
    mainWide: { flexDirection: 'row', alignItems: 'center', gap: 56, maxWidth: 1180, width: '100%', alignSelf: 'center' },
    copy: { flex: 1, alignItems: 'center', paddingTop: 16 },
    copyWide: { flex: 1, alignItems: 'flex-start', justifyContent: 'center', paddingTop: 0, maxWidth: 480 },
    from: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%', borderWidth: 1, borderRadius: 24, padding: 5, paddingRight: 13, marginBottom: 18 },
    avatar: { width: 28, height: 28, borderRadius: 14 },
    fromText: { fontFamily: 'Inter_500Medium', fontSize: 13, flexShrink: 1 },
    title: { fontFamily: 'Inter_600SemiBold', fontSize: 34, lineHeight: 37, letterSpacing: -1.5, textAlign: 'center' },
    titleWide: { fontSize: 64, lineHeight: 66, letterSpacing: -3, textAlign: 'left' },
    sub: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, marginTop: 8, textAlign: 'center', maxWidth: 320 },
    subWide: { textAlign: 'left', maxWidth: 420, fontSize: 16, lineHeight: 24 },
    demo: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, minHeight: 38, marginTop: 20 },
    demoText: { fontFamily: 'Inter_500Medium', fontSize: 13 },
    showcase: { width: '100%', flex: 1, minHeight: 170, maxHeight: 360, borderRadius: 28, borderWidth: 1, marginTop: 16, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
    showcaseWide: { flex: 1, height: 560, minHeight: 560, maxHeight: 560, marginTop: 0, borderRadius: 40 },
    showGlow: { position: 'absolute', bottom: -120, width: 360, height: 240, borderRadius: 180, backgroundColor: 'rgba(125,165,217,0.28)',
        ...(Platform.OS === 'web' ? ({ filter: 'blur(50px)' } as object) : {}) },
    phone: { backgroundColor: '#141C29', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', shadowColor: '#28364C', shadowOpacity: 0.28, shadowRadius: 22, shadowOffset: { width: 0, height: 12 } },
    island: { position: 'absolute', alignSelf: 'center', height: 9, borderRadius: 5, backgroundColor: '#000' },
    form: { width: '100%', maxWidth: 400, marginTop: 14 },
    formWide: { marginTop: 34 },
    label: { fontFamily: 'Inter_500Medium', fontSize: 12, textAlign: 'center', marginBottom: 8 },
    left: { textAlign: 'left' },
    leftSelf: { alignSelf: 'flex-start' },
    cellsWrap: { alignSelf: 'stretch' },
    cells: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    cell: { flex: 1, maxWidth: 52, height: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
    cellText: { fontFamily: 'Inter_600SemiBold', fontSize: 24 },
    caret: { width: 2, height: 22, borderRadius: 1 },
    dot: { width: 4, height: 4, borderRadius: 2 },
    dash: { width: 8, height: 2, borderRadius: 1 },
    hidden: { opacity: 0.011, color: 'transparent', fontSize: 1 },
    button: { height: 50, borderRadius: 25, marginTop: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    buttonText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, letterSpacing: -0.2 },
    error: { fontFamily: 'Inter_400Regular', fontSize: 12.5, lineHeight: 18, marginTop: 10, textAlign: 'center' },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 10 },
    rowLeft: { justifyContent: 'flex-start' },
    link: { minHeight: 36, justifyContent: 'center', flexShrink: 1 },
    signIn: { alignSelf: 'center', marginTop: 4 },
    linkText: { fontFamily: 'Inter_400Regular', fontSize: 14 },
    footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18, marginTop: 8, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth },
    footerWide: { maxWidth: 1180, width: '100%', alignSelf: 'center', justifyContent: 'space-between' },
    footText: { fontFamily: 'Inter_400Regular', fontSize: 13 },
    labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', padding: 24, alignItems: 'center', justifyContent: 'center' },
    modalCard: { width: '100%', maxWidth: 430, borderWidth: 1, borderRadius: 28, padding: 24 },
    modalKicker: { fontFamily: 'Inter_500Medium', fontSize: 12 },
    modalNote: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 14 },
    demoTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 28, letterSpacing: -1, marginVertical: 12 },
    question: { fontFamily: 'Inter_600SemiBold', fontSize: 16, lineHeight: 23 },
    demoAnswer: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, marginTop: 12 },
    notch: { position: 'absolute', width: 4, height: 4 },
});
