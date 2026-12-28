import AsyncStorage from '@react-native-async-storage/async-storage';

const key = (userId: string) => `datariot.saved.${userId}`;

/** Clips a stand-in account saved while the main database is offline, newest first. They stay on this device. */
export async function savedOnDevice(userId: string): Promise<string[]> {
    try {
        const ids = JSON.parse(await AsyncStorage.getItem(key(userId)) ?? '[]');
        return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
    } catch { return []; }
}

export async function saveOnDevice(userId: string, clipId: string, saved: boolean): Promise<{ error: unknown }> {
    try {
        const others = (await savedOnDevice(userId)).filter(id => id !== clipId);
        await AsyncStorage.setItem(key(userId), JSON.stringify(saved ? [clipId, ...others] : others));
        return { error: null };
    } catch (error) { return { error }; }
}
