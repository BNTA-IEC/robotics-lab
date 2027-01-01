import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeProject,starter} from '../home-helper-lab/passive/project.mjs';
import {evaluate,defaultDesign} from '../home-helper-lab/passive/model.mjs';
import {drawing} from '../home-helper-lab/passive/drawing.mjs';

const designFile=()=>({type:'bnta-fixed-tools',version:1,task:'mug',
 designs:{vase:defaultDesign('vase'),mug:starter('mug')},
 trials:[{task:'vase',design:starter('vase')},{task:'mug',design:defaultDesign('mug')}]});
test('the starter exercises stop for distinct reasons and both tools survive a save',()=>{
 assert.equal(evaluate('vase',starter('vase')).reason,'narrow');
 assert.equal(evaluate('mug',starter('mug')).reason,'high');
 const original=designFile(),restored=decodeProject(JSON.stringify(original));
 assert.deepEqual(restored,{task:original.task,designs:original.designs,trials:original.trials});
 assert.deepEqual(restored.trials.map(t=>evaluate(t.task,t.design).ok),[false,true]);
});
test('invalid, oversized, out-of-range or off-step projects are rejected before use',()=>{
 for(const alter of [
  p=>p.version=5,p=>p.type='other',p=>p.task='unknown',p=>p.designs=null,
  p=>p.designs.vase.gap='10',p=>p.designs.vase.gap=10.3,p=>p.designs.mug.lip=4.25,
  p=>p.trials.push({task:'unknown'}),p=>p.trials=Array(31).fill(p.trials[0]),
  p=>p.trials[1].design.offset=1,p=>delete p.trials[1].design.lip
 ]){
  const project=designFile();alter(project);
  assert.throws(()=>decodeProject(JSON.stringify(project)));
 }
});
test('side and front drawings describe the same contact and give finite dimensions',()=>{
 const d=defaultDesign('vase');
 assert.match(drawing('vase',d,false,evaluate('vase',d).contactHeight).caption,/Contact at 8 cm · radius 5 cm/);
 for(const id of ['vase','mug'])for(const alt of [false,true]){
  const view=drawing(id,starter(id),alt);
  assert.doesNotMatch(view.svg,/NaN|undefined/);
  assert.ok(view.svg.includes(view.label));
 }
});
