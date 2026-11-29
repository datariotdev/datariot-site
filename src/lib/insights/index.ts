import type { EvidenceLevel, Insight, InsightBlock, InsightCategoryId } from './types.ts';
import { testosterone } from './articles/testosterone.ts';
import { dopamine } from './articles/dopamine.ts';
import { endurance } from './articles/endurance.ts';
import { sleep } from './articles/sleep.ts';
import { intelligence } from './articles/intelligence.ts';

export type { EvidenceLevel, Insight, InsightBlock, InsightCategoryId, InsightSource, InsightFigure } from './types.ts';

export const INSIGHTS_TAGLINE = 'Less noise. More understanding.';
export const INSIGHTS_URL = 'https://datariot.xyz/insights';

/** Newest first; the first article leads the hub. */
export const INSIGHTS: Insight[] = [testosterone, dopamine, endurance, sleep, intelligence];

export const CATEGORY_LABELS: Record<InsightCategoryId, string> = {
    health: 'Health & Biology',
    neuroscience: 'Neuroscience',
    sport: 'Sport & Performance',
    psychology: 'Psychology',
    economics: 'Economics',
    technology: 'Technology',
    science: 'Science',
};

export const EVIDENCE_LABELS: Record<EvidenceLevel, { label: string; description: string }> = {
    established: { label: 'Established', description: 'Replicated findings or expert consensus.' },
    hypothesis: { label: 'Hypothesis', description: 'Supported by some evidence, still being tested.' },
    opinion: { label: 'Our view', description: 'Datariot Editorial\'s interpretation.' },
};

/** Categories that currently have at least one article, in display order. */
export function activeCategories(list: Insight[] = INSIGHTS): InsightCategoryId[] {
    return (Object.keys(CATEGORY_LABELS) as InsightCategoryId[]).filter(id => list.some(item => item.category === id));
}

export function getInsight(slug: string | undefined): Insight | undefined {
    return slug ? INSIGHTS.find(item => item.slug === slug) : undefined;
}

function blockText(block: InsightBlock): string {
    return block.kind === 'figure' ? '' : block.text;
}

export function wordCount(insight: Insight): number {
    const text = [insight.dek, insight.shortAnswer, ...insight.body.map(blockText)].join(' ');
    return text.split(/\s+/).filter(Boolean).length;
}

export function readMinutes(insight: Insight): number {
    return Math.max(1, Math.round(wordCount(insight) / 220));
}

/** The order sources are first cited in, so reference numbers read 1, 2, 3… down the page. */
export function citationOrder(insight: Insight): string[] {
    const order: string[] = [];
    const add = (ids?: string[]) => ids?.forEach(id => { if (!order.includes(id)) order.push(id); });
    for (const block of insight.body) {
        if (block.kind === 'figure') add(insight.figure.cite);
        else if (block.kind !== 'heading') add(block.cite);
    }
    insight.stats.forEach(stat => add(stat.cite));
    insight.sources.forEach(source => add([source.id]));
    return order;
}

export function evidenceCounts(insight: Insight): Record<EvidenceLevel, number> {
    const counts: Record<EvidenceLevel, number> = { established: 0, hypothesis: 0, opinion: 0 };
    for (const block of insight.body) if (block.kind === 'claim') counts[block.level] += 1;
    return counts;
}

export function searchInsights(query: string, list: Insight[] = INSIGHTS): Insight[] {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return list;
    return list.filter(item => {
        const haystack = [item.title, item.dek, CATEGORY_LABELS[item.category], ...item.relatedTerms].join(' ').toLowerCase();
        return terms.every(term => haystack.includes(term));
    });
}

export function insightUrl(insight: Insight): string {
    return `${INSIGHTS_URL}/${insight.slug}`;
}

/**
 * The context Orvelis receives when a reader opens a chat from an article. Instructions and
 * claims come first and sources last, because the chat history keeps only the first 4,000
 * characters of a turn.
 */
export function orvelisContext(insight: Insight): string {
    const claims = insight.body
        .filter((block): block is Extract<InsightBlock, { kind: 'claim' }> => block.kind === 'claim')
        .map(block => `- [${EVIDENCE_LABELS[block.level].label}] ${block.text}`)
        .join('\n');
    const sources = insight.sources.map(source => `- ${source.authors.split(',')[0]} (${source.year}). ${source.title}.`).join('\n');
    return [
        `Context: the reader came from the Datariot Insights article "${insight.title}". Use it where relevant, keep its distinction between established findings, hypotheses and opinion, and say when something goes beyond the article. This is general information, not medical advice; suggest a clinician for personal health decisions.`,
        `Short answer given in the article: ${insight.shortAnswer}`,
        'Claims in the article, labelled by evidence level:',
        claims,
        'Sources cited:',
        sources,
    ].join('\n');
}
