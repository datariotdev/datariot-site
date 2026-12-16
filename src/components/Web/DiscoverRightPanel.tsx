import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather, Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { OrvelisMark } from '../UI/OrvelisMark';
import { usePalette } from '../../design-system/palette';
import { FEATURED_PROMPT } from '../../lib/ai/featuredPrompt';
import { openDiscordFeedback } from './WebDiscordFloatingButton';
import type { RecommendedUser } from '../../lib/supabase/hooks/useRecommendedUsers';
import { useAuth } from '../../lib/supabase/hooks/useAuth';

interface TopicItem {
    title: string;
    description: string;
    icon: string;
}

interface DiscoverRightPanelProps {
    activeTopic: string | null;
    onSelectTopic: (topic: any) => void;
    creators?: RecommendedUser[];
    topics?: TopicItem[];
    /** Heading over the topic list; the debate page called them hubs. */
    topicsTitle?: string;
}

const DEFAULT_TOPICS: TopicItem[] = [
    { title: 'The Resource Crisis', description: 'Scarcity, energy & ethics', icon: 'earth-outline' },
    { title: 'Life on Mars', description: 'Starting over on a new world', icon: 'planet-outline' },
    { title: 'The Future of Money', description: 'Bitcoin, banks & crypto', icon: 'logo-bitcoin' },
    { title: 'Artificial intelligence', description: 'Models, ethics & alignment', icon: 'hardware-chip-outline' },
    { title: 'The future of work', description: 'Automation, skills & jobs', icon: 'briefcase-outline' },
];

