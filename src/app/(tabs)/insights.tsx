import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React, { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import {
    Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { InsightCard, InsightRow, coverLift } from '@components/Insights/InsightCard';
import { InsightDataCover } from '@components/Insights/InsightDataCover';
import { InsightQuiz } from '@components/Insights/InsightQuiz';
import { NewsWire } from '@components/Insights/NewsWire';
import { useNewsWire } from '@lib/insights/useNewsWire';
import { useInsightColors } from '@components/Insights/insightTheme';
import { ClipSearchResults } from '@components/Discovery/ClipSearchResults';
import { UserSearchResults } from '@components/Discovery/UserSearchResults';
import { SafeAreaView } from '@components/UI/SafeAreaView';
import { TechIcon } from '@components/UI/TechIcon';
import { DiscoverRightPanel } from '@components/Web/DiscoverRightPanel';
import {
    CATEGORY_LABELS, INSIGHTS, activeCategories, readMinutes, searchInsights,
    type InsightCategoryId,
} from '@lib/insights';
import { useAuth } from '@lib/supabase/hooks/useAuth';
import { useRecommendedUsers } from '@lib/supabase/hooks/useRecommendedUsers';
import type { RecommendedUser } from '@lib/supabase/hooks/useRecommendedUsers';
import { useUserSearch } from '@lib/supabase/hooks/useUserSearch';

type IconName = ComponentProps<typeof Ionicons>['name'];

const CATEGORY_ICONS: Record<InsightCategoryId, IconName> = {
    health: 'fitness-outline',
    neuroscience: 'git-network-outline',
    sport: 'stopwatch-outline',
    psychology: 'bulb-outline',
    economics: 'trending-up-outline',
    technology: 'hardware-chip-outline',
    science: 'flask-outline',
};

function CreatorAvatar({ creator, backgroundColor, color }: { creator: RecommendedUser; backgroundColor: string; color: string }) {
    const [imageFailed, setImageFailed] = useState(false);
    return (
        <View style={[styles.avatar, { backgroundColor }]}>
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
    const [searchOpen, setSearchOpen] = useState(false);
    const showSearch = searchOpen || !!searchQuery;
    const wire = useNewsWire();
    const [now] = useState(() => new Date());
    const today = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
    const hour = now.getHours();
    const greeting = hour < 5 ? 'Up late?' : hour < 12 ? 'Good morning.' : hour < 18 ? 'Good afternoon.' : 'Good evening.';
    const fresh = wire.items.filter(item => now.getTime() - Date.parse(item.publishedAt) < 86_400_000).length;
    const newsrooms = new Set(wire.items.map(item => item.source)).size;
    const ledeRest = wire.status === 'ready'
        ? `${fresh || wire.items.length} new stories from ${newsrooms} newsrooms today, and ${INSIGHTS.length} explainers from our editors.`
        : wire.status === 'loading' ? 'Pulling the latest from the science wire…' : `${INSIGHTS.length} explainers from our editors, each claim labelled by how sure the science is.`;
    const isUserSearch = query.startsWith('@');
    const browsing = !query && !category;
    const userSearch = useUserSearch(query, user?.id);
    const featured = INSIGHTS[0];
    const categories = activeCategories();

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
    // Never leave one card alone on the last row: four articles read better as 2 × 2 than 3 + 1.
    const columns = width >= 1400 && grid.length % 3 !== 1 ? 3 : wide ? 2 : 1;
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
                        <View style={[styles.brand, desktop && styles.brandDesktop]}>
                            <View style={styles.dateline}>
                                <Text accessibilityRole="header" aria-level={1} style={[styles.kicker, { color: c.text }]}>Insights</Text>
                                <View style={[styles.kickerDot, { backgroundColor: c.faint }]} />
                                <Text style={[styles.kickerDate, { color: c.sub }]}>{today}</Text>
                                <View style={styles.flex} />
                                {!desktop && !showSearch && (
                                    <Pressable accessibilityRole="button" accessibilityLabel="Search clips, Insights or @people" onPress={() => setSearchOpen(true)}
                                        style={({ pressed }) => [styles.searchButton, { backgroundColor: c.chip }, pressed && styles.pressed]}>
                                        <TechIcon name="search" size={19} color={c.text} strokeWidth={1.7} />
                                    </Pressable>
                                )}
                            </View>
                            <Text style={[styles.lede, desktop && styles.ledeDesktop, { color: c.text }]}>
                                {greeting}<Text style={{ color: c.faint }}> {ledeRest}</Text>
                            </Text>
                        </View>
                        {(desktop || showSearch) && (
                            <View style={[styles.search, desktop && styles.searchDesktop, { backgroundColor: c.chip, borderColor: searchFocused ? c.text : 'transparent' }]}>
                            <TechIcon name="search" size={19} color={c.text} strokeWidth={1.7} />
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
                                autoFocus={!desktop && searchOpen && !searchQuery}
                                autoCapitalize="none"
                                autoCorrect={false}
                                returnKeyType="search"
                            />
                            {(!!searchQuery || !desktop) && (
                                <Pressable accessibilityRole="button" accessibilityLabel={searchQuery ? 'Clear search' : 'Close search'} hitSlop={10}
                                    onPress={() => { changeSearch(''); if (!desktop) setSearchOpen(false); }}>
                                    <TechIcon name="close" size={17} color={c.muted} strokeWidth={1.8} />
                                </Pressable>
                            )}
                        </View>
                        )}
                    </View>

                    {browsing && <NewsWire wide={wide} signedIn={!!user} wire={wire} />}

                    {browsing && (
                        <Text accessibilityRole="header" aria-level={2} style={[styles.sectionTitle, styles.editorsTitle, { color: c.text }]}>From the editors</Text>
                    )}

                    {browsing && (
                        <View style={[styles.spotlight, wide && styles.spotlightWide]}>
                            <Pressable accessibilityRole="link" accessibilityLabel={`Featured: ${featured.title}`} onPress={openFeatured}
                                style={({ pressed }) => [styles.hero, wide && styles.heroWide, pressed && styles.pressed]}>
                                <View style={[styles.heroText, wide && styles.heroTextWide]}>
                                    <View style={styles.heroCopy}>
                                        <Text style={[styles.heroLabel, { color: c.sub }]}>Featured · {CATEGORY_LABELS[featured.category]}</Text>
                                        <Text accessibilityRole="header" aria-level={2} style={[styles.heroTitle, wide && styles.heroTitleWide, { color: c.text }]}>{featured.title}</Text>
                                        <Text numberOfLines={3} style={[styles.heroDek, { color: c.muted }]}>{featured.dek}</Text>
                                    </View>
                                    <View style={styles.heroFooter}>
                                        <Text style={[styles.heroMeta, { color: c.muted }]}>{readMinutes(featured)} min read · {featured.sources.length} sources</Text>
                                        <View style={[styles.heroAction, { backgroundColor: c.accent }]}>
                                            <Text style={[styles.heroActionLabel, { color: c.onAccent }]}>Read</Text>
                                            <TechIcon name="go" size={16} color={c.onAccent} strokeWidth={1.8} />
                                        </View>
                                    </View>
                                </View>
                                <View style={[styles.heroArt, wide && styles.heroArtWide, !c.isDark && coverLift]}>
                                    <InsightDataCover insight={featured} size="hero" />
                                </View>
                            </Pressable>
                        </View>
                    )}

                    {!!query && !isUserSearch && <ClipSearchResults key={query} query={query} />}
                    {!!query && isUserSearch && <UserSearchResults {...userSearch} onRetry={userSearch.retry} />}

                    {!isUserSearch && (
                        <View style={styles.section}>
                            <View style={styles.sectionHead}>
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
                                                    { backgroundColor: active ? c.accent : c.chip },
                                                    pressed && styles.pressed,
                                                ]}>
                                                <Text style={[styles.pillLabel, { color: active ? c.onAccent : c.text }]}>{id ? CATEGORY_LABELS[id] : 'All'}</Text>
                                            </Pressable>
                                        );
                                    })}
                                </ScrollView>
                            </View>
                            {grid.length ? (
                                columns === 1 ? (
                                    <View style={styles.list}>
                                        {grid.map(item => <InsightRow key={item.slug} insight={item} />)}
                                    </View>
                                ) : (
                                    <View style={styles.grid}>
                                        {grid.map(item => <InsightCard key={item.slug} insight={item} columns={columns} />)}
                                    </View>
                                )
                            ) : (
                                <View style={styles.empty}>
                                    <Text style={[styles.rowDetail, { color: c.muted }]}>No articles match yet. New pieces are on the way.</Text>
                                </View>
                            )}
                        </View>
                    )}

                    {browsing && <InsightQuiz wide={wide} />}

                    {browsing && !showCompanion && creators.length > 0 && (
                        <View style={styles.section}>
                            <Text accessibilityRole="header" aria-level={2} style={[styles.sectionTitle, styles.peopleTitle, { color: c.text }]}>People to discover</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.people}>
                                {creators.slice(0, 8).map(creator => {
                                    return (
                                        <View key={creator.id} style={styles.person}>
                                            <Pressable accessibilityRole="button" accessibilityLabel={`View @${creator.username} profile`}
                                                onPress={() => router.push({ pathname: '/user/[id]', params: { id: creator.id } })}
                                                style={({ pressed }) => [styles.personProfile, pressed && styles.pressed]}>
                                                <View style={styles.ring}>
                                                    <CreatorAvatar key={creator.avatarUrl} creator={creator} backgroundColor={c.chip} color={c.text} />
                                                </View>
                                                <Text numberOfLines={1} style={[styles.personName, { color: c.text }]}>{creator.displayName}</Text>
                                            </Pressable>
                                            {user && (
                                                <Pressable accessibilityRole="button" hitSlop={6}
                                                    accessibilityLabel={`${creator.isFollowing ? 'Unfollow' : 'Follow'} @${creator.username}`}
                                                    onPress={() => toggleFollowUser(creator.id)}
                                                    style={({ pressed }) => [
                                                        styles.followDot,
                                                        { borderColor: c.bg, backgroundColor: creator.isFollowing ? c.surface : c.accent },
                                                        pressed && styles.pressed,
                                                    ]}>
                                                    <TechIcon name={creator.isFollowing ? 'check' : 'plus'} size={14} strokeWidth={2}
                                                        color={creator.isFollowing ? c.text : c.onAccent} />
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
    masthead: { marginHorizontal: 16, paddingTop: 6, gap: 14 },
    mastheadDesktop: { paddingTop: 18, gap: 22 },
    brand: { gap: 10 },
    brandDesktop: { maxWidth: 860 },
    dateline: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
    kicker: { fontFamily: 'Outfit_700Bold', fontSize: 17, letterSpacing: -0.3 },
    kickerDot: { width: 4, height: 4, borderRadius: 2 },
    kickerDate: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 12, letterSpacing: 1 },
    searchButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    lede: { fontFamily: 'Outfit_600SemiBold', fontSize: 30, lineHeight: 34, letterSpacing: -1 },
    ledeDesktop: { fontSize: 44, lineHeight: 48, letterSpacing: -1.6 },
    search: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1 },
    searchDesktop: { maxWidth: 520 },
    searchInput: { flex: 1, minWidth: 0, minHeight: 46, padding: 0, fontFamily: 'Inter_400Regular', fontSize: 14, ...(Platform.OS === 'web' ? { outlineWidth: 0 } : {}) },
    spotlight: { marginHorizontal: 16, gap: 12 },
    spotlightWide: { flexDirection: 'row', alignItems: 'stretch', gap: 14 },
    hero: { flexDirection: 'column-reverse', gap: 16 },
    heroWide: { flex: 1, minWidth: 0, flexDirection: 'row-reverse', alignItems: 'center', gap: 36 },
    heroText: { paddingHorizontal: 2, gap: 16, justifyContent: 'space-between' },
    heroTextWide: { flex: 1, minWidth: 0, paddingVertical: 6 },
    heroArt: { height: 320, borderRadius: 24, overflow: 'hidden' },
    heroArtWide: { flex: 1.2, minWidth: 0, height: 400 },
    heroLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5, lineHeight: 16, letterSpacing: 0.9, textTransform: 'uppercase' },
    heroCopy: { gap: 10, maxWidth: 560 },
    heroTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 30, lineHeight: 33, letterSpacing: -0.9 },
    heroTitleWide: { fontSize: 38, lineHeight: 41, letterSpacing: -1.4 },
    heroDek: { fontFamily: 'Inter_400Regular', fontSize: 14.5, lineHeight: 22 },
    heroFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    heroMeta: { fontFamily: 'Inter_500Medium', fontSize: 12, flexShrink: 1 },
    heroAction: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 999, paddingHorizontal: 16, minHeight: 40 },
    heroActionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    rowDetail: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    section: { gap: 14 },
    sectionHead: { marginHorizontal: 16, gap: 10, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10 },
    editorsTitle: { marginHorizontal: 16, marginBottom: -8 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 26, lineHeight: 31, letterSpacing: -0.6 },
    pills: { gap: 8 },
    pill: { minHeight: 36, paddingHorizontal: 15, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    pillLabel: { fontFamily: 'Inter_500Medium', fontSize: 13 },
    list: { marginHorizontal: 16 },
    grid: { marginHorizontal: 7, flexDirection: 'row', flexWrap: 'wrap' },
    empty: { alignItems: 'center', marginHorizontal: 16, paddingVertical: 26, paddingHorizontal: 12 },
    peopleTitle: { marginHorizontal: 16 },
    people: { paddingHorizontal: 16, gap: 14 },
    person: { width: 82, alignItems: 'center' },
    personProfile: { alignItems: 'center', gap: 8, width: '100%' },
    ring: { width: 72, height: 72 },
    avatar: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
    avatarInitial: { fontFamily: 'Outfit_700Bold', fontSize: 28 },
    personName: { fontFamily: 'Inter_500Medium', fontSize: 12.5, lineHeight: 16, textAlign: 'center', alignSelf: 'stretch' },
    followDot: { position: 'absolute', top: 48, right: 3, width: 28, height: 28, borderRadius: 14, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});
