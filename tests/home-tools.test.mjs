import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from '../home-helper-lab/vendor/three.module.js';
import {END_EFFECTORS, GRIPPER_TYPE, createGripperVisual, gripperMesh, isGripper, toolBoxes} from '../home-helper-lab/studio/gripper.js';
import {createTCPGuide} from '../home-helper-lab/home/tcp-guide.js';
import {standardBase} from '../home-helper-lab/home/design-plan.js';
import {createProject, normalizeProject, designFingerprint} from '../home-helper-lab/home/project.js';
import {createTeachingPreview} from '../home-helper-lab/home/teaching-preview.js';
import {initHomePhysics, createHomeRun, TaskSimulation} from '../home-helper-lab/home/engine.js';
import {archiveCurrentProgram, createRecordedMovement, designPose, openDoorState, prepareRecording, recordMovement, restoreAttempt} from '../home-helper-lab/home/task-sequence.js';
import {HOME_TASKS} from '../home-helper-lab/home/world-data.js';

await initHomePhysics();
const task = id => HOME_TASKS.find(t => t.id === id);
const identity = [0, 0, 0, 1];
const near = (a, b, tolerance = .001) => assert.ok(Math.abs(a - b) < tolerance, `${a} ≠ ${b}`);

// This three-link arm points straight down, 0.5 cm above the real doorstep package.
function packageArm(tool) {
  return {
    tool, base: {...standardBase(), x:235, z:545}, parts:[],
    joints: [68, 100, 40].map((length, i) => ({
      id:'link-' + i, name:'Link ' + (i + 1), axis:'x', length, angle:i ? -90 : 90, width:10, min:-180, max:180
    }))
  };
}
function setup(design, startPose = designPose(design)) {
  return {design, startPose, handMesh:gripperMesh(design), task:task('parcel'), completedObjects:{door:openDoorState()}};
}
function isolated(id, tool, rotation = identity) {
  const scenario = {...task(id).scenario, source:[0,0,0], sourceQuaternion:rotation};
  return new TaskSimulation({scenario, handMesh:gripperMesh({tool})});
}

test('tool change updates the 3D body, diagram, and TCP even at an unchanged wrist pose', () => {
  const guide = createTCPGuide([]), pose = {position:[0,0,0], quaternion:identity};
  const shapes = { [GRIPPER_TYPE]:[26,52,34], 'long-gripper':[19,64,40], 'suction-cup':[8,34,34] };
  for (const {id:tool} of END_EFFECTORS) {
    const design = {tool}, [halfWidth, reach, centre] = shapes[tool];
    const visual = createGripperVisual(design);
    const bounds = new Box3().setFromObject(visual.group);
    near(bounds.max.x, halfWidth);
    near(bounds.max.y, reach);
    near(Math.max(...toolBoxes(design).map(b => b.position[1] + b.size[1] / 2)), reach);
    near(guide.update(pose, 0, design).tcp[1], centre);
    visual.dispose();
  }
  guide.dispose();
});

test('long jaws need the narrow side, reopen after a miss, and can reach a pot beyond the standard fingers', () => {
  const long = isolated('parcel', 'long-gripper');
  long.setHandPose({position:[0,-40,0], quaternion:identity}, true);
  const miss = long.setGripperState('closed');
  assert.equal(miss.reason, 'width');
  assert.match(miss.message, /32.*30 cm/);
  assert.equal(long.metrics.grip, 'open');
  long.setHandPose({position:[0,-40,0], quaternion:[0,Math.SQRT1_2,0,Math.SQRT1_2]}, true);
  assert.ok(long.setGripperState('closed').valid && long.metrics.grasped);
  long.setGripperState('open');
  assert.equal(long.metrics.gripperGap, 30);
  assert.equal(long.metrics.grasped, false);
  long.dispose();

  for (const tool of [GRIPPER_TYPE, 'long-gripper']) {
    const sim = isolated('plant', tool);
    sim.setHandPose({position:[0,-65,0], quaternion:identity}, true);
    assert.equal(sim.setGripperState('closed').valid, tool === 'long-gripper');
    sim.reset();
    assert.equal(sim.metrics.grip, 'open');
    assert.equal(sim.metrics.gripperGap, tool === GRIPPER_TYPE ? 44 : 30);
    sim.dispose();
  }
});

