import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { OrvelisMark } from '../UI/OrvelisMark';
import { TechIcon } from '../UI/TechIcon';
import { LOGO_ICE, LOGO_INK } from '../Navigation/navigationColors';

const CLIP_HINTS = ['Is this real or staged?', 'What does it leave out?', 'Explain it like I’m 12', 'Who made this, and why?'];
const CHAT_HINTS = ['Go deeper on that', 'What’s the best counterargument?', 'Give me a real-life example', 'Quiz me on this'];

type Props = {
  dark: boolean; loading: boolean; watching: boolean; clipTitle?: string;
  /** Opens the composer; the hint on screen becomes its placeholder. */
  onOpen: (hint: string) => void;
};

/** The folded composer: a full-width bar that cycles through questions worth asking next. */
export function OrvelisAskBar({ dark, loading, watching, clipTitle, onOpen }: Props) {
  const hints = clipTitle ? CLIP_HINTS : CHAT_HINTS;
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (loading) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % hints.length), 3200);
    return () => clearInterval(timer);
  }, [loading, hints.length]);
  const hint = hints[index % hints.length];

  // A soft sheen crosses the bar every few seconds.
  const [width, setWidth] = useState(0);
  const sweep = useSharedValue(-1);
  useEffect(() => {
    if (!width) return;
    sweep.value = -1;
    sweep.value = withRepeat(withSequence(withDelay(900, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) })), withTiming(-1, { duration: 0 })), -1);
  }, [width, sweep]);
  const sheen = useAnimatedStyle(() => ({ transform: [{ translateX: -160 + (sweep.value + 1) / 2 * (width + 320) }] }));

  const label = loading ? 'ORVELIS' : clipTitle ? 'ASK ORVELIS · CLIP' : 'ASK ORVELIS';
  const line = loading ? (watching ? 'Watching the clip…' : 'Answering…') : hint;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={clipTitle ? 'Ask another question about this video' : 'Ask another question'}
      accessibilityHint={loading ? undefined : `Suggestion: ${hint}`} onPress={() => onOpen(hint)}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={({ pressed }) => [styles.bar, { backgroundColor: dark ? '#1E2838' : LOGO_INK, borderColor: dark ? '#33415A' : LOGO_INK, transform: [{ scale: pressed ? .98 : 1 }] }]}>
      {width > 0 && <Animated.View pointerEvents="none" style={[styles.sheen, sheen]}>
        <LinearGradient colors={['rgba(219,232,248,0)', 'rgba(219,232,248,.13)', 'rgba(219,232,248,0)']} start={{ x: 0, y: .2 }} end={{ x: 1, y: .8 }} style={StyleSheet.absoluteFill} />
      </Animated.View>}
      <View style={styles.mark}><OrvelisMark size={19} color={LOGO_ICE} coreColor="#7DA5D9" thinking={loading} /></View>
      <View style={styles.copy}>
        <Text numberOfLines={1} style={styles.label}>{label}</Text>
        <View style={styles.ticker}>
          <Animated.Text key={line} entering={FadeInDown.duration(380)} exiting={FadeOutUp.duration(240)} numberOfLines={1}
            style={[styles.line, { opacity: loading ? .7 : 1 }]}>{line}</Animated.Text>
        </View>
      </View>
      <View style={styles.go}><TechIcon name="chat" size={17} color={LOGO_INK} /></View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { height: 58, borderRadius: 29, borderWidth: 1, paddingLeft: 7, paddingRight: 7, flexDirection: 'row', alignItems: 'center', gap: 11, overflow: 'hidden',
    ...(Platform.OS === 'web' ? { boxShadow: '0 12px 28px rgba(20, 32, 52, .28), 0 2px 6px rgba(20, 32, 52, .14)' } : { elevation: 6 }) },
  sheen: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 150 },
  mark: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(219, 232, 248, .10)',
    borderWidth: 1, borderColor: 'rgba(219, 232, 248, .16)' },
  copy: { flex: 1, minWidth: 0 },
  label: { fontFamily: 'SpaceGrotesk_500Medium', fontSize: 10, letterSpacing: 1.6, color: LOGO_ICE, opacity: .55 },
  ticker: { height: 21, overflow: 'hidden', marginTop: 1 },
  line: { position: 'absolute', left: 0, right: 0, fontFamily: 'Inter_500Medium', fontSize: 15, lineHeight: 21, letterSpacing: -.15, color: LOGO_ICE },
  go: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: LOGO_ICE },
});
