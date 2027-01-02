import { beds, laneY, laneCount, cutter, obstacles, path } from './outdoor-layout.mjs';
import { gardenRig, paneRig, lawnRig, selectedMount, padShift, deckHeight } from './outdoor-rig.mjs';

const teal=0x127c78, sea=0x32aaa1, iron=0x23384a, silver=0xc8d4d6, gold=0xffb52e;
const cream=0xfff5dd, moss=0x648749, leaf=0x91b638, bark=0x95613c;
const PI=Math.PI, half=PI/2, tau=PI*2;

// Modest, deterministic vegetation keeps the desktop and software views alike.
function rosette(g,parent,x,y,z,size,colors){
  for(let i=0;i<7;i++){
    const a=i*2.4,r=i<5?.42:.16;
    const m=g.ball(parent,x+size*r*Math.sin(a),y+size*(i<5?.34:.54),z+size*r*Math.cos(a),size,colors[i%colors.length]);
    m.scale.set(.26,.5,.14);m.rotation.set(i<5?.94:.27,a,0,'YXZ');
  }
}

function flower(g,parent,x,y,z,r,tint){
  const head=g.group(parent,x,y,z);
  head.rotation.x=PI/4;
  for(let i=0;i<7;i++){
    const a=i*tau/7;
    const petal=g.ball(head,.5*r*Math.cos(a),0,.5*r*Math.sin(a),r,tint);
    petal.scale.set(.55,.12,.28);
    petal.rotation.y=-a;
  }
  g.cyl(head,0,.12*r,0,.37*r,.21*r,0xf79720,.32*r);
  return head;
}
function cable(g,parent,points,r,c){
  const curve=new g.T.CatmullRomCurve3(points.map(p=>new g.T.Vector3(...p)));
  const line=new g.T.Mesh(new g.T.TubeGeometry(curve,24,r,8),g.mat(c));
  line.castShadow=true;
  parent.add(line);
  return line;
}
function lamp(g,p,x,y,z,w=4){
  const obj=g.box(p,x,y,z,w,1.1,.7,0xd4e49a,.3);
  const on=g.mat(0xabffe1,{emissive:0x16785d}),off=g.mat(0xffc34a);
  return flag=>{obj.material=flag?on:off};
}
function floorMark(g,parent,x,y,z,w,d){
  for(const side of [-1,1]){
    g.box(parent,x+side*w/2,y,z,.93,.25,d+.85,gold);
    g.box(parent,x,y,z+side*d/2,w,.25,.93,gold);
  }
}

function gardenBridge(g,d,base){
  const {root,group,box,rod}=g;
  // Both uprights ride on the same moving crossbeam; the tool face stays on the row.
  const bridge=group(root), H=d.height;
  for(const sign of [-1,1]){
    const x=sign*70;
    box(bridge,x,10,-4,10,7,14,teal,1.35);
    box(bridge,x,(H+10)/2,-6,6,H-10,7,teal,.8);
    box(bridge,x,(H+10)/2,-2.3,2.5,H-11,.4,sea);
    box(bridge,x,H,-6,10,10,11,teal,1.25);
    for(const y of [10,H])rod(bridge,[x,y,-3],[x,y,y===10?3.5:0],1.5,silver);
  }
  box(bridge,0,H,-6,135,7,6,silver,.55);
  box(bridge,0,H,-2.9,134,1,.35,iron);
  box(bridge,0,H+3.7,-6,134,.45,1.8,0x637785);
  // Amber station marks on the rails double as a ruler in the overhead view.
  for(const x of [-54,0,54])box(bridge,x,H+3.9,-6,1.7,.5,6,gold);
  for(const z of [-34,0,34])box(base,-70,7,z-4,5,.65,2,gold);
  const head=group(bridge,0,H,0);
  box(head,0,0,-4.5,17,14,16,teal,2.1);
  box(head,0,7,-4.5,13,1.6,13,sea,.65);
  for(const x of [-5,5])box(head,x,0,3.5,1,8,.9,silver,.15);
  const indicator=lamp(g,head,0,1,3.6,6);
  const stalk=box(bridge,0,0,0,4.7,1,4.5,silver);
  const inner=box(bridge,0,0,0,3.4,1,3.4,0x8ea6aa);
  return s=>{
    bridge.position.z=s.z;head.position.x=s.x;
    const extended=H-s.y-10;
    stalk.position.set(s.x,H-extended*.3,0);stalk.scale.y=.6*extended;
    inner.position.set(s.x,H-extended*.7,0);inner.scale.y=.6*extended;
    indicator(s.locked<.5);
  };
}

