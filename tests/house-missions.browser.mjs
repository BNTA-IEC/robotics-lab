// Run from the checkout with Playwright and Chrome installed. Set HOUSE_LIVE=1
// to test the deployed public site in an isolated browser context.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {existsSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import missions from '../home-helper-lab/missions/catalog.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const live=process.env.HOUSE_LIVE==='1';
const base=live?'https://bnta-iec.github.io/robotics-lab/':'https://classroom.test/fork/';
const root=fileURLToPath(new URL('../',import.meta.url));
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking']});
const errors=[];
async function open(mobile=false){
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',c=>{if(c.type()==='error')errors.push(c.text().slice(0,150));});
  p.on('response',r=>{if(!r.ok()&&r.status()>=400)errors.push(r.url());});
  if(!live)await p.route('**/*',route=>{
    const url=route.request().url();
    if(!url.startsWith(base))return route.abort();
    const path=decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]);
    const filename=resolve(root,path+(path.endsWith('/')?'index.html':''));
    if(!filename.startsWith(resolve(root)+sep)||!existsSync(filename))return route.abort();
    return route.fulfill({path:filename,...(/\.m?js$/.test(filename)?{contentType:'text/javascript'}:{})});
  });
  p.setDefaultTimeout(20000);
  await p.goto(base+'home-helper-lab/',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#pins [data-mission=parcel]');
  return p;
}
try{
  const p=await open(),el=s=>p.locator(s),click=s=>el(s).click();
  assert.equal(await el('.pin').count(),8);
  assert.ok(await el('#plot img').evaluate(e=>e.naturalWidth>1000));
  assert.ok(await el('header img').evaluate(e=>e.naturalWidth>0));
  for(const m of missions){
    await click('#pins [data-mission="'+m.id+'"]');
    await p.waitForSelector('#mission:not([hidden])');
    assert.equal(await el('#job').innerText(),m.title);
    assert.equal(await el('[data-tool][aria-pressed=true]').count(),0);
    assert.ok(await el('#codeTab').isDisabled());
    const other=m.tools.find(t=>t.id!==m.example.design.tool);
    await click('[data-tool="'+other.id+'"]');
    await click('[data-tool="'+m.example.design.tool+'"]');
    for(const field of m.params){
      const input=el('[data-param="'+field.key+'"]');
      const set=async value=>input.evaluate((e,v)=>{
        e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));
      },value);
      await set(field.min);await set(m.example.design[field.key]);
    }
    await click('#startCode');
    await el('#speed').selectOption('4');
    if(m.id==='parcel'){
      await click('[data-add=forward]');
      await p.waitForSelector('[data-result=fail]');
      assert.match(await el('#feedback').innerText(),/boots/);
      await click('[data-act=insert]');await click('[data-add=left]');
      assert.equal(await el('.row').count(),2);
      await click('[data-act=copy] >> nth=0');
      await click('[data-act=delete] >> nth=0');
      await click('[data-act=down] >> nth=0');
      assert.match(await el('#feedback').innerText(),/boots/);
      await click('#undo');await click('#redo');await click('#clear');
      await click('#example');await click('[data-confirm]');
      await click('#step');await p.waitForSelector('#step:enabled');
      await click('#example');
      assert.equal(await el('.row').count(),0);
      await el('#auto').uncheck();
    }
    for(const cmd of m.example.steps)await click('[data-add="'+cmd+'"]');
    assert.equal(await el('.row').count(),m.example.steps.length);
    await click('#run');
    if(m.id==='parcel'){
      await click('#run');assert.match(await el('#run').innerText(),/Resume/);await click('#run');
    }
    await p.waitForSelector('[data-result=win]');
    assert.equal(await el('#flags .yes').count(),2);
    assert.ok(await el('#viewport canvas').evaluate(e=>e.width>0));
    console.log('PASS',m.id,m.example.steps.length,await el('#feedback').innerText());
    await click('#leave');
    await p.waitForSelector('#map:not([hidden])');
    assert.ok(!errors.length,errors.join(' / '));
  }
  assert.equal(await el('#score').innerText(),'8 / 8 complete');
  const [download]=await Promise.all([p.waitForEvent('download'),click('#save')]);
  const contents=readFileSync(await download.path());
  await p.reload();await p.waitForSelector('#directory .passed');
  assert.equal(await el('#directory .passed').count(),8);
  await p.close();
  const phone=await open(true);
  await phone.locator('#file').setInputFiles({name:'house.json',mimeType:'application/json',buffer:contents});
  await phone.locator('[data-confirm]').tap();
  await phone.waitForSelector('#directory .passed');
  assert.equal(await phone.locator('#directory .passed').count(),8);
  await phone.locator('.pin[data-mission=pantry]').tap();
  await phone.waitForSelector('#program:not([hidden])');
  assert.equal(await phone.locator('.row').count(),12);
  await phone.locator('#speed').selectOption('4');
  await phone.locator('#run').tap();
  await phone.waitForSelector('[data-result=win]');
  assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await phone.locator('#designTab').tap();
  await phone.locator('[data-param=rail]').press('Home');
  await phone.locator('#startCode').tap();await phone.locator('#run').tap();
  await phone.waitForSelector('[data-result=fail]');
  await phone.locator('#leave').tap();await phone.waitForSelector('#map:not([hidden])');
  assert.equal(await phone.locator('#directory .passed').count(),7);
  assert.deepEqual(errors,[]);
  console.log('PASS browser persistence, transfer, phone playback and design invalidation');
}finally{await browser.close();}
