import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { notify } from '../../lib/utils/dialog';
import { Ionicons } from '@expo/vector-icons';
import { usePalette } from '../../design-system/palette';
import { fetchMyReferral, inviteLink, type Referral } from '../../lib/access/AccessProvider';
export function ReferralCard() {
    const p = usePalette();
    const [ref, setRef] = useState<Referral | null>(null);
    const [note, setNote] = useState('');
    useEffect(() => { let on = true; fetchMyReferral().then(r => { if (on) setRef(r); }).catch(() => {}); return () => { on = false; }; }, []);
    if (!ref) return null;
    const left = ref.active ? Math.max(0, ref.max_uses - ref.uses) : 0;
    const url = inviteLink(ref.code);
    const share = async () => {
        setNote('');
        const message = 'Join me on Datariot. My invite: ' + url;
        try {
            if (Platform.OS === 'web' && navigator.share) await navigator.share({ title: 'Datariot invite', url });
            else if (Platform.OS === 'web' && navigator.clipboard) { await navigator.clipboard.writeText(url); setNote('Invite link copied'); }
            else await Share.share({ message });
        } catch (error: any) {
            if (error?.name === 'AbortError') return;
            notify('Couldn’t share', 'Please try again.');
        }
    };
    return <View style={[s.card, { backgroundColor: p.card, borderColor: p.border }]}>
        <View style={s.head}><View style={[s.icon, { backgroundColor: p.soft }]}><Ionicons name="ticket-outline" size={17} color={p.accent} /></View><Text style={[s.title, { color: p.text }]}>Invite friends</Text><Text style={[s.count, { color: left ? p.accent : p.faint }]}>{left} of {ref.max_uses} left</Text></View>
        <Text style={[s.sub, { color: p.sub }]}>Datariot is in private beta. Each member can bring in {ref.max_uses} people.</Text>
        <View style={[s.codeBox, { backgroundColor: p.cardHigh, borderColor: p.border }]}><Text selectable style={[s.code, { color: p.text }]}>{ref.code}</Text></View>
        <View style={s.meter}>{Array.from({ length: ref.max_uses }).map((_, i) => <View key={i} style={[s.pip, { backgroundColor: i < ref.uses ? p.faint : p.accent }]} />)}</View>
        <Pressable accessibilityRole="button" disabled={!left} onPress={share} style={({ pressed }) => [s.button, { backgroundColor: p.accent, opacity: !left ? 0.4 : pressed ? 0.8 : 1 }]}><Ionicons name="share-outline" size={16} color={p.onAccent} /><Text style={[s.buttonText, { color: p.onAccent }]}>{left ? 'Share invite link' : 'All invites used'}</Text></Pressable>
        {!!note && <Text accessibilityLiveRegion="polite" style={[s.note, { color: p.sub }]}>{note}</Text>}
    </View>;
}
const s = StyleSheet.create({
    card: { borderWidth: 1, borderRadius: 19, padding: 18 }, head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    icon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 15, letterSpacing: -0.2 }, count: { fontFamily: 'Outfit_500Medium', fontSize: 12 },
    sub: { fontFamily: 'Outfit_400Regular', fontSize: 12, lineHeight: 18, marginTop: 10 },
    codeBox: { borderWidth: 1, borderRadius: 13, paddingVertical: 13, paddingHorizontal: 15, marginTop: 14 },
    code: { fontFamily: 'Outfit_500Medium', fontSize: 18, letterSpacing: 2, textAlign: 'center' },
    meter: { flexDirection: 'row', gap: 5, marginTop: 12 }, pip: { flex: 1, height: 4, borderRadius: 2 },
    button: { height: 46, borderRadius: 13, marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    buttonText: { fontFamily: 'Outfit_500Medium', fontSize: 13 }, note: { fontFamily: 'Outfit_400Regular', fontSize: 11, textAlign: 'center', marginTop: 9 },
});
