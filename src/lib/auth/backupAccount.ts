import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { User } from '@supabase/supabase-js';
import { social } from '../firebase/social';

/** A stand-in account, made while the main sign-in service is offline. See api/account.mjs. */
export interface BackupAccount {
    id: string; email: string; username: string;
    /** Missing for people who joined with Google. */
    created_at?: string;
    /** Joined with Google instead of a password. */
    google?: boolean;
    /** Whether likes and comments work; missing for people who joined before they did. */
    social?: boolean;
}

/** What a stand-in member chose on the edit screen. It stays on this device; the display name also signs their comments. */
export interface BackupProfile { username: string; display_name: string; bio: string; avatar_url: string | null }

const KEY = 'datariot.backup-account';
const profileKey = (id: string) => `datariot.backup-profile.${id}`;
async function savedProfile(id: string): Promise<BackupProfile | null> {
    try {
        const saved = JSON.parse(await AsyncStorage.getItem(profileKey(id)) ?? 'null');
        return typeof saved?.username === 'string' && typeof saved.display_name === 'string' ? saved : null;
    } catch { return null; }
}
const MESSAGES: Record<string, string> = {
    EMAIL_TAKEN: 'An account with this email already exists. Sign in instead.',
    USERNAME_TAKEN: 'That username is taken. Try another one.',
    INVALID_USERNAME: 'That username isn’t available. Try another one.',
    INVALID_EMAIL: 'That doesn’t look like a valid email address.',
    INVALID_PASSWORD: 'Use a password of 8 to 72 characters.',
    NOT_RECOGNISED: 'We don’t recognise that email and password. If you joined before 27 December 2026, your account is safe, but signing in to it is offline until early January.',
    TOO_MANY_TRIES: 'Too many attempts. Please try again in an hour.',
};

export class BackupError extends Error {
    readonly code: string;
    constructor(code: string) {
        super(MESSAGES[code] ?? 'This is temporarily offline. Please try again later.');
        this.code = code;
    }
}

export async function askBackup(action: 'signup' | 'signin' | 'finish', body: { email: string; password: string; username?: string }): Promise<BackupAccount | null> {
    const base = Platform.OS === 'web' ? '' : 'https://datariot.xyz';
    let response: Response, answer: any;
    try {
        response = await fetch(`${base}/api/account`, {
            method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, ...body }),
        });
        answer = await response.json();
    } catch {
        throw new BackupError('UNAVAILABLE');
    }
    if (!response.ok) throw new BackupError(answer?.error ?? 'UNAVAILABLE');
    return answer.account ?? null;
}

// One value for the whole app: useAuth runs in many components at once.
let user: User | null = null;
let ready = false;
const listeners = new Set<() => void>();
const publish = () => listeners.forEach(listener => listener());

/** Shaped like the main service's user, so every screen can show it. There is no session behind it. */
const asUser = (account: BackupAccount, profile: BackupProfile | null) => ({
    id: account.id, email: account.email, aud: 'authenticated', created_at: account.created_at ?? '',
    app_metadata: { provider: 'backup', google: !!account.google }, user_metadata: { username: account.username, display_name: account.username, bio: '', avatar_url: null, ...profile },
} as User);

export const backupStore = {
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    user: () => user,
    ready: () => ready,
    async enter(account: BackupAccount) {
        user = asUser(account, await savedProfile(account.id));
        publish();
        await AsyncStorage.setItem(KEY, JSON.stringify(account)).catch(() => {});
    },
    async saveProfile(profile: BackupProfile) {
        if (!user) throw new Error('Sign in to edit your profile.');
        if (/datariot|orvelis/i.test(profile.display_name)) throw new Error('That name isn’t available. Try another one.');
        const { id } = user;
        if (social.available) await social.rename(profile.display_name);
        await AsyncStorage.setItem(profileKey(id), JSON.stringify(profile));
        if (user?.id === id) user = { ...user, user_metadata: { ...user.user_metadata, ...profile } };
        publish();
    },
    async leave() {
        if (!user) return;
        user = null;
        publish();
        await AsyncStorage.removeItem(KEY).catch(() => {});
        await social.signOut().catch(() => {});
    },
};

let loading: Promise<void> | undefined;
/** Reads the saved stand-in once per launch, and drops it when the main service answers again. */
export function loadBackup(mainServiceIsOpen: () => Promise<boolean>) {
    loading ??= (async () => {
        let account: BackupAccount | null = null;
        try { account = JSON.parse(await AsyncStorage.getItem(KEY) ?? 'null'); } catch { /* unreadable: start signed out */ }
        // People who joined before likes and comments worked sign in once more, which switches them on.
        const current = account?.social !== undefined || !social.available;
        if (!user && account?.id && account.email && account.username && current) {
            const profile = await savedProfile(account.id);
            user ??= asUser(account, profile);
        }
        ready = true;
        publish();
        if (user && await mainServiceIsOpen().catch(() => false)) await backupStore.leave();
    })();
    return loading;
}
