import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { User } from '@supabase/supabase-js';
import { usePalette } from '../../design-system/palette';
import { social } from '../../lib/firebase/social';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';

/** Joined while the main service is offline: there is a name, but no session behind it. */
export const isBackupUser = (user: User | null | undefined) => user?.app_metadata?.provider === 'backup';

/** Shows the notice instead of a screen that needs the main service, to people who joined while it is offline. */
export function needsMainService<Props extends object>(Screen: React.ComponentType<Props>) {
    return function MainServiceScreen(props: Props) {
        const { user } = useAuth();
        return user && isBackupUser(user) ? <BackupAccountNotice user={user} /> : <Screen {...props} />;
    };
}

function BackupAccountNotice({ user }: { user: User }) {
    const p = usePalette();
    const router = useRouter();
    return (
        <View style={[s.screen, { backgroundColor: p.bg }]}>
            <Ionicons name="person-circle-outline" size={56} color={p.sub} />
            <Text style={{ color: p.text, fontFamily: p.fonts.semibold, fontSize: 25 }}>{user.user_metadata.username}</Text>
            <Text style={[s.text, { color: p.sub }]}>
                {social.available ? 'You can watch, like and comment on clips now. Chats, Orvelis and publishing' : 'Your account is ready. Profiles, likes, comments, chats, Orvelis and uploads'} are offline until early January. When they are back, sign in again {user.app_metadata.google ? 'with the same Google account' : 'with the same email and password'}.
            </Text>
            <Pressable accessibilityRole="button" onPress={() => router.push('/')} style={s.action}>
                <Text style={{ color: LOGO_INK, fontFamily: p.fonts.semibold, fontSize: 14 }}>Watch the feed</Text>
                <Ionicons name="arrow-forward" size={16} color={LOGO_INK} />
            </Pressable>
        </View>
    );
}

const s = StyleSheet.create({
    screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 28 },
    text: { maxWidth: 440, textAlign: 'center', fontSize: 15, lineHeight: 22 },
    action: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, borderRadius: 12, backgroundColor: LOGO_ICE },
});
