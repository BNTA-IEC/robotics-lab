import {TASKS} from './model.mjs';

// Start with one dimension to investigate in each exercise.
export const starter=task=>task==='vase'?{gap:6,length:16}:{offset:6.5,lip:3};

function check(condition){
 if(!condition)throw new Error('Invalid fixed tool project');
}
function taskId(value){check(value==='vase'||value==='mug');return value;}
function readDesign(task,values){
 const design={};
 for(const {key,min,max,step} of TASKS[task].parameters){
  const value=values?.[key];
  check(Number.isFinite(value)&&value>=min&&value<=max&&Number.isInteger((value-min)/step));
  design[key]=value;
 }
 return design;
}
export function decodeProject(text){
 const project=JSON.parse(text);
 check(project?.type==='bnta-fixed-tools'&&project.version===1);
 const task=taskId(project.task);
 const designs={vase:readDesign('vase',project.designs?.vase),mug:readDesign('mug',project.designs?.mug)};
 check(Array.isArray(project.trials)&&project.trials.length<=30);
 const trials=project.trials.map(entry=>{
  const task=taskId(entry?.task);
  return {task,design:readDesign(task,entry.design)};
 });
 return {task,designs,trials};
}
