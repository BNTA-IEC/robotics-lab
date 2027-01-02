import { gardenView, lawnView, paneView } from './outdoor-scenes.mjs';
import { gardenRig, paneRig, lawnRig } from './outdoor-rig.mjs';
import { beds, jawHeight, laneY, laneCount, pad, finishArea, cutter, obstacles, path, heading } from './outdoor-layout.mjs';

const command = (id,label,hint,group='Move') => ({id,label,hint,group});
const param = (key,label,min,max,step,value,hint) => ({key,label,min,max,step,value,hint,unit:'cm'});
const tool = (id,label,hint) => ({id,label,hint});
const fail = (state,message) => ({state,message,error:true});
const move = (s,changes,message,duration=700) => ({state:{...s,...changes},message,duration});
const point = (s,x,z) => s.x===x && s.z===z;
const lock = 'Release the parking lock before moving.';
const busy = 'Already released. Choose a movement.';
const unknown = 'That command is unavailable on this robot.';

const weed = {
  rig:gardenRig,
  id:'weed',title:'Pull a garden weed',robot:'Cartesian gantry',room:'Vegetable garden',
  goal:'Pull the yellow dandelion and carry it into the front-right tub.',
  hazard:'Clear the blue hose and lift the whole root over the lettuce.',
  park:'Raise and open the tool at the back-right corner, then lock it in place.',
  params:[
    param('height','Bridge height',46,72,2,62,'The raised tips hang 32 cm below the bridge. The root adds another 14 cm.'),
    param('gap','Opening',2,12,1,7,'The root is 3 cm thick. Its crown is 6 cm across.'),
    param('depth','Dig depth',2,14,1,7,'Dig below the crown but keep clear of the buried irrigation line at 12 cm.')
  ],
  tools:[
    tool('jaws','Root jaws','Open around the crown and close on the stem. Allow room beside the lettuce.'),
    tool('fork','Weeding fork','Set the tine gap between the root and crown widths. The fork locks under the crown.')
  ],
  commands:[
    command('unlock','Unlock','Release the parking lock at the back-right corner.','Control'),
    command('left','Slide left','Move one column toward the hose.'),
    command('right','Slide right','Move one column toward the tub side.'),
    command('front','Move forward','Move one row toward the front of the bed.'),
    command('back','Move back','Move one row away from the front.'),
    command('down','Dig down','Lower the tool into the soil at this location.'),
    command('hold','Grip root','Engage the tool below the crown.','Tool'),
    command('up','Lift','Raise the tool and anything it holds.'),
    command('drop','Release','Release over the collection tub.','Tool'),
    command('park','Lock at home','Lock the raised tool in its home corner.','Control')
  ],
  example:{design:{tool:'jaws',height:62,gap:7,depth:7},
    steps:['unlock','left','front','down','hold','up','right','front','drop','back','back','park']},
  initial:d=>({x:54,z:-34,y:jawHeight(d),locked:1,held:0,delivered:0,wx:0,wz:0,wy:0}),
  step(s,c,d){
    if(!d.tool)return fail(s,'Choose a weeding tool first.');
    const high=jawHeight(d), raised=s.y===high;
    if(c==='unlock')return s.locked?move(s,{locked:0},'Parking lock released. The weed is in the middle of the bed.',350):fail(s,busy);
    if(s.locked)return fail(s,lock);
    if(c==='park'){
      if(!point(s,54,-34)||!raised||s.held)return fail(s,'Return to the back-right corner with the empty tool raised.');
      return move(s,{locked:1},'Tool locked at home.',350);
    }
    if(c==='down'){
      if(!raised)return fail(s,'The tool is already lowered.');
      if(s.held)return fail(s,'Lowering now would drive the root into the ground. Release above the tub.');
      if(point(s,54,34))return fail(s,'The tool would strike the tub. Empty the raised tool above it.');
      if(!point(s,0,0)||s.delivered)return fail(s,'The weed is in the centre. Lowering here would dig into the bed or a crop.');
      if(d.depth>=12)return fail(s,'At 12 cm the tip reaches the buried pipe. Reduce the dig depth.');
      if(d.tool==='jaws' && d.gap<=6)return fail(s,'The open jaws strike the 6 cm crown. Widen the opening.');
      if(d.gap>10)return fail(s,'The outside of the tool touches neighbouring leaves. Narrow the opening.');
      if(d.tool==='fork' && d.gap<=3)return fail(s,'The fork pinches the 3 cm root. Leave a little more space.');
      return move(s,{y:-d.depth},'Tool lowered '+d.depth+' cm into the soil.');
    }
    if(c==='hold'){
      if(raised||s.held)return fail(s,'Engage once with the tips in the soil.');
      if(d.depth<(d.tool==='fork'?6:4))return fail(s,'The tool is too shallow to hold beneath the crown. Dig deeper.');
      if(d.tool==='fork' && d.gap>=6)return fail(s,'The 6 cm crown slips between the tines. Reduce the fork gap.');
      return move(s,{held:1},'Root secured. Lift vertically before travelling.',410);
    }
    if(c==='up'){
      if(raised)return fail(s,'The tool is already at full height.');
      return move(s,{y:high,wy:s.held?high:s.wy},s.held?'Root tip is '+(high-14)+' cm above the soil. Lettuce is 12 cm tall.':'Tool raised empty.');
    }
    if(c==='drop'){
      if(!s.held||!raised)return fail(s,'Lift the secured weed first.');
      if(!point(s,54,34))return fail(s,'Release here and the weed misses the tub. Move to the front-right corner.');
      return move(s,{held:0,delivered:1,wy:-2},'Weed collected. Return the tool to the back-right corner.');
    }
    const delta={left:[-54,0],right:[54,0],front:[0,34],back:[0,-34]}[c];
    if(!delta)return fail(s,unknown);
    if(!raised)return fail(s,'The tips are buried. Lift vertically before moving sideways.');
    const x=s.x+delta[0], z=s.z+delta[1];
    if(Math.abs(x)>54 || Math.abs(z)>34)return fail(s,'Edge of the bed. Move the other way.');
    // The lowest part of the root sweeps a line between the two carriage stations.
    const clearance=s.y-(s.held?14:0);
    for(const [bx,bz,h,r,name] of beds){
      const dx=bx-Math.max(Math.min(s.x,x),Math.min(bx,Math.max(s.x,x)));
      const dz=bz-Math.max(Math.min(s.z,z),Math.min(bz,Math.max(s.z,z)));
      if(clearance<=h && Math.hypot(dx,dz)<r+3)return fail(s,'Only '+clearance+' cm of clearance. The '+name+' is '+h+' cm high. '+(d.rig?'Reroute around it.':'Raise the bridge or reroute.'));
    }
    if(point({x,z},54,34)&&clearance<=5)return fail(s,'The root catches the 5 cm lip. Raise the bridge.');
    return move(s,{x,z,...(s.held?{wx:x,wz:z}:{})},
      (x<0?'Left':x>0?'Right':'Middle')+' column, '+(z<0?'back':z>0?'front':'middle')+' row.');
  },
  status(s){
    return {done:!!s.delivered,parked:!!s.locked,message:s.delivered?
      (s.locked?'Weed collected and tool parked.':'Return to the back-right corner and lock.'):
      s.locked?'Unlock to leave the parking corner.':s.held?'Lift the whole root and move it to the tub.':
      point(s,0,0)?'Dig, secure the root, then lift.':'Centre the tool on the yellow flower.'};
  },scene:gardenView
};

