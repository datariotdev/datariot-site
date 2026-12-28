import assert from 'node:assert/strict';
import test from 'node:test';

process.env.R2_ACCESS_KEY_ID = 'test-id';
process.env.R2_SECRET_ACCESS_KEY = 'test-secret';
const { default: handler, presign, TOTAL_BYTES, MEMBER_BYTES, FILE_BYTES, CALLS_PER_HOUR } = await import('../api/upload.mjs');

let users = 0;
/** A pretend bucket and sign-in service behind fetch. Objects are listed three at a time to exercise paging. */
function world({ objects = {}, auth = 200, list = 200, anonymous = false } = {}) {
    const id = `00000000-0000-4000-8000-${String(++users).padStart(12, '0')}`;
    const bucket = new Map(Object.entries(objects).map(([k, v]) => [k.replace('ME', id), { at: Date.now(), ...(typeof v === 'number' ? { size: v } : v) }]));
    globalThis.fetch = async (address, { method = 'GET' } = {}) => {
        const url = new URL(address);
        if (url.pathname === '/auth/v1/user') return new Response(JSON.stringify({ id, is_anonymous: anonymous }), { status: auth });
        assert.ok(url.searchParams.get('X-Amz-Signature'));
        const key = decodeURIComponent(url.pathname.slice('/datariot/'.length));
        if (method === 'PUT') { bucket.set(key, { size: 0, at: Date.now() }); return new Response(''); }
        if (method === 'DELETE') { bucket.delete(key); return new Response(null, { status: 204 }); }
        const all = [...bucket].sort(([a], [b]) => (a < b ? -1 : 1));
        const from = Number(url.searchParams.get('continuation-token') || 0);
        const page = all.slice(from, from + 3).map(([k, o]) => `<Contents><Key>${encodeURIComponent(k)}</Key><LastModified>${new Date(o.at).toISOString()}</LastModified><Size>${o.size}</Size></Contents>`).join('');
        const more = from + 3 < all.length;
        return new Response(`<ListBucketResult><IsTruncated>${more}</IsTruncated>${more ? `<NextContinuationToken>${from + 3}</NextContinuationToken>` : ''}${page}</ListBucketResult>`, { status: list });
    };
    const ask = async (body = {}, { method = 'POST', authorization = `Bearer ${'t'.repeat(40)}` } = {}) => {
        const answer = {};
        const response = { setHeader() {}, status(code) { answer.status = code; return this; }, json(data) { answer.body = data; return this; } };
        await handler({ method, headers: { authorization }, body: { file: '1800000000000-abc123xyz.mp4', type: 'video/mp4', size: 20 * 1024 * 1024, ...body } }, response);
        return answer;
    };
    return { id, bucket, ask, reservations: () => [...bucket.keys()].filter(k => k.startsWith('reserved/')) };
}

test('signs exactly like the worked example in the AWS documentation', () => {
    const url = presign({ method: 'GET', host: 'examplebucket.s3.amazonaws.com', path: '/test.txt', region: 'us-east-1', seconds: 86400,
        accessKey: 'AKIAIOSFODNN7EXAMPLE', secretKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', now: new Date('2013-05-24T00:00:00Z') });
    assert.equal(new URL(url).searchParams.get('X-Amz-Signature'), 'aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404');
});

test('gives a signed-in member a link for one exact file, type and size', async () => {
    const w = world({ objects: { 'videos/old.mp4': 1000 } });
    const { status, body } = await w.ask();
    assert.equal(status, 200);
    assert.equal(body.url, `https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev/videos/${w.id}/1800000000000-abc123xyz.mp4`);
    const link = new URL(body.upload.url);
    assert.equal(link.pathname, `/datariot/videos/${w.id}/1800000000000-abc123xyz.mp4`);
    assert.equal(link.searchParams.get('X-Amz-SignedHeaders'), 'cache-control;content-length;content-type;host');
    assert.equal(body.upload.headers['content-type'], 'video/mp4');
    assert.equal(w.reservations().length, 1);
    assert.ok(!JSON.stringify(body).includes('test-secret'));
});

test('stops at 9 GB, counting every page and other people’s unfinished uploads', async () => {
    const part = Math.floor((TOTAL_BYTES - 30 * 1024 * 1024) / 8);
    const objects = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`videos/x/${i}.mp4`, part]));
    assert.equal((await world({ objects }).ask()).status, 200);
    const soon = Date.now() + 600_000;
    const full = world({ objects: { ...objects, [`reserved/${soon}/${20 * 1024 * 1024}/someone/a.mp4`]: 0 } });
    assert.deepEqual(await full.ask(), { status: 507, body: { error: 'STORAGE_FULL' } });
    assert.equal(full.reservations().length, 1, 'the refused request leaves no reservation');
});

