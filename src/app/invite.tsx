import React from 'react';
import { Redirect } from 'expo-router';

/** Invite links from the private beta still work: they now lead straight to sign-up. */
export default function InviteRoute() {
    return <Redirect href="/auth/signup-form" />;
}
