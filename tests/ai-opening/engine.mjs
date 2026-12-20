// Temporary VM extraction adapter. Replace with shared engine import in #5.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import assert from 'node:assert/strict';
import {webcrypto, createHash} from 'node:crypto';

export function loadEngine(root) {
 const read = p => fs.readFileSync(path.join(root,p),'utf8');
 const game=read('client/game.js'), network=read('client/network.js'), frontier=read('client/frontier.js');
 const inputs={'client/game.js':game,'client/network.js':network,'client/frontier.js':frontier};
 const trainingPath='client/training-rules.js';
 const training=fs.existsSync(path.join(root,trainingPath))?read(trainingPath):'';
 if(training)inputs[trainingPath]=training;
 const hashes=Object.fromEntries(Object.entries(inputs).map(([p,data])=>[p,createHash('sha256').update(data).digest('hex')]));
 const start=game.indexOf('const names='), end=game.indexOf('let paths=');
 assert(start>=0&&end>start,'#5 extraction markers shifted; recheck adapter');
 const anchor='const point=k===3?P(hq.x,hq.z+dir*c.turretLine):';
 const body=game.slice(start,end)
   .replace(/function ring[\s\S]*?function spawn/,'let marker={position:{set(){}}};function ring(){return marker}function spawn')
   .replace(/let obj=models.*?clone\(\)/,'let obj={visible:true,position:{set(){}},rotation:{}}')
   .replace(/function burst[\s\S]*?function shoot/,'function burst(){} function shoot');
 assert(body.includes(anchor),'#5 policy anchor shifted; recheck conditional tower adapter');
 const core=body.replace(anchor,'const placeByRefinery=k===3&&c.conditionalTower?sorted(own.filter(u=>u.k===2),hq)[0]:null; const point=k===3?(placeByRefinery?P(placeByRefinery.x,placeByRefinery.z+dir*c.turretLine):P(hq.x,hq.z+dir*c.turretLine)):');
 const setup=new vm.Script(
   `let rand=()=>.5,scene={add(){},remove(){}},$=()=>({}),P=(x,z)=>({x,z}),clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cos=Math.cos,sin=Math.sin;function finish(won){ended=true;outcome=won};`
   +training+'\n;\n'+core+'\n'+network);
 function create(seed) {
   const ctx=vm.createContext({crypto:webcrypto,performance,URLSearchParams,location:{search:''},setInterval(){},console,seed});
   vm.runInContext('let rng=seed>>>0;Math.random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296);',ctx);
   setup.runInContext(ctx);
   return code=>vm.runInContext(code,ctx);
 }
 return {hashes,create};
}

export const snapshot=(e,x)=>JSON.parse(e('JSON.stringify('+x+')'));
export function verifyRules(create){
 const start=snapshot(create(9901),`({units:[0,1].map(t=>units.filter(u=>u.t===t).map(u=>u.k).sort()),cash:[cash,rivalPortfolio.cash],turretCost:cost[3],rings:frontier.map(a=>[a.name,a.x,a.z,...bases.map(b=>D(a,b))]),wave})`);
 assert.deepEqual(start.units,[[0,0,1,2,3,4,5,8],[0,0,1,2,3,3,4,5,8]]);
 assert.deepEqual(start.cash,[880,730]);
 assert.equal(start.turretCost,150);
 assert.equal(start.cash[0]+start.turretCost,start.cash[1]+2*start.turretCost);
 assert(start.rings.every(row=>Math.abs(row[3]-row[4])<1e-8));
 assert.equal(start.wave,0);
 const commands=create(9901);
 const receipts=snapshot(commands,`(()=>{
   const initial=cash, wrong=localAction({op:'buy',k:1});
   const noProducer={wrong,spent:initial-cash};
   const damaged=units.find(u=>u.t===0&&u.k===3), before=damaged.h;
   damaged.h-=30;
   const repaired=localAction({op:'repair',id:damaged.id});
   return {noProducer,repaired:repaired??null,final:damaged.h,before,spent:initial-cash};
 })()`);
 assert.match(receipts.noProducer.wrong,/^Build a /);
 assert.equal(receipts.noProducer.spent,0);
 assert.equal(receipts.repaired,null);
 assert.equal(receipts.final,receipts.before);
 assert.equal(receipts.spent,10);
 for(const t of [0,1]){
    const e=create(9901);
    e(t?'asCampaignRival(()=>{frontier.forEach(x=>x.done=true);portfolioWin();})':'frontier.forEach(x=>x.done=true);portfolioWin();');
    assert.equal(e('ended'),false,'Portfolio completion alone cannot end the match');
    e(`bases[${1-t}].h=1;shoot(army(${t})[0],bases[${1-t}]);`);
    assert.equal(e('outcome'),t?0:1);
 }
 return start;
}