export function DiscoverRightPanel({
    activeTopic,
    onSelectTopic,
    creators = [],
    topics = DEFAULT_TOPICS,
    topicsTitle = 'Trending Hubs',
}: DiscoverRightPanelProps) {
    const p = usePalette();
    const router = useRouter();
    const { user } = useAuth();
    const accent = p.isDark ? '#BDD1F1' : '#3D5F8A';
    const tile = p.isDark ? '#253449' : '#E4EEFC';
    const cardBg = p.card;
    const borderColor = p.border;

    return (
        <View style={styles.panel}>
            {/* Orvelis AI Dialectic Assistant */}
            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                <View style={styles.brandRow}>
                    <OrvelisMark size={20} color={p.text} coreColor={accent} />
                    <Text accessibilityRole="header" aria-level={2} style={[styles.cardHeader, { color: p.text }]}>
                        Orvelis AI
                    </Text>
                    <View style={[styles.liveTag, { backgroundColor: p.isDark ? 'rgba(56, 189, 248, 0.15)' : 'rgba(2, 132, 199, 0.12)' }]}>
                        <View style={[styles.pulseDot, { backgroundColor: p.isDark ? '#38BDF8' : '#0284C7' }]} />
                        <Text style={[styles.liveTagText, { color: p.isDark ? '#38BDF8' : '#0284C7' }]}>ASSIST</Text>
                    </View>
                </View>

                <Pressable
                    accessibilityRole="link"
                    accessibilityLabel={`Try asking Orvelis AI: ${FEATURED_PROMPT.question}`}
                    onPress={() => router.push({ pathname: '/ai', params: { starter: FEATURED_PROMPT.id } })}
                    style={({ hovered, pressed }) => [
                        styles.questionCard,
                        {
                            backgroundColor: hovered ? tile : p.cardHigh,
                            borderColor,
                            opacity: pressed ? 0.75 : 1,
                        },
                    ]}
                >
                    <Text style={[styles.questionText, { color: p.text }]}>
                        {FEATURED_PROMPT.question}
                    </Text>
                    <View style={styles.actionRow}>
                        <Text style={[styles.actionLabel, { color: accent }]}>Analyze with Orvelis</Text>
                        <Feather name="arrow-up-right" size={14} color={accent} />
                    </View>
                </Pressable>
            </View>

            {/* Trending Debate Hubs */}
            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                <View style={styles.brandRow}>
                    <Ionicons name="flame-outline" size={18} color={accent} />
                    <Text accessibilityRole="header" aria-level={2} style={[styles.cardHeader, { color: p.text }]}>
                        {topicsTitle}
                    </Text>
                </View>

                <View style={styles.topicList}>
                    {topics.map(t => {
                        const isSelected = activeTopic === t.title;
                        return (
                            <Pressable
                                key={t.title}
                                accessibilityRole="button"
                                accessibilityLabel={`Explore topic ${t.title}`}
                                onPress={() => onSelectTopic(t)}
                                style={({ hovered, pressed }) => [
                                    styles.topicItem,
                                    {
                                        backgroundColor: isSelected
                                            ? tile
                                            : hovered
                                                ? p.isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(7, 8, 12, 0.04)'
                                                : 'transparent',
                                        borderColor: isSelected
                                            ? accent
                                            : 'transparent',
                                        opacity: pressed ? 0.75 : 1,
                                    },
                                ]}
                            >
                                <View style={[styles.topicIconBox, { backgroundColor: isSelected ? accent : tile }]}>
                                    <Ionicons
                                        name={t.icon as any}
                                        size={15}
                                        color={isSelected ? (p.isDark ? '#0F172A' : '#FFFFFF') : accent}
                                    />
                                </View>
                                <View style={styles.topicCopy}>
                                    <Text
                                        style={[
                                            styles.topicTitle,
                                            {
                                                color: isSelected ? (p.isDark ? '#D9E4FF' : '#07080C') : p.text,
                                                fontFamily: isSelected ? p.fonts.semibold : p.fonts.medium,
                                            },
                                        ]}
                                    >
                                        {t.title}
                                    </Text>
                                    <Text style={[styles.topicSub, { color: p.sub }]}>
                                        {t.description}
                                    </Text>
                                </View>
                                <Feather
                                    name={isSelected ? 'check' : 'arrow-up-right'}
                                    size={13}
                                    color={isSelected ? accent : p.faint}
                                />
                            </Pressable>
                        );
                    })}
                </View>
            </View>

            {/* Recommended Thinkers / Creators */}
            {creators.length > 0 && (
                <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                    <View style={styles.brandRow}>
                        <Ionicons name="people-outline" size={18} color={accent} />
                        <Text accessibilityRole="header" aria-level={2} style={[styles.cardHeader, { color: p.text }]}>
                            Debate Thinkers
                        </Text>
                    </View>

                    <View style={styles.creatorList}>
                        {creators.slice(0, 4).map(creator => (
                            <Pressable
                                key={creator.id}
                                accessibilityRole="button"
                                accessibilityLabel={`View @${creator.username}`}
                                onPress={() => router.push({ pathname: '/user/[id]', params: { id: creator.id } })}
                                style={({ hovered, pressed }) => [
                                    styles.creatorRow,
                                    {
                                        backgroundColor: hovered
                                            ? p.isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(7, 8, 12, 0.04)'
                                            : 'transparent',
                                        opacity: pressed ? 0.75 : 1,
                                    },
                                ]}
                            >
                                <View style={[styles.creatorAvatarBox, { backgroundColor: tile }]}>
                                    {creator.avatarUrl ? (
                                        <Image source={{ uri: creator.avatarUrl }} style={styles.creatorAvatar} />
                                    ) : (
                                        <Text style={[styles.creatorInitial, { color: accent }]}>
                                            {creator.displayName.charAt(0).toUpperCase()}
                                        </Text>
                                    )}
                                </View>
                                <View style={styles.creatorCopy}>
                                    <Text style={[styles.creatorName, { color: p.text }]}>
                                        {creator.displayName}
                                    </Text>
                                    <Text style={[styles.creatorHandle, { color: p.sub }]}>
                                        @{creator.username}
                                    </Text>
                                </View>
                                <Feather name="arrow-up-right" size={13} color={p.faint} />
                            </Pressable>
                        ))}
                    </View>
                </View>
            )}

            {/* Community & Feedback */}
            <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
                <View style={styles.brandRow}>
                    <View style={[styles.discordBadge, { backgroundColor: tile }]}>
                        <FontAwesome5 name="discord" size={13} color={accent} />
                    </View>
                    <Text accessibilityRole="header" aria-level={2} style={[styles.cardHeader, { color: p.text }]}>
                        Community
                    </Text>
                </View>

                <Pressable
                    accessibilityRole="link"
                    accessibilityLabel="Join Discord debate community"
                    onPress={openDiscordFeedback}
                    style={({ hovered, pressed }) => [
                        styles.questionCard,
                        {
                            backgroundColor: hovered ? tile : p.cardHigh,
                            borderColor,
                            opacity: pressed ? 0.75 : 1,
                        },
                    ]}
                >
                    <Text style={[styles.feedbackTitle, { color: p.text }]}>
                        Join the live debate circle
                    </Text>
                    <Text style={[styles.feedbackSub, { color: p.sub }]}>
                        Discuss ideas, report bugs, and vote on upcoming features with our core team.
                    </Text>
                    <View style={styles.actionRow}>
                        <Text style={[styles.actionLabel, { color: accent }]}>Open Discord</Text>
                        <Feather name="arrow-up-right" size={14} color={accent} />
                    </View>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    panel: {
        gap: 10,
    },
    card: {
        borderWidth: 1,
        borderRadius: 16,
        padding: 12,
        gap: 8,
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    cardHeader: {
        minWidth: 0,
        flexShrink: 1,
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 16,
        letterSpacing: -0.2,
    },
    liveTag: {
        marginLeft: 'auto',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 5,
        paddingVertical: 1.5,
        borderRadius: 4,
    },
    pulseDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
    },
    liveTagText: {
        fontSize: 8.5,
        fontFamily: 'SpaceGrotesk_500Medium',
        letterSpacing: 0.5,
        fontWeight: '700',
    },
    questionCard: {
        borderWidth: 1,
        borderRadius: 12,
        padding: 12,
        gap: 8,
    },
    questionText: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 15,
        lineHeight: 19,
        letterSpacing: -0.25,
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 4,
    },
    actionLabel: {
        minWidth: 0,
        flexShrink: 1,
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
    },
    topicList: {
        gap: 2,
    },
    topicItem: {
        minHeight: 36,
        borderRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderWidth: 1,
    },
    topicIconBox: {
        flexShrink: 0,
        width: 28,
        height: 28,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
    },
    topicCopy: {
        flex: 1,
        minWidth: 0,
        gap: 1,
    },
    topicTitle: {
        fontSize: 12.5,
        letterSpacing: -0.1,
    },
    topicSub: {
        fontSize: 10,
        lineHeight: 13,
    },
    creatorList: {
        gap: 2,
    },
    creatorRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        minHeight: 36,
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 3,
    },
    creatorAvatarBox: {
        flexShrink: 0,
        width: 30,
        height: 30,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
    },
    creatorAvatar: {
        width: '100%',
        height: '100%',
    },
    creatorInitial: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 13,
    },
    creatorCopy: {
        flex: 1,
        minWidth: 0,
    },
    creatorName: {
        fontFamily: 'Inter_600SemiBold',
        fontSize: 12,
        letterSpacing: -0.1,
    },
    creatorHandle: {
        fontFamily: 'Inter_400Regular',
        fontSize: 10.5,
    },
    discordBadge: {
        width: 22,
        height: 22,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
    },
    feedbackTitle: {
        fontFamily: 'Outfit_600SemiBold',
        fontSize: 14,
        lineHeight: 18,
        letterSpacing: -0.2,
    },
    feedbackSub: {
        fontFamily: 'Inter_400Regular',
        fontSize: 11.5,
        lineHeight: 16,
    },
});

