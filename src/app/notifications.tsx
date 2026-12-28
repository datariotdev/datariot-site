/** @jsxImportSource react */
import { isBackupUser } from '../components/Access/BackupAccountNotice';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator, Image, Platform, Pressable, RefreshControl,
    ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { notify } from '../lib/utils/dialog';
import { Feather } from '@expo/vector-icons';
import { type Href, useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from '../components/UI/SafeAreaView';
import { ResponsiveLayout } from '../components/Layout/ResponsiveLayout';
import { useLayoutViewport } from '../components/Layout/useLayoutViewport';
import { ActivityBell, LikeStar } from '../components/Notifications/ActivityBell';
import { useNotifications } from '../components/Notifications/NotificationsProvider';
import { UpdateRow } from '../components/Notifications/UpdateRow';
import { mergeTimeline, type Update } from '../lib/activity/updates';
import { usePalette } from '../design-system/palette';
import { useAuth } from '../lib/supabase/hooks/useAuth';
import {
    type ActivityNotification, type NotificationFilter, LIKE_TYPES,
    notificationTarget, notificationTime,
} from '../lib/supabase/notifications';

const TABS = [
    { key: 'all', label: 'All activity' },
    { key: 'unread', label: 'Unread' },
    { key: 'likes', label: 'Likes' },
] as const;

const ICONS: Record<string, React.ComponentProps<typeof Feather>['name']> = {
    follow: 'user-plus',
    comment: 'message-circle',
    reply: 'corner-up-left',
    message: 'mail',
};

type TimelineRow = ActivityNotification | Update;

function groupByDay(items: TimelineRow[]) {
    const midnight = new Date();
    midnight.setHours(0, 0, 0, 0);
    const today = midnight.getTime();
    const yesterday = midnight.setDate(midnight.getDate() - 1);
    const groups: Record<string, TimelineRow[]> = { Today: [], Yesterday: [], Earlier: [] };
    for (const item of items) {
        const timestamp = Date.parse(item.created_at);
        groups[timestamp >= today ? 'Today' : timestamp >= yesterday ? 'Yesterday' : 'Earlier'].push(item);
    }
    return Object.entries(groups).filter(([, rows]) => rows.length);
}

export function NotificationRow({ item, disabled, onPress }: {
    item: ActivityNotification;
    disabled: boolean;
    onPress: () => void;
}) {
    const p = usePalette();
    const [imageFailed, setImageFailed] = useState(false);
    const [hovered, setHovered] = useState(false);
    const name = item.actor?.display_name || item.actor?.username || 'Someone';
    const action = item.title || 'New activity';
    const time = notificationTime(item.created_at);
    const isLike = LIKE_TYPES.includes(item.type);
    const badge = p.isDark ? '#263650' : '#DAE6F7';

    return (
        <Pressable
            testID="notification-row"
            accessibilityRole="button"
            accessibilityLabel={[name + ' ' + action, item.body, time, !item.is_read && 'unread'].filter(Boolean).join(', ')}
            disabled={disabled}
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            style={({ pressed }) => [s.row, { backgroundColor: pressed || hovered ? p.cardHigh : p.bg }]}
        >
            <View style={[s.avatar, { backgroundColor: badge }]}>
                {item.actor?.avatar_url && !imageFailed ? (
                    <Image source={{ uri: item.actor.avatar_url }} style={s.photo} onError={() => setImageFailed(true)} />
                ) : (
                    <Text style={[s.initial, { color: p.text }]}>{Array.from(name)[0]?.toUpperCase()}</Text>
                )}
                <View style={[s.badge, { backgroundColor: isLike ? p.accent : badge, borderColor: hovered ? p.cardHigh : p.bg }]}>
                    {isLike ? <LikeStar size={15} color={p.onAccent} /> : (
                        <Feather aria-hidden name={ICONS[item.type] || 'bell'} color={p.text} size={12} />
                    )}
                </View>
            </View>
            <View style={s.copy}>
                <Text numberOfLines={3} style={[s.action, { color: item.is_read ? p.sub : p.text }]}>
                    <Text style={[s.name, { color: p.text }]}>{name}</Text> {action}
                </Text>
                {!!item.body && <Text numberOfLines={2} style={[s.preview, { color: p.sub }]}>{item.body}</Text>}
            </View>
            <View style={s.when}>
                <Text style={[s.time, { color: p.sub }]}>{time}</Text>
                {!item.is_read && <View style={[s.dot, { backgroundColor: p.isDark ? '#B7D0F6' : '#436898' }]} />}
            </View>
        </Pressable>
    );
}

function EmptyActivity({ filter, onAction, small }: {
    filter: NotificationFilter | 'guest';
    onAction: () => void;
    small: boolean;
}) {
    const p = usePalette();
    const [title, description, label] = {
        guest: ['Sign in to see your activity', 'See who liked your clips, replied or followed you.', 'Sign in'],
        all: ['No notifications yet', 'Likes, replies and new followers will show up here.', 'Explore feed'],
        unread: ['You’re all caught up', 'You’ve read all your notifications.', 'View all activity'],
        likes: ['No likes yet', 'Likes on your clips, posts and comments will appear here.', 'View all activity'],
    }[filter];

    return (
        <View style={s.empty}>
            <ActivityBell small={small} />
            <Text accessibilityRole="header" aria-level={2} style={[s.emptyTitle, { color: p.text }]}>{title}</Text>
            <Text style={[s.description, { color: p.sub }]}>{description}</Text>
            <Pressable
                accessibilityRole="button"
                onPress={onAction}
                style={({ pressed }) => [s.cta, { backgroundColor: p.accent, opacity: pressed ? 0.8 : 1 }]}
            >
                <Text style={[s.ctaLabel, { color: p.onAccent }]}>{label}</Text>
                <Feather aria-hidden name="arrow-right" size={16} color={p.onAccent} />
            </Pressable>
        </View>
    );
}

/** Why the likes and replies are missing, and what to do about it. */
function AccountNote({ text, onPress }: { text: string; onPress?: () => void }) {
    const p = usePalette();
    return (
        <View style={[s.note, { backgroundColor: p.cardHigh }]}>
            <Text style={[s.errorText, { color: p.text }]}>{text}</Text>
            {onPress && (
                <Pressable accessibilityRole="button" onPress={onPress} style={s.retry}>
                    <Text style={[s.minor, { color: p.text }]}>Sign in</Text>
                </Pressable>
            )}
        </View>
    );
}

export default function NotificationsScreen() {
    const p = usePalette();
    const router = useRouter();
    const { width, layoutHeight } = useLayoutViewport();
    const desktop = Platform.OS === 'web' && width > 768;
    const { user, loading: authLoading } = useAuth();
    const activity = useNotifications();
    const { refresh, unreadCount, filter, markingRead } = activity;
    const { updates, newSince, refreshUpdates, markUpdatesSeen, clearNew } = activity;
    // Stand-in accounts read the news like guests do; their likes and replies start with the main service.
    const member = !!user && !isBackupUser(user);
    const isNew = (item: Update) => Date.parse(item.created_at) > newSince;
    const shown = filter === 'likes' && member ? [] : filter === 'unread' && member ? updates.filter(isNew) : updates;
    const timeline = mergeTimeline(activity.items, shown, activity.hasMore);
    const newUpdates = member ? updates.filter(isNew).length : 0;
    const loading = authLoading || ((activity.loading || activity.updatesLoading) && !timeline.length);
    const showMarkAll = member && filter !== 'likes' && ((unreadCount > 0 && activity.items.length > 0) || newUpdates > 0);
    const emptyTop = Math.min(170, Math.max(24, (layoutHeight - 460) * 0.32));

    useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
    useFocusEffect(useCallback(() => { void refreshUpdates(); }, [refreshUpdates]));
    const hasUpdates = updates.length > 0;
    useFocusEffect(useCallback(() => { if (hasUpdates) markUpdatesSeen(); }, [hasUpdates, markUpdatesSeen]));
    const refreshAll = () => { void refresh(); void refreshUpdates({ force: true }); };
    const markAll = () => { clearNew(); if (unreadCount > 0) void activity.markRead(); };

    const openNotification = async (item: ActivityNotification) => {
        const target = notificationTarget(item);
        if (!target) {
            notify('Content unavailable', 'This content or account is no longer available.');
            await activity.markRead(item.id);
            return;
        }
        if (await activity.markRead(item.id)) router.push(target);
    };

    const emptyAction = () => {
        if (!user) router.push('/auth/login');
        else if (filter === 'all') router.replace('/(tabs)');
        else activity.setFilter('all');
    };

    return (
        <ResponsiveLayout>
            <SafeAreaView edges={['top', 'bottom']} style={[s.screen, { backgroundColor: p.bg, paddingHorizontal: desktop ? 32 : 18 }]}>
                <View style={[s.header, desktop && s.desktopHeader]}>
                    {!desktop && (
                        <Pressable
                            accessibilityRole="button" accessibilityLabel="Go back"
                            onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
                            style={s.back}
                        >
                            <Feather aria-hidden name="arrow-left" size={22} color={p.text} />
                        </Pressable>
                    )}
                    <Text accessibilityRole="header" aria-level={1} style={[s.title, desktop && s.desktopTitle, { color: p.text }]}>
                        Notifications
                    </Text>
                    {!!user && (
                        <Pressable
                            accessibilityRole="button" accessibilityLabel="Refresh notifications"
                            disabled={activity.refreshing || markingRead}
                            onPress={refreshAll}
                            style={({ pressed }) => [s.refresh, { backgroundColor: pressed ? p.soft : 'transparent' }]}
                        >
                            <Feather aria-hidden name="refresh-cw" size={17} color={p.sub} />
                        </Pressable>
                    )}
                </View>
                {member && (
                    <View style={[s.toolbar, { borderBottomColor: p.border }]}>
                        <View accessibilityRole="tablist" accessibilityLabel="Filter notifications" style={[s.tabs, { gap: desktop ? 30 : width < 380 ? 14 : 22 }]}>
                            {TABS.map(({ key, label }) => {
                                const selected = filter === key;
                                const color = selected ? p.text : p.sub;
                                const count = key === 'unread' ? unreadCount + newUpdates : 0;
                                return (
                                    <Pressable
                                        key={key} testID="notification-filter-tab"
                                        accessibilityRole="tab" accessibilityState={{ selected }}
                                        accessibilityLabel={count ? label + ', ' + count : label}
                                        disabled={markingRead}
                                        onPress={() => activity.setFilter(key)}
                                        style={({ pressed }) => [s.tab, { opacity: pressed ? 0.6 : 1 }]}
                                    >
                                        {key === 'likes' && <LikeStar size={16} color={color} />}
                                        <Text style={[s.tabLabel, { color }]}>{key === 'all' && width < 380 ? 'All' : label}</Text>
                                        {count > 0 && (
                                            <View style={[s.count, { backgroundColor: p.isDark ? '#243651' : '#DAE6F7' }]}>
                                                <Text accessibilityLiveRegion="polite" style={[s.countText, { color: p.text }]}>
                                                    {count > 99 ? '99+' : count}
                                                </Text>
                                            </View>
                                        )}
                                        {selected && <View style={[s.underline, { backgroundColor: p.accent }]} />}
                                    </Pressable>
                                );
                            })}
                        </View>
                        {!!showMarkAll && (
                            <Pressable
                                testID="notification-mark-read"
                                accessibilityRole="button" accessibilityLabel="Mark all notifications as read"
                                disabled={markingRead || loading}
                                onPress={markAll}
                                style={({ pressed }) => [s.markAll, { opacity: pressed ? 0.6 : 1 }]}
                            >
                                {markingRead ? <ActivityIndicator size="small" color={p.sub} /> : (
                                    <Feather aria-hidden name="check" size={18} color={p.text} />
                                )}
                                {width >= 530 && <Text style={[s.minor, { color: p.text }]}>Mark all read</Text>}
                            </Pressable>
                        )}
                    </View>
                )}

                {!!(activity.error || activity.actionError) && (
                    <View style={[s.error, { backgroundColor: p.cardHigh }]}>
                        <Text accessibilityRole="alert" style={[s.errorText, { color: p.text }]}>
                            {activity.actionError || activity.error}
                        </Text>
                        {!!activity.error && (
                            <Pressable accessibilityRole="button" onPress={() => { void refresh(); }} style={s.retry}>
                                <Text style={[s.minor, { color: p.text }]}>Retry</Text>
                            </Pressable>
                        )}
                    </View>
                )}

                {!authLoading && !user && <AccountNote text="Sign in to see likes, replies and new clips from people you follow." onPress={() => router.push('/auth/login')} />}
                {!!user && !member && <AccountNote text="Notifications about likes, replies and followers start in early January, when the rest of Datariot is back." />}

                <ScrollView
                    key={filter}
                    style={s.scroll}
                    contentContainerStyle={{ paddingBottom: desktop ? 88 : 40 }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={activity.refreshing && !loading} onRefresh={refreshAll} tintColor={p.sub} />}
                >
                    {loading ? (
                        <ActivityIndicator style={{ marginTop: 64 }} color={p.sub} />
                    ) : timeline.length ? (
                        groupByDay(timeline).map(([day, items]) => (
                            <View key={day}>
                                <Text accessibilityRole="header" aria-level={2} style={[s.day, { color: p.text }]}>{day}</Text>
                                {items.map((item, index) => (
                                    <React.Fragment key={'kind' in item ? item.id : item.id + ':' + item.actor?.avatar_url}>
                                        {index > 0 && <View style={[s.rule, { backgroundColor: p.border }]} />}
                                        {'kind' in item ? (
                                            <UpdateRow item={item} isNew={member && isNew(item)} onPress={() => router.push(item.target as Href)} />
                                        ) : (
                                            <NotificationRow item={item} disabled={markingRead} onPress={() => { void openNotification(item); }} />
                                        )}
                                    </React.Fragment>
                                ))}
                            </View>
                        ))
                    ) : !activity.error && (
                        <View style={{ paddingTop: emptyTop }}>
                            <EmptyActivity filter={user ? filter : 'guest'} onAction={emptyAction} small={layoutHeight < 630 || width < 400} />
                        </View>
                    )}
                    {activity.hasMore && !loading && (
                        <Pressable
                            accessibilityRole="button" disabled={activity.loadingMore || activity.refreshing || markingRead}
                            onPress={() => { void activity.loadMore(); }} style={s.more}
                        >
                            {activity.loadingMore ? <ActivityIndicator color={p.sub} /> : (
                                <Text style={[s.minor, { color: p.text }]}>Load older notifications</Text>
                            )}
                        </Pressable>
                    )}
                </ScrollView>
            </SafeAreaView>
        </ResponsiveLayout>
    );
}

const s = StyleSheet.create({
    screen: { flex: 1, width: '100%', maxWidth: 840, alignSelf: 'center', minHeight: 0 },
    header: { flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
    desktopHeader: { paddingTop: 36, paddingBottom: 14 },
    title: { flex: 1, fontFamily: 'Outfit_600SemiBold', fontSize: 26, lineHeight: 34, letterSpacing: -0.7 },
    desktopTitle: { fontSize: 35, lineHeight: 43, letterSpacing: -1 },
    back: { width: 44, height: 44, marginLeft: -10, marginRight: 4, justifyContent: 'center', alignItems: 'center' },
    refresh: { width: 44, height: 44, marginRight: -10, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
    toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, flexWrap: 'wrap' },
    tabs: { flexDirection: 'row', alignItems: 'stretch', flexWrap: 'wrap' },
    tab: { minHeight: 50, flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center' },
    tabLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14, letterSpacing: -0.25 },
    underline: { position: 'absolute', bottom: -1, left: 0, right: 0, height: 2, borderRadius: 1 },
    count: { minWidth: 20, minHeight: 20, paddingHorizontal: 5, justifyContent: 'center', alignItems: 'center', borderRadius: 7 },
    countText: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5, fontVariant: ['tabular-nums'] },
    markAll: { minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
    minor: { fontFamily: 'Inter_600SemiBold', fontSize: 13, letterSpacing: -0.15 },
    scroll: { flex: 1, minHeight: 0 },
    day: { fontFamily: 'Outfit_600SemiBold', fontSize: 17, letterSpacing: -0.3, marginTop: 26, marginBottom: 5 },
    rule: { height: 1, marginLeft: 68 },
    row: { minHeight: 84, flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 6, gap: 16, borderRadius: 14 },
    avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
    photo: { width: 46, height: 46, borderRadius: 23 },
    initial: { fontFamily: 'Outfit_600SemiBold', fontSize: 19 },
    badge: { position: 'absolute', bottom: -4, right: -5, width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
    copy: { flex: 1, minWidth: 0, gap: 4 },
    action: { fontFamily: 'Inter_400Regular', fontSize: 14.5, lineHeight: 21, letterSpacing: -0.14 },
    name: { fontFamily: 'Inter_600SemiBold' },
    preview: { fontFamily: 'Inter_400Regular', fontSize: 13.5, lineHeight: 19 },
    when: { flexDirection: 'row', flexShrink: 0, alignItems: 'center', gap: 8 },
    time: { fontFamily: 'Inter_400Regular', fontSize: 12, fontVariant: ['tabular-nums'] },
    dot: { width: 7, height: 7, borderRadius: 4 },
    more: { minHeight: 48, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
    empty: { alignItems: 'center', paddingHorizontal: 12 },
    emptyTitle: { marginTop: 20, fontFamily: 'Outfit_600SemiBold', fontSize: 24, lineHeight: 30, letterSpacing: -0.6, textAlign: 'center' },
    description: { marginTop: 8, maxWidth: 340, fontFamily: 'Inter_400Regular', fontSize: 14.5, lineHeight: 22, textAlign: 'center' },
    cta: { minHeight: 46, marginTop: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 20, borderRadius: 12 },
    ctaLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    error: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 6, marginTop: 16, gap: 12, borderRadius: 12 },
    note: { flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingHorizontal: 14, paddingVertical: 10, marginTop: 10, gap: 12, borderRadius: 12 },
    errorText: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: 'Inter_400Regular' },
    retry: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
});
