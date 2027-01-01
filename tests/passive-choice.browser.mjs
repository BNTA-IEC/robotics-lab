// Optional integration test. Run with Node, Playwright and installed Chrome.
// All requests are intercepted and served from this checkout.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {existsSync} from 'node:fs';

const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const base='https://classroom.test/robotics-lab/';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking']});
const errors=[];
const pairs={
  vase:{fork:{gap:10,length:17},hook:{offset:5.25,lip:2}},
  mug:{fork:{gap:11,length:18},hook:{offset:6.5,lip:1.5}}
};
const results=[];

async function lab(start,mobile=false){
  const page=await browser.newPage({serviceWorkers:'block',isMobile:mobile,hasTouch:mobile,
    viewport:mobile?{width:390,height:844}:{width:1366,height:900}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(base)){
      const file=resolve(root,decodeURIComponent(new URL(url).pathname.slice('/robotics-lab/'.length)));
      if(file.startsWith(root+sep)&&existsSync(file)){
        return route.fulfill({path:file,...(/\.m?js$/.test(file)?{contentType:'text/javascript'}:{})});
      }
    }
    errors.push(url);return route.abort();
  });
  const el=selector=>page.locator(selector);
  const click=selector=>mobile?el(selector).tap():el(selector).click();
  const task=id=>click('button[data-task="'+id+'"]');
  const tool=id=>click('button[data-tool="'+id+'"]');
  const edit=async values=>{
    for(const [id,value] of Object.entries(values)){
      const number=el('#'+id);
      await number.fill(String(value));await number.blur();
    }
  };
  const check=async (id,choice,values)=>{
    for(const [group,options,current] of [['task',['vase','mug'],id],['tool',['fork','hook'],choice]]){
      for(const opt of options){
        const button=el('button[data-'+group+'="'+opt+'"]');
        assert.equal(await button.getAttribute('aria-pressed'),String(current===opt),group+' '+opt);
      }
    }
    for(const selector of ['#run','#step','#progress'])assert.equal(await el(selector).isEnabled(),!!choice,selector);
    assert.equal(await el('#progress').inputValue(),'0','Selection starts at the initial pose');
    for(const [key,value] of Object.entries(values??{})){
      assert.equal(Number(await el('#'+key).inputValue()),value,id+' '+choice+' '+key);
    }
    if(mobile)assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Phone layout fits horizontally');
  };
  const trial=async (id,choice,result)=>{
    await check(id,choice,pairs[id][choice]);
    if(result==='Stopped')await click('#step');
    else await click('#run');
    await page.waitForSelector('body[data-result="'+(result==='Stopped'?'fail':'pass')+'"]');
    assert.equal(await el('#phase').innerText(),result==='Stopped'?'Stopped':'Complete');
    assert.equal(Number(await el('#progress').inputValue())===1000,result==='Delivered');
    results.unshift([id,choice,result]);
    assertLog(await el('#logNote').innerText(),results[0]);
  };
  await page.goto(base+'home-helper-lab/fixed-tools.html#'+start);
  await el('#loading').waitFor({state:'hidden'});
  assert.ok(await el('header img').evaluate(img=>img.naturalWidth>0));
  await check(start,null);
  return {page,el,click,task,tool,check,edit,trial};
}
function assertLog(text,expected){
  for(const word of expected)assert.match(text,new RegExp(word,'i'));
}

try{
  const {page,el,click,task,tool,check,edit,trial}=await lab('vase');
  await tool('fork');await edit(pairs.vase.fork);
  await click('#run');
  await page.waitForFunction(()=>document.querySelector('#progress').valueAsNumber>0);
  await tool('hook');
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await check('vase','hook');
  assert.match(await el('#allTrials').innerText(),/\(0\)/);
  await edit(pairs.vase.hook);await trial('vase','hook','Stopped');
  await tool('fork');
  await el('#speed').selectOption('2');await trial('vase','fork','Delivered');
  await task('mug');await check('mug',null);
  await tool('hook');await edit(pairs.mug.hook);await trial('mug','hook','Delivered');
  await tool('fork');await edit(pairs.mug.fork);await trial('mug','fork','Stopped');
  await task('vase');await check('vase','fork',pairs.vase.fork);
  await tool('hook');await check('vase','hook',pairs.vase.hook);
  await click('#projects');
  const [download]=await Promise.all([page.waitForEvent('download'),click('#download')]);
  const file=await download.path();

  // A new mobile session proves the file is sufficient without shared storage.
  const phone=await lab('mug',true);
  await phone.click('#projects');await phone.el('#source').setInputFiles(file);
  await phone.el('#sheet').waitFor({state:'hidden'});
  await phone.check('vase','hook',pairs.vase.hook);
  await phone.task('mug');await phone.check('mug','fork',pairs.mug.fork);
  await phone.edit({gap:14,length:12});
  await phone.tool('hook');await phone.check('mug','hook',pairs.mug.hook);
  await phone.task('vase');await phone.tool('fork');await phone.check('vase','fork',pairs.vase.fork);
  await phone.click('#allTrials');
  const rows=phone.el('[data-trial]');
  assert.equal(await rows.count(),results.length,'One row per completed trial');
  for(const [i,row] of results.entries())assertLog(await rows.nth(i).innerText(),row);
  await phone.click('[data-trial="0"]');
  await phone.check('mug','fork',pairs.mug.fork);
  assert.deepEqual(errors,[]);
  console.log('PASS no preset tool, interrupted motion, four pairings, independent dimensions, mobile project and trial restore');
}finally{await browser.close()}
