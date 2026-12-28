import { Linking, Platform } from 'react-native';

const DISCORD_FEEDBACK_URL = 'https://discord.gg/V3DWFyddt';

export function openDiscordFeedback() {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.open(DISCORD_FEEDBACK_URL, '_blank', 'noopener,noreferrer');
    } else {
        Linking.openURL(DISCORD_FEEDBACK_URL).catch((err) => console.error("Couldn't open Discord", err));
    }
}
