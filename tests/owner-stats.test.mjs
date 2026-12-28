import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { periodBars, periodTotal } from '../src/lib/utils/creatorAnalytics.ts';
import { ownerSeries, readOwnerStats } from '../src/lib/utils/ownerStats.ts';

const answer = {
    today: '2026-12-28', people: 5, signedIn: 4, active7: 1, active30: 2, uploaders: 1,
    days: [{ day: '2026-12-10', kind: 'signups', n: 2 }, { day: '2026-12-27', kind: 'signups', n: 3 }, { day: '2026-12-27', kind: 'uploads', n: 1 }],
};

test('an account that is not the owner’s, or a half answer, shows nothing', () => {
    assert.equal(readOwnerStats(null), null);
    assert.equal(readOwnerStats({ ...answer, people: undefined }), null);
});

test('each number is counted on its own and compared with the period before', () => {
    const stats = readOwnerStats(answer);
    assert.deepEqual(periodTotal(ownerSeries(stats, 'signups'), 'followers', 7), { now: 3, before: 0 });
    assert.deepEqual(periodTotal(ownerSeries(stats, 'uploads'), 'followers', 28), { now: 1, before: 0 });
    assert.equal(periodBars(ownerSeries(stats, 'signups'), 'followers', 0).reduce((sum, bar) => sum + bar.value, 0), 5);
});

test('the database, not the page, decides who may read the numbers', () => {
    const sql = readFileSync(new URL('../supabase/migrations/20261228190000_owner_stats.sql', import.meta.url), 'utf8');
    assert.match(sql, /auth\.uid\(\) and \(u\.raw_app_meta_data -> 'datariot_owner'\)/);
    assert.match(sql, /revoke all on function public\.owner_stats\(\) from public, anon/);
    assert.doesNotMatch(sql, /'(email|username|user_id|id)',/);
});