function gardenBase(g,d){
  const {root,group,box,cyl}=g, mount=selectedMount(gardenRig,d);
  const shoulder=group(root), sliding=d.rig.base==='rail', overhead=d.rig.base==='frame';
  if(overhead){
    for(const k of [-1,1]){
      box(root,k*74,6,0,9,4,16,iron,.7);
      box(root,k*74,40,0,6,66,7,teal,.8);
      box(root,k*74,39,3.5,2,59,.5,sea);
      box(root,k*74,72,0,9,7,10,iron,1);
    }
    box(root,0,72,0,148,6,7,silver,.6);
    box(root,0,72,3.5,146,1,.5,iron);
    box(shoulder,0,6,0,15,9,12,teal,1);
    cyl(shoulder,0,1.5,0,5,2,gold);
  }else{
    if(sliding){
      const z=mount.origin({x:0},d)[2];
      box(root,0,6,z,146,3,6,silver,.6);
      for(const x of [-71,71])box(root,x,7,z,4,5,8,iron,.5);
      for(const x of [-54,0,54])box(root,x,7.5,z,2,.5,6,gold);
    }
    const foot=sliding?-23:-26;
    box(shoulder,0,foot,0,13,4,12,iron,.8);
    for(const x of [-5,5])for(const z of [-4,4])cyl(shoulder,x,foot+2,z,.8,1,silver);
    cyl(shoulder,0,foot/2,0,4,-foot,teal,3.4);
    cyl(shoulder,0,-4,0,5,5,sea);
    cyl(shoulder,0,-1.5,0,4.5,1.5,gold);
  }
  return s=>shoulder.position.set(...mount.origin(s,d));
}

