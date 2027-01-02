import {shoulder,socketDepth,wrist,jawReach,mounting,parcelRig,pantryRig,pantryDepth,waterRig} from './indoor-layout.mjs';

const teal=0x137d79, aqua=0x26ac9f, ink=0x213849, rubber=0x30424d, gold=0xffb52e;
const ivory=0xfff3d8,sage=0x80a999,deep=0x467867,walnut=0xa86e43,soil=0x774631;
const swing=Math.PI/2, white=0xfffcf2;
const steel=g=>g.mat(0xc2d4da,{metalness:.18,roughness:.36});

function plaques(g,p,x,y,z,colors){
  const {box,ball}=g;
  box(p,x,y,z,35,36,1.4,walnut);
  box(p,x,y,z+.9,32,33,1,ivory);
  ball(p,x-6,y+6,z+1.6,5.5,colors[0]).scale.z=.08;
  for(const [i,a] of [-.55,.25,.7].entries()){
    const leaf=ball(p,x+5*i-5,y-5-i*1.9,z+2+i*.4,5,colors[i+1]);
    leaf.scale.set(.72,1.55,.06);leaf.rotation.z=a;
  }
}
function planter(g,p,x,y,z,h){
  const a=g.plant(p,x,y,z,h);
  for(const i of [-1,1])g.ball(a,.14*i,.8,.1,.065,i<0?0xf6c251:0xe88963);
}
function arc(g,parent,x,y,z,w,d,t,c){
  for(const n of [-1,1]){
    g.box(parent,x+w*n/2,y,z,t,.22,d+t,c);
    g.box(parent,x,y,z+n*d/2,w,.22,t,c);
  }
}
function shade(g,p,x,y,z,w,d){
  const m=g.mat(0x405048,{transparent:true,opacity:.14,depthWrite:false});
  g.cyl(p,x,y,z,1,.03,m).scale.set(w/2,1,d/2);
}
function movingPads(g,p,width,height,depth){
  const arms=[-1,1].map(sign=>{
    const arm=g.group(p);
    g.box(arm,0,0,0,2.6,height,depth,gold,.64);
    g.box(arm,-1.65*sign,0,0,.72,height-.8,depth-.9,ink,.16);
    for(const z of [-.3,.3])g.cyl(arm,1.4*sign,0,z*depth,.7,.3,rubber).rotation.z=swing;
    return arm;
  });
  return held=>arms.forEach((a,i)=>{a.position.x=(i?1:-1)*(width*.5+2+3*(1-held));});
}
function frame(g,p,cage,x,y,z,h){
  const {box}=g,metal=steel(g);
  box(p,x,y+h/2,z,8,h,7,teal,1.2);
  box(p,x,y+h/2,z+3.5,5,h,.4,rubber);
  for(const dx of [-2.5,2.5]){
    g.cyl(p,x+dx,y+h/2,z+4,.7,h,metal);
    g.cyl(p,x+dx,y+h/2,z-4,.76,h,metal);
  }
  for(const dy of [0,h])box(p,x,y+dy,z,11,5,11,teal,1);
  box(cage,x,0,z,11,9,11,rubber,1);
  box(cage,x,0,z+5.7,6,3,.6,aqua,.3);
}
function redBoots(g,p,x,z){
  const {box,cyl}=g;
  for(const dx of [-8,8]){
    const boot=g.group(p,x+dx,.3,z);boot.rotation.y=-.3;
    const red=0xd54535;
    box(boot,0,2,4,13,3,25,rubber,1.3);
    box(boot,0,6,7,12.8,7,19,red,3);
    cyl(boot,0,13,0,6.4,24,red,7);
    cyl(boot,0,24.4,0,7.25,2,0xeb8351);
    cyl(boot,0,25.45,0,5.65,.3,soil);
    box(boot,0,20,6.9,5,3,.5,ivory,.2);
  }
}
function frontHall(g){
  const {box,cyl,wood,root:p}=g;
  box(p,0,-4,12,246,7,168,walnut,2);
  for(let j=0;j<12;j++)box(p,0,-.6,-65+j*14,245,1.3,13.82,wood);
  box(p,0,-3.4,-97,96,6,56,0x979880,1);
  box(p,0,.2,-90,77,1.5,43,0xc79863,1);
  for(let i=0;i<15;i++)box(p,-35+i*5,1,-90,.85,.14,41,0xa97b50);
  for(const i of [-1,1]){
    box(p,86*i,57,-51,74,114,6,0xf4e9d4);
    box(p,86*i,20,-47,74,40,2,sage);
    box(p,86*i,40,-45.7,74,3,4,deep,.6);
    box(p,86*i,4,-45.7,74,7,4,white);
    box(p,48*i,59,-51,7,118,10,ivory,.8);
    box(p,45*i,59,-51,2,118,8,walnut);
    box(p,62*i,.11,54,3,.1,56,0xf6c156);
    for(let j=0;j<4;j++)box(p,32*i,.12,56-17*j,1.3,.14,10,ivory);
  }
  // A removable cutaway above the door keeps the package visible from above.
  const door=g.group(p,-44,0,-54);door.rotation.y=Math.PI*.45;
  box(door,41,53,0,82,106,4,teal,1);
  for(const x of [23,59]){
    box(door,x,53,2.4,29,90,2,0x0c6267,1);
    box(door,x,53,3.6,24,84,1.6,teal,.8);
  }
  cyl(door,76,49,4,3,5,ink).rotation.x=swing;
  box(door,71,50,7,13,2.8,3,gold,.8);
  for(const x of [-109,-55])for(const z of [-34,-7])box(p,x,21,z,6,42,6,deep,1);
  box(p,-82,11,-21,60,3,32,deep,1);
  box(p,-82,40,-21,70,6,42,wood,1.6);
  box(p,-82,43.08,-21,42,.15,29,0x72b4a0);
  arc(g,p,-82,43.21,-21,39,26,1,ivory);
  box(p,-82,39,.25,50,2,1,deep,.3);
  for(const x of [-98,-81])box(p,x,16,-17,11,8,19,0xf8deb3,2);
  plaques(g,p,-82,82,-46,[0xf69b4b,deep,sage,0xe4834e]);
  redBoots(g,p,82,-14);
  box(p,82,.14,54,62,.25,58,0xe8af4c,.1);
  box(p,82,.31,54,58,.1,54,0xf7dfa5);
  arc(g,p,82,.39,54,56,52,1.5,ivory);
  box(p,82,93,-41,59,4,14,wood,1);
  for(const x of [67,82,97]){
    cyl(p,x,78,-45,1.45,8,walnut).rotation.x=swing;
    g.ball(p,x,78,-40,2.25,gold);
  }
  g.plant(p,110,.2,-29,42);
}
// The support runs along local -Y from the shoulder to its mounting surface.
function stand(g,parent,x,y,z,h,rotation=0){
  const p=g.group(parent,x,y,z),metal=steel(g);
  p.name='shoulder';
  p.rotation.x=rotation;
  g.box(p,0,-h+1,0,13,2,13,ink,1);
  for(const i of [-5,5])for(const j of [-5,5])g.cyl(p,i,-h+2,j,.72,.85,metal);
  g.cyl(p,0,-h/2,0,4.8,h-2,teal,3.7);
  g.cyl(p,0,-2,0,4.8,1.3,metal);
  g.cyl(p,0,-.9,0,4.5,1,aqua);
}
function wheeledDeck(g,chassis){
  const {box,cyl}=g,metal=steel(g);
  shade(g,chassis,0,.6,0,52,45);
  box(chassis,0,9,0,41,11,38,ink,3);
  box(chassis,0,15,0,41,8,38,teal,3);
  box(chassis,0,19.1,0,31,.9,28,aqua,.4);
  for(const x of [-20,20])for(const z of [-12,12]){
    cyl(chassis,x,7.4,z,7,5,rubber).rotation.z=swing;
    cyl(chassis,x*1.14,7.4,z,4.25,.8,metal).rotation.z=swing;
    cyl(chassis,x*1.17,7.4,z,2,.8,ink).rotation.z=swing;
  }
  box(chassis,0,10,19.1,19,1.6,.36,0xffe691,.2);
}
function trackedDeck(g,chassis){
  const {box,cyl}=g,metal=steel(g);
  shade(g,chassis,0,.6,0,63,51);
  box(chassis,0,11,0,39,16,41,teal,3);
  box(chassis,0,18,0,40,3,40,aqua,1.2);
  box(chassis,0,9,20.5,20,2,.6,ivory,.3);
  for(const i of [-1,1]){
    box(chassis,i*23,8,0,9,15,46,rubber,4);
    for(const z of [-14,0,14]){
      cyl(chassis,i*27.5,8,z,5.6,.8,ink).rotation.z=swing;
      cyl(chassis,i*28,8,z,3.6,1,metal).rotation.z=swing;
      cyl(chassis,i*28.5,8,z,2,1,teal).rotation.z=swing;
    }
    for(let z=-20;z<=20;z+=4)box(chassis,i*23,15.8,z,9,1,2,ink,.4);
  }
}
function parcelArm(g,d,head){
  const {root,box,group}=g,metal=steel(g),chassis=group(root);
  if(d.rig){
    const {origin}=mounting(parcelRig,d);
    head.name='socket';
    if(d.rig.base==='tracks')trackedDeck(g,chassis);
    else wheeledDeck(g,chassis);
    const [x,y,z]=origin({x:0,z:0},d);
    stand(g,chassis,x,y,z,y-19.5);
    return s=>{
      chassis.position.set(s.x,0,s.z);
      head.position.set(...parcelRig.tip(s,d));
    };
  }
  wheeledDeck(g,chassis);
  const slide=group(chassis),car=group(slide);
  car.add(head);
  const hit=28;
  frame(g,chassis,slide,0,19,12,d.lift+hit-11);
  for(const x of [-1,1])box(chassis,x*7,19.8,11,5,3,9,rubber,.7);
  // Nested telescoping sections run along -Z from the lift carriage.
  const segments=[0,1,2,3].map(i=>box(slide,0,0,0,8-i,7-i,d.reach/4+3,i%2?metal:ink,.45));
  return s=>{
    chassis.position.set(s.x,0,s.z);
    slide.position.y=s.y+hit;
    const z=-s.reach+jawReach(d);
    car.position.z=z;
    segments.forEach((obj,i)=>obj.position.z=9+(z-9)*(i+.5)/4);
  };
}
export function parcelScene(g,d){
  const {root,box,group,cyl}=g,metal=steel(g);
  frontHall(g);
  const load=group(root);
  box(load,0,11,0,28,22,22,0xd49353,.65);
  box(load,0,11,0,6,22.2,22.3,0xf8ce8e);
  box(load,7,13,11.25,7,6,.35,white);
  for(const x of [4.5,5.5,7,7.6,9,9.8])box(load,x,13,11.54,.35,4,.2,ink);
  const head=group(root),place=parcelArm(g,d,head);
  const pad=d.tool==='cup';
  box(head,0,0,0,7,7,5,teal,.7);
  let clamp=()=>{};
  if(pad){
    cyl(head,0,-2,0,2,4,ink);
    cyl(head,0,-4.7,0,6,2.6,gold,2.3);
    cyl(head,0,-5.9,0,6,.3,ink);
  }else if(d.tool){
    box(head,0,-8,0,4,16,4,metal,.7);
    box(head,0,-16,-.5,41,5,4,gold,.65);
    const fingers=group(head,0,-16,-12);
    clamp=movingPads(g,fingers,28,9,24);
  }
  return {span:403,target:[0,42,-12],view:[5,9,12],update(s){
    place(s);
    clamp(s.held);
    // The load stays on its support until the gripping animation finishes.
    if(s.held>=1)load.position.set(s.x,s.y,s.z-s.reach);
    else if(s.delivered>0||s.held>0&&s.x===-82)load.position.set(-82,43,-21);
    else load.position.set(0,1,-89);
  }};
}

