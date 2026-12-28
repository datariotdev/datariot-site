import { useState, useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../client';
import { webIntro } from '../../webIntro';
import { isServiceOutage } from '../../feed/backupClips';
import { askBackup, backupStore, BackupError, loadBackup, type BackupAccount } from '../../auth/backupAccount';
import { social } from '../../firebase/social';

async function mainServiceIsOpen() {
    const { error } = await supabase.from('profiles').select('id').limit(1);
    return !error;
}

let probe: Promise<{ message: string } | null> | undefined;
/** Asks once whether Google sign-in can finish, before the tap: a window opened late is blocked by the browser. */
export function prepareGoogle() {
    if (!supabase || !social.available) return;
    probe ??= Promise.resolve(supabase.from('profiles').select('id').limit(1)).then(({ error }) => {
        if (error && isServiceOutage(error.message)) void social.prepare();
        else probe = undefined;
        return error;
    });
}

/** Opens the real account for someone who joined during the outage. False when they never did. */
async function moveBackupAccount(email: string, password: string): Promise<boolean> {
    const account = await askBackup('signin', { email, password }).catch(() => null);
    if (!account) return false;
    // Somebody may already hold the name in the main database; the account matters more than the name.
    for (const username of [account.username, `${account.username.slice(0, 15)}_${Math.floor(1000 + Math.random() * 9000)}`]) {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username, display_name: username } } });
        if (data?.session) {
            void askBackup('finish', { email, password }).catch(() => {});
            await backupStore.leave();
            return true;
        }
        if (!error?.message.includes('Database error')) return false;
    }
    return false;
}

interface AuthState {
    session: Session | null;
    user: User | null;
    loading: boolean;
}

export function useAuth() {
    const [authState, setAuthState] = useState<AuthState>({
        session: null,
        user: null,
        loading: Boolean(supabase),
    });

    const backupUser = useSyncExternalStore(backupStore.subscribe, backupStore.user, backupStore.user);
    const backupReady = useSyncExternalStore(backupStore.subscribe, backupStore.ready, backupStore.ready);
    useEffect(() => { if (supabase) void loadBackup(mainServiceIsOpen); }, []);

    useEffect(() => {
        if (!supabase) return;
        let active = true;
        let authEventReceived = false;
        const timeout = setTimeout(() => {
            if (active && !authEventReceived) setAuthState({ session: null, user: null, loading: false });
        }, 10_000);
        supabase.auth.getSession().then(({ data: { session } }: { data: { session: Session | null } }) => {
            if (!active || authEventReceived) return;
            clearTimeout(timeout);
            setAuthState({ session, user: session?.user ?? null, loading: false });
        }).catch(() => {
            if (!active || authEventReceived) return;
            clearTimeout(timeout);
            setAuthState({ session: null, user: null, loading: false });
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event: any, session: Session | null) => {
            authEventReceived = true;
            clearTimeout(timeout);
            if (!active) return;
            setAuthState({
                session,
                user: session?.user ?? null,
                loading: false,
            });
        });

        // Listen for OAuth deep link callback on native platforms
        const handleDeepLink = async (event: { url: string }) => {
            if (!event.url || !supabase) return;
            try {
                const url = event.url;
                if (url.includes('access_token=') || url.includes('refresh_token=')) {
                    const hashIndex = url.indexOf('#');
                    const queryString = hashIndex !== -1 ? url.slice(hashIndex + 1) : url.split('?')[1] || '';
                    const params = new URLSearchParams(queryString);
                    const access_token = params.get('access_token');
                    const refresh_token = params.get('refresh_token');
                    if (access_token && refresh_token) {
                        await supabase.auth.setSession({ access_token, refresh_token });
                    }
                } else if (url.includes('code=')) {
                    const queryString = url.split('?')[1] || '';
                    const params = new URLSearchParams(queryString);
                    const code = params.get('code');
                    if (code) {
                        await supabase.auth.exchangeCodeForSession(code);
                    }
                }
            } catch (e) {
                console.warn('OAuth deep link handling error:', e);
            }
        };

        const linkSub = Linking.addEventListener('url', handleDeepLink);

        return () => {
            active = false;
            clearTimeout(timeout);
            subscription.unsubscribe();
            linkSub.remove();
        };
    }, []);

    /** During an outage the server answers with a billing notice; people should read something useful instead. */
    const readable = <T extends { message: string } | null>(error: T) =>
        error && isServiceOutage(error.message) ? new Error('Google sign-in is offline until early January. You can create an account with your email instead.') : error;

    const signIn = async (email: string, password: string) => {
        if (!supabase) return { data: null, error: new Error('Sign-in is temporarily unavailable.') };
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        if (error && isServiceOutage(error.message)) {
            try {
                const account = (await askBackup('signin', { email, password }))!;
                await backupStore.enter({ ...account, social: await social.link(email, password, account.username) });
                return { data: null, error: null };
            } catch (backupError) {
                return { data: null, error: backupError as BackupError };
            }
        }
        if (error?.message.includes('Invalid login credentials') && await moveBackupAccount(email, password)) return { data: null, error: null };
        return { data, error };
    };

    /** While the main service is offline this returns a `backup` account; pass it to `enterBackup` to sign in. */
    const signUp = async (email: string, password: string, username: string) => {
        if (!supabase) return { data: null, error: new Error('Sign-up is temporarily unavailable.') };
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    username,
                    display_name: username,
                },
            },
        });
        if (error && isServiceOutage(error.message)) {
            try {
                const account = (await askBackup('signup', { email, password, username }))!;
                return { data: null, error: null, backup: { ...account, social: await social.link(email, password, username) } };
            } catch (backupError) {
                return { data: null, error: backupError as BackupError };
            }
        }
        return { data, error };
    };

    const enterBackup = (account: BackupAccount) => backupStore.enter(account);

    const signInWithGoogle = async () => {
        if (!supabase) return { data: null, error: new Error('Google sign-in is temporarily unavailable.') };

        // Google sign-in leaves the site, so check first that the server can finish it.
        prepareGoogle();
        const probeError = await (probe ?? supabase.from('profiles').select('id').limit(1).then(({ error }: { error: { message: string } | null }) => error));
        if (probeError && isServiceOutage(probeError.message)) {
            probe = undefined;
            if (!social.available) return { data: null, error: readable(probeError) };
            try {
                await backupStore.enter(await social.signInWithGoogle());
                return { data: null, error: null };
            } catch (error) {
                return { data: null, error: error as Error };
            }
        }

        let redirectTo: string | undefined;
        if (Platform.OS === 'web') {
            redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/(tabs)` : undefined;
        } else {
            redirectTo = Linking.createURL('/(tabs)');
        }

        webIntro.leavingForSignIn();
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo,
                skipBrowserRedirect: false,
            },
        });

        if (error) {
            return { data: null, error };
        }

        if (Platform.OS === 'web' && data?.url && typeof window !== 'undefined') {
            window.location.assign(data.url);
        } else if (Platform.OS !== 'web' && data?.url) {
            await Linking.openURL(data.url);
        }

        return { data, error: null };
    };

    const signOut = async () => {
        await backupStore.leave();
        if (!supabase) return { error: null };
        const { error } = await supabase.auth.signOut();
        return { error };
    };

    return {
        ...authState,
        user: authState.user ?? backupUser,
        loading: authState.loading || (Boolean(supabase) && !backupReady),
        signIn,
        signUp,
        enterBackup,
        signInWithGoogle,
        signOut,
    };
}
