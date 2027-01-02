import {nurseryScene} from './nursery-scene.mjs';

// The working point stays at the fingers or suction cup. The student arm
// connects to the top of the self-levelling wrist, even before a tool is fitted.
function benchRig(pot) {
  const fixed=(id,label,x,y,z,start)=>({id,label,origin:()=>[x,y,z],start});
  const rail=(id,label,z)=>({id,label,origin:s=>[s.x,pot?50:45,z]});
  const beamY=pot?55:49,beamZ=pot?-6:0;
  return {
    tip:s=>[s.x,s.y+(pot?12.4:7.95),s.z],
    hide:[pot?'link':'rods'],size:pot?1.6:1.3,max:pot?55:45,
    bases:[
      {id:'pedestal',label:'Bench pedestal',start:pot?[28,28]:[22,22],
        hint:'Bolt a post to the bench. A post near one tray needs a longer arm to reach the other.',
        mounts:pot?[
          fixed('centre','Back centre',0,35,-29),
          fixed('left','Back left',-13,35,-29,[31,31]),
          fixed('right','Back right',13,35,-29,[31,31]),
        ]:[
          fixed('guide','Behind guide',6,32,-21),
          fixed('carton','Behind carton',20,32,-21,[26,26]),
          fixed('corner','Right corner',35,32,-21,[32,32]),
        ]},
      {id:'gantry',label:'Fixed gantry',start:pot?[26,26]:[22,22],pole:[0,0,-1],
        hint:'Hang the arm from a fixed crossbeam. Check the reach down to both picking and placing height.',
        mounts:[
          fixed('centre',pot?'Above divider':'Above guide',0,beamY,beamZ),
          fixed('left',pot?'Toward pots':'Toward belt',pot?-13:-12,beamY,beamZ,pot?[30,30]:[24,24]),
          fixed('right',pot?'Toward tray':'Toward carton',pot?13:12,beamY,beamZ,pot?[30,30]:[24,24]),
        ]},
      {id:'rail',label:'Sliding rail',start:pot?[21,21]:[20,20],pole:[1,0,0],
        hint:'The carriage follows left and right moves. Your arm still has to reach both rows and lower the tool.',
        mounts:[
          rail('back','Over back row',pot?-4:-8),
          rail('front','Over front row',pot?12:8),
        ]},
    ],
    obstacles:()=>[
      {min:pot?[-48,-8,-45]:[-42,-8,-27],max:pot?[48,0,27]:[42,0,27],label:'bench'},
      ...(pot?[
        {min:[-3.5,24,11],max:[3.5,32,13],label:'plant marker'},
        {min:[-.8,0,11.25],max:[.8,24,12.75],label:'marker post'},
        {min:[-1,0,-12.5],max:[1,11,18.5],label:'divider'},
      ]:[{min:[-.7,0,-18],max:[.7,10,18],label:'belt guide'}]),
    ],
  };
}

// The two benches share a directional controller, but have different reach
// envelopes. Units are centimetres. Y is the tool's contact point.
export const pots = {
  id:'pots', room:'Greenhouse', title:'Pack the seedling tray', robot:'SCARA robot',
  rig:benchRig(true),
  goal:'Lift the orange-rimmed pot from the left tray and put it upright in the empty ring on the right.',
  hazard:'The tall plant marker blocks the front row. Clear the 11 cm divider on the back row.',
  park:'Return above the centre of the back row, tool raised and empty, then fold the links.',
  params:[
    {key:'link',label:'Each arm link',min:19,max:32,step:1,value:27,unit:'cm',hint:'Two equal links swing from the rear pedestal. Their combined length sets maximum reach.'},
    {key:'lift',label:'Lift height',min:14,max:28,step:1,value:23,unit:'cm',hint:'Tool height above the bench. Leave room for the hanging pot below.'},
    {key:'gap',label:'Closed gap',min:5,max:10,step:.5,value:7.5,unit:'cm',hint:'The pot is 7 cm across at its body and 9 cm across the rim.'},
  ],
  tools:[
    {id:'rim',label:'Rim fingers',hint:'Hook under the lip without pinching the pot wall.'},
    {id:'pads',label:'Soft jaws',hint:'Squeeze the 7 cm body gently, lower on the pot.'},
  ],
  example:{design:{tool:'rim',link:27,lift:23,gap:8},steps:['deploy','left','near','lower','grasp','lift','far','right','right','near','lower','release','lift','far','left','park']},
  pitch:26, front:12, back:-4, gate:11, rest:[0,-14],
  level:d=>d.tool==='pads'?4.5:7.5,
};

