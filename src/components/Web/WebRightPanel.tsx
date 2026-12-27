/** @jsxImportSource react */
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { OrvelisMark } from '../UI/OrvelisMark';
import { usePalette } from '../../design-system/palette';
import { FEATURED_PROMPT } from '../../lib/ai/featuredPrompt';
import { VIDEO_CATEGORIES, type VideoCategory } from '../../lib/constants/categories';
import type { CuratedReel } from '../../lib/curated/reels';

const STYLE_ID = 'datariot-right-topics-css';
const RIGHT_TOPICS_CSS = `
[data-testid="right-topic-row"] {
    transition: background-color 160ms cubic-bezier(0.23, 1, 0.32, 1),
                border-color 160ms cubic-bezier(0.23, 1, 0.32, 1),
                transform 140ms cubic-bezier(0.23, 1, 0.32, 1);
}
[data-testid="right-topic-row"]:active { transform: scale(0.985); }
[data-testid="right-topic-icon"] {
    transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1);
}
[data-testid="right-topic-arrow"],
[data-testid="right-topic-cta-arrow"] {
    transition: transform 180ms cubic-bezier(0.23, 1, 0.32, 1), opacity 160ms ease;
}
[data-testid="right-topic-shuffle"] {
    transition: background-color 150ms ease, transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
}
[data-testid="right-topic-shuffle"]:active { transform: scale(0.92) rotate(-24deg); }
[data-testid="right-topic-cta"] {
    transition: background-color 160ms cubic-bezier(0.23, 1, 0.32, 1),
                transform 140ms cubic-bezier(0.23, 1, 0.32, 1);
}
[data-testid="right-topic-cta"]:active { transform: scale(0.985); }
@keyframes dr-topic-swap {
    from { opacity: 0.35; transform: translateY(4px); }
    to   { opacity: 1; transform: translateY(0); }
}
[data-testid="right-topic-preview-copy"] {
    animation: dr-topic-swap 190ms cubic-bezier(0.23, 1, 0.32, 1);
}
@media (hover: hover) and (pointer: fine) {
    [role="button"][data-testid="right-topic-row"]:hover,
    [role="button"][data-testid="right-topic-cta"]:hover,
    [role="button"][data-testid="right-topic-shuffle"]:hover,
    [role="button"][data-testid="right-topic-clear"]:hover,
    [role="link"][data-testid="right-topic-discover"]:hover {
        filter: none;
    }
    [data-testid="right-topic-row"]:hover [data-testid="right-topic-icon"] {
        transform: scale(1.08);
    }
    [data-testid="right-topic-row"]:hover [data-testid="right-topic-arrow"] {
        transform: translate3d(2px, -2px, 0);
    }
    [data-testid="right-topic-cta"]:hover [data-testid="right-topic-cta-arrow"] {
        transform: translateX(3px);
    }
    [data-testid="right-topic-discover"]:hover [data-testid="right-topic-discover-arrow"] {
        transform: translate3d(2px, -2px, 0);
    }
}
@media (prefers-reduced-motion: reduce) {
    [data-testid="right-topic-row"],
    [data-testid="right-topic-icon"],
    [data-testid="right-topic-arrow"],
    [data-testid="right-topic-shuffle"],
    [data-testid="right-topic-cta"],
    [data-testid="right-topic-cta-arrow"] {
        transition: opacity 140ms ease, background-color 140ms ease, border-color 140ms ease !important;
        transform: none !important;
    }
    [data-testid="right-topic-preview-copy"] {
        animation: dr-topic-fade 140ms ease !important;
    }
    @keyframes dr-topic-fade {
        from { opacity: 0.65; }
        to   { opacity: 1; }
    }
}
`;

export interface TopicShowcaseMeta {
    readonly name: 'Engineering' | 'Education' | 'AI';
    readonly icon: 'layers' | 'book-open' | 'cpu';
    readonly tagline: string;
}

export const RIGHT_PANEL_TOPICS: readonly TopicShowcaseMeta[] = [
    {
        name: 'Engineering',
        icon: 'layers',
        tagline: 'Systems, hardware & code',
    },
    {
        name: 'Education',
        icon: 'book-open',
        tagline: 'Science, history & craft',
    },
    {
        name: 'AI',
        icon: 'cpu',
        tagline: 'Models, vision & reasoning',
    },
] as const;

type TopicName = TopicShowcaseMeta['name'];

function isFeaturedTopic(value: string | null | undefined): value is TopicName {
    return value === 'Engineering' || value === 'Education' || value === 'AI';
}

