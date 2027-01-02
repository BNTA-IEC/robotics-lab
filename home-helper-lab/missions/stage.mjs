import * as T from '../vendor/three.module.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {HomeSoftwareRenderer} from '../home/software-renderer.js';
import {linkage} from './linkage.mjs';

const V = T.Vector3, up = new V(0,1,0);
const texture = (w,h,draw) => {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
};
function oak() {
  return texture(512,256,c=>{
    c.fillStyle='#e3bf92'; c.fillRect(0,0,512,256);
    for(let n=0;n<330;n++){
      const y=(n*129.3)%265;
      c.beginPath(); c.moveTo(0,y);
      c.bezierCurveTo(190,y-8*Math.sin(n),300,y+8*Math.cos(n/6),512,y);
      c.strokeStyle=n%3?'rgba(157,99,61,.12)':'rgba(255,251,233,.4)';
      c.lineWidth=n%4===0?2:.65;
      c.stroke();
    }
  });
}

// Project the subdivided box corners onto arcs. Its six planar faces retain
// the dimensions supplied by the mission, even for a very thin shelf.
function roundBox(w,h,d,r){
  if(!r) return new T.BoxGeometry(w,h,d);
  const geom=new T.BoxGeometry(w,h,d,5,5,5);
  const {position:p,normal:n}=geom.attributes;
  const extent=new V(w/2,h/2,d/2);
  r=Math.min(r,w*.49,h*.49,d*.49);
  const inside=extent.clone().subScalar(r), low=inside.clone().negate();
  const vertex=new V(),q=new V(),normal=new V();
  for(let i=0;i<p.count;i++){
    vertex.fromBufferAttribute(p,i);
    for(const a of ['x','y','z']){
      const u=vertex[a]/extent[a];
      vertex[a]=Math.sign(u)*(inside[a]+r*Math.max(0,(Math.abs(u)-.2)/.8));
    }
    q.copy(vertex).clamp(low,inside);
    normal.copy(vertex).sub(q).normalize();
    q.addScaledVector(normal,r);
    p.setXYZ(i,q.x,q.y,q.z); n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  return geom;
}

export function graphics(software=false) {
  const root=new T.Group(), materials=new Map(), shapes=new Map();
  const add=(parent,mesh,x,y,z)=>{parent.add(mesh);mesh.position.set(x,y,z);return mesh;};
  const mat=(color,options={})=>{
    if(color?.isMaterial) return color;
    const key=color+JSON.stringify(options,(_,v)=>v?.isTexture?v.uuid:v);
    if(!materials.has(key)) materials.set(key,new T.MeshStandardMaterial({color,roughness:.64,...options}));
    return materials.get(key);
  };
  const wood=software?mat(0xe0b989):mat(0xffffff,{map:oak()});
  const group=(p,x=0,y=0,z=0)=>add(p,new T.Group(),x,y,z);
  const mesh=(parent,x,y,z,color,key,create)=>{
    if(!shapes.has(key)) shapes.set(key,create());
    const material=mat(color);
    const item=add(parent,new T.Mesh(shapes.get(key),material),x,y,z);
    item.castShadow=!material.transparent;
    item.receiveShadow=!material.transparent;
    return item;
  };
  const box=(p,x,y,z,w,h,d,c,r=0)=>mesh(p,x,y,z,c,'b'+[w,h,d,r],()=>roundBox(w,h,d,software?0:r));
  const cyl=(p,x,y,z,r,h,c,rt=r,segments=24)=>mesh(p,x,y,z,c,'c'+[r,h,rt,segments],()=>new T.CylinderGeometry(rt,r,h,software?Math.min(segments,10):segments));
  const ball=(p,x,y,z,r,c)=>mesh(p,x,y,z,c,'s'+r,()=>new T.SphereGeometry(r,software?8:20,software?5:12));
  function link(obj,a,b){
    const v=new V(...b).sub(new V(...a)),len=v.length();
    obj.position.set(...a).addScaledVector(v,.5);
    obj.scale.y=Math.max(.00001,len);
    if(len) obj.quaternion.setFromUnitVectors(up,v.normalize());
    return obj;
  }
  const rod=(p,a,b,r,c)=>link(cyl(p,0,0,0,r,1,c),a,b);
  function plant(p,x,y,z,h=1) {
    const pot=group(p,x,y,z);pot.scale.setScalar(h);
    cyl(pot,0,.19,0,.184,.38,0xc77152,.24);
    cyl(pot,0,.365,0,.25,.067,0xe29669);
    cyl(pot,0,.4,0,.22,.016,0x644033);
    for(let j=0;j<10;j++){
      const a=j*2.4,k=.2*(j%4)+.18;
      const leaf=ball(pot,.22*Math.sin(a)*k,.67-.12*k,.22*Math.cos(a)*k,.13,[0x358463,0x659a50,0x99b451][j%3]);
      leaf.scale.set(.65,2.45-k,.32);leaf.rotation.set(k*1.45,a,0,'YXZ');
    }
    return pot;
  }
  function label(p,text,x,y,z,width,color='#164b47'){
    const map=texture(512,104,c=>{
      c.fillStyle='#fff9e6'; c.beginPath();c.roundRect(0,0,512,104,35);c.fill();
      c.fillStyle=color;c.font='bold 55px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,49,472);
    });
    const sprite=add(p,new T.Sprite(new T.SpriteMaterial({map,depthWrite:false})),x,y,z);
    sprite.scale.set(width,width*104/512,1);return sprite;
  }
  function dispose(){
    const all=new Set(materials.values());
    root.traverse(o=>{
      if(o.geometry&&!o.isSprite) o.geometry.dispose();
      if(o.material) for(const m of [o.material].flat())all.add(m);
    });
    for(const material of all){material.map?.dispose(); material.dispose();}
  }
  return {T,root,mat,wood,group,box,cyl,ball,rod,link,plant,label,dispose};
}

export function stage(host) {
  let renderer,software=false;
  try{
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
  } catch {
    renderer=new HomeSoftwareRenderer(); software=true;
    renderer.setClearColor(0xe4efeb);
  }
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','3D mission scene. Drag to rotate. Use the view buttons to reset.');
  host.prepend(canvas);
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-3,3,2,-2,.01,500);
  const orbit=new OrbitControls(camera,canvas);
  orbit.maxPolarAngle=Math.PI*.495; orbit.minZoom=.55; orbit.maxZoom=4;
  orbit.enablePan=true;orbit.zoomSpeed=.8;
  const key=new T.DirectionalLight(0xfff4df,software?.46:2.05);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);key.shadow.bias=-.00026;
  const rim=new T.DirectionalLight(0xd5efff,software?.17:.88);
  rim.position.set(1,1,-2);
  scene.add(new T.HemisphereLight(0xfffefa,0xe5ded9,1.88),key,key.target,rim);
  let mounted,model,g,queued,mode='room',armPoints=null;
  function draw(){
    if(!queued)queued=requestAnimationFrame(()=>{
      queued=0;
      if(model&&host.clientWidth) renderer.render(scene,camera);
    });
  }
  function resize(){
    if(!model || !host.clientWidth || !host.clientHeight)return;
    const w=host.clientWidth,h=host.clientHeight,aspect=w/h;
    const width=model.span*Math.max(1,aspect/1.45);
    Object.assign(camera,{left:-width/2,right:width/2,bottom:-width/(2*aspect),top:width/(2*aspect)});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    draw();
  }
  function view(which='room'){
    mode=which;
    if(!model)return;
    const {target,span,view}=model;
    const dir=which==='top'?[0,1,.0001]:which==='front'?[0,.09,1]:which==='arm'?[.67,.62,1]:view;
    orbit.target.set(...target);
    camera.position.set(...dir).normalize().multiplyScalar(span*2).add(orbit.target);
    camera.near=span*.001; camera.far=span*12;
    camera.zoom=1;camera.updateProjectionMatrix(); orbit.update();
    if(which==='arm')frameArm(true);
    draw();
  }
  // Keep the arm centred while students inspect the joints on a moving
  // platform. Preserve orbit angles and manual zoom during a program.
  function frameArm(fit){
    if(mode!=='arm'||!armPoints)return;
    const bounds=new T.Box3().setFromPoints(armPoints.map(p=>new V(...p)));
    const center=bounds.getCenter(new V());
    camera.position.add(center.clone().sub(orbit.target));
    orbit.target.copy(center);
    if(fit){
      const diameter=bounds.getSize(new V()).length()+mounted.rig.size*17;
      camera.zoom=T.MathUtils.clamp(1.7*Math.min(camera.right,camera.top)/diameter,.55,4);
      camera.updateProjectionMatrix();
    }
    orbit.update();
  }
  function clear(){
    if(!g)return;
    scene.remove(g.root);g.dispose();g=model=mounted=armPoints=null;
  }
  function build(m,d,s){
    const first=mounted!==m;
    clear(); mounted=m;g=graphics(software);
    scene.add(g.root);model=m.scene(g,d);
    if(d.rig){
      const arm=linkage(g,m,d),update=model.update.bind(model);
      model.update=state=>{update(state);armPoints=arm(state);};
    }
    const {span:a,target}=model;
    key.target.position.set(...target);key.position.set(.5*a,1.4*a,.74*a).add(key.target.position);
    Object.assign(key.shadow.camera,{top:a,bottom:-a,left:-a,right:a,near:.01*a,far:4*a});
    key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.0014*a;
    resize();if(first||(!d.rig&&mode==='arm'))view('room');
    model.update(s);frameArm(true);draw();
  }
  orbit.addEventListener('change',draw);
  new ResizeObserver(resize).observe(host);
  return {build,view,clear,update(s,fit=false){model?.update(s);frameArm(fit);draw();},zoom(f){camera.zoom=T.MathUtils.clamp(camera.zoom*f,.55,4);camera.updateProjectionMatrix();draw();},software};
}
