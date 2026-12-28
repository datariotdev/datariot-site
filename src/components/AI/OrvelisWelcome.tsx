import React, { type ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { OrvelisMark } from '../UI/OrvelisMark';
import { TechIcon, type TechIconName } from '../UI/TechIcon';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';
import { useAuth } from '../../lib/supabase/hooks/useAuth';

/**
 * Neutral greys carry the screen; the logo's navy and ice are kept for accents only
 * (the Orvelis mark, the highlighted phrase, the main reply, active send and Deep Think).
 */
export function orvelisPalette(dark: boolean) {
  return {
    bg: dark ? '#111214' : '#F7F7F8',
    ink: dark ? '#F2F2F4' : '#18191C',
    muted: dark ? '#A6A8AE' : '#5E6168',
    faint: dark ? '#7E8188' : '#8E9198',
    surface: dark ? '#1A1B1E' : '#FFFFFF',
    border: dark ? '#33353A' : '#DEDFE3',
    line: dark ? '#26282C' : '#E8E9EC',
    wash: dark ? '#1F2023' : '#EDEDF0',
    field: dark ? '#1B1C1F' : '#F0F0F2',
    accent: dark ? '#AACAF1' : '#4C6A93',
    // The logo's ice with its ink on top, the same pair as the tab bar's create button.
    primary: LOGO_ICE,
    onPrimary: LOGO_INK,
  };
}

const MONO = { fontFamily: 'SpaceGrotesk_500Medium' } as const;
const MONO_REGULAR = { fontFamily: 'SpaceGrotesk_400Regular' } as const;

/** One claim a day, the same for everyone on that date: the reader calls it before Orvelis does. */
const DAILY = [
  'We only use 10% of our brain.',
  'Goldfish forget everything after three seconds.',
  'Lightning never strikes the same place twice.',
  'Cracking your knuckles causes arthritis.',
  'Sugar makes kids hyperactive.',
  'The Great Wall of China is visible from space.',
  'Bulls get angry at the colour red.',
  'Coffee in the morning still ruins your sleep.',
  'You lose most of your body heat through your head.',
];

function today() {
  const now = new Date();
  const dayOfYear = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
  return { dayOfYear, claim: DAILY[dayOfYear % DAILY.length] };
}

type Reply = { icon: TechIconName; label: string; note?: string; prompt?: string; action?: 'clip' };
const START: Reply[] = [
  { icon: 'clip', label: 'Fact-check a clip', action: 'clip' },
  { icon: 'simple', label: 'Explain like I’m 12', prompt: 'Explain something to me like I’m 12. Ask me what topic first.' },
  { icon: 'quiz', label: 'Quiz me', note: '3 questions', prompt: 'Quiz me with 3 questions on an interesting topic. Ask one question at a time and wait for my answer before explaining.' },
];
const VIDEO: Reply[] = [
  { icon: 'simple', label: 'Sum it up', prompt: 'What are the main points of this video?' },
  { icon: 'deep', label: 'What holds up?', prompt: 'Which claims in this video hold up, which are guesses, and which are just opinion?' },
  { icon: 'go', label: 'What’s missing?', prompt: 'What important context or counterpoint does this video leave out?' },
];
const ARTICLE: Reply[] = [
  { icon: 'simple', label: 'Sum it up', prompt: 'What is the article’s main argument?' },
  { icon: 'deep', label: 'Strongest evidence', prompt: 'Which studies support the main idea, and how strong are they?' },
  { icon: 'go', label: 'Best counterargument', prompt: 'What is the strongest counterargument?' },
];

export function OrvelisGuide({ dark }: { dark: boolean }) {
  const c = orvelisPalette(dark);
  const steps = [
    ['Ask a question', 'Type your own question, tap a reply, or call today’s true-or-false. Tap the arrow to send.'],
    ['Check a clip', 'Tap Clip and pick a video from Datariot. Orvelis sorts what holds up, what is a guess and what is opinion.'],
    ['Go deeper', 'Turn on Deep Think to examine the reasoning. Ask a follow-up to explore another angle.'],
    ['Return to a chat', 'New chat starts a fresh conversation. Open History to revisit earlier chats from this session.'],
  ];
  return <View>
    {steps.map(([title, description], index) => (
      <View key={title} style={styles.step}>
        <View style={[styles.number, { backgroundColor: c.wash }]}><Text style={[styles.stepNumber, MONO, { color: c.ink }]}>{index + 1}</Text></View>
        <View style={styles.copy}>
          <Text style={[styles.stepTitle, { color: c.ink }]}>{title}</Text>
          <Text style={[styles.detail, { color: c.muted }]}>{description}</Text>
        </View>
      </View>
    ))}
  </View>;
}

/** Evidence glyphs shared with Insights: full = holds up, half = a guess, empty = opinion. */
function Glyph({ kind, c }: { kind: 'full' | 'half' | 'none'; c: ReturnType<typeof orvelisPalette> }) {
  return <View style={[styles.glyph, kind === 'none' ? { borderWidth: 2, borderColor: c.faint } : { backgroundColor: c.wash }]}>
    {kind === 'full' && <View style={[StyleSheet.absoluteFill, { backgroundColor: c.ink }]} />}
    {kind === 'half' && <View style={[styles.glyphHalf, { backgroundColor: c.ink }]} />}
  </View>;
}

type Props = {
  dark: boolean; compact: boolean;
  /** Short viewports (a phone browser with its toolbars) get tighter type and spacing so everything fits. */
  short?: boolean;
  /** Rendered under the message on wide screens; on phones the composer sits at the bottom instead. */
  composer: ReactNode | null;
  context: 'video' | 'article' | null;
  onChoosePrompt: (prompt: string, send?: boolean) => void;
  onBrowseVideos: () => void;
};

export function OrvelisWelcome({ dark, compact, short = false, composer, context, onChoosePrompt, onBrowseVideos }: Props) {
  const c = orvelisPalette(dark);
  const day = today();
  const replies = context === 'video' ? VIDEO : context === 'article' ? ARTICLE : START;
  // Accounts made while the main service is offline cannot reach Orvelis yet.
  const offline = useAuth().user?.app_metadata?.provider === 'backup';
  const ask = (verdict: 'true' | 'false') => onChoosePrompt(
    `"${day.claim}" I think that’s ${verdict}. Am I right? Give the verdict first (true, false or partly), then the evidence in a few lines.`, true);
  return (
    <View style={[styles.container, composer ? styles.containerWide : null, short && styles.containerShort]}>
      <View>
        <View style={styles.who}>
          <OrvelisMark size={20} color={c.ink} coreColor="#81A8D6" />
          <Text style={[styles.whoName, MONO, { color: c.ink }]}>Orvelis</Text>
          <View style={[styles.live, offline && { backgroundColor: c.faint, borderColor: 'transparent' }]} />
          <Text style={[styles.whoState, MONO_REGULAR, { color: c.faint }]}>{offline ? 'back in early January' : 'online'}</Text>
        </View>
        <Text accessibilityRole="header" style={[styles.message, short && styles.messageShort, { color: c.ink }]}>
          {context ? <>What should I check{'\n'}in this <Text style={{ color: c.accent }}>{context === 'video' ? 'clip' : 'article'}?</Text></>
            : <>Saw it in a clip.{'\n'}<Text style={{ color: c.accent }}>Is it true?</Text></>}
        </Text>
        {!compact && <View style={[styles.verdicts, short && styles.verdictsShort]}>
          {([['full', 'Holds up'], ['half', 'A guess'], ['none', 'Opinion']] as const).map(([kind, label], i) => (
            <View key={kind} style={styles.verdict}>
              {i > 0 && <View style={[styles.verdictRule, { backgroundColor: c.border }]} />}
              <Glyph kind={kind} c={c} />
              <Text style={[styles.verdictText, MONO, { color: c.muted }]}>{label}</Text>
            </View>
          ))}
        </View>}
        {!compact && !context && <View style={[styles.daily, short && styles.dailyShort, { backgroundColor: c.wash }]}>
          <View style={styles.dailyHead}>
            <Text style={[styles.dailyLabel, MONO, { color: c.faint }]}>TRUE OR FALSE?</Text>
            <Text style={[styles.dailyLabel, MONO_REGULAR, { color: c.faint }]}>#{day.dayOfYear}</Text>
          </View>
          <View style={[styles.claimRow, short && styles.claimRowShort]}>
            <TechIcon name="quote" size={short ? 18 : 20} color={c.accent} filled />
            <Text style={[styles.claim, short && styles.claimShort, { color: c.ink }]}>{day.claim}</Text>
          </View>
          <View style={[styles.calls, short && styles.callsShort]}>
            {(['true', 'false'] as const).map(verdict => (
              <Pressable key={verdict} accessibilityRole="button" accessibilityLabel={`I think it’s ${verdict}: ${day.claim}`} onPress={() => ask(verdict)}
                style={({ pressed }) => [styles.call, short && styles.callShort, { backgroundColor: c.surface, borderColor: c.line, opacity: pressed ? .7 : 1 }]}>
                <TechIcon name={verdict === 'true' ? 'check' : 'close'} size={16} color={c.ink} strokeWidth={2} />
                <Text style={[styles.callText, MONO, { color: c.ink }]}>{verdict === 'true' ? 'True' : 'False'}</Text>
              </Pressable>
            ))}
          </View>
        </View>}
        {composer && <View style={styles.inlineComposer}>{composer}</View>}
      </View>
      {!compact && <View style={[styles.replies, short && styles.repliesShort]}>
        {replies.map((reply, index) => {
          const main = index === 0 && !context;
          const fg = main ? c.onPrimary : c.ink;
          return <Pressable key={reply.label} accessibilityRole="button" accessibilityLabel={reply.label}
            onPress={() => reply.action === 'clip' ? onBrowseVideos() : onChoosePrompt(reply.prompt ?? reply.label, !!context || index > 0)}
            style={({ pressed }) => [styles.reply, short && styles.replyShort, { backgroundColor: main ? c.primary : c.wash, opacity: pressed ? .78 : 1 }]}>
            <TechIcon name={reply.icon} size={18} color={fg} />
            <Text style={[styles.replyText, { color: fg }]}>{reply.label}</Text>
            {reply.note && <Text style={[styles.replyNote, MONO_REGULAR, { color: fg }]}>{reply.note}</Text>}
          </Pressable>;
        })}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, width: '100%', maxWidth: 620, alignSelf: 'center', justifyContent: 'space-between', gap: 24 },
  containerWide: { justifyContent: 'flex-start' },
  containerShort: { gap: 16 },
  messageShort: { fontSize: 28, lineHeight: 31, letterSpacing: -1, marginTop: 8 },
  verdictsShort: { marginTop: 10 },
  dailyShort: { marginTop: 14, paddingVertical: 11 },
  claimShort: { fontSize: 17, lineHeight: 22 },
  callShort: { height: 34 },
  repliesShort: { gap: 6 },
  replyShort: { minHeight: 40, paddingVertical: 8 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  whoName: { fontSize: 13.5 },
  whoState: { fontSize: 13 },
  live: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#5FBF8F', marginLeft: 2,
    ...(Platform.OS === 'web' ? { boxShadow: '0 0 0 3px rgba(95,191,143,.18)' } : {}) },
  message: { fontFamily: 'Outfit_600SemiBold', fontSize: 36, lineHeight: 39, letterSpacing: -1.4, marginTop: 14 },
  verdicts: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  verdictRule: { width: 1, height: 12, marginHorizontal: 12 },
  verdictText: { fontSize: 12.5, letterSpacing: .2 },
  glyph: { width: 11, height: 11, borderRadius: 6, overflow: 'hidden' },
  glyphHalf: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '50%' },
  daily: { marginTop: 24, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 15 },
  dailyHead: { flexDirection: 'row', justifyContent: 'space-between' },
  dailyLabel: { fontSize: 11, letterSpacing: 1.2 },
  claimRowShort: { marginTop: 7 },
  callsShort: { marginTop: 9 },
  claimRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  claim: { flex: 1, fontFamily: 'Outfit_500Medium', fontSize: 21, lineHeight: 26, letterSpacing: -.5 },
  calls: { flexDirection: 'row', gap: 8, marginTop: 12 },
  call: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 7 },
  callText: { fontSize: 14 },
  inlineComposer: { marginTop: 26 },
  replies: { alignItems: 'flex-end', gap: 8 },
  reply: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 44, paddingVertical: 10, paddingHorizontal: 16,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomLeftRadius: 20, borderBottomRightRadius: 6 },
  replyText: { fontFamily: 'Inter_500Medium', fontSize: 15, letterSpacing: -.15 },
  replyNote: { fontSize: 12.5, opacity: .65 },
  copy: { flex: 1, gap: 2 },
  detail: { fontSize: 13, lineHeight: 19, fontFamily: 'Inter_400Regular' },
  step: { flexDirection: 'row', gap: 14, paddingVertical: 10 },
  stepTitle: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_500Medium' },
  stepNumber: { fontSize: 13 },
  number: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
});
