import assert from 'node:assert/strict';
import test from 'node:test';
import { videoTitle } from '../src/lib/utils/videoTitle.ts';
import { timeAgo } from '../src/lib/utils/timeAgo.ts';
import { parseArgument } from '../src/lib/utils/argument.ts';
import { clipSeconds } from '../src/lib/utils/duration.ts';
import { embeddedCount } from '../src/lib/utils/engagement.ts';
import { packCircles } from '../src/lib/utils/packCircles.ts';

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

test('packs clip bubbles inside the field, without overlap, by area', () => {
    for (const values of [[1], [4, 1], [1, 1, 1, 1, 1, 1, 1], [900, 400, 100, 90, 12, 3, 1, 1, 1, 1, 1, 1]]) {
        const circles = packCircles(values, 350, 240, 110);
        assert.equal(circles.length, values.length);
        circles.forEach((c, i) => {
            assert.ok(c.x - c.r > -0.01 && c.x + c.r < 350.01 && c.y - c.r > -0.01 && c.y + c.r < 240.01);
            for (const other of circles.slice(i + 1)) assert.ok(Math.hypot(c.x - other.x, c.y - other.y) > c.r + other.r - 0.01);
        });
    }
    const [large, half] = packCircles([4, 1], 350, 240, 110);
    assert.ok(Math.abs(large.r / half.r - 2) < 0.01);
    assert.deepEqual(packCircles([0, 0], 350, 240, 110), []);
    assert.deepEqual(packCircles([1], 0, 240, 110), []);
});