function pantryInterior(g){
  const {root:p,box,cyl,wood}=g;
  box(p,0,-4,-6,155,8,114,wood,2);
  box(p,0,75,-46,144,151,4,0xe7d4ad);
  for(let i=0;i<16;i++)box(p,i*9-67,76,-43.9,.48,149,.4,0xd8bd94);
  for(const x of [-70,70])box(p,x,75,-23,4,150,44,wood,1);
  box(p,0,149,-23,146,4,48,wood,1);
  for(const h of [20,96]){
    box(p,0,h-2,-21,138,4,42,h===20?deep:wood);
    box(p,0,h+2.5,-1,57,5,2,h===20?aqua:walnut,.35);
    box(p,0,h+.08,-18,28,.15,22,h===20?0xbadfc7:0xffd38c);
  }
  box(p,0,9,-22,137,17,40,sage,1);
  box(p,0,11,-1.7,24,2,3,deep,.55);
  box(p,9,58,-38,108,69,4,0xaac6b3);
  box(p,0,54,-26,52,3,28,wood);
  box(p,0,53,-11,52,3,2,walnut);
  for(const x of [-31,31])box(p,x,82,-21,3,127,42,wood);
  for(const side of [-1,1]){
    const mid=side*50;
    for(const y of [60,131]){
      box(p,mid,y-2,-21,36,4,42,wood);
      box(p,mid,y-1,0,36,2,.4,walnut);
    }
    for(const [y,h] of [[20,19],[60,28],[96,24]]){
      for(const i of [-1,1]){
        const x=mid+i*8, z=i*5-17;
        const fill=[0xffde8b,0xe59c68,0x985649,0xe1b570][(i+side+2)/2 + (h===28?1:0)];
        const height=h-3*i;
        cyl(p,x,y+height/2,z,6.5,height,fill);
        cyl(p,x,y+height,z,6.9,2,wood);
        cyl(p,x,y+height*.57,z,6.65,6,ivory);
        box(p,x,y+height*.57,z+6.68,4,1,.24,deep);
      }
    }
  }
  for(const x of [-12,2,15]){
    cyl(p,x,67,-21,4,23,0x486b5f);
    cyl(p,x,78,-21,4,3,deep,2);
    cyl(p,x,81,-21,1.8,4,walnut);
    cyl(p,x,68,-21,4.1,9,ivory);
  }
  for(let i=0;i<5;i++)box(p,-7+i*4,117,-37,3.8,40,6,[sage,deep,0xf8ba66][i%3]);
  arc(g,p,-35,.2,27,20,25,1.5,gold);
}
function cerealBox(g){
  const {box,cyl,ball}=g;
  const p=g.group(g.root);
  box(p,0,15,0,20,30,12,0xef953f,.45);
  box(p,0,24,0,20.18,7,12.1,0xc7552f);
  box(p,0,23,6.13,13,1.5,.2,ivory);
  box(p,0,25.3,6.13,10,1,.2,ivory);
  cyl(p,0,11,6.2,7,.22,0xffda85).rotation.x=swing;
  for(const x of [-3,0,3])ball(p,x,12.35,6.55,1.45,x===0?teal:0xbd5139).scale.z=.25;
  cyl(p,0,9,6.8,3.5,5,white,6).scale.z=.07;
  box(p,0,11.5,6.95,12,1,.6,0x7fa6b7);
  return p;
}
function pantryArm(g,d,attach){
  const {root,box,group,cyl}=g;
  if(d.rig){
    const {origin}=mounting(pantryRig,d);
    const [x,y,z]=origin({y:0},d);
    const base=group(root,x,y,z);
    if(d.rig.base==='post')stand(g,base,0,0,0,y);
    else if(d.rig.base==='rail'){
      const cage=group(base,-x,0,-z);
      frame(g,root,cage,x,2,10,127);
      box(root,x,2,10,18,4,19,teal,1.2);
      stand(g,base,0,0,0,5.5,swing);
    }else{
      base.name='shoulder';
      box(base,0,0,1-z,3,25,2,ink,.4);
      for(const h of [-10,10])cyl(base,0,h,2-z,.8,.9,steel(g)).rotation.x=swing;
      cyl(base,0,0,-3.5,4.3,7,teal).rotation.x=swing;
      cyl(base,0,0,-1.5,4.6,1.2,steel(g)).rotation.x=swing;
    }
    // Mount the head centrally on the front of the tool so either side of
    // the cupboard can carry the robot without crossing through the box.
    const socket=group(root);
    socket.name='socket';
    socket.add(attach);
    attach.position.z=-20;
    box(socket,0,0,-3,7,7,8,teal,.8);
    return s=>{
      base.position.set(...origin(s,d));
      socket.position.set(...pantryRig.tip(s,d));
    };
  }
  const car=group(root);
  car.add(attach);
  const railX=-34,depth=d.travel-18;
  frame(g,root,car,railX,2,depth+7,d.rail+18);
  box(root,railX,2,depth+7,18,4,19,teal,1.2);
  for(const mark of [20,28,96,104]){
    if(mark<=d.rail)box(root,railX,mark+15,depth+11.7,6,.8,.3,gold);
  }
  const arm=box(car,-21,0,0,5,5,1,steel(g));
  box(car,-27,0,depth+7,22,7,9,teal,.7);
  box(attach,-20,0,15,8,7.5,7,teal,.8);
  return (s,z)=>{
    car.position.y=s.y+15;
    attach.position.z=z;
    arm.position.z=(depth+7+z+15)*.5;
    arm.scale.z=Math.max(1,Math.abs(depth+7-z-15)+1);
  };
}
export function pantryScene(g,d){
  const {root,box,cyl,group}=g;
  pantryInterior(g);
  const load=cerealBox(g),attach=group(root),place=pantryArm(g,d,attach);
  let clamp=()=>{};
  if(d.tool==='cup'){
    if(!d.rig)box(attach,-10,0,15,20,5,6,rubber,.7);
    cyl(attach,0,0,11,2.8,5,teal).rotation.x=swing;
    cyl(attach,0,0,7.7,5.5,3,gold,2.9).rotation.x=swing;
    cyl(attach,0,0,6.2,5.6,.4,rubber).rotation.x=swing;
  }else if(d.tool){
    box(attach,d.rig?0:-3,0,14,d.rig?32:36,5,5,ink,.5);
    const fingers=group(attach,0,0,2);
    clamp=movingPads(g,fingers,20,8,22);
  }
  return {span:296,target:[0,72,-6],view:[5.3,3.6,11],update(s){
    const z=pantryDepth(s,d);
    place(s,z);
    clamp(s.held);
    if(s.held>=1)load.position.set(0,s.y,z);
    else load.position.set(0,s.delivered>0||s.held>0&&s.y===20?20:96,-18);
  }};
}

