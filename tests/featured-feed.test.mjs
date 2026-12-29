import assert from 'node:assert/strict';
import test from 'node:test';
import { BACKUP_CLIPS } from '../src/lib/feed/backupClips.ts';
import { FEATURED_CLIPS, featuredFirst } from '../src/lib/feed/featured.ts';

test('puts the featured clips first, once each, and keeps the ranking after them', () => {
    const [moon, , asteroid] = FEATURED_CLIPS;
    assert.deepEqual(featuredFirst(['a', asteroid, 'b', moon]), [...FEATURED_CLIPS, 'a', 'b']);
    assert.deepEqual(featuredFirst([]), []);
});

test('every featured clip is a real one that does not spend Supabase traffic', () => {
    for (const id of FEATURED_CLIPS) assert.match(BACKUP_CLIPS.find(clip => clip.id === id)?.videoUrl ?? '', /\.r2\.dev\//, id);
});
