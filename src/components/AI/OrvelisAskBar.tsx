import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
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

// A glass capsule ringed by a slowly turning ice-light edge; the light gathers while Orvelis is working.
const CSS = `
@property --oab-a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes oab-turn { to { --oab-a: 360deg; } }
@keyframes oab-in { from { opacity: 0; transform: translateY(9px); filter: blur(3px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes oab-rise { from { opacity: 0; transform: translateY(14px) scale(.97); } to { opacity: 1; transform: none; } }
.oab { position: relative; animation: oab-rise .45s cubic-bezier(.2,.9,.25,1.15) both; }
.oab-light { --oab-c: conic-gradient(from var(--oab-a), #DBE8F8, #7DA5D9, #B9C3FF, #8ED6F5, #DBE8F8 40%, rgba(219,232,248,.25) 55%, #9DBBE6 75%, #DBE8F8);
  position: absolute; inset: 0; border-radius: 999px; background: var(--oab-c); animation: oab-turn 7s linear infinite; pointer-events: none; }
.oab-glow { filter: blur(16px); opacity: .5; transform: scale(.98) translateY(4px); transition: opacity .5s ease; }
.oab-ring { padding: 2px; -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask-composite: exclude; }
.oab[data-busy="1"] .oab-light { animation-duration: 2.2s; }
.oab[data-busy="1"] .oab-glow { opacity: .8; }
.oab-pill { position: relative; display: flex; align-items: center; gap: 12px; width: 100%; height: 56px; padding: 0 7px 0 9px; border: 0; border-radius: 999px;
  cursor: pointer; font: inherit; text-align: left; -webkit-backdrop-filter: blur(22px) saturate(1.6); backdrop-filter: blur(22px) saturate(1.6);
  transition: transform .18s ease; -webkit-tap-highlight-color: transparent; }
.oab-pill:active { transform: scale(.985); }
.oab-pill:focus-visible { outline: 2px solid #7DA5D9; outline-offset: 3px; }
.oab-mark { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; flex: none; }
.oab-text { flex: 1; min-width: 0; height: 22px; overflow: hidden; position: relative; }
.oab-line { position: absolute; inset: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-family: Inter_500Medium, Inter, system-ui, sans-serif;
  font-size: 15px; line-height: 22px; letter-spacing: -.15px; animation: oab-in .45s cubic-bezier(.2,.8,.2,1) both; }
.oab-go { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; flex: none; }
@media (prefers-reduced-motion: reduce) { .oab-light { animation: none; } .oab-line, .oab { animation: none; } }
`;

export function OrvelisAskBar({ dark, loading, watching, clipTitle, onOpen }: Props) {
  const hints = clipTitle ? CLIP_HINTS : CHAT_HINTS;
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (loading) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % hints.length), 3400);
    return () => clearInterval(timer);
  }, [loading, hints.length]);
  const hint = hints[index % hints.length];
  const line = loading ? (watching ? 'Watching the clip…' : 'Orvelis is thinking…') : hint;
  const ink = dark ? '#F2F2F4' : '#18191C';
  const label = clipTitle ? 'Ask another question about this video' : 'Ask another question';

  if (Platform.OS === 'web') {
    return <div className="oab" data-busy={loading ? '1' : '0'}>
      <style>{CSS}</style>
      <div className="oab-light oab-glow" />
      <button type="button" className="oab-pill" aria-label={label} title={loading ? undefined : hint} onClick={() => onOpen(hint)}
        style={{ background: dark ? 'rgba(24, 26, 31, .72)' : 'rgba(255, 255, 255, .74)',
          boxShadow: dark ? 'inset 0 1px 0 rgba(255,255,255,.08), 0 10px 30px rgba(0,0,0,.35)' : 'inset 0 1px 0 rgba(255,255,255,.9), 0 10px 30px rgba(40,54,76,.14)' }}>
        <span className="oab-light oab-ring" />
        <span className="oab-mark" style={{ background: dark ? 'rgba(219,232,248,.08)' : 'rgba(40,54,76,.06)' }}>
          <OrvelisMark size={20} color={dark ? LOGO_ICE : LOGO_INK} coreColor="#7DA5D9" thinking={loading} />
        </span>
        <span className="oab-text"><span key={line} className="oab-line" style={{ color: loading ? (dark ? '#A6A8AE' : '#5E6168') : ink }}>{line}</span></span>
        <span className="oab-go" style={{ background: dark ? LOGO_ICE : LOGO_INK }}>
          <TechIcon name="send" size={19} color={dark ? LOGO_INK : LOGO_ICE} />
        </span>
      </button>
    </div>;
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => onOpen(hint)}
      style={({ pressed }) => [styles.bar, { backgroundColor: dark ? '#1C1E23' : '#FFFFFF', borderColor: dark ? '#3A4A63' : '#C9D8EC', transform: [{ scale: pressed ? .985 : 1 }] }]}>
      <OrvelisMark size={20} color={dark ? LOGO_ICE : LOGO_INK} coreColor="#7DA5D9" thinking={loading} />
      <Text numberOfLines={1} style={[styles.line, { color: ink }]}>{line}</Text>
      <View style={[styles.go, { backgroundColor: dark ? LOGO_ICE : LOGO_INK }]}><TechIcon name="send" size={19} color={dark ? LOGO_INK : LOGO_ICE} /></View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { height: 56, borderRadius: 28, borderWidth: 1.5, paddingLeft: 18, paddingRight: 7, flexDirection: 'row', alignItems: 'center', gap: 12, elevation: 6 },
  line: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 15, letterSpacing: -.15 },
  go: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});
