import React, { type ReactNode } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { CATEGORY_LABELS, INSIGHTS } from '../../lib/insights';
import { OrvelisMark } from '../UI/OrvelisMark';
import { VideoThumbnail } from '../VideoFeed/VideoThumbnail';
import { useVideos, type Video } from '../../lib/supabase/hooks/useVideos';
import type { Clip } from './OrvelisVideoPicker';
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
  'How are microchips made?',
  'Does more data always make AI better?',
  'Why do high jumpers run in a curve?',
  'Is coffee really bad for sleep?',
  'Why does time speed up as we age?',
] as const;
/** What a clip card offers to ask: the short label on the card, and the question it fills in. */
const clipAsks = [
  ['Is this true?', 'Which claims in this video hold up, and which need more evidence?'],
  ['Explain simply', 'Explain the main idea of this video simply, with an everyday example.'],
  ['What’s missing?', 'What important context or counterpoint does this video leave out?'],
  ['Sum it up', 'What are the main points of this video?'],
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
/** Cycled as the composer placeholder on the welcome screen. */
export const ORVELIS_PLACEHOLDERS = ['Ask anything…', 'Is this claim actually true?', 'Explain it like I’m new to it…', 'What does the research say?'] as const;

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
  dark: boolean; compact: boolean;
  /** Rendered under the hero on wide screens; on phones the composer sits at the bottom instead. */
  composer: ReactNode | null;
  context: 'video' | 'article' | null;
  onChoosePrompt: (prompt: string) => void;
  onChooseClip: (clip: Clip, prompt?: string) => void;
  onBrowseVideos: () => void;
};

function Section({ title, action, onAction, color, actionColor }: { title: string; action?: string; onAction?: () => void; color: string; actionColor: string }) {
  return <View style={styles.sectionRow}>
    <Text accessibilityRole="header" style={[styles.section, { color }]}>{title}</Text>
    {action && <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction} style={styles.sectionLink}>
      <Text style={[styles.sectionAction, { color: actionColor }]}>{action}</Text>
      <Feather name="arrow-right" size={13} color={actionColor} />
    </Pressable>}
  </View>;
}

/** Popular clips, each with a question ready to ask: tapping attaches the clip and fills it in. */
function ClipShelf({ dark, clips, onChooseClip, onBrowseVideos }: { dark: boolean; clips: Video[]; onChooseClip: Props['onChooseClip']; onBrowseVideos: () => void }) {
  const c = orvelisPalette(dark);
  return <View style={styles.block}>
    <Section title="Start from a clip" action="All videos" onAction={onBrowseVideos} color={c.muted} actionColor={c.accent} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelf} style={styles.bleed}>
      {clips.map((video, index) => {
        const [label, prompt] = clipAsks[index % clipAsks.length];
        return <Pressable key={video.id} accessibilityRole="button" accessibilityLabel={label + ' — ' + video.title}
          onPress={() => onChooseClip({ id: video.id, title: video.title }, prompt)}
          style={({ pressed }) => [styles.clip, { backgroundColor: c.wash, transform: [{ scale: pressed ? .97 : 1 }] }]}>
          <VideoThumbnail title={video.title} thumbnailUrl={video.thumbnailUrl} videoUrl={video.videoUrl} />
          <LinearGradient pointerEvents="none" colors={['rgba(8,14,24,0.35)', 'rgba(8,14,24,0)', 'rgba(8,14,24,0.88)']} locations={[0, .3, 1]} style={StyleSheet.absoluteFill} />
          <Text pointerEvents="none" numberOfLines={1} style={styles.clipKicker}>{video.category || 'Trending'}</Text>
          <View pointerEvents="none" style={styles.clipCopy}>
            <Text numberOfLines={3} style={styles.clipTitle}>{video.title}</Text>
            <View style={styles.clipAsk}>
              <OrvelisMark size={13} color="#FFFFFF" coreColor="#9CC0EA" mode="static" />
              <Text numberOfLines={1} style={styles.clipAskText}>{label}</Text>
            </View>
          </View>
        </Pressable>;
      })}
    </ScrollView>
  </View>;
}

