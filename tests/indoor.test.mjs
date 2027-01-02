import test from 'node:test';
import assert from 'node:assert/strict';
import indoor from '../home-helper-lab/missions/indoor.mjs';
import {trace} from '../home-helper-lab/missions/project.mjs';
import {graphics} from '../home-helper-lab/missions/stage.mjs';

const [parcel,pantry,water]=indoor;
function run(m,steps=m.example.steps,design={}){
  return trace(m,{steps,design:{...m.example.design,...design}});
}
function blocked(m,steps,reason,design){
  const result=run(m,steps,design);
  assert.equal(result.won,false);
  const stop=result.frames.at(-1);
  assert.ok(stop.error,stop.message);
  assert.match(stop.message,reason);
  assert.deepEqual(stop.state,result.frames.at(-2).state,'A blocked step may not move the load');
}

test('Indoor missions have an initial, deployed, delivered and parked state',()=>{
  for(const m of indoor){
    const {frames,won}=run(m);
    assert.ok(won,m.id);
    assert.equal(frames.length,m.example.steps.length+1);
    assert.equal(frames[0].status.parked,true);
    assert.equal(frames[0].status.done,false);
    assert.equal(frames[1].status.parked,false);
    assert.equal(frames.at(-2).status.done,true);
    assert.equal(frames.at(-2).status.parked,false);
    assert.equal(run(m,m.example.steps.slice(0,-1)).won,false);
    assert.equal(run(m,undefined,{tool:null}).won,false);
    for(const {state} of frames)assert.ok(Object.values(state).every(Number.isFinite));
  }
});
test('Parcel path respects the boots, bench edge, extended slide and reach',()=>{
  blocked(parcel,['forward'],/boots/);
  blocked(parcel,['left','left','forward'],/bench/);
  blocked(parcel,['left','forward','out','back'],/Retract/);
  blocked(parcel,['left','forward','out','down','grip','in'],/Lift/);
  blocked(parcel,undefined,/75 cm/,{reach:55});
  blocked(parcel,undefined,/75 cm/,{reach:60,tool:'cup'});
  assert.ok(run(parcel,undefined,{tool:'jaws',reach:60}).won);
  blocked(parcel,undefined,/43 cm/,{lift:40});
  assert.ok(run(parcel,undefined,{tool:'cup',lift:45,reach:75}).won);
  const route=['left','right',...parcel.example.steps];
  assert.ok(run(parcel,route).won,'A correct detour is valid');
});
test('Pantry lift respects shelf lips, support, rail limits and full box depth',()=>{
  const pick=['up','up','in','grip'];
  blocked(pantry,[...pick,'out'],/lip/);
  blocked(pantry,[...pick,'down'],/shelf/);
  blocked(pantry,[...pick,'up','release'],/support/);
  blocked(pantry,undefined,/104 cm/,{rail:100});
  blocked(pantry,undefined,/24 cm/,{travel:24});
  blocked(pantry,undefined,/fingertips/,{tool:'jaws',travel:27});
  assert.ok(run(pantry,undefined,{tool:'cup',rail:104,travel:27}).won);
  assert.ok(run(pantry,undefined,{tool:'jaws',rail:104,travel:30}).won);
});
test('Pitcher needs a full dose, tilt support and correct height for each station',()=>{
  const setup=['deploy','down','down','grip','up'];
  blocked(water,['deploy','left'],/tap/);
  blocked(water,[...setup,'right'],/leaves/);
  blocked(water,[...setup,'up','right','pour'],/empty/);
  blocked(water,[...setup,'left','fill','fill'],/measure/);
  blocked(water,undefined,/length/,{upper:32,fore:32});
  blocked(water,undefined,/hook/,{tool:'hook'});
  blocked(water,[...water.example.steps.slice(0,11),'left'],/Right the pitcher/);
});
test('Each indoor scene supports a bare robot and every attachment throughout its program',()=>{
  for(const m of indoor) for(const tool of [null,...m.tools.map(t=>t.id)]){
    const g=graphics(true),d={...m.example.design,tool};
    const v=m.scene(g,d);
    const states=run(m,undefined,{tool}).frames.map(f=>f.state);
    for(let i=0;i<states.length;i++){
      const s=states[i],next=states[i+1]||s;
      for(const t of [0,.5]){
        v.update(Object.fromEntries(Object.entries(s).map(([k,val])=>[k,val+(next[k]-val)*t])));
        g.root.updateMatrixWorld();
        g.root.traverse(o=>{assert.ok(o.matrixWorld.elements.every(Number.isFinite),m.id);});
      }
    }
    g.dispose();
  }
});
