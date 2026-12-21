import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { coachEndpoint } from '../../worker/coach.mjs';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import advice from '../../client/coach.js';

test('coach prioritizes legal, affordable steps and the HQ win condition', () => {
  const opening={power:20,cash:880,refineries:0,refineryCost:170,generatorCost:100,
    factoryCost:210,factoryLoad:20,army:3,tanks:1,tankCost:130};
  const key=s=>advice({...opening,...s})[0];
  assert.equal(key({}),'refinery');
  assert.equal(key({power:-1}),'generator');
  assert.equal(key({power:-1,hqCritical:true,homeThreat:true}),'defend');
  assert.equal(key({refineries:1,tanks:3,readyTanks:0,hasFactory:true}),'tank');
  assert.equal(key({power:-1,cash:10}),'save-power');
  assert.equal(key({homeThreat:true}),'defend');
  assert.equal(key({refineries:1,holdAtRisk:true,tanks:3}),'hold');
  assert.equal(key({refineries:1,tanks:3}),'attack');
  assert.equal(key({refineries:1,power:10,siteReady:true}),'invest');
  assert.equal(key({refineries:1,power:10,choosePlan:true}),'choose-plan');
});
test('server uses one fixed, budgeted choice and silently falls back', async t => {
  t.mock.method(Date, 'now', () => 1800000000000);
  const valid={scenario:'economy',hq:'safe',threat:'none',armor:'mixed',ring:'dockiq'};
  const request = (payload=valid,origin='https://game.example')=>new Request('https://game.example/coach-tip',{
    method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(payload)
  });
  const sql=new DatabaseSync(':memory:');
  const db={prepare(code){
    const statement=sql.prepare(code);
    return { run:()=>statement.run(), bind:(...values)=>({first:()=>statement.get(...values)}) };
  }};
  const env={COACH_JEV_ENABLED:'1',TYPESAFE_API_KEY:'synthetic-secret',DB:db};
  let calls=0;
  const provider=async (url,options)=>{
    calls++;
    assert.equal(url,'https://api.typesafe.ai/v1/systemone');
    const body=JSON.parse(options.body);
    assert.deepEqual(body.state,valid);
    assert.deepEqual(Object.keys(body.questions.tip.criteria),['refinery','invest']);
    return Response.json({model:'jev-1.16.0',answers:{tip:{choice:'invest',confidence:.92}}});
  };
  const ask=async (req,e=env,handler=provider,quota=undefined)=>(await (await coachEndpoint(req,e,handler,quota)).json()).answer;
  assert.equal(await ask(request(),{}),null);
  assert.equal(await ask(request(valid,'https://other.example')),null);
  assert.equal(await ask(request({...valid,player:'must not leave'})),null);
  assert.equal(await ask(request({...valid,scenario:['economy']})),null);
  assert.equal(await ask(request({...valid,ring:'x'.repeat(700)})),null);
  const oversized=request();
  oversized.headers.set('content-length','513');
  const allow={limit:async ()=>({success:true})};
  assert.equal(await ask(oversized,{...env,COACH_IP_LIMIT:allow},provider,()=>{assert.fail('never reserve for oversized bodies');}),null);

  assert.equal(calls,0);
  const limited=request();
  limited.headers.set('CF-Connecting-IP','192.0.2.42');
  const deny={limit:async ({key})=>{
    assert.equal(key,'frostline/coach/192.0.2.42');
    return {success:false};
  }};
  let spent=0;
  assert.equal(await ask(limited,{...env,COACH_IP_LIMIT:deny},provider,()=>{spent++;return true;}),null);
  assert.equal(spent,0);
  assert.equal(calls,0);

  assert.equal(await ask(request(),env,async()=>Response.json({model:'jev-1.16.0',answers:{tip:{choice:'attack',confidence:.99}}}),()=>true),null);
  assert.equal(await ask(request(),env,async()=>Response.json({model:'jev-1.16.0',answers:{tip:{choice:'invest',confidence:.4}}}),()=>true),null);
  assert.equal(await ask(request(),env,async()=>{throw Error('offline')},()=>true),null);
  for(let i=0;i<12;i++) assert.equal(await ask(request()),'invest');
  assert.equal(await ask(request()),null);
  assert.equal(calls,12);
  sql.close();
});

test('Beginner opens the coach on mobile; Intermediate is opt-in and classic has no coach', {timeout:140000}, async t=>{
  const {default:worker}=await import('../../dist/server/index.js');
  let enableTestJev = false, tipMode = 'offline', tipRequests = 0;
  const server=createServer(async (req,res)=>{
    if(req.url==='/coach-available'&&enableTestJev){res.end('1');return;}
    if(req.url==='/coach-tip'){
      tipRequests++;
      for await(const _ of req) {}
      if(tipMode==='offline'){res.writeHead(503).end();return;}
      if(tipMode==='slow') await new Promise(r=>setTimeout(r,2000));
      res.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify({answer:'tank'}));
      return;
    }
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
  enableTestJev=true;
  const prepareOptional = async ()=>{
    await p.goto(base+'/?play=1',{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#brief[open]'); await p.select('#rival-difficulty','beginner'); await p.click('#skip');
    await p.evaluate(()=>{spawn(1,0,9,38);spawn(1,0,12,43);spawn(7,0,15,53);});
    await p.click('#touch-coach');
    await p.waitForSelector('#coach-ask',{visible:true});
    assert.match(await p.$eval('#coach-step',e=>e.textContent),/Push toward the rival HQ/);
  };
  await prepareOptional();
  assert.equal(tipRequests,0,'No data should be sent until the player asks');
  let reply=p.waitForResponse(r=>r.url().endsWith('/coach-tip')&&r.status()===503);
  await p.click('#coach-ask');await reply;
  assert.match(await p.$eval('#coach-step',e=>e.textContent),/Push toward the rival HQ/);
  await p.click('#all');
  assert.match(await p.$eval('#sel',e=>e.textContent),/SELECTED/);
  tipMode='online';await prepareOptional();
  await p.click('#coach-ask');
  await p.waitForFunction(()=>document.querySelector('#coach-step').textContent==='Train a tank');
  tipMode='slow';await prepareOptional();
  const aborted=new Promise(done=>{
    const failed=r=>{if(r.url().endsWith('/coach-tip')){p.off('requestfailed',failed);done();}};
    p.on('requestfailed',failed);
  });
  await p.click('#coach-ask');
  await p.click('#all');
  assert.match(await p.$eval('#sel',e=>e.textContent),/SELECTED/);
  await aborted;
  assert.match(await p.$eval('#coach-step',e=>e.textContent),/Push toward the rival HQ/);
  assert.equal(tipRequests,3);
  await p.goto(base+'/?play=1&portfolio=0',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#brief[open]');await p.click('#skip');
  await p.waitForSelector('#coach-toggle',{hidden:true});
  assert.deepEqual(errors,[]);
});
