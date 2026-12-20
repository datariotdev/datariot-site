import { useLayoutViewport } from '@components/Layout/useLayoutViewport';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, Modal, Pressable, ScrollView, KeyboardAvoidingView, Platform, StyleSheet, Keyboard } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { LOGO_ICE, LOGO_INK } from '../../components/Navigation/navigationColors';
import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { OrvelisGuide, OrvelisWelcome, orvelisPalette } from '../../components/AI/OrvelisWelcome';
import { TechIcon } from '../../components/UI/TechIcon';
import { OrvelisVideoPicker, type Clip } from '../../components/AI/OrvelisVideoPicker';
import { OrvelisMark } from '../../components/UI/OrvelisMark';
import { useTheme } from '../../components/Theme/ThemeProvider';
import { askAboutClip, chatWithAI, getClipAnalysis, hasRecentClipAnalysis, orvelisErrorMessage, prepareClip } from '../../lib/ai/client';
import { FEATURED_PROMPT } from '../../lib/ai/featuredPrompt';
import { getInsight, orvelisContext, type Insight } from '../../lib/insights';

/** `prompt` is what the model saw when it differs from what the reader typed (article context). */
type Message = { id: string; role: 'user' | 'assistant'; content: string; prompt?: string; clip?: Clip; error?: boolean };
let counter = 0;
const makeId = () => String(Date.now()) + '-' + ++counter;
const ICE = '#7DA5D9';

/** Answers use light Markdown: render **bold**, headings and bullet lines instead of showing the marks. */
function RichText({ text, color }: { text: string; color: string }) {
  const inline = (line: string, key: string) => line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    /^\*\*[^*]+\*\*$/.test(part)
      ? <Text key={key + i} style={{ fontFamily: 'Inter_600SemiBold' }}>{part.slice(2, -2)}</Text>
      : part);
  return <View style={{ gap: 8 }}>
    {text.replace(/\n{3,}/g, '\n\n').split('\n').map((raw, i) => {
      const line = raw.trimEnd();
      if (!line.trim()) return null;
      const heading = /^#{1,4}\s+(.*)$/.exec(line);
      if (heading) return <Text key={i} selectable style={{ color, fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 22, marginTop: 4 }}>{inline(heading[1].replace(/\*\*/g, ''), 'h' + i)}</Text>;
      const bullet = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
      if (bullet) return <View key={i} style={{ flexDirection: 'row', gap: 9, paddingLeft: 2 }}>
        <Text style={{ color, fontSize: 14, lineHeight: 22 }}>{/^\s*\d/.test(line) ? line.trim().split(/\s/)[0] : '•'}</Text>
        <Text selectable style={{ color, fontSize: 14, lineHeight: 22, flex: 1 }}>{inline(bullet[1], 'b' + i)}</Text>
      </View>;
      return <Text key={i} selectable style={{ color, fontSize: 14, lineHeight: 22 }}>{inline(line, 'p' + i)}</Text>;
    })}
  </View>;
}

