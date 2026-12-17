import React, { useEffect, type ReactNode } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { CATEGORY_LABELS, INSIGHTS } from '../../lib/insights';
import { COVER_GRADIENTS } from '../Insights/insightTheme';
import { Feather, Ionicons } from '@expo/vector-icons';
import type { SharedValue } from 'react-native-reanimated';
import { OrvelisMark } from '../UI/OrvelisMark';

const ICE = '#7DA5D9';
const TOOL_GRADIENTS: [string, string][] = [['#2B4C8C', '#14213F'], ['#5B3A8E', '#221338'], ['#17616A', '#0B2A30'], ['#8A4B22', '#33190A']];
const TOOLS = [
  { title: 'Make it make sense', icon: 'layers', hint: 'A clear explanation. A real-world example.',
    example: 'How does an AI actually learn?',
    prompt: 'Explain how an AI learns in simple terms. Use one everyday example, then ask me a question to check my understanding.' },
  { title: 'Question a claim', icon: 'shield', hint: 'Look for evidence and missing context.',
    example: 'Does more data always mean better AI?',
    prompt: 'Examine this claim: “More data always makes an AI better.” Separate facts from assumptions, explain what evidence is needed, and point out the missing context.' },
  { title: 'See another side', icon: 'git-branch', hint: 'Compare arguments without the noise.',
    example: 'Should AI be used in classrooms?',
    prompt: 'Compare the strongest arguments for and against using AI in classrooms. Include the trade-offs and what evidence would change each view.' },
  { title: 'Turn an idea into a clip', icon: 'film', hint: 'Find a hook and shape your video reply.',
    example: 'Script a 30-second Bluetooth explainer',
    prompt: 'Help me outline a 30-second Datariot video explaining how Bluetooth works. Give me a clear hook, three talking points, and a question for viewers. Keep it accurate and easy to follow.' },
] as const;

function palette(dark: boolean) {
  return {
    ink: dark ? '#F2F5FA' : '#17202B', muted: dark ? '#B3C1D4' : '#5D6E85',
    surface: dark ? '#34465F' : '#FFFFFF', border: dark ? '#45597A' : '#C9D9EE',
    wash: dark ? '#33455E' : '#EEF4FC', accent: dark ? '#C3D8F5' : '#3E6496',
  };
}

/** The same guide is available from inside a conversation. */
export function OrvelisGuide({ dark }: { dark: boolean }) {
  const c = palette(dark);
  const steps = [
    ['Bring a question', 'Type what made you curious, or choose an example to edit.'],
    ['Give it some context', 'Add the claim, your goal, or what you already know. For video analysis, open Orvelis on the clip itself.'],
    ['Keep the thought going', 'Ask for an example, a simpler explanation, or a different perspective. You can also ask it to quiz you.'],
  ];
  return (
    <View style={styles.guideBody}>
      {steps.map(([title, description], index) => (
        <View key={title} style={styles.guideStep}>
          <View style={[styles.stepNumber, { backgroundColor: c.wash }]}><Text style={[styles.stepNumberText, { color: c.accent }]}>{index + 1}</Text></View>
          <View style={styles.stepCopy}>
            <Text style={[styles.stepTitle, { color: c.ink }]}>{title}</Text>
            <Text style={[styles.stepDescription, { color: c.muted }]}>{description}</Text>
          </View>
        </View>
      ))}
      <View style={[styles.thinkTip, { backgroundColor: c.wash }]}>
        <Feather name="sliders" size={16} color={c.accent} />
        <Text style={[styles.tipText, { color: c.muted }]}><Text style={{ color: c.ink, fontWeight: '600' }}>Deep Think</Text> asks Orvelis to examine the reasoning and trade-offs more carefully.</Text>
      </View>
    </View>
  );
}

type Props = {
  dark: boolean; compact: boolean; composer: ReactNode; arrival: SharedValue<number>;
  onChoosePrompt: (prompt: string) => void; onExploreFeed: () => void; onShowGuide: () => void;
};

const BLOBS = [
  { color: '#7DA5D9', size: 240, x: -70, y: -20, dx: 26, dy: 18 },
  { color: '#8E7CF0', size: 210, x: 100, y: 0, dx: -22, dy: 24 },
  { color: '#4FC3C9', size: 180, x: 20, y: 70, dx: 18, dy: -20 },
];

