import indoor from './indoor.mjs';
import nursery from './nursery.mjs';
import outdoor from './outdoor.mjs';

const sites={parcel:[19,54],pots:[24,22],water:[55,20],weed:[67,82],
  berry:[54,53],glass:[87,55],mow:[25,82],pantry:[82,22]};
const all=[...indoor,...nursery,...outdoor];
export default Object.keys(sites).map((id,index)=>Object.assign(
  all.find(m=>m.id===id),{pin:sites[id],number:index+1}
));