test('many requests at once cannot get past the cap together', async () => {
    const w = world({ objects: { 'videos/x/big.mp4': TOTAL_BYTES - 70 * 1024 * 1024 } });
    const answers = await Promise.all(Array.from({ length: 12 }, (_, i) => w.ask({ file: `180000000000${i % 10}-race${i}aaaa.mp4` })));
    assert.ok(answers.filter(a => a.status === 200).length <= 3);
});

test('finished and expired reservations are not counted twice', async () => {
    const size = TOTAL_BYTES - 25 * 1024 * 1024;
    const w = world({ objects: { 'videos/x/big.mp4': size, [`reserved/${Date.now() + 600_000}/${size}/x/big.mp4`]: 0, [`reserved/1000/${size}/x/gone.mp4`]: 0 } });
    assert.equal((await w.ask()).status, 200);
    assert.ok(!w.reservations().some(k => k.startsWith('reserved/1000/')), 'expired reservations are cleaned up');
});

test('one video may be 1 GB, and its place is kept while a slow connection sends it', async () => {
    const w = world();
    const answer = await w.ask({ size: 1024 ** 3 });
    assert.equal(answer.status, 200);
    const hours = (Number(w.reservations()[0].split('/')[1]) - Date.now()) / 3_600_000;
    assert.ok(hours > 2.5 && hours < 3.5, `${hours} hours`);
    assert.equal((await world({ objects: { 'videos/x/big.mp4': TOTAL_BYTES - 1e9 } }).ask({ size: 1024 ** 3 })).body.error, 'STORAGE_FULL');
});

test('a retry after a broken upload is counted once', async () => {
    const w = world();
    await w.ask({ size: 1024 ** 3 });
    await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal((await w.ask({ size: 1024 ** 3 })).status, 200);
    assert.equal(w.reservations().length, 2);
    assert.equal((await w.ask({ size: 1024 ** 3, file: '1800000000000-another1.mp4' })).body.error, 'MEMBER_LIMIT');
});

test('one member gets 2 GB in total, unfinished uploads included', async () => {
    const old = size => ({ size, at: Date.now() - 9 * 86_400_000 });
    const room = MEMBER_BYTES - 30 * 1024 * 1024;
    assert.equal((await world({ objects: { 'videos/ME/a.mp4': old(room) } }).ask()).status, 200);
    const full = world({ objects: { 'videos/ME/a.mp4': old(room / 2), 'videos/ME/b.mp4': old(room / 2), [`reserved/${Date.now() + 600_000}/${20 * 1024 * 1024}/ME/c.mp4`]: 0 } });
    assert.deepEqual(await full.ask(), { status: 403, body: { error: 'MEMBER_LIMIT' } });
    assert.equal(full.reservations().length, 1, 'the refused request leaves no reservation');
    assert.equal((await world({ objects: { 'videos/other/a.mp4': old(MEMBER_BYTES) } }).ask()).status, 200);
});

test('a retry finds the video that already arrived', async () => {
    const w = world({ objects: { 'videos/ME/1800000000000-abc123xyz.mp4': 20 * 1024 * 1024 } });
    const { status, body } = await w.ask();
    assert.equal(status, 200); assert.equal(body.upload, undefined); assert.ok(body.url); assert.equal(w.reservations().length, 0);
    assert.equal((await w.ask({ size: 5 })).status, 409);
});

test('refuses strangers, wrong files and anything it cannot count', async () => {
    assert.equal((await world().ask({}, { authorization: '' })).status, 401);
    assert.equal((await world({ auth: 401 }).ask()).status, 401);
    assert.equal((await world({ anonymous: true }).ask()).status, 401);
    assert.equal((await world({ auth: 402 }).ask()).body.error, 'UPLOADS_PAUSED');
    const blind = world({ list: 500 });
    assert.equal((await blind.ask()).status, 503); assert.equal(blind.reservations().length, 0);
    assert.equal((await world().ask({}, { method: 'GET' })).status, 405);
    for (const bad of [{ size: FILE_BYTES + 1 }, { size: 0 }, { size: '5' }]) assert.equal((await world().ask(bad)).status, 413);
    for (const bad of [{ file: '../x.mp4' }, { file: '1800000000000-abc123xyz.webm' }, { type: 'text/html' }, { type: 'constructor' }, { file: 5 }]) assert.equal((await world().ask(bad)).status, 400);
});

test('limits how often one member may ask', async () => {
    const w = world();
    for (let i = 0; i < CALLS_PER_HOUR; i++) await w.ask({ size: 1, file: `1800000000000-abc${String(i).padStart(4, '0')}.mp4` });
    assert.equal((await w.ask()).body.error, 'TOO_MANY_UPLOADS');
});
