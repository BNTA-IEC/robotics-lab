import test from 'node:test';
import assert from 'node:assert/strict';
import outdoor from '../home-helper-lab/missions/outdoor.mjs';
import {graphics} from '../home-helper-lab/missions/stage.mjs';
import {trace} from '../home-helper-lab/missions/project.mjs';
import {starter} from '../home-helper-lab/missions/kinematics.mjs';

function designFor(m,base,place,tool=m.example.design.tool){
  const d={...m.example.design,tool,rig:starter(m,base.id,place.id)};
  if(tool==='fork')d.gap=4;
  if(m.id==='mow'&&tool==='wide')d.width=36;
  return d;
}

for(const m of outdoor)for(const base of m.rig.bases){
  test(m.id+' / '+base.label+' works from each mount and returns to park',()=>{
    for(const place of base.mounts)for(const {id} of m.tools){
      const design=designFor(m,base,place,id);
      const {won,frames}=trace(m,{design,steps:m.example.steps});
      assert.ok(won,place.label+' / '+id+' — '+frames.at(-1).message);
      assert.ok(frames.at(-1).status.parked);
      const lengths=design.rig.links.map(link=>link.length);
      for(const {state} of frames){
        const tip=m.rig.tip(state,design),origin=place.origin(state,design);
        const reach=Math.hypot(...tip.map((v,i)=>v-origin[i]));
        assert.ok(reach>1 && reach<lengths[0]+lengths[1]);
      }
    }
  });
}

test('moving base and tool sockets stay on their meshes in park, travel, turns and tool changes',()=>{
  for(const m of outdoor)for(const base of m.rig.bases)for(const place of base.mounts){
    for(const tool of [null,m.id==='glass'?'edge':m.example.design.tool]){
      const design=designFor(m,base,place,tool);
      const g=graphics(true),view=m.scene(g,design);
      const {frames}=trace(m,{design,steps:m.example.steps});
      let previous=frames[0].state;
      for(const {state} of frames){
        const midway=Object.fromEntries(Object.keys(state).map(k=>[k,(state[k]+previous[k])/2]));
        for(const s of [midway,state]){
          view.update(s);
          g.root.updateMatrixWorld(true);
          const pivots=[place.origin(s,design),m.rig.tip(s,design)];
          const nearest=[Infinity,Infinity];
          g.root.traverse(node=>{
            if(!node.isMesh)return;
            const e=node.matrixWorld.elements;
            assert.ok(e.every(Number.isFinite));
            for(const [i,[x,y,z]] of pivots.entries())
              nearest[i]=Math.min(nearest[i],Math.hypot(e[12]-x,e[13]-y,e[14]-z));
          });
          assert.ok(nearest.every(n=>n<=2.01),m.id+' / '+place.label+' / '+tool+' at '+nearest);
        }
        previous=state;
      }
      g.dispose();
    }
  }
});

test('custom arms preserve tool contact, clearance and drive constraints',()=>{
  const [weed,glass,mow]=outdoor;
  const attempt=(m,changes)=>{
    const base=m.rig.bases[0];
    return trace(m,{design:{...designFor(m,base,base.mounts[0]),...changes},steps:m.example.steps});
  };
  assert.equal(attempt(weed,{height:46}).won,true,'stock bridge is absent on a custom rig');
  for(const [m,delta,reason] of [
    [weed,{depth:12},/pipe/],[glass,{cord:110},/tether/],[mow,{buffer:9},/red ball/]
  ]){
    const {won,frames}=attempt(m,delta);
    assert.equal(won,false);
    assert.match(frames.at(-1).message,reason);
    assert.deepEqual(frames.at(-1).state,frames.at(-2).state);
  }
});

test('the same garden program can use three slides, but a folded elbow can strike a crop',()=>{
  const [weed]=outdoor,rig=starter(weed,'frame','middle');
  const run=()=>trace(weed,{design:{...weed.example.design,rig},steps:weed.example.steps});
  for(const link of rig.links)link.length=45;
  const collision=run();
  assert.equal(collision.won,false);
  assert.match(collision.frames.at(-1).message,/hits lettuce/);
  assert.deepEqual(collision.frames.at(-1).state,collision.frames.at(-2).state);

  rig.links=[{type:'slide',length:54},{type:'depth',length:34},{type:'lift',length:60}];
  assert.ok(run().won);
  rig.links[2].length=59;
  const tooShort=run();
  assert.equal(tooShort.won,false);
  assert.match(tooShort.frames.at(-1).message,/1 cm/);
});
