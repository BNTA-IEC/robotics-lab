// A level, centred, slow lift in centimetres. The tool travels along -Z to
// insert, +Y to lift and +X to carry. Object poses refer to the bottom centre.
const START_Z = 24;
const CARRY_HEIGHT = 16;

const parameter = (key, label, min, max, step, initial) =>
  Object.freeze({key, label, min, max, step, initial, unit:'cm'});
function activity(id, name, height) {
  return Object.freeze({
    id, name, source:Object.freeze([-24,0,0]), target:Object.freeze([24,height,0])
  });
}

export const TASKS = Object.freeze({
  vase: activity('vase', 'Tapered vase', 6),
  mug: activity('mug', 'Coffee mug', 3)
});

const tool = (id, name, parameters) => Object.freeze({id, name, parameters:Object.freeze(parameters)});
export const TOOLS = Object.freeze({
  fork: tool('fork', 'Fixed fork', [
    parameter('gap', 'Inside gap', 4, 18, .5, 10),
    parameter('length', 'Tine length', 5, 22, 1, 16)
  ]),
  hook: tool('hook', 'Fixed hook', [
    parameter('offset', 'Hook offset', 3, 10, .25, 6.5),
    parameter('lip', 'Lip height', 0, 4, .25, 1.5)
  ])
});

export const PHASES = Object.freeze([
  ['Insert',0], ['Engage',.18], ['Lift',.28], ['Carry',.43], ['Lower',.65],
  ['Release',.80], ['Withdraw',.88], ['Complete',1]
].map(([phase,start]) => Object.freeze({phase,start})));
const [,ENGAGE,LIFT,CARRY,LOWER,RELEASE,WITHDRAW] = PHASES.map(p => p.start);

function resolveTask(task) {
  const id = typeof task === 'string' ? task : task?.id;
  if (id !== 'mug' && id !== 'vase') throw new RangeError('Choose the vase or the mug.');
  return TASKS[id];
}

export function defaultDesign(choice) {
  const id = typeof choice === 'string' ? choice : choice?.id;
  if (id !== 'fork' && id !== 'hook') throw new RangeError('Choose a fork or a hook.');
  const values = Object.fromEntries(TOOLS[id].parameters.map(({key,initial}) => [key,initial]));
  return {tool:id, ...values};
}

// Older examples supply just the two dimensions. Only their shape, never
// the selected object, can identify a tool in those untagged examples.
function selectedTool(design) {
  if (!design || typeof design !== 'object') return null;
  if (Object.hasOwn(design,'tool'))
    return design.tool === 'fork' || design.tool === 'hook' ? TOOLS[design.tool] : null;
  const fork = Object.hasOwn(design,'gap') || Object.hasOwn(design,'length');
  const hook = Object.hasOwn(design,'offset') || Object.hasOwn(design,'lip');
  return fork === hook ? null : fork ? TOOLS.fork : TOOLS.hook;
}

function stop(reason, message, stopProgress, stopZ = 0, freeRise = 0) {
  return {ok:false, valid:false, reason, message, contactHeight:null, freeRise, stopProgress, stopZ};
}
function blocked(reason, message, z) {
  return stop(reason, message, ENGAGE * (1 - z / START_Z), z);
}
function ready(message, contactHeight, freeRise) {
  return {ok:true, valid:true, reason:null, message, contactHeight, freeRise, stopProgress:1, stopZ:0};
}

// At a given X, the front of a circular section is at positive Z. A larger
// tool Z at contact means earlier contact while sliding towards the object.
function frontZ(radius, x) {
  return x <= radius ? Math.sqrt(radius ** 2 - x ** 2) : -Infinity;
}

function forkOnVase({gap,length}) {
  // At the upper inside edges of the tines (Y=2), the vase radius is 3.5.
  // The foremost point is at Z=9-length relative to the moving tool.
  const tip = 9 - length;
  const front = frontZ(3.5, gap/2);
  if (tip <= front) return blocked('narrow',
    'The tines touch the vase on the way in. Open the gap beyond 7 cm.', front - tip);
  if (tip >= 0) return stop('short',
    'The tips must reach past the centre of the vase. Make the tines longer than 9 cm.', ENGAGE);
  if (gap >= 15) return stop('wide',
    'The fork passes the widest part of the vase. Reduce the gap below 15 cm.', LIFT, 0, 18);
  // The vase diameter at height h is 6 + h/2. Only the travel after this
  // first two-sided contact can raise the vase off the tabletop.
  const h = 2 * (gap - 6);
  return ready('The fork clears the base and supports both sides of the taper.', h, h - 2);
}