const glass = {
  rig:paneRig,
  id:'glass',title:'Clean the exterior glass',robot:'Glass climber',room:'Garden window',
  goal:'Wipe the marked pane in full horizontal strips, then return to the yellow corner.',
  hazard:'The left latch projects into the lane. Keep the tether slack and leave no gaps between strips.',
  park:'Return to the lower-left mark and stop the pad. Keep suction on while waiting for collection.',
  params:[
    param('size','Pad height',20,36,2,28,'Tall pads cover more glass. A square pad also extends farther sideways.'),
    param('pitch','Lane spacing',16,36,2,28,'Distance between horizontal passes. The final step stops at the frame.'),
    param('cord','Tether length',106,146,2,134,'The anchor is 116 cm up, above the left lane. The crossing spans 80 cm.')
  ],
  tools:[
    tool('wide','Wide pad','A square cleaning head reaches past the body. Check the latch.'),
    tool('edge','Edge pad','A narrow vertical pad keeps the body clear of the latch. Align the offset edge carefully.')
  ],
  commands:[
    command('start','Start wiping','Start the pad while suction holds it against the pane.','Tool'),
    command('up','Climb to top','Travel vertically to the highest lane.'),
    command('right','Cross right','Traverse the pane toward the divider.'),
    command('left','Cross left','Traverse toward the latch side.'),
    command('down','Step down','Lower by one lane spacing, stopping at the bottom edge.'),
    command('stop','Stop wiping','Switch the wiping pad off. Suction stays on.','Tool'),
    command('park','Park attached','At the yellow pickup mark, lock the drive.','Control')
  ],
  example:{design:{tool:'wide',size:28,pitch:28,cord:134},steps:['start','up','right','down','left','down','right','down','left','stop','park']},
  initial(d){
    const s={x:-40,y:d.size/2,lane:laneCount(d)-1,wiping:0,locked:1,suction:1};
    for(let i=0;i<laneCount(d);i++)s['row'+i]=0;
    return s;
  },
  step(s,c,d){
    if(!d.tool)return fail(s,'Choose a cleaning pad first.');
    const bottom=laneCount(d)-1, home=point({x:s.x,z:s.lane},-40,bottom);
    if(c==='start')return s.wiping?fail(s,'The wiping pad is already running.'):move(s,{wiping:1,locked:0},'Pad running. Vertical moves position the robot. Cross the pane to clean.',350);
    if(s.locked)return fail(s,'Start wiping to leave the yellow corner.');
    if(c==='stop')return s.wiping?move(s,{wiping:0},'Pad stopped. Suction remains on.',350):fail(s,'The pad is already stopped.');
    if(c==='park'){
      if(!home)return fail(s,'The pickup mark is at the lower left. Return there before parking.');
      if(s.wiping)return fail(s,'Stop the wiping pad first. Leave suction on.');
      return move(s,{locked:1},'Drive locked. Suction holds the robot for collection.',350);
    }
    let x=s.x, lane=s.lane;
    if(c==='up')lane=0;
    else if(c==='down')lane=Math.min(bottom,lane+1);
    else if(c==='right')x=40;
    else if(c==='left')x=-40;
    else return fail(s,unknown);
    if(x===s.x && lane===s.lane)return fail(s,'Frame reached. Change direction.');
    const y=laneY(d,lane);
    const reach=Math.max(Math.hypot(x+40,116-y),Math.hypot(s.x+40,116-s.y));
    if(reach>d.cord)return fail(s,'The tether pulls tight. This route needs at least '+Math.ceil(reach)+' cm. Lengthen it or change the route.');
    if(Math.min(x,s.x)-pad(d)<=-55 && Math.min(y,s.y)-d.size/2<60 && Math.max(y,s.y)+d.size/2>52)
      return fail(s,'The pad catches the left latch. Use a smaller square pad or an edge pad.');
    const next={x,y,lane};
    if(x!==s.x && s.wiping && !s['row'+lane])next['row'+lane]=Math.sign(x);
    const coverage=finishArea({...s,...next},d);
    return move(s,next,(x!==s.x&&!s.wiping?'Dry crossing. ':'')+coverage+'% wiped · lane '+(lane+1)+' of '+(bottom+1)+'.',
      x!==s.x?890:lane===0?800:440);
  },
  status(s,d){
    const n=finishArea(s,d);
    let message=n+'% wiped. ';
    if(n===100)message+=s.locked?'Attached at the pickup mark.':'Return to the yellow corner, stop wiping and park.';
    else if(n && Array.from({length:laneCount(d)},(_,i)=>s['row'+i]).every(Boolean))message+='Gaps remain. Reduce lane spacing or increase pad height.';
    else message+=s.locked?'Start wiping and climb to the top.':'Cross each strip with the pad running.';
    return {done:n===100,parked:!!s.locked&&!!s.suction,message};
  },scene:paneView
};

