import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const shard=process.env.FROSTLINE_HUD_SHARD??'all';
assert(['all','layout','controls'].includes(shard),'Unknown mobile HUD shard');
const mainLayouts=[[320,568],[430,820],[844,390]];
const controlLayout=[[390,505]];
const layouts=shard==='layout'?mainLayouts:shard==='controls'?controlLayout:[...mainLayouts,...controlLayout];

test('map-first portrait controls work at in-app viewport sizes', {timeout:140000}, async t=>{
  const {default:worker}=await import('../../dist/server/index.js');
  const baseline=process.env.MOBILE_HUD_BASELINE ? (await import(process.env.MOBILE_HUD_BASELINE)).default : null;
  let showBaseline=false;
  const server=createServer(async (req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1');
    const r=await (showBaseline&&baseline?baseline:worker).fetch(new Request(url),{});
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser;
  t.after(async()=>{
    // Chromium can keep HTTP connections open. Release it before closing the
    // loopback server and close any remaining connections during cleanup.
    try { await browser?.close(); }
    finally {
      await new Promise((resolve,reject)=>{
        server.close(err=>err?reject(err):resolve());
        server.closeAllConnections();
      });
    }
  });
  const base='http://127.0.0.1:'+server.address().port;
  const args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader',
    '--disable-background-networking','--proxy-server='+base,'--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'];
  browser=await puppeteer.launch({executablePath:await chromium.executablePath(),headless:'shell',args,pipe:true});
  const errors=[];
  const openPage=async()=>{
    const page=await browser.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    return page;
  };
  let p=await openPage();
  const started=performance.now();
  const mark=phase=>t.diagnostic(phase+' at '+Math.round(performance.now()-started)+'ms');
  // Evidence uses the same legal new-campaign opening on both builds.
  const enter=async (width,height)=>{
    await p.setViewport({width,height,isMobile:width<950,hasTouch:width<950,deviceScaleFactor:1});
    await p.goto(base+'/?play=1',{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#brief[open]');
    await p.select('#rival-difficulty','beginner'); await p.click('#skip');
    await p.waitForSelector('#coach-panel',{visible:true});
  };
  const measure=()=>p.evaluate(()=>{
    const elements=['#hud','#mission','body > section','#coach-panel','aside','#build','footer','#zoom','#tips','#tag'];
    const rects=[...new Set(elements.map(s=>document.querySelector(s)).filter(Boolean))].flatMap(e=>{
      const r=e.getBoundingClientRect();
      return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'?[r]:[];
    });
    let taken=0; const w=innerWidth,h=innerHeight;
    for(let i=0;i<60;i++)for(let j=0;j<80;j++){
      const x=w*(i+.5)/60,y=h*(j+.5)/80;
      if(rects.some(r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom))taken++;
    }
    const combat=document.querySelector('#attack').getBoundingClientRect();
    return { coverage:+(taken/4800).toFixed(3), attackInViewport:combat.width>0&&combat.right<=w&&combat.bottom<=h };
  });
  if(baseline&&shard!=='layout'){
    showBaseline=true;await enter(390,505);
    t.diagnostic('Before '+JSON.stringify(await measure()));
    if(process.env.MOBILE_HUD_BEFORE)await p.screenshot({path:process.env.MOBILE_HUD_BEFORE});
    showBaseline=false;
  }
  for(const [w,h] of layouts){
    await enter(w,h);
    await Promise.all([
      p.waitForSelector('#touch-build',{visible:true}),p.waitForSelector('#build',{hidden:true}),
      p.waitForSelector('#intel',{hidden:true}),p.waitForSelector('#map',{hidden:true}),
    ]);
    const metric=await measure();
    assert(metric.coverage<0.33,JSON.stringify({w,h,...metric}));
    assert(metric.attackInViewport);
    t.diagnostic(JSON.stringify({w,h,...metric}));
  }
  mark('Fresh campaign layout checks complete');
  if(shard==='layout'){
    assert.deepEqual(errors,[]);
    return;
  }
  // Use the already verified 390×505 campaign for the interaction checks.
  if(process.env.MOBILE_HUD_SCREENSHOT)await p.screenshot({path:process.env.MOBILE_HUD_SCREENSHOT});
  await p.click('#touch-goals');await p.waitForSelector('#intel',{visible:true});
  await p.click('#touch-build');await p.waitForSelector('#intel',{hidden:true});
  await p.waitForSelector('#build',{visible:true});
  await p.click('#build .action');
  await p.waitForFunction(()=>[...document.querySelectorAll('#build button')].some(b=>b.textContent.includes('Factory')));
  const factory=await p.evaluateHandle(()=>[...document.querySelectorAll('#build button')].find(b=>b.textContent.includes('Factory')));
  await factory.click();
  await p.waitForSelector('#build',{hidden:true});
  await p.waitForFunction(()=>document.body.dataset.touchAction==='yes' && getComputedStyle(document.querySelector('#tips')).display!=='none');
  await p.click('#all');
  mark('Goals and Build placement checks complete');
  await p.click('#touch-map');await p.waitForSelector('#map',{visible:true});
  await p.click('#map');await p.waitForSelector('#map',{hidden:true});
  await p.click('#touch-coach');await p.waitForSelector('#coach-why',{visible:true});
  await p.click('#touch-menu');await p.waitForSelector('#net',{visible:true});
  await p.click('#net');await p.waitForSelector('#lobby[open]');
  await p.click('#closeLobby');await p.waitForSelector('#net',{hidden:true});
  mark('Minimap, coach and Multiplayer checks complete');
  await p.click('#fp');await p.waitForSelector('body.fighting');
  // Give the HUD's mode observer more than two cycles; opening More in FPV
  // must not be dismissed automatically by an observer for the old transition.
  await p.evaluate(()=>new Promise(r=>setTimeout(r,420)));
  await p.click('#touch-menu');await p.waitForSelector('#net',{visible:true});
  await p.evaluate(()=>new Promise(r=>setTimeout(r,420)));
  assert.equal(await p.$eval('#touch-menu',el=>el.getAttribute('aria-expanded')),'true');
  await p.waitForSelector('#music',{visible:true});
  await p.click('#fp');await p.waitForSelector('#touch-build',{visible:true});
  mark('FPV More and Overview restoration checks complete');
  // A mobile-to-desktop emulation change may reload its current document.
  // Start desktop from a blank page instead to avoid loading the game twice.
  await p.close();
  p=await openPage();
  await enter(1280,800);
  await p.waitForSelector('#touch-build',{hidden:true});
  await p.waitForSelector('#net',{visible:true});await p.waitForSelector('#build',{visible:true});
  assert.deepEqual(errors,[]);
  mark('Desktop controls checks complete');
});
