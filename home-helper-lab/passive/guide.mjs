const examples=[
 ['Fork','Two tines support an object from below. A tapered vase needs a gap wide enough to enter and narrow enough to catch the widening sides.',
  '<path d="M8 5H20V44H52V5H64V54H8Z"/><path d="M23 7H49L42 37H30Z" fill="#e5a48d"/>'],
 ['Hook','An upturned tip reaches through a loop. Lift to engage the handle, then lower and slide out to release.',
  '<rect x="22" y="5" width="21" height="23" rx="5" fill="#7dc7cc"/><path d="M7 17H17V32H65V43H7Z"/>'],
 ['Scoop or spatula','A thin edge slides under an object and supports a broad area. Check whether the edge can get underneath.',
  '<path d="M6 43L43 31V8H54V42L14 50Z"/><rect x="7" y="13" width="30" height="17" rx="4" fill="#7dc7cc"/>'],
 ['Pusher','A flat face moves an object along a surface. The table carries the weight throughout.',
  '<path d="M6 21H25V6H34V48H25V32H6Z"/><rect x="36" y="22" width="26" height="26" rx="3" fill="#e5a48d"/><path d="M6 50H67"/>']
];
export const guide=`<p>An <b>end effector</b> is the device at the end of a robot arm. Common examples include two- or three-finger grippers, vacuum cups, welding tools and inspection cameras.</p>
 <h3>What makes a tool passive?</h3>
 <p>A passive gripper relies on its shape and the robot’s motion. The rigid tools here have no opening motor or suction switch. You set their dimensions before each test.</p>
 <div class="reference-list">${examples.map(([name,text,art])=>`<div class="example"><svg viewBox="0 0 72 56" fill="#f5bd5a" stroke="#214858" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true">${art}</svg><p><b>${name}</b>${text}</p></div>`).join('')}</div>
 <h3>What the test measures</h3>
 <p>For the vase, double the radius to get the diameter. The diameter grows by half a centimetre for every centimetre of height. Compare it with the <b>inside gap</b> of the fork.</p>
 <p>For the mug, <b>offset</b> measures from the mug centre to the hook centre. The lip must fit through the handle and reach at least halfway up its upper bar when lifted. A fixed side support helps keep the mug upright.</p>
 <p>The simulation assumes slow, level movement with a centred approach. It checks the selected dimensions on this path. It does not predict tipping, friction or breakage.</p>
 <p>Read more in the <a href="https://homes.cs.washington.edu/~milink/passive-gripper/" target="_blank" rel="noopener noreferrer">University of Washington passive gripper study</a> and the <a href="https://www.universal-robots.com/blog/robot-grippers-explained/" target="_blank" rel="noopener noreferrer">Universal Robots gripper guide</a>.</p>`;
