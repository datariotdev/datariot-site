import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { TechIcon } from '@components/UI/TechIcon';
import { EVIDENCE_LABELS, INSIGHTS, type EvidenceLevel, type Insight, type InsightSource } from '@lib/insights';
import { ICE, INK, useInsightColors } from './insightTheme';

const LIFT = { boxShadow: '0 1px 2px rgba(7,8,12,0.05), 0 12px 32px rgba(7,8,12,0.07)' } as const;
const LEVELS: EvidenceLevel[] = ['established', 'hypothesis', 'opinion'];
const ANSWER: Record<EvidenceLevel, string> = { established: 'Fact', hypothesis: 'Hypothesis', opinion: 'Opinion' };

interface Round { level: EvidenceLevel; text: string; insight: Insight; source?: InsightSource }

/** Real claims from the articles, short enough to read at a glance, in a fixed shuffled order. */
const ROUNDS: Round[] = (() => {
    const pool: Round[] = [];
    for (const insight of INSIGHTS) {
        for (const block of insight.body) {
            if (block.kind !== 'claim' || block.text.length > 190) continue;
            const source = insight.sources.find(item => item.id === block.cite?.[0]);
            pool.push({ level: block.level, text: block.text, insight, source });
        }
    }
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool;
})();

export function InsightQuiz({ wide }: { wide: boolean }) {
    const c = useInsightColors();
    const router = useRouter();
    const [index, setIndex] = useState(0);
    const [picked, setPicked] = useState<EvidenceLevel | null>(null);
    const [score, setScore] = useState({ right: 0, played: 0 });
    const round = ROUNDS[index % ROUNDS.length];
    if (!round) return null;

    // A white sheet on the light page, graphite on the dark one; the logo's ice marks the answer.
    const onInk = INK;
    const t = c.isDark
        ? { surface: '#111318', text: '#FFFFFF', muted: 'rgba(255,255,255,0.6)', chip: 'rgba(255,255,255,0.08)', chipHover: 'rgba(255,255,255,0.16)', mark: ICE, highlight: 'rgba(217,228,255,0.2)' }
        : { surface: '#FFFFFF', text: INK, muted: 'rgba(7,8,12,0.55)', chip: 'rgba(7,8,12,0.05)', chipHover: 'rgba(7,8,12,0.09)', mark: INK, highlight: ICE };
    const ice = ICE;
    const answered = picked !== null;
    const right = picked === round.level;

    const pick = (level: EvidenceLevel) => {
        if (answered) return;
        setPicked(level);
        setScore(s => ({ right: s.right + (level === round.level ? 1 : 0), played: s.played + 1 }));
    };
    const next = () => {
        setPicked(null);
        setIndex(i => i + 1);
    };

    return (
        <View style={[styles.band, wide && styles.bandWide, { backgroundColor: t.surface }, !c.isDark && LIFT]}>
            <View style={[styles.intro, wide && styles.introWide]}>
                <Text accessibilityRole="header" aria-level={2} style={[styles.title, wide && styles.titleWide, { color: t.text }]}>
                    Fact, hypothesis{'\n'}or opinion?
                </Text>
                <Text style={[styles.lede, { color: t.muted }]}>
                    Every sentence in Insights is labelled by how sure the science is. Here’s one from our articles — guess its label.
                </Text>
                {score.played > 0 && (
                    <Text style={[styles.score, { color: t.text }]}>
                        {score.right} of {score.played} right
                    </Text>
                )}
            </View>

            <View style={[styles.play, wide && styles.playWide]}>
                <Text style={[styles.quote, wide && styles.quoteWide, { color: t.text }]} accessibilityLiveRegion="polite">
                    <Text style={{ color: answered ? t.mark : t.muted }}>“</Text>
                    <Text style={answered ? { backgroundColor: t.highlight } : undefined}>{round.text}</Text>
                    <Text style={{ color: answered ? t.mark : t.muted }}>”</Text>
                </Text>
                <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/insights/[slug]', params: { slug: round.insight.slug } })}
                    style={({ pressed }) => [styles.fromRow, pressed && styles.pressed]}>
                    <Text numberOfLines={1} style={[styles.from, { color: t.muted }]}>
                        from <Text style={[styles.fromTitle, { color: t.text }]}>{round.insight.title}</Text>
                    </Text>
                </Pressable>

                <View style={styles.answers}>
                    {LEVELS.map(level => {
                        const isAnswer = answered && level === round.level;
                        const isWrongPick = answered && level === picked && !right;
                        return (
                            <Pressable key={level} accessibilityRole="button" accessibilityState={{ disabled: answered, selected: level === picked }}
                                onPress={() => pick(level)}
                                style={({ hovered, pressed }: any) => [
                                    styles.answer,
                                    { backgroundColor: !answered && (hovered || pressed) ? t.chipHover : t.chip },
                                    isAnswer && { backgroundColor: ice },
                                    answered && !isAnswer && !isWrongPick && styles.faded,
                                ]}>
                                {isAnswer && <TechIcon name="check" size={16} color={onInk} strokeWidth={2} />}
                                {isWrongPick && <TechIcon name="close" size={14} color={t.muted} strokeWidth={1.8} />}
                                <Text style={[
                                    styles.answerLabel,
                                    { color: isAnswer ? onInk : t.text },
                                    isWrongPick && { color: t.muted, textDecorationLine: 'line-through' },
                                ]}>{ANSWER[level]}</Text>
                            </Pressable>
                        );
                    })}
                </View>

                {answered && (
                    <View style={styles.reveal}>
                        <Text style={[styles.verdict, { color: t.text }]}>
                            {right ? 'Right. ' : 'Not quite. '}
                            <Text style={{ color: t.mark }}>{EVIDENCE_LABELS[round.level].label}</Text>
                            <Text style={{ color: t.muted }}> — {EVIDENCE_LABELS[round.level].description}</Text>
                        </Text>
                        {round.source && (
                            <Text style={[styles.cite, { color: t.muted }]}>
                                {round.source.authors.split(',')[0]}{round.source.authors.includes(',') ? ' et al.' : ''}, {round.source.year} · {round.source.venue.replace(/\s[\d(].*$/, '')}
                            </Text>
                        )}
                        <Pressable accessibilityRole="button" onPress={next}
                            style={({ pressed }) => [styles.next, { backgroundColor: ice }, pressed && styles.pressed]}>
                            <Text style={[styles.nextLabel, { color: onInk }]}>Next sentence</Text>
                            <TechIcon name="go" size={16} color={onInk} strokeWidth={1.8} />
                        </Pressable>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    pressed: { opacity: 0.8 },
    faded: { opacity: 0.35 },
    band: { marginHorizontal: 16, borderRadius: 26, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 24, gap: 24 },
    bandWide: { borderRadius: 28, flexDirection: 'row', paddingHorizontal: 36, paddingVertical: 38, gap: 44 },
    intro: { gap: 10 },
    introWide: { width: 310 },
    title: { fontFamily: 'Outfit_700Bold', fontSize: 34, lineHeight: 36, letterSpacing: -1.3 },
    titleWide: { fontSize: 36, lineHeight: 39, letterSpacing: -1.4 },
    lede: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, maxWidth: 420 },
    score: { fontFamily: 'Outfit_600SemiBold', fontSize: 16, marginTop: 4 },
    play: { gap: 14 },
    playWide: { flex: 1, minWidth: 0 },
    quote: { fontFamily: 'Outfit_500Medium', fontSize: 23, lineHeight: 31, letterSpacing: -0.4 },
    quoteWide: { fontSize: 28, lineHeight: 37, letterSpacing: -0.6 },
    fromRow: { alignSelf: 'flex-start', maxWidth: '100%' },
    from: { fontFamily: 'Inter_400Regular', fontSize: 13 },
    fromTitle: { fontFamily: 'Inter_500Medium', textDecorationLine: 'underline' },
    answers: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
    answer: { flexGrow: 1, flexBasis: 90, minHeight: 50, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14 },
    answerLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    reveal: { gap: 10, marginTop: 4 },
    verdict: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 21 },
    cite: { fontFamily: 'Inter_400Regular', fontSize: 12.5, lineHeight: 18, fontStyle: 'italic' },
    next: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 18, minHeight: 42, marginTop: 4 },
    nextLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13.5 },
});