function Aurora({ dark }: { dark: boolean }) {
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }), -1, true);
  }, [drift]);
  return (
    <View pointerEvents="none" style={styles.aurora}>
      {BLOBS.map((b, i) => <Blob key={i} blob={b} drift={drift} opacity={dark ? 0.34 : 0.28} />)}
    </View>
  );
}

function Blob({ blob, drift, opacity }: { blob: typeof BLOBS[number]; drift: ReturnType<typeof useSharedValue<number>>; opacity: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: blob.x + blob.dx * drift.value }, { translateY: blob.y + blob.dy * drift.value }] }));
  return <Animated.View style={[styles.blob, { width: blob.size, height: blob.size, borderRadius: blob.size / 2, backgroundColor: blob.color, opacity,
    marginLeft: -blob.size / 2, marginTop: -blob.size / 2 }, Platform.OS === 'web' ? ({ filter: 'blur(48px)' } as object) : styles.blobNative, style]} />;
}

function LiveDot() {
  const pulse = useSharedValue(0);
  useEffect(() => { pulse.value = withRepeat(withTiming(1, { duration: 1600, reduceMotion: ReduceMotion.System }), -1, false); }, [pulse]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 1.6 }] }));
  return <View style={styles.dotWrap}><Animated.View style={[styles.dotRing, ring]} /><View style={styles.dot} /></View>;
}

