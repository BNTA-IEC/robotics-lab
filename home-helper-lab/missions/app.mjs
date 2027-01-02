import missions from './catalog.mjs';
import {stage} from './stage.mjs';
import {icon} from './icons.mjs';
import {trace,MAX,workbook,validate} from './project.mjs';
import {pose,cm,baseFor,interpolate} from './kinematics.mjs';
import {builder,wireBuilder,jointHelp} from './builder.mjs';

const $=s=>document.querySelector(s);
const all=s=>[...document.querySelectorAll(s)];
const show=(s,on)=>$(s).hidden=!on;
const named=(s,v)=>$(s).textContent=v;
const button=(s,symbol,v)=>$(s).innerHTML=icon(symbol)+v;
const key='bnta/house-missions/1/'+location.pathname.replace(/index\.html$/,'');
const clone=o=>JSON.parse(JSON.stringify(o));
const emptyHistory=()=>({past:[],future:[]});
let history=new Map(),book=workbook(missions),m,part,display,mode='design',demo=false;
let frames,won,at=0,playing=false,paused=false,tween=0,noticeTimer,staged=false;
let lastSaved,conflict=false,insertAt=null;
let sample=[],preview=0,inspection=null;
const describe=id=>m.commands.find(c=>c.id===id);
const current=()=>frames[at];

