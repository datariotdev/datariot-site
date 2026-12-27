import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../client';
import { webIntro } from '../../webIntro';
import { isServiceOutage } from '../../feed/backupClips';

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
        error && isServiceOutage(error.message) ? new Error('Sign-in is temporarily offline. Please try again later.') : error;

    const signIn = async (email: string, password: string) => {
        if (!supabase) return { data: null, error: new Error('Sign-in is temporarily unavailable.') };
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        return { data, error: readable(error) };
    };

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
        return { data, error: readable(error) };
    };

    const signInWithGoogle = async () => {
        if (!supabase) return { data: null, error: new Error('Google sign-in is temporarily unavailable.') };

        // Google sign-in leaves the site, so check first that the server can finish it.
        const { error: probeError } = await supabase.from('profiles').select('id').limit(1);
        if (probeError && isServiceOutage(probeError.message)) return { data: null, error: readable(probeError) };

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
        if (!supabase) return { error: null };
        const { error } = await supabase.auth.signOut();
        return { error };
    };

    return {
        ...authState,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
    };
}
