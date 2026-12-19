import React from 'react';
import { Platform, View } from 'react-native';
import { Feather } from '@expo/vector-icons';

/**
 * Datariot's own line icons: thin square-ended strokes with dot and fill accents.
 * The web draws the SVG; native apps (no SVG renderer bundled) fall back to the closest Feather glyph.
 */
export type TechIconName =
  | 'history' | 'guide' | 'clip' | 'deep' | 'send' | 'go' | 'simple' | 'quiz' | 'new'
  | 'home' | 'insights' | 'chat' | 'plus' | 'close' | 'search' | 'check' | 'external' | 'wire'
  | 'back' | 'trash' | 'quote' | 'heart' | 'reply' | 'play' | 'thesis' | 'bookmark' | 'pen' | 'out' | 'spark' | 'bulb' | 'clock';

const DOT = { strokeLinecap: 'round', strokeWidth: 2.2 } as const;

const paths: Record<TechIconName, React.ReactNode> = {
  history: <>
    <circle cx="12" cy="12" r="8.5" strokeDasharray="0.1 3.2" strokeLinecap="round" strokeWidth="2" />
    <path d="M12 7.5V12l3.4 2.2" /><path d="M12 2.2v1.6" strokeWidth="2" />
  </>,
  guide: <>
    <path d="M7.5 4H4v16h3.5M16.5 4H20v16h-3.5" />
    <path d="M9.9 9.5a2.2 2.2 0 1 1 3.2 2c-.7.4-1.1.9-1.1 1.7" />
    <circle cx="12" cy="16.4" r="1" fill="currentColor" stroke="none" />
  </>,
  clip: <>
    <path d="M4 8.5V4h4.5M15.5 4H20v4.5M20 15.5V20h-4.5M8.5 20H4v-4.5" />
    <path d="M10 8.8l5.2 3.2-5.2 3.2z" fill="currentColor" stroke="none" />
  </>,
  deep: <>
    <path d="M8.1 7.3l7.8-1.1M7 9.3l3.9 6.9M17.1 8.2l-3.9 8" />
    <circle cx="6" cy="7.6" r="2.2" /><circle cx="18" cy="5.9" r="2.2" fill="currentColor" /><circle cx="12" cy="18.2" r="2.2" />
  </>,
  send: <>
    <path d="M12 4.5v10M7.5 9 12 4.5 16.5 9" />
    <path d="M12 18.2v.01M12 21.2v.01" {...DOT} />
  </>,
  go: <>
    <path d="M3.5 12h.01M7 12h.01" {...DOT} />
    <path d="M10.5 12H20M15.5 7.5 20 12l-4.5 4.5" />
  </>,
  simple: <>
    <path d="M4 7h16M4 12h10M4 17h5" />
    <circle cx="18.5" cy="17" r="1.6" fill="currentColor" stroke="none" />
  </>,
  quiz: <>
    <rect x="3" y="8.5" width="5" height="7" fill="currentColor" stroke="none" />
    <rect x="9.5" y="8.5" width="5" height="7" fill="currentColor" stroke="none" />
    <rect x="16.5" y="9.3" width="4" height="5.4" />
  </>,
  new: <>
    <path d="M13 4H4v16h16v-9" />
    <path d="M17.5 3.5l3 3-7.5 7.5H10v-3z" />
  </>,
  home: <>
    <path d="M4 10.8 12 4.5l8 6.3V20H4z" />
    <circle cx="12" cy="14.6" r="1.7" fill="currentColor" stroke="none" />
  </>,
  insights: <>
    <path d="M6 3h8.5L19 7.5V21H6z" /><path d="M14.5 3v4.5H19" />
    <path d="M9.5 17.5v-3M12.5 17.5v-6M15.5 17.5v-4.2" />
  </>,
  chat: <>
    <path d="M4 6.8A2.8 2.8 0 0 1 6.8 4h10.4A2.8 2.8 0 0 1 20 6.8v7.4a2.8 2.8 0 0 1-2.8 2.8H10l-4.6 3.6V17A2.6 2.6 0 0 1 4 14.6z" />
    <path d="M8.6 10.6h.01M12 10.6h.01M15.4 10.6h.01" strokeLinecap="round" strokeWidth="2.3" />
  </>,
  plus: <path d="M12 6v12M6 12h12" />,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  search: <>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="M15 15l5 5" />
    <path d="M8 10.5h.01" {...DOT} />
  </>,
  check: <path d="M5 12.5l4.2 4.2L19 7" />,
  external: <>
    <path d="M18 13.5V20H4V6h6.5" />
    <path d="M14 4h6v6M20 4l-8.5 8.5" />
  </>,
  wire: <>
    <path d="M3 12h3.5l2-5 3.5 10 2.5-7 1.5 2H21" />
    <path d="M21 5.5v.01" {...DOT} />
  </>,
  back: <>
    <path d="M20.5 12h.01M17 12h.01" {...DOT} />
    <path d="M13.5 12H4M8.5 7.5 4 12l4.5 4.5" />
  </>,
  trash: <>
    <path d="M4 6.5h16M9.5 6.5V4h5v2.5M6.5 6.5l1 13.5h9l1-13.5" />
    <path d="M10.5 10.5v6M13.5 10.5v6" />
  </>,
  quote: <path d="M4 6h6v6l-3 6H5l2-6H4zM14 6h6v6l-3 6h-2l2-6h-3z" fill="currentColor" stroke="none" />,
  heart: <path d="M12 19.5 4.6 12.1a4.3 4.3 0 0 1 6.1-6.1L12 7.3l1.3-1.3a4.3 4.3 0 0 1 6.1 6.1z" />,
  reply: <>
    <path d="M4 5h16v11H9.5L4 20z" /><path d="M8 10.5h8" />
  </>,
  play: <>
    <rect x="3.5" y="4.5" width="17" height="15" />
    <path d="M10 9l5 3-5 3z" fill="currentColor" stroke="none" />
  </>,
  thesis: <>
    <path d="M6 3h8.5L19 7.5V21H6z" /><path d="M14.5 3v4.5H19" />
    <path d="M8.8 10.5h2.8v2.8l-1.4 2.2H9l.9-2.2H8.8zM13 10.5h2.8v2.8l-1.4 2.2h-1.2l.9-2.2H13z" fill="currentColor" stroke="none" />
    <path d="M9 18.5h6.5" />
  </>,
  bookmark: <>
    <path d="M6 3.5h12V21l-6-4.5L6 21z" />
    <circle cx="12" cy="9.5" r="1.6" fill="currentColor" stroke="none" />
  </>,
  pen: <>
    <path d="M4.5 19.5l1-4.5L15.5 5l3.5 3.5-10 10z" /><path d="M13 7.5l3.5 3.5" />
  </>,
  out: <>
    <path d="M7 17 17 7M9 7h8v8" />
  </>,
  spark: <path d="M12 3.5c.6 4.6 3.9 7.9 8.5 8.5-4.6.6-7.9 3.9-8.5 8.5-.6-4.6-3.9-7.9-8.5-8.5 4.6-.6 7.9-3.9 8.5-8.5z" />,
  bulb: <>
    <path d="M9.5 17.5h5M10.5 20.5h3" />
    <path d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.5.4.7.9.7 1.5h5c0-.6.2-1.1.7-1.5A5.5 5.5 0 0 0 12 3.5z" />
  </>,
  clock: <>
    <circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3.4 2.2" />
  </>,
};

