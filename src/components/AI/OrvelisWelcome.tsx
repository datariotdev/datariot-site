import React, { useState, type ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { SharedValue } from 'react-native-reanimated';
import { OrvelisMark } from '../UI/OrvelisMark';

const ICE = '#7DA5D9';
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
    ink: dark ? '#F2F5FA' : '#17202B', muted: dark ? '#A5B1C2' : '#6B798B',
    surface: dark ? '#1B212B' : '#FFFFFF', border: dark ? '#303D4E' : '#E5EBF3',
    wash: dark ? '#202E40' : '#EDF3FB', accent: dark ? '#AAC8EF' : '#4B709F',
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

/** Examples fill an editable draft. Only Send starts a request. */
export function OrvelisWelcome({ dark, compact, composer, arrival, onChoosePrompt, onExploreFeed, onShowGuide }: Props) {
  const [hovered, setHovered] = useState<string | null>(null);
  const c = palette(dark);
  const hairline = dark ? '#262E3A' : '#E8EDF3';
  return (
    <View style={styles.container}>
      <View style={[styles.hero, compact && styles.heroCompact]}>
        {!compact && (
          <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none" style={styles.mark}>
            <View style={[styles.halo, { backgroundColor: dark ? 'rgba(125,165,217,0.10)' : 'rgba(125,165,217,0.14)' }]} />
            <OrvelisMark size={46} color={c.ink} coreColor={ICE} pressProgress={arrival} />
          </View>
        )}
        <Text accessibilityRole="header" style={[styles.title, { color: c.ink }, compact && styles.titleCompact]}>What made you curious?</Text>
        {!compact && <Text style={[styles.subtitle, { color: c.muted }]}>Unpack a topic, question a claim or shape your next clip.</Text>}
      </View>
      {composer}
      {!compact && <>
        <View style={styles.listHead}>
          <Text style={[styles.listLabel, { color: c.muted }]}>Try asking</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="How Orvelis works" onPress={onShowGuide} hitSlop={8}
            style={({ pressed }) => [styles.howLink, pressed && { opacity: .55 }]}>
            <Text style={[styles.howText, { color: c.muted }]}>How it works</Text>
            <Feather name="chevron-right" size={13} color={c.muted} />
          </Pressable>
        </View>
        <View style={[styles.list, { borderColor: hairline }]}>
          {TOOLS.map((tool, index) => {
            const active = hovered === tool.title;
            return (
              <Pressable key={tool.title} accessibilityRole="button" accessibilityLabel={tool.title + '. Try: ' + tool.example}
                accessibilityHint="Adds an editable example to your message"
                onHoverIn={() => setHovered(tool.title)} onHoverOut={() => setHovered(null)}
                onPress={() => onChoosePrompt(tool.prompt)}
                style={({ pressed }) => [styles.row, index > 0 && [styles.rowDivider, { borderColor: hairline }],
                  (active || pressed) && { backgroundColor: c.wash }]}>
                <View style={[styles.rowIcon, { backgroundColor: c.wash }]}><Feather name={tool.icon} size={15} color={c.accent} /></View>
                <View style={styles.rowCopy}>
                  <Text numberOfLines={1} style={[styles.rowExample, { color: c.ink }]}>{tool.example}</Text>
                  <Text numberOfLines={1} style={[styles.rowTitle, { color: c.muted }]}>{tool.title}</Text>
                </View>
                <Feather name="arrow-up-left" size={15} color={active ? c.ink : c.muted} />
              </Pressable>
            );
          })}
        </View>
        <Pressable accessibilityRole="button" onPress={onExploreFeed}
          style={({ pressed }) => [styles.clipLink, { borderColor: hairline }, pressed && { opacity: .6 }]}>
          <OrvelisMark size={18} color={c.accent} coreColor={ICE} />
          <Text style={[styles.clipText, { color: c.muted }]}>
            Watching a clip? <Text style={{ color: c.ink, fontFamily: 'Inter_500Medium' }}>Ask Orvelis right on it</Text>
          </Text>
          <Feather name="arrow-right" size={15} color={c.muted} />
        </Pressable>
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  hero: { alignItems: 'center', paddingTop: 34, paddingBottom: 26 },
  heroCompact: { paddingTop: 6, paddingBottom: 14 },
  mark: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  halo: { position: 'absolute', width: 84, height: 84, borderRadius: 42 },
  title: { fontSize: 32, lineHeight: 37, fontFamily: 'Outfit_500Medium', letterSpacing: -1.1, textAlign: 'center' },
  titleCompact: { fontSize: 22, lineHeight: 27, letterSpacing: -.5 },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 9, textAlign: 'center', maxWidth: 340 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 6, paddingHorizontal: 4 },
  listLabel: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  howLink: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  howText: { fontSize: 12 },
  list: { borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 13, paddingHorizontal: 4, borderRadius: 12 },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  rowIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowExample: { fontSize: 14, lineHeight: 19, fontFamily: 'Inter_500Medium' },
  rowTitle: { fontSize: 12, lineHeight: 16 },
  clipLink: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  clipText: { flex: 1, fontSize: 13, lineHeight: 18 },
  // Guide (shown in the modal)
  guideBody: { gap: 18, paddingTop: 5, paddingBottom: 12 }, guideStep: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNumber: { width: 27, height: 27, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' }, stepCopy: { flex: 1, gap: 4 },
  stepTitle: { fontSize: 13, fontFamily: 'Inter_500Medium', lineHeight: 20 }, stepDescription: { fontSize: 12, lineHeight: 19 },
  thinkTip: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, marginTop: 1 },
  tipText: { flex: 1, fontSize: 12, lineHeight: 19 },
});
