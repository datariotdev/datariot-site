import React, { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { useAuth } from '../../lib/supabase/hooks/useAuth';
import { supabase } from '../../lib/supabase/client';
import { backupStore } from '../../lib/auth/backupAccount';
import { fetchNotifications, fetchUnreadCount, markNotificationsRead } from '../../lib/supabase/notifications';
import { fetchUpdates, type Update } from '../../lib/activity/updates';
import { memberClips } from '../../lib/feed/memberClips';
import { isBackupUser } from '../Access/BackupAccountNotice';
import { emptyNotifications, NotificationsStore } from '../../lib/notificationsStore';

const UPDATES_EVERY_MS = 5 * 60_000;
const SEEN_KEY = 'datariot.updates-seen.';

/** New clips, theses and stories, and which of them arrived since the reader last opened Notifications. */
function useUpdatesFeed() {
    const { user, loading: accountLoading } = useAuth();
    const reader = user?.id ?? 'guest';
    const [updates, setUpdates] = useState<{ reader: string; items: Update[] } | null>(null);
    // `at` decides the bell; `since` keeps the dots on for as long as the page stays open.
    const [seen, setSeen] = useState({ reader: '', at: Infinity, since: Infinity });
    const loadedAt = useRef({ reader: '', at: 0, brief: true });
    const viewerId = user && !isBackupUser(user) ? user.id : undefined;
    const joinedAt = user?.created_at;

    const refreshUpdates = useCallback(async ({ force = false, brief = false } = {}) => {
        const last = loadedAt.current;
        const enough = last.reader === reader && Date.now() - last.at < UPDATES_EVERY_MS && (brief || !last.brief);
        if (accountLoading || (!force && enough)) return;
        const started = { reader, at: Date.now(), brief };
        loadedAt.current = started;
        const items = await fetchUpdates({ client: supabase, viewerId, joinedAt, brief, members: () => memberClips(user?.id), origin: Platform.OS === 'web' ? '' : 'https://datariot.xyz' });
        if (loadedAt.current === started) setUpdates({ reader, items });
    }, [accountLoading, reader, viewerId, joinedAt, user?.id]);

    useEffect(() => {
        if (accountLoading) return;
        let active = true;
        void AsyncStorage.getItem(SEEN_KEY + reader).catch(() => null).then(value => {
            if (!active) return;
            const at = Number(value) || Date.now();
            // First visit: everything so far counts as known, so nobody starts with a wall of dots.
            if (!Number(value)) void AsyncStorage.setItem(SEEN_KEY + reader, String(at)).catch(() => {});
            setSeen({ reader, at, since: at });
        });
        // Guests have no bell to fill, so their updates wait until they open the page.
        // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the request answers
        if (viewerId) void refreshUpdates({ brief: true });
        return () => { active = false; };
    }, [accountLoading, reader, viewerId, refreshUpdates]);

    const markUpdatesSeen = useCallback(() => {
        const at = Date.now();
        setSeen(current => (current.reader === reader ? { reader, at, since: current.at } : current));
        void AsyncStorage.setItem(SEEN_KEY + reader, String(at)).catch(() => {});
    }, [reader]);
    const clearNew = useCallback(() => setSeen(current => ({ ...current, since: current.at })), []);

    const items = updates?.reader === reader ? updates.items : [];
    const known = seen.reader === reader ? seen : { at: Infinity, since: Infinity };
    return {
        updates: items, updatesLoading: updates?.reader !== reader, refreshUpdates, markUpdatesSeen, clearNew,
        newSince: known.since,
        newFromFollowed: items.filter(item => item.followed && Date.parse(item.created_at) > known.at).length,
    };
}

const NotificationsContext = createContext<{ store: NotificationsStore; userId: string | null; feed: ReturnType<typeof useUpdatesFeed> } | null>(null);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    // A stand-in account has no rows in the main database.
    const userId = user && !isBackupUser(user) ? user.id : null;
    const feed = useUpdatesFeed();
    const [store] = useState(() => new NotificationsStore({
        // Accounts made while the main service is offline have no activity there yet.
        list: async (id, filter, cursor, limit) => backupStore.user()?.id === id ? [] : fetchNotifications(supabase, id, filter, cursor, limit),
        count: async id => backupStore.user()?.id === id ? 0 : fetchUnreadCount(supabase, id),
        read: (id, options) => markNotificationsRead(supabase, id, options),
    }));

    useEffect(() => {
        store.setUser(userId);
        if (!userId || !supabase) return;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const schedule = () => {
            clearTimeout(timer);
            timer = setTimeout(() => { void store.refresh(); }, 150);
        };
        const channel = supabase.channel(`notifications:${userId}:${Date.now()}_${Math.random().toString(36).slice(2, 7)}`)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, schedule)
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, schedule)
            .subscribe((status: string) => { if (status === 'SUBSCRIBED') schedule(); });
        const foreground = AppState.addEventListener('change', state => { if (state === 'active') schedule(); });
        // Reconcile after network interruptions even when Realtime is unavailable.
        const poll = setInterval(() => { if (AppState.currentState === 'active') schedule(); }, 30000);
        return () => {
            store.dispose();
            clearTimeout(timer);
            clearInterval(poll);
            foreground.remove();
            void supabase.removeChannel(channel);
        };
    }, [store, userId]);

    return <NotificationsContext.Provider value={{ store, userId, feed }}>{children}</NotificationsContext.Provider>;
}

export function useNotifications() {
    const context = useContext(NotificationsContext);
    if (!context) throw new Error('NotificationsProvider is missing');
    const { store, userId, feed } = context;
    const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
    // Hide the previous account immediately, before effects dispose its requests.
    const visible = state.userId === userId ? state : emptyNotifications;
    return { ...visible, ...feed, badge: visible.unreadCount + feed.newFromFollowed, refresh: store.refresh, loadMore: store.loadMore, setFilter: store.setFilter, markRead: store.markRead };
}