const mow = {
  rig:lawnRig,
  id:'mow',title:'Mow around the apple tree',robot:'Mowing rover',room:'Lawn',
  goal:'Mow the eight marked strips around the tree and return to the charger.',
  hazard:'Avoid the trunk, flowerbed and red ball. The entire deck and buffer must fit.',
  park:'Switch cutting off. Face right at the dock entrance and reverse into the charger.',
  params:[
    param('width','Body width',36,58,2,50,'Strips are 54 cm wide. Size the deck for one pass per strip.'),
    param('buffer','Sensor buffer',2,12,1,4,'The ring shows the extra space kept around the deck. Leave room by the ball.')
  ],
  tools:[
    tool('narrow','Narrow deck','Adds 6 cm to the body width. Fits tighter gaps.'),
    tool('wide','Wide deck','Adds 20 cm to the body width. Can cover a full lane with a smaller chassis.')
  ],
  commands:[
    command('leave','Undock','Exit straight onto the first corner with cutting off.'),
    command('ahead','Drive forward','Advance one marked interval in the direction of the headlight.'),
    command('left','Turn left','Pivot 90° left in place.'),
    command('right','Turn right','Pivot 90° right in place.'),
    command('on','Start cutting','Lower the covered deck on the grass.','Tool'),
    command('off','Stop cutting','Stop the deck and raise it for docking.','Tool'),
    command('dock','Reverse to dock','From the entry corner, reverse into the charger.','Control')
  ],
  example:{design:{tool:'narrow',width:50,buffer:4},steps:['leave','on','ahead','ahead','right','ahead','ahead','right','ahead','ahead','right','ahead','ahead','off','right','dock']},
  initial:()=>({x:-130,z:-65,yaw:0,cut:0,locked:1,travel:0,...Object.fromEntries(path.map((_,i)=>['strip'+i,0]))}),
  step(s,c,d){
    if(!d.tool)return fail(s,'Choose a mower deck first.');
    const facing=heading(s), radius=cutter(d)/2+d.buffer;
    if(c==='leave')return s.locked?move(s,{x:-65,locked:0,travel:s.travel+65},'On the grass. The white headlight shows forward.'):fail(s,'Already on the lawn.');
    if(s.locked)return fail(s,'Undock before using the mower.');
    if(c==='dock'){
      if(s.cut)return fail(s,'Stop cutting before reversing onto the charger.');
      if(!point(s,-65,-65))return fail(s,'Return to the lawn corner next to the charger.');
      if(facing!==0)return fail(s,'Turn until the headlight faces away from the charger, toward the right.');
      return move(s,{x:-130,locked:1,travel:s.travel-65},'Parked and charging.');
    }
    if(c==='off')return !s.cut?fail(s,'The deck is already off.'):move(s,{cut:0},'Deck stopped and raised.',340);
    if(c==='on')return s.cut?fail(s,'The deck is already on.'):move(s,{cut:1},cutter(d)+' cm deck running. Each marked strip spans 54 cm.',340);
    if(c==='left'||c==='right'){
      const yaw=s.yaw+(c==='right'?1:-1);
      return move(s,{yaw},'Facing '+['right','front','left','back'][heading({yaw})]+' in the plan view.',490);
    }
    if(c!=='ahead')return fail(s,unknown);
    const [dx,dz]=[[65,0],[0,65],[-65,0],[0,-65]][facing], x=s.x+dx, z=s.z+dz;
    for(const [ox,oz,r,name] of obstacles){
      const tx=Math.max(Math.min(s.x,x),Math.min(ox,Math.max(s.x,x)));
      const tz=Math.max(Math.min(s.z,z),Math.min(oz,Math.max(s.z,z)));
      if(Math.hypot(tx-ox,tz-oz)<=r+radius){
        return fail(s,name==='tree trunk'?'The trunk blocks this direction. Turn and follow the strips around the tree.':
          'The '+name+' enters the sensor ring. Try a narrower rover or deck. The deck and buffer extend '+radius+' cm from the centre.');
      }
    }
    if(Math.abs(x)>65||Math.abs(z)>65)return fail(s,'Lawn boundary. Turn at the corner or use the docking command.');
    const a=path.findIndex(([px,pz])=>point(s,px,pz)), b=path.findIndex(([px,pz])=>px===x&&pz===z);
    const clockwise=(a+1)%8===b, index=clockwise?a:b;
    const next={x,z,travel:s.travel+65};
    if(s.cut&&!s['strip'+index])next['strip'+index]=clockwise?1:-1;
    return move(s,next,!s.cut?'Travelled with the cutter off.':cutter(d)<54?'The deck leaves a grass fringe. Choose a deck at least 54 cm wide.': 'Strip trimmed. Follow the light toward the next marker.');
  },
  status(s,d){
    const total=path.filter((_,i)=>s['strip'+i]).length, done=total===8 && cutter(d)>=54;
    const rest=done?(s.locked?'Parked and charging.':'Stop cutting and return to the dock.'):
      total>0&&cutter(d)<54?'Grass edges remain. Widen the deck to 54 cm or more.':
      s.locked?'Undock to start.':s.cut?'Follow the marked loop.':'Start cutting before crossing a strip.';
    return {done,parked:!!s.locked,message:total+'/8 strips traversed with deck on. '+rest};
  },scene:lawnView
};
export default [weed,glass,mow];
