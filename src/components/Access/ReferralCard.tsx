import React, { useEffect, useState } from 'react';
import { Alert, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { usePalette } from '../../design-system/palette';
import { fetchMyReferral, inviteLink, type Referral } from '../../lib/access/AccessProvider';

const ICE = '#D9E4FF';
const INK = '#07080C';

/** The member's invite, drawn as a ticket: it stays dark in both themes so it reads as something you hand over. */
export function ReferralCard() {
    const p = usePalette();
    const [ref, setRef] = useState<Referral | null>(null);
    const [note, setNote] = useState('');
    useEffect(() => { let on = true; fetchMyReferral().then(r => { if (on) setRef(r); }).catch(() => {}); return () => { on = false; }; }, []);
    if (!ref) return null;
    const left = ref.active ? Math.max(0, ref.max_uses - ref.uses) : 0;
    const url = inviteLink(ref.code);
    const canCopy = Platform.OS === 'web' && typeof navigator !== 'undefined' && !!navigator.clipboard;
    const copy = async () => {
        try { await navigator.clipboard.writeText(ref.code); setNote('Code copied'); }
        catch { setNote('Couldn’t copy. Select the code instead.'); }
    };
    const share = async () => {
        setNote('');
        const message = 'Join me on Datariot. My invite: ' + url;
        try {
            if (Platform.OS === 'web' && navigator.share) await navigator.share({ title: 'Datariot invite', url });
            else if (Platform.OS === 'web' && navigator.clipboard) { await navigator.clipboard.writeText(url); setNote('Invite link copied'); }
            else await Share.share({ message });
        } catch (error: any) {
            if (error?.name === 'AbortError') return;
            Alert.alert('Couldn’t share', 'Please try again.');
        }
    };
    return <View style={[s.card, { borderColor: p.isDark ? 'rgba(217,228,255,0.12)' : 'transparent' }]}>
        <LinearGradient colors={['#0A0D15', '#131C30', '#24395E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={[s.glow, s.glowA]} />
        <View pointerEvents="none" style={[s.glow, s.glowB]} />
        <View style={s.top}>
            <View style={s.head}>
                <View style={s.icon}><Ionicons name="ticket-outline" size={17} color={ICE} /></View>
                <Text style={s.eyebrow}>PRIVATE BETA</Text>
                <View style={[s.chip, !left && { opacity: 0.6 }]}><Text style={s.chipText}>{left} of {ref.max_uses} left</Text></View>
            </View>
            <Text style={s.title}>Bring your people in.</Text>
            <Text style={s.sub}>Datariot is invite-only for now. Each member can bring in {ref.max_uses} people.</Text>
        </View>
        <View style={s.perforation}>
            <View style={[s.notch, s.notchLeft, { backgroundColor: p.bg }]} />
            <View style={s.dashes}>{Array.from({ length: 28 }).map((_, i) => <View key={i} style={s.dash} />)}</View>
            <View style={[s.notch, s.notchRight, { backgroundColor: p.bg }]} />
        </View>
        <View style={s.bottom}>
            <Text style={s.label}>YOUR CODE</Text>
            <View style={s.codeRow}>
                <View accessible accessibilityLabel={`Invite code ${ref.code.split('').join(' ')}`} style={s.letters}>
                    {ref.code.split('').map((ch, i) => <View key={i} style={s.letter}><Text selectable style={s.letterText}>{ch}</Text></View>)}
                </View>
                {canCopy && <Pressable accessibilityRole="button" accessibilityLabel="Copy invite code" onPress={copy}
                    style={({ pressed, hovered }: any) => [s.copy, (pressed || hovered) && { backgroundColor: 'rgba(217,228,255,0.16)' }]}>
                    <Ionicons name={note === 'Code copied' ? 'checkmark' : 'copy-outline'} size={17} color={ICE} />
                </Pressable>}
            </View>
            <View style={s.meter} accessibilityLabel={`${ref.uses} of ${ref.max_uses} invites used`}>
                {Array.from({ length: ref.max_uses }).map((_, i) => <View key={i} style={[s.pip, { backgroundColor: i < ref.uses ? 'rgba(217,228,255,0.18)' : ICE }]} />)}
            </View>
            <Pressable accessibilityRole="button" disabled={!left} onPress={share}
                style={({ pressed, hovered }: any) => [s.button, { opacity: !left ? 0.4 : pressed ? 0.85 : 1 }, hovered && left > 0 && { backgroundColor: '#FFFFFF' }]}>
                <Ionicons name="share-outline" size={16} color={INK} />
                <Text style={s.buttonText}>{left ? 'Share invite link' : 'All invites used'}</Text>
            </Pressable>
            {!!note && <Text accessibilityLiveRegion="polite" style={s.note}>{note}</Text>}
        </View>
    </View>;
}

const s = StyleSheet.create({
    card: { position: 'relative', borderRadius: 22, borderWidth: 1, overflow: 'hidden', shadowColor: '#0A1430', shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
    glow: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: 'rgba(217,228,255,0.10)' },
    glowA: { width: 260, height: 260, right: -90, top: -120 },
    glowB: { width: 170, height: 170, right: -40, top: -70, borderColor: 'rgba(217,228,255,0.16)' },
    top: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18 },
    head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    icon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(217,228,255,0.12)' },
    eyebrow: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 10, letterSpacing: 1.8, color: 'rgba(217,228,255,0.62)' },
    chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: 'rgba(217,228,255,0.14)' },
    chipText: { fontFamily: 'Outfit_500Medium', fontSize: 11, color: ICE },
    title: { fontFamily: 'Outfit_600SemiBold', fontSize: 22, lineHeight: 27, letterSpacing: -0.6, color: '#F4F7FF', marginTop: 16 },
    sub: { fontFamily: 'Outfit_400Regular', fontSize: 12.5, lineHeight: 19, color: 'rgba(217,228,255,0.68)', marginTop: 6, maxWidth: 360 },
    perforation: { height: 22, flexDirection: 'row', alignItems: 'center' },
    notch: { position: 'absolute', width: 22, height: 22, borderRadius: 11, top: 0 },
    notchLeft: { left: -12 }, notchRight: { right: -12 },
    dashes: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 20, overflow: 'hidden' },
    dash: { width: 6, height: 1.5, borderRadius: 1, backgroundColor: 'rgba(217,228,255,0.22)' },
    bottom: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 20 },
    label: { fontFamily: 'Outfit_500Medium', fontSize: 9.5, letterSpacing: 1.8, color: 'rgba(217,228,255,0.5)', marginBottom: 10 },
    codeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    letters: { flex: 1, flexDirection: 'row', gap: 6 },
    letter: { flex: 1, maxWidth: 52, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(217,228,255,0.08)', borderWidth: 1, borderColor: 'rgba(217,228,255,0.14)' },
    letterText: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 21, color: '#F4F7FF' },
    copy: { width: 50, height: 50, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(217,228,255,0.18)' },
    meter: { flexDirection: 'row', gap: 5, marginTop: 14 }, pip: { flex: 1, height: 4, borderRadius: 2 },
    button: { height: 48, borderRadius: 14, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: ICE },
    buttonText: { fontFamily: 'Outfit_600SemiBold', fontSize: 13.5, color: INK },
    note: { fontFamily: 'Outfit_400Regular', fontSize: 11.5, textAlign: 'center', marginTop: 10, color: 'rgba(217,228,255,0.7)' },
});
