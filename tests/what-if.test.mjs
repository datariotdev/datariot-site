import assert from 'node:assert/strict';
import test from 'node:test';
import {
  code,
  defaults,
  ids,
  matchClip,
  modelFor,
  parseCode,
  readReply,
  replyText,
  result,
  shareURL,
} from '../src/components/WhatIf/model.ts';

test('all valid slider ticks round-trip and give finite positive numbers', () => {
  for (const id of ids) {
    const model = modelFor(id);
    for (const [i, input] of model.inputs.entries()) {
      for (let step = 0; step <= Math.round((input.max - input.min) / input.step); step++) {
        const run = defaults(id);
        run.values[i] = +(input.min + step * input.step).toFixed(4);
        assert.deepEqual(parseCode(code(run)), run);
        assert.ok(Number.isFinite(result(run)) && result(run) > 0, code(run));
      }
    }
  }
});

test('reference cases and units', () => {
  const near = (id, values, expected) => assert.ok(Math.abs(result({ id, values }) - expected) < 0.001, id);
  near('impact', [40, 12, 0], 13543.5316);
  near('bridge', [6, 10, 30], 2 / 3);
  near('brake', [50, 1, 0.7], 27.9344);
  near('kick', [45, 20, 0], 400 / 9.81);
  near('prices', [100, 10, 2], 121);
  near('sun', [2, 1], 25);
  near('orbit', [400, 0], 92.46252);
  near('drop', [20, 0], 2.0193);
  near('pendulum', [1, 0], 2.0061);
  near('rocket', [50, 3], 3 * Math.log(2));
});
test('replays are bound to the correct clip, values and custom reference', () => {
  for (const id of ids) {
    const run = defaults(id);
    const reference = { id, values: modelFor(id).inputs.map((x) => x.max) };
    const text = replyText(run, 'clip-1', reference);
    const url = new URL(shareURL(run, 'clip-1', reference));
    assert.deepEqual(parseCode(url.searchParams.get('ref')), reference);
    assert.deepEqual(readReply(text, 'clip-1'), { run, reference });
    assert.deepEqual(readReply(replyText(run, 'clip-1'), 'clip-1')?.run, run);
    assert.equal(readReply(text, 'clip-2'), undefined);
    assert.equal(readReply(text.replace('≈', '≈ 100'), 'clip-1'), undefined);
    assert.equal(readReply(text.replace('datariot.xyz', 'example.com'), 'clip-1'), undefined);
  }
});
test('rejects malformed inputs and unrelated tags', () => {
  for (const raw of [
    '__proto__',
    'toString',
    'sun~NaN~1',
    'drop~20~99',
    'impact~40~2',
    'sun~0.51~1',
    'kick~85~20~',
    'drop~2~0~0',
  ])
    assert.equal(parseCode(raw), undefined);
  assert.ok(!shareURL(defaults('sun'), 'id&x=2').includes('clip='));
  assert.equal(matchClip({ title: 'The impact of AI', category: 'Engineering' }), undefined);
  assert.equal(matchClip({ title: 'A 3D-Printed Rocket Engine Fires', category: 'Engineering' }), 'rocket');
  assert.equal(matchClip({ title: 'How New Craters Form on the Moon' }), 'impact');
  assert.equal(matchClip({ title: 'How Solar Flares Affect Earth' }), 'sun');
  assert.equal(matchClip({ title: 'Мост через реку' }), 'bridge');
});
