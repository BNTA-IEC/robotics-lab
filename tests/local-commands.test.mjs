import test from 'node:test';
import assert from 'node:assert/strict';
import {localExamples, localCommand} from '../six-axis-agent/local-commands.mjs';
import {initialState, inHolder, snapshot, planActions, applyStep, validateActions} from '../six-axis-agent/world.mjs';
import {precisionCommand} from '../six-axis-agent/precision-command.mjs';
import {askAgent} from '../six-axis-agent/agent.mjs';
import {createTimedChallenge} from '../six-axis-agent/timed-challenge.mjs';
const original = initialState(0, 'desk');
const start = snapshot(original);
const run = (question, scene=start, lang='en') => localCommand(question,scene,lang);
const commands = q => run(q).actions;
const action = q => {
  const actions = commands(q);
  assert.equal(actions.length, 1, q);
  return validateActions(actions)[0];
};
const move = (object, target, posture) => ({type:'transfer', object, target, ...(posture?{posture}:{})});
const shift = (object, direction, distance, unit='mm') => ({type:'shift',object,distance,direction,unit});
function interpret(question, language, state=original, history=[]) {
  return precisionCommand(question, state.q, language)
    || askAgent({local:true}, {question,language,scene:snapshot(state),history},undefined,()=>assert.fail('No network expected'));
}

test('the same command is available in both languages', () => {
  const expected = [
    move('book','shelf-left'),move('notebook','shelf-right'),move('pen','pen-holder'),
    move('book','shelf-left','short-edge'),move('notebook','shelf-left','spine'),
    move('book','shelf-right','face-down'),shift('pen-holder','right',20),
    move('pencil','pen-holder'),shift('pen','right',20),shift('pen','back',30),
    {...move('pen','current'),orientation:[0,0,90]}, {type:'pick',object:'pen'}
  ];
  for(const [i,a] of expected.entries()) {
    assert.deepEqual(action(localExamples.en[i]), a);
    assert.deepEqual(action(localExamples.zh[i]), a);
  }
  assert.deepEqual(start,snapshot(original));
});

test('short commands, punctuation and shelf and stationery variants', () => {
  for (const [q, type] of Object.entries({wave:'wave','你好！':'wave','Undo!':'undo','撤销':'undo','Put everything back':'restore','把所有东西放回原位':'restore','Bow.':'bow','跳舞':'dance'})) {
    assert.deepEqual(action(q), {type});
  }
  assert.deepEqual(action('  Please MOVE the pen holder to the middle of the shelf.   '), move('pen-holder','shelf-middle'));
  assert.deepEqual(action('Lay the red book flat on the left side of the shelf.'), move('book','shelf-left','flat'));
  assert.deepEqual(action('Rest the blue notebook on its bound spine on the left side of the shelf.'), move('notebook','shelf-left','spine'));
  assert.deepEqual(action('Turn the red book face down on the right side of the shelf.'), move('book','shelf-right','face-down'));
  assert.deepEqual(action('把红书翻面，让封面朝下，放在搁板右侧。'), move('book','shelf-right','face-down'));
  assert.deepEqual(action('请把蓝色笔记本平放在搁板右侧。'), move('notebook','shelf-right','flat'));
  assert.deepEqual(action('把蓝色笔放入笔筒。'), move('pen','pen-holder'));
  assert.deepEqual(action('Put the blue pen inside the holder.'), move('pen','pen-holder'));
  assert.deepEqual(action('拿起方形笔筒。'), {type:'pick',object:'pen-holder'});
  assert.deepEqual(action('Pick the red book up.'), {type:'pick',object:'book'});
  assert.deepEqual(run('Put it on the shelf.',{...start,held:'pen'}).actions, [move('pen','shelf')]);
  assert.deepEqual(run('把它放到桌上。',{...start,held:'pencil'}).actions, [move('pencil','desk')]);
  assert.deepEqual(action('Move the pen holder 2.5 cm to the right.'), shift('pen-holder','right',2.5,'cm'));
  assert.deepEqual(action('Slide the yellow pencil left by 7 mm'), shift('pencil','left',7));
  assert.deepEqual(action('把蓝色笔朝搁板移 30 毫米。'), shift('pen','back',30));
  assert.deepEqual(action('将笔筒向右移 2.5 厘米。'), shift('pen-holder','right',2.5,'cm'));
});

