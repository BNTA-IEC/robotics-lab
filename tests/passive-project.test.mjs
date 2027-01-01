import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeProject,encodeProject,newDesigns,starter} from '../home-helper-lab/passive/project.mjs';
import {evaluate,defaultDesign} from '../home-helper-lab/passive/model.mjs';
import {drawing} from '../home-helper-lab/passive/drawing.mjs';

function designFile(){
 const designs=newDesigns();
 designs.vase.hook.offset=5.25;
 designs.vase.fork=defaultDesign('fork');
 designs.mug.hook=defaultDesign('hook');
 designs.mug.fork.length=12;
 designs.vase.selected='hook';
 designs.mug.selected='fork';
 const trials=['vase','mug'].flatMap(task=>['fork','hook'].map(tool=>({task,design:{...designs[task][tool]}})));
 return JSON.parse(encodeProject('mug',designs,trials));
}

test('each task starts unassigned and both tools can be configured independently',()=>{
 const designs=newDesigns();
 for(const task of ['vase','mug']){
  assert.equal(designs[task].selected,null);
  for(const tool of ['fork','hook'])assert.deepEqual(designs[task][tool],starter(tool));
 }
 for(const tool of ['fork','hook'])assert.notEqual(designs.vase[tool],designs.mug[tool]);
 const fresh=decodeProject(encodeProject('mug',designs,[]));
 assert.deepEqual(fresh.designs,designs);
});

test('saving restores choices, all four sets of dimensions and trial results',()=>{
 const {task,designs,trials}=designFile();
 const restored=decodeProject(encodeProject(task,designs,trials));
 assert.deepEqual(restored,{task,designs,trials});
 assert.deepEqual(restored.trials.map(t=>evaluate(t.task,t.design).ok),[true,false,false,true]);
 restored.designs.mug.fork.length=21;
 assert.equal(restored.trials[2].design.length,12);
});
test('earlier files preserve the original tools, dimensions and trials',()=>{
 const old={type:'bnta-fixed-tools',version:1,task:'mug',
  designs:{vase:{gap:12,length:13},mug:{offset:6.25,lip:1.5}},
  trials:[{task:'vase',design:{gap:6,length:16}},{task:'mug',design:{offset:5,lip:1}}]};
 const result=decodeProject(JSON.stringify(old));
 assert.deepEqual(result.designs.vase,{selected:'fork',fork:{tool:'fork',...old.designs.vase},hook:starter('hook')});
 assert.deepEqual(result.designs.mug,{selected:'hook',hook:{tool:'hook',...old.designs.mug},fork:starter('fork')});
 assert.deepEqual(result.trials.map(t=>t.design.tool),['fork','hook']);
 assert.deepEqual(result.trials.map(t=>evaluate(t.task,t.design).ok),[false,true]);
 assert.deepEqual(decodeProject(encodeProject(result.task,result.designs,result.trials)),result);
 old.trials[0].design.gap=999;
 assert.throws(()=>decodeProject(JSON.stringify(old)));
});
test('invalid choices, mismatched tools and out-of-range or off-step dimensions are rejected',()=>{
 for(const alter of [
  p=>p.version=5,p=>p.type='other',p=>p.task='unknown',p=>p.designs=null,
  p=>p.designs.vase.selected='unknown',p=>delete p.designs.mug.selected,
  p=>p.designs.vase.hook.tool='fork',p=>p.designs.mug.fork.gap='10',
  p=>p.designs.vase.fork.gap=10.3,p=>p.designs.mug.hook.lip=4.25,
  p=>p.trials.push({task:'unknown'}),p=>p.trials=Array(31).fill(p.trials[0]),
  p=>p.trials[1].design.offset=1,p=>delete p.trials[1].design.lip,
  p=>p.trials[0].design.tool='hook',p=>p.trials[3].design.tool='toString'
 ]){
  const project=designFile();alter(project);
  assert.throws(()=>decodeProject(JSON.stringify(project)));
 }
});
test('neutral object sketches and both projections of every tool use finite dimensions',()=>{
 const d=defaultDesign('fork');
 assert.match(drawing('vase',d,false,evaluate('vase',d).contactHeight).caption,/Contact at 8 cm · radius 5 cm/);
 for(const id of ['vase','mug']){
  const neutral=drawing(id,null,false);
  assert.equal(neutral.toggle,'');
  assert.doesNotMatch(neutral.caption,/fork|hook/i);
  for(const tool of ['fork','hook'])for(const alt of [false,true]){
   const view=drawing(id,starter(tool),alt);
   assert.doesNotMatch(view.svg,/NaN|undefined/);
   assert.ok(view.svg.includes(view.label));
  }
 }
});
