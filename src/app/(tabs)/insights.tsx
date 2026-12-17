import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React, { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import {
    Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { InsightCard } from '@components/Insights/InsightCard';
import { InsightDataCover } from '@components/Insights/InsightDataCover';
import { InsightLedger } from '@components/Insights/InsightLedger';
import { CATEGORY_INK, useInsightColors } from '@components/Insights/insightTheme';
import { ClipSearchResults } from '@components/Discovery/ClipSearchResults';
import { UserSearchResults } from '@components/Discovery/UserSearchResults';
import { SafeAreaView } from '@components/UI/SafeAreaView';
import { DiscoverRightPanel } from '@components/Web/DiscoverRightPanel';
import {
    CATEGORY_LABELS, INSIGHTS, INSIGHTS_TAGLINE, activeCategories, readMinutes, searchInsights,
    type InsightCategoryId,
} from '@lib/insights';
import { useAuth } from '@lib/supabase/hooks/useAuth';
import { useRecommendedUsers } from '@lib/supabase/hooks/useRecommendedUsers';
import type { RecommendedUser } from '@lib/supabase/hooks/useRecommendedUsers';
import { useUserSearch } from '@lib/supabase/hooks/useUserSearch';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Avatar inks for people cards: the same muted field inks as the covers, picked by id. */
const PEOPLE_INKS = Object.values(CATEGORY_INK);

function hashId(id: string): number {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
    return Math.abs(h);
}

const CATEGORY_ICONS: Record<InsightCategoryId, IconName> = {
    health: 'fitness-outline',
    neuroscience: 'git-network-outline',
    sport: 'stopwatch-outline',
    psychology: 'bulb-outline',
    economics: 'trending-up-outline',
    technology: 'hardware-chip-outline',
    science: 'flask-outline',
};

function CreatorAvatar({ creator, backgroundColor, color, borderColor }: { creator: RecommendedUser; backgroundColor: string; color: string; borderColor: string }) {
    const [imageFailed, setImageFailed] = useState(false);
    return (
        <View style={[styles.avatar, { backgroundColor, borderColor }]}>
            {creator.avatarUrl && !imageFailed ? (
                <Image source={{ uri: creator.avatarUrl }} style={styles.avatarImage} onError={() => setImageFailed(true)} />
            ) : (
                <Text style={[styles.avatarInitial, { color }]}>{creator.displayName.charAt(0).toUpperCase()}</Text>
            )}
        </View>
    );
}

export default function InsightsScreen() {
    const c = useInsightColors();
    const router = useRouter();
    const { width } = useLayoutViewport();
    const desktop = Platform.OS === 'web' && width > 768;
    const wide = desktop && width >= 900;
    const showCompanion = desktop && width >= 1220;
    const { q } = useLocalSearchParams<{ q?: string }>();
    const routeQuery = typeof q === 'string' ? q : '';
    const [searchQuery, setSearchQuery] = useState(routeQuery);
    const [appliedRouteQuery, setAppliedRouteQuery] = useState(routeQuery);
    const [searchFocused, setSearchFocused] = useState(false);
    const [category, setCategory] = useState<InsightCategoryId | null>(null);
    const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
    const { user } = useAuth();
    const { users: creators, toggleFollowUser } = useRecommendedUsers();

    const query = searchQuery.trim();
    const isUserSearch = query.startsWith('@');
    const browsing = !query && !category;
    const userSearch = useUserSearch(query, user?.id);
    const featured = INSIGHTS[0];
    const featuredInk = CATEGORY_INK[featured.category][c.isDark ? 1 : 0];
    const categories = activeCategories();
    const columns = width >= 1400 ? 3 : wide ? 2 : 1;

    // A search submitted from the feed header arrives as ?q=; adopt it once per new value.
    if (routeQuery !== appliedRouteQuery) {
        setAppliedRouteQuery(routeQuery);
        if (routeQuery) {
            setCategory(null);
            setSearchQuery(routeQuery);
        }
    }
    useEffect(() => {
        if (routeQuery) scroll.current?.scrollTo({ y: 0, animated: false });
    }, [routeQuery]);

    function changeSearch(value: string) {
        setSearchQuery(value);
        if (routeQuery) router.setParams({ q: undefined });
    }

    const filtered = isUserSearch ? [] : searchInsights(query, category ? INSIGHTS.filter(item => item.category === category) : INSIGHTS);
    const grid = browsing ? filtered.filter(item => item !== featured) : filtered;
    const openFeatured = () => router.push({ pathname: '/insights/[slug]', params: { slug: featured.slug } });
    const panelTopics = categories.map(id => ({
        title: CATEGORY_LABELS[id],
        description: (count => `${count} ${count === 1 ? 'article' : 'articles'}`)(INSIGHTS.filter(item => item.category === id).length),
        icon: CATEGORY_ICONS[id],
    }));

    return (
        <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
            <View style={[styles.pageWrapper, desktop && styles.pageWrapperDesktop]}>
                <ScrollView ref={scroll} style={styles.mainColumn} contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                    <View style={[styles.masthead, desktop && styles.mastheadDesktop]}>
                        <View style={styles.brand}>
                            <Text style={[styles.eyebrow, { color: c.accent }]}>Datariot Editorial</Text>
                            <Text accessibilityRole="header" aria-level={1} style={[styles.title, desktop && styles.titleDesktop, { color: c.text }]}>Insights</Text>
                            <Text style={[styles.tagline, { color: c.muted }]}>{INSIGHTS_TAGLINE}</Text>
                        </View>
                        <View style={[styles.search, desktop && styles.searchDesktop, { backgroundColor: c.card, borderColor: searchFocused ? c.accent : c.line }]}>
                            <Ionicons name="search-outline" size={19} color={c.accent} />
                            <TextInput
                                testID="insights-search-input"
                                style={[styles.searchInput, { color: c.text }]}
                                accessibilityLabel="Search clips, Insights or @people"
                                placeholder="Search clips, Insights or @people"
                                placeholderTextColor={c.muted}
                                value={searchQuery}
                                onChangeText={changeSearch}
                                onFocus={() => setSearchFocused(true)}
                                onBlur={() => setSearchFocused(false)}
                                autoCapitalize="none"
                                autoCorrect={false}
                                returnKeyType="search"
                            />
                            {!!searchQuery && (
                                <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => changeSearch('')} hitSlop={10}>
                                    <Ionicons name="close-circle-outline" size={20} color={c.muted} />
                                </Pressable>
                            )}
                        </View>
                    </View>

                    {browsing && (
                        <View style={[styles.spotlight, wide && styles.spotlightWide]}>
                            <Pressable accessibilityRole="link" accessibilityLabel={`Featured: ${featured.title}`} onPress={openFeatured}
                                style={({ pressed }) => [styles.hero, wide && styles.heroWide, { backgroundColor: c.surface, borderColor: c.line }, pressed && styles.pressed]}>
                                <View style={[styles.heroText, wide && styles.heroTextWide]}>
                                    <View style={styles.heroCopy}>
                                        <Text style={[styles.heroLabel, { color: featuredInk }]}>Featured · {CATEGORY_LABELS[featured.category]}</Text>
                                        <Text accessibilityRole="header" aria-level={2} style={[styles.heroTitle, wide && styles.heroTitleWide, { color: c.text }]}>{featured.title}</Text>
                                        <Text numberOfLines={3} style={[styles.heroDek, { color: c.muted }]}>{featured.dek}</Text>
                                    </View>
                                    <View style={[styles.heroFooter, { borderTopColor: c.line }]}>
                                        <Text style={[styles.heroMeta, { color: c.muted }]}>Datariot Editorial · {readMinutes(featured)} min read · {featured.sources.length} sources</Text>
                                        <View style={[styles.heroAction, { backgroundColor: c.text }]}>
                                            <Text style={[styles.heroActionLabel, { color: c.isDark ? '#07080C' : '#FFFFFF' }]}>Read</Text>
                                            <Ionicons name="arrow-forward" size={15} color={c.isDark ? '#07080C' : '#FFFFFF'} />
                                        </View>
                                    </View>
                                </View>
                                <View style={[styles.heroArt, wide && styles.heroArtWide, { borderColor: c.line }]}>
                                    <InsightDataCover insight={featured} size="hero" />
                                </View>
                            </Pressable>
                        </View>
                    )}

                    {!!query && !isUserSearch && <ClipSearchResults key={query} query={query} />}
                    {!!query && isUserSearch && <UserSearchResults {...userSearch} onRetry={userSearch.retry} />}

                    {!isUserSearch && (
                        <View style={styles.section}>
                            <View style={[styles.sectionHead, { borderColor: c.line }]}>
                                <Text accessibilityRole="header" aria-level={2} style={[styles.sectionTitle, { color: c.text }]}>
                                    {query ? 'Insights' : category ? CATEGORY_LABELS[category] : 'Latest'}
                                </Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
                                    {[null, ...categories].map(id => {
                                        const active = category === id;
                                        return (
                                            <Pressable key={id ?? 'all'} accessibilityRole="button" aria-selected={active}
                                                onPress={() => setCategory(id)}
                                                style={({ pressed }) => [
                                                    styles.pill,
                                                    { borderColor: active ? c.accent : c.line, backgroundColor: active ? c.iconFill : c.card },
                                                    pressed && styles.pressed,
                                                ]}>
                                                <Text style={[styles.pillLabel, { color: active ? c.accent : c.text }]}>{id ? CATEGORY_LABELS[id] : 'All'}</Text>
                                            </Pressable>
                                        );
                                    })}
                                </ScrollView>
                            </View>
                            {grid.length ? (
                                <View style={styles.grid}>
                                    {grid.map(item => <InsightCard key={item.slug} insight={item} columns={columns} />)}
                                </View>
                            ) : (
                                <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.line }]}>
                                    <Text style={[styles.rowDetail, { color: c.muted }]}>No articles match yet. New pieces are on the way.</Text>
                                </View>
                            )}
                        </View>
                    )}

                    {browsing && <InsightLedger wide={wide} featured={featured} />}

                    {browsing && !showCompanion && creators.length > 0 && (
                        <View style={styles.section}>
                            <View style={[styles.peopleHead, { borderColor: c.line }]}>
                                <Text accessibilityRole="header" aria-level={2} style={[styles.sectionTitle, { color: c.text }]}>People to discover</Text>
                                <Text style={[styles.monoKey, { color: c.muted }]}>{String(Math.min(creators.length, 6)).padStart(2, '0')} PROFILES</Text>
                            </View>
                            <ScrollView horizontal={!wide} scrollEnabled={!wide} showsHorizontalScrollIndicator={false}
                                contentContainerStyle={[styles.people, wide && styles.peopleWide]}>
                                {creators.slice(0, wide ? 4 : 6).map(creator => {
                                    const ink = PEOPLE_INKS[hashId(creator.id) % PEOPLE_INKS.length][c.isDark ? 1 : 0];
                                    return (
                                        <View key={creator.id} style={[styles.person, wide && styles.flex, { backgroundColor: c.surface, borderColor: c.line }]}>
                                            <View style={[styles.personBand, { backgroundColor: ink + (c.isDark ? '24' : '14') }]}>
                                                <Text numberOfLines={1} style={[styles.personGhost, { color: ink + (c.isDark ? '3D' : '33') }]}>
                                                    {creator.displayName.charAt(0).toUpperCase()}
                                                </Text>
                                            </View>
                                            <Pressable accessibilityRole="button" accessibilityLabel={`View @${creator.username} profile`}
                                                onPress={() => router.push({ pathname: '/user/[id]', params: { id: creator.id } })}
                                                style={({ pressed }) => [styles.personProfile, pressed && styles.pressed]}>
                                                <CreatorAvatar key={creator.avatarUrl} creator={creator} backgroundColor={c.surface} color={ink} borderColor={ink} />
                                                <Text numberOfLines={1} style={[styles.personName, { color: c.text }]}>{creator.displayName}</Text>
                                                <Text numberOfLines={1} style={[styles.personHandle, { color: c.muted }]}>@{creator.username}</Text>
                                            </Pressable>
                                            {user ? (
                                                <Pressable accessibilityRole="button"
                                                    accessibilityLabel={`${creator.isFollowing ? 'Unfollow' : 'Follow'} @${creator.username}`}
                                                    onPress={() => toggleFollowUser(creator.id)}
                                                    style={({ pressed }) => [
                                                        styles.followPill,
                                                        creator.isFollowing ? { borderColor: c.line } : { backgroundColor: c.text, borderColor: c.text },
                                                        pressed && styles.pressed,
                                                    ]}>
                                                    <Ionicons name={creator.isFollowing ? 'checkmark' : 'add'} size={15} color={creator.isFollowing ? c.text : c.isDark ? '#07080C' : '#FFFFFF'} />
                                                    <Text style={[styles.followLabel, { color: creator.isFollowing ? c.text : c.isDark ? '#07080C' : '#FFFFFF' }]}>
                                                        {creator.isFollowing ? 'Following' : 'Follow'}
                                                    </Text>
                                                </Pressable>
                                            ) : (
                                                <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/user/[id]', params: { id: creator.id } })}
                                                    style={({ pressed }) => [styles.followPill, { borderColor: c.line }, pressed && styles.pressed]}>
                                                    <Text style={[styles.followLabel, { color: c.text }]}>View profile</Text>
                                                </Pressable>
                                            )}
                                        </View>
                                    );
                                })}
                            </ScrollView>
                        </View>
                    )}
                </ScrollView>

                {showCompanion && (
                    <ScrollView style={styles.companionSlot} contentContainerStyle={styles.companionContent} showsVerticalScrollIndicator={false}>
                        <DiscoverRightPanel
                            topicsTitle="Topics"
                            topics={panelTopics}
                            activeTopic={category ? CATEGORY_LABELS[category] : null}
                            onSelectTopic={(topic: { title: string }) => {
                                const id = categories.find(key => CATEGORY_LABELS[key] === topic.title) ?? null;
                                setCategory(current => (current === id ? null : id));
                                scroll.current?.scrollTo({ y: 0, animated: true });
                            }}
                            creators={creators}
                        />
                    </ScrollView>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, minHeight: 0 },
    pageWrapper: { flex: 1, minHeight: 0 },
    pageWrapperDesktop: { flexDirection: 'row', maxWidth: 1600, width: '100%', alignSelf: 'center', paddingHorizontal: 24, gap: 28 },
    mainColumn: { flex: 1, minWidth: 0, minHeight: 0 },
    companionSlot: { width: 310, flexGrow: 0, flexShrink: 0 },
    companionContent: { paddingTop: 25, paddingBottom: 40 },
    content: { paddingBottom: 110, gap: 26 },
    flex: { flex: 1, minWidth: 0 },
    pressed: { opacity: 0.8 },
    masthead: { marginHorizontal: 16, paddingTop: 14, gap: 14 },
    mastheadDesktop: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 25, gap: 24 },
    brand: { gap: 2 },
    eyebrow: { fontFamily: 'Inter_600SemiBold', fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase' },
    title: { fontFamily: 'Outfit_700Bold', fontSize: 35, lineHeight: 42, letterSpacing: -1.5 },
    titleDesktop: { fontSize: 48, lineHeight: 54, letterSpacing: -2.4 },
    tagline: { fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 20 },
    search: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 15, borderRadius: 15, borderWidth: 1 },
    searchDesktop: { flex: 1, maxWidth: 380, marginBottom: 4 },
    searchInput: { flex: 1, minWidth: 0, minHeight: 46, padding: 0, fontFamily: 'Inter_400Regular', fontSize: 14, ...(Platform.OS === 'web' ? { outlineWidth: 0 } : {}) },
    spotlight: { marginHorizontal: 16, gap: 12 },
    spotlightWide: { flexDirection: 'row', alignItems: 'stretch', gap: 14 },
    hero: { borderRadius: 20, borderWidth: 1, overflow: 'hidden', flexDirection: 'column-reverse' },
    heroWide: { flex: 2.2, minWidth: 0, minHeight: 340, flexDirection: 'row' },
    heroText: { padding: 20, gap: 18, justifyContent: 'space-between' },
    heroTextWide: { flex: 1.1, minWidth: 0, paddingHorizontal: 26, paddingVertical: 24 },
    heroArt: { position: 'relative', height: 340, borderBottomWidth: 1 },
    heroArtWide: { flex: 1, minWidth: 0, height: '100%', borderBottomWidth: 0, borderLeftWidth: 1 },
    heroLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5, lineHeight: 16, letterSpacing: 0.9, textTransform: 'uppercase' },
    heroCopy: { gap: 10, maxWidth: 560 },
    heroTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 30, lineHeight: 33, letterSpacing: -0.9 },
    heroTitleWide: { fontSize: 38, lineHeight: 41, letterSpacing: -1.4 },
    heroDek: { fontFamily: 'Inter_400Regular', fontSize: 14.5, lineHeight: 22 },
    heroFooter: { borderTopWidth: 1, paddingTop: 13, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    heroMeta: { fontFamily: 'Inter_500Medium', fontSize: 12, flexShrink: 1 },
    heroAction: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, paddingHorizontal: 16, minHeight: 40 },
    heroActionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    rowDetail: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    section: { gap: 14 },
    sectionHead: { marginHorizontal: 16, gap: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, paddingTop: 16 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 26, lineHeight: 31, letterSpacing: -0.6 },
    pills: { gap: 8 },
    pill: { minHeight: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    pillLabel: { fontFamily: 'Inter_500Medium', fontSize: 13 },
    grid: { marginHorizontal: 7, flexDirection: 'row', flexWrap: 'wrap' },
    empty: { alignItems: 'center', marginHorizontal: 16, paddingVertical: 26, paddingHorizontal: 12, borderWidth: 1, borderRadius: 17 },
    peopleHead: { marginHorizontal: 16, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, borderTopWidth: 1, paddingTop: 16 },
    monoKey: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 10.5, letterSpacing: 1.3 },
    people: { paddingHorizontal: 16, gap: 10 },
    peopleWide: { flexDirection: 'row', gap: 12 },
    person: { width: 168, borderWidth: 1, borderRadius: 18, overflow: 'hidden', paddingBottom: 14 },
    personBand: { height: 72, overflow: 'hidden', alignItems: 'flex-end', justifyContent: 'flex-start', paddingRight: 12 },
    personGhost: { fontFamily: 'Outfit_700Bold', fontSize: 112, lineHeight: 112, letterSpacing: -4, marginTop: -12 },
    personProfile: { alignItems: 'flex-start', paddingHorizontal: 14, marginTop: -26, gap: 2 },
    personName: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 19, marginTop: 9, alignSelf: 'stretch' },
    personHandle: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 11.5, lineHeight: 15, alignSelf: 'stretch' },
    avatar: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
    avatarInitial: { fontFamily: 'Outfit_600SemiBold', fontSize: 21 },
    followPill: { marginHorizontal: 14, marginTop: 14, minHeight: 36, borderRadius: 999, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
    followLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12.5 },
});
