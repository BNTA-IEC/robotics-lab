import {readRig,pose,checkMove} from './kinematics.mjs';

export const MAX=80;
export const blank=m=>({design:{tool:null,...Object.fromEntries(m.params.map(p=>[p.key,p.value]))},steps:[],solved:false});
export const workbook=missions=>({
  type:'bnta-house-missions',version:2,
  missions:Object.fromEntries(missions.map(m=>[m.id,blank(m)]))
});

// Replaying the prefix keeps edits, step-back and normal playback on the
// same movement rules. A blocked step never silently advances the cursor.
export function trace(m,{design,steps}){
  const start=m.initial(design);
  const frames=[{state:start,status:m.status(start,design),message:'At the start position.'}];
  const invalidStart=design.rig&&pose(m,design,start).error;
  if(invalidStart){
    frames[0].message='Cannot park. '+invalidStart;
    frames[0].status={...frames[0].status,parked:false};
    frames[0].blocked=true;
    if(design.tool&&steps.length)frames.push({...frames[0],error:true});
    return {frames,won:false};
  }
  if(!design.tool)return {frames,won:false};
  for(const id of steps){
    const previous=frames.at(-1).state;
    const result=m.step(previous,id,design);
    if(design.rig&&!result.error){
      const stop=checkMove(m,design,previous,result.state);
      if(stop){
        frames.push({state:previous,status:m.status(previous,design),message:stop.error,attempt:stop.state,error:true});
        break;
      }
    }
    frames.push({...result,status:m.status(result.state,design)});
    if(result.error)break;
  }
  const last=frames.at(-1);
  return {frames,won:!!(steps.length&&!last.error&&last.status.done&&last.status.parked)};
}

export function validate(data,missions){
  if(data?.type!=='bnta-house-missions'||![1,2].includes(data.version)||!data.missions)
    throw Error('Choose an eight-mission project. Older files open in Classic Lab or Fixed Tool Lab.');
  const result=workbook(missions);
  for(const m of missions){
    const raw=data.missions[m.id],d=raw?.design;
    const invalid=()=>{throw Error('Check the design and program for '+m.title+'. No changes were made.');};
    if(!d||!(d.tool===null||m.tools.some(t=>t.id===d.tool)))invalid();
    const part=result.missions[m.id];
    part.design.tool=d.tool;
    if('rig' in d){
      const rig=readRig(m,d.rig);
      if(!rig||data.version===1)invalid();
      part.design.rig=rig;
    }
    if('storedRig' in d){
      const rig=readRig(m,d.storedRig);
      if(!rig||part.design.rig||data.version===1)invalid();
      part.design.storedRig=rig;
    }
    for(const p of m.params){
      const x=d[p.key];
      const n=(x-p.min)/p.step;
      if(!Number.isFinite(x)||x<p.min||x>p.max||Math.abs(n-Math.round(n))>1e-5)invalid();
      part.design[p.key]=x;
    }
    if(!Array.isArray(raw.steps)||raw.steps.length>MAX||raw.steps.some(id=>!m.commands.some(c=>id===c.id)))invalid();
    part.steps=raw.steps.slice();
    part.solved=raw.solved===true&&trace(m,part).won;
  }
  return result;
}