function note(message){
  clearTimeout(noticeTimer); named('#notice',message);show('#notice',true);
  noticeTimer=setTimeout(()=>show('#notice',false),3600);
}
function readLocal(){
  try{
    lastSaved=localStorage.getItem(key);
    if(lastSaved)book=validate(JSON.parse(lastSaved),missions);
    named('#local',lastSaved?'Saved on this device':'Autosave on');
  }catch{
    named('#local','Use Save for a copy');
    note('Local work could not be opened. Use Open to restore a saved project.');
  }
}
function persist(){
  try{
    if(conflict||localStorage.getItem(key)!==lastSaved){
      conflict=true; named('#local','Autosave paused');
      note('This project changed in another tab. Save a file to keep this copy.');return;
    }
    const text=JSON.stringify(book);
    localStorage.setItem(key,text);lastSaved=text;
    named('#local','Saved on this device');
  }catch{named('#local','Use Save for a copy');note('Storage unavailable. Save your project to a file.');}
}
function dialog(title,html,action){
  named('#dialogTitle',title);
  $('#content').innerHTML=html;
  if(action)$('#content [data-confirm]').onclick=()=>{$('#details').close();action();};
  $('#details').showModal();
}
function toFile(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(book,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='Home-Helper-Missions.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
  note('Saved all eight designs and programs.'+(demo?' Your example is separate.':''));
}
async function openFile(){
  const file=$('#file').files[0];$('#file').value='';
  if(!file)return;
  try{
    if(file.size>256000)throw Error('This file is too large for a mission project.');
    const data=JSON.parse(await file.text());
    const next=validate(data,missions);
    dialog('Open these missions?', '<p>This replaces all eight designs and programs on this device. Save your current work first if you need a copy.</p><button data-confirm class="primary">Open project</button>',()=>{
      halt();book=next;history=new Map();persist();location.hash='';route();note('Project opened.');
    });
  }catch(error){
    dialog('Could not open project','<p id="reason"></p><a href="classic.html">Open an older mobile project in Classic Lab</a><a href="fixed-tools.html">Open a fixed tool project</a>');
    named('#reason',error instanceof SyntaxError?'Choose a saved Home Helper Missions JSON file.':error.message);
  }
}

function map(){
  const count=missions.filter(x=>book.missions[x.id].solved).length;
  named('#score',count+' / 8 complete');
  $('#bars').innerHTML=missions.map((_,i)=>'<i class="'+(i<count?'on':'')+'"></i>').join('');
  const row=(x,isPin)=>{
    const {steps,design,solved}=book.missions[x.id],started=steps.length||design.tool||design.rig||design.storedRig;
    const n=solved?icon('check'):x.number;
    const label=x.number+'. '+x.title+' · '+x.robot+(solved?' · complete':started?' · in progress':'');
    const contents=isPin?n:'<span class="num">'+n+'</span><span><b>'+x.title+'</b><small>'+x.robot+'</small></span>'+
      (started&&!solved?'<span class="resume" title="In progress"></span>':'')+icon('next');
    return '<button data-mission="'+x.id+'" data-label="'+x.room+'" aria-label="'+label+'" class="'+
      (isPin?'pin':'route')+(solved?' passed':'')+'" style="--left:'+x.pin[0]+'%;--top:'+x.pin[1]+'%">'+contents+'</button>';
  };
  $('#directory').innerHTML=missions.map(x=>row(x,false)).join('');
  $('#pins').innerHTML=missions.map(x=>row(x,true)).join('');
  for(const el of all('[data-mission]')){
    const id=el.dataset.mission;
    el.onclick=()=>location.hash=id;
    const mark=on=>all('[data-mission="'+id+'"]').forEach(b=>b.classList.toggle('over',on));
    el.onpointerenter=el.onfocus=()=>mark(true);
    el.onpointerleave=el.onblur=()=>mark(false);
  }
}
function route(){
  halt();demo=false;staged=false;insertAt=null;
  document.body.classList.remove('demo');
  const id=location.hash.slice(1);
  m=missions.find(x=>x.id===id);
  show('#map',!m);show('#mission',!!m);
  document.title=(m?m.title+' · ':'')+'Home Helper Lab · BNTA';
  if(!m){display?.clear();map();}
  else{
    part=book.missions[m.id];
    if(!history.has(m.id))history.set(m.id,emptyHistory());
    named('#place',m.room+'  /  '+m.robot);
    named('#counter','Mission '+m.number+' of 8');
    named('#job',m.title);named('#goal',m.goal);
    display??=stage($('#viewport'));
    if(display.software)named('#cameraHint','Software 3D · drag to orbit');
    mode=part.design.tool&&part.steps.length?'program':'design';
    button('#example','eye','Example');
    setup();
    display.view();
  }
  window.scrollTo(0,0);
}
function tabs(){
  const editing=mode==='program';
  show('#program',editing);show('#design',!editing);
  $('#codeTab').disabled=!part.design.tool;
  $('#designTab').disabled=demo;
  $('#designTab').setAttribute('aria-pressed',!editing);
  $('#codeTab').setAttribute('aria-pressed',editing);
  if(editing)buildSequence();
  report();
}
function changeTab(next){
  if(next===mode)return;
  inspection=next==='design'&&current().attempt?{state:current().attempt,step:at}:null;
  halt();setInsert(null);mode=next;staged=false;
  preview=0;at=0;display.update(designState(),true);
  tabs();
}
function setup(){
  halt();setInsert(null);
  document.body.classList.toggle('demo',demo);
  show('#demoDesign',demo);
  if(demo){
    const tool=m.tools.find(t=>t.id===part.design.tool);
    $('#demoDesign').innerHTML='<h2>Example · '+tool.label+'</h2><p>'+m.params.map(p=>p.label+' '+part.design[p.key]+' '+p.unit).join(' · ')+'</p>';
  }
  inspection=null;preview=0;at=0; ({frames,won}=trace(m,part));
  sample=trace(m,m.example).frames;
  $('#poseIndex').max=sample.length-1;
  display.build(m,part.design,current().state);
  design();palette();tabs();
}
function design(focus){
  const d=part.design;
  const y=focus?$('#design .scroll')?.scrollTop:0;
  const tool=t=>'<button data-tool="'+t.id+'" aria-pressed="'+(t.id===d.tool)+'">'+icon(t.id===d.tool?'ok':'circle')+'<b>'+t.label+'</b><small>'+t.hint+'</small></button>';
  const field=p=>'<label class="param"><span class="readout"><span>'+p.label+'</span><output id="out-'+p.key+'">'+d[p.key]+' '+p.unit+'</output></span><input aria-label="'+p.label+'" data-param="'+p.key+'" type="range" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+d[p.key]+'"><small>'+p.hint+'</small></label>';
  const fields=m.params.filter(p=>!d.rig||!m.rig.hide.includes(p.key));
  $('#design').innerHTML='<div class="scroll">'+builder(m,d)+'<h2>Choose a tool</h2>'+(d.rig?'':'<small>Compare both attachments in the scene.</small>')+'<div class="choice">'+m.tools.map(tool).join('')+'</div>'+
    (fields.length?'<h2>'+(d.rig?'Task settings':'Design your robot')+'</h2>'+fields.map(field).join(''):'')+'<div class="parking"><strong>'+icon('target')+' Finish parked</strong>'+m.park+'</div></div><div class="designBottom"><button id="startCode" class="primary" '+(d.tool?'':'disabled')+'>'+(d.tool?'Program my robot':'Choose a tool to continue')+icon('next')+'</button></div>';
  wireBuilder(m,d,{
    apply:(rig,focus,live)=>{
      if(!live)staged=false;
      changeDesign('rig',rig,live);
      if(!live){staged=false;design(focus);tabs();}
    },
    help:()=>dialog('Joints and links',jointHelp),
    history:history.get(m.id),restore,finish:()=>{staged=false;}
  });
  if(focus){
    $('#design .scroll').scrollTop=y;
    const el=focus.startsWith('joint-')?$('[data-joint="'+focus.slice(6)+'"]'):$('#'+focus);
    el?.focus({preventScroll:true});
    if(focus.startsWith('joint-'))el?.scrollIntoView({block:'nearest'});
  }
  for(const el of all('[data-tool]'))el.onclick=()=>{
    if(el.dataset.tool===d.tool)return;
    changeDesign('tool',el.dataset.tool);
    design('toolChoice');tabs();
    $('[data-tool="'+part.design.tool+'"]').focus({preventScroll:true});
  };
  for(const el of all('[data-param]')){
    const p=m.params.find(p=>p.key===el.dataset.param);
    el.oninput=()=>{
      named('#out-'+p.key,el.value+' '+p.unit);
      changeDesign(p.key,Number(el.value));
    };
    el.onchange=()=>{staged=false;};
  }
  $('#startCode').onclick=()=>changeTab('program');
}
function changeDesign(key,value,resizeOnly=false){
  if(demo)return;
  if(!staged){remember();staged=true;}
  if(key==='rig'){
    if(value){delete part.design.storedRig;part.design.rig=value;}
    else {
      inspection=null;preview=0;
      part.design.storedRig=part.design.rig;
      delete part.design.rig;
    }
  }else part.design[key]=value;
  part.solved=false;
  if(key==='tool')staged=false;
  ({frames,won}=trace(m,part));
  at=0;
  if(resizeOnly)display.update(designState(),true);
  else display.build(m,part.design,designState());
  report();persist();
}
function designState(){return inspection?.state??(preview?sample[preview].state:frames[0].state);}
function previewPose(i){
  if(mode!=='design'||!part.design.rig)return;
  inspection=null;preview=i;display.update(designState(),true);report();
}
function palette(){
  $('#palette').innerHTML=m.commands.map(c=>'<button data-add="'+c.id+'" data-group="'+c.group+'" title="'+c.hint+'">'+c.label+'</button>').join('');
  for(const b of all('[data-add]'))b.onclick=()=>edit(insertAt??part.steps.length,'add',b.dataset.add);
}
function setInsert(index){
  insertAt=index;
  named('#addTitle',index===null?'Add a command':'Insert at step '+(index+1));
  show('#cancelInsert',index!==null);
  for(const row of all('.row'))row.classList.toggle('inserting',+row.dataset.i===index);
}
function editButton(action,i,label,symbol){
  return '<button data-act="'+action+'" aria-label="'+label+' step '+(i+1)+'" title="'+label+'">'+icon(symbol)+'</button>';
}
function buildSequence(){
  named('#length','Sequence · '+part.steps.length);
  const area=$('#sequence');
  area.innerHTML=part.steps.map((id,i)=>{
    const c=describe(id);
    return '<div class="row" data-i="'+i+'"><button data-act="jump" title="Show this step"><span class="index">'+(i+1)+'</span><span class="tag '+c.group+'"></span>'+c.label+'</button>'+
      editButton('insert',i,'Insert before','plus')+editButton('up',i,'Move up','up')+editButton('down',i,'Move down','down')+
      editButton('copy',i,'Duplicate','copy')+editButton('delete',i,'Delete','x')+'</div>';
  }).join('')||'<div class="empty"><b>Your robot is parked.</b><br>Tap commands above to build its route. Use Key to see how each move works.</div>';
}
function remember(){
  const h=history.get(m.id);
  h.past.push(clone(part));if(h.past.length>45)h.past.shift();
  h.future=[];staged=false;
}
function restore(undo){
  halt();
  const h=history.get(m.id),src=undo?h.past:h.future,dest=undo?h.future:h.past;
  if(!src.length||demo)return;
  dest.push(clone(part));part=book.missions[m.id]=src.pop();
  staged=false;
  if(!part.design.tool)mode='design';
  setup();persist();
  if(mode==='program'&&$('#auto').checked)jump(part.steps.length);
}
function edit(i,action,id){
  if(playing||demo)return;
  const list=part.steps;
  if(['add','copy'].includes(action)&&list.length>=MAX){note('This program has room for '+MAX+' steps.');return;}
  halt();remember();setInsert(null);
  if(action==='add') list.splice(i,0,id);
  if(action==='delete')list.splice(i,1);
  if(action==='copy')list.splice(i,0,list[i]);
  if(action==='clear')list.length=0;
  if(action==='up'||action==='down'){
    const other=i+(action==='up'?-1:1);
    [list[other],list[i]]=[list[i],list[other]];
  }
  part.solved=false;
  ({frames,won}=trace(m,part));
  buildSequence();persist();
  if($('#auto').checked&&list.length){
    const last=frames.length-1;
    if(action==='add'&&i===list.length-1&&at===last-1&&last===list.length)advance();
    else jump(last);
  }else jump(0);
}

// Each run starts from the actual parked model. Interpolated values are
// display-only; the next move always consumes an exact discrete state.
function halt(){
  cancelAnimationFrame(tween);tween=0;playing=paused=false;
  if(m&&display&&frames?.[at])display.update(current().state);
}
function jump(n){
  halt();at=Math.min(n,frames.length-1);
  display.update(current().state);report(true);
}
function advance(){
  if(at+1>=frames.length||current().error){playing=false;report();return;}
  const prev=current().state,step=frames[++at],end=step.state;
  const duration=(step.error?0:(step.duration||760))/Number($('#speed').value);
  const start=performance.now();
  const smooth=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick=now=>{
    const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
    if(t<1){
      if(!smooth){
        display.update(interpolate(prev,end,t*t*(3-2*t)));
      }
      tween=requestAnimationFrame(tick);
    }else{
      tween=0;display.update(end);
      if(playing&&at<frames.length-1&&!step.error)advance();
      else {playing=false;report(true);}
    }
  };
  tween=requestAnimationFrame(tick);report(true);
}
function togglePlay(){
  setInsert(null);
  if(playing){
    halt();paused=at<frames.length-1;report(true);return;
  }
  if(!paused)jump(0);
  paused=false;playing=true;advance();
}
function report(scroll=false){
  const frame=current(),{status}=frame,failed=!!frame.error,last=at===part.steps.length;
  const win=won&&last&&!tween, h=history.get(m.id);
  const editing=mode==='program';
  const custom=!!part.design.rig;
  show('[data-view=arm]',custom);
  named('#place',m.room+'  /  '+(custom?baseFor(m,part.design).label:m.robot));
  show('#poseBar',custom&&!editing);
  if(custom&&!editing){
    const fit=pose(m,part.design,designState());
    const label=inspection?'Your step '+inspection.step:preview?'Pose '+preview+' · '+describe(m.example.steps[preview-1]).label:'Park position';
    $('#poseIndex').value=preview;
    $('#poseIndex').setAttribute('aria-valuetext',label);
    $('#homePose').disabled=!preview&&!inspection;
    named('#phase',label);
    all('.segment').forEach((row,i)=>row.classList.toggle('blocked',i+1===fit.collision));
    named('#flags','Reach '+cm(fit.distance)+' / '+cm(fit.total));
    $('#report').dataset.result=fit.valid?'':'fail';
    named('#feedback',fit.error||(inspection?'This position now fits. Run the program again to test the full move.':preview?'Wrist in reach. This example pose does not change your program.':'Wrist in reach. Move through the example poses to test the arm.'));
    if($('#designUndo')){
      $('#designUndo').disabled=!h.past.length;
      $('#designRedo').disabled=!h.future.length;
    }
    show('#complete',false);
    return;
  }
  if(win&&!demo&&!part.solved){part.solved=true;persist();}
  const phase=!editing?'Starting position':frame.blocked?'Cannot park':at===0?'Parked at start':failed?'Step '+at+' blocked':win?(demo?'Example complete':'Mission complete'):
    'Step '+at+' · '+describe(part.steps[at-1]).label;
  named('#phase',phase);
  const flag=(ok,label)=>'<span class="'+(ok?'yes':'')+'">'+icon(ok?'ok':'circle')+label+'</span>';
  const visible=tween?frames[at-1].status:status;
  $('#flags').innerHTML=flag(visible.done,'Task')+flag(visible.parked,'Parked');
  $('#report').dataset.result=win?'win':failed||frame.blocked?'fail':'';
  let text;
  if(!editing)text=m.hazard;
  else if(frame.blocked)text=frame.message;
  else if(!at)text=part.steps.length?'Ready to run from the parked position. '+m.hazard:status.message;
  else if(failed)text=frame.message+(frame.attempt?' Open Design to inspect this position.':'');
  else if(win)text=status.message;
  else if(tween)text=describe(part.steps[at-1]).hint;
  else text=frame.message+(status.done&&!status.parked?' '+m.park:last&&frame.message!==status.message?' '+status.message:'');
  named('#feedback',text);
  show('#complete',win&&!demo);
  $('#complete span').textContent=m.title+' · Task done and robot parked.';
  named('#next',missions.every(x=>book.missions[x.id].solved)?'View all missions':'Next mission');
  if(!editing)return;
  button('#run',playing?'pause':'play',playing?'Pause':paused?'Resume':'Run');
  $('#run').disabled=!part.steps.length;
  $('#step').disabled=playing||!!tween||at>=frames.length-1;
  $('#rewind').disabled=!at;
  $('#undo').disabled=playing||demo||!h.past.length;
  $('#redo').disabled=playing||demo||!h.future.length;
  $('#clear').disabled=playing||demo||!part.steps.length;
  $('#auto').disabled=demo;
  $('#designTab').disabled=demo||playing;
  for(const b of all('[data-add]'))b.disabled=playing||demo;
  const area=$('#sequence');
  for(const row of all('.row')){
    const i=+row.dataset.i,active=at===i+1;
    row.classList.toggle('active',active&&!failed);row.classList.toggle('problem',active&&failed);
    for(const b of row.children){
      const op=b.dataset.act;
      b.disabled=playing||(op==='jump'?i>=frames.length-1:demo||(op==='up'&&!i)||(op==='down'&&i===part.steps.length-1));
    }
    if(scroll&&active){
      const r=row.getBoundingClientRect(),a=area.getBoundingClientRect();
      if(r.bottom>a.bottom||r.top<a.top)area.scrollTop+=r.top-a.top-(a.height-r.height)*.55;
    }
  }
  if(!at&&scroll)area.scrollTop=0;
}
function example(){
  if(demo){
    halt();demo=false;part=book.missions[m.id];mode=part.design.tool?'program':'design';
    button('#example','eye','Example');setup();return;
  }
  dialog('Watch one approach',
    '<p>This demonstration uses a separate design. It keeps your program and progress unchanged. Use Step or Run to see how the robot returns home.</p>'+
    '<p><b>Example design</b>'+m.tools.find(t=>t.id===m.example.design.tool).label+' · '+m.params.map(p=>p.label+' '+m.example.design[p.key]+' '+p.unit).join(' · ')+'</p>'+
    '<p><b>Watch for</b>'+m.hazard+'</p><button data-confirm class="primary">View example</button>',()=>{
      demo=true;mode='program';part=clone(m.example);button('#example','back','My design');setup();
    });
}
function help(){
  dialog('How to use Home Helper Lab',
    '<p><b>1 · Find a job</b>Choose a number on the house or use the list. An amber dot means work in progress. A check means your program finished the job and parked.</p>'+
    '<p><b>2 · Design and test</b>Choose a starter or Build your own. Pick a base and its mounting point. Choose a joint for each link, then set its length. Drag the example pose slider to check the wrist. Fit a tool before programming. Switching to the starter keeps your custom arm.</p>'+
    '<p><b>3 · Build a sequence</b>Tap movement, tool and control commands in order. Use Key to read each action. Preview shows the result immediately. Tap a numbered row to inspect it. Use its + button to insert a command before that step. You can also move, copy or delete steps.</p>'+
    '<p><b>4 · Check the whole trip</b>Run starts from home. Step advances one command. Use the rewind button to start over. If blocked, fix the highlighted step. Check both Task and Parked. Example shows a separate solution.</p>'+
    '<p><b>Save and share</b>Save downloads all eight missions in one file. Open it on another device. Work is also saved in this browser when local storage is available.</p>'+
    '<p>These classroom simulations use simplified geometry and fixed movement stops. They do not control physical robots.</p>'+
    '<a href="classic.html">Classic Mobile Lab and older files</a><a href="fixed-tools.html">Fixed Tool Lab · Vase and mug</a>'+
    '<button data-confirm>Start a new project…</button>',()=>{
      dialog('Start a new project?', '<p>All eight missions will start empty. Save your current designs and programs to a file first if you need them again.</p><button data-confirm class="primary">Start with empty missions</button>',()=>{
        halt();book=workbook(missions);history=new Map();persist();location.hash='';route();
      });
    });
}
function brief(){
  dialog(m.title,'<p><b>'+m.room+' · '+m.robot+'</b>'+m.goal+'</p><p><b>Watch for</b>'+m.hazard+'</p><p><b>Finish parked</b>'+m.park+'</p>'+
    '<p><b>Your design</b>Compare two mounting points. Can you reach the task and park with shorter links? Predict which joints you need to change height or move sideways.</p>');
}
function init(){
  new ResizeObserver(()=>{
    $('.viewer').style.setProperty('--caption',$('.missionTitle').offsetHeight+'px');
  }).observe($('.missionTitle'));
  for(const b of all('[data-icon]')){
    if(b.textContent&&!b.hasAttribute('aria-label'))b.setAttribute('aria-label',b.textContent);
    b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon));
  }
  $('#save').onclick=toFile;
  $('#open').onclick=()=>$('#file').click();
  $('#file').onchange=openFile;
  $('#guide').onclick=help;
  $('#brief').onclick=brief;
  $('#example').onclick=example;
  $('[data-close]').onclick=()=>$('#details').close();
  $('#details').onclick=e=>{if(e.target===$('#details'))$('#details').close();};
  $('#reference').onclick=()=>dialog('Command key',m.commands.map(c=>'<p><b>'+c.label+'</b>'+c.hint+'</p>').join(''));
  $('#designTab').onclick=()=>changeTab('design');
  $('#poseIndex').oninput=e=>previewPose(+e.target.value);
  $('#homePose').onclick=()=>previewPose(0);
  $('#codeTab').onclick=()=>changeTab('program');
  for(const b of all('[data-view]'))b.onclick=()=>display.view(b.dataset.view);
  $('#closer').onclick=()=>display.zoom(1.24);$('#farther').onclick=()=>display.zoom(1/1.24);
  $('#cancelInsert').onclick=()=>setInsert(null);
  $('#sequence').onclick=e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    const i=+b.parentElement.dataset.i;
    if(b.dataset.act==='insert'){
      setInsert(insertAt===i?null:i);
      if(insertAt!==null)$('#blocks').scrollIntoView({block:'nearest'});
    }
    else if(b.dataset.act==='jump')jump(i+1);
    else edit(i,b.dataset.act);
  };
  $('#undo').onclick=()=>restore(true);$('#redo').onclick=()=>restore(false);
  $('#clear').onclick=()=>edit(0,'clear');
  $('#rewind').onclick=()=>jump(0);$('#run').onclick=togglePlay;
  $('#step').onclick=()=>{halt();advance();};
  $('#next').onclick=()=>{
    const ordered=missions.slice(m.number).concat(missions.slice(0,m.number));
    location.hash=ordered.find(x=>!book.missions[x.id].solved)?.id||'';
  };
  window.addEventListener('hashchange',route);
  readLocal();route();
}
init();