export function formatClipDuration(seconds: number | null | undefined): string | null {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null;
    const total = Math.round(seconds);
    const mins = Math.floor(total / 60);
    const secs = String(total % 60).padStart(2, '0');
    return `${mins}:${secs}`;
}

export function groupReelsByFeaturedTopic(reels: readonly CuratedReel[]): Record<TopicName, CuratedReel[]> {
    const grouped: Record<TopicName, CuratedReel[]> = {
        Engineering: [],
        Education: [],
        AI: [],
    };
    for (const reel of reels) {
        if (isFeaturedTopic(reel.category)) {
            grouped[reel.category].push(reel);
        }
    }
    return grouped;
}

interface Props {
    activeCategory: string | null;
    onSelectCategory: (category: VideoCategory | null) => void;
    reels?: readonly CuratedReel[];
}

export function WebRightPanel({ activeCategory, onSelectCategory, reels = [] }: Props) {
    const p = usePalette();
    const router = useRouter();
    const accent = p.isDark ? '#BDD1F1' : '#3D5F8A';
    const tile = p.isDark ? '#253449' : '#E4EEFC';

    const [hoveredTopic, setHoveredTopic] = useState<TopicName | null>(null);
    const [focusedTopic, setFocusedTopic] = useState<TopicName | null>(null);
    const [inspected, setInspected] = useState<{ topic: TopicName; forCategory: string | null } | null>(null);
    const [clipOffsets, setClipOffsets] = useState<Record<TopicName, number>>({
        Engineering: 0,
        Education: 0,
        AI: 0,
    });

    useEffect(() => {
        if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
        const el = document.createElement('style');
        el.id = STYLE_ID;
        el.textContent = RIGHT_TOPICS_CSS;
        document.head.appendChild(el);
    }, []);

    const clipsByTopic = useMemo(() => groupReelsByFeaturedTopic(reels), [reels]);
    const totalFeaturedClips = clipsByTopic.Engineering.length + clipsByTopic.Education.length + clipsByTopic.AI.length;

    const fallbackPreview: TopicName = isFeaturedTopic(activeCategory) ? activeCategory : 'Engineering';
    const stickyPreview = inspected && inspected.forCategory === activeCategory ? inspected.topic : fallbackPreview;
    const previewName: TopicName = hoveredTopic ?? focusedTopic ?? stickyPreview;
    const previewMeta = RIGHT_PANEL_TOPICS.find(t => t.name === previewName) ?? RIGHT_PANEL_TOPICS[0];
    const previewClips = clipsByTopic[previewMeta.name];
    const clipIndex = previewClips.length > 0 ? clipOffsets[previewMeta.name] % previewClips.length : 0;
    const currentClip = previewClips[clipIndex];
    const previewDuration = formatClipDuration(currentClip?.duration_seconds);
    const previewCountLabel = `${previewClips.length} ${previewClips.length === 1 ? 'clip' : 'clips'}`;
    const isPreviewSelected = previewMeta.name === activeCategory;
    const previewCtaText = isPreviewSelected
        ? 'Active in feed'
        : previewClips.length > 0
            ? `Explore ${previewClips.length} ${previewMeta.name} ${previewClips.length === 1 ? 'clip' : 'clips'}`
            : `Explore ${previewMeta.name}`;

    const previewAccent = p.isDark ? '#D9E4FF' : '#25466D';
    const previewSoftAccent = p.isDark ? '#BDD1F1' : '#3D5F8A';
    const previewSurface = p.isDark ? '#1E2C40' : '#E6EFFC';
    const previewBorder = p.isDark ? 'rgba(189, 209, 241, 0.22)' : '#D4E1F2';
    const hasFeaturedFilter = isFeaturedTopic(activeCategory);

    const tileRestBg = p.isDark ? '#17202F' : '#EDF3FC';
    const tileRestBorder = p.isDark ? 'rgba(189, 209, 241, 0.10)' : 'rgba(61, 95, 138, 0.12)';
    const tileActiveBg = p.isDark ? '#253449' : '#DCE9FA';
    const tileActiveBorder = p.isDark ? 'rgba(217, 228, 255, 0.28)' : 'rgba(37, 70, 109, 0.24)';
    const rowSelectedBg = p.isDark ? '#162234' : '#EDF4FD';
    const rowSelectedBorder = p.isDark ? '#2E4360' : '#C4D7F0';

    const inspectTopic = (name: TopicName) => {
        setInspected({ topic: name, forCategory: activeCategory });
    };

    const cyclePreviewClip = () => {
        if (previewClips.length <= 1) return;
        setClipOffsets(prev => ({
            ...prev,
            [previewMeta.name]: (prev[previewMeta.name] + 1) % previewClips.length,
        }));
    };

    return (
        <View style={styles.panel}>
            <View style={[styles.assistant, { backgroundColor: p.card, borderColor: p.border }]}>
                <View style={styles.assistantBrand}>
                    <OrvelisMark size={22} color={p.text} coreColor={accent} />
                    <Text accessibilityRole="header" aria-level={2} style={[styles.assistantTitle, { color: p.text }]}>Orvelis AI</Text>
                </View>
                <Pressable accessibilityRole="link" accessibilityLabel={`Try asking Orvelis AI: ${FEATURED_PROMPT.question}`}
                    onPress={() => router.push({ pathname: '/ai', params: { starter: FEATURED_PROMPT.id } })}
                    style={({ hovered, pressed }) => [
                        styles.questionCard, { backgroundColor: hovered ? tile : p.cardHigh, borderColor: p.border },
                        pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.question, { color: p.text }]}>{FEATURED_PROMPT.question}</Text>
                    <View style={styles.assistantAction}>
                        <Text style={[styles.actionLabel, { color: accent }]}>Try this question</Text>
                        <Feather aria-hidden name="arrow-up-right" size={15} color={accent} />
                    </View>
                </Pressable>
            </View>

            <View style={styles.topics}>
                <View style={styles.topicsHeader}>
                    <Text accessibilityRole="header" aria-level={2} style={[styles.topicsTitle, { color: p.text }]}>Explore topics</Text>
                    {hasFeaturedFilter ? (
                        <Pressable
                            testID="right-topic-clear"
                            accessibilityRole="button"
                            accessibilityLabel={`Clear ${activeCategory} topic filter`}
                            onPress={() => onSelectCategory(null)}
                            style={({ pressed }) => [
                                styles.clearButton,
                                {
                                    backgroundColor: p.isDark ? 'rgba(217, 228, 255, 0.08)' : 'rgba(7, 8, 12, 0.05)',
                                    borderColor: p.border,
                                    opacity: pressed ? 0.7 : 1,
                                },
                            ]}
                        >
                            <Text style={[styles.clearText, { color: p.text }]}>Clear</Text>
                            <Feather aria-hidden name="x" size={11} color={p.sub} />
                        </Pressable>
                    ) : totalFeaturedClips > 0 ? (
                        <Text style={[styles.topicsTotal, { color: p.sub }]}>
                            {totalFeaturedClips} {totalFeaturedClips === 1 ? 'clip' : 'clips'}
                        </Text>
                    ) : null}
                </View>

                <View style={styles.topicList}>
                    {RIGHT_PANEL_TOPICS.map((topic, index) => {
                        const selected = topic.name === activeCategory;
                        const active = hoveredTopic === topic.name || focusedTopic === topic.name;
                        const prevTopic = index > 0 ? RIGHT_PANEL_TOPICS[index - 1] : null;
                        const prevEngaged = !!prevTopic && (
                            prevTopic.name === activeCategory ||
                            hoveredTopic === prevTopic.name ||
                            focusedTopic === prevTopic.name
                        );
                        const previewed = previewMeta.name === topic.name;
                        const engaged = selected || active;
                        const iconColor = engaged ? previewAccent : previewed ? previewSoftAccent : p.sub;
                        const clipCount = clipsByTopic[topic.name].length;

                        return (
                            <View
                                key={topic.name}
                                style={index > 0 ? [styles.rowDivider, { borderTopColor: engaged || prevEngaged ? 'transparent' : p.border }] : undefined}
                            >
                                <Pressable
                                    testID="right-topic-row"
                                    accessibilityRole="button"
                                    accessibilityLabel={`Explore ${topic.name}, ${clipCount} clips. ${topic.tagline}${selected ? '. Currently active, activate to clear filter' : ''}`}
                                    aria-pressed={selected}
                                    onPress={() => onSelectCategory(selected ? null : topic.name)}
                                    onHoverIn={() => {
                                        setHoveredTopic(topic.name);
                                        inspectTopic(topic.name);
                                    }}
                                    onHoverOut={() => setHoveredTopic(prev => (prev === topic.name ? null : prev))}
                                    onFocus={() => {
                                        setFocusedTopic(topic.name);
                                        inspectTopic(topic.name);
                                    }}
                                    onBlur={() => setFocusedTopic(prev => (prev === topic.name ? null : prev))}
                                    style={({ pressed }) => [
                                        styles.topic,
                                        {
                                            backgroundColor: selected
                                                ? rowSelectedBg
                                                : active
                                                    ? (p.isDark ? 'rgba(217, 228, 255, 0.055)' : 'rgba(61, 95, 138, 0.045)')
                                                    : previewed
                                                        ? (p.isDark ? 'rgba(217, 228, 255, 0.025)' : 'rgba(61, 95, 138, 0.02)')
                                                        : 'transparent',
                                            borderColor: selected ? rowSelectedBorder : active ? p.border : 'transparent',
                                            opacity: pressed ? 0.82 : 1,
                                        },
                                    ]}
                                >
                                    <View
                                        testID="right-topic-art"
                                        style={[
                                            styles.topicArt,
                                            {
                                                backgroundColor: engaged || previewed ? tileActiveBg : tileRestBg,
                                                borderColor: engaged || previewed ? tileActiveBorder : tileRestBorder,
                                            },
                                        ]}
                                    >
                                        <View testID="right-topic-icon">
                                            <Feather
                                                aria-hidden
                                                name={topic.icon}
                                                size={16}
                                                color={iconColor}
                                            />
                                        </View>
                                    </View>
                                    <View style={styles.topicCopy}>
                                        <Text
                                            numberOfLines={1}
                                            style={[
                                                styles.topicLabel,
                                                { color: selected ? previewAccent : p.text },
                                            ]}
                                        >
                                            {topic.name}
                                        </Text>
                                        <Text
                                            numberOfLines={1}
                                            style={[
                                                styles.topicTagline,
                                                { color: selected && !p.isDark ? '#325175' : p.sub },
                                            ]}
                                        >
                                            {topic.tagline}
                                        </Text>
                                    </View>
                                    <View style={styles.topicTrailing}>
                                        <Text
                                            style={[
                                                styles.topicCount,
                                                { color: engaged || previewed ? previewSoftAccent : p.faint },
                                            ]}
                                        >
                                            {clipCount}
                                        </Text>
                                        <View testID="right-topic-arrow">
                                            <Feather
                                                aria-hidden
                                                name={selected ? 'check' : 'arrow-up-right'}
                                                size={13}
                                                color={engaged ? previewAccent : p.faint}
                                            />
                                        </View>
                                    </View>
                                </Pressable>
                            </View>
                        );
                    })}
                </View>

                <View
                    testID="right-topic-preview"
                    style={[
                        styles.previewCard,
                        {
                            backgroundColor: p.card,
                            borderColor: previewBorder,
                        },
                    ]}
                >
                    <View style={styles.previewTop}>
                        <View style={styles.previewBadge}>
                            <View style={[styles.previewDot, { backgroundColor: previewSoftAccent }]} />
                            <Text numberOfLines={1} style={[styles.previewTopicText, { color: previewSoftAccent }]}>
                                {previewMeta.name}
                                {currentClip?.topic ? ` · ${currentClip.topic}` : ''}
                            </Text>
                        </View>
                        {previewClips.length > 1 && (
                            <Pressable
                                testID="right-topic-shuffle"
                                accessibilityRole="button"
                                accessibilityLabel={`Show another ${previewMeta.name} clip`}
                                hitSlop={8}
                                onPress={cyclePreviewClip}
                                style={({ pressed }) => [
                                    styles.shuffleButton,
                                    {
                                        backgroundColor: p.isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(7, 8, 12, 0.045)',
                                        opacity: pressed ? 0.7 : 1,
                                    },
                                ]}
                            >
                                <Feather aria-hidden name="refresh-cw" size={12} color={p.sub} />
                            </Pressable>
                        )}
                    </View>

                    <View key={`${previewMeta.name}-${clipIndex}`} testID="right-topic-preview-copy" style={styles.previewCopy}>
                        <Text numberOfLines={2} style={[styles.previewTitle, { color: p.text }]}>
                            {currentClip ? currentClip.title : previewMeta.tagline}
                        </Text>
                        <Text numberOfLines={1} style={[styles.previewMeta, { color: p.sub }]}>
                            {currentClip
                                ? [currentClip.creator, previewDuration].filter(Boolean).join(' · ')
                                : `${previewCountLabel} curated`}
                        </Text>
                    </View>

                    <Pressable
                        testID="right-topic-cta"
                        accessibilityRole="button"
                        accessibilityLabel={
                            isPreviewSelected
                                ? `Clear ${previewMeta.name} feed filter`
                                : `Filter feed by ${previewMeta.name}${previewClips.length > 0 ? `, ${previewCountLabel}` : ''}`
                        }
                        onPress={() => onSelectCategory(isPreviewSelected ? null : previewMeta.name)}
                        style={({ pressed }) => [
                            styles.previewCta,
                            {
                                backgroundColor: previewSurface,
                                opacity: pressed ? 0.78 : 1,
                            },
                        ]}
                    >
                        <Text numberOfLines={1} style={[styles.previewCtaLabel, { color: previewAccent }]}>
                            {previewCtaText}
                        </Text>
                        <View testID="right-topic-cta-arrow">
                            <Feather
                                aria-hidden
                                name={isPreviewSelected ? 'x' : 'arrow-right'}
                                size={13}
                                color={previewAccent}
                            />
                        </View>
                    </Pressable>
                </View>

                <Pressable
                    testID="right-topic-discover"
                    accessibilityRole="link"
                    accessibilityLabel="Go deeper with sourced articles in Insights"
                    onPress={() => router.push('/insights')}
                    style={({ pressed }) => [styles.discoverLink, { opacity: pressed ? 0.65 : 1 }]}
                >
                    <Text style={[styles.discoverLabel, { color: p.sub }]}>Sourced deep dives</Text>
                    <View style={styles.discoverTrailing}>
                        <Text style={[styles.discoverAction, { color: accent }]}>Insights</Text>
                        <View testID="right-topic-discover-arrow">
                            <Feather aria-hidden name="arrow-up-right" size={12} color={accent} />
                        </View>
                    </View>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    panel: { gap: 26 },
    assistant: { borderWidth: 1, borderRadius: 16, padding: 12, gap: 10 },
    assistantBrand: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 2 },
    assistantTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 17, letterSpacing: -0.25 },
    questionCard: { borderWidth: 1, borderRadius: 11, padding: 12, gap: 14 },
    question: { fontFamily: 'Outfit_600SemiBold', fontSize: 19, lineHeight: 22, letterSpacing: -0.4 },
    assistantAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
    actionLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    pressed: { opacity: 0.75 },

    topics: { gap: 10 },
    topicsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        paddingHorizontal: 3,
    },
    topicsTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 20, letterSpacing: -0.35 },
    topicsTotal: {
        fontFamily: 'SpaceGrotesk_500Medium',
        fontSize: 11,
        fontVariant: ['tabular-nums'],
    },
    clearButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 8,
        paddingVertical: 3,
        minHeight: 24,
    },
    clearText: { fontFamily: 'Inter_500Medium', fontSize: 11 },

    topicList: { gap: 3 },
    rowDivider: { borderTopWidth: StyleSheet.hairlineWidth },
    topic: {
        minHeight: 54,
        borderRadius: 12,
        borderWidth: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 8,
        paddingVertical: 8,
    },
    topicArt: {
        width: 34,
        height: 34,
        borderRadius: 10,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    topicCopy: { flex: 1, minWidth: 0, gap: 1 },
    topicLabel: { fontFamily: 'Outfit_600SemiBold', fontSize: 14, lineHeight: 18, letterSpacing: -0.2 },
    topicTagline: { fontFamily: 'Inter_400Regular', fontSize: 11.5, lineHeight: 15 },
    topicTrailing: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
    topicCount: {
        fontFamily: 'SpaceGrotesk_500Medium',
        fontSize: 11,
        fontVariant: ['tabular-nums'],
    },

    previewCard: {
        borderWidth: 1,
        borderRadius: 14,
        padding: 12,
        gap: 9,
    },
    previewTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
    },
    previewBadge: {
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    previewDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
    previewTopicText: { fontFamily: 'Inter_600SemiBold', fontSize: 11, lineHeight: 15, flexShrink: 1 },
    shuffleButton: {
        width: 26,
        height: 26,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    previewCopy: { gap: 3, minHeight: 56, justifyContent: 'center' },
    previewTitle: { fontFamily: 'Outfit_600SemiBold', fontSize: 14.5, lineHeight: 19, letterSpacing: -0.25 },
    previewMeta: { fontFamily: 'Inter_400Regular', fontSize: 11.5, lineHeight: 15 },
    previewCta: {
        minHeight: 34,
        borderRadius: 9,
        paddingHorizontal: 10,
        paddingVertical: 7,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 6,
    },
    previewCtaLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 12, flexShrink: 1 },

    discoverLink: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 5,
        minHeight: 30,
    },
    discoverLabel: { fontFamily: 'Inter_400Regular', fontSize: 11.5 },
    discoverTrailing: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    discoverAction: { fontFamily: 'Inter_600SemiBold', fontSize: 11.5 },
});
