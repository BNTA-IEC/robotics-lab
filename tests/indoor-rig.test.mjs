import test from 'node:test';
import assert from 'node:assert/strict';
import indoor from '../home-helper-lab/missions/indoor.mjs';
import {interpolate,pose,starter} from '../home-helper-lab/missions/kinematics.mjs';
import {trace} from '../home-helper-lab/missions/project.mjs';
import {graphics} from '../home-helper-lab/missions/stage.mjs';

const [parcel,pantry,water]=indoor;
const build=(m,base,mount)=>({...m.example.design,rig:starter(m,base,mount)});
const run=(m,design)=>trace(m,{design,steps:m.example.steps});

test('Each indoor base delivers and parks even if hidden stock controls are too short',()=>{
  for(const m of indoor)for(const b of m.rig.bases){
    const d=build(m,b.id);
    for(const p of m.params)if(m.rig.hide.includes(p.key))d[p.key]=p.min;
    const {won,frames}=run(m,d);
    assert.ok(won,[m.id,b.id,frames.at(-1).message].join(' '));
    assert.ok(frames[0].status.parked);
    assert.equal(frames.at(-2).status.parked,false);
    assert.ok(frames.at(-1).status.parked);
  }
});

test('Custom bases preserve gripping, lip clearance, tool choice and tilt rules',()=>{
  assert.match(run(parcel,{...build(parcel),tool:'cup'}).frames.at(-1).message,/hits parcel/);
  assert.ok(run(parcel,{...build(parcel,'tracks'),tool:'cup'}).won);
  assert.ok(run(pantry,{...build(pantry),tool:'jaws'}).won);
  assert.match(run(pantry,{...build(pantry),tool:'jaws',travel:27}).frames.at(-1).message,/fingertips/);
  assert.match(run(water,{...build(water),tool:'hook'}).frames.at(-1).message,/hook/);
  assert.match(run(parcel,{...build(parcel),lift:40}).frames.at(-1).message,/43 cm/);
});

test('Changing the mounting point or link length can clear a failed movement',()=>{
  const far=build(water,'under','far');
  assert.match(run(water,far).frames.at(-1).message,/Short by/);
  for(const link of far.rig.links)link.length=47;
  assert.ok(run(water,far).won);
  const near=build(water,'under','near');
  for(const link of near.rig.links)link.length=37;
  const {frames,won}=run(water,near);
  assert.equal(won,false);
  assert.match(frames.at(-1).message,/tap/);
  assert.deepEqual(frames.at(-1).state,frames.at(-2).state);
  near.rig=starter(water,'under','near');
  assert.ok(run(water,near).won);
});

test('Rendered mount and tool sockets follow the solver, including driving, sliding and pouring',()=>{
  for(const m of indoor){
    const {frames}=run(m,m.example.design);
    for(const b of m.rig.bases)for(const mount of b.mounts)for(const tool of [null,...m.tools.map(t=>t.id)]){
      const d={...build(m,b.id,mount.id),tool},g=graphics(true);
      const scene=m.scene(g,d);
      const shoulder=g.root.getObjectByName('shoulder'),socket=g.root.getObjectByName('socket');
      for(let i=0;i<frames.length;i++)for(const t of [0,.5]){
        const state=interpolate(frames[i].state,(frames[i+1]||frames[i]).state,t);
        const {points,target}=pose(m,d,state);
        scene.update(state);
        for(const [node,position] of [[shoulder,points[0]],[socket,target]]){
          const actual=node.getWorldPosition(new g.T.Vector3());
          assert.ok(actual.distanceTo(new g.T.Vector3(...position))<1e-6,[m.id,b.id,mount.id,tool,node.name,i].join(' '));
        }
      }
      g.dispose();
    }
  }
});
