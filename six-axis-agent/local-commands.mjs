// One complete command per turn. The same planner, preview and Run button
// check these proposals as in the connected lab. No code is evaluated.
export const localExamples = {
  en: [
    'Put the red book on the left side of the shelf',
    'Put the blue notebook on the right side of the shelf',
    'Put the pen in the holder',
    'Stand the red book on its short edge on the left side of the shelf',
    'Rest the blue notebook on its spine on the left side of the shelf',
    'Put the red book face down on the right side of the shelf',
    'Move the holder 20 mm right',
    'Put the pencil in the holder',
    'Move the pen 20 mm right',
    'Move the pen 30 mm toward the shelf',
    'Point the pen tip left',
    'Pick up the pen',
    'Where is the red book?',
    'Put the red book at the 150 mark on the shelf',
    'Rotate joint 1 by 10 degrees clockwise',
    'Go home', 'Wave', 'Undo', 'Put everything back'
  ],
  zh: [
    '把红书放在整理架左边',
    '把蓝色笔记本放在整理架右边',
    '把钢笔放进笔筒',
    '把红书用短边立在搁板左侧',
    '把蓝色笔记本书脊朝下放在搁板左侧',
    '把红书封面朝下放在搁板右侧',
    '把笔筒向右移动20毫米',
    '把铅笔放进笔筒',
    '把钢笔向右移动20毫米',
    '把钢笔朝搁板移30毫米',
    '把钢笔笔尖朝左',
    '拿起钢笔',
    '红书在哪里？',
    '把红书放在整理架150毫米刻度处',
    '关节1顺时针旋转10度',
    '回到初始姿势', '挥手', '撤销', '把所有东西放回原位'
  ]
};

const items = {
  book: ['red book', '红书', '红色书本', '红色书', '红色的书', '红书本'],
  notebook: ['blue notebook', 'notebook', 'blue book', '蓝色笔记本', '笔记本', '蓝笔记本', '蓝色书本'],
  'pen-holder': ['square pen holder', 'pen holder', 'holder', 'pen cup', 'cup', '方形笔筒', '笔筒'],
  pen: ['blue pen', 'pen', '蓝色钢笔', '钢笔', '蓝色笔', '蓝笔'],
  pencil: ['yellow pencil', 'pencil', '黄色铅笔', '铅笔'],
  held: ['it', '它']
};
const names = new Map(Object.entries(items).flatMap(([id, names]) => names.map(name => [name, id])));
// Longest first so “pen holder” and “蓝色笔记本” cannot be mistaken for pens.
const subject = '(' + [...names.keys()].sort((a,b) => b.length - a.length).join('|') + ')';
const pick = new RegExp('^(?:pick up (?:the )?|lift (?:the )?|grab (?:the )?|拿起|夹起|抓起)' + subject + '$');
const pickUp = new RegExp('^pick (?:the )?' + subject + ' up$');
const rulerEn = new RegExp('^what (?:ruler )?mark is (?:the )?' + subject + ' at[?]?$');
const rulerZh = new RegExp('^' + subject + '在(?:尺子?上)?(?:的)?(?:哪个|多少)(?:毫米)?刻度(?:处)?[?]?$');
const english = new RegExp('^(put|place|move|slide|shift|lay|stand|rest|return|point|turn) (?:the )?' + subject + ' (.+)$');
const chinese = new RegExp('^(?:把|将)?' + subject + '(.+)$');
const shortcuts = [
  [/^(?:wave|wave hello|hello|hi|挥手|招手|你好)$/, 'wave'],
  [/^(?:dance|do a dance|跳舞)$/, 'dance'],
  [/^(?:bow|鞠躬)$/, 'bow'],
  [/^(?:draw a circle|画圈|画一个圆)$/, 'circle'],
  [/^(?:undo(?: the last (?:move|command))?|撤销(?:上一步|刚才的任务)?)$/, 'undo'],
  [/^(?:restore|put everything back(?: where it started)?|(?:把|将)?(?:所有东西|全部物品)放回原位|全部归位)$/, 'restore']
];
const sides = {left:'left',right:'right',middle:'middle',center:'middle',centre:'middle',左:'left',右:'right',中:'middle'};

function destination(text) {
  if (/^(?:(?:in|into|inside) (?:the )?(?:pen )?(?:holder|cup)|放(?:进|入|到|在)笔筒(?:里|内)?)$/.test(text)) return 'pen-holder';
  if (/^(?:(?:on|onto|to) (?:the )?(?:desk|table)|放(?:到|在)(?:桌上|桌子上|桌面上?))$/.test(text)) return 'desk';
  if (/^(?:back|back in place|to (?:its |the )?(?:original|starting) position|放回原位)$/.test(text)) return 'start';
  const position = /^(?:on|onto|to|at|in) (?:the )?(?:(left|middle|center|centre|right)(?: side)? (?:of (?:the )?)?)?(?:shelf|organizer|organiser)(?: (?:on the )?(left|right|middle))?$/.exec(text);
  if (position && !(position[1] && position[2])) {
    const side = position[1] || position[2];
    return side ? 'shelf-' + sides[side] : 'shelf';
  }
  const zh = /^(?:放|摆|立)(?:到|在)(?:整理架|书架|搁板)上?(?:([左右])(?:边|侧)?|(中)(?:间|部|央)?)?$/.exec(text);
  if (zh) return zh[1] || zh[2] ? 'shelf-' + sides[zh[1] || zh[2]] : 'shelf';
}

