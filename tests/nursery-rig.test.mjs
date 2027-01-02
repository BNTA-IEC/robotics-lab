import {test} from 'node:test';
import assert from 'node:assert/strict';
import missions from '../home-helper-lab/missions/nursery.mjs';
import {pose,starter} from '../home-helper-lab/missions/kinematics.mjs';
import {linkage} from '../home-helper-lab/missions/linkage.mjs';
import {trace} from '../home-helper-lab/missions/project.mjs';
import {graphics} from '../home-helper-lab/missions/stage.mjs';

function build(m,base,mount=base.mounts[0]){
  // Deliberately set the hidden reference links too short for the task.
  const stock=m.params.find(p=>m.rig.hide.includes(p.key));
  return {...m.example.design,[stock.key]:stock.min,rig:starter(m,base.id,mount.id)};
}

for(const m of missions){
  const pot=m.id==='pots';
  for(const base of m.rig.bases){
    test(m.id+' on '+base.id+' can carry, release and park with either tool',()=>{
      const alt=pot?{tool:'pads',gap:6.5}:{tool:'vacuum',width:3.5};
      for(const mount of base.mounts)for(const tool of [{},alt]){
        const design={...build(m,base,mount),...tool};
        const {frames,won}=trace(m,{design,steps:m.example.steps});
        assert.ok(won,frames.at(-1).message);
        assert.deepEqual(frames.at(-1).state,{...m.initial(design),placed:1});
        assert.ok(frames.some(f=>f.state.hold===1));
      }
    });
    test(m.id+' on '+base.id+' aligns the model, socket and carried load throughout travel',()=>{
      const {frames}=trace(m,m.example);
      for(const mount of base.mounts){
        const d=build(m,base,mount);
        // A custom scene must not use the reference robot's dimensions.
        for(const key of m.rig.hide)delete d[key];
        const g=graphics(true),scene=m.scene(g,d),arm=linkage(g,m,d);
        const wrist=g.root.getObjectByName('Nursery wrist'),load=g.root.getObjectByName('Nursery load');
        const saddle=g.root.getObjectByName('Beam saddle');
        const bounds=new g.T.Box3();
        for(const [i,{state:b}] of frames.entries()){
          const a=frames[Math.max(i-1,0)].state;
          for(const t of [0,.5,1]){
            const s=Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*t]));
            scene.update(s);
            arm(s);
            assert.ok(pose(m,d,s).valid);
            if(saddle)assert.deepEqual(saddle.position.toArray(),mount.origin(s,d));
            const [x,y,z]=m.rig.tip(s,d);
            assert.ok(Math.abs(bounds.setFromObject(wrist).max.y-y)<1e-5);
            assert.equal(wrist.position.x,x);
            assert.equal(wrist.position.z,z);
            if(s.hold)assert.deepEqual(load.position.toArray(),[x,s.y-m.level(d),z]);
            else assert.deepEqual(load.position.toArray(),s.placed?[m.pitch,0,pot?m.front:m.back]:[-m.pitch,0,m.front]);
          }
        }
        assert.ok(Number.isFinite(bounds.setFromObject(g.root).max.y));
        g.dispose();
      }
    });
  }
  test(m.id+' parks with a bare wrist before the tool choice',()=>{
    for(const base of m.rig.bases){
      const d={...build(m,base),tool:null},s=m.initial(d);
      const g=graphics(true),scene=m.scene(g,d);
      scene.update(s);
      const wrist=g.root.getObjectByName('Nursery wrist');
      assert.ok(Math.abs(new g.T.Box3().setFromObject(wrist).max.y-m.rig.tip(s,d)[1])<1e-5);
      assert.ok(pose(m,d,s).valid);
      g.dispose();
    }
  });
  test(m.id+' can use two side hinges on a tracking rail but not on a fixed beam',()=>{
    for(const base of m.rig.bases.filter(b=>b.id==='rail'||b.id==='gantry')){
      const design=build(m,base);
      for(const link of design.rig.links)link.type='pitch';
      const {won,frames}=trace(m,{design,steps:m.example.steps});
      if(base.id==='rail')assert.ok(won,frames.at(-1).message);
      else {
        assert.equal(won,false);
        assert.match(frames.at(-1).message,/sideways/);
      }
    }
  });
  test(m.id+' still checks contact, clearance and obstacles with a custom arm',()=>{
    const d=build(m,m.rig.bases[0]);
    const block=(steps,reason,override={})=>{
      const {frames,won}=trace(m,{design:{...d,...override},steps});
      assert.equal(won,false);
      assert.match(frames.at(-1).message,reason);
      assert.deepEqual(frames.at(-1).state,frames.at(-2).state);
    };
    block(m.example.steps,pot?/lip/:/bruise/,pot?{gap:9}:{width:3});
    block(m.example.steps,pot?/divider/:/guide/,{lift:pot?18:13});
    if(pot)block(['deploy','near'],/marker/);
    else block(['deploy','right','lower'],/full/);
  });
}
