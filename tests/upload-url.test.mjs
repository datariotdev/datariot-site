import test from 'node:test';
import assert from 'node:assert/strict';
import handler, { presign } from '../api/upload-url.mjs';
import { isDatariotVideoUrl } from '../src/lib/utils/feed.ts';

const USER = '11111111-2222-4333-8444-555555555555';
const ENV = { R2_ACCOUNT_ID: 'acc', R2_BUCKET: 'bucket', R2_ACCESS_KEY_ID: 'id', R2_SECRET_ACCESS_KEY: 'top-secret' };

async function ask(t, { body = { mime: 'video/mp4', size: 1000 }, token = 'Bearer good', stored = 5, auth = 200, method = 'POST', env = ENV } = {}) {
    for (const name of Object.keys(ENV)) delete process.env[name];
    Object.assign(process.env, env);
    const calls = [];
    t.mock.method(globalThis, 'fetch', async url => {
        calls.push(String(url));
        if (String(url).includes('/auth/v1/user')) return new Response(JSON.stringify({ id: USER }), { status: auth });
        const last = String(url).includes('continuation-token');
        return new Response(last ? `<Size>${stored}</Size>` : '<Size>5</Size><NextContinuationToken>a/b=</NextContinuationToken>');
    });
    const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
    await handler({ method, headers: { authorization: token }, body }, res);
    t.mock.restoreAll();
    return { ...res, calls };
}

test('the signature matches the example in the AWS documentation', () => {
    const url = presign({
        method: 'GET', url: 'https://examplebucket.s3.amazonaws.com/test.txt', region: 'us-east-1', expires: 86400, now: new Date('2013-05-24T00:00:00Z'),
        accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    });
    assert.ok(url.endsWith('X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404'), url);
});

test('a signed-in author gets a link for one file in their own folder', async t => {
    const { code, data } = await ask(t);
    assert.equal(code, 200);
    assert.ok(isDatariotVideoUrl(data.publicUrl), data.publicUrl);
    assert.match(data.publicUrl, new RegExp(`/videos/${USER}/[^/]+\\.mp4$`));
    assert.equal(new URL(data.uploadUrl).searchParams.get('X-Amz-SignedHeaders'), 'cache-control;content-length;content-type;host');
    assert.ok(!JSON.stringify(data).includes('top-secret'));
});

test('bad requests are refused before anything is signed', async t => {
    for (const [options, code] of [
        [{ method: 'GET' }, 405], [{ env: {} }, 503], [{ token: undefined, body: { mime: 'image/png', size: 1 } }, 400],
        [{ body: { mime: 'toString', size: 1 } }, 400], [{ body: undefined, token: '' }, 401], [{ body: { mime: 'video/mp4', size: 0 } }, 400],
        [{ body: { mime: 'video/mp4', size: 50 * 1024 * 1024 + 1 } }, 413],
    ]) {
        const result = await ask(t, options);
        assert.equal(result.code, code, JSON.stringify(options));
        assert.equal(result.calls.length, 0);
    }
});

test('an invalid session, a Supabase outage and a full bucket give no link', async t => {
    assert.equal((await ask(t, { auth: 401 })).code, 401);
    assert.equal((await ask(t, { auth: 402 })).code, 503);
    const full = await ask(t, { stored: 9e9 });
    assert.equal(full.code, 507); assert.equal(full.data.uploadUrl, undefined);
});
