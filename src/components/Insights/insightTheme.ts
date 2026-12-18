import { usePalette } from '@design-system/palette';

/** The logo's ice. Used sparingly: on buttons and icon chips, never as a ground for content. */
export const ICE = '#D9E4FF';
export const INK = '#07080C';

/**
 * Colours shared by the Insights hub and article pages: black and white for nearly everything,
 * with the logo's ice reserved for buttons and the odd icon. Lines and fills are neutral greys.
 */
export function useInsightColors() {
    const p = usePalette();
    const dark = p.isDark;
    return {
        ...p,
        line: dark ? 'rgba(255,255,255,0.09)' : 'rgba(7,8,12,0.09)',
        // Platform accent: black in light mode (with ice type on top), ice in dark mode.
        accent: p.accent,
        onAccent: p.onAccent,
        iconFill: dark ? 'rgba(255,255,255,0.07)' : 'rgba(7,8,12,0.05)',
        muted: dark ? 'rgba(238,238,240,0.62)' : 'rgba(7,8,12,0.6)',
        surface: dark ? '#111318' : '#FFFFFF',
        quiet: dark ? 'rgba(255,255,255,0.05)' : 'rgba(7,8,12,0.04)',
        chip: dark ? 'rgba(255,255,255,0.08)' : 'rgba(7,8,12,0.06)',
        // Chart marks: the story's bar in full ink, the rest a quiet grey.
        markStrong: dark ? '#EEEEF0' : INK,
        markSoft: dark ? 'rgba(255,255,255,0.22)' : 'rgba(7,8,12,0.16)',
        track: dark ? 'rgba(255,255,255,0.06)' : 'rgba(7,8,12,0.05)',
        ice: ICE,
        onIce: INK,
    };
}
