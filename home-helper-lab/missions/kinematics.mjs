// A classroom model in centimetres. Joint axes are stabilised in the room
// frame, as is the tool wrist. Each segment begins at its own joint.
export const LIMIT=6;
export const JOINTS=[
  {id:'ball',label:'Ball',hint:'Aim in any direction.'},
  {id:'turn',label:'Swivel',normal:1,hint:'Swing horizontally at one height.'},
  {id:'hinge',label:'Hinge · front',normal:2,hint:'Swing up and across in the front plane.'},
  {id:'pitch',label:'Hinge · side',normal:0,hint:'Swing up and forward in the side plane.'},
  {id:'lift',label:'Slide ↕',axis:1,hint:'Extend up or down, up to the set length.'},
  {id:'slide',label:'Slide ↔',axis:0,hint:'Extend left or right, up to the set length.'},
  {id:'depth',label:'Slide · depth',axis:2,hint:'Extend forward or back, up to the set length.'}
];
const types=new Map(JOINTS.map(j=>[j.id,j]));
export function baseFor(m,d){
  return m.rig.bases.find(b=>b.id===d.rig.base);
}
export function starter(m,baseId,mountId){
  const base=m.rig.bases.find(b=>b.id===baseId)??m.rig.bases[0];
  const mount=base.mounts.find(x=>x.id===mountId)??base.mounts[0];
  return {base:base.id,mount:mount.id,links:(mount.start??base.start).map(length=>({type:'ball',length}))};
}
export function readRig(m,rig){
  const base=m.rig?.bases.find(b=>b.id===rig?.base);
  if(!base?.mounts.some(x=>x.id===rig.mount)||!Array.isArray(rig.links)||
    !rig.links.length||rig.links.length>LIMIT)return null;
  const links=[];
  for(const link of rig.links){
    if(!types.has(link?.type)||!Number.isInteger(link.length)||link.length<1||link.length>m.rig.max)return null;
    links.push({type:link.type,length:link.length});
  }
  return {base:rig.base,mount:rig.mount,links};
}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const scale=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=a=>Math.sqrt(dot(a,a));
const xyz=[[1,0,0],[0,1,0],[0,0,1]],zero=[0,0,0];
const unit=a=>scale(a,1/norm(a));
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const sum=values=>values.reduce((a,b)=>a+b,0);
const minReach=lengths=>Math.max(0,2*Math.max(...lengths)-sum(lengths));
const plane=(v,n)=>v.map((x,i)=>i===n?0:x);
const epsilon=1e-7;

// All ball joints (or hinges sharing a plane) have an exact construction.
// Split off the first link and form a triangle with the remaining subchain.
// This keeps elbow bend consistent and handles collapsed/straight arms.
function articulated(lengths,target,pole,normal){
  const [a,...rest]=lengths, r=norm(target);
  const axis=r>epsilon?unit(target):xyz[normal===0?2:0];
  if(!rest.length)return [scale(axis,a)];
  let bow;
  for(const p of [pole,xyz[2],xyz[0],xyz[1]]){
    bow=plane(sub(p,scale(axis,dot(p,axis))),normal);
    if(norm(bow)>epsilon)break;
  }
  const length=sum(lengths),range=clamp(r,minReach(lengths),length);
  const lower=Math.max(minReach(rest),Math.abs(range-a)), upper=Math.min(sum(rest),range+a);
  const b=clamp(Math.hypot(range*(1-a/length),a*(1-range/length)),lower,upper);
  const x=range<epsilon?0:clamp((range*range+a*a-b*b)/(2*range),-a,a);
  const first=add(scale(axis,x),scale(unit(bow),Math.sqrt(Math.max(0,a*a-x*x))));
  return [first,...articulated(rest,sub(scale(axis,range),first),pole,normal)];
}

function project(v,{normal,axis},length,fallback){
  if(axis!==undefined)return scale(xyz[axis],clamp(v[axis],-length,length));
  let a=plane(v,normal);
  if(norm(a)<epsilon)a=plane(fallback,normal);
  if(norm(a)<epsilon)a=xyz[normal===0?1:0];
  return scale(unit(a),length);
}

// A segment may only move tangent to its circle, sphere or slide axis.
// Solve (sum of tangent projectors + damping I) x = wrist error, then
// project x onto each tangent. This moves all links together, including
// near a fully stretched arm where individual adjustments stall.
function tangentStep(vectors,joints,lengths,gap){
  const projections=vectors.map((v,i)=>{
    const {axis,normal}=joints[i];
    if(axis!==undefined){
      const atStop=Math.abs(v[axis])>=lengths[i]-epsilon&&gap[axis]*v[axis]>0;
      return a=>atStop?zero:scale(xyz[axis],a[axis]);
    }
    const u=scale(v,1/lengths[i]);
    return a=>sub(plane(a,normal),scale(u,dot(u,a)));
  });
  const [[a,b,c],[,e,f],[,,k]]=xyz.map(axis=>projections.reduce((s,p)=>add(s,p(axis)),scale(axis,.0001)));
  const aa=e*k-f*f,ab=c*f-b*k,ac=b*f-c*e,ee=a*k-c*c,ef=b*c-a*f,kk=a*e-b*b;
  const det=a*aa+b*ab+c*ac;
  const x=scale([dot([aa,ab,ac],gap),dot([ab,ee,ef],gap),dot([ac,ef,kk],gap)],1/det);
  return projections.map(p=>p(x));
}

