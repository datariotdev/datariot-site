const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load({ token = 'token', link, linkStatus = 200, putStatus = 200 }) {
    const sent = [];
    const fetch = async (url, options) => {
        sent.push({ url, ...options });
        return { ok: linkStatus === 200, json: async () => link };
    };
    class XMLHttpRequest {
        upload = {}; headers = {};
        open(method, url) { Object.assign(this, { method, url }); }
        setRequestHeader(name, value) { this.headers[name] = value; }
        send(body) {
            sent.push({ url: this.url, method: this.method, headers: this.headers, body });
            this.upload.onprogress?.({ lengthComputable: true, loaded: 21, total: 42 });
            this.status = putStatus;
            if (putStatus) this.onload(); else this.onerror();
        }
    }
    const seen = [];
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync('src/lib/publish/mediaUpload.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const supabase = { auth: { getSession: async () => ({ data: { session: token ? { access_token: token } : null } }) } };
    vm.runInNewContext(code, { module, exports: module.exports, fetch, XMLHttpRequest, ArrayBuffer, require: p => p.includes('supabase') ? { supabase } : { Platform: { OS: 'web' } } });
    return { sent, seen, upload: () => module.exports.uploadVideo('1800000000000-abc123xyz.mp4', { size: 42 }, 'video/mp4', percent => seen.push(percent)) };
}
const upload = { url: 'https://bucket.test/signed', headers: { 'content-type': 'video/mp4' } };
test('asks for a link, then sends the file straight to storage', async () => {
    const h = load({ link: { url: 'https://media.test/v.mp4', upload } });
    assert.equal(await h.upload(), 'https://media.test/v.mp4');
    assert.deepEqual(h.sent.map(s => [s.method, s.url]), [['POST', '/api/upload'], ['PUT', upload.url]]);
    assert.equal(JSON.parse(h.sent[0].body).size, 42);
    assert.deepEqual(h.seen, [50]);
    assert.equal(h.sent[1].headers.authorization, undefined, 'the session never goes to the storage host');
});
test('does not send a video that is already stored', async () => {
    const h = load({ link: { url: 'https://media.test/v.mp4' } });
    await h.upload(); assert.equal(h.sent.length, 1);
});
test('explains why an upload was refused', async () => {
    await assert.rejects(load({ token: null }).upload(), /Sign in/);
    await assert.rejects(load({ linkStatus: 507, link: { error: 'STORAGE_FULL' } }).upload(), /not enough video storage/);
    await assert.rejects(load({ linkStatus: 413, link: { error: 'VIDEO_TOO_LARGE' } }).upload(), /1 GB/);
    await assert.rejects(load({ putStatus: 0, link: { url: 'https://media.test/v.mp4', upload } }).upload(), /could not be uploaded/);
    await assert.rejects(load({ putStatus: 403, link: { url: 'https://media.test/v.mp4', upload } }).upload(), /could not be uploaded/);
});
