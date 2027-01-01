import * as THREE from '../vendor/three.module.js';

export const GRIPPER_TYPE='universal-gripper';
export const GRIPPER={openGap:44,closedGap:6,fingerLength:38,fingerHeight:14,fingerWidth:4,centre:[0,34,0]};
// Measured from the wrist, in scene centimetres. Preserve the original tool ID
// and dimensions so earlier projects retain their recorded contact geometry.
export const END_EFFECTORS=[
 {id:GRIPPER_TYPE,kind:'jaws',name:'Parallel gripper',...GRIPPER,reach:52,
  sizeLabel:'44 cm opening · 38 cm fingers',hint:'Fits broad objects. Leave space for both fingers.'},
 {id:'long-gripper',kind:'jaws',name:'Long gripper',...GRIPPER,openGap:30,fingerLength:50,centre:[0,40,0],reach:64,
  sizeLabel:'30 cm opening · 50 cm fingers',hint:'Reaches farther into tight spaces. Aim across the narrow side.'},
 {id:'suction-cup',kind:'suction',name:'Suction cup',openGap:0,closedGap:0,fingerLength:0,centre:[0,34,0],reach:34,radius:7,
  sizeLabel:'14 cm pad · 34 cm reach',hint:'Press flat against a solid face. Avoid openings and curved pots.'}
];
const byId=new Map(END_EFFECTORS.map(profile=>[profile.id,profile]));
export const toolProfile=design=>byId.get(typeof design==='string'?design:design?.tool)??END_EFFECTORS[0];
// Classroom grip assistance, in scene centimetres. It still requires the
// object to overlap the jaws; distant or oversized objects cannot attach.
export const GRIP_TOLERANCE={lateral:8,depth:5,reach:6,width:2};
export const isGripper=design=>byId.has(design?.tool);
export const gripState=pose=>pose?.grip==='closed'?'closed':'open';
export function toolBoxes(design,gap,centre=0){
 const tool=toolProfile(design);
 if(tool.kind==='suction'){
  // Diameters enclose the circular parts for the orthographic diagram.
  const cylinder=(id,y,height,radius)=>({id,shape:'cylinder',position:[0,y,0],size:[2*radius,height,2*radius]});
  return [cylinder('vacuum housing',7,10,8),cylinder('vacuum stem',20,16,3),
   cylinder('suction pad',tool.reach-3,6,tool.radius)];
 }
 const {openGap,fingerLength,fingerHeight,fingerWidth}=tool;
 return [
  {id:'palm',position:[0,8,0],size:[openGap+fingerWidth,12,10]},
  ...[-1,1].map(sign=>({id:sign<0?'left jaw':'right jaw',position:[centre+sign*((gap??openGap)+fingerWidth)/2,14+fingerLength/2,0],size:[fingerWidth,fingerLength,fingerHeight]}))
 ];
}
export function gripperBoxes(gap=GRIPPER.openGap,centre=0){return toolBoxes(GRIPPER_TYPE,gap,centre);}
export function gripperMesh(design){
 const vertices=[],indices=[];
 for(const b of toolBoxes(design)){
  const g=b.shape==='cylinder'?new THREE.CylinderGeometry(b.size[0]/2,b.size[0]/2,b.size[1],32):new THREE.BoxGeometry(...b.size);
  g.translate(...b.position);const offset=vertices.length/3;
  vertices.push(...g.attributes.position.array);indices.push(...Array.from(g.index.array,i=>i+offset));g.dispose();
 }
 return {valid:true,gripper:true,tool:toolProfile(design).id,positions:new Float32Array(vertices),indices:new Uint32Array(indices),components:1,warnings:[]};
}
/** Soft manufactured edges, fitted exactly inside the physical contact box. */
function roundedGripBox(size,radius=1){
 const [w,h,d]=size,r=Math.min(radius,w/4,h/4,d/4),x=w/2,y=h/2,s=new THREE.Shape();
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
 s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
 s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
 const geometry=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:r*.3,bevelThickness:r*.3,bevelSegments:2,steps:1,curveSegments:4});
 geometry.center();geometry.computeBoundingBox();const actual=geometry.boundingBox.getSize(new THREE.Vector3());
 geometry.scale(w/actual.x,h/actual.y,d/actual.z);return geometry;
}
export function createGripperVisual(design){
 const tool=toolProfile(design);
 const group=new THREE.Group();group.name=tool.name;
 const body=new THREE.MeshStandardMaterial({color:0xe5eaf0,roughness:.36,metalness:.36});
 const rail=new THREE.MeshStandardMaterial({color:0x344651,roughness:.35,metalness:.6});
 const pad=new THREE.MeshStandardMaterial({color:0x172f34,roughness:.93});
 const accent=new THREE.MeshStandardMaterial({color:tool.id==='long-gripper'?0x119387:0xd99535,roughness:.44,metalness:.15});
 const steel=new THREE.MeshStandardMaterial({color:0x97a9b4,roughness:.25,metalness:.8});
 const add=(parent,name,geometry,material,position)=>{const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.fromArray(position);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;};
 const dispose=()=>{group.traverse(o=>o.geometry?.dispose());for(const material of [body,rail,pad,accent,steel])material.dispose();};
 if(tool.kind==='suction'){
  const section=(name,y,height,lower,upper,material)=>add(group,name,new THREE.CylinderGeometry(upper,lower,height,36),material,[0,y,0]);
  section('Pump housing',5.125,6.25,8,8,body);
  section('Suction indicator',9.125,1.75,8,8,accent);
  section('Stem collar',11,2,8,4,rail);
  section('Vacuum stem',20,16,3,3,steel);
  section('Cup bellows',29.5,3,3,tool.radius,accent);
  section('Flexible seal',32.5,3,tool.radius,tool.radius,pad);
  const update=state=>accent.color.setHex(state==='closed'?0x109481:0xd99535);
  return {group,update,dispose};
 }
 const jaws=[];
 const boxes=toolBoxes(design),palm=boxes[0];
 add(group,'Gripper housing',roundedGripBox(palm.size,2),body,palm.position);
 // All details remain inside the existing collision envelopes: appearance and
 // grasping continue to agree, including previously recorded programs.
 for(const z of[-4.9,4.9]){
  add(group,'Recessed jaw guide',roundedGripBox([palm.size[0]-8,4,.15],.04),rail,[0,8,z]);
  add(group,'Gripper identification stripe',roundedGripBox([18,1,.15],.04),accent,[0,12.5,z]);
  for(const sign of[-1,1]){const screw=add(group,'Housing screw',new THREE.CylinderGeometry(.65,.65,.15,12),steel,[sign*(palm.size[0]/2-3),8,z]);screw.rotation.x=Math.PI/2;}
 }
 for(const [index,b]of boxes.slice(1).entries()){
  const sign=index?1:-1,jaw=new THREE.Group();jaw.name=b.id;jaw.position.fromArray(b.position);group.add(jaw);jaws.push(jaw);
  add(jaw,'Slim jaw finger',roundedGripBox(b.size,.9),rail,[0,0,0]);
  // Pads are inset into the contact face; they do not narrow the usable gap.
  add(jaw,'Inner contact pad',roundedGripBox([.45,tool.fingerLength-12,12],.1),pad,[-sign*1.76,4,0]);
  for(const z of[-6.9,6.9]){const screw=add(jaw,'Finger screw',new THREE.CylinderGeometry(.65,.65,.15,12),steel,[0,6-tool.fingerLength/2,z]);screw.rotation.x=Math.PI/2;}
  add(jaw,'Finger tip marker',roundedGripBox([2.8,.8,.16],.04),accent,[0,tool.fingerLength/2-3,6.85]);
 }
 const update=(state='open',gap,centre=0)=>{const g=Number.isFinite(gap)?Math.max(tool.closedGap,Math.min(tool.openGap,gap)):state==='closed'?tool.closedGap:tool.openGap;jaws.forEach((jaw,i)=>jaw.position.x=centre+(i?1:-1)*(g+tool.fingerWidth)/2);};
 return {group,update,dispose};
}
const miss=(reason,message)=>({valid:false,reason,message});

