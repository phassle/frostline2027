const FrostlineTraining=require('./client/training-rules.js')
require('./training-rules-test.cjs')
const vm=require('vm'),fs=require('fs')
let s=fs.readFileSync('client/game.js','utf8'),n=fs.readFileSync('client/network.js','utf8')
let core=s.slice(s.indexOf('const names='),s.indexOf('let paths=')).replace(/function ring[\s\S]*?function spawn/,'let marker={position:{set(){}}};function ring(){return marker}function spawn').replace(/let obj=models.*?clone\(\)/,'let obj={visible:true,position:{set(){}},rotation:{}}').replace(/function burst[\s\S]*?function shoot/,'function burst(){} function shoot')
const state=()=>{let c=vm.createContext({crypto,performance,setInterval(){},console,FrostlineTraining});vm.runInContext(`let rand=()=>.5,scene={add(){},remove(){}},$=()=>({}),P=(x,z)=>({x,z}),clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cos=Math.cos,sin=Math.sin;function finish(won){ended=true;outcome=won};`+core+n,c);return x=>vm.runInContext(x,c)}
let host=state(),clients=Array.from({length:6},state)
host("role='host';active=true")
clients.forEach((f,i)=>f("role='guest';controlled=army()["+i+"];keys.w=true"))
for(let j=0;j<20;j++){
for(let f of clients)host('receive('+f('JSON.stringify(controls())')+')')
host('applyInputs();tick(.04)')
for(let f of clients)f('importState('+host('JSON.stringify(snapshot())')+');tick(.04)')
}
if(host('drivers.size')!==6)throw Error('locks')
console.log(host('army().map(u=>u.z)'),clients[0]('locked.size'))
const assert=require('node:assert/strict')
let test=state()
test("elapsed=60;army().slice(0,3).forEach((a,i)=>{a.x=loot[i].x;a.z=loot[i].z});supplyTick()")
assert.equal(test('loot.filter(a=>a.owner).length'),0)
test('elapsed=65;supplyTick();supplyTick()')
assert.equal(test('loot.filter(a=>a.owner).length'),3)
assert.equal(test('army()[0].h'),490)
assert.equal(test('army()[1].perks'),2)
assert.equal(test('army()[2].perks'),4)
test('shoot(army()[1],P(0,0));move(army()[2],1,0,1)')
assert.equal(test('army()[1].cd'),1)
assert.equal(test('army()[2].x'),10.6)
let late=state()
late('importState('+test('JSON.stringify(snapshot())')+',true);supplyTick()')
assert.equal(late('army()[0].h'),490)
assert.equal(late('loot.filter(a=>a.owner).length'),3)
let enemy=state()
enemy('elapsed=65;let raider=army(1)[0];raider.x=0;raider.z=30;supplyTick()')
assert.equal(enemy('loot[1].enemy'),1)
let sim=state()
sim('for(let i=0;i<1650;i++)tick(.05)')
console.log('Drop tests passed. AI pickups by 82s:',sim('loot.map(a=>a.owner)'))
let field=state()
assert.equal(field('balance()'),25)
field('localAction({op:"buy",k:1});for(let i=0;i<200;i++)tick(.05)')
assert.equal(field('army().length'),10)
assert(field('deliveries')>=1)
field('localAction({op:"sell",id:units.find(u=>u.k===5).id});tick(.05)')
assert(field('grid<0'))
assert(field('localAction({op:"scan"})'))
field('localAction({op:"buy",k:5,p:P(-23,54)});tick(.05);localAction({op:"scan"})')
assert(field('radarUntil>elapsed'))
field('localAction({op:"buy",k:0});let before=cash;localAction({op:"cancel"})')
assert(field('cash===before+70'))
field('let truck=units.find(a=>a.k===8);truck.h=0;for(let i=0;i<380;i++)tick(.05)')
assert(field('units.some(a=>a.k===8&&a.id!==truck.id)'))
let copy=state()
copy('importState('+field('JSON.stringify(snapshot())')+',true)')
assert.equal(copy('deliveries'),field('deliveries'))
console.log('Economy, power, queue, scan, replacement and snapshots OK')
const motion=fs.readFileSync('client/supply.js','utf8')
let rig={obj:{position:{set(){}},rotation:{},scale:{setScalar(){}}},head:{rotation:{}},tail:{rotation:{}}}
for(let k of ['arms','paws','legs'])rig[k]=[{rotation:{}},{rotation:{}}]
let ctx=vm.createContext({courier:rig,loot:test('loot'),sin:Math.sin,cos:Math.cos,clamp:(x,l,h)=>Math.max(l,Math.min(x,h))})
vm.runInContext(motion.slice(motion.indexOf('function ease'),motion.indexOf('let ship=')),ctx)
for(let t=54;t<74;t+=.05){
ctx.t=t;vm.runInContext('deliver(t)',ctx)
assert(Number.isFinite(rig.paws[1].rotation.z))
if(t>61.5&&t<65.4)assert(rig.obj.visible&&rig.z===25.25)
if(t>=68||t<60)assert(!rig.obj.visible)
}
console.log("Courier motion and boarding OK")
let campaign=state()
for(let i=0;i<3;i++){
 campaign('army()[0].x=frontier['+i+'].x;army()[0].z=frontier['+i+'].z;advanceFrontier(0)')
 if(i!==1)campaign("localAction({op:'deal',site:"+i+",plan:'"+(i?'Markets':'Product')+"'})")
 let before=campaign('cash')
 campaign("for(let j=0;j<2;j++)localAction({op:'deal',site:"+i+",plan:'fund'})")
 assert.equal(campaign('cash'),before-(i===1?80:120))
 campaign('army(1)[0].x=army()[0].x;army(1)[0].z=army()[0].z;advanceFrontier(20)')
 assert.equal(campaign('frontier['+i+'].work'),0)
 campaign('army(1)[0].z=-55;advanceFrontier(20)')
 assert(campaign('frontier['+i+'].done'))
 if(!i)assert.equal(campaign('army().length'),10)
}
assert.equal(campaign('outcome'),1)
let ally=state()
ally('importState('+campaign('JSON.stringify(snapshot())')+')')
assert(ally('frontier.every(a=>a.done)'))
campaign('elapsed=120;supplyTick()')
assert(campaign('loot.every(a=>a.open>180&&!a.owner)'))
campaign('elapsed=185;army()[0].x=-9;army()[0].z=24;supplyTick()')
assert(campaign('loot[0].owner'))
console.log('Campaign victory, shared investments, contested sites and repeat supply OK')
// Campaign AI reacts to the portfolio route without accelerating ordinary waves.
let objectiveAI=state()
objectiveAI('elapsed=12;contestFrontier()')
assert.equal(objectiveAI('army(1).some(u=>u.frontierGuard)'),false,'An idle player should not trigger a frontier patrol')
objectiveAI(`
 let first=frontier[0], scout=army()[0]
 Object.assign(scout,P(first.x,first.z));advanceFrontier(0)
 localAction({op:'deal',site:0,plan:'Markets'});localAction({op:'deal',site:0,plan:'fund'})
 let priorCount=army(1).length
 contestFrontier()
 let guard=army(1).find(u=>u.frontierGuard)
`)
assert(objectiveAI('guard&&D(guard.dest,first)<8'),'Patrol goes to the occupied company ring')
assert(objectiveAI('priorCount===army(1).length&&next===35'),'No extra units or earlier waves')
objectiveAI('Object.assign(guard,guard.dest);advanceFrontier(4)')
assert.equal(objectiveAI('first.work'),0,'A live guard pauses funded work')
objectiveAI('guard.h=0;contestFrontier();advanceFrontier(18);contestFrontier()')
assert(objectiveAI('first.done'),'Clearing the patrol restores progress')
assert.equal(objectiveAI('army(1).filter(u=>u.frontierGuard).length'),2,'A successful expansion shifts a bounded patrol to DockIQ')
assert(objectiveAI('army(1).filter(u=>u.frontierGuard).every(u=>D(u.dest,frontier[1])<8)'))
objectiveAI('elapsed=65;supplyTick()')
assert(objectiveAI('army(1).filter(u=>u.frontierGuard).every(u=>!u.collect)'), 'Crate collection does not empty the objective patrol')
let restoredAI=state()
restoredAI('importState('+objectiveAI('JSON.stringify(snapshot())')+',true);contestFrontier()')
assert.equal(restoredAI('army(1).filter(u=>u.frontierGuard).length'),2,'Co-op resume preserves patrol assignments')
assert.equal(restoredAI('rivalPlan.seed'),objectiveAI('rivalPlan.seed'),'Co-op resume keeps its strategy seed')
let plans=state()
plans(`
 rivalPlan.seed=2027;elapsed=45;frontier[0].done=true
 let activeSite=frontier[1], futureSite=frontier[2], patrol=army(1).slice(0,2)
 patrol.forEach((u,i)=>{u.frontierGuard=i+1;Object.assign(u,P(activeSite.x+i,activeSite.z-3))})
 contestFrontier()
`)
assert.equal(plans('rivalPlan.kind'),'contest')
assert(plans('patrol.every(u=>D(u.dest,activeSite)<8)'))
plans('army(0).slice(0,3).forEach((u,i)=>Object.assign(u,P(activeSite.x+i,activeSite.z+5)));contestFrontier()')
assert.equal(plans('rivalPlan.kind'),'contest','New sightings do not churn a committed plan each tick')
plans('elapsed=55;contestFrontier()')
assert.equal(plans('rivalPlan.kind'),'leapfrog')
assert(plans('D(patrol[0].dest,activeSite)<8&&D(patrol[1].dest,futureSite)<8'),'A crowded ring prompts a split toward the next frontier')
plans(`
 elapsed=60;rivalPlan.until=0
 army(0).forEach(u=>Object.assign(u,P(50,65)))
 Object.assign(army(0)[0],P(activeSite.x,activeSite.z+5))
 Object.assign(patrol[1],P(loot[0].x+1,loot[0].z))
 contestFrontier()
`)
assert.equal(plans('rivalPlan.kind'),'contest','A lightly defended site outranks a supply run')
plans('Object.assign(army(0)[1],P(activeSite.x+2,activeSite.z+5));frontier[1].done=true;elapsed=68;Object.assign(army(0)[0],P(frontier[2].x,frontier[2].z+4));Object.assign(army(0)[1],P(frontier[2].x+2,frontier[2].z+4));Object.assign(patrol[0],P(frontier[2].x,frontier[2].z-2));loot[0].open=70;contestFrontier()')
assert.equal(plans('rivalPlan.kind'),'supply')
assert(plans('D(patrol[0].dest,frontier[2])<8&&D(patrol[1].dest,loot[0])<.01'),'A scout can use the normal public crate rule while its partner keeps pressure')
plans('elapsed=70;Object.assign(patrol[1],P(loot[0].x,loot[0].z));supplyTick();contestFrontier()')
assert(plans('loot[0].owner===patrol[1].id&&patrol[1].perks===1'),'The in-world pickup grants the normal crate benefit')
assert.equal(plans('rivalPlan.kind'),'contest','A collected crate immediately ends the diversion')

