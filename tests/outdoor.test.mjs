import test from 'node:test';
import assert from 'node:assert/strict';
import outdoor from '../home-helper-lab/missions/outdoor.mjs';
import {graphics} from '../home-helper-lab/missions/stage.mjs';
import {trace} from '../home-helper-lab/missions/project.mjs';

const [weed,glass,mow]=outdoor;
function play(m,settings={},commands=m.example.steps){
  const design={...m.example.design,...settings};
  const {won,frames}=trace(m,{design,steps:commands});
  return {...frames.at(-1),won,frames};
}
function checkStop(output,reason){
  assert.equal(output.error,true);
  assert.equal(output.won,false);
  assert.match(output.message,reason);
  assert.deepEqual(output.state,output.frames.at(-2).state,'Blocked command changed the pose');
}

test('outdoor tasks require leaving home, performing the job and explicitly parking',()=>{
  for(const m of outdoor){
    const s=Object.freeze(m.initial(m.example.design));
    const initial=m.status(s,m.example.design);
    assert.ok(initial.parked&&!initial.done);
    const missing=m.step(s,m.example.steps[0],{...m.example.design,tool:null});
    assert.equal(missing.error,true);
    assert.deepEqual(missing.state,s);
    const early=play(m,{},m.example.steps.slice(0,-1));
    assert.ok(early.status.done&&!early.status.parked&&!early.won);
    const win=play(m);
    assert.equal(win.won,true);
    assert.ok(win.status.parked&&win.status.done);
    assert.deepEqual(m.initial(m.example.design),s);
  }
});

test('garden geometry supports alternative routes, attachments and measured clearance',()=>{
  assert.ok(play(weed,{tool:'fork',gap:4}).won);
  assert.ok(play(weed,{},['unlock','front','left','down','hold','up','front','right','drop','back','back','park']).won);
  checkStop(play(weed,{height:58}),/lettuce/);
  assert.ok(play(weed,{height:60}).won);
  checkStop(play(weed,{height:60},['unlock','left','left','front']),/hose/);
  checkStop(play(weed,{tool:'fork',gap:6}),/slips/);
  checkStop(play(weed,{tool:'fork',gap:3}),/pinches/);
  checkStop(play(weed,{gap:5}),/strike/);
  checkStop(play(weed,{gap:11}),/neighbouring/);
  checkStop(play(weed,{depth:12}),/pipe/);
  checkStop(play(weed,{depth:2}),/shallow/);
  checkStop(play(weed,{},['unlock','left','front','down','hold','right']),/buried/);
  checkStop(play(weed,{},['unlock','left','front','down','hold','up','drop']),/misses/);
  assert.equal(play(weed,{},['unlock','park']).won,false);
});

test('glass accounts for overlap, gaps, dry crossings, latch, tether and suction',()=>{
  assert.ok(play(glass,{tool:'edge'}).won);
  const uncovered=play(glass,{size:26,pitch:30});
  assert.ok(uncovered.status.parked&&!uncovered.won);
  assert.match(uncovered.status.message,/Gaps/);
  const extra=play(glass,{pitch:22},['start','up','right','down','left','down','right','down','left','down','right','stop','left','park']);
  assert.equal(extra.won,true);
  assert.equal(extra.state.suction,1);
  assert.equal(extra.state.wiping,0);
  const loop=play(glass,{},['start','right','left','stop','right','left','park']);
  assert.ok(!loop.won&&loop.status.parked);
  assert.match(loop.status.message,/25%/);
  checkStop(play(glass,{size:32}),/latch/);
  checkStop(play(glass,{cord:110}),/tether/);
  checkStop(play(glass,{},['start','park']),/Stop the wiping/);
  checkStop(play(glass,{},['start','up','up']),/Frame/);
  assert.equal(play(glass,{},['start','stop','park']).won,false);
});

test('mower tests the swept footprint and accepts either direction around the tree',()=>{
  checkStop(play(mow,{},['leave','ahead','right','ahead']),/trunk/);
  checkStop(play(mow,{},['leave','on','dock']),/Stop cutting/);
  checkStop(play(mow,{},['leave','right','dock']),/headlight/);
  checkStop(play(mow,{},['leave','left','ahead']),/boundary/);
  checkStop(play(mow,{tool:'wide'}),/red ball/);
  checkStop(play(mow,{buffer:9}),/red ball/);
  const thin=play(mow,{width:44});
  assert.ok(thin.status.parked&&!thin.won&&!thin.error);
  assert.match(thin.status.message,/edges/);
  assert.ok(play(mow,{tool:'wide',width:36}).won);
  assert.equal(play(mow,{},['leave','dock']).won,false);
  // Different command order from the example. Repeating the same four
  // segments in reverse must not count as all eight.
  const turn=['left','ahead','ahead'];
  const reverse=play(mow,{},['leave','right','on','ahead','ahead',...turn,...turn,...turn,'off','left','left','dock']);
  assert.equal(reverse.won,true);
  const partial=play(mow,{},['leave','on','ahead','ahead','right','ahead','ahead','right','right','ahead','ahead','left','ahead','ahead','left','left','off','dock']);
  assert.ok(partial.status.parked&&!partial.won);
  assert.match(partial.status.message,/4\/8/);
});

test('outdoor scenes animate all poses with finite numbers and no new scene nodes',()=>{
  for(const m of outdoor)for(const tool of [null,...m.tools.map(t=>t.id)]){
    const g=graphics(true);
    const design={...m.example.design,tool};
    if(tool==='fork')design.gap=4;
    if(m===mow&&tool==='wide')design.width=36;
    const view=m.scene(g,design);
    const {frames}=play(m,design);
    const meshCount=()=>{
      let n=0;
      g.root.updateMatrixWorld(true);
      g.root.traverse(node=>{
        if(node.isMesh)n++;
        assert.ok(node.matrixWorld.elements.every(Number.isFinite));
      });
      return n;
    };
    const before=meshCount();
    assert.ok(before>50&&before<280);
    let previous=frames[0].state;
    for(const {state} of frames){
      const tween=Object.fromEntries(Object.entries(previous).map(([k,v])=>[k,(v+state[k])/2]));
      for(const s of [tween,state]){
        assert.ok(Object.values(s).every(Number.isFinite));
        view.update(s);
        assert.equal(meshCount(),before);
      }
      previous=state;
    }
    g.dispose();
  }
});
