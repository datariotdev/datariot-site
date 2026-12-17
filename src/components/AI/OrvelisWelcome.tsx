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
  dark: boolean; compact: boolean;
  /** Rendered under the hero on wide screens; on phones the composer sits at the bottom instead. */
  composer: ReactNode | null;
  context: 'video' | 'article' | null;
  onChoosePrompt: (prompt: string) => void;
  onChooseClip: (clip: Clip) => void;
  onBrowseVideos: () => void;
};

function Section({ title, action, onAction, color, actionColor }: { title: string; action?: string; onAction?: () => void; color: string; actionColor: string }) {
  return <View style={styles.sectionRow}>
    <Text accessibilityRole="header" style={[styles.section, { color }]}>{title}</Text>
    {action && <Pressable accessibilityRole="button" hitSlop={8} onPress={onAction}>
      <Text style={[styles.sectionAction, { color: actionColor }]}>{action}</Text>
    </Pressable>}
  </View>;
}

/** Popular clips to start from: tapping one attaches it to the chat. */
function ClipShelf({ dark, clips, onChooseClip, onBrowseVideos }: { dark: boolean; clips: Video[]; onChooseClip: (clip: Clip) => void; onBrowseVideos: () => void }) {
  const c = orvelisPalette(dark);
  return <View style={styles.block}>
    <Section title="Ask about a clip" action="All videos" onAction={onBrowseVideos} color={c.muted} actionColor={c.accent} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelf}>
      {clips.map(video => (
        <Pressable key={video.id} accessibilityRole="button" accessibilityLabel={'Ask Orvelis about ' + video.title}
          onPress={() => onChooseClip({ id: video.id, title: video.title })}
          style={({ pressed }) => [styles.clip, { backgroundColor: c.wash, opacity: pressed ? .8 : 1, transform: [{ scale: pressed ? .97 : 1 }] }]}>
          <VideoThumbnail title={video.title} thumbnailUrl={video.thumbnailUrl} videoUrl={video.videoUrl} />
          <LinearGradient pointerEvents="none" colors={['rgba(8,14,24,0)', 'rgba(8,14,24,0.82)']} style={styles.clipShade} />
          <View pointerEvents="none" style={styles.clipCopy}>
            <Text numberOfLines={3} style={styles.clipTitle}>{video.title}</Text>
          </View>
          <View pointerEvents="none" style={styles.clipAsk}>
            <OrvelisMark size={12} color="#FFFFFF" coreColor="#9CC0EA" mode="static" />
          </View>
        </Pressable>
      ))}
    </ScrollView>
  </View>;
}

export function OrvelisWelcome({ dark, compact, composer, context, onChoosePrompt, onChooseClip, onBrowseVideos }: Props) {
  const router = useRouter();
  const c = orvelisPalette(dark);
  const examples = context === 'video' ? videoQuestions : context === 'article' ? articleQuestions : questions;
  const { videos } = useVideos({ type: 'trending' });
  const clips = context ? [] : videos.filter(v => v.thumbnailUrl || v.videoUrl).slice(0, 8);
  return (
    <View style={styles.container}>
      {!compact && <View style={[styles.hero, !composer && styles.heroTight]}>
        <View style={styles.wordmark} accessibilityRole="header" accessibilityLabel="Orvelis">
          <OrvelisMark size={composer ? 46 : 36} color={c.ink} coreColor="#81A8D6" mode="static" />
          <Text style={[styles.title, !composer && styles.titleTight, { color: c.ink }]}>orvelis</Text>
        </View>
        <Text style={[styles.subtitle, { color: c.muted }]}>
          {context === 'video' ? 'What would you like to know about this clip?' :
            context === 'article' ? 'What would you like to know about this article?' :
              'Ask anything, or start from a clip.'}
        </Text>
      </View>}
      {composer}
      {!compact && <>
        {clips.length > 0 && <ClipShelf dark={dark} clips={clips} onChooseClip={onChooseClip} onBrowseVideos={onBrowseVideos} />}
        <View style={styles.block}>
          <Section title={clips.length ? 'Or ask about anything' : 'Try asking'} color={c.muted} actionColor={c.accent} />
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
        </View>
        {!context && INSIGHTS.length > 0 && <View style={styles.block}>
          <Section title="Discuss an article" action="Insights" onAction={() => router.push('/insights')} color={c.muted} actionColor={c.accent} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.shelf}>
            {INSIGHTS.map(item => (
              <Pressable key={item.slug} accessibilityRole="button" accessibilityLabel={'Discuss ' + item.title}
                onPress={() => router.push({ pathname: '/ai', params: { insight: item.slug } })}
                style={({ pressed }) => [styles.article, { borderColor: c.line, backgroundColor: pressed ? c.wash : c.surface }]}>
                <Text style={[styles.kicker, { color: c.accent }]}>{CATEGORY_LABELS[item.category]}</Text>
                <Text numberOfLines={3} style={[styles.articleTitle, { color: c.ink }]}>{item.title}</Text>
                <Text style={[styles.detail, { color: c.muted, marginTop: 'auto' }]}>{item.sources.length} sources</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>}
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', maxWidth: 660, alignSelf: 'center' },
  hero: { alignItems: 'center', paddingBottom: 24 },
  heroTight: { paddingBottom: 4 },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 46, fontFamily: 'Outfit_500Medium', lineHeight: 55, letterSpacing: -2 },
  titleTight: { fontSize: 36, lineHeight: 44, letterSpacing: -1.5 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 6 },
  block: { marginTop: 26 },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10, paddingHorizontal: 2 },
  section: { fontSize: 13, fontFamily: 'Inter_500Medium', lineHeight: 19 },
  sectionAction: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  shelf: { gap: 10, paddingRight: 16 },
  clip: { width: 118, height: 168, borderRadius: 16, overflow: 'hidden' },
  clipShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%' },
  clipCopy: { position: 'absolute', left: 10, right: 10, bottom: 10 },
  clipTitle: { color: '#FFFFFF', fontSize: 12.5, lineHeight: 16, fontFamily: 'Inter_600SemiBold', letterSpacing: -.15 },
  clipAsk: { position: 'absolute', top: 8, right: 8, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,14,24,0.45)' },
  prompts: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 11, paddingHorizontal: 14, minHeight: 60 },
  icon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, gap: 1 },
  label: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_500Medium', letterSpacing: -.18 },
  detail: { fontSize: 12, lineHeight: 17, fontFamily: 'Inter_400Regular', letterSpacing: -.1 },
  article: { width: 210, minHeight: 132, borderWidth: 1, borderRadius: 16, padding: 14, gap: 6 },
  kicker: { fontSize: 10.5, letterSpacing: 1.1, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase' },
  articleTitle: { fontSize: 14.5, lineHeight: 20, fontFamily: 'Outfit_500Medium', letterSpacing: -.2 },
  step: { flexDirection: 'row', gap: 14, paddingVertical: 10 },
  number: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
});
