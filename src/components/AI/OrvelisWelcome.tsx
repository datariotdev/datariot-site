import React, { type ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { OrvelisMark } from '../UI/OrvelisMark';
import { TechIcon, type TechIconName } from '../UI/TechIcon';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';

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
    primary: dark ? LOGO_ICE : LOGO_INK,
    onPrimary: dark ? '#17283F' : '#FFFFFF',
  };
}

const MONO = { fontFamily: 'SpaceGrotesk_500Medium' } as const;
const MONO_REGULAR = { fontFamily: 'SpaceGrotesk_400Regular' } as const;

/** One question a day, the same for everyone on that date. */
const DAILY = [
  'Why do we remember songs better than facts?',
  'Is coffee actually bad for sleep?',
  'Why does time feel faster as we get older?',
  'How do microchips get so small?',
  'Do we really use only 10% of our brain?',
  'Why do high jumpers run in a curve?',
  'Does more data always make AI better?',
];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function today() {
  const now = new Date();
  const dayOfYear = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000);
  return { month: MONTHS[now.getMonth()], day: now.getDate(), dayOfYear, question: DAILY[dayOfYear % DAILY.length] };
}

type Reply = { icon: TechIconName; label: string; note?: string; prompt?: string; action?: 'clip' };
const START: Reply[] = [
  { icon: 'clip', label: 'Check a clip I watched', action: 'clip' },
  { icon: 'simple', label: 'Explain something simply', prompt: 'Explain something to me simply. Ask me what topic first.' },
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
    ['Ask a question', 'Type your own question, tap a reply, or open the question of the day. Tap the arrow to send.'],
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

/** A hand-drawn stroke under the highlighted phrase (web only; native keeps the colour alone). */
function Squiggle({ color }: { color: string }) {
  if (Platform.OS !== 'web') return null;
  return <View pointerEvents="none" style={styles.squiggle}>
    <svg viewBox="0 0 200 14" preserveAspectRatio="none" width="100%" height="14" style={{ display: 'block' }}>
      <path d="M3 9 C 40 3, 80 12, 120 6 S 180 4, 197 8" fill="none" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  </View>;
}

function StartHere({ color }: { color: string }) {
  if (Platform.OS !== 'web') return null;
  return <View pointerEvents="none" style={styles.note}>
    <Text style={[styles.noteText, MONO_REGULAR, { color }]}>start here</Text>
    <View style={styles.noteArrow}>
      <svg viewBox="0 0 88 40" width="88" height="40" fill="none" style={{ display: 'block' }}>
        <path d="M4 4 C 10 26, 40 34, 78 26" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M70 20 L 79 26 L 70 32" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </View>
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
  const token = (kind: 'full' | 'half' | 'none', text: string) => <Text style={[styles.token, { color: c.ink }]}>{' '}<Glyph kind={kind} c={c} /> {text}</Text>;
  return (
    <View style={[styles.container, composer ? styles.containerWide : null, short && styles.containerShort]}>
      <View>
        <View style={styles.who}>
          <OrvelisMark size={20} color={c.ink} coreColor="#81A8D6" />
          <Text style={[styles.whoName, MONO, { color: c.ink }]}>Orvelis</Text>
          <View style={styles.live} />
          <Text style={[styles.whoState, MONO_REGULAR, { color: c.faint }]}>online</Text>
        </View>
        {context ? <Text accessibilityRole="header" style={[styles.message, short && styles.messageShort, { color: c.ink }]}>
          Got it. What do you want to know about this {context === 'video' ? 'clip' : 'article'}?
        </Text> : <View accessibilityRole="header">
          <Text style={[styles.message, short && styles.messageShort, { color: c.ink }]}>Hey. Saw something{'\n'}in a clip and</Text>
          <View style={styles.highlight}>
            <Text style={[styles.message, short && styles.messageShort, styles.messageTight, { color: c.accent }]}>not sure it’s true?</Text>
            <Squiggle color="#81A8D6" />
          </View>
        </View>}
        {!compact && <Text style={[styles.body, short && styles.bodyShort, { color: c.muted }]}>
          {context ? 'I’ll sort it into what' : 'Send it over. I’ll sort it into what'}{token('full', 'holds up')},
          {' '}what{token('half', 'is a guess')} and what{token('none', 'is just opinion')}.
        </Text>}
        {!compact && !context && <Pressable accessibilityRole="button" accessibilityLabel={'Question of the day: ' + day.question}
          onPress={() => onChoosePrompt(day.question, true)}
          style={({ pressed }) => [styles.ticket, short && styles.ticketShort, { backgroundColor: c.wash, opacity: pressed ? .75 : 1 }]}>
          <View style={styles.stub}>
            <Text style={[styles.stubSmall, MONO, { color: c.faint }]}>{day.month}</Text>
            <Text style={[styles.stubDay, MONO, { color: c.ink }]}>{day.day}</Text>
            <Text style={[styles.stubNo, MONO_REGULAR, { color: c.faint }]}>Nº{day.dayOfYear}</Text>
          </View>
          <View style={styles.perforation}>
            {Array.from({ length: 9 }, (_, i) => <View key={i} style={[styles.dash, { backgroundColor: c.faint }]} />)}
          </View>
          <View style={[styles.notch, styles.notchTop, { backgroundColor: c.bg }]} />
          <View style={[styles.notch, styles.notchBottom, { backgroundColor: c.bg }]} />
          <View style={[styles.ticketCopy, short && styles.ticketCopyShort]}>
            <Text style={[styles.ticketLabel, MONO_REGULAR, { color: c.faint }]}>Question of the day</Text>
            <Text style={[styles.ticketQuestion, short && styles.ticketQuestionShort, { color: c.ink }]}>{day.question}</Text>
          </View>
          <View style={styles.ticketGo}><TechIcon name="go" size={22} color={c.ink} /></View>
        </Pressable>}
        {composer && <View style={styles.inlineComposer}>{composer}</View>}
      </View>
      {!compact && <View style={[styles.replies, short && styles.repliesShort]}>
        {!context && <StartHere color={c.faint} />}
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
  messageShort: { fontSize: 26, lineHeight: 30, letterSpacing: -.8, marginTop: 8 },
  bodyShort: { fontSize: 14.5, lineHeight: 22, marginTop: 10 },
  ticketShort: { marginTop: 14, minHeight: 72 },
  ticketCopyShort: { paddingVertical: 9 },
  ticketQuestionShort: { fontSize: 14, lineHeight: 19 },
  repliesShort: { gap: 6 },
  replyShort: { minHeight: 40, paddingVertical: 8 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  whoName: { fontSize: 13.5 },
  whoState: { fontSize: 13 },
  live: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#5FBF8F', marginLeft: 2,
    ...(Platform.OS === 'web' ? { boxShadow: '0 0 0 3px rgba(95,191,143,.18)' } : {}) },
  message: { fontFamily: 'Outfit_500Medium', fontSize: 31, lineHeight: 36, letterSpacing: -1, marginTop: 12 },
  messageTight: { marginTop: 0 },
  highlight: { alignSelf: 'flex-start', paddingBottom: 6 },
  squiggle: { position: 'absolute', left: -4, right: -4, bottom: -3, height: 14 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 15.5, lineHeight: 25, marginTop: 16 },
  token: { fontFamily: 'Inter_500Medium' },
  glyph: { width: 11, height: 11, borderRadius: 6, overflow: 'hidden', transform: [{ translateY: 1 }] },
  glyphHalf: { position: 'absolute', left: 0, top: 0, bottom: 0, width: '50%' },
  ticket: { marginTop: 22, minHeight: 86, borderRadius: 14, flexDirection: 'row', alignItems: 'stretch' },
  stub: { width: 72, alignItems: 'center', justifyContent: 'center' },
  stubSmall: { fontSize: 11, letterSpacing: 1.4 },
  stubDay: { fontSize: 27, lineHeight: 30, letterSpacing: -1 },
  stubNo: { fontSize: 10.5 },
  perforation: { width: 2, paddingVertical: 12, justifyContent: 'space-between' },
  dash: { width: 2, height: 4, borderRadius: 1, opacity: .45 },
  notch: { position: 'absolute', left: 65, width: 16, height: 16, borderRadius: 8 },
  notchTop: { top: -8 },
  notchBottom: { bottom: -8 },
  ticketCopy: { flex: 1, justifyContent: 'center', paddingVertical: 13, paddingLeft: 14, paddingRight: 4 },
  ticketLabel: { fontSize: 12 },
  ticketQuestion: { fontFamily: 'Inter_500Medium', fontSize: 15, lineHeight: 20, marginTop: 3 },
  ticketGo: { width: 46, alignItems: 'center', justifyContent: 'center' },
  inlineComposer: { marginTop: 26 },
  replies: { alignItems: 'flex-end', gap: 8 },
  reply: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 44, paddingVertical: 10, paddingHorizontal: 16,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, borderBottomLeftRadius: 20, borderBottomRightRadius: 6 },
  replyText: { fontFamily: 'Inter_500Medium', fontSize: 15, letterSpacing: -.15 },
  replyNote: { fontSize: 12.5, opacity: .65 },
  note: { position: 'absolute', left: 0, top: -8, width: 120 },
  noteText: { fontSize: 13, letterSpacing: .2 },
  noteArrow: { marginLeft: 30, marginTop: 2 },
  copy: { flex: 1, gap: 2 },
  detail: { fontSize: 13, lineHeight: 19, fontFamily: 'Inter_400Regular' },
  step: { flexDirection: 'row', gap: 14, paddingVertical: 10 },
  stepTitle: { fontSize: 14, lineHeight: 20, fontFamily: 'Inter_500Medium' },
  stepNumber: { fontSize: 13 },
  number: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
});
