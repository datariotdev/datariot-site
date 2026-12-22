import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { fetchMyReferral, inviteLink, useAccess, type Referral } from '../../lib/access/AccessProvider';
import { InviteBackdrop, INVITE_BG } from './InviteBackdrop';
import { PixelDecode } from './PixelDecode';
import { Notches } from './InviteScreen';
const MONO = Platform.select({ web: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', ios: 'Menlo', default: 'monospace' });
export function WelcomeScreen() {
    const p = usePalette(), router = useRouter();
    const { finishWelcome, justJoined } = useAccess();
    const [referral, setReferral] = useState<Referral | null>(null);
    const [loading, setLoading] = useState(true);
    const [note, setNote] = useState('');
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let live = true; setLoading(true);
        fetchMyReferral().then(r => { if (live) setReferral(r); }).catch(() => {}).finally(() => { if (live) setLoading(false); });
        return () => { live = false; };
    }, [attempt]);
    const { width, height } = useWindowDimensions();
    const wide = width >= 900;
    const col = useRef<React.ComponentRef<typeof View>>(null);
    const [stageEnd, setStageEnd] = useState(height * 0.5);
    const measure = () => col.current?.measureInWindow((_x, y) => { if (y > 0) setStageEnd(y); });
    const c = p.isDark
        ? { bg: INVITE_BG.dark, text: '#F4F7FC', sub: 'rgba(244,247,252,0.65)', faint: 'rgba(244,247,252,0.5)', line: 'rgba(218,230,247,0.16)', plate: '#D9E4FF', onPlate: '#07080C', mark: '#DAE6F7' }
        : { bg: INVITE_BG.light, text: '#07080C', sub: '#586473', faint: '#667382', line: '#D8E0EA', plate: '#07080C', onPlate: '#DAE6F7', mark: '#365A80' };
    const left = referral?.active ? Math.max(0, referral.max_uses - referral.uses) : 0;
    const url = referral ? inviteLink(referral.code) : '';
    const share = async () => {
        if (!referral || !left) return;
        try {
            if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.share) await navigator.share({ title: 'Datariot invite', text: 'Short videos. Sharper minds.', url });
            else if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) { await navigator.clipboard.writeText(url); setNote('Link copied'); }
            else await Share.share({ message: 'Join Datariot: ' + url });
        } catch { /* share cancelled */ }
    };
    const copy = async () => {
        if (!left) return;
        try {
            if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) { await navigator.clipboard.writeText(url); setNote('Link copied'); }
            else await Share.share({ message: url });
        } catch { setNote('Could not copy. Try Share invite.'); }
    };
    const start = () => { finishWelcome(); router.replace('/(tabs)'); };
    return <View style={[s.root, { backgroundColor: c.bg }]}>
        <InviteBackdrop wide={wide} stageEnd={stageEnd} height={height} />
        <SafeAreaView style={s.root}>
            <View style={s.top}>
                <Image source={p.isDark ? require('../../../assets/logo.png') : require('../../../assets/logo-dark.png')} style={s.logo} resizeMode="contain" />
                <Text style={[s.brand, { color: c.text }]}>datariot</Text>
                <View style={s.chip}><View style={[s.mark, { backgroundColor: c.mark }]}/><Text style={[s.mono, { color: c.faint }]}>V0.1 BETA</Text></View>
            </View>
            <View style={[s.bottom, wide && s.wide]}>
                <View ref={col} onLayout={measure} style={s.col}>
                    <Text style={[s.mono, { color: c.mark, marginBottom: 12 }]}>▪ 01 / YOU’RE IN</Text>
                    <Text style={[s.title, wide && s.titleWide, { color: c.text }]}>{justJoined ? 'Welcome to' : 'Your invites.'}</Text>
                    <PixelDecode text="Datariot." style={[s.title, wide && s.titleWide]} plate={c.plate} ink={c.onPlate} noise={p.isDark ? '#365A80' : '#9DB7E3'} glint={p.isDark ? 1 : 0.45} notch={c.bg} />
                    <Text style={[s.sub, { color: c.sub }]}>Give your invites to people who would enjoy useful videos and ideas.</Text>
                    <Text style={[s.mono, { color: c.faint, marginBottom: 8 }]}>YOUR CODE · {referral ? left + ' OF ' + referral.max_uses + ' INVITES LEFT' : loading ? 'LOADING' : 'UNAVAILABLE'}</Text>
                    <View style={s.cells} accessible accessibilityLabel={referral ? 'Your invite code ' + referral.code.split('').join(' ') : 'Invite code unavailable'}>
                        {Array.from({length: 6}, (_, i) => <React.Fragment key={i}>{i === 3 && <View style={[s.dash, { backgroundColor: c.faint }]}/>}<View style={[s.cell, { borderColor: c.line }]}><Text style={[s.cellText, { color: c.text }]}>{referral?.code[i] ?? '·'}</Text><Notches color={c.bg}/></View></React.Fragment>)}
                    </View>
                    {!loading && !referral && <Pressable onPress={() => setAttempt(a => a+1)} accessibilityRole="button"><Text style={[s.sub, { color: c.mark }]}>Could not load your code. Retry ↻</Text></Pressable>}
                    {referral && referral.max_uses > 0 && <View style={s.pips}>{Array.from({ length: Math.min(20, referral.max_uses) }, (_, j) => <View key={j} style={[s.pip, { backgroundColor: j < left ? c.plate : c.line }]}/>)}</View>}
                    <View style={s.row}>
                        <Pressable accessibilityRole="button" disabled={!left} onPress={() => void share()} style={[s.button, { flex: 1, backgroundColor: c.plate }]}><Ionicons name="share-outline" size={18} color={c.onPlate}/><Text style={[s.buttonText, { color: c.onPlate, opacity: left ? 1 : 0.5 }]}>{referral && !left ? 'All invites used' : 'Share invite'}</Text><Notches color={c.bg}/></Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel="Copy invite link" disabled={!left} onPress={() => void copy()} style={[s.button, { width: 50, borderWidth: 1, borderColor: c.line }]}><Ionicons name={note === 'Link copied' ? 'checkmark' : 'link-outline'} size={20} color={c.text}/></Pressable>
                    </View>
                    {!!note && <Text accessibilityLiveRegion="polite" style={[s.sub, { color: c.sub }]}>{note}</Text>}
                    <Pressable accessibilityRole="button" onPress={start} style={s.start}><Text style={[s.mono, { color: c.text, fontWeight: '700' }]}>START WATCHING →</Text></Pressable>
                </View>
            </View>
        </SafeAreaView>
    </View>;
}
const s = StyleSheet.create({
    root: { flex: 1 },
    top: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 22, paddingTop: 18 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    mark: { width: 6, height: 6 },
    logo: { width: 24, height: 24 },
    brand: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 18, letterSpacing: -0.5 },
    mono: { fontFamily: MONO, fontSize: 10, letterSpacing: 1.2 },
    bottom: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 22, paddingBottom: 18 },
    wide: { justifyContent: 'center', alignItems: 'flex-start', paddingHorizontal: '7%', paddingBottom: 40 },
    col: { width: '100%', maxWidth: 470 },
    title: { fontFamily: 'Inter_600SemiBold', fontSize: 32, lineHeight: 35, letterSpacing: -1.4 },
    titleWide: { fontSize: 54, lineHeight: 57, letterSpacing: -2.6 },
    sub: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, marginVertical: 12 },
    cells: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    cell: { flex: 1, maxWidth: 58, aspectRatio: 0.95, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    cellText: { fontFamily: MONO, fontSize: 24, fontWeight: '700' },
    dash: { width: 10, height: 2 },
    pips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
    pip: { width: 18, height: 4 },
    row: { flexDirection: 'row', gap: 10, marginTop: 14 },
    button: { height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    buttonText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
    start: { minHeight: 44, justifyContent: 'center', marginTop: 8, alignSelf: 'flex-start' }
});
