// Both workbenches face +Z. Their surfaces lie at Y=0.
const teal=0x137e79, light=0x28aaa0, dark=0x223445, trim=0x476068, steel=0xc7d3d5;
const yellow=0xffb52e, cream=0xfff4dc, terra=0xc06c45, sage=0x85a89a, leaf=0x78a43e;
const PI=Math.PI;

function bench(g,w,d,z) {
  const {root,wood,box}=g;
  box(root,0,-3.25,z,w-.9,2.5,d-.9,teal,1);
  box(root,0,-1.35,z,w,2.7,d,wood,1.1);
  for(const x of [-1,1])for(const end of [-1,1])
    box(root,x*(w/2-5),-6,z+end*(d/2-5),6,4,6,dark,1);
}

function sprout(g,x,z,accent=false) {
  const {root,group,cyl,ball}=g, plant=group(root,x,0,z);
  cyl(plant,0,3.8,0,3.2,7.5,trim,3.8);
  cyl(plant,0,8.1,0,4.5,1.2,accent?0xf7953e:dark);
  cyl(plant,0,8.72,0,3.9,.15,0x593825);
  cyl(plant,0,10.2,0,.19,3.2,0x648139);
  for(let i=0;i<6;i++) {
    const a=i*2.4, k=i%2?.57:1.16;
    const l=ball(plant,1.4*Math.sin(a),10.2+i*.51,1.4*Math.cos(a),1,[leaf,0x449456,0xb4c64f][i%3]);
    l.scale.set(1.08,2.25,.37);l.rotation.set(k,a,0,'YXZ');
  }
  return plant;
}

function greenhouse(g) {
  const {root,cyl,box,group,mat,plant}=g;
  bench(g,96,72,-9);
  // A low, glazed greenhouse screen leaves the arm visible from behind.
  box(root,0,13,-43,94,25,.75,mat(0xa9d9cf,{transparent:true,opacity:.46}));
  for(const x of [-46,-23,0,23,46])box(root,x,13,-43,1.2,26,1.6,sage);
  box(root,0,26,-43,94,1.4,2,sage,.4);
  for(const side of [-1,1]) {
    box(root,side*34,1,-35,24,2,11,cream,.5);
    plant(root,side*39,2,-35,16);
    plant(root,side*28,2,-35,11);
    // Ground guides show the two rows and three columns without hiding contacts.
    for(let j=1;j<=4;j++)box(root,side*j*4,.05,-4,2,.08,.58,cream);
    box(root,side*26,.05,-4,1.3,.1,1.3,teal,.2);
    for(let j=1;j<=3;j++)box(root,side*26,.05,-4+j*2.6,.6,.08,1.3,cream);
  }
  // Trays have a vacant rear travel lane and flush circular seats under each pot.
  for(const side of [-1,1]) {
    box(root,side*32,.55,12,26,1.1,13,side>0?0xf1d49c:0x536c68,.5);
    for(const x of [26,38]){
      cyl(root,side*x,1.1,12,5.35,.14,x===26?yellow:0xd0ab78);
      cyl(root,side*x,1.19,12,4.79,.1,x===26?0x805635:0x715039);
    }
    sprout(g,side*38,12);
  }
  box(root,0,5.5,3,1.75,11,31,terra,.4);
  box(root,0,10.6,3,1.95,.8,31,0xf09d6a,.3);
  const sign=group(root,0,0,12);
  box(sign,0,14,0,1.6,28,1.5,g.wood,.3);
  box(sign,0,28,0,7,8,1.85,0xe97543,.8);
  box(sign,0,29,.98,.9,3.45,.18,cream,.075);
  cyl(sign,0,25.95,.98,.57,.18,cream).rotation.x=PI/2;
  return sprout(g,-26,12,true);
}

