import {parcelScene, pantryScene, waterScene} from './indoor-scenes.mjs';
import {shoulder,wrist,jawReach,parcelRig,pantryRig,waterRig} from './indoor-layout.mjs';

const slider=(key,label,min,max,step,value,hint)=>({key,label,min,max,step,value,hint,unit:'cm'});
const move=(id,label,hint,group='Move')=>({id,label,hint,group});
const action=(id,label,hint)=>move(id,label,hint,'Tool');
const tool=(id,label,hint)=>({id,label,hint});
const ok=(s,delta,message)=>({state:{...s,...delta},message});
const fail=(state,message)=>({state,message,error:true});
const socket=(d)=>d.tool ? null : 'Choose an attachment before picking up the load.';
const cargo=(jaws,pad)=>[tool('jaws','Padded jaws',jaws),tool('cup','Suction cup',pad)];
const grip=action('grip','Grip','Close the jaws or start suction at the load.');
const release=action('release','Release','Set the load on a support before letting go.');

// Dimensions are in centimetres. y always denotes the bottom of a carried
// object, so the same support tests work for side and top contact.
const parcel={
 rig:parcelRig,
 id:'parcel', title:'Bring the parcel inside', robot:'Mobile manipulator',room:'Entryway',
 goal:'Move the parcel from the outside mat to the bench on the left.',
 hazard:'Stay clear of the red boots and retract before driving. The door is open.',
 park:'Return to the amber bay on the right with the empty tool retracted at 26 cm.',
 params:[
   slider('reach','Slide reach',50,90,5,80,'Reach 75 cm with the slide and attachment combined.'),
   slider('lift','Lift limit',35,70,5,55,'The bench is 43 cm high. Leave room to pass above it.')
 ],
 tools:cargo('Grip both sides. The fingers add 15 cm of forward reach.','Lift by the flat top. The cup sits directly under the wrist.'),
 commands:[
   move('left','Drive left','Move one bay to the left.'),
   move('right','Drive right','Move one bay to the right.'),
   move('forward','Drive forward','Travel from the bench row toward the doorway.'),
   move('back','Drive back','Return from the doorway to the bench row.'),
   move('out','Extend','Reach toward the loading point, up to 75 cm.'),
   move('in','Retract','Pull the tool back to the base.'),
   move('up','Lift','Raise the tool to its design limit.'),
   move('down','Lower','Lower to the local support, or to 26 cm when retracted.'),
   grip,release
 ],
 example:{design:{tool:'jaws',reach:80,lift:55},steps:['left','forward','out','down','grip','up','in','back','left','out','down','release','in','down','right','right']},
 initial:()=>({x:82,z:54,y:26,reach:19,held:0,delivered:0}),
 step(s,cmd,d){
   const atDoor=s.x===0&&s.z===-14,atBench=s.x===-82&&s.z===54;
   const put=s.delivered?atBench:atDoor;
   const surface=atBench?43:1;
   if(['left','right','forward','back'].includes(cmd)){
     if(s.reach>19)return fail(s,'The tool sticks out. Retract it before driving.');
     const x=s.x+(cmd==='left'?-82:cmd==='right'?82:0);
     const z=s.z+(cmd==='forward'?-68:cmd==='back'?68:0);
     if(Math.abs(x)>82||z>54||z< -14)return fail(s,'That move leaves the entryway. Check the floor markings.');
     if(z<0&&x!==0)return fail(s,x>0?'The red boots block that bay. Approach the door along the middle lane.':'The bench blocks that lane. Stay on the front row.');
     return ok(s,{x,z},z<0?'Facing the parcel mat.':x<0?'Facing the bench.':x>0?'Back in the amber bay.':'In the middle lane facing the door.');
   }
   if(cmd==='out'){
     if(s.reach!==19)return fail(s,'The tool is already extended.');
     if(!atBench&&!atDoor)return fail(s,s.x===82?'The tool would hit the boots.':'Drive forward to the doorway or left to the bench.');
     if(s.y<surface||(s.y===surface&&s.held))return fail(s,'The box would hit the bench edge. Lift above 43 cm before extending.');
     if(put&&!s.held&&s.y<surface+22)return fail(s,'The tool would hit the parcel. Lift first.');
     const reach=d.rig?75:Math.min(75,d.reach+jawReach(d));
     return ok(s,{reach},reach<75?'The slide stops short. The centre is 75 cm away.':'Slide over the loading point.');
   }
   if(cmd==='in'){
     if(s.reach===19)return fail(s,'Already tucked in.');
     if(s.held&&s.y<=surface)return fail(s,'Lift the parcel clear of its support before pulling it back.');
     if(s.y<19)return fail(s,'The tool would hit the chassis. Lift first.');
     return ok(s,{reach:19},'Tool retracted. The base can move.');
   }
   if(cmd==='up'){
     if(s.y>=d.lift)return fail(s,'Lift limit reached. Increase the lift limit if more clearance is needed.');
     return ok(s,{y:d.lift},'Raised to '+d.lift+' cm.');
   }
   if(cmd==='down'){
     const y=s.reach===19?26:surface;
     if(s.y<=y)return fail(s,'The lift cannot lower any farther here.');
     if(s.reach>19&&s.reach<75)return fail(s,'Too short to align. Slide and attachment together must reach 75 cm.');
     return ok(s,{y},s.reach===19?'Lift at parking height.':atBench?'At bench level.':'At mat level.');
   }
   if(cmd==='grip'){
     if(socket(d))return fail(s,socket(d));
     if(s.held)return fail(s,'The parcel is already held.');
     if(!put||s.reach!==75||s.y!==surface)return fail(s,'The tool missed. Align over the parcel and lower to its support.');
     return ok(s,{held:1,delivered:0},'Parcel secured. Lift before retracting.');
   }
   if(cmd==='release'){
     if(!s.held)return fail(s,'No parcel is attached.');
     if(s.reach!==75||s.y!==surface)return fail(s,'The parcel would drop. Lower it onto the bench or mat first.');
     return ok(s,{held:0,delivered:+atBench},atBench?'Parcel delivered. Leave the bench clear and park.':'Parcel returned to the mat.');
   }
   return fail(s,'Unknown entryway movement.');
 },
 status(s){
   const done=!!s.delivered,parked=s.x===82&&s.z===54&&s.y===26&&s.reach===19&&!s.held;
   return {done,parked,message:done?(parked?'Parcel on the bench. Doorway clear.':'Delivery complete. Retract, lower to 26 cm and return to the right bay.'):s.held?'Lift above the bench, retract and bring the box to the left bay.':'Approach the outside mat along the middle lane.'};
 },
 scene:parcelScene
};