/** Use the same handle cutouts for suction and the physical walls. */
export function basketDimensions([w,h,depth],g){
 const t=Math.min(g.wallThickness??2.5,w/4,depth/4);
 return {t,openingW:Math.min(g.handleWidth??16,depth-4*t),openingH:Math.min(g.handleHeight??7,h/4),handleY:g.handleCenterY??16};
}

/** Test the circular footprint in the object's own frame, including after a turn. */
function suctionContact(tool,scenario,offset,objectInHand){
 if(scenario?.objectShape!=='box')return miss('surface','The cup needs a flat, solid face. Choose a gripper for the curved pot.');
 if(offset.y<=0)return miss('direction','Turn the base or wrist so the pad faces the object.');
 const size=scenario.objectDimensions,g=scenario.bodyGeometry||{};
 const handInObject=objectInHand.clone().invert();
 const tip=new THREE.Vector3(...tool.centre).sub(offset).applyQuaternion(handInObject).toArray();
 const dir=new THREE.Vector3(0,1,0).applyQuaternion(handInObject).toArray();
 const components=dir.map(Math.abs),axis=components.indexOf(Math.max(...components));
 if(Math.abs(dir[axis])<Math.cos(8*Math.PI/180))return miss('alignment','Turn the wrist until the pad is flat against a face (within 8°).');
 const sign=-Math.sign(dir[axis]),distance=sign*tip[axis]-size[axis]/2;
 if(distance>1)return miss('distance',`Move the pad ${distance.toFixed(1)} cm closer to the face.`);
 if(distance<-.75)return miss('distance','Line up with the outside of a flat face, then approach it slowly.');
 if(g.type==='basket'&&axis===1&&sign===1&&!g.topThickness)return miss('opening','The open top cannot hold suction. Try the base or a solid side.');
 if(tip.some((v,i)=>i!==axis&&Math.abs(v)+tool.radius>size[i]/2+1e-5))return miss('edge','Centre all 14 cm of the pad on the face, away from its edges.');
 if(g.type==='basket'&&axis===0){
  const {openingW,openingH,handleY}=basketDimensions(size,g);
  const dy=Math.max(0,Math.abs(tip[1]-handleY)-openingH/2),dz=Math.max(0,Math.abs(tip[2])-openingW/2);
  if(Math.hypot(dy,dz)<tool.radius)return miss('opening','The pad overlaps a handle opening. Shift it onto a solid panel.');
 }
 return {valid:true,assisted:false,gap:0,centre:0,position:offset.toArray(),quaternion:objectInHand.toArray()};
}

