import test from 'node:test';
import assert from 'node:assert/strict';
import {TASKS, PHASES, defaultDesign, evaluate, sample} from '../home-helper-lab/passive/model.mjs';

const near = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-8, `${value} ≠ ${expected}`);
const vase = {gap:10, length:16};
const mug = {offset:6.5, lip:1.5};

test('independent activities use their own dimensions, sources and targets', () => {
  assert.deepEqual(defaultDesign('vase'), vase);
  assert.deepEqual(defaultDesign(TASKS.mug), mug);
  const copy = defaultDesign('vase');
  copy.length = 5;
  assert.deepEqual(defaultDesign('vase'), vase);
  assert.equal(evaluate('vase', vase).contactHeight, 8);
  assert.equal(evaluate('vase', vase).freeRise, 6);
  assert.equal(evaluate('mug', mug).contactHeight, 8);
  assert.equal(evaluate('mug', mug).freeRise, 2.5);
  assert.deepEqual(TASKS.vase.target, [24,6,0]);
  assert.deepEqual(TASKS.mug.target, [24,3,0]);
  assert.throws(() => defaultDesign('unknown'), RangeError);
});

for (const [id, design, reason] of [
  ['vase', {gap:6,length:16}, 'narrow'],
  ['vase', {gap:15,length:16}, 'wide'],
  ['vase', {gap:10,length:9}, 'short'],
  ['mug', {offset:4,lip:1.5}, 'body'],
  ['mug', {offset:8.5,lip:1.5}, 'outer'],
  ['mug', {offset:6.5,lip:2.5}, 'high'],
  ['mug', {offset:6.5,lip:.5}, 'low']
]) {
  test(`${id} failure (${reason}) stops at the obstruction or missed support`, () => {
    const fit = evaluate(id, design);
    assert.equal(fit.ok, false);
    assert.equal(fit.reason, reason);
    assert.ok(fit.message.length > 20);
    assert.ok(fit.stopProgress > 0 && fit.stopProgress <= .28);
    const end = sample(id, design, 1);
    assert.deepEqual(end, sample(id, design, fit.stopProgress));
    assert.equal(end.phase, 'Stopped');
    assert.ok(end.failed && end.done);
    for (let i = 0; i < 100; i++) {
      const s = sample(id, design, fit.stopProgress * (i / 100));
      assert.deepEqual(s.object, [-24,0,0]);
      assert.equal(s.held, false);
      assert.equal(s.done, false);
      assert.equal(s.failed, false);
    }
    assert.deepEqual(end.object, [-24,0,0]);
    assert.equal(end.held, false);
    const [, y, z] = end.tool;
    if (reason === 'narrow') near(Math.hypot(design.gap/2, z + 9 - design.length), 3.5);
    if (reason === 'short') assert.ok(z + 9 - design.length >= 0 && y === 0);
    if (reason === 'wide') assert.ok(y + 1 > 18);
    if (reason === 'body') near(Math.hypot(design.offset - .75, z - 3), 4);
    if (reason === 'high' || reason === 'outer') near(z - 3, 1);
    if (reason === 'low') assert.ok(y + 5.5 + design.lip < 8.75);
  });
}

test('first contact wins when a design has several problems', () => {
  assert.equal(evaluate('vase', {gap:4,length:5}).reason, 'short');
  assert.equal(evaluate('vase', {gap:4,length:9}).reason, 'narrow');
  assert.equal(evaluate('mug', {offset:3,lip:4}).reason, 'body');
  assert.equal(evaluate('mug', {offset:4.75,lip:4}).reason, 'high');
});

test('invalid or out-of-range dimensions cannot start a run', () => {
  for (const task of Object.values(TASKS)) {
    for (const {key,min,max} of task.parameters) {
      for (const value of [min - .01, max + .01, undefined, null, NaN, Infinity, '10']) {
        const design = {...defaultDesign(task), [key]:value};
        assert.equal(evaluate(task, design).reason, 'range');
        const frame = sample(task, design, 1);
        assert.deepEqual(frame.tool, [-24,0,24]);
        assert.deepEqual(frame.object, task.source);
        assert.ok(frame.done && frame.failed && !frame.held);
      }
    }
  }
});

test('all slider combinations respect the aperture, contact depth and crossbar limits', () => {
  for (const task of Object.values(TASKS)) {
    const [a,b] = task.parameters;
    for (let x = a.min; x <= a.max; x += a.step) {
      for (let y = b.min; y <= b.max; y += b.step) {
        const design = {[a.key]:x, [b.key]:y};
        const valid = task.id === 'vase'
          ? x > 7 && x < 15 && y > 9
          : x - .75 > 4 && x + .75 < 9 && y >= .75 && 5.5 + y < 8;
        const fit = evaluate(task, design);
        assert.equal(fit.ok, valid, JSON.stringify(design));
        if (!valid) continue;
        const atContact = sample(task, design, .28);
        if (task.id === 'vase') near(6 + .5 * (atContact.tool[1] + 2), x);
        else near(atContact.tool[1] + 5.5, 8);
        assert.deepEqual(sample(task, design, 1).object, task.target);
      }
    }
  }
});

test('a level lift has no snap at pickup or release, including reverse scrubbing', () => {
  for (const task of Object.values(TASKS)) {
    const design = defaultDesign(task), {freeRise} = evaluate(task, design);
    const poses = PHASES.map(({start}) => sample(task, design, start));
    assert.deepEqual(poses.map(s => s.phase), PHASES.map(p => p.phase));
    assert.deepEqual(poses.map(s => s.tool), [
      [-24,0,24], [-24,0,0], [-24,freeRise,0], [-24,16+freeRise,0],
      [24,16+freeRise,0], [24,task.target[1]+freeRise,0], [24,task.target[1],0], [24,task.target[1],24]
    ]);
    assert.ok(poses.at(-1).done && !poses.at(-1).failed);
    assert.deepEqual(sample(task, design, -1), poses[0]);
    assert.deepEqual(sample(task, design, 1.5), poses.at(-1));
    for (let i = 1000; i >= 0; i--) {
      const p = i/1000, s = sample(task, design, p);
      const [x,y,z] = s.tool;
      if (p < .28) assert.deepEqual(s.object, task.source);
      if (p >= .80) assert.deepEqual(s.object, task.target);
      assert.equal(s.held, p >= .28 && p < .80);
      if (s.held) {
        near(s.object[0], x);
        near(s.object[1] + freeRise, y);
        near(z, 0);
      }
      if (x > -24 && x < 24) near(s.object[1], 16);
      if (z > 0) assert.equal(s.held, false);
      if (task.id === 'mug' && p >= .80) {
        // Runner, rear mast and lip all remain above the rim, including as
        // the stanchion crosses the front edge of the sink during withdrawal.
        assert.ok(y + 3.5 > 6 && y + 4.5 > 6 && y + 5.5 > 6);
        if (z > 0) assert.ok(y + 5.5 + design.lip < task.target[1] + 8);
      }
    }
    for (const [i, {start}] of PHASES.entries()) assert.deepEqual(sample(task, design, start), poses[i]);
  }
});
