const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const puppeteer=require(process.env.PUPPETEER_CORE||'../bombadil-frostline/runner/node_modules/puppeteer-core');
;(async()=>{
 const server=http.createServer(async(req,res)=>{try{
 const name=path.basename(new URL(req.url,'http://127.0.0.1').pathname)||'index.html';
 res.setHeader('content-type',name.endsWith('.html')?'text/html':'text/javascript');res.end(await fs.readFile(path.join(__dirname,'client',name)));
 }catch{res.statusCode=404;res.end();}});
 server.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 let b;
 try{
 b=await puppeteer.launch({executablePath:process.env.CHROME||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 const p=await b.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 const base='http://127.0.0.1:'+server.address().port;
 await p.goto(base+'/?portfolio=0');
 await p.click('#skip');await p.waitForSelector('#brief[open]',{hidden:true});
 assert.equal(await p.evaluate(()=>rivalPortfolio),null);
 assert.deepEqual(await p.evaluate(()=>[frontier[1].x,frontier[1].z]),[-19,9]);
 await p.goto(base);
 assert.match(await p.$eval('#lesson',el=>el.textContent),/no scripted enemy waves/i);
 await p.click('#skip');await p.waitForSelector('#brief[open]',{hidden:true});
 const lines=await p.evaluate(()=>{
  paused=true;
  const intel=document.getElementById('intel'), out=[];
  const snap=()=>{paintFrontier();out.push(intel.innerText)};
  snap();
  asCampaignRival(()=>{const a=frontier[0],u=army()[0];Object.assign(u,P(a.x,a.z));advanceFrontier(0);deal({site:a.i,plan:'Markets'});deal({site:a.i,plan:'fund'})});
  snap();
  const a=rivalPortfolio.frontier[0];Object.assign(army(0)[0],P(a.x,a.z));snap();
  return out;
 });
 assert.match(lines[0],/Rival 0\/3 completed/);
 assert.match(lines[1],/Rival 0\/3.*FjordOps.*Markets.*18s/);
 assert.match(lines[2],/Rival 0\/3.*FjordOps.*paused/);
 const start=await p.evaluate(()=>{
  const a=frontier[0], guard=army(0)[0], enemy=army(1)[0];
  Object.assign(enemy,P(48,-45));a.seen=a.funded=a.done=true;a.plan='Markets';
  Object.assign(guard,P(a.x,a.z));pick([guard]);focus=P(a.x,a.z);zoom=48;
  paintFrontier();return {cash,guard:guard.id};
 });
 await p.waitForSelector('[data-outpost="0"]',{visible:true});
 await p.click('[data-outpost="0"]');
 assert.deepEqual(await p.evaluate(()=>[cash,outpostIn(frontier[0])?.k,outpostIn(frontier[0])?.t]),[start.cash-110,9,0]);
 const point=await p.evaluate(()=>{
  const a=frontier[0];draw();
  const outpost=outpostIn(a), away=Math.atan2(a.z-outpost.z,a.x-outpost.x);
  for(const r of [16,20,24,28])for(let i=0;i<16;i++){
   const angle=away+i*Math.PI/8;
   if(cos(angle-away)<.25)continue;
   const x=a.x+r*cos(angle),z=a.z+r*sin(angle),q=screenPoint(x,0,z);
   if(!q||document.elementFromPoint(q.x,q.y)!==screenEl)continue;
   if(leadHit&&Math.abs(q.x-leadHit.x)<65&&Math.abs(q.y-leadHit.y)<19)continue;
   if(units.some(u=>{const v=screenPoint(u.x,u.k>=2?2:1,u.z);return D(u,P(x,z))<radius[u.k]+2||v&&Math.hypot(v.x-q.x,v.y-q.y)<28}))continue;
   return [q.x,q.y];
  }
  throw Error('Could not find a clear viewport point');
 });
 await p.mouse.click(...point);
 const contested=await p.evaluate(id=>{
  const a=frontier[0],guard=idUnit(id),rival=army(1)[0];
  const order=guard.dest;
  for(let i=0;i<100&&D(guard,a)<8;i++)tick(.05);
  const left=D(guard,a)>=8;
  const intact=controlsRing(a,0);
  let before=cash;advanceFrontier(1);const income=cash-before;
  Object.assign(rival,P(a.x+2,a.z));const contested=controlsRing(a,0);
  before=cash;advanceFrontier(1);const paused=cash-before;
  Object.assign(rival,P(48,-45));
  const it=outpostIn(a);it.h=1;shoot(rival,it);
  const destroyed=outpostIn(a)===undefined,lost=!controlsRing(a,0);
  return {ordered:!!order,left,intact,income,contested,paused,destroyed,lost};
 },start.guard);
 assert.deepEqual(contested,{ordered:true,left:true,intact:true,income:5,contested:false,paused:0,destroyed:true,lost:true});
 assert.deepEqual(errors,[]);
 console.log('Chromium: classic URL unchanged; portfolio HUD visible at the normal URL; actual outpost build and map move clicked; retained income, opponent contest pause, and combat destruction/relinquish verified.');
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
