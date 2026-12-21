const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const FrostlineTraining=require('./client/training-rules.js')
const game=fs.readFileSync('client/game.js','utf8'),network=fs.readFileSync('client/network.js','utf8')
function range(src,begin,end){
 const a=src.indexOf(begin),b=src.indexOf(end,a+begin.length)
 assert(a>=0&&b>a,begin)
 return src.slice(a,b)
}
const core=range(game,'const names=','let paths=')
 .replace(/function ring[\s\S]*?function spawn/,'let marker={position:{set(){}}};function ring(){return marker}function spawn')
 .replace(/let obj=models.*?clone\(\)/,'let obj={visible:true,position:{set(){}},rotation:{}}')
 .replace(/function burst[\s\S]*?function shoot/,'function burst(){} function shoot')
const clock=range(game,'const SIMULATION_STEP_MS=','function renderer(){')
const testFactory=vm.runInNewContext(range(clock,'const SIMULATION_STEP_MS=','function simulationReady(){')+'\ncreateSimulationClock')
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-8,actual+' != '+expected)
let time=0,ready=true,trace=[]
const timer=testFactory({now:()=>time,ready:()=>ready,beforeSteps:()=>trace.push('inputs'),step:dt=>trace.push(dt)})
const pulse=(ms)=>{time=ms;timer.advance()}
timer.reset()
for(const ms of [1,5,12,19])pulse(ms)
assert.equal(trace.length,0)
pulse(20);pulse(20)
assert.deepEqual(trace,['inputs',.02])
trace=[]
pulse(60)
assert.deepEqual(trace,['inputs',.02,.02])
ready=false;pulse(1000)
ready=true;pulse(1500)
assert.equal(trace.length,3,'opening a room or resuming an idle match grants no backdated time')
pulse(1519)
assert.equal(trace.length,3)
pulse(1520)
assert.deepEqual(trace,['inputs',.02,.02,'inputs',.02])
trace=[]
pulse(60000)
assert.equal(trace[0],'inputs')
assert.equal(trace.filter(x=>x===.02).length,15,'300ms cap after a long browser suspension')
pulse(60000);pulse(60019)
assert.equal(trace.length,16,'no duplicate step and no ignored backlog on the next pulse')
pulse(60020)
assert.equal(trace.filter(x=>x===.02).length,16)

function localGame(){
 let now=0,frame,load
 const timers=new Map,nodes=new Map
 function byId(id){
  if(!nodes.has(id))nodes.set(id,{textContent:'',open:false,close(){this.open=false},showModal(){this.open=true}})
  return nodes.get(id)
 }
 const c=vm.createContext({
  crypto,console,FrostlineTraining,performance:{now:()=>now},setInterval(fn,ms){timers.set(ms,fn)},
  requestAnimationFrame(fn){frame=fn},window:{addEventListener(type,fn){assert.equal(type,'load');load=fn}},
  document:{pointerLockElement:null},onblur(){},byId
 })
 const evalIn=source=>vm.runInContext(source,c)
 evalIn(
  'let rand=()=>.5,scene={add(){},remove(){}},$=byId,P=(x,z)=>({x,z}),clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cos=Math.cos,sin=Math.sin;'+
  'let showcase=false,frames=0;function draw(){frames++}function playDelivery(){frames++}function finish(won){ended=true;outcome=won};'+
  core+'\n'+network+'\n'+clock+'\n'+
  game.split('\n').filter(line=>line.startsWith('function pauseGame(')||line.startsWith('function resumeGame(')).join('\n')
 )
 return {c,evalIn,load:()=>load(),advance(ms){now=ms;timers.get(20)()},setTime(ms){now=ms},frame(){frame(now)}}
}
const solo=localGame()
solo.evalIn('active=true');solo.load()
for(const ms of [5,10,15,19]){solo.setTime(ms);solo.frame()}
close(solo.evalIn('elapsed'),0)
solo.advance(20);solo.frame()
close(solo.evalIn('elapsed'),.02)
solo.setTime(21);solo.evalIn('pauseGame()')
solo.advance(50000)
close(solo.evalIn('elapsed'),.02)
solo.setTime(50001);solo.evalIn('resumeGame()')
solo.advance(50020)
close(solo.evalIn('elapsed'),.02)
solo.advance(50021)
close(solo.evalIn('elapsed'),.04)

const waveFast=localGame(),waveSlow=localGame()
for(const g of [waveFast,waveSlow]){g.evalIn('active=true;elapsed=34.94');g.load()}
for(const ms of [20,40,60,80,100]){waveFast.advance(ms);waveFast.frame()}
waveSlow.advance(100)
assert.equal(waveFast.evalIn('wave'),1)
assert.equal(waveSlow.evalIn('wave'),1)
close(waveFast.evalIn('next'),waveSlow.evalIn('next'))
close(waveFast.evalIn('elapsed'),waveSlow.evalIn('elapsed'))