export default function AIScreen() {
  const router = useRouter();
  const { starter, insight: insightParam, ask } = useLocalSearchParams<{ starter?: string; insight?: string; ask?: string }>();
  const { mode } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useLayoutViewport();
  const input = useRef<React.ElementRef<typeof TextInput>>(null);
  const [inputFocused, setInputFocused] = useState(false);
  // The docked composer starts one line tall and grows with what is typed.
  const [inputHeight, setInputHeight] = useState(26);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const dark = mode === 'dark';
  const { bg, ink, muted, faint, surface, border, primary, onPrimary, wash, field } = orvelisPalette(dark);
  const [clip, setClip] = useState<Clip | null>(null);
  const [choosingVideo, setChoosingVideo] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  // True while Orvelis is still watching a freshly picked clip, before it can answer.
  const [watching, setWatching] = useState(false);
  // In a conversation the composer folds into a floating chat button until the reader wants another question.
  const [dockOpen, setDockOpen] = useState(true);
  const [deepThink, setDeepThink] = useState(false);
  const [history, setHistory] = useState<Message[][]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [article, setArticle] = useState<Insight | null>(null);
  const messagesRef = useRef<Message[]>([]);
  messagesRef.current = messages;
  const welcomeScroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const isWelcome = !showHistory && messages.length === 0;
  const list = useRef<FlatList<Message>>(null);
  const busy = useRef(false);
  useFocusEffect(useCallback(() => {
    if (starter !== FEATURED_PROMPT.id) return;
    setDraft(FEATURED_PROMPT.question);
    setShowHistory(false);
    router.setParams({ starter: undefined });
    input.current?.focus();
  }, [router, starter]));

  // Opened from an Insights article: start a fresh chat that carries the article as context.
  useFocusEffect(useCallback(() => {
    const opened = getInsight(typeof insightParam === 'string' ? insightParam : undefined);
    if (!opened) return;
    if (messagesRef.current.length) setHistory(prev => [messagesRef.current, ...prev]);
    setMessages([]);
    setClip(null);
    setArticle(opened);
    setDraft(typeof ask === 'string' ? ask.slice(0, 500) : '');
    setShowHistory(false);
    welcomeScroll.current?.scrollTo({ y: 0, animated: false });
    router.setParams({ insight: undefined, ask: undefined });
    input.current?.focus();
  }, [router, insightParam, ask]));

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardOpen(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardOpen(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const bottomTabHeight = 52 + Math.max(insets.bottom, 8);
  const wide = Platform.OS === 'web' && width > 768;
  const bottomComposerMargin = wide ? 24 : keyboardOpen ? 8 : bottomTabHeight + 8;
  // Phones keep the composer within thumb reach; wide screens centre it under the wordmark.
  const composerInline = isWelcome && wide;

  const newChat = useCallback(() => {
    if (messages.length) setHistory(prev => [messages, ...prev]);
    setMessages([]);
    setDraft('');
    setArticle(null);
    setDeepThink(false);
    setDockOpen(true);
    welcomeScroll.current?.scrollTo({ y: 0, animated: false });
    setClip(null);
    setShowHistory(false);
  }, [messages]);

  const send = useCallback(async (suggestion?: string) => {
    const question = (suggestion ?? draft).trim();
    if (!question || busy.current) return;
    busy.current = true;
    setDraft('');
    setDockOpen(false);
    Keyboard.dismiss();
    const previous = messages.map(m => ({ role: m.role, content: m.prompt ?? m.content }));
    const withContext = article && !messages.some(m => m.prompt) ? `Reader's question: ${question}\n\n${orvelisContext(article)}` : undefined;
    setMessages(prev => [...prev, { id: makeId(), role: 'user', content: question, prompt: withContext, clip: clip ?? undefined }]);
    setLoading(true);
    try {
      const prompt = withContext ?? question;
      const request = deepThink ? 'Think carefully and examine the reasoning. ' + prompt : prompt;
      if (clip && !hasRecentClipAnalysis(clip.id)) {
        setWatching(true);
        try { await getClipAnalysis(clip.id); } finally { setWatching(false); }
      }
      const answer = clip ? (await askAboutClip(clip.id, request, previous)).content : await chatWithAI(request, previous);
      setMessages(prev => [...prev, { id: makeId(), role: 'assistant', content: answer }]);
    } catch (error) {
      setDraft(question);
      setDockOpen(true);
      setMessages(prev => [...prev, { id: makeId(), role: 'assistant', content: orvelisErrorMessage(error), error: true }]);
    } finally {
      busy.current = false;
      setLoading(false);
      setTimeout(() => list.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [draft, messages, deepThink, article, clip]);

  const choosePrompt = (prompt: string) => {
    setDraft(prompt);
    input.current?.focus();
    welcomeScroll.current?.scrollTo({ y: 0, animated: true });
  };
  const compact = keyboardOpen;
  const canSend = !!draft.trim() && !loading;
  const composer = (
    <View style={[styles.composer, { backgroundColor: field, borderColor: inputFocused ? border : 'transparent', marginHorizontal: composerInline ? 0 : 14 }, !composerInline && styles.composerDocked]}>
      {clip && <View style={[styles.context, { backgroundColor: wash }]}>
        <TechIcon name="clip" size={16} color={ink} />
        <Text numberOfLines={1} style={[styles.contextText, { color: ink }]}>{clip.title}</Text>
        {isWelcome && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Remove video" hitSlop={10} onPress={() => setClip(null)}>
          <TechIcon name="close" size={15} color={muted} />
        </TouchableOpacity>}
      </View>}
      {article && <View style={[styles.context, { backgroundColor: wash }]}>
        <Feather name="file-text" size={14} color={muted} />
        <Text numberOfLines={1} style={[styles.contextText, { color: ink }]}>Discussing: {article.title}</Text>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Stop using the article as context" hitSlop={10} onPress={() => setArticle(null)}>
          <Feather name="x" size={15} color={muted} />
        </TouchableOpacity>
      </View>}
      <TextInput ref={input} testID="orvelis-composer-input" accessibilityLabel="Message Orvelis" onFocus={() => setInputFocused(true)} onBlur={() => setInputFocused(false)}
        multiline value={draft} onChangeText={setDraft} placeholder={clip ? 'Ask about this video…' : article ? 'Ask about this article…' : isWelcome ? 'Message Orvelis…' : 'Ask a follow-up…'}
        placeholderTextColor={faint} style={[styles.input, !composerInline && styles.inputDocked, !composerInline && { height: inputHeight }, { color: ink }]} textAlignVertical="top"
        numberOfLines={1} onContentSizeChange={e => setInputHeight(Math.min(120, Math.max(26, Math.ceil(e.nativeEvent.contentSize.height))))} />
      <View style={styles.composerActions}>
        {isWelcome && !article && !clip && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Add a clip" onPress={() => { Keyboard.dismiss(); setChoosingVideo(true); }}
          style={styles.tool}>
          <TechIcon name="clip" size={17} color={muted} />
          <Text style={[styles.toolLabel, { color: muted }]}>Clip</Text>
        </TouchableOpacity>}
        <TouchableOpacity accessibilityRole="switch" accessibilityLabel="Deep Think" accessibilityHint="Examine reasoning and trade-offs more carefully"
          aria-checked={deepThink} accessibilityState={{ checked: deepThink }} onPress={() => setDeepThink(v => !v)}
          style={[styles.tool, { backgroundColor: deepThink ? primary : 'transparent' }]}>
          <TechIcon name="deep" size={17} color={deepThink ? onPrimary : muted} />
          <Text style={[styles.toolLabel, { color: deepThink ? onPrimary : muted }]}>Deep Think</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Send message" accessibilityState={{ disabled: !canSend }}
          disabled={!canSend} onPress={() => send()} style={[styles.send, { backgroundColor: canSend ? primary : wash }]}>
          <TechIcon name="send" size={20} color={canSend ? onPrimary : faint} />
        </TouchableOpacity>
      </View>
      {deepThink && <Text style={[styles.composerHint, { color: muted }]}>Orvelis will examine the reasoning and trade-offs.</Text>}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={showHistory ? 'Back to chat' : 'Chat history'} disabled={loading}
            onPress={() => setShowHistory(v => !v)} style={[styles.headerButton, { opacity: loading ? .45 : 1 }]}>
            {showHistory ? <Feather name="arrow-left" size={17} color={muted} /> : <TechIcon name="history" size={18} color={muted} />}
            <Text style={[styles.navLabel, { color: muted }]}>{showHistory ? 'Back' : 'History'}</Text>
          </TouchableOpacity>
          <View style={styles.headerEnd}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="How to use Orvelis" onPress={() => setShowGuide(true)} style={styles.headerButton}>
              <TechIcon name="guide" size={17} color={muted} />
              <Text style={[styles.navLabel, { color: muted }]}>Guide</Text>
            </TouchableOpacity>
            {(!isWelcome || !!clip || !!article) && <TouchableOpacity accessibilityRole="button" accessibilityLabel="New chat" disabled={loading} onPress={newChat}
              style={[styles.iconButton, { backgroundColor: primary, opacity: loading ? .45 : 1 }]}>
              <TechIcon name="new" size={17} color={onPrimary} />
            </TouchableOpacity>}
          </View>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.body, { paddingBottom: composerInline ? 0 : bottomComposerMargin }]}>
          {showHistory ? (
            <FlatList
              style={styles.body}
              data={history}
              keyExtractor={(_, i) => String(i)}
              contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 20 }}
              ListHeaderComponent={<Text style={[styles.sectionTitle, { color: muted }]}>RECENT CONVERSATIONS</Text>}
              ListEmptyComponent={<Text style={{ color: muted, marginTop: 24 }}>Start a new chat to keep your previous conversation here for this session.</Text>}
              renderItem={({ item, index }) => (
                <TouchableOpacity style={[styles.historyRow, { borderBottomColor: border }]} onPress={() => { if (messages.length) setHistory(prev => [messages, ...prev.filter((_, i) => i !== index)]); else setHistory(prev => prev.filter((_, i) => i !== index)); setMessages(item); setDockOpen(false); setClip(item[0]?.clip ?? null); setArticle(null); setDraft(''); setShowHistory(false); }}>
                  <Feather name="message-circle" size={17} color={muted} />
                  <Text numberOfLines={1} style={{ color: ink, flex: 1, fontSize: 14 }}>{item.find(m => m.role === 'user')?.content ?? 'Conversation'}</Text>
                  <Feather name="chevron-right" size={16} color={muted} />
                </TouchableOpacity>
              )}
            />
          ) : isWelcome ? (
            <ScrollView ref={welcomeScroll} style={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
              contentContainerStyle={[styles.welcomeContent, { paddingTop: compact ? 8 : wide ? Math.max(18, Math.min(126, height * .13)) : 10, paddingBottom: composerInline ? bottomComposerMargin + 18 : 18 }]}>
              <OrvelisWelcome dark={dark} compact={compact} short={!wide && height < 800} composer={composerInline ? composer : null} context={clip ? 'video' : article ? 'article' : null}
                onChoosePrompt={(prompt, now) => now ? send(prompt) : choosePrompt(prompt)}
                onBrowseVideos={() => { Keyboard.dismiss(); setChoosingVideo(true); }} />
            </ScrollView>
          ) : (
            <FlatList ref={list} style={styles.body} data={messages} keyExtractor={m => m.id} contentContainerStyle={styles.chatList}
              onScrollBeginDrag={() => { if (dockOpen && !draft.trim() && !loading) { Keyboard.dismiss(); setDockOpen(false); } }}
              onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
              renderItem={({ item }) => (
                <View style={[styles.message, item.role === 'user' ? { alignSelf: 'flex-end', backgroundColor: wash, borderRadius: 18, padding: 13, maxWidth: '87%' } : { alignSelf: 'stretch' }]}>
                  {item.role === 'assistant' && <View style={styles.assistantLabel}><OrvelisMark size={18} color={ICE} /><Text style={{ color: muted, fontSize: 11, fontWeight: '600', letterSpacing: 1 }}>ORVELIS</Text></View>}
                  {item.role === 'assistant' && !item.error ? <RichText text={item.content} color={ink} /> : <Text selectable style={{ color: ink, fontSize: 14, lineHeight: 22 }}>{item.content}</Text>}
                </View>
              )}
              ListFooterComponent={loading ? <View accessibilityRole="progressbar" accessibilityLabel="Orvelis is thinking" style={styles.thinking}><OrvelisMark size={18} thinking color={ICE} /><Text style={{ color: muted, fontSize: 12 }}>{watching ? 'Watching the clip…' : deepThink ? 'Looking a little deeper…' : 'Thinking it through…'}</Text></View> : undefined}
            />
          )}

          {isWelcome && !composerInline && composer}
          {!isWelcome && !showHistory && (dockOpen
            ? <Animated.View key="dock" entering={FadeInDown.springify().damping(18).stiffness(220)} exiting={FadeOut.duration(120)}>{composer}</Animated.View>
            : <Animated.View key="bar" entering={FadeInDown.springify().damping(16).stiffness(240)} exiting={FadeOut.duration(100)}
                style={[styles.barWrap, { marginHorizontal: composerInline ? 0 : 14 }]}>
              <Pressable accessibilityRole="button" accessibilityLabel={clip ? 'Ask another question about this video' : 'Ask another question'}
                onPress={() => { setDockOpen(true); setTimeout(() => input.current?.focus(), 260); }}
                style={({ pressed }) => [styles.bar, { backgroundColor: dark ? '#1E2838' : LOGO_INK, borderColor: dark ? '#33415A' : LOGO_INK, transform: [{ scale: pressed ? .98 : 1 }] }]}>
                <OrvelisMark size={20} color={LOGO_ICE} coreColor={ICE} thinking={loading} />
                <Text numberOfLines={1} style={[styles.barText, { color: LOGO_ICE, opacity: loading ? .6 : .92 }]}>
                  {loading ? (watching ? 'Watching the clip…' : 'Orvelis is answering…') : clip ? 'Ask more about this clip' : 'Ask a follow-up'}
                </Text>
                {clip && !loading && <View style={styles.barChip}>
                  <TechIcon name="clip" size={12} color={LOGO_ICE} />
                  <Text numberOfLines={1} style={[styles.barChipText, { color: LOGO_ICE }]}>{clip.title}</Text>
                </View>}
                <View style={[styles.barGo, { backgroundColor: LOGO_ICE }]}><TechIcon name="chat" size={17} color={LOGO_INK} /></View>
              </Pressable>
            </Animated.View>)}
        </KeyboardAvoidingView>
      </SafeAreaView>
      {choosingVideo && <OrvelisVideoPicker dark={dark} onClose={() => setChoosingVideo(false)}
        onChoose={selected => { setClip(selected); prepareClip(selected.id); setChoosingVideo(false); welcomeScroll.current?.scrollTo({ y: 0 }); }} />}
      <Modal visible={showGuide} transparent animationType="fade" onRequestClose={() => setShowGuide(false)}>
        <View style={[styles.guideBackdrop, { paddingTop: Math.max(insets.top, 24), paddingBottom: Math.max(insets.bottom, 24) }]}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close guide" onPress={() => setShowGuide(false)} />
          <View accessibilityViewIsModal style={[styles.guideSheet, { backgroundColor: surface, borderColor: border }]}>
            <View style={styles.guideHeader}>
              <Text accessibilityRole="header" style={[styles.guideTitle, { color: ink }]}>How to use Orvelis</Text>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close guide" onPress={() => setShowGuide(false)} style={[styles.roundButton, { borderColor: border }]}>
                <Feather name="x" size={22} color={ink} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.guideScroll}><OrvelisGuide dark={dark} /></ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  header: { height: 54, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 18 },
  headerButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40 },
  navLabel: { fontSize: 14, fontFamily: 'SpaceGrotesk_500Medium' },
  headerEnd: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  roundButton: { width: 41, height: 41, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minHeight: 0 },
  welcomeContent: { paddingHorizontal: 22, flexGrow: 1 },
  composerHint: { fontSize: 12, lineHeight: 17, marginTop: 8 },
  context: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', maxWidth: '100%', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 10 },
  contextText: { flexShrink: 1, fontSize: 12, fontWeight: '600' },
  barWrap: { paddingTop: 6 },
  bar: { height: 52, borderRadius: 26, borderWidth: 1, paddingLeft: 16, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 11,
    ...(Platform.OS === 'web' ? { boxShadow: '0 12px 28px rgba(20, 32, 52, .28), 0 2px 6px rgba(20, 32, 52, .14)' } : { elevation: 4 }) },
  barText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 15, letterSpacing: -.1 },
  barChip: { maxWidth: 120, backgroundColor: 'rgba(219, 232, 248, .12)', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 },
  barChipText: { fontSize: 11.5, fontFamily: 'Inter_500Medium', flexShrink: 1 },
  barGo: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  guideBackdrop: { flex: 1, backgroundColor: 'rgba(15, 25, 40, .28)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18 },
  guideSheet: { width: '100%', maxWidth: 520, maxHeight: '90%', borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  guideHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 22, paddingRight: 14, paddingTop: 14, paddingBottom: 8 },
  guideTitle: { fontFamily: 'Outfit_500Medium', fontSize: 23, letterSpacing: -.6, flexShrink: 1 },
  guideScroll: { paddingHorizontal: 22, paddingBottom: 22 },
  assistantLabel: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 10 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 16 },
  sectionTitle: { fontSize: 10, letterSpacing: 2, fontWeight: '700', marginBottom: 11 },

  historyRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1 },
  chatList: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20, gap: 14 },
  message: { marginBottom: 6 },
  composer: { borderWidth: 1, borderRadius: 24, paddingHorizontal: 12, paddingTop: 15, paddingBottom: 9 },
  input: { minHeight: 50, maxHeight: 125, fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 23, padding: 0, marginHorizontal: 4, ...(Platform.OS === 'web' ? { outlineWidth: 0 } : {}) },
  inputDocked: { minHeight: 26 },
  composerDocked: { paddingTop: 13, paddingBottom: 8 },
  composerActions: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 8, flexWrap: 'wrap' },
  tool: { minHeight: 37, borderRadius: 19, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  toolLabel: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 13 },
  send: { marginLeft: 'auto', width: 38, height: 38, borderRadius: 19, justifyContent: 'center', alignItems: 'center' }
});
