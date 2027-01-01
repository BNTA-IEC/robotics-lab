import {TOOLS} from './model.mjs?v=choice1';

function check(condition){
 if(!condition)throw new Error('Invalid fixed tool project');
}
function taskId(value){check(value==='vase'||value==='mug');return value;}
function toolId(value){check(value==='fork'||value==='hook');return value;}

export function starter(tool){
 return toolId(tool)==='fork'?{tool,gap:6,length:16}:{tool,offset:6.5,lip:3};
}

// Keep independent measurements for each experiment. A new object always
// starts with a bare wrist until the student explicitly mounts a tool.
function blank(){
 return {selected:null,fork:starter('fork'),hook:starter('hook')};
}
export function newDesigns(){
 return {vase:blank(),mug:blank()};
}
function readDesign(tool,values){
 const design={tool:toolId(tool)};
 for(const {key,min,max,step} of TOOLS[tool].parameters){
  const value=values?.[key];
  check(Number.isFinite(value)&&value>=min&&value<=max&&Number.isInteger((value-min)/step));
  design[key]=value;
 }
 return design;
}
export function encodeProject(task,designs,trials){
 return JSON.stringify({type:'bnta-fixed-tools',version:2,task,designs,trials});
}
export function decodeProject(text){
 const project=JSON.parse(text);
 check(project?.type==='bnta-fixed-tools'&&[1,2].includes(project.version));
 const task=taskId(project.task);
 // Version 1 saved one untagged design for each object.
 const legacy=project.version===1;
 const historicalTool={vase:'fork',mug:'hook'};
 const designs=newDesigns();
 for(const id of ['vase','mug']){
  const saved=project.designs?.[id];
  if(legacy){
   const tool=historicalTool[id];
   designs[id][tool]=readDesign(tool,saved);
   designs[id].selected=tool;
  }else{
   designs[id].selected=saved?.selected===null?null:toolId(saved?.selected);
   for(const tool of ['fork','hook']){
    check(saved[tool]?.tool===tool);
    designs[id][tool]=readDesign(tool,saved[tool]);
   }
  }
 }
 check(Array.isArray(project.trials)&&project.trials.length<=30);
 const trials=project.trials.map(entry=>{
  const task=taskId(entry?.task);
  const tool=legacy?historicalTool[task]:toolId(entry.design?.tool);
  return {task,design:readDesign(tool,entry.design)};
 });
 return {task,designs,trials};
}
