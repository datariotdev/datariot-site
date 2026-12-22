import assert from 'node:assert/strict';
import test from 'node:test';
import { videoTitle } from '../src/lib/utils/videoTitle.ts';
import { timeAgo } from '../src/lib/utils/timeAgo.ts';
import { parseArgument } from '../src/lib/utils/argument.ts';
import { clipSeconds } from '../src/lib/utils/duration.ts';
import { embeddedCount } from '../src/lib/utils/engagement.ts';
import { dialClips, dialIndex, dialMonths, dialNext, dialRest, dialTarget, rayShare } from '../src/lib/utils/clipDial.ts';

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

test('puts clips on the dial by date and keeps the strongest of a large library', () => {
    const clip = (id, day, likes = 0) => ({ id, title: id, createdAt: new Date(Date.UTC(2026, 0, day)).toISOString(), likes, comments: 0, saved: 0, views: 0 });
    assert.deepEqual(dialClips([clip('b', 9), clip('a', 2), clip('c', 30)]).map(c => c.id), ['a', 'b', 'c']);
    const large = dialClips([clip('old hit', 1, 50), ...Array.from({ length: 400 }, (_, i) => clip(`c${i}`, i + 2))]);
    assert.equal(large.length, 144);
    assert.equal(large[0].id, 'old hit');
    assert.equal(large.at(-1).id, 'c399');
});
test('turns the dial the short way and stops a short one at its ends', () => {
    assert.equal(dialIndex(-1, 133), 132);
    assert.equal(dialTarget(1, 132, 133), -1);
    assert.equal(dialRest(-4.2, 7), 0);
    assert.equal(dialRest(12, 7), 6);
    assert.equal(dialTarget(0, 6, 7), 6);
    assert.equal(dialNext([0, 2, 0, 0, 1], 1, 1), 4);
    assert.equal(dialNext([0, 2, 0, 0, 1], 1, -1), 4);
    assert.equal(dialNext([0, 0], 1, 1), 1);
    assert.deepEqual(dialMonths(['2026-01-15T12:00:00Z', '2026-01-20T12:00:00Z', '2026-02-15T12:00:00Z', undefined, '2026-03-15T12:00:00Z'], 2, false), { 0: 'Jan', 2: 'Feb', 4: 'Mar' });
    assert.equal(rayShare(0, 9), 0);
    assert.equal(rayShare(9, 9), 1);
    assert.ok(rayShare(1, 90000) >= 0.3);
});
