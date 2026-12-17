import assert from 'node:assert/strict';
import test from 'node:test';
import { enterVideoFullscreen, isVideoFullscreen } from '../src/lib/utils/videoFullscreen.ts';

function fixture(t) {
    const doc = new EventTarget();
    globalThis.document = doc;
    t.after(() => { delete globalThis.document; });
    const video = Object.assign(new EventTarget(), { tagName: 'VIDEO', controls: false, currentTime: 7 });
    return { doc, video };
}

test('requests the current video synchronously and restores inline controls once', async t => {
    const { doc, video } = fixture(t);
    video.requestFullscreen = async () => {
        doc.fullscreenElement = video;
        doc.dispatchEvent(new Event('fullscreenchange'));
    };
    const exits = [];
    const opened = enterVideoFullscreen(video, el => exits.push(el));
    assert.equal(isVideoFullscreen(), true);
    assert.equal(video.controls, true);
    await opened;
    assert.deepEqual(exits, []);
    video.currentTime = 12;
    doc.fullscreenElement = null;
    doc.dispatchEvent(new Event('fullscreenchange'));
    doc.dispatchEvent(new Event('fullscreenchange'));
    assert.deepEqual(exits, [video]);
    assert.equal(video.controls, false);
    assert.equal(video.currentTime, 12);
});

test('native WebKit video controls and end event work when document fullscreen is unavailable', async t => {
    const { doc, video } = fixture(t);
    doc.fullscreenEnabled = false;
    video.requestFullscreen = () => assert.fail('document fullscreen disabled');
    let opened = false;
    video.webkitEnterFullscreen = () => { opened = true; };
    let closed = false;
    await enterVideoFullscreen(video, () => { closed = true; });
    assert.equal(opened, true);
    video.dispatchEvent(new Event('webkitendfullscreen'));
    assert.equal(closed, true);
    assert.equal(video.controls, false);
});

test('denied or unsupported requests leave the original player intact', async t => {
    const { doc, video } = fixture(t);
    let exits = 0;
    const close = () => exits++;
    await assert.rejects(enterVideoFullscreen(null, close));
    await assert.rejects(enterVideoFullscreen(video, close));
    video.requestFullscreen = async () => { throw new Error('denied'); };
    await assert.rejects(enterVideoFullscreen(video, close), /denied/);
    doc.dispatchEvent(new Event('fullscreenchange'));
    assert.equal(exits, 0);
    assert.equal(video.controls, false);
    assert.equal(video.currentTime, 7);
});