export const berry = {
  id:'berry', room:'Packing shed', title:'Sort the strawberries', robot:'Delta robot',
  rig:benchRig(false),
  goal:'Move the ripe berry at the front of the paused belt to the empty back pocket of the carton.',
  hazard:'Skip the leaf and the filled pocket. Lift the fruit over the 10 cm belt guide.',
  park:'Centre the empty tool over the belt guide, raise it, then retract the linkage.',
  params:[
    {key:'rods',label:'Lower rods',min:36,max:45,step:1,value:43,unit:'cm',hint:'All three pairs must reach the belt and the carton from the overhead frame.'},
    {key:'lift',label:'Lift height',min:12,max:20,step:1,value:17,unit:'cm',hint:'The lowest point of the berry must clear the 10 cm guide.'},
    {key:'width',label:'Grip width',min:2,max:8,step:.5,value:5,unit:'cm',hint:'Closed finger gap or cup diameter. The berry is 6 cm wide with a 4 cm top.'},
  ],
  tools:[
    {id:'soft',label:'Soft fingers',hint:'Gently surround the widest part of the berry.'},
    {id:'vacuum',label:'Vacuum cup',hint:'Seal the cup on the small top surface.'},
  ],
  example:{design:{tool:'soft',rods:43,lift:17,width:5},steps:['deploy','left','lower','grasp','lift','far','right','right','lower','release','lift','left','park']},
  pitch:14, front:8, back:-8, gate:10, rest:[0,0],
  level:d=>d.tool==='vacuum'?6:3.5,
};

// Solve each Delta chain in its own vertical plane. The twin rods on
// each side form a parallelogram, keeping the shared wrist horizontal.
const axes = [Math.PI/2, Math.PI*7/6, Math.PI*11/6].map(a=>[Math.cos(a),Math.sin(a)]);
export function chains(s,d) {
  const platform = s.y+7, dy = 60-platform, upper = 18;
  return axes.map(([u,v])=>{
    const dx=s.x-11*u, dz=s.z-11*v;
    const radial=dx*u+dz*v;
    const cos=(dx*dx+dy*dy+dz*dz+upper*upper-d.rods*d.rods)/(2*upper*Math.hypot(radial,dy));
    const theta=Math.atan2(dy,radial)-Math.acos(Math.max(-1,Math.min(1,cos)));
    const r=14+upper*Math.cos(theta);
    return {valid:Math.abs(cos)<=1, tangent:[-v,0,u], shoulder:[14*u,60,14*v],
      elbow:[r*u,60-upper*Math.sin(theta),r*v], wrist:[s.x+3*u,platform,s.z+3*v]};
  });
}

// Use the same elbow solution in the scene and the reach checks.
export function scara(s,d) {
  const dz=s.z+29, reach=Math.hypot(s.x,dz), h=Math.sqrt(Math.max(0,d.link**2-reach**2/4));
  return {valid:reach<=2*d.link, reach, x:s.x/2-dz*h/reach, z:dz/2-29+s.x*h/reach};
}

function gripError(m,d) {
  if(m===pots) {
    if(d.tool==='rim') {
      if(d.gap<=7) return 'The rim fingers pinch the 7 cm pot wall. Open the gap a little.';
      if(d.gap>=9) return 'The fingers miss the 9 cm lip. Reduce the gap.';
    } else {
      if(d.gap>7) return 'The pads miss the pot body. Reduce the gap to make contact.';
      if(d.gap<6) return 'The pads squeeze the pot too hard. Widen the gap.';
    }
  } else if(d.tool==='soft') {
    if(d.width>=6) return 'The fingers do not hold the fruit. Reduce the gap below 6 cm.';
    if(d.width<4.5) return 'The fingers would bruise the berry. Widen the gap.';
  } else {
    if(d.width>4) return 'The cup overlaps the curved edge of the berry. A smaller cup can seal on top.';
    if(d.width<2.5) return 'The seal is too small to lift this berry. Increase the cup diameter.';
  }
}

function collision(m,s,n,d) {
  const minY=Math.min(s.y,n.y);
  const moving=n.x!==s.x || n.z!==s.z;
  if(moving && minY===m.level(d)) return 'Lift straight up first. Sideways travel here would strike the tray or its contents.';
  const clearance=minY-(s.hold?m.level(d):1);
  if(n.x===0 || s.x===0) {
    if(m===pots && Math.max(s.z,n.z)===m.front) return 'The plant marker blocks the front route. Go around it on the back row.';
    if(clearance<=m.gate && (m===berry || Math.max(s.z,n.z)>=m.back))
      return 'The '+(s.hold?'load':'tool')+' hits the '+m.gate+' cm '+(m===pots?'divider':'belt guide')+'. Increase lift height.';
  }
  if(n.y===m.level(d)) {
    if(m===pots && n.z===m.back) return 'The back row is a travel lane. Move forward over a tray before lowering.';
    if(m===berry && n.x>0 && n.z===m.front) return 'The front pocket is full. Move back to the empty one before lowering.';
    if(n.x<0 && s.placed===0 && s.hold && n.z===m.front) return 'You are back over the source. Carry the load to the right tray.';
    if(n.x>0 && s.placed) return 'This pocket is already filled. Keep the tool raised and return home.';
  }
  // Custom links have their own swept reach check. Keep the same tool,
  // load, divider and tray rules regardless of how the arm is supported.
  if(d.rig)return;
  if(m===pots) {
    const p=scara(n,d);
    if(!p.valid) return 'That point is '+p.reach.toFixed(1)+' cm from the pedestal. Your links reach '+2*d.link+' cm. Try longer links.';
  } else {
    // Check more than the endpoints, including the intermediate return to high park.
    for(let i=1;i<=12;i++) {
      const pose={};
      for(const k of ['x','y','z']) pose[k]=s[k]+(n[k]-s[k])*i/12;
      if(!chains(pose,d).every(c=>c.valid)) return 'One pair of rods cannot reach this position. Increase the lower rod length.';
    }
  }
}

