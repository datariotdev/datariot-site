import assert from 'node:assert/strict';
import test from 'node:test';
import { createClipTouch, createTaps, HOLD_AFTER, swipeAction, TAP_GAP } from '../src/lib/utils/clipGestures.ts';

const setup = t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const seen = [];
    return { seen, taps: createTaps({ single: () => seen.push('single'), double: () => seen.push('double') }), wait: ms => t.mock.timers.tick(ms) };
};
test('one tap pauses, two like without touching playback', t => {
    const { seen, taps, wait } = setup(t);
    taps.tap({ x: 100, y: 100 }); assert.deepEqual(seen, []);
    wait(TAP_GAP); assert.deepEqual(seen, ['single']);
    taps.tap({ x: 100, y: 100 }); wait(120); taps.tap({ x: 110, y: 96 }); wait(1000);
    assert.deepEqual(seen, ['single', 'double']);
});
test('a run of quick taps never pauses the clip', t => {
    const { seen, taps, wait } = setup(t);
    for (let i = 0; i < 5; i++) { taps.tap({ x: 50, y: 50 }); wait(120); }
    wait(1000);
    assert.equal(seen.includes('single'), false);
});
test('two taps far apart are two taps, and a closed player hears nothing', t => {
    const { seen, taps, wait } = setup(t);
    taps.tap({ x: 20, y: 20 }); wait(100); taps.tap({ x: 300, y: 500 }); wait(1000);
    assert.deepEqual(seen, ['single', 'single']);
    taps.tap({ x: 20, y: 20 }); taps.cancel(); wait(1000);
    assert.equal(seen.length, 2);
});
test('swipes ignore scrolling, short moves and the edges of the phone', () => {
    assert.equal(swipeAction(200, -90, 10, 412), 'comments');
    assert.equal(swipeAction(200, 90, 10, 412), 'save');
    assert.equal(swipeAction(200, 40, 0, 412), null);
    assert.equal(swipeAction(200, 90, 80, 412), null);
    assert.equal(swipeAction(8, 200, 0, 412), null);
    assert.equal(swipeAction(406, -200, 0, 412), null);
});

const phone = t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const seen = [], log = name => value => seen.push(value === undefined ? name : `${name}:${value}`);
    const touch = createClipTouch({ width: () => 412, onTap: log('tap'), onDoubleTap: () => seen.push('like'), onHold: log('hold'), onComments: log('comments'), onSave: log('save'), onMute: log('mute') });
    const wait = ms => t.mock.timers.tick(ms), at = (x, y = 300) => ({ x, y });
    return { seen, touch, wait, at, tap: () => { touch.start([at(200)]); wait(40); touch.end(0); } };
};
test('holding speeds the clip up until the finger lifts, and is not a tap', t => {
    const { seen, touch, wait, at, tap } = phone(t);
    touch.start([at(200)]); wait(HOLD_AFTER); touch.end(0); wait(1000);
    assert.deepEqual(seen, ['hold:true', 'hold:false']);
    tap(); wait(1000);
    assert.equal(seen.at(-1), 'tap');
});
test('scrolling away does nothing and always ends a hold', t => {
    const { seen, touch, wait, at } = phone(t);
    touch.start([at(200)]); touch.move([at(202, 330)]); touch.cancel(); wait(1000);
    assert.deepEqual(seen, []);
    touch.start([at(200)]); wait(HOLD_AFTER); touch.cancel();
    assert.deepEqual(seen, ['hold:true', 'hold:false']);
});
test('two fingers change the sound, swipes open comments and save', t => {
    const { seen, touch, wait, at, tap } = phone(t);
    touch.start([at(150)]); touch.start([at(150), at(260)]); wait(60); touch.end(1); touch.end(0); wait(1000);
    touch.start([at(300)]); touch.move([at(120)]); touch.end(0);
    touch.start([at(120)]); touch.move([at(300)]); touch.end(0);
    tap(); wait(100); tap(); wait(1000);
    assert.deepEqual(seen, ['mute', 'comments', 'save', 'like']);
});