function scaraArm(g,d,solve) {
  const {root,group,box,cyl}=g;
  const mast=group(root,0,0,-29);
  box(mast,0,1,0,16,2,17,dark,.65);
  for(const x of [-6,6])for(const z of [-6.5,6.5])cyl(mast,x,2,z,.7,.75,steel,.7,6);
  box(mast,0,20,0,9,37,10,teal,2.3);
  box(mast,0,32,5,5,.8,.35,0x91edd4,.15);
  for(let j=0;j<4;j++)box(mast,4.49,22+j*1.5,0,.3,.55,5,dark,.15);
  cyl(mast,0,39,0,5.2,3.2,dark);
  // The arm pairs occupy different decks so they can fold over each other.
  const arms=[0,1].map(i=>{
    const a=group(root);
    box(a,d.link/2,0,0,d.link,4.8,6.35,i?steel:teal,1.8);
    box(a,d.link/2,1.98,0,d.link-5,1.05,4.6,i?cream:light,.52);
    for(const x of [0,d.link])cyl(a,x,0,0,3.6,4.9,i?steel:teal);
    cyl(a,0,2.85,0,2.95,1.1,dark);cyl(a,0,3.5,0,1.62,.45,steel);
    return a;
  });
  const slider=group(root);
  cyl(slider,0,0,0,3.15,7,dark);
  cyl(slider,0,3.55,0,2.38,.65,light);
  const spindle=cyl(root,0,0,0,1.34,1,steel);
  const cap=cyl(root,0,0,0,1.36,.72,dark);
  return s=>{
    const elbow=solve(s,d);
    arms[0].position.set(0,43,-29);
    arms[0].rotation.y=-Math.atan2(elbow.z+29,elbow.x);
    arms[1].position.set(elbow.x,37,elbow.z);
    arms[1].rotation.y=-Math.atan2(s.z-elbow.z,s.x-elbow.x);
    slider.position.set(s.x,37,s.z);
    // Telescoping spindle projects above its guide even when the jaws are down.
    const top=44+s.y*.4;
    g.link(spindle,[s.x,s.y+11,s.z],[s.x,top,s.z]);
    cap.position.set(s.x,top,s.z);
  };
}

function potWrist(g,d) {
  const {root,group,box,cyl}=g;
  const wrist=group(root);
  wrist.name='Nursery wrist';
  cyl(wrist,0,11.2,0,2.14,2.4,dark);
  cyl(wrist,0,10.2,0,2.2,.7,light);
  const fingers=[];
  if(d.tool) {
    box(wrist,0,9.7,0,d.gap+8,1.65,3.4,trim,.6);
    for(const sign of [-1,1]){
      const jaw=group(wrist);
      fingers.push({sign,jaw});
      box(jaw,sign*1.05,4.6,0,1.22,10.55,2.55,yellow,.45);
      box(jaw,sign*.56,0,0,1.12,d.tool==='rim'?.84:3,3.5,d.tool==='rim'?yellow:0x87b7a9,.36);
      cyl(jaw,sign*1.05,8.4,1.2,.48,.38,dark,.48,8).rotation.x=PI/2;
    }
  }
  return s=>{
    wrist.position.set(s.x,s.y,s.z);
    for(const {jaw,sign} of fingers)jaw.position.x=sign*(d.gap+5*(1-s.hold))/2;
  };
}

function strawberry(g,x,z,detail=false) {
  const {root,group,cyl,ball}=g, berry=group(root,x,0,z);
  // Taper and rounded shoulders leave the fruit upright on its padded seat.
  cyl(berry,0,2,0,.92,3.7,0xd63335,2.84);
  ball(berry,0,3.72,0,3,0xe74139).scale.y=.78;
  for(let j=0;j<5;j++) {
    const a=j*1.257, l=ball(berry,1.05*Math.sin(a),5.85,1.05*Math.cos(a),1,0x50833d);
    l.scale.set(.52,.23,1.13);l.rotation.y=a;
  }
  if(detail)for(let j=0;j<25;j++){
    const a=j*2.4,y=1+j*.164,r=y<3.2?(.9+y*.53):3*Math.sqrt(1-((y-3.72)/2.34)**2);
    ball(berry,r*Math.cos(a),y,r*Math.sin(a),.116,0xffc774).scale.y=1.7;
  }
  return berry;
}

