import React from 'react';
import { Stack } from 'expo-router';
import { WelcomeScreen } from '../components/Access/WelcomeScreen';
export default function WelcomeRoute() {
    return <><Stack.Screen options={{ headerShown: false }} /><WelcomeScreen /></>;
}
