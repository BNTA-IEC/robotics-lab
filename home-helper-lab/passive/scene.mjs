import * as T from '../vendor/three.module.js';
import {OrbitControls} from '../vendor/OrbitControls.js';

const brass=0xe8a34e, porcelain=0xfdf6df, steel=0x87a2ad, dark=0x1f3649, teal=0x147d79;
const V=T.Vector3;
const rotation=Math.PI/2;
const put=(group,obj,x=0,y=0,z=0)=>{
 obj.position.set(x,y,z);group.add(obj);return obj;
};
function release(group){
 const materials=new Set(),geometries=new Set();
 group.traverse(o=>{if(o.isMesh){materials.add(o.material);geometries.add(o.geometry);}});
 for(const geo of geometries)geo.dispose();
 for(const m of materials){m.map?.dispose();m.dispose();}
}
function color(c){
 if(c.isMaterial)return c;
 const metallic=c===steel||c===brass;
 return new T.MeshStandardMaterial({color:c,roughness:metallic?.33:.57,metalness:metallic?.32:.04});
}
function solid(g,geo,c,x,y,z){
 const m=put(g,new T.Mesh(geo,color(c)),x,y,z);
 m.castShadow=true;m.receiveShadow=true;return m;
}
// Rounded corners preserve the outside dimensions supplied by the contact model.
function box(g,c,x,y,z,w,h,d,b=0){
 if(!b)return solid(g,new T.BoxGeometry(w,h,d),c,x,y,z);
 const l=w/2-b,r=h/2-b,s=new T.Shape();
 s.moveTo(-l,-r);s.lineTo(l,-r);s.lineTo(l,r);s.lineTo(-l,r);s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:3,steps:1});
 geo.translate(0,0,-d/2+b);return solid(g,geo,c,x,y,z);
}
function cylinder(g,c,x,y,z,r,h,bottom=r){
 return solid(g,new T.CylinderGeometry(r,bottom,h,48),c,x,y,z);
}
function ring(g,c,x,y,z,r,t){
 const m=solid(g,new T.TorusGeometry(r,t,8,48),c,x,y,z);m.rotation.x=rotation;return m;
}
function glaze(g,c,profile){
 const material=new T.MeshStandardMaterial({color:c,roughness:.24,metalness:.08,side:T.DoubleSide});
 return solid(g,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),64),material,0,0,0);
}
function vessel(item){
 const g=new T.Group();
 if(item==='vase'){
  glaze(g,0xd96540,[[0,0],[2.9,0],[3.05,.2],[7.5,18],[7.15,18],[2.86,1],[0,1]]);
  for(const [y,h,c] of [[.52,.42,0x9d4028],[14.65,.16,porcelain],[15.4,.76,porcelain],[16.54,.12,porcelain],[17.52,.48,0xf3ab69]]){
   glaze(g,c,[[3.018+.25*y,y],[3.018+.25*(y+h),y+h]]);
  }
 }else{
  const blue=0x137e94;
  glaze(g,blue,[[0,0],[3.78,0],[4,.22],[4,10.85],[3.93,11],[3.62,11]]);
  glaze(g,porcelain,[[3.63,11],[3.61,10.92],[3.61,.55],[0,.55]]);
  ring(g,porcelain,0,10.84,0,3.8,.17);
  cylinder(g,porcelain,0,.39,0,4.017,.34);
  // The handle sides define an unrounded 5 × 5 cm opening. The bevel removes
  // material only from corners and keeps the bearing faces at their model positions.
  for(const y of [2.25,8.75])box(g,blue,7,y,0,7,1.5,2,.25);
  box(g,blue,9.75,5.5,0,1.5,5.3,2,.22);
 }
 return g;
}
function toolBody(d){
 const g=new T.Group();
 // Keep the socket on the slide, even with no tool fitted. Its lower face
 // is at 10.8 cm, above both objects' approach lanes at the starting pose.
 box(g,steel,0,11.4,10,2.5,1.2,2.5,.15);
 if(!d){
  cylinder(g,dark,0,10.8,10,.82,.02);
  ring(g,steel,0,10.8,10,.94,.1);
  return g;
 }
 const fork=d.tool==='fork'||(!d.tool&&'gap' in d),base=fork?1:4.5;
 const finish=0xf7a22c;
 box(g,dark,0,(base+13)/2,10,2,11-base,2,.1);
 if(fork){
  box(g,finish,0,1.5,10,d.gap+3,1,2,.08);
  for(const sign of [-1,1]){
   const x=sign*(d.gap/2+.75);
   box(g,finish,x,1.5,9-d.length/2,1.5,1,d.length,.065);
   cylinder(g,steel,x,2.04,10,.34,.1);
  }
 }else{
  box(g,finish,(d.offset-.25)/2,5,10,d.offset+1.75,1,2,.06);
  box(g,finish,d.offset,5,3,1.5,1,12,.075);
  if(d.lip>0)box(g,finish,d.offset,5.5+d.lip/2,-2.5,1.5,d.lip,1,Math.min(.08,d.lip/3));
  box(g,0xffc75f,4.5,4,4.75,1,1,12.5,.08);
  cylinder(g,steel,d.offset,5.55,10,.3,.1);
 }
 return g;
}
function cabinet(g,task){
 if(task==='vase'){
  box(g,0x467f78,25,2.4,0,40,4.8,32,.7);
  box(g,0x245e59,25,.4,0,39,.85,31,.2);
  box(g,0xf5e1bc,25,5.35,0,42,1.3,34,.32);
  cylinder(g,0x92bab3,24,6.014,0,9,.025);
  ring(g,0x377b72,24,6.03,0,8.4,.05);
 }else{
  // Cut out an actual opening. The raised draining rack supports the mug
  // 3 cm below the front edge and allows the hook to slide out.
  const counter=0xe8e3d5;
  for(const [x,z,w,d] of [[6,2,8,78],[49,2,22,78],[24,-25.5,28,23],[24,27.5,28,27]])
   box(g,counter,x,4.6,z,w,2.8,d);
  box(g,0x589188,31,-7.4,39.8,58,21,2);
  box(g,0x90b5bb,24,.34,0,28,.68,28);
  for(const side of [-1,1]){
   box(g,steel,24+side*14,3,0,.25,6,28);
   box(g,steel,24,3,side*14,28,6,.25);
   box(g,steel,24+side*14.45,6,0,.9,.24,29.6,.07);
   box(g,steel,24,6,side*14.45,28,.24,.9,.07);
  }
  cylinder(g,0x35556b,24,.74,-4,2.3,.25);
  ring(g,steel,24,.94,-4,2.1,.18);
  for(let i=-11;i<=11;i+=2)box(g,0xb9cdd0,24+i,2.76,0,.8,.48,25,.1);
  for(const z of [-11,11])box(g,dark,24,1.63,z,24,1.8,1);
  cylinder(g,steel,32,7,-19,2.5,2);
  const spout=[[32,7,-19],[32,23,-19],[32,29,-17],[32,30,-12],[32,27,-9],[32,23,-9]];
  solid(g,new T.TubeGeometry(new T.CatmullRomCurve3(spout.map(a=>new V(...a))),40,.84,12),steel,0,0,0);
  cylinder(g,dark,32,22.6,-9,1.02,1.1);
  cylinder(g,steel,37,8,-19,1.5,4);
  box(g,steel,37,10,-17,1,.8,5,.25);
 }
}
function kitchen(g){
 const timber=0xd8ad7a,ivory=0xfff7df;
 box(g,0xa7b9b1,0,24,-38,270,162,1);
 // Sage ceramic tile backsplash and window.
 for(let i=0;i<7;i++){
  const c=[0xc5ddd4,0xc1dbd5,0xcbe0ce][i%3];
  for(let j=-6;j<=6;j++)box(g,c,j*18+9*(i%2),5+i*8,-37.3,17.85,7.86,.65);
 }
 const light=new T.MeshBasicMaterial({color:0xe4f7fc});
 box(g,light,-34,36,-36,47,43,1);
 for(const x of [-57,-34,-11])box(g,ivory,x,36,-34.7,1.3,44,2);
 for(const y of [14,35,57])box(g,ivory,-34,y,-34.7,48,1.2,2);
 box(g,ivory,-34,13,-33,50,1.6,8);
 // Warm butcher-block worktop with staggered grain.
 box(g,timber,0,-2.1,2,120,4,78);
 for(let i=0;i<13;i++){
  box(g,[0xe7ba89,0xe4b684,0xe8bd8e,0xe2b483][i%4],0,-.11,-34+6*i,120,.22,5.975);
 }
 box(g,0x9d7554,0,-4.1,2,119,.6,77);
 box(g,0x679991,0,-21,1,118,34,76);
 for(const x of [-45,-15,15,45]){
  box(g,0x8fbbb0,x,-19,39.5,29.5,28,1.35,.32);
  box(g,brass,x,-9,40.6,10,.5,.9,.15);
 }
 box(g,0xdce6e0,0,-41,0,360,2,320);
 // Small herb pot on the window sill. No prop enters the picking lane.
 cylinder(g,0xc46644,-47,17.2,-33,3.9,6.7,3.1);
 cylinder(g,0x513727,-47,20.6,-33,3.46,.2);
 for(let i=0;i<10;i++){
  const a=i*2.39;
  const leaf=solid(g,new T.SphereGeometry(1,12,8),[0x447e5c,0x589859,0x719d53][i%3],-47+Math.sin(a)*2.5,23+i%3,-33+Math.cos(a)*2.5);
  leaf.scale.set(1.5,5,.5);leaf.rotation.order='YXZ';leaf.rotation.y=a;leaf.rotation.x=.45+i*.055;
 }
 for(const [x,h,c] of [[-5,12,0xeae8da],[-14,8,0xf2ddc6]]){
  cylinder(g,c,x,h/2,-28,4,h);cylinder(g,0xab7041,x,h+.4,-28,4.1,.8);
 }
 ring(g,0x9a6f47,-24,.02,0,9.25,.055);
}
function gantry(g){
 // Parallel tracks carry the crossbeam along Z. The vertical telescoping
 // slide carries the rigid tool without changing its orientation.
 for(const side of [-1,1]){
  for(const z of [-10,37]){
   const x=54*side;
   box(g,steel,x,26,z,2.3,53,2.3,.24);
   box(g,dark,x,26,z+1.13,.86,52,.22);
   box(g,teal,x,2,z,5,4,5,.28);
  }
  box(g,dark,54*side,53,-3+18,3,3,58,.38);
 }
 const bridge=put(g,new T.Group());
 box(bridge,0xe6eff2,0,52,0,110,4.5,4,.42);
 box(bridge,dark,0,52,2,108,1.1,.36);
 for(const x of [-54,54])box(bridge,teal,x,52,0,6,6,6,.48);
 const slide=put(bridge,new T.Group());
 box(slide,teal,0,52,0,9,7,8,.65);
 box(slide,porcelain,0,52,4,6,5,1,.36);
 const rod=box(slide,steel,0,0,0,2.5,1,2.5);
 const stripe=box(slide,dark,0,0,1.24,.8,1,.12);
 const head=put(slide,new T.Group());
 cylinder(head,dark,0,1.5,0,2.4,3);
 cylinder(head,teal,0,2.4,0,2.55,.7);
 box(head,0xf0f5f1,0,3.9,0,5.5,2.75,4.4,.38);
 box(head,teal,0,5.2,0,5.2,.55,4.4,.18);
 for(const x of [-1.8,1.8]){
  const bolt=cylinder(head,dark,x,3.8,2.21,.32,.19);bolt.rotation.x=rotation;
 }
 const move=([x,y,z])=>{
  bridge.position.z=z+10;slide.position.x=x;head.position.y=y+12;
  for(const bar of [rod,stripe]){
   bar.position.y=(head.position.y+49)/2;
   bar.scale.y=49-head.position.y;
  }
 };
 move.show=visible=>{bridge.visible=visible;};
 return move;
}