export function gardenView(g,d){
  const {root,group,wood,box,cyl,rod,ball}=g;
  const base=group(root);
  box(base,0,-12,0,151,4,107,0x986340,1.4);
  box(base,0,-5.1,0,144,10.2,100,0x805337,.4);
  // The collection tray has an amber rim and dark interior.
  const soil=0x815738;
  for(const side of [-1,1]){
    box(base,0,-3,side*51,152,15,3.7,wood,.7);
    box(base,side*74,-3,0,4,15,99,wood,.7);
    for(const x of [-70,70])box(base,x,-5,side*52,5,19,4,0xb4875a,.4);
    if(!d.rig){
      box(base,side*70,5.1,0,5,3.1,99,silver,.3);
      box(base,side*70,6.7,0,1.5,.3,98,iron);
      for(const z of [-45,45])box(base,side*70,7.4,z,5,1.6,4,iron,.3);
    }
  }
  for(let k=0;k<24;k++){
    const x=((k*41)%133)-66,z=((k*17+32)%94)-47;
    if(x>38 && z>18)continue;
    const crumb=ball(base,x,.13,z,1.1,k%3?0xa87a52:soil);
    crumb.scale.set(1,.38,.65);
  }
  for(const [x,z,h,r,name] of beds)if(name==='lettuce')rosette(g,base,x,0,z,h,[moss,0x6f9d39,0x52984c,leaf]);
  cable(g,base,[[-54,0,-10],[-54,18,-10],[-54,26,-6],[-54,27.5,0],[-54,26,6],[-54,18,10],[-54,0,10]],1.5,0x2185d1);
  for(const z of [-10,10])cyl(base,-54,5,z,2.2,4,iron);
  const well=group(base,54,0,34);
  box(well,0,.2,0,26,.4,26,0x244039);
  for(const k of [-1,1]){
    box(well,0,2.5,13*k,28,5,2,0x508571,.5);
    box(well,13*k,2.5,0,2,5,26,0x508571,.5);
  }
  floorMark(g,well,0,5.1,0,26,26);
  // The crown is at the tool contact point, the taproot extends 14 cm below.
  const plant=group(root);
  rosette(g,plant,0,-1,0,9,[0x9fc329,0x65932f,0x66a536]);
  cyl(plant,0,-7,0,.36,14,0xe0b783,1.5);
  cyl(plant,0,1,0,3,3,0x839437,1.8);
  rod(plant,[0,1,0],[5,15,4],.55,moss);
  flower(g,plant,5,15,4,5.8,0xffdc24);
  const moveBase=d.rig?gardenBase(g,d):gardenBridge(g,d,base);
  const tip=group(root);
  box(tip,0,11,0,8,4,6,iron,.7);
  const fingers=[];
  if(d.tool){
    box(tip,0,8.5,0,d.gap+5,3,6,gold,.5);
    for(const side of [-1,1]){
      const f=group(tip);
      if(d.tool==='jaws'){
        box(f,0,4,0,2,8,4,gold,.5);
        box(f,-side*.42,.45,0,2.84,1.3,4,iron,.3);
      } else {
        cyl(f,0,4.2,0,.8,7,silver,1.05);
        cyl(f,0,.45,0,.1,1.5,iron,.8);
        box(f,0,7,0,2.7,2,4,gold,.45);
      }
      rod(f,[0,7,1],[0,7,2.6],.7,iron);
      fingers.push([f,side]);
    }
  }
  return {span:225,target:[0,24,0],view:[3.6,6,10],update(s){
    moveBase(s);
    tip.position.set(s.x,s.y,s.z);
    for(const [f,k] of fingers){
      const x0=d.gap/2+(d.tool==='jaws'?1.8:.8);
      f.position.x=k*(x0*(1-s.held)+s.held*(d.tool==='jaws'?3.3:2.4));
      if(d.tool==='fork')f.rotation.x=.44*s.held;
    }
    plant.position.set(s.wx,s.wy,s.wz);
    // The crown stays above the flush tub floor as the weed settles into the tray.
    plant.rotation.z=-.8*s.delivered;
  }};
}

function paneBase(g,d,rover,pad){
  const {root,group,box,cyl,rod}=g, mount=selectedMount(paneRig,d);
  const shoulder=group(root), rail=d.rig.base==='rail';
  if(rail){
    const x=mount.origin({y:0},d)[0];
    // Offset the running track far enough out to pass over the left latch.
    for(const y of [1,111]){
      box(root,x,y,5,7,7,9,iron,.6);
      box(root,x,y,10,8,4,6,gold,.6);
    }
    box(root,x,56,10,5,108,4,silver,.6);
    box(root,x,56,12,1,104,.5,iron);
  }
  const foot=rail?-11:-19;
  box(shoulder,0,0,foot,9,14,5,teal,1);
  for(const x of [-3,3])for(const y of [-5,5])
    cyl(shoulder,x,y,foot+2.5,.78,.9,silver).rotation.x=half;
  rod(shoulder,[0,0,foot],[0,0,-2],3.1,sea);
  cyl(shoulder,0,0,-2,4,2,gold).rotation.x=half;
  // The suction head slides under the safety eye as the edge tool offsets.
  box(pad,0,0,5.7,8,16,5.5,teal,1);
  for(const [r,z,c] of [[3.9,8.5,silver],[3,9.4,iron]])
    cyl(pad,0,0,z,r,1,c).rotation.x=half;
  box(rover,0,7,7,d.tool==='edge'?16:6,2,2,silver,.35);
  rod(rover,[0,7,7],[0,8,7],1.4,gold);
  const indicator=lamp(g,pad,0,-6,8.6,4);
  return s=>{
    shoulder.position.set(...mount.origin(s,d));
    indicator(s.wiping>.5);
  };
}

