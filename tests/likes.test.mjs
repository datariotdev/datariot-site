import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/likes.mjs';

async function ask(t, answer, method = 'GET') {
    t.mock.method(globalThis, 'fetch', answer);
    t.mock.method(console, 'error', () => {});
    const headers = {};
    const response = { setHeader(k, v) { headers[k] = v; }, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
    await handler({ method }, response);
    t.mock.restoreAll();
    return { ...response, headers };
}

test('returns the like count of every clip and lets the CDN keep it', async t => {
    const { code, data, headers } = await ask(t, async () => Response.json({ documents: [{ name: 'a/b/clips/clip-1', fields: { likes: { integerValue: '3' } } }] }));
    assert.equal(code, 200); assert.deepEqual(data, { 'clip-1': 3 }); assert.match(headers['cache-control'], /s-maxage=600/);
});

test('an empty database is fine; an outage gives no counts', async t => {
    assert.deepEqual((await ask(t, async () => Response.json({}))).data, {});
    assert.equal((await ask(t, async () => new Response('', { status: 429 }))).code, 503);
    assert.equal((await ask(t, async () => Response.json({}), 'POST')).code, 405);
});