function kitchen(g){
  const {root:p,box,ball,cyl,rod,wood}=g,metal=steel(g);
  box(p,0,-17,-3,165,27,74,deep,1);
  for(const x of [-61,-20,21,62]){
    box(p,x,-17,35,40,27,2,sage,.65);
    box(p,x,-9,37,13,1.3,1.9,0x936038,.45);
  }
  for(const [x,z,w,d] of [[24,-2,120,79],[-76,-2,16,79],[-52,-25,32,33],[-52,31,32,13]]){
    box(p,x,-2.2,z,w,4.4,d,0xf5e8d2);
  }
  box(p,-52,-3.5,8,32,1,33,0x7c9caa);
  cyl(p,-55,-2.9,7,3,.4,rubber);
  for(const x of [-68,-36])box(p,x,0,8,1,1,34,metal,.3);
  for(const z of [-9,24.5])box(p,-52,0,z,33,1,1,metal,.3);
  // The tap is left of centre. The spout ends over the pitcher opening.
  box(p,-39,44,-40,90,90,2,0xccddd2);
  for(let i=0;i<7;i++)box(p,-39,6+i*12,-38.95,90,.42,.3,white);
  for(let i=0;i<7;i++)box(p,-78+i*13,43,-38.92,.35,88,.3,white);
  for(const x of [-61,-23]){
    box(p,x,74,-30,38,34,20,wood,.6);
    box(p,x,74,-19.7,37,33,1,0xe0b684,.6);
    box(p,x,61,-18.9,16,1,1,walnut,.3);
  }
  box(p,0,72,-30,12,38,20,wood,.4);
  box(p,45,45,-39,78,90,2,0xcbe9f1);
  for(const x of [16,33,64,71]){
    cyl(p,x,17,-36.5,1.4,32,soil);
    for(let i=0;i<3;i++){
      const b=ball(p,x+(i-1)*5,22+(i%2)*10,-36,9,[0x629968,0x85ae6a,0xa0bf7a][i]);
      b.scale.set(1.1,1.3,.2);
    }
  }
  cyl(p,58,69,-37,7,.55,0xffdf8d).rotation.x=swing;
  for(const x of [7,45,82])box(p,x,45,-33,3,90,5,white);
  for(const y of [2,55,88])box(p,45,y,-33,78,3,5,white);
  box(p,45,5,-29,79,4,18,wood,.7);
  box(p,53,2.5,14,40,5,39,wood,1);
  cyl(p,49,6,16,13,2,0x98533d,14);
  planter(g,p,49,7,16,42);
  planter(g,p,69,6,5,22);
  const pts=[[-43,0,-12],[-43,32,-12],[-43,36,-9],[-43,37,-4],[-43,37,8],[-43,36,14],[-43,33,16],[-43,30,16]];
  pts.forEach((pt,i)=>{
    if(i)rod(p,pts[i-1],pt,1.55,metal);
    if(i>0&&i<pts.length-1)ball(p,...pt,1.55,metal);
  });
  cyl(p,-43,2,-12,3.3,4,metal);
  cyl(p,-43,30,16,1.85,2,ink);
  cyl(p,-35,3,-12,2,6,metal);
  box(p,-35,6,-10,2,1,6,teal,.35);
  box(p,0,.5,16,24,1,20,0xa0b8bd,.5);
  for(const x of [-4.6,4.6])box(p,x,2.5,16,1.5,3,11,metal,.35);
}
function jug(g){
  const {group,root,cyl,box}=g,metal=steel(g),p=group(root);
  cyl(p,0,0,0,6.5,14,metal,6.3);
  cyl(p,0,7,0,6.6,.6,white);
  cyl(p,0,7.35,0,6,.2,rubber);
  const water=cyl(p,0,7.5,0,5.87,.21,0x48aeda);
  box(p,-9,0,0,1.2,9,1.5,metal,.4);
  for(const y of [-4.5,4.5])box(p,-7.7,y,0,3.8,1.3,1.5,metal,.5);
  cyl(p,6.2,6,0,1.3,2.6,metal,2.9);
  cyl(p,0,-4,0,6.53,1.2,0x8fbec7);
  return {p,water};
}
function articulated(g){
  const {root,box,cyl,group,ball}=g;
  box(root,0,65,-20,13,18,4,ink,.9);
  for(const x of [-5,5])for(const y of [58,72])cyl(root,x,y,-17.75,.65,.45,steel(g)).rotation.x=swing;
  const pivots=[0,1,2].map(i=>{
    const p=group(root),r=i===2?3.6:5;
    ball(p,0,0,0,r,ink);
    cyl(p,0,0,0,r*.89,r*1.74,teal).rotation.x=swing;
    cyl(p,0,0,r*.91,r*.68,.7,rubber).rotation.x=swing;
    cyl(p,0,0,r*.99,r*.42,.45,steel(g)).rotation.x=swing;
    return p;
  });
  const links=[0,1].map(i=>{
    const p=group(root);
    box(p,0,0,0,6,1,6,teal,.45);
    box(p,0,0,3.04,2,.72,.25,aqua);
    for(const n of [-1,1])box(p,0,n*.39,0,6.5,.06,6.5,i?ink:steel(g));
    return p;
  });
  return (s,d)=>{
    // Intersect the upper-arm and forearm spheres in a plane through the
    // wrist. The outward bend keeps the elbow on the room side of the wall.
    const end=wrist(s), [dx,dy,dz]=end.map((v,i)=>v-shoulder[i]);
    const dist=Math.hypot(dx,dy,dz);
    const along=(d.upper*d.upper-d.fore*d.fore+dist*dist)/(2*dist);
    const away=Math.max(0,-s.x/16);
    const bend=[dy*away,dz-dx*away,-dy];
    const rise=Math.sqrt(Math.max(0,d.upper**2-along**2))/Math.hypot(...bend);
    const elbow=[dx,dy,dz].map((v,i)=>shoulder[i]+v*along/dist+bend[i]*rise);
    [shoulder,elbow,end].forEach((point,i)=>pivots[i].position.set(...point));
    g.link(links[0],shoulder,elbow);
    g.link(links[1],elbow,end);
  };
}
export function waterScene(g,d){
  const {root,group,box,cyl}=g;
  kitchen(g);
  let place;
  if(d.rig){
    const [x,y,z]=mounting(waterRig,d).origin({},d);
    if(d.rig.base==='counter')stand(g,root,x,y,z,y);
    else if(d.rig.base==='under')stand(g,root,x,y,z,57-y,Math.PI);
    else stand(g,root,x,y,z,z+20,swing);
  }else place=articulated(g);
  const {p:load,water}=jug(g);
  const flange=group(root);
  if(d.rig){
    const socket=cyl(flange,-7,6,9,3.2,1,teal);
    socket.rotation.x=swing;
    socket.name='socket';
  }
  cyl(flange,-7,6,6.2,3,7,rubber).rotation.x=swing;
  const tip=group(flange);
  if(d.tool==='cradle'){
    box(tip,-7,-1.5,8,2,16,2,gold,.55);
    box(tip,0,-8.1,8,17,2.2,2,gold,.6);
    box(tip,0,-8.1,1,6,2.2,14,gold,.6);
    box(tip,7.5,-5.2,1.5,2,6,15,gold,.55);
    cyl(tip,-7,-7,9,1.1,2,ink).rotation.x=swing;
  }
  if(d.tool==='hook'){
    box(tip,-7,6,5.4,1.3,2,7,gold,.35);
    box(tip,-7,3.8,1.9,1.3,6,1.3,gold,.25);
    box(tip,-7,1,-.1,1.3,1.2,5,gold,.35);
    box(tip,-7,2,-2,1.3,3,1.3,gold,.35);
  }
  const inlet=cyl(root,-43,27,16,.73,6,0x5cb9e8);
  const pour=cyl(root,0,0,0,.75,1,0x4bafdb);
  const wet=cyl(root,49,24.08,16,8.4,.4,0x55341e);
  return {target:[0,32,0],span:252,view:[2.7,4.8,10],update(s){
    place?.(s,d);
    flange.position.set(s.x,s.y,socketDepth(s));
    const turn=-s.tilt*1.1;
    flange.rotation.z=turn;
    load.rotation.z=turn;
    load.position.set(s.x*s.held,11+(s.y-11)*s.held,16);
    water.visible=s.full>.05;
    inlet.visible=s.full>0&&s.full<1&&s.x<0;
    const q=new g.T.Vector3(8.5,7,0).applyAxisAngle(new g.T.Vector3(0,0,1),turn).add(load.position);
    g.link(pour,q.toArray(),[q.x,24,q.z]);
    pour.visible=s.tilt>.5&&s.watered<1&&s.full>0;
    wet.visible=!!s.watered;
  }};
}
