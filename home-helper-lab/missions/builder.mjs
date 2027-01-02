import {JOINTS,LIMIT,baseFor,starter} from './kinematics.mjs';
import {icon} from './icons.mjs';

const choices=(items,key)=>items.map(x=>'<option value="'+x.id+'" '+(x.id===key?'selected':'')+'>'+x.label+'</option>').join('');
const control=(action,i,description,symbol,disabled)=>'<button data-link="'+action+'" data-i="'+i+'" aria-label="'+description+' link '+(i+1)+'" title="'+description+'" '+(disabled?'disabled':'')+'>'+icon(symbol)+'</button>';
export function builder(m,d){
  const {rig}=d;
  const toggle='<div class="buildMode"><button id="standard" aria-pressed="'+!rig+'">'+icon('cube')+'Starter robot</button>'+
    '<button id="custom" aria-pressed="'+!!rig+'">'+icon('tools')+'Build your own</button></div>';
  if(!rig)return toggle+'<p class="builderHint">Try the starter or build your own base, joints and links.</p>';
  const base=baseFor(m,d),links=rig.links;
  const row=({length,type},i)=>{
    const name='Link '+(i+1);
    return '<div class="segment"><div class="armRow"><b>'+(i+1)+'</b>'+
      '<select data-joint="'+i+'" aria-label="'+name+' joint">'+choices(JOINTS,type)+'</select>'+
      '<label class="measure"><input data-length="'+i+'" type="number" inputmode="numeric" min="1" max="'+m.rig.max+'" value="'+length+'" aria-label="'+name+' length in centimetres"> cm</label>'+
      control('up',i,'Move up','up',!i)+control('down',i,'Move down','down',i===links.length-1)+control('remove',i,'Remove','x',links.length===1)+'</div>'+
      '<div class="armRange"><small>'+JOINTS.find(j=>j.id===type).hint+'</small><input type="range" min="1" max="'+m.rig.max+'" value="'+length+'" data-range="'+i+'" aria-label="Adjust '+name.toLowerCase()+' length"></div></div>';
  };
  return toggle+
    '<div class="baseOptions"><label>Base<select id="base">'+choices(m.rig.bases,rig.base)+'</select></label>'+
    '<label>Mount position<select id="mount">'+choices(base.mounts,rig.mount)+'</select></label></div>'+
    '<p class="builderHint">'+base.hint+'</p>'+
    '<div class="titleRow"><h2>Arm · base to tool</h2><button id="jointGuide">'+icon('info')+'Joints</button>'+
    '<button id="designUndo" title="Undo" aria-label="Undo design edit">'+icon('undo')+'</button><button id="designRedo" title="Redo" aria-label="Redo design edit">'+icon('redo')+'</button></div>'+
    '<div class="armList">'+links.map(row).join('')+'</div>'+
    '<div class="armActions"><button id="addLink" '+(links.length===LIMIT?'disabled':'')+'>'+icon('plus')+'Add link</button>'+
    '<span>'+links.length+' / '+LIMIT+'</span><button id="resetLinks" title="Use the suggested ball joints and lengths for this mount">Suggested links</button></div>';
}

export const jointHelp='<p>Read the chain from the base to the tool. Each joint moves the next link. The axes stay aligned with the room, even when the camera turns. Switch to Front view to see the planes.</p>'+
  JOINTS.map(j=>'<p><b>'+j.label+'</b>'+j.hint+'</p>').join('')+
  '<p><b>How long?</b>Rigid links keep their length. A slide can retract to zero and reach the chosen distance in either direction. The wrist automatically aligns the tool.</p>'+
  '<p><b>Test your idea</b>Scrub through the example poses and check the distance to the wrist. Red dots mark a gap. Change one joint at a time, then run your own program to test the full journey.</p>';

export function wireBuilder(m,d,{apply,history,restore,help,finish}){
  const get=id=>document.getElementById(id);
  const {rig}=d;
  get('custom').onclick=()=>{if(!rig)apply(d.storedRig??starter(m),'custom');};
  get('standard').onclick=()=>{if(rig)apply(null,'standard');};
  if(!rig)return;
  get('base').onchange=e=>{
    const base=m.rig.bases.find(b=>b.id===e.target.value);
    apply({...d.rig,base:base.id,mount:base.mounts[0].id},'base');
  };
  get('mount').onchange=e=>apply({...d.rig,mount:e.target.value},'mount');
  get('jointGuide').onclick=help;
  get('designUndo').disabled=!history.past.length;
  get('designRedo').disabled=!history.future.length;
  get('designUndo').onclick=()=>restore(true);
  get('designRedo').onclick=()=>restore(false);
  get('resetLinks').onclick=()=>apply(starter(m,rig.base,rig.mount),'resetLinks');
  get('addLink').onclick=()=>{
    const links=d.rig.links;
    if(links.length>=LIMIT)return;
    const extra={type:'ball',length:Math.max(1,Math.round(links.at(-1).length*.65))};
    apply({...rig,links:[...links,extra]},'joint-'+links.length);
  };
  for(const b of document.querySelectorAll('[data-link]'))b.onclick=()=>{
    const i=+b.dataset.i,op=b.dataset.link,next=d.rig.links.slice();
    if(op==='remove')next.splice(i,1);
    else{
      const j=i+(op==='up'?-1:1);
      [next[i],next[j]]=[next[j],next[i]];
    }
    apply({...rig,links:next},'joint-'+Math.min(next.length-1,i));
  };
  rig.links.forEach((_,i)=>{
    const find=attr=>document.querySelector('[data-'+attr+'="'+i+'"]');
    const joint=find('joint'),field=find('length'),range=find('range');
    joint.onchange=()=>apply({...d.rig,links:d.rig.links.map((l,j)=>j===i?{...l,type:joint.value}:l)},'joint-'+i);
    const resize=value=>{
      if(value===d.rig.links[i].length)return;
      const next=d.rig.links.map((l,j)=>i===j?{...l,length:value}:l);
      apply({...d.rig,links:next},null,true);
    };
    range.oninput=()=>{field.value=range.value;resize(+range.value);};
    range.onchange=finish;
    field.oninput=()=>{if(field.value&&field.validity.valid){range.value=field.value;resize(+field.value);}};
    field.onblur=field.onchange=()=>{
      const n=field.value?Math.min(m.rig.max,Math.max(1,Math.round(+field.value))):d.rig.links[i].length;
      field.value=range.value=n;resize(n);finish();
    };
    field.onkeydown=e=>{if(e.key==='Enter')field.blur();};
  });
}
