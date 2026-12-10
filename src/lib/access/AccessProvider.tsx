import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase/client';
import { useAuth } from '../supabase/hooks/useAuth';

export type AccessStatus = 'loading' | 'guest' | 'locked' | 'granted';
export type CodeResult = 'ok' | 'invalid' | 'full' | 'own' | 'signed_out' | 'slow' | 'error';
/** Invite codes are six characters from an alphabet without look-alikes (no 0/O, 1/I/L). */
export const CODE_LENGTH = 6;
const PENDING_KEY = 'datariot.pendingInvite';
export const normalizeCode = (code: string) => code.replace(/\s+/g, '').toUpperCase();
export const savePendingCode = (code: string) => AsyncStorage.setItem(PENDING_KEY, normalizeCode(code)).catch(() => {});
const readPendingCode = () => AsyncStorage.getItem(PENDING_KEY).catch(() => null);
const clearPendingCode = () => AsyncStorage.removeItem(PENDING_KEY).catch(() => {});
type AccessValue = { status: AccessStatus; checkCode: (code: string) => Promise<CodeResult>; redeemCode: (code: string) => Promise<CodeResult>; refresh: () => Promise<void> };
const AccessContext = createContext<AccessValue | null>(null);

async function rpcCode(name: 'check_access_code' | 'redeem_access_code', code: string): Promise<CodeResult> {
    if (!supabase) return 'error';
    try {
        const { data, error } = await supabase.rpc(name, { p_code: normalizeCode(code) });
        return error ? 'error' : data as CodeResult;
    } catch { return 'error'; }
}
export function AccessProvider({ children }: { children: ReactNode }) {
    const { user, loading } = useAuth();
    const userId = user?.id ?? null;
    const [decision, setDecision] = useState<{ userId: string | null; status: AccessStatus }>({ userId: null, status: 'loading' });
    const run = useRef(0);
    const currentUser = useRef(userId);
    currentUser.current = userId;
    const status: AccessStatus = loading ? 'loading' : !userId ? 'guest' : decision.userId !== userId ? 'loading' : decision.status;
    const refresh = useCallback(async () => {
        const id = ++run.current;
        if (loading || !userId) return;
        const current = () => id === run.current && currentUser.current === userId;
        const finish = (next: AccessStatus) => { if (current()) setDecision({ userId, status: next }); };
        finish('loading');
        if (!supabase) { finish('locked'); return; }
        try {
            const { data, error } = await supabase.rpc('has_access');
            if (!current()) return;
            if (!error && data === true) { await clearPendingCode(); finish('granted'); return; }
            if (error) { finish('locked'); return; }
            const pending = await readPendingCode();
            if (!current()) return;
            if (pending) {
                const result = await rpcCode('redeem_access_code', pending);
                if (!current()) return;
                if (result !== 'error') await clearPendingCode();
                if (result === 'ok') { finish('granted'); return; }
            }
            finish('locked');
        } catch { finish('locked'); }
    }, [loading, userId]);
    useEffect(() => { void refresh(); return () => { run.current++; }; }, [refresh]);
    const checkCode = useCallback((code: string) => rpcCode('check_access_code', code), []);
    const redeemCode = useCallback(async (code: string): Promise<CodeResult> => {
        if (!userId) return 'signed_out';
        const result = await rpcCode('redeem_access_code', code);
        if (result === 'ok' && currentUser.current === userId) {
            run.current++;
            await clearPendingCode();
            if (currentUser.current === userId) setDecision({ userId, status: 'granted' });
        }
        return result;
    }, [userId]);
    const value = useMemo(() => ({ status, checkCode, redeemCode, refresh }), [status, checkCode, redeemCode, refresh]);
    return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}
export function useAccess() {
    const ctx = useContext(AccessContext);
    if (!ctx) throw new Error('AccessProvider is missing');
    return ctx;
}
export type Referral = { code: string; uses: number; max_uses: number; active: boolean };
export async function fetchMyReferral(): Promise<Referral | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.rpc('my_referral');
    return error || !data ? null : data as Referral;
}
export const inviteLink = (code: string) => 'https://datariot.xyz/invite?code=' + encodeURIComponent(code);
