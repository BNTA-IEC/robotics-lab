import test from 'node:test';
import assert from 'node:assert/strict';
import { readProgram } from '../robot-arm-lab/challenge-program.mjs';
import { CHALLENGE_PROFILE } from '../robot-arm-lab/challenge-fr5.mjs';
import { initialWorld } from '../robot-arm-lab/challenge-model.mjs';
import { text } from '../robot-arm-lab/challenge-i18n.mjs';

const base = {version:2, profile:CHALLENGE_PROFILE, mode:'explore', axes:3};
const move = {type:'move', arm:'A', kind:'xyz', q:initialWorld('explore', 3).arms[0].q};
const open = {type:'open', arm:'A'};
const read = (steps, overrides={}) => readProgram(JSON.stringify({...base, ...overrides, steps}));

test('FR5 files retain their steps, with no imported scores or extra fields', () => {
  for (const mode of ['explore', 'easy', 'medium', 'hard']) {
    const restored = read([{...move, note:'ignore'}, open], {mode, replay:{status:'timerComplete'}});
    assert.deepEqual(restored.steps, [move, open]);
    assert.equal(restored.mode,mode);
    assert.equal(restored.replay,undefined);
  }
  assert.equal(read([move], {axes:6}).axes,6);
  assert.equal(read([move], {axes:undefined}).axes,6);
});

test('reject malformed gripper or move rows before touching the active program', () => {
  for (const bad of [null, {...open,q:'not joints'}, {...open,arm:'B'},
    {...move,q:[]}, {...move,q:[800,0,0,0,0,0]}, {...move,kind:'other'}, {...move,q:['0',0,0,0,0,0]}]) {
    assert.throws(()=>read([move,bad]));
  }
  for (const mismatch of [{version:1}, {profile:'legacy'}, {axes:4}, {mode:'unknown'}, {mode:undefined}]) {
    assert.throws(()=>read([move],mismatch));
  }
  assert.throws(()=>readProgram('incomplete data'));
});

test('legacy two-arm handoffs expand before checking the maximum step count', () => {
  const handoff = {type:'handoff',arm:'A'};
  assert.deepEqual(read([handoff],{mode:'hard'}).steps,[{type:'close',arm:'B'},open]);
  assert.equal(read(Array(50).fill(handoff),{mode:'hard'}).steps.length,100);
  assert.throws(()=>read([...Array(50).fill(handoff),open],{mode:'hard'}));
  assert.throws(()=>read(Array(101).fill(open)));
});

test('all program replacement prompts report the affected activity and count in both languages', () => {
  for (const lang of ['en','zh']) {
    for (const action of ['Record','Clear','Import']) {
      for (const key of ['confirm'+action,'accept'+action,'keepProgram','confirmSave']) {
        assert.notEqual(text(lang,key),key);
      }
    }
    const effect=text(lang,'removeSteps',{name:'XYZ',count:17});
    assert.match(effect,/XYZ/);
    assert.match(effect,/17/);
  }
});
