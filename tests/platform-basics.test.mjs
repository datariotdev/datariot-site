import assert from 'node:assert/strict';
import test from 'node:test';
import { videoTitle } from '../src/lib/utils/videoTitle.ts';
import { timeAgo } from '../src/lib/utils/timeAgo.ts';
import { parseArgument } from '../src/lib/utils/argument.ts';
import { clipSeconds } from '../src/lib/utils/duration.ts';
import { embeddedCount } from '../src/lib/utils/engagement.ts';
import { pieceRadius, piecesFor, stepPile } from '../src/lib/utils/reactionPile.ts';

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

test('makes one piece per reaction and groups large counts', () => {
    const clip = (id, likes) => ({ id, title: id, views: 0, likes, comments: 0, saved: 0 });
    assert.deepEqual(piecesFor([clip('a', 2), clip('b', 0), clip('c', 1)], 'likes', 9).pieces.map(p => p.id), ['a:likes:0', 'a:likes:1', 'c:likes:0']);
    const large = piecesFor([clip('a', 4000), clip('b', 900)], 'likes', 22);
    assert.equal(large.unit, 500);
    assert.equal(large.pieces.length, 9);
    const wide = piecesFor(Array.from({ length: 60 }, (_, i) => clip(`c${i}`, 1)), 'likes', 22);
    assert.equal(wide.pieces.length, 22);
    assert.equal(wide.partial, true);
    assert.equal(piecesFor([], 'likes', 9).pieces.length, 0);
});
test('settles the pile inside its field without piling pieces into each other', () => {
    for (const count of [1, 11, 27]) {
        const r = pieceRadius(count, 390, 400);
        const bodies = Array.from({ length: count }, (_, i) => {
            const x = r + ((i * 0.618) % 1) * (390 - 2 * r), y = -r - i * r;
            return { x, y, px: x, py: y, r, size: r, angle: 0, spin: 0 };
        });
        let speed = Infinity;
        for (let i = 0; i < 120 * 9; i++) speed = stepPile(bodies, { width: 390, height: 400, tiltX: 0 }, 1 / 120);
        assert.ok(speed < 14, `${count} pieces still move at ${speed}`);
        bodies.forEach((a, i) => {
            assert.ok(a.x >= r - 1 && a.x <= 390 - r + 1 && a.y <= 400 - r + 1 && a.y > 0);
            for (const b of bodies.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 2 * r * 0.93);
        });
    }
});