function packingLine(g) {
  const {root,box,cyl,ball}=g;
  bench(g,84,54,0);
  // The carton and belt surfaces share the same pickup datum.
  box(root,-17,.2,0,28,.35,50,0x587285,.18);
  for(let i=-5;i<=5;i++)box(root,-17,.39,i*4.4,27.9,.09,.28,0x708a99);
  for(const x of [-31,-3])box(root,x,1,0,1,2,51,steel,.35);
  for(const z of [-25,25]) {
    cyl(root,-17,.22,z,1.24,29,trim).rotation.z=PI/2;
    for(const x of [-31,-3])box(root,x,.8,z,1.8,2.6,2.8,dark,.45);
  }
  for(const x of [-27,-25,-23]){
    const l=ball(root,x,.48,17-(x+27)/2,.5,cream);
    l.scale.set(2.7,.13,.75);l.rotation.y=-PI/5;
  }
  const sprig=ball(root,-14,.79,-8,2,leaf);
  sprig.scale.set(.78,.19,1.57);sprig.rotation.y=.65;
  g.rod(root,[-16.5,1.04,-11.4],[-13,1.2,-6.6],.11,0x375f35);
  for(const z of [-16,1])strawberry(g,-23,z);
  box(root,0,5,0,1.1,10,36,0xadc4c8,.4);
  box(root,0,9.57,0,1.38,.86,36,0xe89040,.38);
  box(root,20,.4,0,28,.8,30,0xeaca98,.4);
  for(const x of [6.7,20,33.3])box(root,x,1.8,0,.96,3.4,30,0xe2b778,.44);
  for(const z of [-14.5,0,14.5])box(root,20,1.78,z,26.8,3.4,1,0xe2b778,.44);
  for(const x of [14,26])for(const z of [-8,8]){
    const empty=x===14 && z===-8;
    cyl(root,x,.84,z,5.4,.18,empty?yellow:0xdbab6c);
    cyl(root,x,.94,z,4.08,.1,0x996237);
    if(!empty) strawberry(g,x,z);
  }
  return strawberry(g,-14,8,true);
}

function deltaFrame(g) {
  const {root,box,cyl}=g;
  // A rear gantry supports a cantilevered fixed triangle, leaving the face clear.
  for(const x of [-37,37]){
    box(root,x,1,-19,8,2,9,trim,.45);
    box(root,x,37,-19,4.5,73,5,steel,.45);
    box(root,x,37,-16.49,1.6,69,.18,trim,.08);
    box(root,x,71,-19,5.3,5.5,5.6,teal,.4);
    for(const dx of [-2.9,2.9])cyl(root,x+dx,2,-16,.54,.72,dark,.54,6);
  }
  box(root,0,72,-19,75,4,4.6,steel,.6);
  box(root,0,72,-8,7.5,4.1,26,teal,.7);
  cyl(root,0,68,0,4,6,trim);
  cyl(root,0,63.4,0,19,4,teal,19,3);
  cyl(root,0,65.6,0,18.1,.65,light,18.1,3);
  for(const x of [-10,10])cyl(root,x,66,-5.7,.75,.6,dark,.75,6);
}

function deltaArm(g,d,solve) {
  const {root,cyl,ball,rod,link}=g;
  deltaFrame(g);
  const point=(a,t,m)=>a.map((x,i)=>x+t[i]*m);
  const chain=solve({x:0,y:26,z:0},d).map(({shoulder,tangent})=>{
    rod(root,point(shoulder,tangent,-2.5),point(shoulder,tangent,2.5),2.15,dark);
    const paired=[-1,1].map(sign=>({
      sign,carbon:cyl(root,0,0,0,.44,1,dark),
      socket:ball(root,0,0,0,.89,steel),
      collar:cyl(root,0,0,0,.63,1,steel),
    }));
    return {paired,upper:cyl(root,0,0,0,1.9,1,teal,2.13),joint:cyl(root,0,0,0,1.37,1,trim)};
  });
  return s=>{
    solve(s,d).forEach(({shoulder,elbow,wrist,tangent},i)=>{
      const rig=chain[i];
      link(rig.upper,shoulder,elbow);
      link(rig.joint,point(elbow,tangent,-2.22),point(elbow,tangent,2.22));
      for(const {sign,carbon,socket,collar} of rig.paired){
        const p=point(elbow,tangent,sign*1.65),q=point(wrist,tangent,sign*1.65);
        link(carbon,p,q);socket.position.set(...q);
        link(collar,p,p.map((x,j)=>x+(q[j]-x)*.09));
      }
    });
  };
}

