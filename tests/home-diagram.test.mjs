import {test} from 'node:test';
import assert from 'node:assert/strict';
import {armDiagramGeometry,armDiagramMarkup} from '../home-helper-lab/home/arm-diagram.js';
import {starterArm,standardBase,previewForTask} from '../home-helper-lab/home/design-plan.js';
import {END_EFFECTORS,toolBoxes} from '../home-helper-lab/studio/gripper.js';
import {toolAdvice,effectorButton} from '../home-helper-lab/home/end-effector.js';

test('design measurements follow the actual tool and example stop in both projections',()=>{
 const design={joints:starterArm(),base:standardBase(),parts:[]};
 for(const tool of END_EFFECTORS){
  design.tool=tool.id;
  for(const view of ['side','top']){
   const pickup=previewForTask(0,'pickup'),finish=previewForTask(0,'place');
   const geometry=armDiagramGeometry(design,{view,context:pickup});
   assert.equal(geometry.toolLines.length,toolBoxes(design).length);
   const wrist=geometry.fk.tip;
   assert.ok(Math.abs(Math.hypot(...geometry.tcp.map((v,i)=>v-wrist[i]))-tool.centre[1])<1e-6);
   const start=armDiagramMarkup(design,{view,context:pickup});
   const end=armDiagramMarkup(design,{view,context:finish});
   assert.match(start,/Example stop/);
   assert.match(start,/93.4 cm above centre/);
   assert.match(end,/24.9 cm above centre/);
   assert.doesNotMatch(start+end,/NaN|undefined/);
  }
  assert.ok(effectorButton(design,0).includes(tool.name));
  assert.ok(toolAdvice(tool,0).length>10);
 }
});
test('no measurements appear without an arm and the pot warns about suction',()=>{
 const design={tool:'suction-cup',base:standardBase(),parts:[],joints:[]};
 assert.equal(armDiagramGeometry(design).tcp,null);
 assert.doesNotMatch(armDiagramMarkup(design,{context:previewForTask(0)}),/Example stop/);
 assert.match(effectorButton(design,1),/needs a gripper/);
 assert.doesNotMatch(effectorButton(design,2),/needs a gripper/);
});
