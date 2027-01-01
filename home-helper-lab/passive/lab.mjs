import {TASKS, TOOLS, PHASES, sample, evaluate} from './model.mjs?v=choice1';
import {drawing} from './drawing.mjs?v=choice1';
import {guide} from './guide.mjs?v=choice1';
import {starter,newDesigns,encodeProject,decodeProject} from './project.mjs?v=choice1';

const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const copy={
 vase:{
  goal:'Lift the vase from the table onto the display shelf.',
  shape:'The vase widens from 6 cm across at the base to 15 cm at the rim.',
  question:'Where could the robot support the vase as it rises?',
  pass:'Vase on the shelf'
 },
 mug:{
  goal:'Carry the coffee mug from the kitchen table to the sink.',
  shape:'The mug has straight sides, an 8 cm diameter and a 5 × 5 cm opening in its handle.',
  question:'Where could the robot lift the mug without tipping it?',
  pass:'Mug in the sink'
 }
};
const questions={
 fork:'Can both fingers get past the object’s centre? Where will they make contact?',
 hook:'What will the hook catch as it rises? Can the tip slide back out?'
};
let task=location.hash==='#mug'?'mug':'vase',designs=newDesigns();
let trials=[],scene,alt=false,time=0,running=false,frame=0,last=0,recorded=false,loaded=false;
const selected=()=>designs[task].selected;
const design=()=>designs[task][selected()]??null;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const spec=()=>TOOLS[selected()];
function describe(d){
 const size=d.tool==='fork'?`${d.gap} cm gap · ${d.length} cm tines`:`${d.offset} cm offset · ${d.lip} cm lip`;
 return `${TOOLS[d.tool].name} · ${size}`;
}
let atContact=false;
function showDrawing(){
 const d=drawing(task,design(),alt,atContact?evaluate(task,design()).contactHeight:null);
 $('diagram').innerHTML=d.svg;
 $('dimensions').textContent=d.caption;
 $('nextView').hidden=!selected();
 $('nextView').textContent=d.toggle;
 $('projection').textContent=d.label;
}
function controls(){
 $('inputs').hidden=!selected();
 if(!selected()){$('inputs').replaceChildren();return;}
 $('inputs').innerHTML=spec().parameters.map(({key,label,min,max,step,unit})=>`
  <div class="field">
   <div class="row"><label for="${key}">${label}</label><div class="val">
    <input id="${key}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" value="${design()[key]}" aria-label="${label} in centimetres"> ${unit}
   </div></div>
   <input id="${key}Slider" type="range" min="${min}" max="${max}" step="${step}" value="${design()[key]}" aria-label="Adjust ${label.toLowerCase()} in centimetres">
   <div class="limits"><span>${min}</span><span>${max}</span></div>
  </div>`).join('');
 for(const p of spec().parameters){
  const number=$(p.key),slider=$(p.key+'Slider');
  function change(v){
   if(v===design()[p.key])return;
   pause();
   design()[p.key]=v;
   slider.value=number.value=v;
   alt=p.key==='length'||p.key==='lip';
   showDrawing();restart();
  }
  slider.oninput=()=>change(slider.valueAsNumber);
  number.onchange=()=>{
   if(Number.isFinite(number.valueAsNumber))change(clamp(p.min+Math.round((number.valueAsNumber-p.min)/p.step)*p.step,p.min,p.max));
   number.value=design()[p.key];
  };
  number.onkeydown=e=>{if(e.key==='Enter')number.blur();if(e.key==='Escape'){number.value=design()[p.key];number.blur();}};
 }
}
function taskUI(){
 pause();
 const c=copy[task],tool=selected();
 alt=false;atContact=false;time=0;
 document.body.toggleAttribute('data-choosing',!tool);
 all('[data-task]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.task===task)));
 all('button[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===tool)));
 $('goal').textContent=c.goal;
 $('toolName').textContent=tool?'End effector':'Choose an end effector';
 $('reset').hidden=!tool;
 $('designIntro').hidden=!!tool;
 $('question').textContent=questions[tool]??c.question;
 controls();showDrawing();updateLog();restart();
}
function chooseTool(id){
 if(selected()===id)return;
 designs[task].selected=id;
 taskUI();
}
function switchTask(id){
 if(id===task)return;
 pause(); task=id;
 history.replaceState(null,'','#'+task);
 taskUI();
}
function camera(view){
 all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 scene?.view(view);
}
function status(pose){
 const vase=task==='vase',fork=selected()==='fork';
 if(!selected())return ['Inspect the object',copy[task].shape];
 const fit=evaluate(task,design());
 if(!time)return [`${spec().name} ready`,fork
  ?'Set the space between the fingers and how far they reach. The tops of the fingers enter 2 cm above the table.'
  :'Set the hook’s distance from the object centre and the height of its raised tip. The side support stays fixed.'];
 if(pose.failed){
  const reasons={
   narrow:'The gap is too narrow',wide:'The fork missed the taper',short:'The tips fall short',
   body:'The hook hits the mug',outer:'The hook hits the outer bar',high:'The lip is too tall',low:'The handle could slip off',
   mugWall:'The fork hits the mug',lowerBar:'The handle blocks the fork',miss:'The fork missed the mug',
   vaseWall:'The hook hits the vase',guide:'The side support hits the vase'
  };
  return [reasons[fit.reason]||'Check the dimensions',fit.message];
 }
 if(pose.done)return [copy[task].pass,fork?`The ${design().gap} cm gap caught the taper ${fit.contactHeight} cm above the base. The fork stayed open during release.`:fit.message];
 const instructions={
  Insert:['Approach',fork?'The fork slides towards the object at a fixed height. Watch both fingers.':'The tip approaches the object. Watch the raised lip and the side support.'],
  Engage:['Look for contact',fork?'As the fork rises, check what lies above each finger.':'As the hook rises, check what lies above the rail.'],
  Lift:['Lift',fork?`The fork now supports the vase ${fit.contactHeight} cm above its base.`:'The top of the handle rests on the hook. The raised lip sits behind it.'],
  Carry:['Carry',vase?'The vase stays level while the robot moves it over the shelf.':'The robot carries the mug above the edge of the sink.'],
  Lower:['Lower',vase?'The vase comes to rest on the shelf before the tool moves away.':'The draining rack supports the mug inside the sink.'],
  Release:['Release',vase?'The fingers descend to a narrower section of the vase.':'The hook lowers until the lip can pass back through the handle.'],
  Withdraw:['Withdraw','The robot slides the tool free without opening or closing it.']
 };
 return instructions[pose.phase]||['',pose.phase];
}
function updateLog(){
 const entry=trials[0];
 $('logNote').textContent=entry?`Last test · ${TASKS[entry.task].name} · ${describe(entry.design)} · ${evaluate(entry.task,entry.design).ok?'Delivered':'Stopped'}`:'Your last test will appear here.';
 $('allTrials').textContent=`View trials (${trials.length})`;
}
function updateButtons(){
 const ready=loaded&&!!selected();
 const done=ready&&time>=evaluate(task,design()).stopProgress;
 $('run').textContent=running?'Pause':done?'Replay':time?'Resume':'Test design';
 $('run').disabled=!ready;
 $('step').disabled=!ready||running||done;
 $('restart').disabled=!ready||(!time&&!running);
 $('progress').disabled=!ready;
 $('speed').disabled=!ready;
}
function paint(t,count=false){
 const pose=selected()?sample(task,design(),t):{
  tool:[TASKS[task].source[0],0,24],object:TASKS[task].source,progress:0
 };
 time=pose.progress;
 scene?.update(task,design(),pose);
 const showContact=selected()==='fork'&&!!pose.held;
 if(showContact!==atContact){atContact=showContact;showDrawing();}
 if(pose.done){
  pause();
  if(count&&!recorded){
   recorded=true;
   trials.unshift({task,design:{...design()}});
   trials.length=Math.min(30,trials.length);
   updateLog();
  }
 }
 const [verdict,message]=status(pose);
 if($('verdict').textContent!==verdict||$('message').textContent!==message){
  $('verdict').textContent=verdict;$('message').textContent=message;
  $('phase').textContent=time?pose.phase:selected()?'Ready':'No tool';
  document.body.dataset.result=!pose.done?'pending':pose.failed?'fail':'pass';
 }
 $('progress').value=Math.round(time*1000);
 $('progress').setAttribute('aria-valuetext',`${Math.round(time*100)}%, ${$('phase').textContent}`);
 updateButtons();
}
function pause(){
 cancelAnimationFrame(frame);running=false;updateButtons();
}
function restart(){pause();recorded=false;paint(0);}
function tick(now){
 if(!running)return;
 const elapsed=Math.max(0,Math.min(125,now-last));last=now;
 paint(time+elapsed*Number($('speed').value)/11000,true);
 if(running)frame=requestAnimationFrame(tick);
}
function play(){
 if(running){pause();return;}
 if(sample(task,design(),time).done)restart();
 running=true;last=performance.now();updateButtons();
 frame=requestAnimationFrame(tick);
}
function advance(){
 pause();
 const next=PHASES.find(p=>p.start>time+.000001);
 if(next)paint(next.start,true);
}
$('run').onclick=play;
$('step').onclick=advance;
$('restart').onclick=restart;
$('progress').oninput=e=>{pause();paint(e.target.valueAsNumber/1000);};
$('reset').onclick=()=>{designs[task][selected()]=starter(selected());taskUI();};
all('button[data-tool]').forEach(b=>b.onclick=()=>chooseTool(b.dataset.tool));
$('nextView').onclick=()=>{alt=!alt;showDrawing();};
all('[data-task]').forEach(b=>b.onclick=()=>switchTask(b.dataset.task));
all('[data-view]').forEach(b=>b.onclick=()=>camera(b.dataset.view));
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
const sheet=$('sheet');
function dialog(title,html){
 pause();$('sheetTitle').textContent=title;$('sheetBody').innerHTML=html;
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
}
$('close').onclick=()=>sheet.close();
sheet.onclose=()=>{$('sheetBody').replaceChildren();};
$('guide').onclick=()=>dialog('How end effectors work',guide);
$('film').onclick=()=>dialog('Worked examples',`<video controls playsinline preload="metadata" autoplay src="${new URL('../media/fixed-tools.mp4',import.meta.url).href}" aria-label="Silent demonstration of both tasks with on-screen explanations"></video><details><summary>Read the demonstration</summary><p>A narrow fork touches the vase before it can slide in. At 2 cm up, the vase is 7 cm wide. A 10 cm gap clears it and catches the taper 8 cm above the base. The robot raises the fork, moves the vase over the shelf and lowers it to release. For the coffee mug, the hook passes through the handle, rises to support the top bar, then carries the mug onto a rack inside the sink. Both tools stay rigid.</p></details>`);
function saved(){
 return encodeProject(task,designs,trials);
}
let stored=JSON.stringify([designs,trials]);
window.addEventListener('beforeunload',event=>{
 if(stored!==JSON.stringify([designs,trials])){event.preventDefault();event.returnValue=true;}
});
$('projects').onclick=()=>{
 dialog('My designs',`<p>Save your tool choices, dimensions for each object and the latest 30 trials in one file. Open it to continue later.</p>
  <div class="file-row"><button class="primary" id="download">Save designs</button><button id="upload">Open file</button><input type="file" hidden id="source" accept=".json,application/json"></div>
  <p id="fileError" role="status"></p><p>Opening a file replaces the designs and trials in this tab.</p>`);
 $('download').onclick=()=>{
  const url=URL.createObjectURL(new Blob([saved()],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='fixed-tool-designs.json';a.click();
  stored=JSON.stringify([designs,trials]);setTimeout(()=>URL.revokeObjectURL(url),1200);
 };
 $('upload').onclick=()=>$('source').click();
 $('source').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  const error=$('fileError');
  try{
   if(file.size>100000)throw Error();
   const project=decodeProject(await file.text());
   if(!error.isConnected)return;
   ({task,designs,trials}=project);history.replaceState(null,'','#'+task);
   stored=JSON.stringify([designs,trials]);taskUI();sheet.close();
  }catch{error.textContent='Choose a valid Fixed Tool Lab file. Your current work is unchanged.';}
 };
};
$('allTrials').onclick=()=>{
 dialog('Recent trials',trials.length?`<p>Choose a test to use its dimensions again. The latest 30 trials stay in this tab. Save them under My designs.</p><div class="trials">${trials.map(({task:id,design:d},i)=>`<button data-trial="${i}"><span>${TASKS[id].name}<small>${describe(d)}</small></span>${evaluate(id,d).ok?'Delivered':'Stopped'} ↗</button>`).join('')}</div>`:'<p>Run a test or step through the motion to record your first trial.</p>');
 all('[data-trial]').forEach(b=>b.onclick=()=>{
  const entry=trials[Number(b.dataset.trial)];task=entry.task;
  designs[task].selected=entry.design.tool;
  designs[task][entry.design.tool]={...entry.design};
  history.replaceState(null,'','#'+task);taskUI();sheet.close();
 });
};
taskUI();
try{
 const {createScene}=await import('./scene.mjs?v=choice1');
 scene=createScene($('world'));
 paint(time);camera('overview');
 const observer=new ResizeObserver(()=>scene.resize());observer.observe($('world'));
 $('loading').hidden=true;
}catch(error){
 console.warn('Kitchen preview unavailable',error);
 $('loading').textContent='The 3D view needs WebGL 2. You can still use the dimension drawings and test feedback, or watch the worked examples.';
}
loaded=true;updateButtons();
