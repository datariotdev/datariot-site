import { usePalette } from '@design-system/palette';
import type { InsightCategoryId } from '@lib/insights';

/** Colours shared by the Insights hub and article pages; one accent, recessive lines. */
export function useInsightColors() {
    const p = usePalette();
    const dark = p.isDark;
    return {
        ...p,
        line: dark ? '#263548' : '#DDE6F0',
        accent: dark ? '#C9DFFA' : '#365A80',
        iconFill: dark ? '#1E3046' : '#EAF2FB',
        muted: dark ? '#ACBBD0' : '#51637A',
        surface: dark ? '#0E1017' : '#FFFFFF',
        quiet: dark ? '#121A26' : '#F3F7FC',
        // Chart marks: the story's bar in the strong step, the rest one step lighter on the same hue.
        markStrong: dark ? '#A8CBF5' : '#2E5683',
        markSoft: dark ? '#4F6A8C' : '#7D98B8',
        track: dark ? '#18212E' : '#EEF3F9',
    };
}

/** Covers stay dark in both themes, like the hub's hero, with a faint tint per field. */
export const COVER_GRADIENTS: Record<InsightCategoryId, [string, string]> = {
    health: ['#173A42', '#0A1519'],
    neuroscience: ['#2B2752', '#0E0C1C'],
    sport: ['#3B2E21', '#140F0A'],
    psychology: ['#1E3452', '#0A121E'],
    economics: ['#22352C', '#0B130F'],
    technology: ['#25303F', '#0B0F15'],
    science: ['#2A2F45', '#0C0E17'],
};

/** One ink per evidence level: [light theme, dark theme]. Always paired with the confidence bars, never colour alone. */
export const EVIDENCE_INK: Record<'established' | 'hypothesis' | 'opinion', [string, string]> = {
    established: ['#2E5683', '#A8CBF5'],
    hypothesis: ['#B8701A', '#EAAE5E'],
    opinion: ['#5F4FC0', '#A99AF2'],
};

/** One ink per field for data covers: [light theme, dark theme]. Muted, print-like, never neon. */
export const CATEGORY_INK: Record<InsightCategoryId, [string, string]> = {
    health: ['#C4513A', '#F0927A'],
    neuroscience: ['#5F4FC0', '#A99AF2'],
    sport: ['#B8701A', '#EAAE5E'],
    psychology: ['#2D5FA8', '#8CB3EC'],
    economics: ['#2D7A55', '#78C7A0'],
    technology: ['#46566C', '#AFBDD0'],
    science: ['#1E7090', '#71C2DE'],
};
