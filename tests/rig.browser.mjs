// Exercise the custom builder using a v1 classroom file and all eight working
// programs. HOUSE_LIVE=1 runs these same checks on Pages.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {browser,errors,open} from './house-browser.mjs';
import missions from '../home-helper-lab/missions/catalog.mjs';
import {workbook,validate} from '../home-helper-lab/missions/project.mjs';
import {starter} from '../home-helper-lab/missions/kinematics.mjs';

async function upload(page,buffer){
  await page.locator('#file').setInputFiles({name:'design.json',mimeType:'application/json',buffer});
  await page.locator('[data-confirm]').click();
  await page.waitForSelector('#directory .resume, #directory .passed');
}

try{
  const page=await open(),el=s=>page.locator(s),click=s=>el(s).click();
  const book=workbook(missions);
  book.version=1;
  for(const m of missions)book.missions[m.id]={...m.example,solved:false};
  await upload(page,Buffer.from(JSON.stringify(book)));
  for(const m of missions){
    await click('.pin[data-mission="'+m.id+'"]');
    await click('#designTab');
    await click('#custom');
    assert.equal(await el('#base option').count(),m.rig.bases.length);
    assert.equal(await el('[data-joint]').count(),2);
    await click('[data-view=arm]');
    await el('#poseIndex').press('ArrowRight');
    assert.match(await el('#phase').innerText(),/Pose 1 /);
    await click('#homePose');
    assert.equal(await el('#phase').innerText(),'Park position');
    if(m.id==='parcel'){
      await el('#base').selectOption('tracks');
      await el('#mount').selectOption('left');
      await click('#addLink');
      await el('[data-joint="2"]').selectOption('lift');
      await el('[data-length="2"]').fill('24');
      await el('[data-length="2"]').press('Enter');
      await click('[data-link=up][data-i="2"]');
      assert.equal(await el('[data-joint="1"]').inputValue(),'lift');
      await click('[data-link=remove][data-i="1"]');
      await click('#designUndo');
      assert.equal(await el('[data-length="1"]').inputValue(),'24');
      await click('#designRedo');
      assert.equal(await el('[data-joint]').count(),2);
      await click('#standard');await click('#custom');
      assert.equal(await el('#mount').inputValue(),'left');
      await el('#base').selectOption('wheels');
      await el('[data-range="0"]').press('Home');
      await el('[data-range="1"]').press('Home');
      assert.match(await el('#feedback').innerText(),/Short by/);
      await click('#startCode');await click('#step');
      await page.waitForSelector('.row.problem');
      assert.match(await el('#feedback').innerText(),/Cannot park/);
      await click('#designTab');await click('#resetLinks');
      for(const input of await el('[data-length]').all()){
        await input.fill('24');await input.press('Enter');
      }
      await click('#startCode');await click('.row:nth-child(3) [data-act=jump]');
      assert.match(await el('#feedback').innerText(),/Open Design/);
      await click('#designTab');
      assert.equal(await el('#phase').innerText(),'Your step 3');
      assert.match(await el('#feedback').innerText(),/Short by/);
      await click('#resetLinks');
      assert.match(await el('#feedback').innerText(),/now fits/);
    }
    await click('[data-view=room]');
    await click('#startCode');
    assert.equal(await el('.row').count(),m.example.steps.length);
    await el('#speed').selectOption('4');
    await click('#run');await page.waitForSelector('#report[data-result=win]');
    assert.equal(await el('#flags .yes').count(),2);
    await click('#leave');await page.waitForSelector('#map:not([hidden])');
    assert.deepEqual(errors,[]);
    console.log('PASS',m.id,'custom design completed the program and parked');
  }
  assert.equal(await el('#score').innerText(),'8 / 8 complete');
  const [download]=await Promise.all([page.waitForEvent('download'),click('#save')]);
  const data=readFileSync(await download.path());
  const copy=validate(JSON.parse(data),missions);
  for(const m of missions)assert.deepEqual(copy.missions[m.id].design.rig,starter(m));
  await page.reload();await page.waitForSelector('#directory .passed');
  assert.equal(await el('#directory .passed').count(),8);
  await page.close();
  const phone=await open(true);
  await upload(phone,data);
  await phone.locator('.pin[data-mission=pantry]').tap();
  await phone.locator('#designTab').tap();
  await phone.waitForSelector('#mount');
  assert.equal(await phone.locator('#base').inputValue(),'cabinet');
  assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await phone.locator('[data-joint="1"]').selectOption('turn');
  await phone.locator('#leave').tap();
  await phone.waitForSelector('#map:not([hidden])');
  assert.equal(await phone.locator('#directory .passed').count(),7);
  assert.deepEqual(errors,[]);
  console.log('PASS v1 import, v2 export, reload, phone and progress invalidation');
}finally{
  if(errors.length)console.error(errors);
  await browser.close();
}