export function OrvelisWelcome({ dark, compact, composer, context, onChoosePrompt, onChooseClip, onBrowseVideos }: Props) {
  const router = useRouter();
  const c = orvelisPalette(dark);
  const { videos } = useVideos({ type: 'trending' });
  const clips = context ? [] : videos.filter(v => v.thumbnailUrl || v.videoUrl).slice(0, 8);
  const wide = !!composer;
  const examples = context === 'video' ? videoQuestions : articleQuestions;
  return (
    <View style={styles.container}>
      {!compact && <View style={[styles.hero, wide && styles.heroWide]}>
        <View style={[styles.wordmark, wide && { alignSelf: 'center' }]} accessibilityRole="header" accessibilityLabel="Orvelis">
          <OrvelisMark size={wide ? 30 : 22} color={c.ink} coreColor="#81A8D6" />
          <Text style={[styles.brand, wide && styles.brandWide, { color: c.ink }]}>orvelis</Text>
        </View>
        <Text style={[styles.headline, wide && styles.headlineWide, { color: c.ink }]}>
          {context === 'video' ? <>What do you want to know <Text style={{ color: c.accent }}>about this clip?</Text></> :
            context === 'article' ? <>What do you want to know <Text style={{ color: c.accent }}>about this article?</Text></> :
              <>Ask about{'\n'}<Text style={{ color: c.accent }}>anything you watch.</Text></>}
        </Text>
      </View>}
      {composer}
      {!compact && <>
        {clips.length > 0 && <ClipShelf dark={dark} clips={clips} onChooseClip={onChooseClip} onBrowseVideos={onBrowseVideos} />}
        {context ? <View style={styles.block}>
          <Section title="Try asking" color={c.muted} actionColor={c.accent} />
          <View style={[styles.prompts, { borderColor: c.line, backgroundColor: c.surface }]}>
            {examples.map(([icon, title, question], index) => (
              <Pressable key={title} accessibilityRole="button" accessibilityLabel={title + '. ' + question}
                accessibilityHint="Fills in the question for you to edit" onPress={() => onChoosePrompt(question)}
                style={({ pressed }) => [styles.row, { borderTopWidth: index ? 1 : 0, borderColor: c.line, backgroundColor: pressed ? c.wash : 'transparent' }]}>
                <View style={[styles.icon, { backgroundColor: c.wash }]}><Feather name={icon} size={15} color={c.accent} /></View>
                <View style={styles.copy}>
                  <Text style={[styles.detail, { color: c.muted }]}>{title}</Text>
                  <Text style={[styles.label, { color: c.ink }]}>{question}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View> : <View style={styles.block}>
          <Section title={clips.length ? 'Or just ask' : 'Try asking'} color={c.muted} actionColor={c.accent} />
          <View style={styles.cloud}>
            {questions.map(question => (
              <Pressable key={question} accessibilityRole="button" accessibilityHint="Fills in the question for you to edit"
                onPress={() => onChoosePrompt(question)}
                style={({ pressed }) => [styles.chip, { borderColor: c.border, backgroundColor: pressed ? c.wash : c.surface }]}>
                <Text style={[styles.chipText, { color: c.ink }]}>{question}</Text>
              </Pressable>
            ))}
          </View>
        </View>}
        {!context && INSIGHTS.length > 0 && <View style={styles.block}>
          <Section title="Discuss an article" action="Insights" onAction={() => router.push('/insights')} color={c.muted} actionColor={c.accent} />
          {INSIGHTS.slice(0, 4).map((item, index) => (
            <Pressable key={item.slug} accessibilityRole="button" accessibilityLabel={'Discuss ' + item.title}
              onPress={() => router.push({ pathname: '/ai', params: { insight: item.slug } })}
              style={({ pressed }) => [styles.article, { borderTopWidth: index ? 1 : 0, borderColor: c.line, opacity: pressed ? .6 : 1 }]}>
              <Text style={[styles.articleNumber, { color: c.accent }]}>{String(index + 1).padStart(2, '0')}</Text>
              <View style={styles.copy}>
                <Text numberOfLines={2} style={[styles.articleTitle, { color: c.ink }]}>{item.title}</Text>
                <Text style={[styles.detail, { color: c.muted }]}>{CATEGORY_LABELS[item.category]} · {item.sources.length} sources</Text>
              </View>
            </Pressable>
          ))}
        </View>}
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 660, alignSelf: 'center' },
  hero: { paddingTop: 4, paddingBottom: 2 },
  heroWide: { alignItems: 'center', paddingBottom: 26 },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  brand: { fontSize: 21, fontFamily: 'Outfit_500Medium', letterSpacing: -.7 },
  brandWide: { fontSize: 28, letterSpacing: -1 },
  headline: { fontFamily: 'Outfit_500Medium', fontSize: 37, lineHeight: 40, letterSpacing: -1.6, marginTop: 14 },
  headlineWide: { fontSize: 44, lineHeight: 48, letterSpacing: -2, textAlign: 'center', maxWidth: 560 },
  block: { marginTop: 28 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  section: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.3, textTransform: 'uppercase' },
  sectionLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionAction: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  bleed: { marginHorizontal: -16 },
  shelf: { gap: 10, paddingHorizontal: 16 },
  clip: { width: 150, height: 216, borderRadius: 18, overflow: 'hidden' },
  clipKicker: { position: 'absolute', top: 11, left: 12, right: 12, color: 'rgba(255,255,255,0.86)', fontSize: 10, letterSpacing: 1, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase' },
  clipCopy: { position: 'absolute', left: 10, right: 10, bottom: 10, gap: 9 },
  clipTitle: { color: '#FFFFFF', fontSize: 13.5, lineHeight: 17, fontFamily: 'Inter_600SemiBold', letterSpacing: -.2, paddingHorizontal: 2 },
  clipAsk: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', maxWidth: '100%', paddingHorizontal: 9, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)' },
  clipAskText: { color: '#FFFFFF', fontSize: 12, fontFamily: 'Inter_500Medium', flexShrink: 1 },
  cloud: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9 },
  chipText: { fontSize: 14, lineHeight: 19, fontFamily: 'Inter_500Medium', letterSpacing: -.2 },
  prompts: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 11, paddingHorizontal: 14, minHeight: 60 },
  icon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 2 },
  label: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_500Medium', letterSpacing: -.18 },
  detail: { fontSize: 12, lineHeight: 17, fontFamily: 'Inter_400Regular', letterSpacing: -.1 },
  article: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingVertical: 13 },
  articleNumber: { fontFamily: 'Outfit_500Medium', fontSize: 22, lineHeight: 24, letterSpacing: -.8, width: 30 },
  articleTitle: { fontSize: 15.5, lineHeight: 21, fontFamily: 'Outfit_500Medium', letterSpacing: -.3 },
  step: { flexDirection: 'row', gap: 14, paddingVertical: 10 },
  number: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
});
