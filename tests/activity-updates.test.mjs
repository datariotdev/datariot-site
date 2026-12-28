import assert from 'node:assert/strict';
import test from 'node:test';
import { clipUpdates, fetchUpdates, mergeTimeline, offlineUpdates, RELEASES, thesisUpdates } from '../src/lib/activity/updates.ts';
import { CHANNELS } from '../src/lib/feed/backupClips.ts';

const url = 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/a.mp4';
const clip = (id, user_id, created_at, extra = {}) => ({ id, user_id, title: `Clip ${id}`, url, s3_url: null, created_at, ...extra });
const authors = new Map(['ana', 'bo', 'me', 'c', 'd', 'e', 'f', 'g'].map(id => [id, { id, username: id, display_name: id.toUpperCase(), avatar_url: null }]));

test('groups a day of uploads into one row per author and leaves out your own', () => {
    const rows = [clip('1', 'ana', '2026-12-27T10:00:00Z'), clip('2', 'ana', '2026-12-27T12:00:00Z'), clip('2', 'ana', '2026-12-27T12:00:00Z'), clip('3', 'ana', '2026-12-25T10:00:00Z'), clip('4', 'me', '2026-12-28T10:00:00Z')];
    const updates = clipUpdates(rows, authors, new Set(['ana']), 'me');
    assert.deepEqual(updates.map(u => [u.name, u.action, u.body, u.target.pathname]), [['ANA', 'posted 2 new clips', 'Clip 2', '/user/[id]'], ['ANA', 'posted a new clip', 'Clip 3', '/video-player']]);
});

test('hides clips that cannot play and keeps strangers to a few rows', () => {
    const at = '2026-12-27T10:00:00Z';
    assert.deepEqual(clipUpdates([clip('1', 'ana', at, { url: 'https://www.instagram.com/reel/x' }), clip('2', 'ana', at, { title: ' ' }), clip('3', 'gone', at)], authors, new Set()), []);
    const crowd = ['ana', 'bo', 'c', 'd', 'e', 'f', 'g'].map((user, i) => clip(user, user, `2026-12-2${i}T10:00:00Z`));
    assert.equal(clipUpdates(crowd, authors, new Set()).length, 5);
    assert.equal(clipUpdates(crowd, authors, new Set(['ana', 'bo'])).length, 7);
    const posts = [{ id: 't', user_id: 'ana', content: 'First\n line', created_at: at }, { id: 'mine', user_id: 'me', content: 'Mine', created_at: at }];
    assert.deepEqual(thesisUpdates(posts, authors, new Set(), 'me').map(u => u.body), ['First line']);
});

test('is never empty while the database is down', async () => {
    const query = { then: (done, fail) => Promise.resolve({ data: null, error: { message: 'Service for this project is restricted' } }).then(done, fail) };
    for (const step of ['select', 'eq', 'in', 'order', 'limit']) query[step] = () => query;
    const member = (id, author, authorId, createdAt) => ({ id, author, authorId, profileId: author, title: `Clip ${id}`, createdAt });
    const members = [member('1', 'Ana', '', '2026-12-28T09:00:00Z'), member('2', 'Ana', '', '2026-12-28T10:00:00Z'), member('3', 'Me', 'me', '2026-12-28T11:00:00Z')];
    const updates = await fetchUpdates({ client: { from: () => query }, members: async () => members });
    assert.equal(updates.length, 1 + Object.keys(CHANNELS).length + RELEASES.length);
    assert.deepEqual(updates.filter(u => u.name === 'Ana').map(u => [u.action, u.target.params.id]), [['posted 2 new clips', 'Ana']]);
    assert.ok(!updates.some(u => u.name === 'Me'));
    assert.ok(offlineUpdates().every(u => u.ours && Object.values(CHANNELS).some(channel => channel.id === u.target.params.id && channel.name === u.name)));
    assert.ok((await fetchUpdates({ client: { from: () => query }, members: async () => { throw new Error('offline'); } })).length > 0);
});

test('holds back updates older than the activity loaded so far', () => {
    const items = [{ id: 'a', created_at: '2026-12-28T10:00:00Z' }, { id: 'b', created_at: '2026-12-20T10:00:00Z' }];
    const updates = [{ id: 'x', created_at: '2026-12-25T10:00:00Z' }, { id: 'y', created_at: '2026-12-01T10:00:00Z' }];
    assert.deepEqual(mergeTimeline(items, updates, true).map(row => row.id), ['a', 'x', 'b']);
    assert.deepEqual(mergeTimeline(items, updates, false).map(row => row.id), ['a', 'x', 'b', 'y']);
});