function climberBody(g,rover){
  const {box,cyl}=g;
  box(rover,0,0,4.5,19,18,4,iron,2);
  for(const k of [-1,1]){
    box(rover,k*9,0,5.5,2.2,14,5.8,iron,1);
    for(let i=-5;i<=5;i+=2)box(rover,k*9,i,8.3,2.1,.7,1,0x4a6070,.2);
  }
  box(rover,0,0,7.5,17,18,5.5,teal,2);
  box(rover,0,0,9.2,15,16,2.8,sea,1.4);
  for(const [r,z,c] of [[5.1,10.6,silver],[4.6,10.95,iron]]){
    cyl(rover,0,.45,z,r,.65,c).rotation.x=half;
  }
  for(let i=0;i<9;i++){
    const fin=box(rover,0,.45,11.45,7.9,.25,.5,0x586a70,.08);
    fin.rotation.z=PI*i/9;
  }
  cyl(rover,0,.45,11.9,1.4,.7,silver).rotation.x=half;
  const indicator=lamp(g,rover,0,-6,10.8,6);
  return s=>indicator(s.wiping>.5);
}

export function paneView(g,d){
  const {root,box,cyl,ball,group,rod,link}=g;
  // A cutaway of the facade. The 100 × 112 cm target is inset from the latch and divider.
  box(root,10,53,-12,177,143,10,0x96b4aa,2);
  for(let n=0;n<15;n++)box(root,10,n*9-10,-6.7,176,8.8,1.4,n%2?0x9fc5b8:0xa7c8b7,.36);
  box(root,12,56,-4.5,151,124,5,cream,.8);
  box(root,0,56,-2,116,114,3,0x7399a6);
  box(root,72,56,-2,21,114,3,0x87babe);
  for(const x of [-60,59,85])box(root,x,56,0,4,122,5,cream,.7);
  for(const y of [-2,114])box(root,12,y,0,150,4,5,cream,.5);
  box(root,5,-6,2,176,6,28,g.wood,.7);
  for(const y of [29,78])box(root,71.5,y,-.1,22,1,2,0xcce4df);
  box(root,-58,56,2,6,8,5,0x92583f,1.1);
  box(root,-56.5,56,5,3,6,2,gold,.5);
  // Pale frosted patches darken to blue glass as each horizontal sweep progresses.
  const rows=[];
  const fresh=g.mat(0x4399a3,{roughness:.24});
  box(root,0,56,-.2,100,112,.4,0xc7d9d2);
  for(let i=0;i<laneCount(d);i++){
    const y=laneY(d,i);
    rows.push(box(root,0,y,.24+i*.065,100,d.size,.08,fresh));
    box(root,53,y,.5,4,.75,.25,0xf9fbef);
  }
  // Water beads on the unwiped side of the glass, culled as the pad passes.
  const beads=[];
  for(let n=0;n<46;n++){
    const x=(n*43%94)-47,y=4+((n*19+n*n*3)%104);
    const drop=ball(root,x,y,.3,.42+(n%3)*.17,0xf5fffc);
    drop.scale.set(1,1.4,.45);drop.castShadow=false;
    beads.push(drop);
  }
  for(let n=0;n<3;n++){
    const x=68+n*5, streak=box(root,x,56+10*n,.2,1.8,17,1,0xb9dce1);
    streak.rotation.z=-.46;
  }
  box(root,-55,6,1,1.8,12,1,gold,.2);
  box(root,-49,-1,3,13,1.8,1,gold,.2);
  g.plant(root,74,-3.1,8,26);
  g.plant(root,-73,-3.1,8,18);
  // The wiping head stays flat against the glass for both mounting systems.
  const rover=group(root), padMount=group(rover);
  if(d.tool){
    const wide=d.tool==='wide',head=wide?d.size:8;
    box(padMount,0,0,1.55,head,d.size,1.55,cream,.75);
    box(padMount,0,0,2.7,head,d.size,1.5,gold,.75);
    if(!wide)for(const k of [-1,1])box(padMount,k*3,0,3.4,2,d.size-1,.9,cream,.3);
  }
  const moveBase=d.rig?paneBase(g,d,rover,padMount):climberBody(g,rover);
  box(root,-40,116,4,7,5,5,iron,.75);
  rod(root,[-40,116,4],[-40,116,10],1.45,silver);
  const tether=Array.from({length:13},()=>rod(root,[0,0,0],[0,1,0],.58,iron));
  return {span:230,target:[8,56,0],view:[1.3,1.5,10],update(s){
    rover.position.set(s.x,s.y,0);moveBase(s);
    // The narrow wiping head slides to the outside edge on each side.
    padMount.position.x=padShift(s,d);
    // The safety line routes through a spring reel above the glass. Render a
    // restrained curve, including the tighter bend just below the anchor.
    const sq=Math.hypot(s.x+40,s.y-116);
    const slack=Math.min(9,Math.max(0,(d.cord-sq)*.24));
    let a=[-40,116,10];
    tether.forEach((part,i)=>{
      const t=(i+1)/tether.length;
      const b=[-40+(s.x+40)*t-slack*Math.sin(t*PI),116+(s.y+8-116)*t,10-t*3];
      link(part,a,b);a=b;
    });
    rows.forEach((m,i)=>{
      const v=s['row'+i],f=Math.abs(v);
      m.visible=f>.001;m.scale.x=Math.max(.0001,f);
      m.position.x=-Math.sign(v)*50*(1-f);
    });
    for(const drop of beads){
      drop.visible=!rows.some(m=>m.visible&&Math.abs(drop.position.y-m.position.y)<=d.size/2&&Math.abs(drop.position.x-m.position.x)<=50*m.scale.x);
    }
  }};
}

