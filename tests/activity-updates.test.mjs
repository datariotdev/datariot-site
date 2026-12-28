import assert from 'node:assert/strict';
import test from 'node:test';
import { backupUpdates, clipUpdates, fetchUpdates, insightUpdates, mergeTimeline, newsUpdate, thesisUpdates } from '../src/lib/activity/updates.ts';
import { VIDEO_CATEGORIES } from '../src/lib/constants/categories.ts';

const url = 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/a.mp4';
const clip = (id, user_id, created_at, extra = {}) => ({ id, user_id, title: `Clip ${id}`, url, s3_url: null, thumbnail_url: `https://x.test/${id}.jpg`, created_at, ...extra });
const authors = new Map(['ana', 'bo', 'me', 'c', 'd', 'e', 'f'].map(id => [id, { id, username: id, display_name: id.toUpperCase(), avatar_url: null }]));

test('groups a day of uploads into one row per author and leaves out your own', () => {
    const rows = [clip('1', 'ana', '2026-12-27T10:00:00Z'), clip('2', 'ana', '2026-12-27T12:00:00Z'), clip('2', 'ana', '2026-12-27T12:00:00Z'), clip('3', 'ana', '2026-12-25T10:00:00Z'), clip('4', 'me', '2026-12-28T10:00:00Z')];
    const updates = clipUpdates(rows, authors, new Set(['ana']), 'me');
    assert.deepEqual(updates.map(u => [u.name, u.action, u.body, u.followed]), [['ANA', 'posted 2 new clips', 'Clip 2', true], ['ANA', 'posted a new clip', 'Clip 3', true]]);
    assert.equal(updates[0].target.pathname, '/user/[id]');
    assert.deepEqual(updates[1].target.params, { videoId: '3', initialVideoId: '3' });
});

test('never shows clips that cannot play, and keeps strangers to a few rows', () => {
    const at = '2026-12-27T10:00:00Z';
    const broken = [clip('1', 'ana', at, { url: 'https://www.instagram.com/reel/x' }), clip('2', 'ana', at, { title: ' ' }), clip('3', 'gone', at)];
    assert.deepEqual(clipUpdates(broken, authors, new Set()), []);
    const crowd = ['ana', 'bo', 'c', 'd', 'e', 'f'].map((user, i) => clip(user, user, `2026-12-2${i}T10:00:00Z`));
    assert.equal(clipUpdates(crowd, authors, new Set()).length, 4);
    assert.equal(clipUpdates(crowd, authors, new Set(['ana', 'bo'])).length, 6);
});

test('writes theses, topics, articles and headlines from real data', () => {
    const [thesis] = thesisUpdates([{ id: 't', user_id: 'ana', content: 'First line\n second', description: null, created_at: '2026-12-27T10:00:00Z' }], authors);
    assert.equal(thesis.body, 'First line second');
    const topics = backupUpdates();
    assert.equal(topics.length, 4);
    for (const topic of topics) assert.ok(VIDEO_CATEGORIES.includes(topic.target.params.topic) && topic.covers.length === 4);
    assert.deepEqual(insightUpdates([{ publishedAt: '2026-11-29', title: 'A' }, { publishedAt: '2026-11-29', title: 'B' }]).map(u => [u.action, u.body]), [['published 2 new articles', 'A']]);
    const now = Date.parse('2026-12-28T12:00:00Z');
    const news = [{ title: 'Fresh', publishedAt: '2026-12-28T10:00:00Z' }, { title: 'Old', publishedAt: '2026-12-26T10:00:00Z' }];
    assert.deepEqual(newsUpdate(news, now).map(u => u.body), ['Fresh']);
    assert.deepEqual(newsUpdate(news.slice(1), now), []);
});

test('shows what members publish while the database is offline, except your own', () => {
    const member = (id, author, authorId, createdAt) => ({ id, author, authorId, title: `Clip ${id}`, createdAt });
    const rows = backupUpdates([member('1', 'Ana', '', '2026-12-28T09:00:00Z'), member('2', 'Ana', '', '2026-12-28T10:00:00Z'), member('3', 'Me', 'me', '2026-12-28T11:00:00Z')]);
    assert.deepEqual(rows.filter(row => row.id.startsWith('member')).map(row => [row.name, row.action, row.body]), [['Ana', 'posted 2 new clips', 'Clip 2']]);
    assert.equal(rows.length, 5);
});

test('is not empty for a guest while the database and the news are down', async () => {
    globalThis.fetch = async () => { throw new Error('offline'); };
    const down = { from: () => { const query = { then: (done, fail) => Promise.resolve({ data: null, error: { message: 'Service for this project is restricted' } }).then(done, fail) }; for (const step of ['select', 'eq', 'in', 'order', 'limit']) query[step] = () => query; return query; } };
    const updates = await fetchUpdates({ client: down, origin: 'https://datariot.test' });
    assert.deepEqual([...new Set(updates.map(u => u.kind))], ['clips', 'insight']);
    assert.ok(updates.every(u => !u.followed), 'nothing counts on the bell');
});

test('holds back updates older than the activity loaded so far', () => {
    const items = [{ id: 'a', created_at: '2026-12-28T10:00:00Z' }, { id: 'b', created_at: '2026-12-20T10:00:00Z' }];
    const updates = [{ id: 'x', created_at: '2026-12-25T10:00:00Z' }, { id: 'y', created_at: '2026-12-01T10:00:00Z' }];
    assert.deepEqual(mergeTimeline(items, updates, true).map(row => row.id), ['a', 'x', 'b']);
    assert.deepEqual(mergeTimeline(items, updates, false).map(row => row.id), ['a', 'x', 'b', 'y']);
    assert.deepEqual(mergeTimeline([], updates, false).map(row => row.id), ['x', 'y']);
});
