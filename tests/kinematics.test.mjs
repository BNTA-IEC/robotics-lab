import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../home-helper-lab/missions/catalog.mjs';
import {trace,workbook,validate} from '../home-helper-lab/missions/project.mjs';
import {checkMove,JOINTS,LIMIT,pose,solve,starter} from '../home-helper-lab/missions/kinematics.mjs';

const plus=(a,b)=>a.map((v,i)=>v+b[i]);
const scale=(a,s)=>a.map(v=>s*v);
const distance=(a,b)=>Math.hypot(...plus(a,scale(b,-1)));
const ball=length=>({type:'ball',length});
const vector=(type,length)=>({type,length});

test('exactly folded, fully extended and unequal links preserve physical lengths',()=>{
  for(const lengths of [[15],[4,9],[10,10],[12,28,15],[10,10,10,10,10,10]]){
    const sum=lengths.reduce((a,b)=>a+b),inner=Math.max(0,2*Math.max(...lengths)-sum);
    for(const r of [0,1,inner,sum/2,sum,sum+10]){
      const vectors=solve(lengths.map(ball),[0,r,0]);
      vectors.forEach((v,i)=>assert.ok(Math.abs(Math.hypot(...v)-lengths[i])<1e-6));
      assert.ok(Math.abs(Math.hypot(...vectors.reduce(plus))-Math.max(inner,Math.min(sum,r)))<1e-6);
    }
  }
});

test('mixed solver can fold a vertical slide, ball joint and horizontal swivel together',()=>{
  for(const [links,goal] of [
    [[vector('lift',40),ball(40),vector('turn',50)],[0,12,-26]],
    [[ball(40),vector('lift',40)],[40,10,0]],
    [[vector('hinge',10),vector('pitch',10)],[6,14,8]],
  ])assert.ok(distance(solve(links,goal).reduce(plus),goal)<.05);
});

test('20,000 reproducible reachable mixed targets retain joint axes and lengths',()=>{
  let seed=33971917;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let count=2;count<=LIMIT;count++)for(let i=0;i<4000;i++){
    const links=Array.from({length:count},()=>vector(JOINTS[Math.floor(rand()*JOINTS.length)].id,5+Math.floor(rand()*56)));
    if(links.every(l=>l.type===links[0].type)){i--;continue;}
    const joints=links.map(l=>JOINTS.find(j=>j.id===l.type));
    const target=links.map(({length},i)=>{
      const {axis,normal}=joints[i];
      if(axis!==undefined)return [0,1,2].map(k=>k===axis?(rand()*2-1)*length:0);
      const v=[0,1,2].map(k=>k===normal?0:rand()*2-1);
      return scale(v,length/Math.hypot(...v));
    }).reduce(plus);
    const result=solve(links,target);
    assert.ok(distance(result.reduce(plus),target)<.05,JSON.stringify({links,target}));
    result.forEach((v,j)=>{
      const {axis,normal}=joints[j];
      if(axis===undefined){
        assert.ok(Math.abs(Math.hypot(...v)-links[j].length)<1e-6);
        if(normal!==undefined)assert.equal(v[normal],0);
      }else{
        assert.ok(Math.abs(v[axis])<=links[j].length+1e-6);
        for(let k=0;k<3;k++)if(k!==axis)assert.ok(Math.abs(v[k])<1e-6);
      }
    });
  }
});

test('a reachable start and end cannot bypass a blocked intermediate position',()=>{
  const rig={size:.5,max:50,bases:[{id:'b',mounts:[{id:'m',origin:()=>[0,0,0]}]}],
    tip:s=>[s.x,0,0],obstacles:()=>[{min:[-1,4,-1],max:[1,6,1],label:'beam'}]};
  const m={rig,initial:()=>({x:-9}),status:s=>({done:s.x>0,parked:true}),step:()=>({state:{x:9}})};
  const design={tool:'cup',rig:{base:'b',mount:'m',links:[ball(5),ball(5)]}};
  for(const x of [-9,9])assert.ok(pose(m,design,{x}).valid);
  assert.match(checkMove(m,design,{x:-9},{x:9}).error,/beam/);
  const run=trace(m,{design,steps:['across']});
  assert.ok(!run.won&&run.frames.at(-1).error);
  assert.deepEqual(run.frames[0].state,run.frames[1].state);
  assert.ok(!pose(m,design,run.frames[1].attempt).valid);
});

test('a short arm cannot park or win and the wrist keeps its true position',()=>{
  for(const m of catalog){
    const d={...m.example.design,rig:{...starter(m),links:[ball(1)]}};
    const p=pose(m,d,m.initial(d));
    assert.ok(!p.valid&&p.gap>.05,m.id);
    assert.ok(Math.abs(distance(...p.points)-1)<1e-6);
    const {frames,won}=trace(m,{design:d,steps:m.example.steps});
    assert.ok(!won&&frames[0].blocked&&!frames[0].status.parked);
    assert.equal(frames.length,2);
  }
});

test('project files migrate old designs and recheck active and stored link chains',()=>{
  const book=workbook(catalog);
  assert.deepEqual(validate({...book,version:1},catalog),book);
  for(const m of catalog){
    const design={...m.example.design,rig:starter(m)};
    book.missions[m.id]={design,steps:m.example.steps,solved:true};
  }
  const copy=validate(book,catalog);
  assert.deepEqual(copy,book);
  assert.throws(()=>validate({...book,version:1},catalog));
  for(const m of catalog){
    const saved=book.missions[m.id].design;
    const {rig}=saved;
    for(const invalid of [false,null,{}, {...rig,base:'fake'}, {...rig,mount:'fake'}, {...rig,links:[]},
      {...rig,links:Array(LIMIT+1).fill(ball(20))},
      ...[null,ball(0),ball(m.rig.max+1),ball(1.1),ball('5'),vector('other',10)].map(link=>({...rig,links:[link]}))]){
      saved.rig=invalid;
      assert.throws(()=>validate(book,catalog));
    }
    saved.rig={...rig,links:[ball(1)]};
    assert.equal(validate(book,catalog).missions[m.id].solved,false);
    assert.deepEqual(copy.missions[m.id].design.rig,rig);
    delete saved.rig;
    saved.storedRig=rig;
    assert.deepEqual(validate(book,catalog).missions[m.id].design.storedRig,rig);
    saved.storedRig={...rig,links:[]};
    assert.throws(()=>validate(book,catalog));
    delete saved.storedRig;
    saved.rig=rig;
  }
});