function controller(m) {
  const pot=m===pots, item=pot?'pot':'berry', end=pot?m.front:m.back;
  const initial=d=>({x:m.rest[0],y:pot?d.lift:26,z:m.rest[1],hold:0,placed:0,parked:1});
  const commands=[
    ['deploy','Deploy','Control',pot?'Unfold to the centre of the back row.':'Move the tool down to travel height above the front of the guide.'],
    ['left','Left','Move','Move one column toward the '+(pot?'seedling pots.':'belt.')],
    ['right','Right','Move','Move one column toward the '+(pot?'tray.':'carton.')],
    ['near','To front','Move','Move along the same column toward the viewer.'],
    ['far','To back','Move','Move along the same column away from the viewer.'],
    ['lower','Lower','Move','Descend to '+item+' height.'],
    ['lift','Lift','Move','Raise to your designed travel height.'],
    ['grasp','Grip','Tool','Hold the '+item+' with the selected tool.'],
    ['release','Release','Tool','Let go when supported by the destination.'],
    ['park','Park','Control',m.park],
  ].map(([id,label,group,hint])=>({id,label,group,hint}));
  function step(s,cmd,d) {
    const fail=message=>({state:s,error:true,message});
    if(!m.tools.some(t=>t.id===d.tool)) return fail('Fit a tool before running the robot.');
    if(s.parked && cmd!=='deploy') return fail('The robot is parked. Deploy before moving.');
    const n={...s}, y=m.level(d);
    let message;
    switch(cmd) {
      case 'deploy':
        if(!s.parked) return fail('Already deployed. Choose a movement.');
        n.parked=0;n.z=pot?m.back:m.front;n.y=d.lift;message=pot?'Unfolded above the back lane.':'Linkage deployed with the belt paused.';break;
      case 'left':case 'right':
        n.x+=cmd==='left'?-m.pitch:m.pitch;
        if(Math.abs(n.x)>m.pitch) return fail('That move would leave the bench. Choose another direction.');
        break;
      case 'near':case 'far':
        n.z=cmd==='near'?m.front:m.back;
        if(n.z===s.z) return fail('Already at the '+(cmd==='near'?'front':'back')+' row. Stop before the bench edge.');
        break;
      case 'lower':case 'lift':
        n.y=cmd==='lower'?y:d.lift;
        if(n.y===s.y) return fail(cmd==='lower'?'The tool is already down.':'The tool is already at travel height.');
        message=cmd==='lower'?'At pickup height.':'Tool raised to '+d.lift+' cm.';break;
      case 'grasp':{
        if(s.hold) return fail('Already holding the '+item+'. Lift before moving.');
        if(s.y!==y) return fail('The tool is above the bench. Lower it to reach the '+item+'.');
        if(!pot && s.x<0 && s.z===m.back) return fail('That is a leaf. Pick the ripe berry on the front row.');
        if(s.placed || s.x!==-m.pitch || s.z!==m.front) return fail('No '+item+' to pick here. Find the front left pickup.');
        const error=gripError(m,d);if(error)return fail(error);
        n.hold=1;message=pot?'Pot supported. Keep it upright.':'Berry secured. Lift gently.';break;
      }
      case 'release':
        if(!s.hold) return fail('The tool is empty. Pick up the '+item+' first.');
        if(s.x!==m.pitch || s.z!==end) return fail('The '+item+' is not above its empty pocket. Keep it held.');
        if(s.y!==y) return fail('The '+item+' would drop. Lower it into the pocket first.');
        n.hold=0;n.placed=1;message='Delivered. Lift clear and return to park.';break;
      case 'park':
        if(s.hold || s.y!==d.lift || s.x!==0 || (pot && s.z!==m.back)) return fail(m.park);
        Object.assign(n,initial(d),{placed:s.placed});
        message=s.placed?'Tool empty, robot parked.':'Parked without delivering the '+item+'.';break;
      default:return fail('Unknown command.');
    }
    const error=collision(m,s,n,d);
    if(error)return fail(error);
    const col=n.x<0?'Left':n.x>0?'Right':'Centre';
    return {state:n,message:message || col+' column, '+(n.z===m.front?'front':'back')+' row.'};
  }
  function status(s,d) {
    const done=Boolean(s.placed),parked=Boolean(s.parked);
    const message=done ? parked?'Delivered and parked.':m.park :
      !d.tool?'Choose a tool for the '+item+'.':parked?'Parked. Deploy to start.':
      s.hold?'Carry the '+item+' to the '+(pot?'front':'back')+' right pocket.':'Find the '+item+' on the front left.';
    return {done,parked,message};
  }
  return {...m,commands,initial,step,status,scene:(g,d)=>nurseryScene(g,d,m,{scara,chains})};
}

export default [controller(pots),controller(berry)];
