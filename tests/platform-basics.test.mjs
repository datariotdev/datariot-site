import assert from 'node:assert/strict';
import test from 'node:test';
import { videoTitle } from '../src/lib/utils/videoTitle.ts';
import { timeAgo } from '../src/lib/utils/timeAgo.ts';
import { parseArgument } from '../src/lib/utils/argument.ts';
import { clipSeconds } from '../src/lib/utils/duration.ts';
import { embeddedCount } from '../src/lib/utils/engagement.ts';
import { addDays, clipRows, dateRange, formatWatch, periodBars, periodTotal, readAnalytics, scaleTicks, watching } from '../src/lib/utils/creatorAnalytics.ts';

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

const clips = [{ id: 'a', title: 'A', createdAt: '2026-01-02' }, { id: 'b', title: 'B', createdAt: '2026-02-02' }];
const report = readAnalytics({
    today: '2026-12-22', viewsSince: '2026-11-21', followers: [{ day: '2026-12-16', n: 1 }],
    days: [
        { day: '2023-05-05', video: 'a', likes: 3 }, { day: '2026-11-20', video: 'a', likes: 2 }, { day: '2026-12-15', video: 'b', likes: 4 },
        { day: '2026-12-16', video: 'a', likes: 1, views: 2, shown: 5, watchMs: 90000, finished: 1 }, { day: '2026-12-22', video: 'b', likes: 1 },
        { day: '2026-12-22', video: 'hidden', likes: 99 },
    ],
}, clips);
test('counts a period, the one before it, and says when there is nothing to compare', () => {
    assert.deepEqual(periodTotal(report, 'likes', 7), { now: 2, before: 4 });
    assert.deepEqual(periodTotal(report, 'likes', 28), { now: 6, before: 2 });
    assert.deepEqual(periodTotal(report, 'likes', 0), { now: 11, before: null });
    assert.deepEqual(periodTotal(report, 'views', 28), { now: 2, before: null });
    assert.deepEqual(periodTotal(report, 'views', 7), { now: 2, before: 0 });
    assert.deepEqual(periodTotal({ ...report, guestsSince: '2026-12-10' }, 'views', 7), { now: 2, before: null });
    assert.equal(readAnalytics({ code: 'PGRST202' }, clips), null);
});
test('draws bars that always add up to the total', () => {
    for (const metric of ['views', 'likes', 'followers']) for (const period of [7, 28, 90, 0]) {
        const bars = periodBars(report, metric, period);
        assert.equal(bars.reduce((sum, bar) => sum + bar.value, 0), periodTotal(report, metric, period).now, `${metric} ${period}`);
        for (let i = 1; i < bars.length; i++) assert.equal(addDays(bars[i - 1].to, 1), bars[i].from);
        assert.equal(bars.at(-1).to, '2026-12-22');
    }
    assert.deepEqual([7, 28, 90, 0].map(period => periodBars(report, 'likes', period).length), [7, 28, 13, 24]);
    assert.deepEqual(scaleTicks(0), [0, 1]);
    assert.deepEqual(scaleTicks(3), [0, 1, 2, 3]);
    for (const most of [5, 9, 17, 101, 4830, 1234567]) { const ticks = scaleTicks(most); assert.ok(ticks.at(-1) >= most && ticks.length <= 6 && ticks.every(Number.isInteger), String(most)); }
});
test('ranks clips inside the period and describes watching', () => {
    assert.deepEqual(clipRows(report, clips, 7, 'likes').map(row => [row.id, row.likes, row.views]), [['a', 1, 2], ['b', 1, 0]]);
    assert.deepEqual(clipRows(report, clips, 28, 'likes').map(row => [row.id, row.likes]), [['b', 5], ['a', 1]]);
    assert.deepEqual(watching(report, 28), { shown: 5, views: 2, watchMs: 90000, finished: 1, averageMs: 45000, finishedShare: 0.5 });
    assert.equal(watching({ ...report, days: [] }, 7).averageMs, null);
    assert.deepEqual([0, 45000, 90000, 1200000, 9000000].map(formatWatch), ['0 sec', '45 sec', '1 min 30 sec', '20 min', '2.5 h']);
    assert.equal(dateRange('2026-12-01', '2026-12-07'), 'Dec 1 – Dec 7');
});
