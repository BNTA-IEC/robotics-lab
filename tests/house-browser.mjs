// Run from the checkout with Playwright and Chrome installed. Set HOUSE_LIVE=1
// to test the deployed public site in an isolated browser context.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {existsSync} from 'node:fs';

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
export {browser,errors,open};
