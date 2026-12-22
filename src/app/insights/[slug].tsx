import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React, { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
    ActivityIndicator, Image, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ResponsiveLayout } from '@components/Layout/ResponsiveLayout';
import { EvidenceBadge } from '@components/Insights/EvidenceBadge';
import { InsightFigureView } from '@components/Insights/InsightFigureView';
import { useInsightColors } from '@components/Insights/insightTheme';
import { PosterArt } from '@components/UI/PosterArt';
import {
    CATEGORY_LABELS, EVIDENCE_LABELS, INSIGHTS, citationOrder, evidenceCounts, getInsight, insightUrl, readMinutes,
    type EvidenceLevel, type Insight, type InsightBlock,
} from '@lib/insights';
import { useRelatedClips } from '@lib/insights/useRelatedClips';

const LEVELS: EvidenceLevel[] = ['established', 'hypothesis', 'opinion'];
const FEEDBACK_URL = 'https://discord.gg/V3DWFyddt';

function formatDate(iso: string) {
    const [year, month, day] = iso.split('-').map(Number);
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${day} ${months[month - 1]} ${year}`;
}

export default function InsightArticleScreen() {
    const { slug } = useLocalSearchParams<{ slug?: string }>();
    const insight = getInsight(typeof slug === 'string' ? slug : undefined);
    return (
        <ResponsiveLayout>
            <Stack.Screen options={{ headerShown: false, title: insight ? `${insight.title} · Datariot Insights` : 'Datariot Insights' }} />
            {insight ? <Article key={insight.slug} insight={insight} /> : <NotFound />}
        </ResponsiveLayout>
    );
}

function NotFound() {
    const c = useInsightColors();
    const router = useRouter();
    return (
        <SafeAreaView style={[styles.screen, styles.center]} edges={['top', 'left', 'right']}>
            <Ionicons name="document-text-outline" size={34} color={c.accent} />
            <Text style={[styles.h2, { color: c.text }]}>{'This article isn\'t here'}</Text>
            <Text style={[styles.small, { color: c.muted, textAlign: 'center' }]}>{'It may have moved. Everything we\'ve published is on the Insights page.'}</Text>
            <Pressable accessibilityRole="link" onPress={() => router.replace('/insights')} style={[styles.primary, { alignSelf: 'center', backgroundColor: c.accent }]}>
                <Text style={[styles.primaryLabel, { color: c.onAccent }]}>Browse Insights</Text>
            </Pressable>
        </SafeAreaView>
    );
}

function Article({ insight }: { insight: Insight }) {
    const c = useInsightColors();
    const ink = c.isDark ? '#D9E4FF' : '#07080C';
    const router = useRouter();
    const { width } = useLayoutViewport();
    const desktop = Platform.OS === 'web' && width > 768;
    const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
    const columnY = useRef(0);
    const sourcesY = useRef(0);
    const sourceRows = useRef<Record<string, number>>({});
    const [activeSource, setActiveSource] = useState<string | null>(null);
    const [shared, setShared] = useState(false);
    const order = useMemo(() => citationOrder(insight), [insight]);
    const counts = useMemo(() => evidenceCounts(insight), [insight]);
    const sources = order.map(id => insight.sources.find(source => source.id === id)!).filter(Boolean);
    const related = useRelatedClips(insight);
    const next = INSIGHTS[(INSIGHTS.indexOf(insight) + 1) % INSIGHTS.length];

    const jumpTo = (id: string) => {
        scroll.current?.scrollTo({ y: Math.max(0, columnY.current + sourcesY.current + (sourceRows.current[id] ?? 0) - 24), animated: true });
        setActiveSource(id);
        setTimeout(() => setActiveSource(current => (current === id ? null : current)), 2400);
    };

    const cites = (ids?: string[]): ReactNode => ids?.map(id => (
        <Text key={id} accessibilityRole="link" accessibilityLabel={`Source ${order.indexOf(id) + 1}`}
            onPress={() => jumpTo(id)} style={[styles.cite, { color: c.accent }]}>
            {` [${order.indexOf(id) + 1}]`}
        </Text>
    ));

    const back = () => (router.canGoBack() ? router.back() : router.replace('/insights'));
    const share = async () => {
        const url = insightUrl(insight);
        try {
            const nav = Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator : undefined;
            if (nav?.share) await nav.share({ title: insight.title, text: insight.dek, url });
            else if (nav?.clipboard) await nav.clipboard.writeText(url);
            else await Share.share({ message: `${insight.title} — ${url}`, url });
            if (Platform.OS === 'web' && !nav?.share) {
                setShared(true);
                setTimeout(() => setShared(false), 2000);
            }
        } catch {
            // Dismissing the share sheet is not an error.
        }
    };

    const askOrvelis = (question?: string) => router.push({
        pathname: '/ai',
        params: { insight: insight.slug, ...(question ? { ask: question } : {}) },
    });
    const respond = () => router.push({
        pathname: '/(tabs)/create',
        params: { insight: insight.slug, thesis: insight.title },
    });

    const renderBlock = (block: InsightBlock, index: number) => {
        if (block.kind === 'heading') {
            return <Text key={index} accessibilityRole="header" aria-level={2} style={[styles.h2, styles.sectionHeading, { color: c.text }]}>{block.text}</Text>;
        }
        if (block.kind === 'figure') {
            return <InsightFigureView key={index} figure={insight.figure} citations={cites(insight.figure.cite)} />;
        }
        if (block.kind === 'text') {
            return <Text key={index} style={[styles.body, { color: c.text }]}>{block.text}{cites(block.cite)}</Text>;
        }
        const frame = block.level === 'established'
            ? [styles.claimEstablished, { borderColor: c.markStrong }]
            : block.level === 'hypothesis'
                ? [styles.claimHypothesis, { borderColor: c.markSoft }]
                : [styles.claimOpinion, { backgroundColor: c.quiet }];
        return (
            <View key={index} style={[styles.claim, ...frame]}>
                <EvidenceBadge level={block.level} />
                <Text style={[styles.body, { color: c.text }, block.level === 'opinion' && styles.opinionText]}>{block.text}{cites(block.cite)}</Text>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
            <View style={[styles.topBar, { borderColor: c.line, backgroundColor: c.bg }]}>
                <Pressable accessibilityRole="button" accessibilityLabel="Back to Insights" onPress={back} hitSlop={8}
                    style={({ pressed }) => [styles.topButton, pressed && styles.pressed]}>
                    <Ionicons name="chevron-back" size={22} color={c.text} />
                    <Text style={[styles.topLabel, { color: c.text }]}>Insights</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Share this article" onPress={share} hitSlop={8}
                    style={({ pressed }) => [styles.topButton, pressed && styles.pressed]}>
                    <Ionicons name={shared ? 'checkmark' : 'share-outline'} size={20} color={c.text} />
                    <Text style={[styles.topLabel, { color: c.text }]}>{shared ? 'Link copied' : 'Share'}</Text>
                </Pressable>
            </View>

            <ScrollView ref={scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={[styles.banner, desktop && styles.bannerDesktop, { borderBottomColor: c.line }]}>
                    <View style={[styles.bannerRule, { backgroundColor: ink }]} />
                    <Text style={[styles.bannerLabel, { color: ink }]}>{CATEGORY_LABELS[insight.category]}</Text>
                    <Text accessibilityRole="header" aria-level={1} style={[styles.title, desktop && styles.titleDesktop, { color: c.text }]}>{insight.title}</Text>
                    <Text style={[styles.dek, { color: c.muted }]}>{insight.dek}</Text>
                    <Text style={[styles.byline, { color: c.muted }]}>
                        Datariot Editorial · Reviewed {formatDate(insight.reviewedAt)} · {readMinutes(insight)} min read
                    </Text>
                </View>

                <View style={styles.column} onLayout={event => { columnY.current = event.nativeEvent.layout.y; }}>
                    <View style={[styles.answer, { backgroundColor: c.card, borderColor: c.line }]}>
                        <Text style={[styles.eyebrow, { color: c.accent }]}>The short answer</Text>
                        <Text style={[styles.answerText, { color: c.text }]}>{insight.shortAnswer}</Text>
                    </View>

                    <View style={[styles.stats, desktop && styles.statsRow]}>
                        {insight.stats.map(stat => (
                            <View key={stat.value} style={[styles.stat, desktop && styles.flex, { backgroundColor: c.card, borderColor: c.line }]}>
                                <Text style={[styles.statValue, { color: c.text }]}>{stat.value}</Text>
                                <Text style={[styles.small, { color: c.muted }]}>{stat.label}{cites(stat.cite)}</Text>
                            </View>
                        ))}
                    </View>

                    <View style={[styles.legend, { borderColor: c.line }]}>
                        <Text style={[styles.legendTitle, { color: c.text }]}>How to read this article</Text>
                        <View style={styles.legendItems}>
                            {LEVELS.map(level => (
                                <View key={level} style={styles.legendItem}>
                                    <EvidenceBadge level={level} count={counts[level]} />
                                    <Text style={[styles.small, { color: c.muted }]}>{EVIDENCE_LABELS[level].description}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    <View style={styles.article}>{insight.body.map(renderBlock)}</View>

                    <View style={[styles.panel, { backgroundColor: c.card, borderColor: c.line }]}>
                        <View style={styles.panelHead}>
                            <View style={[styles.panelIcon, { backgroundColor: c.iconFill }]}>
                                <Ionicons name="sparkles-outline" size={19} color={c.accent} />
                            </View>
                            <View style={styles.flex}>
                                <Text accessibilityRole="header" aria-level={2} style={[styles.h3, { color: c.text }]}>Discuss it with Orvelis</Text>
                                <Text style={[styles.small, { color: c.muted }]}>Orvelis reads this article, its evidence labels and sources before it answers.</Text>
                            </View>
                        </View>
                        <View style={styles.questions}>
                            {insight.orvelisQuestions.map(question => (
                                <Pressable key={question} accessibilityRole="button" onPress={() => askOrvelis(question)}
                                    style={({ pressed }) => [styles.question, { borderColor: c.line }, pressed && styles.pressed]}>
                                    <Text style={[styles.questionText, { color: c.text }]}>{question}</Text>
                                    <Ionicons name="arrow-forward" size={15} color={c.accent} />
                                </Pressable>
                            ))}
                        </View>
                        <Pressable accessibilityRole="button" onPress={() => askOrvelis()}
                            style={({ pressed }) => [styles.secondary, { borderColor: c.accent }, pressed && styles.pressed]}>
                            <Text style={[styles.secondaryLabel, { color: c.accent }]}>Ask your own question</Text>
                        </Pressable>
                    </View>

                    <View style={[styles.panel, { backgroundColor: c.card, borderColor: c.line }]}>
                        <View style={styles.panelHead}>
                            <View style={[styles.panelIcon, { backgroundColor: c.iconFill }]}>
                                <Ionicons name="videocam-outline" size={19} color={c.accent} />
                            </View>
                            <View style={styles.flex}>
                                <Text accessibilityRole="header" aria-level={2} style={[styles.h3, { color: c.text }]}>Video responses & clips</Text>
                                <Text style={[styles.small, { color: c.muted }]}>{insight.responsePrompt}</Text>
                            </View>
                        </View>
                        {related.loading ? (
                            <ActivityIndicator color={c.accent} style={styles.loading} />
                        ) : related.clips.length ? (
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.clips}>
                                {related.clips.map(clip => (
                                    <Pressable key={clip.id} accessibilityRole="link" accessibilityLabel={`${clip.title} by ${clip.author}`}
                                        onPress={() => router.push({ pathname: '/video-player', params: { videoId: clip.id, initialVideoId: clip.id } })}
                                        style={({ pressed }) => [styles.clip, pressed && styles.pressed]}>
                                        <View style={[styles.clipThumb, { backgroundColor: c.quiet }]}>
                                            <PosterArt seed={clip.id} isDark={c.isDark} glyph={!clip.thumbnailUrl} />
                                            {clip.thumbnailUrl ? <Image source={{ uri: clip.thumbnailUrl }} style={StyleSheet.absoluteFill} /> : null}
                                            {clip.isResponse && <Text style={styles.responseTag}>Response</Text>}
                                        </View>
                                        <Text numberOfLines={2} style={[styles.clipTitle, { color: c.text }]}>{clip.title}</Text>
                                        <Text numberOfLines={1} style={[styles.small, { color: c.muted }]}>{clip.author}</Text>
                                    </Pressable>
                                ))}
                            </ScrollView>
                        ) : (
                            <Text style={[styles.small, { color: c.muted }]}>
                                {related.failed ? 'Clips couldn\'t load right now.' : 'No clips on this yet. Turn one idea from this article into the first one.'}
                            </Text>
                        )}
                        <Pressable accessibilityRole="button" onPress={respond}
                            style={({ pressed }) => [styles.primary, { backgroundColor: c.accent }, pressed && styles.pressed]}>
                            <Ionicons name="videocam" size={16} color={c.onAccent} />
                            <Text style={[styles.primaryLabel, { color: c.onAccent }]}>Answer with a video</Text>
                        </Pressable>
                        <Text style={[styles.small, { color: c.muted }]}>Responses are tagged #{insight.responseTag} so they appear here.</Text>
                    </View>

                    <View onLayout={event => { sourcesY.current = event.nativeEvent.layout.y; }} style={styles.sources}>
                        <Text accessibilityRole="header" aria-level={2} style={[styles.h2, { color: c.text }]}>Sources</Text>
                        {sources.map((source, index) => (
                            <View key={source.id}
                                onLayout={event => { sourceRows.current[source.id] = event.nativeEvent.layout.y; }}
                                style={[styles.source, { borderColor: c.line }, activeSource === source.id && { backgroundColor: c.iconFill }]}>
                                <Text style={[styles.sourceNumber, { color: c.accent }]}>{index + 1}</Text>
                                <View style={styles.flex}>
                                    <Text style={[styles.sourceTitle, { color: c.text }]}>{source.title}</Text>
                                    <Text style={[styles.small, { color: c.muted }]}>{source.authors} ({source.year}). {source.venue}.</Text>
                                    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(source.url)} hitSlop={6} style={styles.sourceLink}>
                                        <Text style={[styles.sourceLinkText, { color: c.accent }]}>
                                            {source.kind === 'report' ? 'Read the source' : 'Read the study'}
                                        </Text>
                                        <Ionicons name="open-outline" size={13} color={c.accent} />
                                    </Pressable>
                                </View>
                            </View>
                        ))}
                        <Text style={[styles.small, styles.disclaimer, { color: c.muted }]}>
                            General information, not medical advice. Spotted an error?{' '}
                            <Text accessibilityRole="link" onPress={() => Linking.openURL(FEEDBACK_URL)} style={{ color: c.accent }}>Tell us on Discord</Text>.
                        </Text>
                    </View>

                    {next !== insight && (
                        <Pressable accessibilityRole="link" onPress={() => router.replace({ pathname: '/insights/[slug]', params: { slug: next.slug } })}
                            style={({ pressed }) => [styles.next, { backgroundColor: c.card, borderColor: c.line }, pressed && styles.pressed]}>
                            <View style={styles.flex}>
                                <Text style={[styles.eyebrow, { color: c.accent }]}>Next in Insights</Text>
                                <Text style={[styles.h3, { color: c.text }]}>{next.title}</Text>
                            </View>
                            <Ionicons name="arrow-forward" size={18} color={c.accent} />
                        </Pressable>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, minHeight: 0 },
    center: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
    flex: { flex: 1, minWidth: 0 },
    pressed: { opacity: 0.75 },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 10, minHeight: 52, borderBottomWidth: 1 },
    topButton: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 6 },
    topLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    scrollContent: { paddingBottom: 64 },
    banner: { marginHorizontal: 16, paddingTop: 22, paddingBottom: 24, gap: 10, borderBottomWidth: 1 },
    bannerDesktop: { width: '100%', maxWidth: 668, alignSelf: 'center', marginHorizontal: 0, paddingTop: 44, paddingBottom: 34 },
    bannerRule: { width: 36, height: 4, borderRadius: 2, marginBottom: 6 },
    bannerLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase' },
    title: { fontFamily: 'Outfit_700Bold', fontSize: 36, lineHeight: 39, letterSpacing: -1.3, maxWidth: 640 },
    titleDesktop: { fontSize: 50, lineHeight: 52, letterSpacing: -2 },
    dek: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24, maxWidth: 600 },
    byline: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18, marginTop: 6 },
    column: { width: '100%', maxWidth: 700, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 20, gap: 18 },
    eyebrow: { fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase' },
    answer: { borderWidth: 1, borderRadius: 18, padding: 18, gap: 8 },
    answerText: { fontFamily: 'Outfit_500Medium', fontSize: 19, lineHeight: 27, letterSpacing: -0.2 },
    stats: { gap: 10 },
    statsRow: { flexDirection: 'row' },
    stat: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 4 },
    statValue: { fontFamily: 'Outfit_600SemiBold', fontSize: 28, lineHeight: 33, letterSpacing: -0.6 },
    legend: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 14, gap: 10 },
    legendTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    legendItems: { gap: 10 },
    legendItem: { gap: 4 },
    article: { gap: 14 },
    h2: { fontFamily: 'Outfit_600SemiBold', fontSize: 25, lineHeight: 30, letterSpacing: -0.5 },
    h3: { fontFamily: 'Outfit_600SemiBold', fontSize: 19, lineHeight: 24, letterSpacing: -0.3 },
    sectionHeading: { marginTop: 14 },
    body: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 26 },
    small: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
    cite: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    claim: { gap: 8, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14 },
    claimEstablished: { borderLeftWidth: 3, borderTopLeftRadius: 3, borderBottomLeftRadius: 3, paddingLeft: 14 },
    claimHypothesis: { borderWidth: 1, borderStyle: 'dashed' },
    claimOpinion: {},
    opinionText: { fontStyle: 'italic' },
    panel: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 14, marginTop: 10 },
    panelHead: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    panelIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    questions: { gap: 8 },
    question: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 13, paddingHorizontal: 13, paddingVertical: 11, minHeight: 46 },
    questionText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 14, lineHeight: 20 },
    secondary: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 42, justifyContent: 'center' },
    secondaryLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    primary: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, paddingHorizontal: 16, minHeight: 44 },
    primaryLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    loading: { alignSelf: 'flex-start', marginVertical: 8 },
    clips: { gap: 12 },
    clip: { width: 140, gap: 4 },
    clipThumb: { width: 140, height: 200, borderRadius: 14, overflow: 'hidden', marginBottom: 4 },
    clipTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 18 },
    responseTag: { position: 'absolute', left: 8, top: 8, backgroundColor: 'rgba(7,9,12,0.72)', color: '#E6EEF9', fontFamily: 'Inter_600SemiBold', fontSize: 11, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
    sources: { gap: 4, marginTop: 14 },
    disclaimer: { marginTop: 8 },
    source: { flexDirection: 'row', gap: 12, paddingVertical: 12, paddingHorizontal: 8, borderTopWidth: 1, borderRadius: 4 },
    sourceNumber: { width: 20, fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 20, fontVariant: ['tabular-nums'] },
    sourceTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20 },
    sourceLink: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, minHeight: 28 },
    sourceLinkText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    next: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 18, padding: 16, marginTop: 8 },
});
