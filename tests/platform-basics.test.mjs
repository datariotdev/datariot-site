import assert from 'node:assert/strict';
import test from 'node:test';
import { videoTitle } from '../src/lib/utils/videoTitle.ts';
import { timeAgo } from '../src/lib/utils/timeAgo.ts';
import { parseArgument } from '../src/lib/utils/argument.ts';
import { clipSeconds } from '../src/lib/utils/duration.ts';
import { embeddedCount } from '../src/lib/utils/engagement.ts';
import { ringIndex, ringRest, ringTarget } from '../src/lib/utils/clipRing.ts';

test('keeps a real title, whatever words or alphabet it uses', () => {
    for (const title of ['A Video Game About Grief', 'Turning Physical Therapy Into a Video Game', 'Daphne Bavelier: Your Brain on Video Games', 'Как устроен вулкан', 'Go']) {
        assert.equal(videoTitle(title, 'Gaming'), title);
    }
});
test('replaces only empty and leftover form titles', () => {
    for (const title of [null, '', ' ', 'x', 'Название вашего видео', 'New Short Video', 'Untitled video', 'video 3', 'Response to 1daa396d-1fbb-48ad-871a-34cf67b734f2']) {
        assert.equal(videoTitle(title, 'Gaming'), 'Gaming clip');
    }
    assert.equal(videoTitle('', null), 'Untitled clip');
});
test('writes ages in the largest fitting unit', () => {
    const now = Date.parse('2026-12-22T12:00:00Z');
    const ago = hours => timeAgo(new Date(now - hours * 3600000).toISOString(), now);
    assert.deepEqual([ago(0), ago(0.5), ago(5), ago(72), ago(24 * 70), ago(24 * 800)], ['just now', '30m ago', '5h ago', '3d ago', '2mo ago', '2y ago']);
    assert.equal(timeAgo(null), '');
});
test('reads the side of an argument, including those written by Orvelis', () => {
    assert.deepEqual(parseArgument('FOR:|Because'), { ai: false, side: 'FOR', text: 'Because' });
    assert.deepEqual(parseArgument('AI_ORACLE:|AGAINST:|No\nproof'), { ai: true, side: 'AGAINST', text: 'No\nproof' });
    assert.deepEqual(parseArgument('FOR sure'), { ai: false, side: 'NEUTRAL', text: 'FOR sure' });
    assert.equal(parseArgument(undefined).text, '');
});
test('reads an embedded count and survives a missing one', () => {
    assert.deepEqual([embeddedCount([{ count: 4 }]), embeddedCount([]), embeddedCount(undefined), embeddedCount([{ count: null }])], [4, 0, 0, 0]);
});
test('reads a clip length saved in seconds or in milliseconds', () => {
    assert.deepEqual([clipSeconds('1379.8'), clipSeconds('22200'), clipSeconds(54), clipSeconds(null), clipSeconds('0')], [1379.8, 22.2, 54, undefined, undefined]);
});

test('turns the clip ring the short way and stops an open arc at its ends', () => {
    assert.equal(ringIndex(-1, 7), 6);
    assert.equal(ringIndex(15, 7), 1);
    assert.equal(ringIndex(-2, 3), 0);
    assert.equal(ringTarget(0, 6, 7), -1);
    assert.equal(ringTarget(13, 1, 7), 15);
    assert.equal(ringTarget(0, 2, 3), 2);
    assert.equal(ringRest(1.4, 0, 7), 1);
    assert.equal(ringRest(0, 90, 7), 3);
    assert.equal(ringRest(1, 90, 3), 2);
    assert.equal(ringRest(0, -90, 3), 0);
});
