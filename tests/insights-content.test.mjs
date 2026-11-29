import test from 'node:test';
import assert from 'node:assert/strict';
import { INSIGHTS, CATEGORY_LABELS, citationOrder, getInsight, searchInsights, wordCount } from '../src/lib/insights/index.ts';

test('every article has a unique, URL-safe slug', () => {
    const slugs = INSIGHTS.map(item => item.slug);
    assert.equal(new Set(slugs).size, slugs.length);
    for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
});

for (const insight of INSIGHTS) {
    test(`${insight.slug}: every factual statement is sourced and every source is used`, () => {
        const ids = new Set(insight.sources.map(source => source.id));
        assert.equal(ids.size, insight.sources.length, 'duplicate source id');
        const cited = new Set();
        const check = (cite, where) => {
            for (const id of cite ?? []) {
                assert.ok(ids.has(id), `${where} cites unknown source "${id}"`);
                cited.add(id);
            }
        };
        for (const block of insight.body) {
            if (block.kind === 'claim') {
                if (block.level === 'opinion') assert.ok(!block.cite?.length, 'opinions are ours and carry no citation');
                else assert.ok(block.cite?.length, `unsourced ${block.level} claim: ${block.text.slice(0, 60)}`);
            }
            if (block.kind === 'claim' || block.kind === 'text') check(block.cite, block.text.slice(0, 40));
        }
        for (const stat of insight.stats) {
            assert.ok(stat.cite.length, `unsourced stat ${stat.value}`);
            check(stat.cite, `stat ${stat.value}`);
        }
        assert.ok(insight.figure.cite.length, 'unsourced figure');
        check(insight.figure.cite, 'figure');
        for (const id of ids) assert.ok(cited.has(id), `source "${id}" is listed but never cited`);
        assert.deepEqual(new Set(citationOrder(insight)), ids);
    });

    test(`${insight.slug}: structure, links and labels`, () => {
        assert.ok(insight.category in CATEGORY_LABELS);
        assert.equal(insight.body.filter(block => block.kind === 'figure').length, 1, 'place the figure exactly once');
        assert.equal(insight.body[0].kind, 'heading');
        for (const level of ['established', 'hypothesis', 'opinion']) {
            assert.ok(insight.body.some(block => block.kind === 'claim' && block.level === level), `no ${level} claim`);
        }
        for (const source of insight.sources) {
            const url = new URL(source.url);
            assert.equal(url.protocol, 'https:');
            assert.ok(source.year >= 1900 && source.year <= 2026);
        }
        if (insight.figure.type === 'bars') {
            for (const bar of insight.figure.bars) assert.ok(bar.value >= 0, 'bars grow from zero');
            assert.ok(insight.figure.bars.filter(bar => bar.highlight).length <= 1);
        }
        assert.ok(insight.stats.length >= 2 && insight.stats.length <= 3);
        assert.ok(insight.orvelisQuestions.length >= 2);
        assert.match(insight.responseTag, /^[a-z0-9]+$/);
        assert.match(insight.publishedAt, /^\d{4}-\d{2}-\d{2}$/);
        assert.ok(wordCount(insight) >= 350, 'an Insight goes deeper than a caption');
    });
}

test('lookup and search', () => {
    assert.equal(getInsight('the-dopamine-myth')?.title, 'The Dopamine Myth');
    assert.equal(getInsight('missing'), undefined);
    assert.equal(getInsight(undefined), undefined);
    assert.deepEqual(searchInsights('dopamine').map(item => item.slug), ['the-dopamine-myth']);
    assert.ok(searchInsights('SLEEP').some(item => item.slug === 'what-happens-when-you-dont-sleep-enough'));
    assert.equal(searchInsights('').length, INSIGHTS.length);
});
