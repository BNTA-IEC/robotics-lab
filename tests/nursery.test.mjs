import {test} from 'node:test';
import assert from 'node:assert/strict';
import missions,{scara,chains} from '../home-helper-lab/missions/nursery.mjs';

const [pots,berry]=missions;
function run(m,steps,config={}) {
  const d={...m.example.design,...config};
  let s=m.initial(d);
  for(const cmd of steps) {
    const out=m.step(Object.freeze(s),cmd,d);
    assert.ok(!out.error,m.id+' '+cmd+' '+out.message);
    assert.ok(Object.values(out.state).every(Number.isFinite));
    s=out.state;
  }
  return {s,d};
}
function checkStop(m,steps,cmd,regex,config) {
  const {s,d}=run(m,steps,config);
  const out=m.step(Object.freeze(s),cmd,d);
  assert.equal(out.error,true);
  assert.match(out.message,regex);
  assert.deepEqual(out.state,s,'a blocked move leaves the load and arm in place');
}

for(const [m,alt] of [[pots,{tool:'pads',gap:6.5}],[berry,{tool:'vacuum',width:3.5}]]) {
  test(m.id+' requires task AND parked, and works with either tool',()=>{
    const steps=m.example.steps;
    checkStop(m,[],'deploy',/tool/,{tool:null});
    checkStop(m,[],'left',/Deploy/);
    const empty=run(m,['deploy','park']);
    assert.equal(m.status(empty.s,empty.d).done,false);
    for(const design of [{},alt]) {
      const {s,d}=run(m,steps.slice(0,-1),design);
      assert.equal(m.status(s,d).done,true);
      assert.equal(m.status(s,d).parked,false);
      const end=m.step(s,'park',d);
      assert.ok(!end.error);
      assert.deepEqual(end.state,{...m.initial(d),placed:1});
      const result=m.status(end.state,d);
      assert.ok(result.parked&&result.done);
    }
  });
}

test('SCARA checks marker, loaded height, grip size, outreach and pickup order',()=>{
  const start=['deploy','left','near','lower'];
  checkStop(pots,start,'right',/Lift/);
  checkStop(pots,start,'grasp',/pot wall/,{gap:7});
  checkStop(pots,start,'grasp',/lip/,{gap:9});
  checkStop(pots,start,'grasp',/squeeze/,{tool:'pads',gap:5});
  checkStop(pots,['deploy','left'],'near',/links reach/,{link:24});
  const lifted=start.concat('grasp','lift');
  checkStop(pots,lifted,'right',/marker/);
  checkStop(pots,lifted.concat('far'),'right',/divider/,{lift:18});
  checkStop(pots,lifted,'release',/pocket/);
  // Route is not a hard-coded sequence. A student can scout, then pick.
  const {s,d}=run(pots,['deploy','right','left','left',...pots.example.steps.slice(2)]);
  assert.ok(pots.status(s,d).parked&&s.placed);
});

test('Delta distinguishes leaf, occupied pocket, insufficient reach and belt guide',()=>{
  const left=['deploy','left'];
  checkStop(berry,left.concat('far','lower'),'grasp',/leaf/);
  checkStop(berry,['deploy','right'],'lower',/full/);
  checkStop(berry,left,'lower',/rods/,{rods:36});
  checkStop(berry,left.concat('lower'),'grasp',/bruise/,{width:3});
  checkStop(berry,left.concat('lower'),'grasp',/cup overlaps/,{tool:'vacuum',width:6});
  checkStop(berry,left.concat('lower','grasp','lift'),'right',/guide/,{lift:13});
  const {s}=run(berry,['deploy','left','lower','grasp','lift','right','right','far','lower','release','lift','left','park']);
  assert.equal(s.placed,1);
});

test('all intermediate SCARA and Delta poses preserve linkage lengths',()=>{
  const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const near=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-7,actual+' ≠ '+want);
  for(const m of missions){
    const d=m.example.design;
    let s=m.initial(d);
    for(const cmd of m.example.steps) {
      const {state:n}=m.step(s,cmd,d);
      for(let i=0;i<=24;i++) {
        const pose={};for(const k of ['x','y','z'])pose[k]=s[k]+(n[k]-s[k])*i/24;
        if(m===pots) {
          const e=scara(pose,d);
          assert.ok(e.valid);
          near(Math.hypot(e.x,e.z+29),d.link);
          near(Math.hypot(pose.x-e.x,pose.z-e.z),d.link);
        } else for(const c of chains(pose,d)) {
          assert.ok(c.valid);
          near(dist(c.shoulder,c.elbow),18);
          near(dist(c.elbow,c.wrist),d.rods);
        }
      }
      s=n;
    }
  }
});
