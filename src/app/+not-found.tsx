import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { usePalette } from '../design-system/palette';
import { LOGO_ICE, LOGO_INK } from '../components/Navigation/navigationColors';

export default function NotFoundScreen() {
    const p = usePalette();
    const router = useRouter();
    return <View style={[s.root, { backgroundColor: p.bg }]}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text accessibilityRole="header" style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 26, letterSpacing: -0.6, textAlign: 'center' }}>There’s nothing at this address</Text>
        <Text style={{ color: p.sub, fontFamily: p.fonts.regular, fontSize: 15, lineHeight: 22, textAlign: 'center' }}>The link may be old or mistyped.</Text>
        <Pressable accessibilityRole="link" onPress={() => router.replace('/')} style={({ pressed }) => [s.action, pressed && { opacity: 0.8 }]}>
            <Text style={{ color: LOGO_INK, fontFamily: p.fonts.semibold, fontSize: 15 }}>Back to feed</Text>
        </Pressable>
    </View>;
}

const s = StyleSheet.create({
    root: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 28 },
    action: { minHeight: 44, marginTop: 10, paddingHorizontal: 22, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: LOGO_ICE },
});