export function match(create,{seed,layout,seat,opponent},config,cap){
 const e=create(seed);
 e(`
 const contestants=${JSON.stringify(seat===0?[config,opponent]:[opponent,config])};
 const audit=[], births=[], queued=[[],[]], action=localAction, birth=spawn, playPolicy=runLeaguePolicy;
 spawn=(k,team,x,z)=>{
   const u=birth(k,team,x,z), order=queued[team].findIndex(ticket=>ticket.kind===k);
   if(k<2&&order>=0){
     const [ticket]=queued[team].splice(order,1);
     ticket.completedAt=+elapsed.toFixed(2);ticket.spawnedId=u.id;
   }
   births.push({id:u.id,kind:k,side:team,at:+elapsed.toFixed(2)});
   return u;
 };
 localAction=c=>{
   const before=cash, target=units.find(u=>u.id===c.id&&u.t===side), beforeHP=target?.h;
   const error=action(c);
   if(c.op==='buy'||c.op==='repair'){
      const record={at:+elapsed.toFixed(2),side,op:c.op,kind:c.k??target?.k??null,point:c.p??null,
     id:c.id??null,spent:+(before-cash).toFixed(6),expected:c.op==='buy'?cost[c.k]:error?0:Math.ceil((target.h-beforeHP)/3),
     restored:c.op==='repair'&&target?+(target.h-beforeHP).toFixed(6):null,accepted:!error,error:error??null};
      if(c.op==='buy'&&!error){
        record.completedAt=null;record.spawnedId=null;
        if(c.k<2)queued[side].push(record);
        else {
          const recent=births.findLast(x=>x.kind===c.k&&x.side===side);
          if(!recent||recent.at!==record.at)throw Error('Paid structure did not spawn');
          record.completedAt=recent.at;record.spawnedId=recent.id;
        }
      }
      audit.push(record);
   }
   if(!Number.isFinite(cash)||cash< -1e-7)throw Error('Cash invariant');
   return error;
 };
 runLeaguePolicy=(_config,team)=>playPolicy(contestants[team],team);
 active=true;
 for(const set of [frontier,rivalPortfolio.frontier])for(const a of set){
   a.x=-2+(a.x+2)*${layout};a.z=-2.5+(a.z+2.5)*${layout};
 }
 if(!frontier.every(a=>Math.abs(D(a,bases[0])-D(a,bases[1]))<1e-8))throw Error('Ring distances diverged');
 for(let i=0;i<${cap * 10}&&!ended;i++){
   if(Math.floor(elapsed+.1+1e-8)>Math.floor(elapsed+1e-8))playPolicy(contestants[0],0);
   tick(.1);
   if(wave!==0||[cash,rivalPortfolio.cash].some(x=>!Number.isFinite(x)||x< -1e-7))throw Error('Tick invariant');
 }
 `);
 const x=snapshot(e,`({outcome,elapsed:+elapsed.toFixed(2),wave,cash:[cash,rivalPortfolio.cash],hq:bases.map(b=>b.h),audit,births})`);
 assert.equal(x.outcome===null,x.hq.every(h=>h>0),'Outcome must match HQ survival');
 if(x.outcome!==null)assert(x.hq[x.outcome===1?1:0]<=0,'Winner must be opposite destroyed HQ');
 for(const a of x.audit) {
   assert.equal(a.spent,a.accepted?a.expected:0,'Legal actions pay real prices; rejections must not charge');
   if(a.op==='repair'&&a.accepted)assert(a.restored>0&&a.spent>0,'Successful repair must restore health and cost credits');
 }
 return {...x,result:x.outcome===null?'timeout':(x.outcome===1?0:1)===seat?'win':'loss'};
}