const directions = {
  left:'left',right:'right',forward:'front',front:'front',back:'back',backward:'back',
  'toward the shelf':'back','towards the shelf':'back','toward the chair':'front',
  左:'left',右:'right',前:'front',后:'back',搁板:'back',整理架:'back',椅子:'front'
};
function shift(object, text) {
  const amountFirst = /^(?:by )?(\d+(?:\.\d+)?)\s*(mm|cm) (?:to the )?([a-z ]+)$/.exec(text);
  const directionFirst = /^(?:to the )?([a-z ]+?) (?:by )?(\d+(?:\.\d+)?)\s*(mm|cm)$/.exec(text);
  const zh = /^(?:向|往|朝)(左|右|前|后|搁板|整理架|椅子)(?:移动|移|挪动|挪)?(\d+(?:\.\d+)?)(毫米|厘米|mm|cm)$/.exec(text);
  const match = directionFirst || zh;
  if (!amountFirst && !match) return;
  const [, side, count, units] = match || [null, amountFirst[3], amountFirst[1], amountFirst[2]];
  const distance = Number(count);
  if (Object.hasOwn(directions, side) && Number.isFinite(distance) && distance > 0) {
    return {type:'shift', object, direction:directions[side], distance, unit:/^(?:cm|厘米)$/.test(units) ? 'cm' : 'mm'};
  }
}

const poses = [
  [/^(?:on its short edge |upright |用短边|短边朝下)/, 'short-edge'],
  [/^(?:on its (?:bound )?spine |书脊朝下,?)/, 'spine'],
  [/^(?:face[- ]down |(?:翻面,?让)?封面朝下,?|反面朝上,?)/, 'face-down'],
  [/^(?:flat |平(?=放))/, 'flat']
];

export function localCommand(question, scene = {}, language = 'en') {
  const zh = language === 'zh';
  const text = question.normalize('NFKC').toLowerCase().trim().replace(/^(?:please |请)/, '').replace(/[.!。]+$/, '').replace(/\s+/g, ' ');
  const reply = message => ({reply:message, actions:[]});
  const propose = action => ({
    reply:zh ? '请检查动作预览，再决定是否运行。' : 'Check the movement preview before you run it.',
    actions:[action]
  });
  const help = zh
    ? '每次输入一条指令，例如“把红书放在整理架左边”、“把钢笔放进笔筒”或“把笔筒向右移动20毫米”。也可以输入“撤销”或“挥手”。'
    : 'Try one command at a time. For example, “Put the red book on the left side of the shelf”, “Put the pen in the holder” or “Move the holder 20 mm right”. You can also say “Undo” or “Wave”.';
  if (/^(?:help|commands|what can you do|帮助|指令|你能做什么)\??$/.test(text)) return reply(help);
  const unsupported = () => reply((zh ? '我没读懂这条指令。' : 'I didn’t understand that command. ') + help);
  for (const [pattern, type] of shortcuts) if (pattern.test(text)) return propose({type});

  const compact = text.replace(/\s/g, '');
  const measure = rulerEn.exec(text) || rulerZh.exec(compact);
  const pickup = pick.exec(text) || pickUp.exec(text) || pick.exec(compact) || /^(?:把|将)(.+?)(?:拿起|夹起|抓起)$/.exec(compact);
  const en = english.exec(text);
  const cn = chinese.exec(compact);
  let object = names.get(measure?.[1] ?? pickup?.[1] ?? en?.[2] ?? cn?.[1]);
  if (object === 'held') object = scene.held;
  const item = scene.objects?.find(item => item.id === object);
  if (!item) return unsupported();
  if (measure) {
    if (!item.ruler) return reply(zh ? '这个物品目前没有对应的刻度。' : 'This item has no current ruler reading.');
    const {surface, centre} = item.ruler;
    return reply(zh ? `${item.zh}的中心在${surface==='desk'?'桌面':'整理架'}尺的 ${centre} 毫米刻度处。`
      : `The centre of the ${item.name} is at the ${centre} mm mark on the ${surface} ruler.`);
  }
  if (pickup) return propose({type:'pick', object});
  const verb = en?.[1];
  let rest = en?.[3] ?? cn[2];
  if (!verb || /^(?:move|slide|shift)$/.test(verb)) {
    const action = shift(object, rest);
    if (action) return propose(action);
  }
  if (!verb || verb === 'point' || verb === 'turn') {
    const tip = /^(?:tip |so (?:its |the )?tip points |笔尖朝)(left|right|左|右)$/.exec(rest);
    if (tip && ['pen','pencil'].includes(object)) {
      return propose({type:'transfer', object, target:'current', orientation:[0,0,sides[tip[1]] === 'left' ? 90 : -90]});
    }
    if (verb === 'point') return unsupported();
  }
  let posture;
  for (const [pattern, pose] of poses) {
    if (pattern.test(rest)) {posture = pose; rest = rest.replace(pattern, ''); break;}
  }
  if (!posture && (verb === 'stand' || rest.startsWith('立在'))) posture = 'short-edge';
  if (verb === 'turn' && !posture) return unsupported();
  if (posture && !['book','notebook'].includes(object) && posture !== 'flat') return unsupported();
  const target = destination(rest);
  if (!target || object === target) return unsupported();
  return propose({type:'transfer', object, target, ...(posture ? {posture} : {})});
}