let arenaAI=state()
arenaAI("importState(initialArenaState(),true);addBase('rival');elapsed=15;Object.assign(army()[0],P(frontier[0].x,frontier[0].z));tick(1)")
assert.equal(arenaAI('army(1).some(u=>u.frontierGuard)'),false,'Free-for-all remains player-controlled')
console.log('Campaign AI: bounded frontier pressure, clearable pursuit, supply and mode isolation OK')
let server=state(),rivals=Array.from({length:9},state)
server("role='host';importState(initialArenaState(),true)")
function syncAll(){let data=server('JSON.stringify(snapshot())');for(let f of rivals)f('importState('+data+')')}
for(let f of rivals){f("role='guest'");server("addBase('"+f("session")+"')")}
syncAll()
assert.equal(server("headquarters().length"),10)
assert(server("mx>140"))
for(let [j,f] of rivals.entries()){
 assert.equal(f('seat'),j+1)
 assert.equal(f('army().length'),9)
 assert.equal(f('bases[0].x'),server('bases['+(j+1)+'].x'))
 assert.equal(f('selected.length'),3)
}
let rival=rivals[0]
rival("send({op:'buy',k:1});send({op:'sell',id:units.find(u=>u.t===1&&u.k===2).id});send({op:'scan'});send({ids:[army()[0].id],p:P(0,20)})")
server('commands('+rival('JSON.stringify(controls())')+')')
assert.equal(server('jobs.length'),0)
assert.equal(server('cash'),580)
assert.equal(server('arena.teams[1].cash'),370)
assert.equal(server('arena.teams[1].jobs.length'),1)
assert(server('units.find(u=>u.t===0&&u.k===2).h>0'))
assert(server('army(1)[0].dest.z===20'))
server('for(let i=0;i<150;i++)tick(.05)')
syncAll()
assert.equal(rival('army().length'),10)
assert.equal(rival('jobs.length'),0)
assert.equal(server('army().length'),9)
assert(rival('radarUntil>0')&&server('radarUntil<0'))
server("addBase('late');shoot(army()[0],bases[10])")
assert.equal(server('bases[10].h'),960)
server('elapsed=35;defeat(0);tick(.05)')
assert.equal(server('ended'),false)
server('for(let i=2;i<=10;i++)defeat(i)')
syncAll()
assert.equal(server('outcome'),0)
assert.equal(rival('outcome'),1)
assert.equal(rivals[1]('outcome'),0)
console.log('11-way PvP, isolated budgets, commands, queue, scan, shield, late join, host defeat and winner OK')

// Campaign generators power each side under the same turret rules.
for(const team of [0,1]){
 const power=state();
 const result=JSON.parse(power(`
 const team=${team};
 let gun=units.find(u=>u.t===team&&u.k===3), gen=units.find(u=>u.t===team&&u.k===5);
 const removeOthers=units.filter(u=>u.k<2);for(let u of removeOthers)u.h=0;
 let intruder=spawn(1,1-team,gun.x,gun.z+(team?22:-22));intruder.cd=1e5;
 let voltage0=balance(team);tick(.05);let online=gun.cd>0;
 while(gen.h>0)shoot(intruder,gen);
 gun.cd=0;let voltage1=balance(team);tick(.05);let offline=gun.cd<=0;
 const newGen=spawn(5,team,gen.x,gen.z);tick(.05);let voltage2=balance(team),restored=gun.cd>0;
 JSON.stringify({voltage0,voltage1,voltage2,online,offline,restored})
 `));
 assert.deepEqual(result,{voltage0:team?35:25,voltage1:team?-25:-35,voltage2:team?35:25,online:true,offline:true,restored:true});
 console.log('Campaign side',team,result);
}

require('./simulation-clock-test.cjs')
