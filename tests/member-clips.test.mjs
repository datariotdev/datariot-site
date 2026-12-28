import assert from 'node:assert/strict';
import test from 'node:test';
import { VIDEO_CATEGORIES } from '../src/lib/constants/categories.ts';

process.env.R2_ACCESS_KEY_ID = 'test-id';
process.env.R2_SECRET_ACCESS_KEY = 'test-secret';
const { default: clips, CATEGORIES, clipId } = await import('../api/clips.mjs');
const { default: upload } = await import('../api/upload.mjs');

let people = 0;
const idToken = (iss = 'https://securetoken.google.com/datariot') => `h.${Buffer.from(JSON.stringify({ iss })).toString('base64url')}.signature-signature`;
/** A pretend bucket and Google's token check behind fetch. */
function world({ name = 'Ana', lookup = 200, bucket = new Map() } = {}) {
    const uid = `Member${String(++people).padStart(22, 'x')}`;
    globalThis.fetch = async (address, { method = 'GET', body } = {}) => {
        const url = new URL(address);
        if (url.hostname === 'identitytoolkit.googleapis.com') {
            assert.ok(JSON.parse(body).idToken);
            return new Response(JSON.stringify({ users: [{ localId: uid, displayName: name, email: 'ana@example.com' }] }), { status: lookup });
        }
        assert.ok(url.searchParams.get('X-Amz-Signature'), String(url));
        const key = decodeURIComponent(url.pathname.slice('/datariot/'.length));
        if (method === 'PUT') { bucket.set(key, body ?? ''); return new Response(''); }
        if (method === 'DELETE') { bucket.delete(key); return new Response(null, { status: 204 }); }
        if (key) return new Response(bucket.get(key));
        const found = [...bucket].filter(([k]) => k.startsWith(url.searchParams.get('prefix') ?? ''));
        return new Response(`<ListBucketResult><IsTruncated>false</IsTruncated>${found.map(([k, v]) => `<Contents><Key>${k}</Key><LastModified>${new Date().toISOString()}</LastModified><Size>${v.length}</Size></Contents>`).join('')}</ListBucketResult>`);
    };
    const call = handler => async (method, body, authorization = `Bearer ${idToken()}`) => {
        const answer = {};
        const response = { setHeader() {}, status(code) { answer.status = code; return this; }, json(data) { answer.body = data; return this; } };
        await handler({ method, headers: { authorization }, body }, response);
        return answer;
    };
    return { uid, bucket, clips: call(clips), upload: call(upload) };
}
const FILE = '1798450000000-abc123xyz.mp4';
const details = { file: FILE, title: 'Why bridges sing', description: 'Wind.\nA lot of it.', category: 'Engineering', duration: 42.4, rights: true, tags: ['wind', 'bad tag'], sources: ['https://example.com/a', 'javascript:alert(1)'] };

test('the server knows the same topics as the site', () => assert.deepEqual([...CATEGORIES].sort(), [...VIDEO_CATEGORIES].sort()));

test('a member uploads, publishes and everyone sees the clip', async () => {
    const w = world();
    const link = await w.upload('POST', { file: FILE, type: 'video/mp4', size: 5 });
    assert.equal(link.status, 200);
    assert.ok(link.body.url.endsWith(`/videos/${w.uid}/${FILE}`));
    assert.equal((await w.clips('POST', details)).body.error, 'VIDEO_MISSING', 'nothing is published before the video arrives');
    w.bucket.set(`videos/${w.uid}/${FILE}`, 'video');
    const { status, body: { clip } } = await w.clips('POST', details);
    assert.equal(status, 200);
    assert.match(clip.id, /^da7a0000-0000-4000-8000-9\d{11}$/);
    assert.deepEqual([clip.author, clip.uid, clip.duration, clip.url, clip.tags, clip.sources], ['Ana', w.uid, 42, link.body.url, ['wind'], ['https://example.com/a']]);
    assert.equal((await w.clips('POST', details)).body.clip.id, clip.id, 'a retry does not publish twice');
    const list = await w.clips('GET', undefined, '');
    assert.equal(list.body.open, true);
    assert.deepEqual(list.body.clips.map(c => c.title), ['Why bridges sing']);
    assert.ok(!JSON.stringify(list.body).includes('ana@example.com'), 'the email never becomes public');
});

test('nobody publishes someone else’s video, without signing in, or as Datariot', async () => {
    const w = world({ name: 'Datariot Team' });
    w.bucket.set(`videos/Somebody/${FILE}`, 'video');
    assert.equal((await w.clips('POST', details)).status, 409);
    assert.equal((await w.clips('POST', details, '')).status, 401);
    w.bucket.set(`videos/${w.uid}/${FILE}`, 'video');
    assert.equal((await w.clips('POST', details)).body.clip.author, 'Member');
    assert.equal((await world({ lookup: 400 }).clips('POST', details)).status, 401);
    assert.equal((await world({ lookup: 500 }).clips('POST', details)).status, 503);
});

test('refuses incomplete details', async () => {
    for (const bad of [{ title: 'Hey' }, { category: 'Nonsense' }, { duration: 601 }, { duration: 0 }, { rights: false }, { file: '../a.mp4' }]) {
        assert.equal((await world().clips('POST', { ...details, ...bad })).body.error, 'INVALID_DETAILS', JSON.stringify(bad));
    }
    assert.notEqual(clipId('a', FILE), clipId('b', FILE));
});

test('without the bucket keys publishing is closed, not broken', async () => {
    const { R2_ACCESS_KEY_ID } = process.env;
    delete process.env.R2_ACCESS_KEY_ID;
    try {
        assert.deepEqual((await world().clips('GET')).body, { open: false, clips: [] });
        assert.equal((await world().clips('POST', details)).body.error, 'UPLOADS_PAUSED');
    } finally { process.env.R2_ACCESS_KEY_ID = R2_ACCESS_KEY_ID; }
});
