const examples=[
 ['Fork','Two rigid fingers slide forward together. Set the gap between them and their length. Can both fingers get under a surface that will support the load?',
  '<path d="M8 5H20V44H52V5H64V54H8Z"/><path d="M23 7H49L42 37H30Z" fill="#e5a48d"/>'],
 ['Hook','An upturned tip reaches around an edge. Adjust its distance from the centre and the height of the lip. Where could the hook catch?',
  '<rect x="22" y="5" width="21" height="23" rx="5" fill="#7dc7cc"/><path d="M7 17H17V32H65V43H7Z"/>'],
 ['Scoop or spatula','A thin edge slides under an object and supports a broad area. Check whether the edge can get underneath.',
  '<path d="M6 43L43 31V8H54V42L14 50Z"/><rect x="7" y="13" width="30" height="17" rx="4" fill="#7dc7cc"/>'],
 ['Pusher','A flat face moves an object along a surface. The table carries the weight throughout.',
  '<path d="M6 21H25V6H34V48H25V32H6Z"/><rect x="36" y="22" width="26" height="26" rx="3" fill="#e5a48d"/><path d="M6 50H67"/>']
];
export const guide=`<p>An <b>end effector</b> is the device at the end of a robot arm. Common examples include two- or three-finger grippers, vacuum cups, welding tools and inspection cameras.</p>
 <h3>What makes a tool passive?</h3>
 <p>A passive gripper relies on its shape and the robot’s motion. The rigid tools here have no opening motor or suction switch. You set their dimensions before each test.</p>
 <h3>Choose a tool for either object</h3>
 <div class="reference-list">${examples.map(([name,text,art],i)=>`${i===2?'<h3>Other passive tools to discuss</h3>':''}<div class="example"><svg viewBox="0 0 72 56" fill="#f5bd5a" stroke="#214858" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true">${art}</svg><p><b>${name}</b>${text}</p></div>`).join('')}</div>
 <h3>Compare your trials</h3>
 <p>Use <b>Step</b> to watch the approach. At the first contact, look from above or zoom in. Try changing one dimension, then test the other tool on the same object. Open <b>View trials</b> to return to an earlier design.</p>
 <p>Double the radius to find the diameter at a given height. For an opening, check how much space the whole tool needs to slide both in and out.</p>
 <p>The simulation assumes slow, level movement with a centred approach. It checks the selected dimensions on this path. It does not predict tipping, friction or breakage.</p>
 <p>Read more in the <a href="https://homes.cs.washington.edu/~milink/passive-gripper/" target="_blank" rel="noopener noreferrer">University of Washington passive gripper study</a> and the <a href="https://www.universal-robots.com/blog/robot-grippers-explained/" target="_blank" rel="noopener noreferrer">Universal Robots gripper guide</a>.</p>`;