function berryWrist(g,d) {
  const {root,group,cyl,box}=g;
  const hub=group(root);
  hub.name='Nursery wrist';
  cyl(hub,0,7,0,3.84,1.35,dark);
  cyl(hub,0,7.7,0,3.45,.5,steel);
  cyl(hub,0,5.58,0,2.16,1.86,trim);
  cyl(hub,0,4.93,0,2.21,.55,light);
  const fingers=[];
  if(d.tool==='soft') {
    cyl(hub,0,4.6,0,d.width*.5+1.15,1.12,yellow);
    for(let i=0;i<3;i++) {
      const finger=group(hub);
      finger.rotation.y=i*PI*2/3;
      box(finger,0,4.78,d.width*.5+1,1.89,.95,4.3,trim,.34);
      const slide=group(finger);
      box(slide,0,2,0,1.84,5.75,1.21,yellow,.52);
      box(slide,0,0,-.57,1.75,2.47,.8,0xefa22d,.32);
      fingers.push(slide);
    }
  } else if(d.tool==='vacuum') {
    const r=d.width/2;
    cyl(hub,0,3.36,0,.87,2.7,steel);
    cyl(hub,0,1.2,0,r,2.4,yellow,.8);
    cyl(hub,0,0,0,r,.37,trim);
    cyl(hub,0,1.23,0,r*.79,.46,0xd79931);
  }
  return s=>{
    hub.position.set(s.x,s.y,s.z);
    for(const finger of fingers)finger.position.z=d.width/2+.97+1.46*(1-s.hold);
  };
}

// A bench post, or a pair of rear posts carrying a cantilevered crossbeam.
// Only the rail's saddle moves. Its underside is the arm's first pivot.
function customBase(g,d,m) {
  const {root,group,box,cyl,rod}=g;
  const base=m.rig.bases.find(b=>b.id===d.rig.base);
  const mount=base.mounts.find(p=>p.id===d.rig.mount);
  const [x,y,z]=mount.origin({x:0},d);
  const post=(px,pz,h)=>{
    const p=group(root,px,0,pz);
    box(p,0,.85,0,9,1.7,9,trim,.5);
    for(const dx of [-3.4,3.4])for(const dz of [-3.4,3.4])
      cyl(p,dx,1.8,dz,.52,.6,steel,.52,6);
    box(p,0,h/2,0,5.2,h,5.2,steel,.65);
    box(p,0,h/2,2.6,1.9,h-5,.2,trim,.08);
    box(p,0,3.8,0,6,4.3,6,teal,.5);
  };
  if(base.id==='pedestal') {
    post(x,z,y-3);
    box(root,x,y-6,z,7,7,7,teal,1);
    cyl(root,x,y-1.4,z,3.4,2.8,dark);
    cyl(root,x,y-1.9,z,3.48,.6,yellow);
    return ()=>{};
  }
  const pot=m.id==='pots',span=pot?43:37,rear=pot?-22:-20;
  const h=y+10,sliding=base.id==='rail';
  for(const side of [-span,span]) {
    post(side,rear,h);
    box(root,side,h,(rear+z)/2,5.4,4.5,z-rear+5.4,steel,.55);
    box(root,side,h,rear,6.1,5.1,6.1,teal,.65);
    rod(root,[side,h-13,rear],[side,h-2,z-3],1.24,teal);
  }
  box(root,0,h,z,2*span,4.5,5.4,sliding?trim:teal,.55);
  if(sliding) {
    box(root,0,h,z+2.75,2*span-5,.75,.3,steel,.12);
    for(const side of [-1,1])box(root,side*(span-4),h,z,1.1,5.6,6,yellow,.25);
  }
  const saddle=group(root,x,y,z);
  saddle.name='Beam saddle';
  box(saddle,0,9.2,0,10,7.4,7.6,sliding?teal:trim,.8);
  box(saddle,0,9.2,3.8,5,1.2,.25,sliding?yellow:light,.12);
  cyl(saddle,0,3.5,0,2.45,4.5,steel);
  cyl(saddle,0,1,0,3.2,2,dark);
  return s=>saddle.position.set(...mount.origin(s,d));
}

export function nurseryScene(g,d,m,solutions) {
  const pot=m.id==='pots', load=pot?greenhouse(g):packingLine(g);
  load.name='Nursery load';
  const draw=d.rig?customBase(g,d,m):pot?scaraArm(g,d,solutions.scara):deltaArm(g,d,solutions.chains);
  const wrist=pot?potWrist(g,d):berryWrist(g,d);
  const finish=pot?m.front:m.back;
  return {
    target:pot?[0,22,-6]:[0,32,0],
    span:pot?(d.rig?168:139):157, view:pot?[3.5,7.2,12]:[3.7,5.6,13],
    update(s) {
      draw(s);
      wrist(s);
      // At either hand-off, interpolating the grip must not move the load.
      const atStart=1-s.hold-s.placed;
      load.position.set(-m.pitch*atStart+s.x*s.hold+m.pitch*s.placed,
        (s.y-m.level(d))*s.hold,m.front*atStart+s.z*s.hold+finish*s.placed);
    }
  };
}
