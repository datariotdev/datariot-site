export type ArgumentSide = 'FOR' | 'AGAINST' | 'NEUTRAL';

/** Debate comments keep their side in the text: "FOR:|…", or "AI_ORACLE:|FOR:|…" when Orvelis wrote it. */
export function parseArgument(value: unknown): { side: ArgumentSide; text: string; ai: boolean } {
    const match = /^(AI_ORACLE:\|)?(?:(FOR|AGAINST|NEUTRAL):\|)?([\s\S]*)$/.exec(typeof value === 'string' ? value : '')!;
    return { ai: !!match[1], side: (match[2] as ArgumentSide | undefined) ?? 'NEUTRAL', text: match[3] };
}
