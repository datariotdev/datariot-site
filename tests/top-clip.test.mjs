import assert from 'node:assert/strict';
import test from 'node:test';
import { topClip } from '../src/lib/utils/creatorActivity.ts';

const clip = (id, views, likes = 0, createdAt = '2026-12-01') => ({ id, title: id, views, likes, comments: 0, saved: 0, createdAt });

test('the most watched clip is on top, then likes, then the newest', () => {
    assert.equal(topClip([clip('a', 5, 9), clip('b', 12), clip('c', 7)]).id, 'b');
    assert.equal(topClip([clip('a', 5, 1), clip('b', 5, 3)]).id, 'b');
    assert.equal(topClip([clip('old', 0), clip('new', 0, 0, '2026-12-20')]).id, 'new');
});

test('broken counts never win and an empty profile has no top clip', () => {
    assert.equal(topClip([clip('bad', Number.NaN), clip('real', 1)]).id, 'real');
    assert.equal(topClip([]), null);
});