test('suction requires a flat solid face, alignment, contact and full coverage', () => {
  const side = [0,0,Math.SQRT1_2,Math.SQRT1_2];
  for (const [id, position, quaternion, reason] of [
    ['plant', [0,-45,0], identity, 'surface'],
    ['parcel', [0,80,0], identity, 'direction'],
    ['parcel', [0,-51,0], identity, 'distance'],
    ['parcel', [11,-46,0], identity, 'edge'],
    ['parcel', [0,-46,0], [.1,0,0,Math.sqrt(.99)], 'alignment'],
    ['parcel', [50,0,0], side, 'opening'],
    ['bin', [0,54,0], [1,0,0,0], 'opening'],
    ['bin', [49,10,0], side, 'opening'],
    ['bin', [49,-6,0], side, null]
  ]) {
    const sim = isolated(id, 'suction-cup');
    sim.setHandPose({position, quaternion}, true);
    const result = sim.setGripperState('closed');
    assert.equal(result.reason ?? null, reason);
    assert.equal(sim.metrics.grasped, !reason);
    if (reason) assert.ok(result.message && sim.metrics.grip === 'open');
    sim.dispose();
  }
});

test('a longer finger hits the mat in both teaching and replay, with teaching rollback', () => {
  for (const tool of [GRIPPER_TYPE, 'long-gripper']) {
    const design = packageArm(tool), low = designPose(design);
    const start = {...low, angles:[90,-80,-100]}, options = setup(design, start);
    const teaching = createTeachingPreview(options), move = createRecordedMovement(start, low, design);
    const before = teaching.status, result = teaching.attempt(move);
    const run = createHomeRun({...options, moves:[move]});
    run.step(.25);
    run.step(.25);
    if (tool === 'long-gripper') {
      assert.equal(result.valid, false);
      assert.match(result.message, /jaw touched doorstep mat/);
      assert.deepEqual(teaching.pose, start);
      assert.deepEqual(teaching.status, before);
      assert.equal(run.result.status, 'failed');
      assert.ok(run.result.message.includes(result.message));
    } else {
      assert.ok(result.valid);
      assert.equal(run.result.collisions, 0);
    }
    teaching.dispose();
    run.dispose();
  }
});

test('real package travels through the door by suction and settles on the shelf in teaching and replay', () => {
  const design = packageArm('suction-cup'), options = setup(design);
  const teaching = createTeachingPreview(options);
  assert.equal(teaching.status.ready, true);
  let previous = options.startPose;
  const moves = [
    [235,545,0], [235,545,60], [110,545,60], [110,315,60], [360,315,60],
    [360,255,60], [360,255,45], [360,255,45,'open'], [360,255,60,'open']
  ].map(([x,z,lift,grip='closed']) => {
    const point = {angles:[90,lift-90,-90-lift], base:{...design.base,x,z}, grip};
    const move = createRecordedMovement(previous, point, design);
    previous = point;
    const result = teaching.attempt(move);
    assert.ok(result.valid, result.message);
    assert.equal(teaching.status.grasped, grip === 'closed');
    return move;
  });
  assert.equal(moves[0].name, 'Suction on');
  assert.equal(moves[7].name, 'Suction off');
  const run = createHomeRun({...options, moves});
  for (let i = 0; i < 160 && run.result.status === 'running'; i++) run.step(.25);
  assert.equal(run.result.status, 'success', run.result.message);
  assert.ok(run.result.released && run.result.destinationSupported && !run.result.collisions);
  run.objectPose.position.forEach((v, i) => near(v, teaching.status.objectPose.position[i], .02));
  teaching.dispose();
  run.dispose();
});

test('project archives preserve the recorded tool and allow legacy grippers and fixed tools', () => {
  const project = createProject();
  project.baseChosen = project.basePlaced = true;
  project.design = packageArm('suction-cup');
  const start = prepareRecording(project);
  recordMovement(project, start, {...start, grip:'closed'});
  const old = project.design;
  project.design = packageArm('long-gripper');
  assert.notEqual(designFingerprint(old), designFingerprint(project.design));
  archiveCurrentProgram(project, old);
  const reopened = normalizeProject(JSON.parse(JSON.stringify(project)));
  assert.equal(reopened.design.tool, 'long-gripper');
  restoreAttempt(reopened, 0);
  assert.equal(reopened.design.tool, 'suction-cup');
  assert.equal(reopened.programs.parcel[0].name, 'Suction on');
  const legacy = createProject();
  assert.equal(normalizeProject(legacy).design.tool, GRIPPER_TYPE);
  delete legacy.design.tool;
  legacy.design.parts = [{id:'bar', type:'box', operation:'add', position:[0,10,0], size:[20,20,20], rotation:[0,0,0]}];
  const fixed = normalizeProject({...legacy, version:1}).design;
  assert.equal(isGripper(fixed), false);
  assert.deepEqual(fixed.parts, legacy.design.parts);
  legacy.design.tool = 'unknown-tool';
  assert.throws(() => normalizeProject(legacy), /end effector/);
});
