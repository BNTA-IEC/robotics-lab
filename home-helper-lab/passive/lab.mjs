import {TASKS, PHASES, sample, evaluate} from './model.mjs';
import {drawing} from './drawing.mjs';
import {guide} from './guide.mjs';
import {starter,decodeProject} from './project.mjs';

const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const copy={
 vase:{
  goal:'Lift the vase from the table onto the display shelf.',
  tool:'Fixed fork',intro:'Two rigid fingers slide in at 2 cm above the table. Set their spacing and length before the robot moves.',
  question:'Where will the vase become wide enough to rest on both fingers?',
  start:'The vase widens from 6 cm at the base to 15 cm at the rim. Can the fork fit underneath and catch the taper?',
  pass:'Vase on the shelf'
 },
 mug:{
  goal:'Carry the coffee mug from the kitchen table to the sink.',
  tool:'Fixed hook',intro:'Position the hook relative to the mug centre. Its raised tip slides through the handle and keeps it from slipping off.',
  question:'How tall can the lip be and still pass through the handle?',
  start:'The hook needs room on both sides and above its tip. Try the close-up view to check the opening.',
  pass:'Mug in the sink'
 }
};
let task=location.hash==='#mug'?'mug':'vase', designs={vase:starter('vase'),mug:starter('mug')};
let trials=[],scene,alt=false,time=0,running=false,frame=0,last=0,recorded=false;
const design=()=>designs[task];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const spec=()=>TASKS[task];
function describe(id,d){
 return id==='vase'?`${d.gap} cm gap · ${d.length} cm tines`:`${d.offset} cm offset · ${d.lip} cm lip`;
}
let atContact=false;
function showDrawing(){
 const d=drawing(task,design(),alt,atContact?evaluate(task,design()).contactHeight:null);
 $('diagram').innerHTML=d.svg;
 $('dimensions').textContent=d.caption;
 $('nextView').textContent=d.toggle;
 $('projection').textContent=d.label;
}
function controls(){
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
   if(task==='vase')alt=p.key==='length';
   else alt=p.key==='lip';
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
 const c=copy[task];
 all('[data-task]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.task===task)));
 $('goal').textContent=c.goal;
 $('toolName').textContent=c.tool;
 $('designIntro').textContent=c.intro;
 $('question').textContent=c.question;
 alt=false;controls();showDrawing();updateLog();restart();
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
 const fit=evaluate(task,design()),vase=task==='vase';
 if(!time)return ['Ready to test',copy[task].start];
 if(pose.failed){
  const reasons={narrow:'The gap is too narrow',wide:'The fork missed the taper',short:'The tips fall short',body:'The hook hits the mug',outer:'The hook hits the outer bar',high:'The lip is too tall',low:'The handle could slip off'};
  return [reasons[fit.reason]||'Check the dimensions',fit.message];
 }
 if(pose.done)return [copy[task].pass,vase?`The ${design().gap} cm gap caught the taper ${fit.contactHeight} cm above the base. The fork stayed open during release.`:fit.message];
 const instructions={
  Insert:['Approach',vase?'The fork approaches the base of the vase. The gap stays fixed.':'The tip moves toward the opening in the handle.'],
  Engage:['Look for contact',vase?'The vase stays on the table until the tines touch both sides.':'The hook rises beneath the top bar. The side support steadies the mug.'],
  Lift:['Lift',vase?`The fork now supports the vase ${fit.contactHeight} cm above its base.`:'The top of the handle rests on the hook. The raised lip sits behind it.'],
  Carry:['Carry',vase?'The vase stays level while the robot moves it over the shelf.':'The robot carries the mug above the edge of the sink.'],
  Lower:['Lower',vase?'The vase comes to rest on the shelf before the tool moves away.':'The draining rack supports the mug inside the sink.'],
  Release:['Release',vase?'The fingers descend to a narrower section of the vase.':'The hook lowers until the lip can pass back through the handle.'],
  Withdraw:['Withdraw','The robot slides the tool free without opening or closing it.']
 };
 return instructions[pose.phase]||['',pose.phase];
}
function updateLog(){
 const entry=trials[0];
 $('logNote').textContent=entry?`Last test · ${TASKS[entry.task].name} · ${describe(entry.task,entry.design)} · ${evaluate(entry.task,entry.design).ok?'Delivered':'Stopped'}`:'Your last test will appear here.';
 $('allTrials').textContent=`View trials (${trials.length})`;
}
function updateButtons(){
 const done=sample(task,design(),time).done;
 $('run').textContent=running?'Pause':done?'Replay':time?'Resume':'Test design';
 $('step').disabled=running||done;
 $('restart').disabled=!time&&!running;
}
function paint(t,count=false){
 const pose=sample(task,design(),t);
 time=pose.progress;
 scene?.update(task,design(),pose);
 const showContact=task==='vase'&&pose.held;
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
  $('phase').textContent=time?pose.phase:'Ready';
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
$('reset').onclick=()=>{designs[task]=starter(task);taskUI();};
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
$('film').onclick=()=>dialog('Fixed tools in motion',`<video controls playsinline preload="metadata" autoplay src="${new URL('../media/fixed-tools.mp4',import.meta.url).href}" aria-label="Silent demonstration of both tasks with on-screen explanations"></video><details><summary>Read the demonstration</summary><p>A narrow fork touches the vase before it can slide in. At 2 cm up, the vase is 7 cm wide. A 10 cm gap clears it and catches the taper 8 cm above the base. The robot raises the fork, moves the vase over the shelf and lowers it to release. For the coffee mug, the hook passes through the handle, rises to support the top bar, then carries the mug onto a rack inside the sink. Both tools stay rigid.</p></details>`);
function saved(){
 return JSON.stringify({type:'bnta-fixed-tools',version:1,task,designs,trials});
}
let stored=JSON.stringify([designs,trials]);
window.addEventListener('beforeunload',event=>{
 if(stored!==JSON.stringify([designs,trials])){event.preventDefault();event.returnValue=true;}
});
$('projects').onclick=()=>{
 dialog('My designs',`<p>Save both tools and the latest 30 trials in a file. A fresh visit starts with the two practice designs.</p>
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
 dialog('Recent trials',trials.length?`<p>Choose a test to use its dimensions again. The latest 30 trials stay in this tab. Save them under My designs.</p><div class="trials">${trials.map(({task:id,design:d},i)=>`<button data-trial="${i}"><span>${TASKS[id].name}<small>${describe(id,d)}</small></span>${evaluate(id,d).ok?'Delivered':'Stopped'} ↗</button>`).join('')}</div>`:'<p>Run a test or step through the motion to record your first trial.</p>');
 all('[data-trial]').forEach(b=>b.onclick=()=>{
  const entry=trials[Number(b.dataset.trial)];task=entry.task;designs[task]={...entry.design};
  history.replaceState(null,'','#'+task);taskUI();sheet.close();
 });
};
taskUI();
try{
 const {createScene}=await import('./scene.mjs');
 scene=createScene($('world'));
 paint(time);camera('overview');
 const observer=new ResizeObserver(()=>scene.resize());observer.observe($('world'));
 $('loading').hidden=true;
}catch(error){
 console.warn('Kitchen preview unavailable',error);
 $('loading').textContent='The 3D view needs WebGL 2. You can still use the dimension drawings and test feedback, or choose Watch demo.';
}
$('run').disabled=false;
