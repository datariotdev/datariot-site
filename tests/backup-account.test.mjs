import assert from 'node:assert/strict';
import test from 'node:test';

process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_StoreId_test-secret';
const { default: handler, SIGN_UPS_PER_HOUR, TRIES_PER_HOUR } = await import('../api/account.mjs');

let visitors = 0;
/** A pretend private store and main sign-in service behind fetch. */
function world({ main = 402, files = new Map() } = {}) {
    const address = `10.0.0.${++visitors}`;
    globalThis.fetch = async (input, { method = 'GET', headers = {}, body } = {}) => {
        const url = new URL(input);
        if (url.pathname === '/auth/v1/health') { assert.ok(headers.apikey); return new Response('', { status: main }); }
        assert.equal(headers.authorization, 'Bearer vercel_blob_rw_StoreId_test-secret');
        if (url.hostname === 'storeid.private.blob.vercel-storage.com') {
            const file = files.get(url.pathname.slice(1));
            return file ? new Response(file) : new Response('', { status: 404 });
        }
        assert.equal(url.hostname, 'vercel.com');
        if (method === 'PUT') {
            assert.equal(headers['x-vercel-blob-access'], 'private');
            assert.equal(headers['x-allow-overwrite'], '0');
            const path = url.searchParams.get('pathname');
            if (files.has(path)) return new Response(JSON.stringify({ error: { code: 'bad_request', message: 'This blob already exists' } }), { status: 400 });
            files.set(path, body);
            return new Response('{}');
        }
        assert.equal(url.pathname, '/api/blob/delete');
        for (const old of JSON.parse(body).urls) files.delete(new URL(old).pathname.slice(1));
        return new Response('null');
    };
    const ask = async (action, extra = {}, method = 'POST') => {
        const answer = {};
        const response = { setHeader() {}, status(code) { answer.status = code; return this; }, json(data) { answer.body = data; return this; } };
        await handler({ method, headers: { 'x-forwarded-for': address }, body: { action, email: 'Ana@example.com', password: 'river stone 9', username: 'Ana_9', ...extra } }, response);
        return answer;
    };
    return { files, ask };
}

test('joins, signs in, and leaves nothing behind once moved', async () => {
    const { files, ask } = world();
    const joined = await ask('signup');
    assert.equal(joined.status, 200);
    assert.deepEqual({ email: joined.body.account.email, username: joined.body.account.username }, { email: 'ana@example.com', username: 'Ana_9' });
    assert.equal(files.size, 2);
    const stored = [...files.values()].join();
    assert.ok(!stored.includes('river stone 9'), 'the password itself is never stored');
    assert.ok(!JSON.stringify(joined.body).match(/hash|salt/));

    assert.deepEqual((await ask('signin')).body, joined.body);
    assert.deepEqual((await ask('signup')).body, joined.body, 'a second tap opens the same account');
    assert.deepEqual(await ask('signin', { password: 'wrong pass 1' }), { status: 401, body: { error: 'NOT_RECOGNISED' } });
    assert.equal((await ask('finish', { password: 'wrong pass 1' })).status, 401);
    assert.equal(files.size, 2);
    assert.deepEqual((await ask('finish')).body, { done: true });
    assert.equal(files.size, 0);
});

test('keeps emails and usernames unique, whatever the letter case', async () => {
    const { files, ask } = world();
    await ask('signup');
    assert.equal((await ask('signup', { password: 'another one 2' })).body.error, 'EMAIL_TAKEN');
    assert.equal((await ask('signup', { email: 'bo@example.com', username: 'ANA_9' })).body.error, 'USERNAME_TAKEN');
    assert.equal(files.size, 2);
});

test('finishes a sign-up that stopped after the username', async () => {
    const { files, ask } = world();
    await ask('signup');
    files.delete([...files.keys()].find(path => path.startsWith('accounts/')));
    assert.equal((await ask('signup')).status, 200);
    assert.equal(files.size, 2);
});

test('steps aside when the main service is open, and refuses bad details', async () => {
    assert.deepEqual(await world({ main: 200 }).ask('signup'), { status: 409, body: { error: 'MAIN_SERVICE_OPEN' } });
    for (const main of [401, 402, 403, 503]) assert.equal((await world({ main }).ask('signup')).status, 200, `an answer of ${main} is not open`);
    for (const [extra, error] of [
        [{ email: 'nope' }, 'INVALID_EMAIL'], [{ password: 'short' }, 'INVALID_PASSWORD'], [{ password: 'x'.repeat(73) }, 'INVALID_PASSWORD'],
        [{ username: 'a' }, 'INVALID_USERNAME'], [{ username: '../x' }, 'INVALID_USERNAME'], [{ username: 'Admin' }, 'INVALID_USERNAME'],
    ]) {
        const { files, ask } = world();
        assert.equal((await ask('signup', extra)).body.error, error);
        assert.equal(files.size, 0);
    }
    assert.equal((await world().ask('drop')).status, 400);
    assert.equal((await world().ask('signin', {}, 'GET')).status, 405);
});

test('slows down bulk sign-ups and guessing', async () => {
    const crowd = world();
    for (let i = 0; i < SIGN_UPS_PER_HOUR; i++) assert.equal((await crowd.ask('signup', { email: `u${i}@example.com`, username: `user${i}` })).status, 200);
    assert.equal((await crowd.ask('signup', { email: 'more@example.com', username: 'more' })).status, 429);
    const guesser = world();
    for (let i = 0; i < TRIES_PER_HOUR; i++) await guesser.ask('signin', { email: 'target@example.com' });
    assert.equal((await guesser.ask('signin', { email: 'target@example.com' })).status, 429);
});
