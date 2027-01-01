import {END_EFFECTORS,toolProfile} from '../studio/gripper.js?v=home-tools-2';

// Draw all three to the same scale to make the difference in reach visible.
function drawing(tool){
 const half=tool.openGap/2;
 const shape=tool.kind==='suction'
  ? '<path d="M-5 5H5V21H-5Z"/><path fill="#d9a04d" d="M-4 20H4L7 32H-7Z"/><path stroke-width="4" d="M-7 33H7"/>'
  : `<rect x="${-half-5}" y="6" width="${2*half+10}" height="9" rx="2"/>${[-half-4,half].map(x=>`<rect fill="#db9c45" x="${x}" width="4" y="14" height="${tool.fingerLength}" rx="1"/>`).join('')}`;
 return `<svg viewBox="-36 -3 72 74" aria-hidden="true" fill="#a9cdc7" stroke="#254752" stroke-linejoin="round" stroke-width="2"><rect x="-10" y="0" width="20" height="7" rx="2"/>${shape}</svg>`;
}

export function toolAdvice(tool,task){
 const hints={
  'universal-gripper':['Leave room on both sides of the box.','Grip below the rim and keep the pot upright.','Grip the two sides before turning the bin.'],
  'long-gripper':['Try the 24 cm side. The 32 cm side is wider than the jaws.','The rim is 26 cm wide. Centre the fingers to clear it.','Aim across the 28 cm side to leave space for both fingers.'],
  'suction-cup':['Touch the centre of a flat face before switching on.','The cup cannot seal on this pot. Choose a gripper to lift it.','Use a solid side of the bin. The open end cannot hold a seal.']
 };
 return hints[tool.id][task];
}

export function effectorButton(design,task){
 const tool=toolProfile(design);
 return `<button id="chooseEffector" aria-haspopup="dialog" aria-label="End effector, ${tool.name}. Change tool">${drawing(tool)}<span><small>End effector</small><strong>${tool.name}</strong></span><span class="tool-change">Change</span></button>
 ${task===1 && tool.kind==='suction'?'<p class="seal-warning" role="status">This pot needs a gripper to lift it.</p>':''}`;
}

export function pickEffector(design,task,hasMoves,onChange){
 const dialog=document.createElement('dialog');
 const existing=toolProfile(design);
 dialog.className='tool-dialog';
 dialog.setAttribute('aria-labelledby','pickHeading');
 dialog.innerHTML=`<form method="dialog">
  <div class="pick-heading"><div><small>${['Package','Flower pot','Bin'][task]} · Design</small><h2 id="pickHeading">Choose an end effector</h2></div>
   <button aria-label="Close tool chooser" value="cancel">×</button></div>
  <p>The end effector is the tool on the wrist. Compare how far it reaches and how it holds the object.</p>
  <div class="tool-choices" role="radiogroup" aria-label="Tool type">${END_EFFECTORS.map(t=>`
   <label><input type="radio" name="tool" value="${t.id}" ${existing.id===t.id?'checked':''}>
    ${drawing(t)}<span><strong>${t.name}</strong>
    <b>${t.kind==='jaws'?t.openGap+' cm opening':t.radius*2+' cm pad'} · ${t.reach} cm reach</b>
    <span>${toolAdvice(t,task)}</span></span>
   </label>`).join('')}</div>
  ${hasMoves?'<p class="seal-warning">Changing tools saves this program as a previous attempt. Record a new program for this task.</p>':''}
  <div class="pick-footer"><button value="cancel">Cancel</button><button value="apply" class="primary">Use tool</button></div>
 </form>`;
 document.body.append(dialog);
 const selected=()=>dialog.querySelector('input:checked');
 const update=()=>dialog.querySelector('button[value=apply]').textContent=(selected().value===existing.id?'Keep ':'Use ')+toolProfile(selected().value).name.toLowerCase();
 dialog.onchange=update;
 dialog.onclose=()=>{
  const id=selected().value;
  dialog.remove();
  if(dialog.returnValue==='apply'&&id!==existing.id)onChange(id);
  document.querySelector('#chooseEffector')?.focus({preventScroll:true});
 };
 update();
 dialog.showModal();
 selected().focus({preventScroll:true});
}
