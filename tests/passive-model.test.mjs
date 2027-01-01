import test from 'node:test';
import assert from 'node:assert/strict';
import {TASKS, TOOLS, PHASES, defaultDesign, evaluate, sample} from '../home-helper-lab/passive/model.mjs';

const near = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-8, `${value} ≠ ${expected}`);
const fork = {tool:'fork', gap:10, length:16};
const hook = {tool:'hook', offset:6.5, lip:1.5};

test('tool choices own their dimensions independently of the objects', () => {
  assert.deepEqual(defaultDesign('fork'), fork);
  assert.deepEqual(defaultDesign(TOOLS.hook), hook);
  const copy = defaultDesign('fork');
  copy.length = 5;
  assert.deepEqual(defaultDesign('fork'), fork);
  assert.equal(evaluate('vase', fork).contactHeight, 8);
  assert.equal(evaluate('vase', fork).freeRise, 6);
  assert.equal(evaluate('mug', hook).contactHeight, 8);
  assert.equal(evaluate('mug', hook).freeRise, 2.5);
  assert.deepEqual(TASKS.vase.target, [24,6,0]);
  assert.deepEqual(TASKS.mug.target, [24,3,0]);
  for (const task of Object.values(TASKS)) {
    assert.ok(!('parameters' in task) && !('tool' in task));
    assert.throws(() => defaultDesign(task), RangeError);
  }
  assert.throws(() => defaultDesign('unknown'), RangeError);
});

test('old examples identify tools by dimensions only, and invalid choices cannot silently select a tool', () => {
  for (const task of Object.values(TASKS)) {
    for (const {tool,...dimensions} of [fork,hook]) {
      assert.deepEqual(evaluate(task,dimensions), evaluate(task,{tool,...dimensions}));
      assert.deepEqual(sample(task,dimensions,1), sample(task,{tool,...dimensions},1));
    }
    for (const value of [null,{}, {gap:10,length:16,lip:1,offset:6}, {...fork,tool:'vase'}, {...hook,tool:null}]) {
      assert.equal(evaluate(task,value).reason,'tool');
      assert.equal(sample(task,value,1).failed,true);
    }
    assert.equal(evaluate(task,{...fork,tool:'hook'}).reason,'range');
  }
});

for (const [id, design, reason] of [
  ['vase', {...fork,gap:6}, 'narrow'],
  ['vase', {...fork,gap:15}, 'wide'],
  ['vase', {...fork,length:9}, 'short'],
  ['mug', {...hook,offset:4}, 'body'],
  ['mug', {...hook,offset:8.5}, 'outer'],
  ['mug', {...hook,lip:2.5}, 'high'],
  ['mug', {...hook,lip:.5}, 'low'],
  ['mug', {...fork,gap:6}, 'mugWall'],
  ['mug', fork, 'lowerBar'],
  ['mug', {...fork,length:5}, 'miss'],
  ['vase', {...hook,offset:4.5}, 'vaseWall'],
  ['vase', hook, 'guide']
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
    if (reason === 'mugWall') near(Math.hypot(design.gap/2, z + 9 - design.length), 4);
    if (reason === 'lowerBar') near(z + 9 - design.length, 1);
    if (reason === 'miss') assert.ok(z === 0 && y + 1 > 11);
    if (reason === 'vaseWall') near(Math.hypot(design.offset - .75, z - 3), 3 + (5.5 + design.lip)/4);
    if (reason === 'guide') near(Math.hypot(4,z - 1.5), 3 + 4.5/4);
  });
}

