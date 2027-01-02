import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../home-helper-lab/missions/catalog.mjs';
import {MAX,blank,trace,validate,workbook} from '../home-helper-lab/missions/project.mjs';

// One concrete blocked program per location. Later instructions must never
// override a stop or make an earlier failed transfer count as a pass.
const obstacles={
  parcel:[['forward'],/boots/i],
  pots:[['deploy','near'],/marker/i],
  water:[['deploy','left'],/tap/i],
  weed:[['unlock','left','front','down','hold','up','left'],/hose/i],
  berry:[['deploy','right','lower'],/full/i],
  glass:[['start','left'],/frame/i],
  mow:[['leave','ahead','right','ahead'],/trunk/i],
  pantry:[['up','up','in','grip','out'],/lip/i],
};
const copy=data=>JSON.parse(JSON.stringify(data));

function completedBook() {
  const book=workbook(catalog);
  for(const m of catalog) book.missions[m.id]={...copy(m.example),solved:true};
  return book;
}

function numericFrame(frame,keys,context) {
  assert.deepEqual(Object.keys(frame.state).sort(),keys,context);
  assert.ok(keys.length && Object.values(frame.state).every(Number.isFinite),context);
  assert.equal(typeof frame.status.done,'boolean',context);
  assert.equal(typeof frame.status.parked,'boolean',context);
  assert.ok(frame.message?.trim(),context);
}

test('the house has eight independent parked robot designs, each awaiting a tool choice',()=>{
  const book=workbook(catalog);
  assert.equal(catalog.length,8);
  assert.deepEqual(Object.keys(book.missions).sort(),Object.keys(obstacles).sort());
  assert.deepEqual(validate(copy(book),catalog),book);
  for(const m of catalog){
    const draft=book.missions[m.id];
    assert.deepEqual(draft,blank(m));
    assert.deepEqual(draft.steps,[]);
    assert.equal(draft.design.tool,null);
    assert.equal(draft.solved,false);
    assert.ok(new Set(m.tools.map(t=>t.id)).size>=2);
    assert.ok(m.params.length>=2);
    for(const p of m.params)assert.equal(draft.design[p.key],p.value);
    const {frames,won}=trace(m,{...draft,steps:m.example.steps});
    assert.equal(won,false,m.id);
    assert.equal(frames.length,1,m.id);
    const [start]=frames;
    numericFrame(start,Object.keys(start.state).sort(),m.id);
    assert.equal(start.status.parked,true,m.id);
    assert.equal(start.status.done,false,m.id);
  }
});

test('all eight examples replay deterministically through work, withdrawal and parking',()=>{
  for(const m of catalog) {
    const example=copy(m.example);
    const {frames,won}=trace(m,example);
    assert.equal(won,true,m.id+' '+frames.at(-1).message);
    assert.equal(frames.length,example.steps.length+1);
    const keys=Object.keys(frames[0].state).sort();
    assert.ok(frames[0].status.parked&&!frames[0].status.done);
    assert.ok(frames.some(f=>f.status.done&&!f.status.parked),m.id+' requires a return journey');
    for(let i=0;i<frames.length;i++) {
      const frame=frames[i],ctx=m.id+' step '+i;
      numericFrame(frame,keys,ctx);
      assert.ok(!frame.error,ctx);
      // Editing or scrubbing back to any prefix must reproduce the original state.
      const run=trace(m,{design:example.design,steps:example.steps.slice(0,i)});
      assert.deepEqual(run.frames.at(-1),frame,ctx);
      assert.equal(run.won,i===example.steps.length,ctx);
    }
    assert.ok(frames.at(-1).status.parked&&frames.at(-1).status.done);
    assert.deepEqual(example,m.example,'replay leaves the original design intact');
  }
});

test('the first obstacle interrupts playback, preserving the previous frame and a useful explanation',()=>{
  for(const m of catalog) {
    const [bad,reason]=obstacles[m.id];
    const steps=bad.concat(m.example.steps);
    assert.ok(steps.every(id=>m.commands.some(c=>c.id===id)),m.id);
    const {frames,won}=trace(m,{design:m.example.design,steps});
    assert.equal(won,false,m.id);
    assert.equal(frames.length,bad.length+1,m.id);
    const last=frames.at(-1);
    assert.equal(last.error,true,m.id);
    assert.match(last.message,reason,m.id);
    assert.deepEqual(last.state,frames.at(-2).state,m.id);
  }
});

test('a saved house restores all eight programs independently and recomputes completion',()=>{
  const book=completedBook();
  const parsed=copy(book);
  const reopened=validate(parsed,catalog);
  assert.deepEqual(reopened,book);
  for(const m of catalog) {
    const fromFile=parsed.missions[m.id];
    const saved=reopened.missions[m.id];
    assert.notEqual(fromFile.steps,saved.steps);
    assert.notEqual(fromFile.design,saved.design);
    assert.ok(trace(m,saved).won,m.id);
    // Claiming success in a file without completing the return cannot earn a badge.
    fromFile.steps.pop();
    assert.equal(validate(parsed,catalog).missions[m.id].solved,false,m.id);
    assert.ok(trace(m,saved).won);
  }
});

test('invalid project identity, missing missions and malformed designs or programs are rejected',()=>{
  const book=completedBook();
  for(const data of [null,{},[],false,{...book,type:'classic'},{...book,version:'1'},
    {...book,version:2},{...book,missions:null},{...book,missions:[]}]){
    assert.throws(()=>validate(data,catalog));
  }
  for(const m of catalog){
    const p=m.params[0];
    const invalid=[
      row=>{delete row.design;},
      row=>{row.design.tool='unknown';},
      row=>{row.design.tool={id:m.tools[0].id};},
      row=>{row.steps=m.example.steps.join(',');},
      row=>{row.steps=[null];},
      row=>{row.steps=['unknown'];},
      row=>{row.steps=Array(MAX+1).fill(m.commands[0].id);},
      ...[null,NaN,Infinity,String(p.value),p.min-p.step,p.max+p.step,p.min+p.step/2]
        .map(bad=>row=>{row.design[p.key]=bad;}),
    ];
    for(const corrupt of invalid) {
      const broken=copy(book);
      corrupt(broken.missions[m.id]);
      assert.throws(()=>validate(broken,catalog),m.id);
    }
    const missing=copy(book);
    delete missing.missions[m.id];
    assert.throws(()=>validate(missing,catalog),m.id);
  }
});
