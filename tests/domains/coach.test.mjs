import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import advice from '../../client/coach.js';

test('coach prioritizes legal, affordable steps and the HQ win condition', () => {
  const opening={power:20,cash:880,refineries:0,refineryCost:170,generatorCost:100,
    factoryCost:210,factoryLoad:20,army:3,tanks:1,tankCost:130};
  const key=s=>advice({...opening,...s})[0];
  assert.equal(key({}),'refinery');
  assert.equal(key({power:-1}),'generator');
  assert.equal(key({power:-1,cash:10}),'save-power');
  assert.equal(key({homeThreat:true}),'defend');
  assert.equal(key({refineries:1,holdAtRisk:true,tanks:3}),'hold');
  assert.equal(key({refineries:1,tanks:3}),'attack');
  assert.equal(key({refineries:1,power:10,siteReady:true}),'invest');
  assert.equal(key({refineries:1,power:10,choosePlan:true}),'choose-plan');
});
test('Beginner opens the coach on mobile; Intermediate is opt-in and classic has no coach', {timeout:140000}, async t=>{
  const {default:worker}=await import('../../dist/server/index.js');
  const server=createServer(async (req,res)=>{
    const u=new URL(req.url,'http://127.0.0.1');
    const r=await worker.fetch(new Request(u),{});
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>new Promise(r=>server.close(r)));
  const base='http://127.0.0.1:'+server.address().port;
  const args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader',
    '--disable-background-networking','--proxy-server='+base,'--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
  const b=await puppeteer.launch({executablePath:await chromium.executablePath(),headless:'shell',args,pipe:true});
  t.after(()=>b.close());
  const errors=[];
  const p=await b.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await p.goto(base+'/?play=1',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#brief[open]');
  assert.equal(await p.$eval('#rival-difficulty',e=>e.value),'intermediate');
  await p.select('#rival-difficulty','beginner');
  await p.click('#skip');await p.waitForSelector('#coach-panel',{visible:true});
  assert.match(await p.$eval('#coach-panel',e=>e.textContent),/WIN BY DESTROYING THE RIVAL HQ/);
  assert.match(await p.$eval('#coach-why',e=>e.textContent),/\S/);
  const controls=await p.evaluate(()=>{
    const box=document.getElementById('coach-panel').getBoundingClientRect();
    const attack=document.getElementById('attack').getBoundingClientRect();
    return {coachOnScreen:box.width>0&&box.left>=0&&box.right<=innerWidth,clear:box.bottom<attack.top};
  });
  assert.deepEqual(controls,{coachOnScreen:true,clear:true});
  if(process.env.COACH_SCREENSHOT)await p.screenshot({path:process.env.COACH_SCREENSHOT});
  await p.click('#coach-toggle');await p.waitForSelector('#coach-panel',{hidden:true});
  await p.click('#coach-toggle');await p.waitForSelector('#coach-panel',{visible:true});
  await p.goto(base+'/?play=1',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#brief[open]');await p.click('#skip');
  await p.waitForSelector('#coach-toggle',{visible:true});await p.waitForSelector('#coach-panel',{hidden:true});
  await p.click('#coach-toggle');await p.waitForSelector('#coach-panel',{visible:true});
  await p.goto(base+'/?play=1&portfolio=0',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#brief[open]');await p.click('#skip');
  await p.waitForSelector('#coach-toggle',{hidden:true});
  assert.deepEqual(errors,[]);
});