// The box centre travels from z = -18 in the cupboard to z = -18 + travel.
// The cabinet front is at z = 0. The 12 cm deep box needs 6 cm of clearance.
const heights=[20,28,96,104];
const pantry={
 rig:pantryRig,
 id:'pantry',title:'Lower the cereal box',robot:'Pantry lift',room:'Pantry',
 goal:'Move the cereal box from the high shelf to the green serving ledge below.',
 hazard:'Each shelf has a raised lip. Lift the box above the lip before pulling it out.',
 park:'Leave the empty carriage pulled out at the bottom stop, clear of the ledge.',
 params:[
   slider('rail','Highest stop',84,120,4,108,'High shelf at 96 cm plus an 8 cm lift to clear the lip.'),
   slider('travel','Pull-out travel',18,42,3,33,'From 18 cm inside the unit, pull the entire 12 cm deep box clear.')
 ],
 tools:cargo('Grip both sides. Finger tips extend 3 cm past the back of the box.','Meet the flat front face, keeping the back clear.'),
 commands:[
   move('up','Up one stop','Rise to the next ledge or clearance height.'),
   move('down','Down one stop','Descend to the next ledge or clearance height.'),
   move('in','Reach in','Slide into the cupboard toward the shelf.'),
   move('out','Pull out','Draw the tool out toward the front of the cupboard.'),
   grip,release
 ],
 example:{design:{tool:'cup',rail:108,travel:33},steps:['up','up','in','grip','up','out','down','down','in','down','release','out']},
 initial:()=>({y:20,inside:0,held:0,delivered:0}),
 step(s,cmd,d){
   const shelf=s.y===20||s.y===96, itemY=s.delivered?20:96;
   if(cmd==='up'||cmd==='down'){
     const y=heights[heights.indexOf(s.y)+(cmd==='up'?1:-1)];
     if(!y)return fail(s,'The carriage is already at the end of its rail.');
     if(!d.rig&&y>d.rail)return fail(s,'The rail ends below the '+y+' cm stop. Increase the highest stop.');
     if(!s.inside&&s.held&&d.travel<=24)return fail(s,'The back of the carton clips the shelf. Pull more than 24 cm clear.');
     if(Math.max(y,s.y)===96){
       if(s.inside)return fail(s,'The shelf is in the path. Pull out before changing shelves.');
       if(d.tool==='jaws'&&d.travel<=27)return fail(s,'The fingertips would scrape a shelf. Allow more than 27 cm of pull-out travel or switch to front suction.');
     }
     if(s.inside&&!s.held&&Math.min(y,s.y)===itemY)return fail(s,'The empty tool would scrape the box. Pull out first.');
     return ok(s,{y},'Carriage at '+y+' cm. '+([20,96].includes(y)?'Level with the shelf.':'Above the lip.'));
   }
   if(cmd==='in'||cmd==='out'){
     const inside=+(cmd==='in');
     if(s.inside===inside)return fail(s,inside?'The tool is already inside.':'Already pulled out.');
     if(shelf&&s.held)return fail(s,'The 5 cm lip blocks the box. Lift one stop before sliding.');
     return ok(s,{inside},inside?'Tool inside the pantry.':'Tool pulled out.');
   }
   if(cmd==='grip'){
     if(socket(d))return fail(s,socket(d));
     if(s.held)return fail(s,'Already holding the carton.');
     if(!s.inside||s.y!==itemY)return fail(s,'Align with the base of the carton and reach in before gripping.');
     return ok(s,{held:1,delivered:0},'Box secured. The lip still blocks the shelf.');
   }
   if(cmd==='release'){
     if(!s.held)return fail(s,'The tool is empty.');
     if(!s.inside||!shelf)return fail(s,'No support here. Reach in and lower the box onto a shelf.');
     return ok(s,{held:0,delivered:+(s.y===20)},s.y===20?'Box on the serving ledge. Pull out to park.':'Box back on the high shelf.');
   }
   return fail(s,'Unknown lift movement.');
 },
 status(s){
   const done=!!s.delivered,parked=s.y===20&&!s.inside&&!s.held;
   return {done,parked,message:done?(parked?'Cereal within reach. Lift parked.':'Pull out and return to the bottom stop.'):s.held?'Use the clearance stops to pass the lips, then lower the carton to 20 cm.':'Find the box at 96 cm. The stops are 20, 28, 96 and 104 cm.'};
 },
 scene:pantryScene
};

