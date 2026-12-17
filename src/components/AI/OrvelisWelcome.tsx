import React, { useState, type ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { CATEGORY_LABELS, INSIGHTS } from '../../lib/insights';
import { OrvelisMark } from '../UI/OrvelisMark';
import { LOGO_INK } from '../Navigation/navigationColors';

export function orvelisPalette(dark: boolean) {
  return {
    bg: dark ? '#14191F' : '#F9FAFB',
    ink: dark ? '#F3F6F9' : '#1D2938',
    muted: dark ? '#ADB8C7' : '#5F6D7E',
    surface: dark ? '#1E252E' : '#FFFFFF',
    border: dark ? '#3B4655' : '#D7DFE7',
    line: dark ? '#303945' : '#E4E9EE',
    wash: dark ? '#293647' : '#EAF1F9',
    accent: dark ? '#AACAF1' : '#365F8D',
    primary: dark ? '#BCD6F7' : LOGO_INK,
    onPrimary: dark ? '#17283F' : '#FFFFFF',
  };
}

const questions = [
  ['cpu', 'Explain a concept', 'How are microchips made?'],
  ['check-circle', 'Check a claim', 'Does more data always make AI better?'],
  ['activity', 'Explore a sport', 'Why do high jumpers run in a curve?'],
] as const;
const videoQuestions = [
  ['align-left', 'Summarize', 'What are the main points of this video?'],
  ['check-circle', 'Check the evidence', 'Which claims need more evidence?'],
  ['film', 'Write a response', 'Help me script a 30-second video reply.'],
] as const;
const articleQuestions = [
  ['align-left', 'Summarize', 'What is the article’s main argument?'],
  ['book-open', 'Explore the sources', 'Which studies support the main idea?'],
  ['git-branch', 'Compare views', 'What is the strongest counterargument?'],
] as const;

export function OrvelisGuide({ dark }: { dark: boolean }) {
  const c = orvelisPalette(dark);
  const steps = [
    ['Ask a question', 'Type your own question or tap an example to edit it. Tap the up arrow to send.'],
    ['Ask about a video', 'Tap Add video and pick a clip from Datariot. You can ask for a summary or check a claim.'],
    ['Go deeper', 'Turn on Deep Think to examine the reasoning. Ask a follow-up to explore another angle.'],
    ['Return to a chat', 'New chat starts a fresh conversation. Open History to revisit earlier chats from this session.'],
  ];
  return <View>
    {steps.map(([title, description], index) => (
      <View key={title} style={styles.step}>
        <View style={[styles.number, { backgroundColor: c.wash }]}><Text style={[styles.label, { color: c.accent }]}>{index + 1}</Text></View>
        <View style={styles.copy}>
          <Text style={[styles.label, { color: c.ink }]}>{title}</Text>
          <Text style={[styles.detail, { color: c.muted }]}>{description}</Text>
        </View>
      </View>
    ))}
  </View>;
}

type Props = {
  dark: boolean; compact: boolean; composer: ReactNode;
  context: 'video' | 'article' | null;
  onChoosePrompt: (prompt: string) => void;
};

export function OrvelisWelcome({ dark, compact, composer, context, onChoosePrompt }: Props) {
  const router = useRouter();
  const c = orvelisPalette(dark);
  const [showArticles, setShowArticles] = useState(false);
  const examples = context === 'video' ? videoQuestions : context === 'article' ? articleQuestions : questions;
  return (
    <View style={styles.container}>
      {!compact && <View style={styles.hero}>
        <View style={styles.wordmark} accessibilityRole="header" accessibilityLabel="Orvelis">
          <OrvelisMark size={46} color={c.ink} coreColor="#81A8D6" mode="static" />
          <Text style={[styles.title, { color: c.ink }]}>orvelis</Text>
        </View>
        <Text style={[styles.subtitle, { color: c.muted }]}>
          {context === 'video' ? 'What would you like to know about this clip?' :
            context === 'article' ? 'What would you like to know about this article?' :
              'Ask a question or pick a video to explore.'}
        </Text>
      </View>}
      {composer}
      {!compact && <View style={styles.examples}>
        <Text accessibilityRole="header" style={[styles.section, { color: c.muted }]}>Try asking</Text>
        {examples.map(([icon, title, question], index) => (
          <Pressable key={title} accessibilityRole="button" accessibilityLabel={title + '. ' + question}
            accessibilityHint="Fills in the question for you to edit" onPress={() => onChoosePrompt(question)}
            style={({ pressed }) => [styles.row, { borderTopWidth: index ? 1 : 0, borderColor: c.line, opacity: pressed ? 0.58 : 1 }]}>
            <Feather name={icon} size={18} color={c.accent} />
            <View style={styles.copy}>
              <Text style={[styles.label, { color: c.ink }]}>{title}</Text>
              <Text style={[styles.detail, { color: c.muted }]}>{question}</Text>
            </View>
            <Feather name="arrow-up-left" size={17} color={c.muted} />
          </Pressable>
        ))}
        {!context && <>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showArticles }}
            onPress={() => setShowArticles(open => !open)}
            style={({ pressed }) => [styles.articleToggle, { borderColor: c.line, opacity: pressed ? 0.6 : 1 }]}>
            <Feather name="book-open" size={18} color={c.accent} />
            <Text style={[styles.label, { flex: 1, color: c.ink }]}>Discuss an article</Text>
            <Feather name={showArticles ? 'chevron-up' : 'chevron-down'} size={17} color={c.muted} />
          </Pressable>
          {showArticles && INSIGHTS.map(item => (
            <Pressable key={item.slug} accessibilityRole="button" accessibilityLabel={'Discuss ' + item.title}
              onPress={() => router.push({ pathname: '/ai', params: { insight: item.slug } })}
              style={({ pressed }) => [styles.article, { opacity: pressed ? .6 : 1 }]}>
              <View style={styles.copy}>
                <Text style={[styles.label, { color: c.ink }]}>{item.title}</Text>
                <Text style={[styles.detail, { color: c.muted }]}>{CATEGORY_LABELS[item.category]} · {item.sources.length} sources</Text>
              </View>
              <Feather name="arrow-up-right" size={16} color={c.muted} />
            </Pressable>
          ))}
        </>}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 660, alignSelf: 'center' },
  hero: { alignItems: 'center', paddingBottom: 24 },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 46, fontFamily: 'Outfit_500Medium', lineHeight: 55, letterSpacing: -2 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 7 },
  examples: { marginTop: 22, paddingHorizontal: 6 },
  section: { fontSize: 13, fontFamily: 'Inter_500Medium', lineHeight: 19, marginBottom: 6 },
  row: { flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 12, minHeight: 66 },
  copy: { flex: 1, gap: 3 },
  label: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_500Medium', letterSpacing: -.18 },
  detail: { fontSize: 13, lineHeight: 19, fontFamily: 'Inter_400Regular', letterSpacing: -.12 },
  articleToggle: { flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 54, borderTopWidth: 1 },
  article: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 32, paddingVertical: 10 },
  step: { flexDirection: 'row', gap: 14, paddingVertical: 10 },
  number: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
});
