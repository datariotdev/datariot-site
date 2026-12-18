/**
 * Live science wire for the Insights page.
 *
 * Pulls the latest items from a handful of established science newsrooms, merges them by
 * publication time and returns a small JSON feed. Only real headlines and the publishers' own
 * summaries are passed on; Orvelis writes its brief on the client from exactly this material.
 * The CDN caches the response for a few minutes, so publishers see one request per edge, not per reader.
 */

const FEEDS = [
    { source: 'NASA', url: 'https://www.nasa.gov/news-release/feed/' },
    { source: 'Nature', url: 'https://www.nature.com/nature.rss' },
    { source: 'ScienceDaily', url: 'https://www.sciencedaily.com/rss/top/science.xml' },
    { source: 'Phys.org', url: 'https://phys.org/rss-feed/' },
    { source: 'Quanta', url: 'https://www.quantamagazine.org/feed/' },
];
const PER_FEED = 6;
const LIMIT = 24;
const MAX_AGE_DAYS = 5;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };

export function decode(text) {
    return String(text ?? '')
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
        .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match);
}

function plain(html) {
    return decode(decode(html)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function tag(block, name) {
    const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
    return match ? match[1] : '';
}

function attr(block, name, attribute) {
    const match = block.match(new RegExp(`<${name}\\s[^>]*${attribute}=["']([^"']+)["']`, 'i'));
    return match ? decode(match[1]) : '';
}

function imageOf(block) {
    const fromMedia = attr(block, 'media:content', 'url') || attr(block, 'media:thumbnail', 'url');
    const enclosure = block.match(/<enclosure\s[^>]*>/i)?.[0] ?? '';
    const fromEnclosure = /type=["']image/i.test(enclosure) ? attr(enclosure, 'enclosure', 'url') : '';
    const fromHtml = decode(tag(block, 'description') + tag(block, 'content:encoded')).match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ?? '';
    const url = fromMedia || fromEnclosure || fromHtml;
    return /^https:\/\//.test(url) ? url : undefined;
}

function shorten(text, max) {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    return cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[,;:.\s]+$/, '') + '…';
}

/** RSS 2.0, RSS 1.0 (RDF) and Atom, read just far enough for headlines. */
export function parseFeed(xml, source) {
    const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
    return blocks.flatMap(block => {
        const title = plain(tag(block, 'title'));
        const url = decode(tag(block, 'link')).trim() || attr(block, 'link', 'href');
        const date = new Date(decode(tag(block, 'pubDate') || tag(block, 'dc:date') || tag(block, 'updated') || tag(block, 'published')).trim());
        if (!title || !/^https:\/\//.test(url) || Number.isNaN(date.getTime())) return [];
        const summary = shorten(plain(tag(block, 'description') || tag(block, 'summary') || tag(block, 'content')), 280);
        return [{ id: url, title: shorten(title, 180), summary, url, source, publishedAt: date.toISOString(), image: imageOf(block) }];
    });
}

async function load(feed) {
    try {
        const response = await fetch(feed.url, {
            headers: { 'user-agent': 'DatariotNewsWire/1.0 (+https://datariot.xyz/insights)', accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' },
            signal: AbortSignal.timeout(6000),
        });
        if (!response.ok) return [];
        return parseFeed(await response.text(), feed.source).slice(0, PER_FEED);
    } catch {
        return [];
    }
}

export function merge(lists, now = Date.now()) {
    const seen = new Set();
    return lists.flat()
        .filter(item => now - Date.parse(item.publishedAt) < MAX_AGE_DAYS * 86_400_000 && Date.parse(item.publishedAt) < now + 3_600_000)
        .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
        .filter(item => {
            const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
            if (seen.has(key) || seen.has(item.url)) return false;
            seen.add(key); seen.add(item.url);
            return true;
        })
        .slice(0, LIMIT);
}

export default async function handler(req, res) {
    res.setHeader('access-control-allow-origin', '*');
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'GET') return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    const items = merge(await Promise.all(FEEDS.map(load)));
    res.setHeader('cache-control', items.length ? 'public, s-maxage=300, stale-while-revalidate=900' : 'no-store');
    return res.status(items.length ? 200 : 503).json({ updatedAt: new Date().toISOString(), items });
}