test('first contact wins when a design has several problems', () => {
  assert.equal(evaluate('vase', {gap:4,length:5}).reason, 'short');
  assert.equal(evaluate('vase', {gap:4,length:9}).reason, 'narrow');
  assert.equal(evaluate('mug', {offset:3,lip:4}).reason, 'body');
  assert.equal(evaluate('mug', {offset:4.75,lip:4}).reason, 'high');
  assert.equal(evaluate('mug', {...fork,gap:7.5}).reason, 'mugWall');
  assert.equal(evaluate('mug', {...fork,gap:8}).reason, 'lowerBar');
  assert.equal(evaluate('mug', {...fork,length:8}).reason, 'lowerBar');
  assert.equal(evaluate('mug', {...fork,length:7}).reason, 'miss');
  assert.equal(evaluate('vase', {...hook,offset:5.5,lip:1}).reason, 'guide');
  assert.equal(evaluate('vase', {...hook,offset:5.5,lip:2}).reason, 'vaseWall');
});

test('invalid or out-of-range dimensions cannot start a run', () => {
  for (const task of Object.values(TASKS)) for (const tool of Object.values(TOOLS)) {
    for (const {key,min,max} of tool.parameters) {
      for (const value of [min - .01, max + .01, undefined, null, NaN, Infinity, '10']) {
        const design = {...defaultDesign(tool), [key]:value};
        assert.equal(evaluate(task, design).reason, 'range');
        const frame = sample(task, design, 1);
        assert.deepEqual(frame.tool, [-24,0,24]);
        assert.deepEqual(frame.object, task.source);
        assert.ok(frame.done && frame.failed && !frame.held);
      }
    }
  }
});

test('all slider combinations for each tool against both objects respect contact and hold limits', () => {
  let trials = 0;
  for (const task of Object.values(TASKS)) for (const tool of Object.values(TOOLS)) {
    const [a,b] = tool.parameters;
    for (let x = a.min; x <= a.max; x += a.step) {
      for (let y = b.min; y <= b.max; y += b.step) {
        trials++;
        const design = {tool:tool.id, [a.key]:x, [b.key]:y};
        const valid = task.id === 'vase'
          ? tool.id === 'fork' && x > 7 && x < 15 && y > 9
          : tool.id === 'hook' && x - .75 > 4 && x + .75 < 9 && y >= .75 && 5.5 + y < 8;
        const fit = evaluate(task, design);
        assert.equal(fit.ok, valid, JSON.stringify(design));
        if (!valid) {
          const end = sample(task,design,1);
          assert.ok(end.failed && end.done && !end.held);
          assert.deepEqual(end.object, task.source);
          for (const {start} of PHASES) {
            const frame = sample(task,design,start);
            assert.equal(frame.held,false);
            assert.deepEqual(frame.object,task.source);
          }
          if (task.id === 'mug' && tool.id === 'fork') {
            // Neither tine can cross the first obstacle along -Z. The right
            // tine always overlaps the handle's X interval on these sliders.
            const front = Math.max(1, Math.sqrt(Math.max(0,16 - (x/2)**2)));
            near(end.tool[2], Math.max(0, front - (9 - y)));
            if (9 - y > front) assert.equal(fit.reason,'miss');
            else assert.equal(fit.reason,front === 1 ? 'lowerBar' : 'mugWall');
          }
          if (task.id === 'vase' && tool.id === 'hook') {
            const radius = 3 + (5.5 + y)/4;
            if (x - .75 <= radius) {
              assert.equal(fit.reason,'vaseWall');
              near(Math.hypot(x - .75, end.tool[2] - 3), radius);
            } else {
              assert.equal(fit.reason,'guide');
              near(Math.hypot(4,end.tool[2] - 1.5), 4.125);
            }
          }
          continue;
        }
        const atContact = sample(task, design, .28);
        if (task.id === 'vase') near(6 + .5 * (atContact.tool[1] + 2), x);
        else near(atContact.tool[1] + 5.5, 8);
        assert.deepEqual(sample(task, design, 1).object, task.target);
      }
    }
  }
  assert.equal(trials,2030);
});

test('a level lift has no snap at pickup or release, including reverse scrubbing', () => {
  for (const [task,design] of [[TASKS.vase,fork],[TASKS.mug,hook]]) {
    const {freeRise} = evaluate(task, design);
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