function orchard(g){
  const {root,box,cyl,rod,ball}=g;
  // The eight green strips are modelled across the full cutter width, in cm.
  box(root,-16,-7,0,318,14,249,0xa27a50,6);
  box(root,-16,-.4,0,317,4,248,0x649650,2);
  for(let i=0;i<20;i++){
    const x=i*16-168;
    box(root,x,1,0,15.96,2,244,i%2 ? 0x82b35b:0x78aa56,.6);
  }
  const [tree,[bx,bz,br],[fx,fz,fr]]=obstacles;
  // Island round the trunk matches the no-go radius in the collision model.
  cyl(root,0,2.3,0,tree[2],1.2,0x936642);
  cyl(root,0,3,0,tree[2]-1,.6,0xc08b5b);
  cyl(root,0,26,0,8,48,bark,4,10);
  for(let i=0;i<4;i++){
    const a=i*half+.35,x=Math.cos(a),z=Math.sin(a);
    rod(root,[0,24,0],[x*13,47,z*13],2.4,bark);
    rod(root,[0,6,0],[x*15,3,z*15],2.6,bark);
    const crown=ball(root,x*10,48+i%2*3,z*10,14,[moss,leaf,0x4d8c44,0x88ab42][i]);
    crown.scale.set(1.04,1.15,1.02);
    ball(root,x*21.5,42+i*3,z*21.5,3.3,0xe05e39);
  }
  ball(root,0,60,0,14,0x97be4f);
  // Keep-out objects are shown at the same centres as their collision circles.
  ball(root,bx,br+2,bz,br,0xe54b3a);
  cyl(root,bx,br+2,bz,br+.06,2.2,cream);
  cyl(root,fx,5,fz,fr,7,g.wood);
  cyl(root,fx,8.5,fz,fr-2,2,0x774930);
  rosette(g,root,fx,8.5,fz,12,[moss,leaf]);
  for(const [x,z,h,c] of [[0,-6,26,cream],[-6,3,21,0xffbb55],[6,3,24,cream]]){
    rod(root,[fx+x,10,fz+z],[fx+x,h,fz+z],.72,moss);
    flower(g,root,fx+x,h,fz+z,5,c);
  }
  // Low timber boundary and a corner for the charger.
  for(const z of [-118,118])box(root,-16,6,z,318,9,3.5,g.wood,1);
  for(const x of [-173,141])box(root,x,6,0,4,9,234,g.wood,1);
  for(const x of [-172,140])for(const z of [-118,118])box(root,x,9,z,7,15,7,0xb58659,.9);
  for(let i=0;i<5;i++){
    const z=4+i*23;
    box(root,-135,2.1,z,56,1.6,21,i%2?0xe7d7c0:0xede4ce,.6);
  }
  g.plant(root,-148,3,82,28);
  g.plant(root,-135,3,94,18);
}

