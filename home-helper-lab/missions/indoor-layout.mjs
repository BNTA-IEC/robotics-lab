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