const lootFast=localGame(),lootSlow=localGame()
for(const g of [lootFast,lootSlow]){
 g.evalIn('active=true;elapsed=62.78;next=180;Object.assign(army()[0],P(loot[0].x,loot[0].z))')
 g.load()
}
for(const ms of [20,40,60,80,100]){lootFast.advance(ms);lootFast.frame()}
lootSlow.advance(100)
assert(lootFast.evalIn('loot[0].owner')>0)
assert.equal(lootFast.evalIn('loot[0].owner'),lootSlow.evalIn('loot[0].owner'))
close(lootFast.evalIn('lastPickup.at'),lootSlow.evalIn('lastPickup.at'))
assert.equal(lootFast.evalIn('army()[0].perks'),1)

;(async()=>{
const host=localGame(),guestTab=localGame()
host.evalIn("role='host';importState(initialArenaState(),true);addBase('clock-rival')")
guestTab.evalIn("role='guest';session='clock-rival'")
let snapshot, latestInput
for(const tab of [host,guestTab])Object.assign(tab.c,{
 AbortSignal,setTimeout(){},fetch:async(_,init)=>{
  const request=JSON.parse(init.body)
  if(request.op==='host')snapshot=request.state
  if(request.op==='guest')latestInput={...request.input,session:'clock-rival'}
  return {ok:true,json:async()=>request.op==='host'?{players:latestInput?[latestInput]:[]}:{state:snapshot,online:true}}
 }
})
host.load();guestTab.load()
await host.evalIn('sync()')
await guestTab.evalIn('sync()')
assert.equal(guestTab.evalIn('seat'),1)
guestTab.evalIn("send({op:'rally',p:P(18,-30)})")
await guestTab.evalIn('sync()')
await host.evalIn('sync()')
assert.equal(host.evalIn("acks['clock-rival']"),undefined,'transport only receives input')
for(let ms=20;ms<=1000;ms+=20){
 host.advance(ms)
 if(ms%200===0){await host.evalIn('sync()');guestTab.advance(ms);await guestTab.evalIn('sync()')}
}
assert.equal(host.evalIn("acks['clock-rival']"),1)
assert.equal(host.evalIn('frames'),0,'host renderer has stalled throughout')
close(host.evalIn('elapsed'),1)
close(guestTab.evalIn('elapsed'),1)
await host.evalIn('sync()');await host.evalIn('sync()')
close(host.evalIn('elapsed'),1)
guestTab.advance(1020)
close(guestTab.evalIn('elapsed'),1,'guest does not advance host time')
host.setTime(60000);guestTab.setTime(60000)
await guestTab.evalIn('sync()')
await host.evalIn('sync()') // Host receives the fresh control sample on wake.
host.advance(60000)
await host.evalIn('sync()');await guestTab.evalIn('sync()')
close(host.evalIn('elapsed'),1.3)
close(guestTab.evalIn('elapsed'),1.3)
console.log('PASS single simulation clock: fast frames, idle/pause/resume, 300ms catch-up cap, wave and loot timing, stalled host renderer and guest transport.')
})().catch(error=>{console.error(error);process.exitCode=1})

// Stub only the transport: exercise real room acceptance with a pending promise.
;(async()=>{
 const test=localGame();
 const requests=[];
 Object.assign(test.c,{
  localStorage:{},sessionStorage:{},setTimeout(){},
  AbortSignal,fetch:(_,req)=>new Promise(resolve=>requests.push([JSON.parse(req.body),resolve]))
 });
 test.evalIn("cash=731;elapsed=12;active=true;paused=true");
 const before=test.evalIn('JSON.stringify(snapshot())');
 const identity=test.evalIn('JSON.stringify([room,secret,session])');
 const attempt=test.evalIn("connect('new',true)");
 assert.equal(requests.length,1);
 assert.equal(test.evalIn('JSON.stringify(snapshot())'),before);
 const [first,fail]=requests.shift();
 assert.equal(first.state.arena.teams.length,1);
 assert.equal(first.state.arena.teams[0].cash,580);
 fail({ok:false});
 await attempt;
 assert.equal(test.evalIn('JSON.stringify(snapshot())'),before);
 assert.equal(test.evalIn('JSON.stringify([room,secret,session])'),identity);
 assert.equal(test.evalIn("$('status').textContent"),'Server unreachable');
 const retry=test.evalIn("connect('new',true)");
 const [second,succeed]=requests.shift();
 assert.deepEqual(second.state,first.state);
 assert.equal(first.code,undefined,'client does not propose a room code');
 assert.equal(second.code,undefined);
 const assigned='DEADBEEF04C0FFEE';
 succeed({ok:true,json:async()=>({code:assigned})});
 await retry;
 assert.equal(test.evalIn('arena.teams.length'),1);
 assert.equal(test.evalIn('elapsed'),0);
 assert.equal(test.evalIn('cash'),580);
 assert.equal(test.evalIn('paused'),false);
 assert.equal(test.evalIn('role'),'host');
 assert.equal(test.evalIn("JSON.parse(localStorage.frostSave).room"),assigned);
 const [firstPoll]=requests.shift();
 assert.equal(firstPoll.op,'host','host synchronization starts only after acceptance');
 assert.equal(firstPoll.code,assigned,'host uses the server-issued room code');
 console.log('PASS room creation: pending/503 leave solo and identity intact; retry submits same draft and commits only on acceptance.');
})().catch(err=>{console.error(err);process.exitCode=1;});