/** Examples fill an editable draft. Only Send starts a request. */
export function OrvelisWelcome({ dark, compact, composer, arrival, onChoosePrompt, onExploreFeed, onShowGuide }: Props) {
  const router = useRouter();
  const c = palette(dark);
  const glass = dark ? 'rgba(52,70,95,0.78)' : 'rgba(255,255,255,0.78)';
  return (
    <View style={styles.container}>
      <View style={[styles.hero, compact && styles.heroCompact]}>
        {!compact && <Aurora dark={dark} />}
        {!compact && (
          <View style={[styles.live, { backgroundColor: glass, borderColor: dark ? 'rgba(255,255,255,0.08)' : 'rgba(23,32,43,0.06)' }]}>
            <LiveDot /><Text style={[styles.liveText, { color: c.ink }]}>Orvelis is ready</Text>
          </View>
        )}
        {!compact && (
          <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none" style={[styles.mark, { backgroundColor: glass }]}>
            <OrvelisMark size={44} color={c.ink} coreColor={ICE} pressProgress={arrival} />
          </View>
        )}
        <Text accessibilityRole="header" style={[styles.title, { color: c.ink }, compact && styles.titleCompact]}>
          Ask anything{compact ? ' ' : '\n'}you <Text style={{ color: dark ? '#9CC0F2' : '#3F6CB0' }}>watch.</Text>
        </Text>
        {!compact && <Text style={[styles.subtitle, { color: c.muted }]}>Explanations, evidence and other sides — in seconds.</Text>}
      </View>
      {composer}
      {!compact && <>
        <View style={styles.listHead}>
          <Text style={[styles.listLabel, { color: c.ink }]}>Start with</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="How Orvelis works" onPress={onShowGuide} hitSlop={8}
            style={({ pressed }) => [styles.howLink, pressed && { opacity: .55 }]}>
            <Text style={[styles.howText, { color: c.muted }]}>How it works</Text>
            <Feather name="chevron-right" size={13} color={c.muted} />
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cards}>
          {TOOLS.map((tool, index) => (
            <Pressable key={tool.title} accessibilityRole="button" accessibilityLabel={tool.title + '. Try: ' + tool.example}
              accessibilityHint="Adds an editable example to your message" onPress={() => onChoosePrompt(tool.prompt)}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
              <LinearGradient colors={TOOL_GRADIENTS[index]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              <View style={styles.cardShine} />
              <View style={styles.cardIcon}><Feather name={tool.icon} size={16} color="#FFFFFF" /></View>
              <Text style={styles.cardExample}>{tool.example}</Text>
              <View style={styles.cardFoot}>
                <Text style={styles.cardTitle}>{tool.title}</Text>
                <Feather name="arrow-up-right" size={15} color="rgba(255,255,255,0.8)" />
              </View>
            </Pressable>
          ))}
        </ScrollView>
        <View style={styles.listHead}>
          <Text style={[styles.listLabel, { color: c.ink }]}>Go deeper with Insights</Text>
        </View>
        <View style={styles.deeper}>
          {INSIGHTS.slice(0, 3).map(item => (
            <Pressable key={item.slug} accessibilityRole="button" accessibilityLabel={`Discuss ${item.title} with Orvelis`}
              onPress={() => router.push({ pathname: '/ai', params: { insight: item.slug } })}
              style={({ pressed }) => [styles.deepRow, { backgroundColor: glass, borderColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(23,32,43,0.06)' }, pressed && { opacity: .7 }]}>
              <LinearGradient colors={COVER_GRADIENTS[item.category]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.deepThumb}>
                <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={22} color="rgba(232,240,252,0.92)" />
              </LinearGradient>
              <View style={styles.deepCopy}>
                <Text numberOfLines={1} style={[styles.deepTitle, { color: c.ink }]}>{item.title}</Text>
                <Text numberOfLines={1} style={[styles.deepMeta, { color: c.muted }]}>{CATEGORY_LABELS[item.category]} · {item.sources.length} sources</Text>
              </View>
              <OrvelisMark size={18} color={c.accent} coreColor={ICE} />
            </Pressable>
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={onExploreFeed} style={({ pressed }) => [styles.clipLink, pressed && { opacity: .7 }]}>
          <LinearGradient colors={dark ? ['#3A4D6A', '#2E3D56'] : ['#FFFFFF', '#F1F0FD']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          <Feather name="play-circle" size={18} color={c.accent} />
          <Text style={[styles.clipText, { color: c.muted }]}>Watching a clip? <Text style={{ color: c.ink, fontFamily: 'Inter_600SemiBold' }}>Ask Orvelis right on it</Text></Text>
          <Feather name="arrow-right" size={15} color={c.ink} />
        </Pressable>
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 680, alignSelf: 'center' },
  hero: { alignItems: 'center', paddingTop: 22, paddingBottom: 24 },
  heroCompact: { paddingTop: 6, paddingBottom: 14 },
  aurora: { position: 'absolute', left: '50%', top: 170, width: 0, height: 0 },
  blob: { position: 'absolute' },
  blobNative: { opacity: 0.18 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, marginBottom: 22 },
  liveText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  dotWrap: { width: 8, height: 8, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#34D399' },
  dotRing: { position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: '#34D399' },
  mark: { width: 78, height: 78, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 20,
    shadowColor: '#7DA5D9', shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
  title: { fontSize: 40, lineHeight: 43, fontFamily: 'Outfit_600SemiBold', letterSpacing: -1.6, textAlign: 'center' },
  titleCompact: { fontSize: 24, lineHeight: 28, letterSpacing: -.6 },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 12, textAlign: 'center', maxWidth: 320 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 10 },
  listLabel: { fontSize: 16, fontFamily: 'Outfit_600SemiBold', letterSpacing: -.2 },
  howLink: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  howText: { fontSize: 12 },
  bleed: { marginHorizontal: -22 },
  cards: { gap: 10, paddingHorizontal: 22 },
  card: { width: 196, height: 150, borderRadius: 22, overflow: 'hidden', padding: 15, justifyContent: 'space-between' },
  cardPressed: { transform: [{ scale: 0.97 }] },
  cardShine: { position: 'absolute', top: -60, right: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.10)' },
  cardIcon: { width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' },
  cardExample: { color: '#FFFFFF', fontSize: 15, lineHeight: 19, fontFamily: 'Outfit_600SemiBold', letterSpacing: -.2 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { color: 'rgba(255,255,255,0.72)', fontSize: 11, fontFamily: 'Inter_500Medium' },
  deeper: { gap: 8 },
  deepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, paddingRight: 14, borderRadius: 18, borderWidth: 1 },
  deepThumb: { width: 52, height: 52, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  deepCopy: { flex: 1, minWidth: 0, gap: 3 },
  deepTitle: { fontSize: 14, fontFamily: 'Outfit_600SemiBold', letterSpacing: -.2 },
  deepMeta: { fontSize: 12 },
  clipLink: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 18, overflow: 'hidden' },
  clipText: { flex: 1, fontSize: 13, lineHeight: 18 },
  // Guide (shown in the modal)
  guideBody: { gap: 18, paddingTop: 5, paddingBottom: 12 }, guideStep: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNumber: { width: 27, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' }, stepCopy: { flex: 1, gap: 4 },
  stepTitle: { fontSize: 13, fontFamily: 'Inter_500Medium', lineHeight: 20 }, stepDescription: { fontSize: 12, lineHeight: 19 },
  thinkTip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, marginTop: 1 },
  tipText: { flex: 1, fontSize: 12, lineHeight: 19 },
});