test('ruler questions report the measured surface centre with no motion', () => {
  const mark = start.objects.find(item=>item.id==='book').ruler.centre;
  for (const [q,lang] of [['What ruler mark is the red book at?', 'en'],['红书在哪个刻度？', 'zh']]) {
    const response = run(q,start,lang);
    assert.deepEqual(response.actions,[]);
    assert.ok(response.reply.includes(String(mark)));
    assert.match(response.reply,/desk|桌面/);
  }
});

test('unrecognized, ambiguous, incomplete and negated commands never propose a movement', () => {
  for(const q of [
    'help','What can you do?', '你能做什么？', 'Put the book on the shelf',
    'Put it in the holder', 'Pick up the pencil and move the pen',
    'Do not move the pen 20 mm right', 'Move the pen right',
    'Move the holder 30 right', 'Move the pen 0 mm left', 'Move the pen 200 kg forward',
    'Do not wave', 'Wave and bow', 'Put the pen holder into the pen holder',
    'Put the red book on the left side of the shelf and the notebook on the right.',
    '把笔筒向右移', '别拿起钢笔', '不要把红书放在整理架左边', '把红书放在搁板左侧再拿起钢笔',
    'constructor','__proto__','<script>window.alert(1)</script>',''
  ]) {
    assert.deepEqual(commands(q), [], q);
    assert.ok(run(q, start, 'zh').reply.includes('每次输入一条指令'));
  }
  assert.deepEqual(run('Pick up the pen', {objects:[]}).actions, []);
});

for (const [level, order] of Object.entries({easy:[0,1], medium:[3,1,2], hard:[4,5,6,7,8,9,10]})) {
  test(level + ' can be solved and replayed from a fresh desk using bilingual commands', async () => {
    const timed = createTimedChallenge();
    timed.select(level);
    let state = initialState(0,'desk');
    const history = [];
    timed.start(state);
    for(const i of order) {
      const lang = i%2 === 0 ? 'en' : 'zh';
      const question = localExamples[lang][i];
      const {actions,reply} = await interpret(question,lang,state,history);
      assert.equal(actions.length,1,question);
      const plan = planActions(state, actions);
      timed.append(plan.steps);
      state = plan.result;
      history.push({role:'user',content:question},{role:'assistant',content:reply});
    }
    const summary = snapshot(state);
    const item = id => summary.objects.find(o=>o.id===id);
    for(const id of ['book','notebook']) assert.equal(item(id).onShelf,true);
    assert.equal(item('book').position[0] < item('notebook').position[0],level!=='hard');
    assert.equal(item('book').restingOn, {easy:'flat',medium:'short-edge',hard:'face-down'}[level]);
    assert.equal(item('notebook').restingOn,level==='hard'?'spine':'flat');
    assert.equal(inHolder(state, item('pen')), level==='medium');
    assert.equal(inHolder(state, item('pencil')), level==='hard');
    if(level==='hard'){
      assert.deepEqual(item('pen-holder').position.slice(0,2), [160,65]);
      assert.deepEqual(item('pen').position.slice(0,2), [95,-135]);
      assert.deepEqual(item('pen').rpy,[0,0,90]);
    }
    timed.finish(state);
    const playback = timed.beginReplay();
    for (const step of playback.steps) applyStep(playback.scene,step);
    assert.deepEqual(snapshot(playback.scene),summary);
    timed.endReplay();
    assert.equal(timed.summary().moves,order.length);
  });
}

test('all suggestions handled by the integrated command chain without network access',async () => {
  for(const [language, questions] of Object.entries(localExamples)){
    for(const [index, question] of questions.entries()) {
      const result = await interpret(question,language);
      assert.equal(result.actions.length,index===12?0:1,question + ': ' + result.reply);
      if(index===12) assert.match(result.reply,/desk|桌面/);
      validateActions(result.actions);
    }
  }
});
