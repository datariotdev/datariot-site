import { Alert, Platform } from 'react-native';

// React Native's Alert does nothing in a browser, so every message and question goes through here.

export function notify(title: string, message = '') {
    if (Platform.OS === 'web') window.alert(message ? `${title}\n\n${message}` : title);
    else Alert.alert(title, message);
}

/** Asks before something that cannot be undone. */
export function confirmAction(title: string, message: string, action: string, onConfirm: () => void) {
    if (Platform.OS === 'web') {
        if (window.confirm(`${title}\n\n${message}`)) onConfirm();
        return;
    }
    Alert.alert(title, message, [
        { text: 'Cancel', style: 'cancel' },
        { text: action, style: 'destructive', onPress: onConfirm },
    ]);
}
