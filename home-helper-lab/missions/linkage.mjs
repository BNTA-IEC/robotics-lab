import {pose,JOINTS} from './kinematics.mjs';

const ink=0x183942,ivory=0xf8faf3,metal=0x92afb9,teal=0x11877c,amber=0xffad31,red=0xd13527;
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);

// Meshes share the scene's geometry and material caches, including the
// software renderer. Only transforms change during a program.
export function linkage(g,m,d){
  const {group,root,box,ball,cyl,link}=g;
  const r=m.rig.size;
  const segments=d.rig.links.map(({type},index)=>{
    const {normal,axis}=JOINTS.find(j=>j.id===type);
    const node=group(root),slide=axis!==undefined;
    if(slide){
      box(node,0,0,0,3.1*r,3.9*r,3.1*r,ink,.32*r);
      for(const s of [-1,1])box(node,0,s*1.38*r,0,3.3*r,.44*r,3.3*r,amber,.12*r);
      if(axis===0)node.rotation.z=Math.PI/2;
      if(axis===2)node.rotation.x=Math.PI/2;
    }else if(normal!==undefined){
      cyl(node,0,0,0,1.85*r,2.35*r,ink);
      for(const s of [-1,1]){
        cyl(node,0,s*1.26*r,0,1.58*r,.32*r,ivory);
        cyl(node,0,s*1.51*r,0,r,.3*r,amber);
        cyl(node,0,s*1.7*r,0,.43*r,.12*r,ink);
      }
      if(normal===0)node.rotation.z=Math.PI/2;
      if(normal===2)node.rotation.x=Math.PI/2;
    }else{
      ball(node,0,0,0,r*1.73,ink);
      cyl(node,0,0,0,r*1.79,r*.63,amber);
      for(const s of [-1,1])cyl(node,0,s*1.35*r,0,.98*r,.48*r,metal);
    }
    const tube=cyl(root,0,0,0,r,1,slide?metal:index%2?0x26738c:teal);
    const rail=cyl(root,0,0,0,1.07*r,1,slide?teal:ivory);
    const ring=cyl(root,0,0,0,1.12*r,1,ink);
    const finish=tube.material,warning=g.mat(red);
    return (a,b,hit)=>{
      tube.material=hit?warning:finish;
      node.position.set(...a);
      link(tube,a,b);
      rail.visible=ring.visible=tube.scale.y>4.5*r;
      link(rail,mix(a,b,.19),mix(a,b,slide ? .55 : .38));
      link(ring,mix(a,b,.72),mix(a,b,.81));
    };
  });
  const wrist=ball(root,0,0,0,1.32*r,amber);
  const misses=Array.from({length:11},()=>ball(root,0,0,0,r*.4,red));
  const marker=ball(root,0,0,0,r*1.48,red);
  return s=>{
    const {points,target,gap,collision}=pose(m,d,s);
    segments.forEach((set,i)=>set(points[i],points[i+1],collision===i+1));
    const end=points.at(-1);
    wrist.position.set(...end);marker.position.set(...target);marker.visible=gap>.05;
    const count=Math.min(misses.length,Math.floor(gap/(1.6*r)));
    misses.forEach((dot,i)=>{
      dot.visible=i<count;
      if(dot.visible)dot.position.set(...mix(end,target,(i+1)/(count+1)));
    });
    return [...points,target];
  };
}
