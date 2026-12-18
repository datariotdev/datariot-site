import assert from 'node:assert/strict';
import test from 'node:test';
import { decode, merge, parseFeed } from '../api/news.mjs';

const rss = `<?xml version="1.0"?><rss xmlns:media="http://search.yahoo.com/mrss/"><channel>
<item><title><![CDATA[Webb spots water &amp; ice on a distant moon]]></title>
<link>https://example.org/webb</link><pubDate>Thu, 17 Dec 2026 10:00:00 GMT</pubDate>
<description>&lt;p&gt;Astronomers found &lt;b&gt;water&lt;/b&gt; ice.&lt;/p&gt;</description>
<media:content url="https://example.org/webb.jpg" medium="image"/></item>
<item><title>No date here</title><link>https://example.org/x</link></item>
<item><title>Plain http link</title><link>http://example.org/y</link><pubDate>Thu, 17 Dec 2026 10:00:00 GMT</pubDate></item>
</channel></rss>`;

const atom = `<feed><entry><title>Quantum result</title><link href="https://example.org/q"/>
<updated>2026-12-17T08:00:00Z</updated><summary>A short summary.</summary></entry></feed>`;

test('reads RSS items with CDATA, entities, HTML summaries and media images', () => {
    const [item, ...rest] = parseFeed(rss, 'NASA');
    assert.equal(rest.length, 0, 'items without a date or https link are dropped');
    assert.equal(item.title, 'Webb spots water & ice on a distant moon');
    assert.equal(item.summary, 'Astronomers found water ice.');
    assert.equal(item.image, 'https://example.org/webb.jpg');
    assert.equal(item.source, 'NASA');
    assert.equal(item.publishedAt, '2026-12-17T10:00:00.000Z');
});

test('reads Atom entries', () => {
    const [item] = parseFeed(atom, 'Quanta');
    assert.equal(item.url, 'https://example.org/q');
    assert.equal(item.summary, 'A short summary.');
});

test('merges newest first, drops duplicates and stale items', () => {
    const now = Date.parse('2026-12-17T12:00:00Z');
    const a = { id: '1', title: 'Same story', url: 'https://a/1', publishedAt: '2026-12-17T09:00:00Z' };
    const b = { id: '2', title: 'Same  story!', url: 'https://b/2', publishedAt: '2026-12-17T08:00:00Z' };
    const c = { id: '3', title: 'Newer', url: 'https://c/3', publishedAt: '2026-12-17T11:00:00Z' };
    const old = { id: '4', title: 'Old', url: 'https://d/4', publishedAt: '2026-12-01T11:00:00Z' };
    assert.deepEqual(merge([[a, old], [b, c]], now).map(item => item.id), ['3', '1']);
});

test('decodes numeric entities', () => {
    assert.equal(decode('caf&#233; &#x2014; ok'), 'café — ok');
});
