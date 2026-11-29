/**
 * Datariot Insights: long-form editorial pieces.
 *
 * Every factual sentence in an article is a `claim` that carries an evidence level and the
 * sources it rests on, so the page can show readers what is settled, what is still being
 * tested and what is our own view. `tests/insights-content.test.mjs` enforces the rules.
 */

/** established: replicated or consensus · hypothesis: supported but still tested · opinion: Datariot Editorial's view */
export type EvidenceLevel = 'established' | 'hypothesis' | 'opinion';

export type InsightCategoryId = 'health' | 'neuroscience' | 'sport' | 'psychology' | 'economics' | 'technology' | 'science';

export interface InsightSource {
    id: string;
    authors: string;
    year: number;
    title: string;
    venue: string;
    url: string;
    kind: 'study' | 'meta-analysis' | 'review' | 'consensus' | 'report';
}

export type InsightBlock =
    | { kind: 'heading'; text: string }
    | { kind: 'text'; text: string; cite?: string[] }
    | { kind: 'claim'; level: EvidenceLevel; text: string; cite?: string[] }
    | { kind: 'figure' };

export interface InsightStat {
    value: string;
    label: string;
    cite: string[];
}

/** A single-series bar figure: bars always grow from zero so lengths stay honest. */
export interface InsightBarFigure {
    type: 'bars';
    title: string;
    caption: string;
    bars: { label: string; value: number; display: string; highlight?: boolean }[];
    note: string;
    cite: string[];
}

/** A schematic, not measured data: how a signal moves in each situation. */
export interface InsightSignalFigure {
    type: 'signal';
    title: string;
    caption: string;
    rows: { label: string; direction: 'up' | 'flat' | 'down'; text: string }[];
    note: string;
    cite: string[];
}

export type InsightFigure = InsightBarFigure | InsightSignalFigure;

export interface Insight {
    slug: string;
    category: InsightCategoryId;
    title: string;
    dek: string;
    /** The answer in three sentences or fewer, shown before the article. */
    shortAnswer: string;
    publishedAt: string;
    reviewedAt: string;
    /** An Ionicons glyph name for the cover. */
    icon: string;
    stats: InsightStat[];
    figure: InsightFigure;
    body: InsightBlock[];
    sources: InsightSource[];
    /** Words used to find related Datariot clips. */
    relatedTerms: string[];
    /** The tag a video response carries so it shows up under the article. */
    responseTag: string;
    responsePrompt: string;
    orvelisQuestions: string[];
}