// Alternate deterministic bends avoid starting every joint parallel.
// First try a coordinated step. Fall back to individual projections if
// a slide limit or a sharply folded link would increase the error.
function mixed(links,target,pole){
  const joints=links.map(l=>types.get(l.type));
  const lengths=links.map(l=>l.length);
  const total=sum(lengths);
  let best,minimum=Infinity;
  for(let attempt=0;attempt<16;attempt++){
    let vectors=links.map(({length},i)=>{
      const t=(i+1)*2.39996+attempt*1.618;
      const seed=attempt?[Math.cos(t),Math.sin(t*1.31),Math.sin(t)]:pole;
      const offset=scale(seed,total*(attempt ? .72 : ((i+.5)/links.length-.5)*-1.6));
      return project(add(target,offset),joints[i],length,seed);
    });
    let gap=sub(target,vectors.reduce(add,zero));
    for(let pass=0;pass<28;pass++){
      const before=norm(gap);
      if(before<.002)return vectors;
      const step=tangentStep(vectors,joints,lengths,gap);
      const moved=vectors.map((v,i)=>project(add(v,step[i]),joints[i],lengths[i],v));
      const next=sub(target,moved.reduce(add,zero));
      if(norm(next)<before*.96){
        vectors=moved;gap=next;
        continue;
      }
      for(let j=0;j<links.length;j++){
        const i=pass%2?j:links.length-1-j;
        const wanted=add(gap,vectors[i]);
        vectors[i]=project(wanted,joints[i],lengths[i],vectors[i]);
        gap=sub(wanted,vectors[i]);
      }
      const error=norm(gap);
      if(error<.002)return vectors;
      if(Math.abs(error-before)<1e-8)break;
    }
    if(norm(gap)<minimum){minimum=norm(gap);best=vectors;}
  }
  return best;
}

export function solve(links,delta,pole=[0,1,0]){
  const joint=types.get(links[0].type);
  if(joint.axis===undefined&&links.every(l=>l.type===joint.id))
    return articulated(links.map(l=>l.length),plane(delta,joint.normal),pole,joint.normal);
  if(links.every(l=>types.get(l.type).axis!==undefined)){
    // Share the stroke proportionally across slides on the same axis.
    const totals=zero.slice();
    for(const l of links)totals[types.get(l.type).axis]+=l.length;
    return links.map(l=>{
      const i=types.get(l.type).axis;
      return scale(xyz[i],l.length*clamp(delta[i]/totals[i],-1,1));
    });
  }
  return mixed(links,delta,pole);
}

// Segment/slab intersection against any mission-supplied exclusion boxes.
function hits(a,b,box,radius){
  let low=0,high=1;
  for(let i=0;i<3;i++){
    const d=b[i]-a[i],lo=box.min[i]-radius-a[i],hi=box.max[i]+radius-a[i];
    if(Math.abs(d)<epsilon){if(lo>0||hi<0)return false;continue;}
    low=Math.max(low,Math.min(lo/d,hi/d));
    high=Math.min(high,Math.max(lo/d,hi/d));
    if(low>high)return false;
  }
  return true;
}
export const cm=x=>Number(x.toFixed(1))+' cm';
export function pose(m,d,s){
  const base=baseFor(m,d),mount=base.mounts.find(x=>x.id===d.rig.mount);
  const origin=mount.origin(s,d),target=m.rig.tip(s,d);
  const delta=sub(target,origin),distance=norm(delta),links=d.rig.links;
  const vectors=solve(links,delta,mount.pole??base.pole);
  const points=[origin];
  for(const v of vectors)points.push(add(points.at(-1),v));
  const gap=norm(sub(target,points.at(-1))),total=sum(links.map(l=>l.length));
  const inner=Math.max(0,...links.filter(l=>types.get(l.type).axis===undefined).map(l=>2*l.length-total));
  let error='',collision=0;
  if(gap>.05){
    if(distance>total+.05)error='Short by '+cm(distance-total)+'. Lengthen a link or move the base closer.';
    else if(distance<inner-.05)error='Too close to fold. Minimum reach is '+cm(inner)+'. Shorten the longest link or extend another.';
    else {
      const axis=['sideways','vertically','in depth'].findIndex((_,i)=>Math.abs(delta[i])>.05&&links.every(l=>{
        const j=types.get(l.type);
        return j.axis!==undefined?j.axis!==i:j.normal===i;
      }));
      error='Wrist misses by '+cm(gap)+'. '+(axis<0?'Try another joint, length or mount.':'Add a joint that moves '+['sideways','vertically','in depth'][axis]+'.');
    }
  }else{
    for(const box of m.rig.obstacles?.(s,d)??[]){
      const j=points.findIndex((p,i)=>i>0&&hits(points[i-1],p,box,m.rig.size));
      if(j>0){
        collision=j;
        error='Link '+j+' hits '+box.label+'. Change its length or move the mount.';
        break;
      }
    }
  }
  return {points,target,distance,total,gap,collision,error,valid:!error};
}

export function interpolate(start,end,t){
  const result={};
  for(const k of Object.keys(end))result[k]=start[k]+(end[k]-start[k])*t;
  return result;
}
export function checkMove(m,d,start,end){
  for(let i=1;i<=10;i++){
    const state=i===10?end:interpolate(start,end,i/10);
    const {error}=pose(m,d,state);
    if(error)return {error,state};
  }
  return null;
}