function lawnBase(g,d,rover,deck){
  const {group,box,cyl,rod,mat}=g, W=d.width, tracks=d.rig.base==='tracks';
  // Evaluate once in the drive frame. The parent supplies travel and yaw.
  const [x,y,z]=selectedMount(lawnRig,d).origin({x:0,z:0,yaw:0},d);
  const wheels=[];
  for(const k of [-1,1]){
    const side=k*W*.36;
    if(tracks)box(rover,0,8,side,W*.74,15,W*.22,iron,6);
    for(const u of tracks?[-.24,0,.24]:[-.24,.24]){
      const wheel=group(rover,u*W,7.5,side);
      const r=tracks?5.4:7.2;
      cyl(wheel,0,0,0,r,W*.23,iron).rotation.x=half;
      cyl(wheel,0,0,k*W*.12,r*.65,1.2,silver).rotation.x=half;
      box(wheel,0,0,k*(W*.12+.7),1.7,r,.85,iron,.3);
      wheels.push({wheel,k,r});
    }
    box(rover,0,16,side,W*.76,5,W*.23,teal,1.6);
    box(rover,0,18.5,side,W*.65,1.5,W*.2,sea,.6);
    box(rover,k*W*.28,16,0,5,4,W*.73,iron,.65);
  }
  // The centre stays open so that the tool can lift clear of the grass.
  cyl(rover,x,(16+y-2)/2,z,3.6,y-18,teal,2.9);
  cyl(rover,x,y-3,z,4.2,1.8,gold);
  cyl(deck,0,2,0,5.4,3,iron);
  cyl(deck,0,3.5,0,4,1,silver);
  box(rover,W*.28+2.5,16,0,2,3.5,W*.4,mat(0xfcfffc,{emissive:0xb4eaed}),.71);
  for(const k of [-1,1])rod(rover,[W*.15,20,W*.36+k*3],[W*.29,20,W*.36],1,cream);
  return s=>{
    for(const {wheel,k,r} of wheels)wheel.rotation.z=(-s.travel+k*s.yaw*half*.36*W)/r;
  };
}

function mowerBody(g,rover,W){
  const {group,box,cyl,rod,mat}=g;
  const tyres=[];
  for(const sign of [-1,1]){
    const wheel=group(rover,-W*.12,8.5,sign*W*.416);
    tyres.push(wheel);
    cyl(wheel,0,0,0,8,6,iron).rotation.x=half;
    cyl(wheel,0,0,sign*3.2,5,1,silver).rotation.x=half;
    box(wheel,0,0,sign*3.8,2.5,8,.7,iron,.35);
  }
  cyl(rover,0,12,0,W*.41,8,iron,W*.43,32);
  cyl(rover,0,16,0,W*.43,3,teal,W*.4,32);
  cyl(rover,0,18.1,0,W*.4,1.3,sea,W*.37,32);
  box(rover,-W*.05,19,0,W*.42,3.5,W*.44,teal,1.6);
  for(const k of [-1,0,1])box(rover,-W*.1+k*3,20.9,0,1,.4,W*.25,iron);
  const light=lamp(g,rover,-W*.24,19,.2,5);
  box(rover,W*.38,15,0,5,8,W*.38,iron,1.5);
  box(rover,W*.38+2.5,16,0,1.5,3.2,W*.32,mat(0xfcfffc,{emissive:0xb4eaed}),.71);
  // A directional chevron stays readable even with the top camera selected.
  for(const k of [-1,1])rod(rover,[W*.205,20,k*5],[W*.34,20,0],1.25,cream);
  return s=>{
    light(s.cut>.5);
    for(const [i,m] of tyres.entries())m.rotation.z=-s.travel/8+(i?1:-1)*s.yaw*half*.416*W/8;
  };
}

