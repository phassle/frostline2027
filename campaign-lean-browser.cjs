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
 await p.setViewport({width:1280,height:800});
 const base='http://127.0.0.1:'+server.address().port;
 const clickBuild=async label=>{
  for(const button of await p.$$('#build button')){
   if((await button.evaluate(el=>el.textContent.trim())).startsWith(label)){await button.click();return}
  }
  throw Error('Could not find normal build control '+label);
 };
 await p.goto(base);
 assert.match(await p.$eval('#lesson',el=>el.innerText),/880 credits and one turret.*730 credits and two turrets/s);
 assert.deepEqual(await p.evaluate(()=>[cash,rivalPortfolio.cash,balance(0),balance(1),army(0).length,army(1).length]),[880,730,55,35,3,3]);
 assert.deepEqual(await p.evaluate(()=>[units.filter(u=>u.k===3&&u.t===0).length,units.filter(u=>u.k===3&&u.t===1).length,units.filter(u=>u.k===6||u.k===7).length]),[1,2,0]);
 await p.click('#skip');await p.waitForSelector('#brief[open]',{hidden:true});
 await p.click('#help');await p.waitForSelector('#modal[open]');
 assert.match(await p.$eval('#info',el=>el.innerText),/hold all three rings at once.*DockIQ needs two.*110-credit outpost/s);
 await p.click('#resume');await p.waitForSelector('#modal[open]',{hidden:true});
 await p.evaluate(()=>{paused=true;});
 await clickBuild('Base');
 await clickBuild('Factory');
 assert.equal(await p.evaluate(()=>placing),7);
 const point=await p.evaluate(()=>{
  focus=P(0,53);zoom=63;draw();
  for(let z=50;z<=69;z+=2)for(let x=-32;x<=23;x+=2){
   const q=screenPoint(x,0,z);
   if(q&&canPlace(7,P(x,z))&&document.elementFromPoint(q.x,q.y)===screenEl)return [q.x,q.y];
  }
  throw Error('no visible legal factory position');
 });
 await p.mouse.click(...point);
 assert.deepEqual(await p.evaluate(()=>[cash,units.filter(u=>u.t===0&&u.k===7).length]),[660,1]);
 await clickBuild('‹ Army');
 await clickBuild('Tank');
 assert.deepEqual(await p.evaluate(()=>[cash,jobs.length,jobs[0]?.k]),[450,1,1]);
 await p.evaluate(()=>{for(let i=0;i<145;i++)tick(.05);});
 assert.deepEqual(await p.evaluate(()=>[army(0).filter(u=>u.k===1).length,jobs.length,wave]),[2,0,0]);
 await p.goto(base+'/?portfolio=0');
 assert.equal(await p.evaluate(()=>[cash,army().length,!!rivalPortfolio].join(',')),'580,9,false');
 assert.deepEqual(errors,[]);
 console.log('Chromium normal URL/briefing verified: 880/730, 1/2 turrets, 3/3 troops, +55/+35. Real Base → Factory map click cost 220; real Army → Tank cost 210; trained tank completes. Classic URL unchanged.');
 }finally{await b?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
