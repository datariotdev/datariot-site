import { usePalette } from '@design-system/palette';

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
