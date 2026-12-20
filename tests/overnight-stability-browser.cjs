const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const { createServer }=require('node:http');
const { DatabaseSync }=require('node:sqlite');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
 const { relay }=await import('../worker/relay.mjs');
 const db=new DatabaseSync(':memory:');
 const binding={prepare(sql){const stmt=db.prepare(sql);return {run:()=>stmt.run(),bind:(...args)=>({first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)})}}};
 let fail=false, pending=null;const drafts=[];
 const server=createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   if(url.pathname==='/sync'){
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const body=Buffer.concat(chunks).toString('utf8'),payload=JSON.parse(body);
    if(payload.op==='new'){
     drafts.push(payload.state);
     if(fail){pending=true;return res.writeHead(503).end()}
    }
    const reply=await relay(new Request('http://127.0.0.1/sync',{method:'POST',headers:{'content-type':req.headers['content-type']},body}),binding);
    res.writeHead(reply.status,Object.fromEntries(reply.headers));return res.end(await reply.text());
   }
   const name=url.pathname==='/'?'index.html':path.basename(url.pathname);
   const mime=name.endsWith('.html')?'text/html':name.endsWith('.js')?'text/javascript':'text/plain';
   res.writeHead(200,{'content-type':mime});res.end(await fs.readFile(path.join(__dirname,'..','client',name)));
  }catch(err){res.writeHead(500);res.end(String(err))}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  const fresh=async(width,height,stallRenderer=false)=>{
   const p=await browser.newPage({viewport:{width,height},hasTouch:width<500,isMobile:width<500});
   await p.goto(url,{waitUntil:'domcontentloaded'});
   // Room integration also proves the simulation keeps going when drawing does not.
   if(stallRenderer)await p.evaluate(()=>{draw=()=>{}});
   await p.locator('#skip').click();return p;
  }
  for(const [w,h] of (process.env.ROOM_ONLY?[]:[[320,568],[390,844],[1280,800]])){
   const p=await fresh(w,h);const errors=[];p.on('pageerror',e=>errors.push(String(e)));
   await p.locator('#help').click();
   await p.locator('#modal[open]').waitFor();
   assert.deepEqual(await p.evaluate(()=>{
    const title=document.querySelector('#title'), first=document.querySelector('#info > b');
    const view=el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight};
    return [document.activeElement.id,title.textContent,view(title),view(first)];
   }),['title','Field manual',true,true]);
   await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.id),'resume');
   await p.keyboard.press('Enter');await p.locator('#modal[open]').waitFor({state:'hidden'});
   assert.equal(await p.evaluate(()=>document.activeElement.id),'help');
   assert.deepEqual(errors,[]);await p.close();
   console.log(w+'×'+h+' field manual starts at heading and returns keyboard focus');
  }
  console.log('Starting real relay room test');
 const host=await fresh(1280,800,true),errors=[];host.on('pageerror',e=>errors.push(String(e)));
  await host.evaluate(()=>{const tank=army().find(u=>u.k===1);pick([tank]);view(1);paused=true;});
  const solo=()=>host.evaluate(()=>JSON.stringify({id:controlled?.id,mode,cash,elapsed,arena,room,secret,session,roster:units.map(u=>[u.id,u.k,u.t,u.h])}));
  const before=await solo();
  console.log('Host is actively controlling the solo tank');
  fail=true;
  await host.locator('#net').click();await host.locator('#duel').click();
  await host.waitForFunction(()=>document.querySelector('#status').textContent==='Server unreachable');
  assert.equal(pending,true);
  assert.equal(await solo(),before);
  console.log('Rejected draft retained solo snapshot');
  await host.locator('#closeLobby').click();
  assert(await host.evaluate(()=>!!controlled&&mode===1&&arena===null));
  // Keep the solo clock frozen; accepting the new room must unpause it.
  fail=false;
  await host.locator('#net').click();await host.locator('#duel').click();
  await host.waitForFunction(()=>arena?.teams.length===1&&role==='host');
  assert.deepEqual(await host.evaluate(()=>[arena.teams[0].cash,army().length,elapsed,rivalPortfolio]),[580,9,0,null]);
  console.log('Accepted draft opened a new FFA state');
  assert.equal(drafts.length,2);
  assert.deepEqual(drafts[0],drafts[1],'retry submits the same initial draft');
  const code=await host.evaluate(()=>room), guest=await fresh(1280,800,true);
  guest.on('pageerror',e=>errors.push(String(e)));
  await guest.locator('#net').click();await guest.locator('#code').fill(code);await guest.locator('#join').click();
  await guest.waitForFunction(()=>arena?.teams.length===2&&seat===1,{},{timeout:20000});
  await host.waitForFunction(()=>arena?.teams.length===2&&elapsed>.15,{},{timeout:20000});
  assert.equal(await guest.evaluate(()=>army().length),9);
  assert.deepEqual(errors,[]);
  console.log('Local real relay: 503 keeps solo/FPV and credentials, retry commits only on acceptance, guest deploys own HQ, single clock advances host.');
 }finally{await browser?.close();server.close();db.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