export function createScene(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,alpha:false});
 renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,1.75));
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.5,650);
 scene.background=new T.Color(0xdfece9);
 scene.add(new T.HemisphereLight(0xfffbf5,0xe4ebff,1.79));
 const sun=put(scene,new T.DirectionalLight(0xfff5df,1.82),-40,95,39);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-79,right:79,top:80,bottom:-76,near:.1,far:221});
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.055;sun.shadow.bias=-.00025;
 put(scene,new T.DirectionalLight(0xe8fbff,1.1),52,45,-49);
 put(scene,new T.DirectionalLight(0xffffff,.54),57,-10,60);
 kitchen(scene);
 const move=gantry(scene);
 const controls=new OrbitControls(camera,canvas);
 controls.enableDamping=false;controls.enablePan=false;
 controls.minPolarAngle=.001;controls.maxPolarAngle=1.49;
 controls.minAzimuthAngle=-1.37;controls.maxAzimuthAngle=1.37;
 controls.minDistance=19;controls.maxDistance=290;
 let object,tool,stage,current,toolKey,position,mode='overview',ready=false,disposed=false;
 const render=()=>{if(!disposed)renderer.render(scene,camera);};
 const draw=()=>{if(ready)render();};
 controls.addEventListener('change',draw);
 let previousDistance=0;
 function aim(reset=false){
  const mug=current==='mug',close=mode==='close',top=mode==='top';
  const centre=new V(0,top?0:13,top?9:7);
  const direction=top?new V(0,1,.002):close?new V(1,.72,.83):new V(.49,.67,1);
  let width=top?103:119,height=top?63:72;
  if(close&&position){
   const [x,y,z]=position.object,depth=Math.max(0,position.tool[2]-z);
   centre.set(x+(mug?3:0),y+(mug?5.5:8.3),z+2+depth*.42);
   width=36+depth*.94;height=(mug?24:29)+depth*.59;
  }
  // A near-parallel overhead view keeps the tool and object edges comparable.
  camera.fov=top?3:33;camera.near=top?60:.5;camera.far=top?5300:1200;camera.updateProjectionMatrix();
  const distance=Math.max(width/camera.aspect,height)/(2*Math.tan(camera.fov*Math.PI/360));
  if(reset){
   controls.minDistance=top?distance*.3:19;
   controls.maxDistance=Math.max(290,distance*1.4);
   camera.position.copy(centre).addScaledVector(direction.normalize(),distance);
  }else camera.position.sub(controls.target).multiplyScalar(distance/previousDistance).add(centre);
  previousDistance=distance;
  controls.target.copy(centre);
  ready=false;controls.update();ready=true;
 }
 function view(name){
  mode=name;move.show(name!=='top');aim(true);render();
 }
 function resize(){
  const w=Math.max(1,canvas.clientWidth||canvas.width),h=Math.max(1,canvas.clientHeight||canvas.height);
  renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();aim(true);render();
 }
 function update(task,design,pose){
  const id=task.id||task,changed=id!==current;
  if(changed){
   for(const old of [stage,object])if(old){scene.remove(old);release(old);}
   stage=put(scene,new T.Group());cabinet(stage,id);
   object=put(scene,vessel(id));current=id;
  }
  const key=JSON.stringify(design??null);
  if(key!==toolKey){
   if(tool){scene.remove(tool);release(tool);}
   tool=put(scene,toolBody(design));toolKey=key;
  }
  position=pose;
  object.position.fromArray(pose.object);tool.position.fromArray(pose.tool);
  move(pose.tool);
  if(mode==='close')aim(changed);
  render();
 }
 function dispose(){
  if(disposed)return;
  disposed=true;controls.dispose();release(scene);sun.shadow.dispose();renderer.dispose();
 }
 resize();
 return {update,view,resize,render,dispose};
}
