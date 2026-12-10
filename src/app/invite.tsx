import React from 'react';
import { Stack, useLocalSearchParams } from 'expo-router';
import { InviteScreen } from '../components/Access/InviteScreen';

export default function InviteRoute() {
    const { code } = useLocalSearchParams<{ code?: string }>();
    return <>
        <Stack.Screen options={{ headerShown: false }} />
        <InviteScreen inviteCode={typeof code === 'string' ? code : undefined} />
    </>;
}
