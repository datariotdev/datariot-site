import React from 'react';
import { Redirect } from 'expo-router';

// Bookmarks from the private beta used to show a member's invite codes.
export default function WelcomeRoute() {
    return <Redirect href="/(tabs)" />;
}