/** Bounded assistance around the actual jaws; retain the object's current pose. */
export function gripCandidate(handPose,objectPose,objectPoints,design,scenario){
 const tool=toolProfile(design);
 const handQ=new THREE.Quaternion(...handPose.quaternion),inverse=handQ.clone().invert(),objectQ=new THREE.Quaternion(...objectPose.quaternion);
 const offset=new THREE.Vector3(...objectPose.position).sub(new THREE.Vector3(...handPose.position)).applyQuaternion(inverse);
 if(tool.kind==='suction')return suctionContact(tool,scenario,offset,inverse.multiply(objectQ));
 const points=objectPoints.map(p=>new THREE.Vector3(...p).applyQuaternion(objectQ).applyQuaternion(inverse).add(offset));
 const min=[0,1,2].map(i=>Math.min(...points.map(p=>p.getComponent(i)))),max=[0,1,2].map(i=>Math.max(...points.map(p=>p.getComponent(i))));
 const width=max[0]-min[0],centre=(min[0]+max[0])/2;
 const tolerance=tool.id===GRIPPER_TYPE?GRIP_TOLERANCE.width:.5;
 if(width>tool.openGap+tolerance)return miss('width',`The object spans ${width.toFixed(1)} cm across a ${tool.openGap} cm opening. Turn to a narrower side or choose a wider gripper.`);
 if(width<8)return miss('width','The object is too thin. Turn the gripper across a wider side.');
 if(min[0]<-tool.openGap/2-tolerance||max[0]>tool.openGap/2+tolerance)return miss('side','Move sideways until the object sits between both open jaws.');
 const reachOverlap=Math.min(max[1],tool.reach+GRIP_TOLERANCE.reach)-Math.max(min[1],14-GRIP_TOLERANCE.reach);
 const depthOverlap=Math.min(max[2],tool.fingerHeight/2+GRIP_TOLERANCE.depth)-Math.max(min[2],-tool.fingerHeight/2-GRIP_TOLERANCE.depth);
 // Judge usable overlap with the fingers, not an invisible cutoff at the
 // object's centre. A pot at the tips can be held without enclosing its centre.
 if(reachOverlap<8)return miss('reach',max[1]<14?'Move the fingers farther around the object.':'Move the finger tips closer around the object.');
 if(depthOverlap<4)return miss('depth','Adjust the gripper height or angle so the jaws overlap the object.');
 const assisted=Math.abs(centre)>2||min[1]<15||max[1]>tool.reach+GRIP_TOLERANCE.reach||offset.y<tool.centre[1]-10||offset.y>tool.centre[1]+9||min[2]>-3||max[2]<3;
 const left=Math.max(-tool.openGap/2,min[0]-.075),right=Math.min(tool.openGap/2,max[0]+.075);
 return {valid:true,assisted,gap:Math.max(tool.closedGap,right-left),centre:(left+right)/2,position:offset.toArray(),quaternion:inverse.multiply(objectQ).toArray()};
}