const fallback: Record<TechIconName, React.ComponentProps<typeof Feather>['name']> = {
  history: 'clock', guide: 'help-circle', clip: 'film', deep: 'share-2', send: 'arrow-up', go: 'arrow-right',
  simple: 'align-left', quiz: 'bar-chart-2', new: 'edit-3', home: 'home', insights: 'file-text', chat: 'message-square',
  plus: 'plus', close: 'x', search: 'search', check: 'check', external: 'external-link', wire: 'activity',
  back: 'arrow-left', trash: 'trash-2', quote: 'message-square', heart: 'heart', reply: 'message-square', play: 'play-circle',
  thesis: 'file-text', bookmark: 'bookmark', pen: 'edit-3', out: 'arrow-up-right', spark: 'star', bulb: 'zap', clock: 'clock',
};

export function TechIcon({ name, size = 22, color, strokeWidth = 1.6, filled = false }: { name: TechIconName; size?: number; color: string; strokeWidth?: number; filled?: boolean }) {
  if (Platform.OS !== 'web') return <Feather name={fallback[name]} size={size} color={color} />;
  return (
    <View style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? color : 'none'} stroke={color} strokeWidth={strokeWidth}
        strokeLinecap="square" strokeLinejoin="miter" style={{ display: 'block', color }}>
        {paths[name]}
      </svg>
    </View>
  );
}