const levels=[11,17,38];
const stations=[-43,0,32];
const direction=(x,y,z)=>({x,y,z});
const water={
 rig:waterRig,
 id:'water',title:'Water the herbs',robot:'Six-axis arm',room:'Kitchen',
 goal:'Fill the pitcher under the tap, water the basil and return the empty pitcher to its rest.',
 hazard:'Travel low under the spout, then lift in the centre to clear the plant.',
 park:'Set the pitcher down, release it and fold the arm against the cabinet.',
 params:[
   slider('upper','Upper arm',30,50,2,44,'The upper arm and forearm together must reach the tap.'),
   slider('fore','Forearm',30,50,2,44,'Allow enough reach to carry the pitcher beneath the spout.')
 ],
 tools:[tool('hook','Handle hook','Can lift by the handle. A free handle can swing.'),tool('cradle','Tilting cradle','Supports the pitcher as the wrist turns.')],
 commands:[
   move('deploy','Unfold','Swing out above the pitcher rest.','Control'),
   move('down','Lower','Descend one level to tap or pickup height.'),
   move('up','Raise','Rise one level to tap or plant height.'),
   move('left','Swing left','Move one station left toward the tap.'),
   move('right','Swing right','Move one station right toward the basil.'),
   action('grip','Take pitcher','Attach to the pitcher at its rest.'),
   action('fill','Fill','Dispense one measure of water under the tap.'),
   action('pour','Tilt to pour','Tip the wrist to water the plant.'),
   action('level','Right pitcher','Turn the pitcher upright for transport.'),
   action('release','Release','Leave the pitcher on its rest.'),
   move('park','Fold away','Fold the empty arm from high above the pitcher rest.','Control')
 ],
 example:{design:{tool:'cradle',upper:44,fore:44},steps:['deploy','down','down','grip','up','left','fill','right','up','right','pour','level','left','down','down','release','up','up','park']},
 initial:()=>({x:0,y:42,z:-7,park:1,held:0,full:0,watered:0,tilt:0}),
 step(s,cmd,d){
   if(cmd==='deploy')return s.park?ok(s,{...direction(0,38,16),park:0},'Above the pitcher rest.'):fail(s,'The arm is already unfolded.');
   if(s.park)return fail(s,'Unfold the arm before moving the wrist.');
   if(s.tilt&&cmd!=='level')return fail(s,'Right the pitcher before moving away.');
   if(cmd==='park'){
     if(s.held||s.x!==0||s.y!==38)return fail(s,'Leave the pitcher on its rest. Raise the empty tool to the top centre before folding.');
     return ok(s,{...direction(0,42,-7),park:1},'Arm folded. The sink is clear.');
   }
   if(['up','down','left','right'].includes(cmd)){
     const x=stations[stations.indexOf(s.x)+(cmd==='left'?-1:cmd==='right'?1:0)];
     const y=levels[levels.indexOf(s.y)+(cmd==='up'?1:cmd==='down'?-1:0)];
     if(x===undefined||y===undefined)return fail(s,'That move goes beyond the workspace. Try another direction.');
     if(s.y===11&&s.x!==x)return fail(s,'The pitcher rest is in the way. Lift one level before swinging.');
     if(x<0&&y!==17)return fail(s,'The tap blocks this move. Travel below the spout at the middle height.');
     if(x>0&&y!==38)return fail(s,'The pot and leaves are in the way. Swing over from the highest level.');
     if(!d.rig){
       const to=wrist({...s,x,y});
       const need=Math.hypot(...to.map((n,i)=>n-shoulder[i]));
       if(need>d.upper+d.fore)return fail(s,'This station needs '+Math.ceil(need)+' cm of combined arm length. Increase the reach.');
     }
     return ok(s,{x,y},x<0?'Under the tap.':x>0?'Above the basil.':y===11?'At the pitcher rest.':y===17?'At tap height in the centre.':'At plant height in the centre.');
   }
   if(cmd==='grip'){
     if(socket(d))return fail(s,socket(d));
     if(s.held||s.x||s.y!==11)return fail(s,'Take the pitcher at the lowest stop in the centre.');
     return ok(s,{held:1},'Pitcher secured. Raise it to tap height.');
   }
   if(cmd==='release'){
     if(!s.held||s.x||s.y!==11)return fail(s,'Return to the lowest centre stop before releasing the pitcher.');
     return ok(s,{held:0},'Pitcher on its rest.');
   }
   if(!s.held)return fail(s,'Take the pitcher first.');
   if(cmd==='fill'){
     if(s.x!==-43)return fail(s,'Move the pitcher under the tap on the left.');
     if(s.full||s.watered)return fail(s,'One measure is enough. Do not overwater the basil.');
     return ok(s,{full:1},'One measure collected. Keep it level.');
   }
   if(cmd==='pour'){
     if(!s.full)return fail(s,'The pitcher is empty. Fill under the tap first.');
     if(s.x!==32)return fail(s,'The water would spill. Move over the plant before tilting.');
     if(d.tool!=='cradle')return fail(s,'The handle pivots on the hook. Try supporting the base to control the tilt.');
     return {...ok(s,{tilt:1,full:0,watered:1},'The basil has water. Right the pitcher to return.'),duration:1300};
   }
   if(cmd==='level')return s.tilt?ok(s,{tilt:0},'Upright and ready to travel.'):fail(s,'The pitcher is already level.');
   return fail(s,'Unknown arm movement.');
 },
 status(s){
   const done=!!s.watered&&!s.held&&!s.full,parked=!!s.park;
   return {done,parked,message:done?(parked?'Basil watered. Pitcher returned. Sink clear.':'Fold the arm from the highest centre position.'):s.watered?'Return the pitcher to the centre rest and release it.':s.full?'Move right to the centre before lifting to plant height.':'Take the pitcher at the lowest centre stop. Fill at the middle height on the left.'};
 },
 scene:waterScene
};
export default [parcel,pantry,water];
