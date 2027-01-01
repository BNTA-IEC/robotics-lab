import {armById, initialWorld, upgradeHandoffSteps, validJoints} from './challenge-model.mjs?v=fr5-responsive-1';
import {CHALLENGE_PROFILE} from './challenge-fr5.mjs?v=fr5-responsive-1';

// Fully validate a student file before resetting the scene or changing a program.
// Replays recompute their own timings and completion status from the actions.
export function readProgram(source) {
  const data = JSON.parse(source);
  if (data?.version !== 2 || data.profile !== CHALLENGE_PROFILE || typeof data.mode !== 'string' ||
      !Array.isArray(data.steps) || data.steps.length > 100) throw Error('invalidFile');
  const {mode} = data;
  const axes = mode === 'explore' && data.axes !== undefined ? data.axes : 6;
  const world = initialWorld(mode, axes);
  const actions = upgradeHandoffSteps(mode, data.steps);
  if (actions.length > 100) throw Error('invalidFile');
  const steps = actions.map(step => {
    const arm = armById(world, step?.arm);
    if (!arm) throw Error('invalidFile');
    const {type, kind, q} = step;
    if (type === 'open' || type === 'close') {
      if (q !== undefined) throw Error('invalidFile');
      return {type, arm: arm.id};
    }
    if (type !== 'move' || !['xyz','joints'].includes(kind) || !validJoints(arm, q)) throw Error('invalidFile');
    return {type, arm: arm.id, q, kind};
  });
  return {mode, axes, steps};
}