export function lawnView(g,d){
  const {T,root,mat,group,cyl,box,rod}=g;
  orchard(g);
  const base=group(root,0,2,0), bay=group(base,-130,0,-65);
  box(bay,0,.2,0,74,1,82,0x51646b,2);
  floorMark(g,bay,0,.8,0,65,76);
  box(bay,-34,14.5,0,10,29,63,teal,3);
  box(bay,-28,9,0,5,14,33,iron,2);
  for(const z of [-8,8])box(bay,-25.2,9,z,1.5,8,4,gold,.55);
  const charger=lamp(g,bay,-28.5,23,0,14);
  const strips=[],ends=[];
  path.forEach(([x,z],i)=>{
    const [x2,z2]=path[(i+1)%8],strip=group(base,(x+x2)/2,0,(z+z2)/2);
    strip.rotation.y=-Math.atan2(z2-z,x2-x);
    box(strip,0,.12,0,65,.24,54,0xb8cd73);
    cyl(base,x,.11,z,27,.21,0xb8cd73,27,32);
    for(const side of [-1,1])box(strip,0,.34,side*27,64,.18,1.1,0xeef2af);
    for(const t of [-24,-12,0,12,24])box(strip,t,.37,0,6,.2,1.3,cream);
    const mown=box(strip,0,.56,0,65,.13,Math.min(54,cutter(d)),0x368263);
    strips.push(mown);
    const radius=Math.min(27,cutter(d)*.5);
    ends.push(cyl(base,x,.53,z,radius,.12,0x368263,radius,32));
    cyl(base,x,.79,z,3,.22,gold);
  });
  const rover=group(base);
  const W=d.width,R=cutter(d)/2;
  const ring=new T.Mesh(new T.RingGeometry(R+d.buffer-.68,R+d.buffer+.68,56),mat(0x184e59,{side:T.DoubleSide}));
  ring.rotation.x=-half;ring.position.y=1.25;rover.add(ring);
  const deck=group(rover);
  if(d.tool){
    cyl(deck,0,0,0,R,3.7,gold,R,36);
    cyl(deck,0,-1.85,0,R,.82,iron,R,36);
    cyl(deck,0,1.85,0,R-1,1.1,0xffd068,R-2,36);
    if(!d.rig)for(const side of [-1,1])box(deck,0,2.9,side*W*.25,13,7,3,iron,.55);
  }
  const moveBase=d.rig?lawnBase(g,d,rover,deck):mowerBody(g,rover,W);
  return {span:388,target:[-16,9,0],view:[1.2,14,8.6],update(s){
    rover.position.set(s.x,0,s.z);rover.rotation.y=-s.yaw*half;
    deck.position.y=deckHeight(s);
    moveBase(s);charger(s.locked>.5);
    strips.forEach((m,i)=>{
      const v=s['strip'+i],f=Math.abs(v);
      m.visible=f>.001;m.scale.x=Math.max(.0001,f);
      m.position.x=-Math.sign(v)*32.5*(1-f);
      const prev=s['strip'+((i+7)%8)];
      ends[i].visible=v>.001||v<=-.999||prev<-.001||prev>=.999;
    });
  }};
}
