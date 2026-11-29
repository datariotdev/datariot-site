import React, { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import {
    Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { EVIDENCE_ICONS } from '@components/Insights/EvidenceBadge';
import { InsightCard } from '@components/Insights/InsightCard';
import { InsightCover } from '@components/Insights/InsightCover';
import { useInsightColors } from '@components/Insights/insightTheme';
import { UserSearchResults } from '@components/Discovery/UserSearchResults';
import { SafeAreaView } from '@components/UI/SafeAreaView';
import {
    CATEGORY_LABELS, EVIDENCE_LABELS, INSIGHTS, INSIGHTS_TAGLINE, activeCategories, readMinutes, searchInsights,
    type EvidenceLevel, type InsightCategoryId,
} from '@lib/insights';
import { useAuth } from '@lib/supabase/hooks/useAuth';
import { useRecommendedUsers } from '@lib/supabase/hooks/useRecommendedUsers';
import type { RecommendedUser } from '@lib/supabase/hooks/useRecommendedUsers';
import { useUserSearch } from '@lib/supabase/hooks/useUserSearch';

type IconName = ComponentProps<typeof Ionicons>['name'];

const STANDARDS: { icon: IconName; title: string; detail: string }[] = [
    { icon: 'library-outline', title: 'Every claim links its study', detail: 'Numbered references to the research, not to other blogs.' },
    { icon: EVIDENCE_ICONS.established, title: 'Facts, hypotheses, opinions', detail: 'Each statement is labelled by how sure the science is.' },
    { icon: 'sparkles-outline', title: 'Discuss it with Orvelis', detail: 'Ask follow-up questions with the article as context.' },
];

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
    const { width } = useWindowDimensions();
    const desktop = Platform.OS === 'web' && width > 768;
    const wide = desktop && width >= 900;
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
    const standards = (
        <View style={[styles.standards, wide && styles.standardsWide, { backgroundColor: c.card, borderColor: c.line }]}>
            <Text accessibilityRole="header" style={[styles.standardsTitle, { color: c.text }]}>How we write</Text>
            {STANDARDS.map((item, index) => (
                <View key={item.title} style={[styles.standard, index > 0 && [styles.divider, { borderColor: c.line }]]}>
                    <View style={[styles.standardIcon, { backgroundColor: c.iconFill }]}>
                        <Ionicons name={item.icon} size={18} color={c.accent} />
                    </View>
                    <View style={styles.flex}>
                        <Text style={[styles.rowTitle, { color: c.text }]}>{item.title}</Text>
                        <Text style={[styles.rowDetail, { color: c.muted }]}>{item.detail}</Text>
                    </View>
                </View>
            ))}
        </View>
    );
    const openFeatured = () => router.push({ pathname: '/insights/[slug]', params: { slug: featured.slug } });

    return (
        <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
            <ScrollView ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                <View style={[styles.masthead, desktop && styles.mastheadDesktop]}>
                    <View style={styles.brand}>
                        <Text style={[styles.eyebrow, { color: c.accent }]}>Datariot Editorial</Text>
                        <Text accessibilityRole="header" aria-level={1} style={[styles.title, desktop && styles.titleDesktop, { color: c.text }]}>Insights</Text>
                        <Text style={[styles.tagline, { color: c.muted }]}>{INSIGHTS_TAGLINE}</Text>
                    </View>
                    <View style={[styles.search, desktop && styles.searchDesktop, { backgroundColor: c.card, borderColor: searchFocused ? c.accent : c.line }]}>
                        <Ionicons name="search-outline" size={19} color={c.accent} />
                        <TextInput
                            style={[styles.searchInput, { color: c.text }]}
                            accessibilityLabel="Search articles, or people by @username"
                            placeholder="Search articles or @username"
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
                            style={({ pressed }) => [styles.hero, wide && styles.heroWide, pressed && styles.pressed]}>
                            <InsightCover insight={featured} size="hero" />
                            <View style={styles.heroTop}>
                                <Text style={styles.heroLabel}>Featured · {CATEGORY_LABELS[featured.category]}</Text>
                            </View>
                            <View style={styles.heroCopy}>
                                <Text accessibilityRole="header" aria-level={2} style={[styles.heroTitle, wide && styles.heroTitleWide]}>{featured.title}</Text>
                                <Text numberOfLines={3} style={styles.heroDek}>{featured.dek}</Text>
                            </View>
                            <View style={styles.heroFooter}>
                                <Text style={styles.heroMeta}>{readMinutes(featured)} min read · {featured.sources.length} sources</Text>
                                <View style={styles.heroAction}>
                                    <Text style={styles.heroActionLabel}>Read</Text>
                                    <Ionicons name="arrow-forward" size={15} color="#132A43" />
                                </View>
                            </View>
                        </Pressable>

                        {wide && standards}
                    </View>
                )}

                {!!query && isUserSearch && <UserSearchResults {...userSearch} onRetry={userSearch.retry} />}

                {!isUserSearch && (
                    <View style={styles.section}>
                        <View style={[styles.sectionHead, desktop && [styles.sectionHeadDesktop, { borderColor: c.line }]]}>
                            <Text accessibilityRole="header" aria-level={2} style={[styles.sectionTitle, { color: c.text }]}>
                                {query ? 'Search results' : category ? CATEGORY_LABELS[category] : 'Latest'}
                            </Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
                                {[null, ...categories].map(id => {
                                    const active = category === id;
                                    return (
                                        <Pressable key={id ?? 'all'} accessibilityRole="button" aria-selected={active}
                                            onPress={() => setCategory(id)}
                                            style={({ pressed }) => [
                                                styles.pill,
                                                { borderColor: active ? c.accent : c.line, backgroundColor: active ? c.iconFill : 'transparent' },
                                                pressed && styles.pressed,
                                            ]}>
                                            <Text style={[styles.pillLabel, { color: active ? c.accent : c.muted }]}>{id ? CATEGORY_LABELS[id] : 'All'}</Text>
                                        </Pressable>
                                    );
                                })}
                            </ScrollView>
                        </View>
                        {grid.length ? (
                            <View style={[styles.grid, wide && styles.gridWide]}>
                                {grid.map(item => <InsightCard key={item.slug} insight={item} wide={wide} />)}
                            </View>
                        ) : (
                            <View style={[styles.empty, { backgroundColor: c.card, borderColor: c.line }]}>
                                <Text style={[styles.rowDetail, { color: c.muted }]}>No articles match yet. New pieces are on the way.</Text>
                            </View>
                        )}
                    </View>
                )}

                {browsing && !wide && <View style={styles.inset}>{standards}</View>}

                {browsing && (
                    <View style={[styles.legend, { backgroundColor: c.quiet, borderColor: c.line }]}>
                        <Text style={[styles.rowTitle, { color: c.text }]}>Every statement is labelled</Text>
                        <View style={[styles.legendRow, wide && styles.legendRowWide]}>
                            {(Object.keys(EVIDENCE_LABELS) as EvidenceLevel[]).map(level => (
                                <View key={level} style={[styles.legendItem, wide && styles.flex]}>
                                    <Ionicons name={EVIDENCE_ICONS[level]} size={17} color={c.accent} />
                                    <View style={styles.flex}>
                                        <Text style={[styles.rowTitle, { color: c.text }]}>{EVIDENCE_LABELS[level].label}</Text>
                                        <Text style={[styles.rowDetail, { color: c.muted }]}>{EVIDENCE_LABELS[level].description}</Text>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {browsing && creators.length > 0 && (
                    <View style={styles.section}>
                        <Text accessibilityRole="header" style={[styles.sectionTitle, styles.inset, { color: c.text }]}>People to discover</Text>
                        <View style={[styles.creators, wide && styles.creatorsWide]}>
                            {creators.slice(0, 3).map(creator => (
                                <View key={creator.id} style={[styles.creatorCard, wide && styles.flex, { backgroundColor: c.card, borderColor: c.line }]}>
                                    <Pressable accessibilityRole="button" accessibilityLabel={`View @${creator.username} profile`}
                                        onPress={() => router.push({ pathname: '/user/[id]', params: { id: creator.id } })}
                                        style={({ pressed }) => [styles.creatorProfile, pressed && styles.pressed]}>
                                        <CreatorAvatar key={creator.avatarUrl} creator={creator} backgroundColor={c.iconFill} color={c.accent} />
                                        <View style={styles.flex}>
                                            <Text numberOfLines={1} style={[styles.rowTitle, { color: c.text }]}>{creator.displayName}</Text>
                                            <Text numberOfLines={1} style={[styles.rowDetail, { color: c.muted }]}>@{creator.username}</Text>
                                        </View>
                                    </Pressable>
                                    {user && (
                                        <Pressable accessibilityRole="button"
                                            accessibilityLabel={`${creator.isFollowing ? 'Unfollow' : 'Follow'} @${creator.username}`}
                                            onPress={() => toggleFollowUser(creator.id)}
                                            style={({ pressed }) => [styles.follow, { backgroundColor: c.iconFill }, pressed && styles.pressed]}>
                                            <Ionicons name={creator.isFollowing ? 'checkmark' : 'person-add-outline'} size={17} color={c.accent} />
                                        </Pressable>
                                    )}
                                </View>
                            ))}
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, minHeight: 0 },
    content: { paddingBottom: 110, gap: 26 },
    flex: { flex: 1, minWidth: 0 },
    pressed: { opacity: 0.8 },
    inset: { marginHorizontal: 16 },
    masthead: { marginHorizontal: 16, paddingTop: 14, gap: 14 },
    mastheadDesktop: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 25, gap: 24 },
    brand: { gap: 2 },
    eyebrow: { fontFamily: 'Inter_600SemiBold', fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase' },
    title: { fontFamily: 'Outfit_700Bold', fontSize: 35, lineHeight: 42, letterSpacing: -1.5 },
    titleDesktop: { fontSize: 48, lineHeight: 54, letterSpacing: -2.4 },
    tagline: { fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 20 },
    search: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 15, borderRadius: 15, borderWidth: 1 },
    searchDesktop: { flex: 1, maxWidth: 360, marginBottom: 4 },
    searchInput: { flex: 1, minWidth: 0, minHeight: 46, padding: 0, fontFamily: 'Inter_400Regular', fontSize: 14 },
    spotlight: { marginHorizontal: 16, gap: 12 },
    spotlightWide: { flexDirection: 'row', alignItems: 'stretch', gap: 14 },
    hero: { minHeight: 300, borderRadius: 22, overflow: 'hidden', padding: 20, justifyContent: 'space-between', gap: 18, backgroundColor: '#111B29' },
    heroWide: { flex: 2, minWidth: 0, minHeight: 340, padding: 26 },
    heroTop: { flexDirection: 'row' },
    heroLabel: { color: '#BFD9F4', fontFamily: 'Inter_600SemiBold', fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase' },
    heroCopy: { gap: 10, maxWidth: 520 },
    heroTitle: { color: '#F5F8FC', fontFamily: 'Outfit_600SemiBold', fontSize: 32, lineHeight: 35, letterSpacing: -1 },
    heroTitleWide: { fontSize: 42, lineHeight: 44, letterSpacing: -1.5 },
    heroDek: { color: '#C9D6E6', fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21 },
    heroFooter: { borderTopWidth: 1, borderTopColor: 'rgba(214, 228, 248, 0.18)', paddingTop: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    heroMeta: { color: '#B7C6D7', fontFamily: 'Inter_500Medium', fontSize: 12 },
    heroAction: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 10, paddingHorizontal: 14, minHeight: 40, backgroundColor: '#D5E6FA' },
    heroActionLabel: { color: '#132A43', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    standards: { borderRadius: 22, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14 },
    standardsWide: { flex: 1, minWidth: 0, justifyContent: 'center', paddingHorizontal: 18 },
    standardsTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 22, letterSpacing: -0.35, marginBottom: 4 },
    standard: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12 },
    divider: { borderTopWidth: 1 },
    standardIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    rowTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 19 },
    rowDetail: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
    section: { gap: 14 },
    sectionHead: { marginHorizontal: 16, gap: 10 },
    sectionHeadDesktop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, paddingTop: 16 },
    sectionTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 26, lineHeight: 31, letterSpacing: -0.6 },
    pills: { gap: 8 },
    pill: { minHeight: 36, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    pillLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    grid: { marginHorizontal: 16, gap: 12 },
    gridWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
    empty: { alignItems: 'center', marginHorizontal: 16, paddingVertical: 26, paddingHorizontal: 12, borderWidth: 1, borderRadius: 17 },
    legend: { marginHorizontal: 16, borderWidth: 1, borderRadius: 20, padding: 16, gap: 12 },
    legendRow: { gap: 12 },
    legendRowWide: { flexDirection: 'row', gap: 18 },
    legendItem: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
    creators: { marginHorizontal: 16, gap: 8 },
    creatorsWide: { flexDirection: 'row', gap: 12 },
    creatorCard: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 67, borderWidth: 1, borderRadius: 17, paddingHorizontal: 10, paddingVertical: 8 },
    creatorProfile: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, minWidth: 0 },
    avatar: { width: 39, height: 39, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    avatarImage: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
    avatarInitial: { fontFamily: 'Outfit_600SemiBold', fontSize: 18 },
    follow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13 },
});
