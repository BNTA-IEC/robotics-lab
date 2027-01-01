// Run with Playwright and installed Chrome. Every request is intercepted.
// The mock relay checks browser behaviour only, without using the live service.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {extname,resolve,sep} from 'node:path';
import {existsSync} from 'node:fs';
import {RELAY} from '../six-axis-agent/agent.mjs';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const site='https://bnta-iec.github.io';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking']});
const errors=[],calls=[];
let response='unavailable';
try{
  const page=await browser.newPage({viewport:{width:1280,height:900},serviceWorkers:'block'});
  page.setDefaultTimeout(30000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.url()===RELAY){
      const headers={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'};
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
      const payload=req.postDataJSON();
      const {question}=JSON.parse(payload.messages.at(-1).content);
      calls.push({question,payload,headers:req.headers()});
      if(response==='unavailable')return route.fulfill({status:503,headers,json:{error:'provider'}});
      if(response==='drop')return route.abort('failed');
      const actions=question==='Show a greeting'?[{type:'wave'}]:[];
      return route.fulfill({headers,json:{choices:[{message:{content:JSON.stringify({reply:'Test answer.',actions})}}]}});
    }
    if([site,'https://fork.example'].includes(url.origin)&&url.pathname.startsWith('/robotics-lab/')){
      let dest=url.pathname.slice('/robotics-lab/'.length);
      if(dest.endsWith('/'))dest+='index.html';
      const file=resolve(root,dest);
      if(file.startsWith(root+sep)&&existsSync(file)){
        const type={'.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary'}[extname(file)];
        return route.fulfill({path:file,...(type?{contentType:type}:{})});
      }
    }
    errors.push(req.url());return route.abort();
  });
  const el=id=>page.locator('#'+id);
  const state=()=>page.evaluate(()=>window.robotLabSnapshot());
  const idle=()=>page.waitForFunction(()=>!window.robotLabSnapshot().connecting&&!window.robotLabSnapshot().busy);
  const load=async origin=>{
    await page.goto(origin+'/robotics-lab/six-axis-agent/?lang=en',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#scene[data-model-state=ready] canvas');
    await idle();
    assert.ok(await page.locator('header img').evaluate(img=>img.naturalWidth>0));
  };
  const shot=async label=>{
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,label);
    console.log(label);
    if(process.env.SIX_PREVIEW)console.log('IMAGE:'+(await page.screenshot({type:'jpeg',quality:70})).toString('base64'));
  };
  const send=async text=>{await el('prompt').fill(text);await el('send').click();};
  await load('https://fork.example');
  assert.equal(await el('connection-state').textContent(),'Local commands');
  await send('Help');await idle();assert.equal(calls.length,0);
  assert.equal(await el('connection-retry').isVisible(),false);
  await shot('Fork uses local commands without contacting the relay');
  await load(site);
  assert.equal(calls.length,1);assert.equal(calls[0].question,'connection_check');
  assert.equal((await state()).connected,false);
  assert.equal(await el('connection-retry').textContent(),'Retry AI');
  assert.equal(await el('connection-retry').isVisible(),true);
  await page.setViewportSize({width:320,height:720});
  await shot('Phone after failed connection check');
  await el('language').click();
  assert.equal(await el('connection-state').textContent(),'本地指令');
  assert.equal(await el('connection-retry').textContent(),'重连 AI');
  await el('connection-state').click();
  const bounds=await el('connection-panel').boundingBox();
  assert.ok(bounds.x>=0&&bounds.x+bounds.width<=320);
  await shot('Chinese connection help fits the phone');
  await el('connection-state').click();
  await send('这句话只在本地处理');await idle();
  assert.equal(calls.length,1);
  response='ok';
  await el('prompt').fill('草稿');
  await el('connection-retry').click();await idle();
  assert.equal(await el('prompt').inputValue(),'草稿');
  assert.equal(await el('connection-state').textContent(),'AI 已连接');
  assert.equal(calls.at(-1).question,'connection_check');
  assert.equal(calls.length,2);
  await el('language').click();
  await page.setViewportSize({width:1280,height:900});
  await send('Tell me about a robot');await idle();
  assert.match(await el('messages').innerText(),/Test answer/);
  assert.doesNotMatch(JSON.stringify(calls),/只在本地|草稿/);
  assert.equal(calls.length,3);
  await shot('Hosted chat after a successful retry');
  await send('Show a greeting');
  await el('preview-run').waitFor({state:'visible'});
  await el('preview-dismiss').click();await idle();
  assert.equal((await state()).connected,true);
  await el('timed-start').click();
  const before=await state();
  response='drop';
  const instruction='Put the red book on the left side of the shelf';
  await send(instruction);await idle();
  assert.equal(await el('prompt').inputValue(),instruction);
  assert.equal(await el('connection-retry').isVisible(),true);
  assert.equal((await state()).timed.recording,true);
  assert.deepEqual((await state()).scene,before.scene);
  assert.equal(calls.length,5);
  await shot('Chat drop preserves draft and recording without moving');
  await el('send').click();await el('preview-run').waitFor({state:'visible'});
  assert.equal(calls.length,5);
  await el('preview-dismiss').click();await idle();
  response='ok';
  await el('connection-retry').click();await idle();
  assert.equal(calls.length,6);
  assert.equal(calls.at(-1).question,'connection_check');
  assert.equal((await state()).timed.recording,true);
  await load(site);
  assert.equal(await el('connection-state').textContent(),'AI connected');
  assert.equal(await el('connection-retry').isVisible(),false);
  assert.equal(calls.at(-1).question,'connection_check');
  assert.ok(calls.every(c=>!c.headers.authorization&&!c.payload.model));
  assert.deepEqual(errors,[]);
  console.log('PASS local, bilingual retry, mock hosted chat, previews, network drop, privacy and recording state');
}finally{await browser.close();}
