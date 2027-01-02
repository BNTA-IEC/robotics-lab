// The renderer and contact checks share the same stations and dimensions in cm.
// A custom arm follows a 30 cm transport path independent of the stock gantry.
export const jawHeight = d => d.rig ? 30 : d.height - 32;
export const beds = [
  [-54,0,29,5,'hose'],
  ...[-34,0,34].flatMap(z=>[-27,27].map(x=>[x,z,12,10,'lettuce'])),
  ...[-54,0,54].flatMap(x=>[-17,17].map(z=>[x,z,12,10,'lettuce']))
];
export const laneCount = d => Math.ceil((112-d.size)/d.pitch)+1;
export const laneY = (d,i) => Math.max(d.size/2,112-d.size/2-i*d.pitch);
export const pad = d => d.tool==='wide'?d.size/2:11;
export function finishArea(s,d){
  let clean=0, upper=112;
  // Union of whole wiped strips, limiting overlaps to the uncovered area.
  for(let i=0;i<laneCount(d);i++){
    if(!s['row'+i])continue;
    const y=laneY(d,i), start=y-d.size/2;
    clean+=Math.min(upper,y+d.size/2)-start;
    upper=start;
  }
  return Math.floor(100*clean/112);
}
export const cutter = d => d.width+(d.tool==='wide'?20:6);
export const heading = s => (s.yaw%4+4)%4;
export const path=[[-65,-65],[0,-65],[65,-65],[65,0],[65,65],[0,65],[-65,65],[-65,0]];
export const obstacles=[
  [0,0,23,'tree trunk'],[38,-109,7,'red ball'], [118,26,14,'flowerbed']
];
