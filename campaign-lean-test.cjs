const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'simulation.cjs'),'utf8');
const prep=src.slice(0,src.indexOf('let host=state(),clients='))
 .replace('vm.createContext({crypto,','vm.createContext({crypto,URLSearchParams,location:{search,hash},');
const init=new Function('require','URLSearchParams','search','hash',prep+'\nreturn state;');
const make=(search='',hash='')=>init(id=>id==='fs'?{readFileSync:(p,...what)=>fs.readFileSync(path.join(__dirname,p),...what)}:require(id),URLSearchParams,search,hash)();
const fixtures=require('./tests/campaign-lean-fixtures.json');
const read=(t,x)=>JSON.parse(t('JSON.stringify('+x+')'));
const signature=t=>read(t,'({ cash,red:rivalPortfolio?.cash,units:units.map(u=>[u.id,u.t,u.k,u.x,u.z,u.h,u.home]) })');
const normal=make();
const initial=signature(normal);
assert.equal(initial.cash,880);
assert.equal(initial.red,730);
assert.deepEqual([0,1].map(n=>initial.units.filter(x=>x[1]===n).map(x=>x[2]).sort()),[[0,0,1,2,3,4,5,8],[0,0,1,2,3,3,4,5,8]]);
assert.deepEqual(read(normal,'[cash+cost[3],rivalPortfolio.cash+2*cost[3],balance(0),balance(1)]'),[1030,1030,55,35]);
const b=initial.units.filter(u=>u[1]===0),r=initial.units.filter(u=>u[1]===1);
for(const [id,t,k,x,z,_,home] of b){
 const other=r.find(u=>u[2]===k&&x+u[3]===-4&&z+u[4]===-5);
 assert(other,'shared asset missing rotated counterparty, kind '+k);
 if(k===8){assert.equal(b.find(u=>u[0]===home)[2],2);assert.equal(r.find(u=>u[0]===other[6])[2],2);}
}
assert(normal('units.every((a,i)=>units.slice(i+1).every(b=>D(a,b)>radius[a.k]+radius[b.k]))'));
assert.deepEqual(signature(make('?portfolio=1')),initial);
for(const [q,h,key] of [['?portfolio=0','','classic'],['?delivery=1','','delivery'],['','#delivery','deliveryHash']]){
 assert.deepEqual(signature(make(q,h)),fixtures[key]);
 assert.equal(make(q,h)('campaignRace()'),false);
}
const arena=make();
arena("startArena();addBase('peer')");
assert.deepEqual(read(arena,'arena.teams.map(x=>[x.cash,x.x,x.z,x.frontier.map(a=>[a.x,a.z])])'),fixtures.ffa);
console.log('Live default + explicit portfolio fresh: blue 880/one turret, red 730/two turrets; 1,030 effective each; powered +55/+35, matching rotated assets and no overlaps. Classic, delivery and FFA unchanged.');
for(const [name,saved] of [['prior full portfolio',fixtures.previous],['classic co-op',fixtures.coop]]){
 const desired={cash:saved.cash,...(saved.rivalPortfolio?{red:saved.rivalPortfolio.cash}:{}),units:saved.units.map(row=>[row[0],row[2],row[1],row[3],row[4],row[5],row[15]??null])};
 const t=make();
 assert(t('units.some(u=>u.k===0&&u.t===1&&u.id===13)')&&saved.units.some(u=>u[1]===0&&u[2]===0&&u[0]===13),'fixture exercises same-kind team collision');
 t('role="host";importState('+JSON.stringify(saved)+',true)');
 assert.deepEqual(signature(t),desired,name+' structure/ownership/funds');
 assert.equal(t('elapsed'),14);
 assert.equal(t('!!rivalPortfolio?.leanStart'),false);
 console.log(name+' restore: exact legacy unit IDs, teams, assets and saved credits preserved.');
}
for(const n of [0,1]){
 const t=make();
 t(`
 const watched=${n};
 const turret=units.find(u=>u.t===watched&&u.k===3),generator=units.find(u=>u.t===watched&&u.k===5);
 const target=army(1-watched)[0];
 Object.assign(target,P(turret.x,turret.z+(watched?8:-8)));
 let shots=0;const actual=shoot;
 shoot=(u,v)=>{if(u.id===turret.id)shots++;return actual(u,v)};
 tick(.05);
 const before=shots;
 generator.h=0;
 target.h=hp[target.k];turret.cd=0;tick(.05);
 const after=shots;
 `);
 assert.equal(t('before'),1);
 assert.equal(t('after'),1);
 assert.equal(t('balance(watched)'),n?-25:-5);
}
console.log('Live combat tick: friendly turret fires with its generator, goes offline when that generator is destroyed on either team.');
const live=make();
live('active=true;for(let i=0;i<2300&&!ended;i++)tick(.05)');
const smoke=read(live,'({time:+elapsed.toFixed(2),done:ended,outcome,reason:campaignEndReason,blueDrops:deliveries,redDrops:rivalPortfolio.deliveries,redCash:rivalPortfolio.cash,buys:rivalPortfolio.buildLog,reinforcements:rivalPortfolio.reinforcements,freeWaves:wave})');
assert(smoke.blueDrops>0&&smoke.redDrops>0,JSON.stringify(smoke));
assert(smoke.buys.some(([k,price])=>k===6&&price===110),JSON.stringify(smoke));
assert(smoke.buys.some(([k,price])=>k===7&&price===220),JSON.stringify(smoke));
assert(smoke.buys.some(([k,price])=>k===1&&price===210||k===0&&price===70),JSON.stringify(smoke));
assert(smoke.reinforcements>=1&&smoke.redCash>=0&&smoke.freeWaves===0,JSON.stringify(smoke));
assert.equal(smoke.reason,'rival-portfolio');
assert.equal(live('rivalPortfolio.assaults'),0);
console.log('115s headless smoke:',JSON.stringify(smoke));
