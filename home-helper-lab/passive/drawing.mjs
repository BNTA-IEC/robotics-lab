// Dimensions in centimetres. Draw nominal insertion in two projections.
// A projection can show overlapping parts. Only the simulation tests contact.
const ink='#244856', teal='#0a756c', tool='#efb250', edge='#99520f';
const line=(x1,y1,x2,y2,stroke=ink,dash='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="1.3" stroke-dasharray="${dash}"/>`;
const note=(x,y,s,fill=ink,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="13" font-weight="600" fill="${fill}">${s}</text>`;
const bar=(x,y,w,h,colour=tool,outline=edge)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${colour}" stroke="${outline}" stroke-width="1.3"/>`;
const ring=(x,y,r,fill,outline,dash='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${outline}" stroke-dasharray="${dash}" stroke-width="1.4"/>`;
function dimension(x1,x2,y,label,above=true){
 return line(x1,y,x2,y,teal)+line(x1,y-4,x1,y+4,teal)+line(x2,y-4,x2,y+4,teal)+note((x1+x2)/2,y+(above?-5:15),label,teal);
}
function height(x,y1,y2,label,left=true,c=ink){
 return line(x,y1,x,y2,c)+line(x-4,y1,x+4,y1,c)+line(x-4,y2,x+4,y2,c)+note(x+(left?-8:8),(y1+y2)/2+4,label,c,left?'end':'start');
}
function front(vase,d,fork,contact){
 const scale=vase?6:9.5,mid=vase||fork?145:113,base=135;
 const x=v=>mid+scale*v,y=v=>base-scale*v;
 const shape=vase
  ? `<path d="M${x(-7.5)} ${y(18)}H${x(7.5)}L${x(3)} ${base}H${x(-3)}Z" fill="#f8d0bd" stroke="#a9492f" stroke-width="1.6"/>`
  : `<path d="M${x(-4)} ${y(11)}H${x(4)}V${y(9.5)}H${x(10.5)}V${y(1.5)}H${x(4)}V${base}H${x(-4)}ZM${x(4)} ${y(8)}H${x(9)}V${y(3)}H${x(4)}Z" fill="#8dcbd8" stroke="#246178" stroke-width="1.7" fill-rule="evenodd"/>`;
 const dimensions=vase
  ? height(61,y(18),base,'18 cm')+dimension(x(-7.5),x(7.5),20,'15 cm')+dimension(x(-3),x(3),142,'6 cm',false)
  : height(fork?58:60,y(11),base,'11 cm')+dimension(x(-4),x(4),22,'8 cm')+
    dimension(x(4),x(9),22,'5 cm')+line(x(9),26,x(9),y(9.5),teal,'3 2')+
    (!fork?height(231,y(8),y(3),'5 cm',false):'');
 if(!d)return shape+dimensions+line(mid,33,mid,base,ink,'3 3')+line(65,base,237,base);
 if(fork){
  const h=d.gap/2,top=y(contact??2),labelY=top>72?top-18:top+31;
  // In front view the tine ends are 1.5 × 1 cm rectangles. The grey
  // centre line and tool projection are drawn behind dimension text.
  return shape+dimensions+line(mid,y(vase?18:11),mid,base,ink,'3 3')+
   line(x(-h),top,x(h),top,edge,'3 2')+
   (vase?line(x(h),top,218,top,edge,'3 2')+note(221,top+4,(contact??2)+' cm up',ink,'start'):'')+
   bar(x(-h-1.5),top,1.5*scale,scale)+bar(x(h),top,1.5*scale,scale)+
   line(x(-h),top,x(-h),labelY,edge,'3 3')+line(x(h),top,x(h),labelY,edge,'3 3')+
   bar(mid-27,labelY-17,54,14,'#f2f7f6','none')+dimension(x(-h),x(h),labelY,d.gap+' cm')+
   (contact?[x(-h),x(h)].map(cx=>ring(cx,top,4,teal,'white')).join(''):'');
 }
 const pos=x(d.offset),level=vase?49:143;
 return shape+dimensions+line(mid,vase?level:y(11),mid,Math.max(level,base),ink,'3 3')+
  bar(x(4),y(4.5),scale,scale,'#749197',ink)+
  bar(x(d.offset-.75),y(5.5+d.lip),1.5*scale,(1+d.lip)*scale)+
  line(pos,vase?y(5.5+d.lip):y(4.5),pos,level,teal,'2 2')+
  (vase?bar((mid+pos)/2-28,level-18,56,15,'#f2f7f6','none'):'')+
  dimension(mid,pos,level,d.offset+' cm',vase);
}
function plan(vase,d,fork){
 const mid=145,s=5.2,cy=91,x=v=>mid+v*s,z=v=>cy+v*s;
 let object;
 if(vase){
  const r=fork?3.5:3+(5.5+d.lip)/4;
  object=ring(mid,cy,7.5*s,'#f4dacf','#bf7058','5 3')+ring(mid,cy,r*s,'#d9805e','#934025');
 }else{
  object=bar(x(3.5),z(-1),7*s,2*s,'#8dcbd8','#246178')+ring(mid,cy,4*s,'#8dcbd8','#246178');
 }
 const centre=line(69,cy,215,cy,ink,'3 4')+note(64,cy+5,'Centre',ink,'end');
 if(fork){
  const h=d.gap/2,tip=z(9-d.length);
  return object+centre+bar(x(-h-1.5),tip,1.5*s,d.length*s)+bar(x(h),tip,1.5*s,d.length*s)+
   bar(x(-h-1.5),z(9),(d.gap+3)*s,2*s)+dimension(x(-h),x(h),18,d.gap+' cm')+
   height(225,tip,z(9),d.length+' cm',false,edge);
 }
 // Top projection of the lower guide, the offset rail and raised lip.
 return object+centre+bar(x(4),z(-1.5),s,12.5*s,'#749197',ink)+
  bar(x(d.offset-.75),z(-3),1.5*s,12*s)+bar(x(d.offset-.75),z(-3),1.5*s,s,'#cf7c1f')+
  bar(x(-1),z(9),(d.offset+1.75)*s,2*s)+dimension(mid,x(d.offset),21,d.offset+' cm')+
  line(mid,25,mid,cy,teal,'3 3')+line(x(d.offset),25,x(d.offset),z(-3),teal,'3 3')+
  line(x(d.offset+.75),z(-2.5),221,57,edge)+note(225,61,'Lip',edge,'start');
}
function section(d){
 const {lip}=d,x=z=>128+z*10,y=h=>142-10*h;
 return bar(x(-1),y(9.5),20,15,'#75b8c5','#205e78')+bar(x(-1),y(3),20,15,'#75b8c5','#205e78')+
  bar(x(-3),y(5.5),120,10)+(lip?bar(x(-3),y(5.5+lip),10,lip*10):'')+
  line(68,y(5.5),97,y(5.5),edge)+line(68,y(5.5+lip),97,y(5.5+lip),edge)+height(68,y(5.5),y(5.5+lip),lip+' cm',true,edge)+
  note(156,28,'Handle crossbar')+line(128,32,128,46)+
  note(220,151,'Insert from right')+line(192,127,245,127)+line(192,127,201,122)+line(192,127,201,132)+
  line(171,y(8),171,y(3),teal,'2 3')+note(187,78,'5 cm opening',teal,'start');
}
export function drawing(task,design,alt,contact=null){
 const vase=(task.id||task)==='vase',fork=design&&(design.tool==='fork'||(!design.tool&&'gap' in design));
 const alternative=!!design&&alt,side=!vase&&!fork;
 const label=alternative?(side?'Side section':'Top view'):'Front view';
 const toggle=!design?'':alternative?'Front view':side?'Side view':'Top view';
 const bearing=vase&&fork&&Number.isFinite(contact)?contact:null;
 const art=alternative?(side?section(design):plan(vase,design,fork)):front(vase,design,fork,bearing);
 let caption;
 if(!design)caption=vase?'Vase · rim width 15 cm · base width 6 cm':'Mug · body width 8 cm · handle opening 5 × 5 cm';
 else if(bearing&&!alternative)caption=`Contact at ${bearing} cm · radius ${design.gap/2} cm`;
 else if(fork)caption=alternative?'Tine length measured from the bridge':'Fork cross-section · 2 cm above the table';
 else if(vase)caption=alternative?'Dashed rim · solid section at lip height':'Hook rail and side guide at entry';
 else caption=alternative?'Lip height measured from the rail':'Hook width 1.5 cm · handle opening 5 × 5 cm';
 return {label,caption,toggle,svg:`<svg viewBox="0 0 300 162" role="img" aria-label="${label}. ${caption}" xmlns="http://www.w3.org/2000/svg">${art}</svg>`};
}
