// The jaws reach ahead of the carriage. Top suction sits directly below it.
export const jawReach=design=>design.tool==='jaws'?15:0;

// Countertop coordinates in centimetres. Insert the cradle from the front
// through the gap in the rest, then keep the wrist on the tilting tool.
export const shoulder=[0,65,-21];
export function socketDepth(s){
  const approach=Math.max(0,1-Math.abs(s.x)/30)*Math.min(1,Math.max(0,(38-s.y)/21));
  return s.z+15*approach*(1-(s.held||0));
}
export function wrist(s){
  const a=-1.1*(s.tilt||0);
  return [s.x-7*Math.cos(a)-6*Math.sin(a),s.y-7*Math.sin(a)+6*Math.cos(a),socketDepth(s)+9];
}

// Coordinates are world cm, including any motion of the whole base. Use the
// same socket for the visible attachment and for the student's linkage.
const fixed=(id,label,x,y,z)=>({id,label,origin:()=>[x,y,z]});
// Bend diagonally away from the chassis so the elbow stays to one side
// even with the retracted fingers nearly above the mounting post.
const deck=(id,label,x,y,z)=>({id,label,origin:s=>[s.x+x,y,s.z+z],pole:[x>0?1:-1,1,1]});
const carriage=(id,label,x)=>({id,label,origin:s=>[x,s.y+15,21]});
export function mounting(spec,d){
  const base=spec.bases.find(b=>b.id===d.rig.base);
  return base.mounts.find(m=>m.id===d.rig.mount);
}
const floor={min:[-140,-100,-140],max:[140,0,140],label:'floor'};

export const parcelRig={
  size:2.6,max:100,hide:['reach'],
  tip:(s,d)=>[s.x,s.y+28,s.z-s.reach+jawReach(d)],
  bases:[
    {id:'wheels',label:'Wheeled rover',hint:'Keep the arm low on a four-wheel deck. A rear mount needs more reach.',start:[50,50],
      mounts:[deck('centre','Deck centre',0,26,0),deck('rear','At the rear',0,26,12),deck('side','Right edge',12,26,0)]},
    {id:'tracks',label:'Tracked rover',hint:'A raised post gives the links more room above the parcel when using suction.',start:[49,49],
      mounts:[deck('centre','Centre post',0,38,0),deck('left','Left post',-12,38,6),deck('right','Right post',12,38,6)]}
  ],
  obstacles:s=>[floor,{min:[66,0,-27],max:[98,26,5],label:'red boots'},
    ...(s.held?[{min:[s.x-14,s.y,s.z-s.reach-11],max:[s.x+14,s.y+22,s.z-s.reach+11],label:'parcel'}]:[]),
    {min:[-123,0,-54],max:[-44,114,-47],label:'left door frame'},
    {min:[44,0,-54],max:[123,114,-47],label:'right door frame'},
    {min:[-117,37,-42],max:[-47,43,0],label:'bench top'}]
};

export const pantryDepth=(s,d)=>d.travel-18-d.travel*s.inside;
export const pantryRig={
  size:1.8,max:80,hide:['rail'],
  tip:(s,d)=>[0,s.y+15,pantryDepth(s,d)+20],
  bases:[
    {id:'cabinet',label:'Cabinet bracket',hint:'Bolt the joint to a divider. The arm must reach both shelves from one spot.',start:[32,32],pole:[0,0,1],
      mounts:[fixed('left','Left divider',-31,77,9),fixed('right','Right divider',31,77,9),
        {...fixed('high','Upper left',-31,105,9),start:[43,43]}]},
    {id:'post',label:'Floor column',hint:'Place a fixed post in front of the cabinet to leave the shelves free.',start:[33,33],pole:[0,0,1],
      mounts:[fixed('left','Left of the ledge',-35,77,24),fixed('right','Right of the ledge',35,77,24)]},
    {id:'rail',label:'Vertical rail',hint:'Ride up and down with the box. Shorter links can now span the gap.',start:[24,24],pole:[0,0,1],
      mounts:[carriage('left','Left rail',-35),carriage('right','Right rail',35)]}
  ],
  obstacles:(s,d)=>[floor,{min:[-26,52,-40],max:[26,56,-10],label:'centre shelf'},
    ...(s.held?[{min:[-10,s.y,pantryDepth(s,d)-6],max:[10,s.y+30,pantryDepth(s,d)+6],label:'carton'}]:[]),
    {min:[-72,147,-46],max:[72,151,1],label:'cabinet top'},
    ...[20,96].map(y=>({min:[-69,y-4,-42],max:[69,y,0],label:'shelf at '+y+' cm'}))]
};

export const waterRig={
  size:1.9,max:85,hide:['upper','fore'],tip:wrist,
  bases:[
    {id:'cabinet',label:'Cabinet face',hint:'Fasten the arm to the centre strip to keep both doors free.',start:[41,41],pole:[-.65,.35,1],
      mounts:[fixed('low','Lower bracket',0,64,-11),fixed('high','Upper bracket',0,81,-11)]},
    {id:'counter',label:'Counter pedestal',hint:'A short post near the sink saves reach at the tap but takes up counter space.',start:[39,39],pole:[-.2,1.5,1],
      mounts:[fixed('sink','Beside the sink',-20,25,-5),{...fixed('window','Beside the plant',20,25,-5),pole:[0,-.5,1]}]},
    {id:'under',label:'Under the cabinet',hint:'Suspend the joint underneath the cupboard, clear of the counter.',start:[43,43],pole:[0,0,1],
      mounts:[fixed('near','Near the window',-14,49,-25),{...fixed('far','Above the tap',-43,49,-25),pole:[-.8,1.5,1]}]}
  ],
  obstacles:s=>[{min:[-84,-32,-42],max:[84,0,37],label:'countertop'},
    // A small central box stays inside the pitcher as the tool rolls.
    {min:[s.x*s.held-4,6+(s.y-11)*s.held,12],max:[s.x*s.held+4,16+(s.y-11)*s.held,20],label:'pitcher'},
    {min:[-45,0,-14],max:[-41,34,-10],label:'tap post'},
    {min:[-45,34,-10],max:[-41,39,17],label:'spout'},
    {min:[-45,28,13],max:[-41,34,18],label:'tap opening'},
    {min:[-80,57,-39],max:[6,91,-20],label:'cupboard'}]
};
