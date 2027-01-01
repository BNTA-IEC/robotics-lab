// Centimetres in the model. Draw the nominal insertion position so the gaps
// remain easy to measure while the three-dimensional simulation moves.
const ink='#244856', teal='#0a756c', tool='#efb250', edge='#99520f';
const line=(x1,y1,x2,y2,stroke=ink,dash='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="1.3" stroke-dasharray="${dash}"/>`;
const note=(x,y,s,fill=ink,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="13" font-weight="600" fill="${fill}">${s}</text>`;
const bar=(x,y,w,h,colour=tool,outline=edge)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="${colour}" stroke="${outline}" stroke-width="1.3"/>`;
function dimension(x1,x2,y,label,above=true){
 return line(x1,y,x2,y,teal)+line(x1,y-4,x1,y+4,teal)+line(x2,y-4,x2,y+4,teal)+note((x1+x2)/2,y+(above?-5:15),label,teal);
}
function vase(d,top,contact){
 const {gap,length}=d;
 if(top){
  const mid=150,s=5.4,cy=91,inside=gap*s/2,bridgeY=cy+9*s,tip=bridgeY-length*s;
  const ring=(r,fill,line,dash)=>`<circle cx="${mid}" cy="${cy}" r="${r*s}" fill="${fill}" stroke="${line}" stroke-dasharray="${dash}" stroke-width="1.4"/>`;
  return ring(7.5,'#f4dacf','#bf7058','5 3')+ring(3.5,'#d9805e','#934025','')+
    line(69,cy,231,cy,ink,'3 4')+note(64,cy+5,'Centre',ink,'end')+
    bar(mid-inside-1.5*s,tip,1.5*s,length*s)+bar(mid+inside,tip,1.5*s,length*s)+
    bar(mid-inside-1.5*s,bridgeY,2*inside+3*s,2*s)+dimension(mid-inside,mid+inside,16,gap+' cm',false)+
    line(227,tip,227,bridgeY,edge)+line(223,tip,231,tip,edge)+line(223,bridgeY,231,bridgeY,edge)+
    note(234,(tip+bridgeY)/2+4,length+' cm',edge,'start');
 }
 const s=6,mid=145,base=135,h=gap*s/2;
 const edgeY=base-(contact??2)*s;
 const labelY=edgeY>72?edgeY-18:edgeY+28;
 return `<path d="M100 27H190L163 135H127Z" fill="#f8d0bd" stroke="#a9492f" stroke-width="1.6"/>`+
  line(62,base,228,base)+line(mid,30,mid,base,'#875745','3 3')+
  dimension(100,190,20,'15 cm')+dimension(127,163,142,'6 cm',false)+
  line(mid-h,edgeY,mid+h,edgeY,'#944127','3 2')+line(mid+h,edgeY,218,edgeY,'#944127','3 2')+
  note(221,edgeY+4,(contact??2)+' cm up',ink,'start')+
  bar(mid-h-9,edgeY,9,6)+bar(mid+h,edgeY,9,6)+
  line(mid-h,edgeY,mid-h,labelY,edge,'3 3')+line(mid+h,edgeY,mid+h,labelY,edge,'3 3')+
  dimension(mid-h,mid+h,labelY,gap+' cm')+
  (contact?[mid-h,mid+h].map(x=>`<circle cx="${x}" cy="${edgeY}" r="4" fill="${teal}" stroke="white"/>`).join(''):'')+
  note(9,90,'18 cm',ink,'start')+line(57,27,57,135)+line(52,27,62,27)+line(52,135,62,135);
}
function mug(d,side){
 const {offset,lip}=d;
 if(side){
  // Section through the handle in the direction of insertion.
  const x=z=>128+z*10,y=h=>142-10*h;
  return bar(x(-1),y(9.5),20,15,'#75b8c5','#205e78')+bar(x(-1),y(3),20,15,'#75b8c5','#205e78')+
   bar(x(-3),y(5.5),120,10)+bar(x(-3),y(5.5+lip),10,lip*10)+
   line(60,y(5.5),97,y(5.5),edge)+line(60,y(5.5+lip),97,y(5.5+lip),edge)+line(67,y(5.5),67,y(5.5+lip),edge)+
   note(59,y(5.5+lip/2)+4,lip+' cm',edge,'end')+
   note(156,28,'Handle crossbar')+line(128,32,128,46)+
   note(220,151,'Insert from right',ink)+line(192,127,245,127)+line(192,127,201,122)+line(192,127,201,132)+
   line(171,y(8),171,y(3),teal,'2 3')+note(187,78,'5 cm opening',teal,'start');
 }
 const origin=90,s=10,y=h=>139-h*s,x=v=>origin+s*v;
 return `<path d="M50 29H130V44H195V124H130V139H50ZM130 59H180V109H130Z" fill="#8dcbd8" stroke="#246178" stroke-width="1.7" fill-rule="evenodd"/>`+
  line(origin,29,origin,143,ink,'3 3')+note(origin,156,'Centre')+
  dimension(x(4),x(9),22,'5 cm')+line(x(9),26,x(9),44,teal,'3 2')+line(x(4),26,x(4),44,teal,'3 2')+
  bar(x(4),y(4.5),10,10,'#749197',ink)+bar(x(offset-.75),y(5.5+lip),15,10+10*lip)+
  line(x(offset),y(5.5+lip),x(offset),43,teal,'2 2')+dimension(origin,x(offset),70,offset+' cm')+
  line(209,y(8),209,y(3),ink)+line(205,y(8),213,y(8))+line(205,y(3),213,y(3))+note(217,87,'5 cm',ink,'start');
}
export function drawing(task,design,alt,contact=null){
 const isVase=task==='vase';
 const label=isVase?(alt?'Top view':'Front view'):(alt?'Side section':'Front view');
 const caption=isVase?(alt?'The tips must pass the centre line.':'At entry, radius 3.5 cm means 7 cm across.'):(alt?'The lip must clear the upper bar.':'Hook width 1.5 cm · handle opening 5 × 5 cm');
 const art=isVase?vase(design,alt,contact):mug(design,alt);
 const result=contact&&!alt?`Contact at ${contact} cm · radius ${design.gap/2} cm`:caption;
 return {label,caption:result,toggle:alt?'Front view':isVase?'Top view':'Side view',
  svg:`<svg viewBox="0 0 300 162" role="img" aria-label="${label}. ${result}" xmlns="http://www.w3.org/2000/svg">${art}</svg>`};
}