function forkOnMug({gap,length}) {
  // Both tips can meet the cylindrical wall. Only the right tip overlaps
  // the lower handle bar (X=3.5..10.5, Y=1.5..3, Z=-1..1) at Y=1..2.
  const tip = 9 - length, inner = gap / 2;
  const wall = frontZ(4,inner);
  const bar = inner <= 10.5 && inner + 1.5 >= 3.5 ? 1 : -Infinity;
  if (tip <= wall && wall >= bar) return blocked('mugWall',
    'The fingers hit the curved wall of the mug before they can slide around it.', wall - tip);
  if (tip <= bar) return blocked('lowerBar',
    'The right finger hits the bottom of the handle. The finger and the lower bar overlap in height.', bar - tip);
  // The cylinder never widens and no higher bar extends farther forward.
  return stop('miss',
    'The tips rise in front of the mug. Neither finger gets under a surface that can support its weight.', LIFT, 0, 11);
}

function hookOnVase({offset,lip}) {
  // For each part the upper inside corner encounters the taper first.
  // The lip leads by 3 cm. The fixed side guide leads by 1.5 cm, lies at
  // X=4..5 and reaches Y=4.5, where the vase radius is already 4.125 cm.
  const radius = h => 3 + h / 4;
  const leading = 3 + frontZ(radius(5.5 + lip), offset - .75);
  const guide = 1.5 + frontZ(radius(4.5), 4);
  if (leading >= guide) return blocked('vaseWall',
    'The tip hits the widening wall of the vase on the way in. The vase stays on the table.', leading);
  return blocked('guide',
    'The tip clears the vase, but the fixed side support hits the taper. Moving the hook does not move that support.', guide);
}

function hookOnMug({offset,lip}) {
  // Handle aperture X=(4,9), Y=(3,8), front face Z=1. The 1.5 cm rail
  // spans Y=4.5..5.5 with its leading edge at Z=-3. The side runner touches
  // X=4 at Z=0 to oppose tipping and clears the sink rim by 0.5 cm on exit.
  const inner = offset - .75, outer = offset + .75;
  const bodyStop = 3 + frontZ(4,inner);
  // A high lip and an inboard rail may both interfere. Stop at the first hit.
  if (bodyStop >= 4 || (inner <= 4 && lip < 2.5)) return blocked('body',
    'The hook touches the mug wall. Move it farther from the centre, past 4.75 cm.', bodyStop);
  if (outer >= 9) return blocked('outer',
    'The hook hits the outside of the handle. Reduce the offset below 8.25 cm.', 4);
  if (lip >= 2.5) return blocked('high',
    'The lip hits the top of the opening. Make it shorter than 2.5 cm.', 4);
  // The retention criterion is geometric. The lip must extend at least to
  // the centreline of the 1.5 cm upper crossbar when the rail touches it.
  if (lip < .75) return stop('low',
    'The lip misses the middle of the upper bar. Raise it to at least 0.75 cm to retain the handle.', LIFT, 0, 2.5);
  return ready('The lip clears the opening and reaches behind the handle. The side support keeps the mug upright.', 8, 2.5);
}

export function evaluate(task, design) {
  const spec = resolveTask(task), choice = selectedTool(design);
  if (!choice) return stop('tool', 'Choose a tool before testing its dimensions.', 0, START_Z);
  for (const {key,label,min,max} of choice.parameters) {
    const value = design?.[key];
    if (!Number.isFinite(value) || value < min || value > max)
      return stop('range', `${label} must be between ${min} and ${max} cm.`, 0, START_Z);
  }
  if (choice.id === 'fork') return spec.id === 'vase' ? forkOnVase(design) : forkOnMug(design);
  return spec.id === 'vase' ? hookOnVase(design) : hookOnMug(design);
}

const clamp = t => Math.max(0, Math.min(1, t));
function ease(t, a, b) {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
}

// Sampling has no frame history. Scrubbing, stepping and replay use the same
// contact positions, including the first collision if the design cannot fit.
export function sample(task, design, progress) {
  const spec = resolveTask(task), fit = evaluate(spec, design);
  const t = Math.min(fit.stopProgress, Number.isFinite(progress) ? clamp(progress) : 0);
  const done = t >= fit.stopProgress, failed = done && !fit.ok;
  const [x0] = spec.source, [x1,y1] = spec.target;
  const x = x0 + (x1 - x0) * ease(t,CARRY,LOWER);
  const y = CARRY_HEIGHT * ease(t,LIFT,CARRY) - (CARRY_HEIGHT - y1) * ease(t,LOWER,RELEASE);
  const rise = fit.freeRise * (ease(t,ENGAGE,LIFT) - ease(t,RELEASE,WITHDRAW));
  const insertEnd = Math.min(ENGAGE, fit.stopProgress);
  const z = insertEnd === 0 ? START_Z : START_Z +
    (fit.stopZ - START_Z) * ease(t,0,insertEnd) + START_Z * ease(t,WITHDRAW,1);
  let phase = 'Insert';
  for (const step of PHASES) if (t >= step.start) phase = step.phase;
  return {
    tool:[x, y + rise, z], object:fit.ok ? [x,y,0] : [...spec.source],
    phase:failed ? 'Stopped' : phase, held:fit.ok && t >= LIFT && t < RELEASE,
    done, failed, progress:t, stopProgress:fit.stopProgress, message:fit.message
  };
}
