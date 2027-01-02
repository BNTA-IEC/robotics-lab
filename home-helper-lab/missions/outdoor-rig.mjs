import {beds,obstacles} from './outdoor-layout.mjs';

// All sockets are in world centimetres. The mount and the tool can travel
// independently, so evaluate both on the actual pose, including mid-turn.
const half=Math.PI/2;
const mount=(id,label,origin,start)=>({id,label,origin,start});
const fixed=(id,label,x,y,z,start)=>mount(id,label,()=>[x,y,z],start);
export const selectedMount=(spec,d)=>spec.bases.find(b=>b.id===d.rig.base).mounts.find(m=>m.id===d.rig.mount);

// Stationary hazards extend above the working surface. The command checks
// cover the tool and payload. These boxes also protect against the arm.
const plants=beds.map(([x,z,h,r,label])=>{
  const depth=label==='hose'?10:r;
  return {min:[x-r,0,z-depth],max:[x+r,h,z+depth],label};
});
const lawnHazards=obstacles.map(([x,z,r,label],i)=>{
  const radius=i===0?8:r; // The arm can reach above the mulch, but not through the trunk.
  return {min:[x-radius,2,z-radius],max:[x+radius,[50,16,28][i],z+radius],label};
});

export const gardenRig={
  bases:[
    {id:'post',label:'Rim post',hint:'Clamp the shoulder to the bed. The arm must reach the weed, tub and parking corner from one spot.',
      start:[44,44],mounts:[
        fixed('right','Right edge',74,32,0),
        fixed('back','Back edge',0,32,-51,[54,54]),
        fixed('left','Left edge',-74,32,0,[69,69])
      ]},
    {id:'rail',label:'Sliding rail',hint:'The carriage follows the tool left and right. The arm reaches across the rows.',
      start:[46,46],mounts:[
        mount('back','Back rail',s=>[s.x,32,-51]),
        mount('front','Front rail',s=>[s.x,32,51])
      ]},
    {id:'frame',label:'Overhead frame',pole:[1,0,1],hint:'Suspend the shoulder above the bed. Check the reach straight down into the soil.',
      start:[36,36],mounts:[
        fixed('middle','Above weed',0,66,0),
        fixed('right','Above right column',54,66,0,[43,43])
      ]}
  ],
  tip:s=>[s.x,s.y+13,s.z], hide:['height'], size:1.8, max:90,
  obstacles:()=>[{min:[-72,-14,-49],max:[72,0,49],label:'soil'},...plants]
};

export const padShift=(s,d)=>d.tool==='edge'?7*s.x/40:0;
export const paneRig={
  bases:[
    {id:'jamb',label:'Frame bracket',pole:[0,0,1],hint:'One fixed mount must reach the opposite corners. Suction keeps the pad against the pane.',
      start:[58,58],mounts:[
        fixed('right','Right divider',59,56,24),
        fixed('left','Left above latch',-60,72,24,[64,64])
      ]},
    {id:'rail',label:'Vertical rail',pole:[0,0,1],hint:'A carriage follows the pad up and down. The arm reaches sideways from the frame.',
      start:[55,55],mounts:[
        mount('right','Right divider',s=>[59,s.y,24]),
        mount('left','Left frame',s=>[-60,s.y,24])
      ]}
  ],
  tip:(s,d)=>[s.x+padShift(s,d),s.y,10], hide:[], size:1.9, max:85,
  obstacles:()=>[{min:[-58,0,-7],max:[58,112,0],label:'window glass'},
    {min:[-61,52,1],max:[-55,60,6],label:'latch'}]
};

// Position the shoulder relative to the vehicle, even when it turns in place.
function port(id,label,u,v,y){
  return mount(id,label,(s,d)=>{
    const a=s.yaw*half,c=Math.cos(a),t=Math.sin(a);
    return [s.x+d.width*(u*c-v*t),y,s.z+d.width*(u*t+v*c)];
  });
}
export const deckHeight=s=>6.5-2.6*s.cut;
export const lawnRig={
  bases:[
    {id:'wheels',label:'Four wheels',hint:'A low drive frame turns with the mower. Leave room for the deck to lower between the wheels.',
      start:[13,13],mounts:[
        port('rear','Rear crossbar',-.28,0,27),
        port('front','Front crossbar',.28,0,27),
        port('side','Left wheel arch',0,-.36,27)
      ]},
    {id:'tracks',label:'Twin tracks',hint:'The raised track mounts need a longer arm to lower the cutting deck.',
      start:[19,19],mounts:[
        port('left','Left track',0,-.36,38),
        port('right','Right track',0,.36,38),
        port('rear','Rear crossbar',-.28,0,38)
      ]}
  ],
  tip:s=>[s.x,2+deckHeight(s)+4,s.z], hide:[], size:1.4, max:38,
  obstacles:()=>[{min:[-175,-14,-124],max:[143,2,124],label:'lawn'},...lawnHazards]
};
