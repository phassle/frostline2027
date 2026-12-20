import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {loadEngine,verifyRules,match} from './engine.mjs';
import {verifyRecordedPict,recordedMatrixSha,pairedResultChecks,promotionDecision,legalAndResourceInvariants} from './gate.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(process.env.FROSTLINE_SOURCE||path.join(here,'..','..'));
const modelPath=path.join(here,'opening-model.pict');
const opts=new Set(process.argv.slice(2));
for(const a of opts) assert(['--smoke','--require-pict','--recorded-pict','--check-promotion'].includes(a),'Unknown argument: '+a);
const smoke=opts.has('--smoke'), cap=170, maxCalls=smoke?130:520;
const {hashes,create}=loadEngine(root);
const start=verifyRules(create);
const modelText=fs.readFileSync(modelPath,'utf8');
const model=modelText.trim().split(/\r?\n/).map(line=>line.split(': ').map((s,i)=>i===0?s:s.split(', ')));
const axes=model.map(([,v])=>v);
const product=axes.reduce((all,axis)=>all.flatMap(row=>axis.map(v=>[...row,v])),[[]]);
const pairs=row=>row.flatMap((v,i)=>row.slice(i+1).map((w,j)=>JSON.stringify([i,v,i+j+1,w])));
const pairSet=rows=>new Set(rows.flatMap(pairs));
const allPairs=pairSet(product);
const key=row=>JSON.stringify(row);
const reference=['current','three','normal','current'];
const towerControl=['current','three','normal','fixed'];
const ablations=[
 ['later-push',['late','three','normal','current']],
 ['extra-economy',['current','extended','normal','current']],
 ['paid-repair',['current','three','sooner','current']],
 ['conditional-tower',['current','three','normal','conditional']],
];
const mandatory=[reference,...ablations.map(([,r])=>r),towerControl];
const recorded=opts.has('--recorded-pict');
assert(!(recorded&&opts.has('--require-pict')),'Select either recorded replay or a live Microsoft PICT run');
const pict=recorded?null:spawnSync(process.env.PICT_BIN||'pict',[modelPath,'/o:2'],{encoding:'utf8'});
let baseRows, generator;
if(recorded){
 const tsv=fs.readFileSync(path.join(here,'evidence','microsoft-pict-matrix.tsv'),'utf8');
 verifyRecordedPict(tsv,modelText);
 const [header,...lines]=tsv.trim().split(/\r?\n/).map(line=>line.split('\t'));
 assert.deepEqual(header,model.map(([name])=>name));
 baseRows=lines;generator='Recorded Microsoft PICT /o:2 (hash-verified replay, not rerun)';
}else if(pict.error?.code==='ENOENT'&&!opts.has('--require-pict')){
 generator='local-greedy-pair-cover (not Microsoft PICT)';
 const missing=new Set(allPairs);baseRows=[];
 while(missing.size){
   const ranked=product.map(row=>({row,score:pairs(row).filter(p=>missing.has(p)).length}))
    .sort((a,b)=>b.score-a.score);
   assert(ranked[0].score>0);
   baseRows.push(ranked[0].row);
   for(const p of pairs(ranked[0].row))missing.delete(p);
 }
}else{
 if(pict.error)throw pict.error;
 assert.equal(pict.status,0,pict.stderr||'PICT failed');
 const [header,...lines]=pict.stdout.trim().split(/\r?\n/).map(line=>line.split('\t'));
 assert.deepEqual(header,model.map(([name])=>name));
 baseRows=lines;generator='Microsoft PICT /o:2';
}
const matrix=[...new Map([...mandatory,...baseRows].map(row=>[key(row),row])).values()];
for(const row of matrix) assert(product.some(x=>key(x)===key(row)),'Invalid matrix row');
assert.deepEqual(pairSet(matrix),allPairs);
for(const row of mandatory)assert(matrix.some(x=>key(x)===key(row)));
const base={id:'g3-0',reserve:110,turretLine:13,repair:.45,turrets:1,refineries:3,econUntil:75,infantry:0,attackAt:49,minAttack:8,deals:true,markets:false,outpost:true,adapt:false,edge:2,flank:0,focus:false,harass:true};
assert.deepEqual(snapshotPolicy(),base,'Release baseline changed; review and reseal fixtures/thresholds before running');
function snapshotPolicy(){return JSON.parse(create(1)('JSON.stringify(leaguePolicy)'));}
function config([push,economy,repair,tower]){
 if(key([push,economy,repair,tower])===key(reference))return base;
 return {...base,id:[push,economy,repair,tower].join('/'),
   attackAt:{early:37,current:49,late:62}[push],
   refineries:economy==='two'?2:3,econUntil:economy==='extended'?94:75,
   repair:{off:0,normal:.45,sooner:.70}[repair],
   turrets:tower==='current'?1:2,conditionalTower:tower==='conditional'};
}
const opp=(id,change)=>({id,...base,...change,id});
const tune=[
 {name:'tune-steady',seed:71416,layout:1,opponent:opp('tune-steady',{attackAt:42,harass:false,adapt:true})},
 {name:'tune-conservative',seed:152037,layout:.82,opponent:opp('tune-conservative',{attackAt:65,reserve:65,repair:.72,minAttack:10,turrets:3})},
];
const fresh=[
 ['refinery-raid-west',910131,.87,{deals:false,turrets:2,flank:-30,attackAt:27,minAttack:5,harass:true,focus:true}],
 ['refinery-raid-east',910193,1.08,{deals:false,turrets:1,flank:28,attackAt:30,minAttack:5,harass:true,focus:true}],
 ['early-rush',910233,.92,{attackAt:12,minAttack:3.5,turrets:0,deals:false,refineries:1,reserve:30}],
 ['concentrated-armor',910277,1.04,{attackAt:26,minAttack:6.5,turrets:0,deals:false,refineries:1,focus:true,reserve:50}],
 ['split-pressure',910311,.97,{attackAt:29,minAttack:6,infantry:8,adapt:true,flank:-20,focus:true,harass:true}],
].map(([name,seed,layout,change])=>({name,seed,layout,opponent:opp('fresh-'+name,change)}));
// Concrete losses independently observed in the later 8c40040 raid-screen artifact,
 // not the unidentified historical pair from issue #17 and not part of tuning.
const knownRaid=[
 {name:'known-raid-west',seed:23810074,layout:.85,lossSeat:1,opponent:opp('hold-raid-west',{deals:false,turrets:2,focus:true,harass:true,flank:-31,attackAt:28,minAttack:5})},
 {name:'known-raid-east',seed:23819942,layout:1.06,lossSeat:0,opponent:opp('hold-raid-east',{deals:false,turrets:2,focus:true,harass:true,flank:30,attackAt:34,minAttack:6})},
];
const independent=[...tune,...fresh,...knownRaid];
assert.equal(new Set(independent.map(c=>c.seed)).size,independent.length);
assert.equal(new Set(independent.map(c=>c.opponent.id)).size,independent.length);
assert.equal(new Set([...tune,...fresh].map(c=>c.opponent.id)).size,tune.length+fresh.length);
const seats=cases=>cases.flatMap(c=>[0,1].map(seat=>({...c,seat})));
const tuneCases=seats(tune), freshCases=seats(fresh), knownRaidCases=seats(knownRaid);
const promotion={minFreshPairedNet:2,maxFreshRegressions:0,maxAddedFastLosses:0,maxAddedTimeouts:0,fastLossSeconds:75,minRaidPairedNet:1,requiresRealCampaignBrowserPlaytest:true};
const points={win:2,timeout:1,loss:0};
let calls=0;
const cache=new Map();
function evalCases(policy,cases){
 return cases.map(c=>{
   const id=JSON.stringify([c.name,c.seed,c.layout,c.seat,policy]);
   if(!cache.has(id)){
     assert(calls<maxCalls,'Hard compute cap reached');
     calls++;
     cache.set(id,{...c,policy,...match(create,c,policy,cap)});
   }
   return cache.get(id);
 });
}
function compared(old,next){
 assert.equal(old.length,next.length);
 const pairs=old.map((a,i)=>{
   const b=next[i];
   assert.deepEqual([a.name,a.seed,a.seat,a.layout,a.opponent],[b.name,b.seed,b.seat,b.layout,b.opponent]);
   return {name:a.name,seed:a.seed,seat:a.seat,baseline:a.result,candidate:b.result,baselineSeconds:a.elapsed,candidateSeconds:b.elapsed,delta:points[b.result]-points[a.result]};
 });
 const count=(arr)=>Object.fromEntries(['win','timeout','loss'].map(k=>[k,arr.filter(r=>r.result===k).length]));
 const isFast=r=>r.result==='loss'&&r.elapsed<=promotion.fastLossSeconds;
 const commonWinTimes=pairs.filter(r=>r.baseline==='win'&&r.candidate==='win')
  .map(r=>+(r.candidateSeconds-r.baselineSeconds).toFixed(2)).sort((a,b)=>a-b);
 const m=Math.floor(commonWinTimes.length/2);
 const commonWinMedianDelta=!commonWinTimes.length?null:commonWinTimes.length%2?commonWinTimes[m]:+((commonWinTimes[m-1]+commonWinTimes[m])/2).toFixed(2);

 return {baseline:count(old),candidate:count(next),improved:pairs.filter(r=>r.delta>0).length,
    regressed:pairs.filter(r=>r.delta<0).length,addedFastLosses:next.filter((r,i)=>isFast(r)&&!isFast(old[i])).length,
    commonWinCount:commonWinTimes.length,commonWinMedianDeltaSeconds:commonWinMedianDelta,
    addedTimeouts:next.filter((r,i)=>r.result==='timeout'&&old[i].result!=='timeout').length,pairs};
}
const baseTune=evalCases(base,tuneCases);
const score=rows=>{
  const wins=rows.filter(r=>r.result==='win');
  return [wins.length,-rows.filter(r=>r.result==='loss').length,-wins.reduce((a,r)=>a+r.elapsed,0)];
};
const cmp=(a,b)=>{for(let i=0;i<3;i++){if(a[i]!==b[i])return a[i]-b[i];}return 0;};
const screenRows=smoke?matrix.slice(0,7):matrix;
const screened=screenRows.map(row=>({row,score:score(evalCases(config(row),tuneCases))}));
screened.sort((a,b)=>cmp(b.score,a.score)||key(a.row).localeCompare(key(b.row),'en'));
let best={row:reference,score:score(baseTune)};
if(cmp(screened[0].score,best.score)>0)best=screened[0];
const hill=[];
for(let round=0;round<(smoke?1:4);round++){
 const neighbors=product.filter(row=>row.filter((v,i)=>v!==best.row[i]).length===1);
 const ranked=neighbors.map(row=>({row,score:score(evalCases(config(row),tuneCases))}))
    .sort((a,b)=>cmp(b.score,a.score)||key(a.row).localeCompare(key(b.row),'en'));
 const before=best;
 const gains=ranked[0].score[0]>before.score[0]||
    (ranked[0].score[0]===before.score[0]&&ranked[0].score[1]>before.score[1])||
    (ranked[0].score[0]===before.score[0]&&ranked[0].score[1]===before.score[1]&&ranked[0].score[2]-before.score[2]>=5);
 hill.push({round,before,challenger:ranked[0],meaningfulGain:gains});
 if(!gains)break;
 best=ranked[0];
}
// Freeze the winner from tuning. Fresh cases and the four independent comparisons cannot reselect it.
const finalist=key(best.row)===key(reference)?base:config(best.row);
const baseFresh=evalCases(base,freshCases), freshResult=compared(baseFresh,evalCases(finalist,freshCases));
const pairedNet=freshResult.improved-freshResult.regressed;
const raidNet=freshResult.pairs.filter(p=>p.name.startsWith('refinery-raid')).reduce((n,p)=>n+Math.sign(p.delta),0);
const knownRaidResult=compared(evalCases(base,knownRaidCases),evalCases(finalist,knownRaidCases));
const isolated=ablations.map(([name,row])=>{
 const control=name==='conditional-tower'?config(towerControl):base;
 return {name,row,control:control.id,...compared(control===base?baseFresh:evalCases(control,freshCases),evalCases(config(row),freshCases))};
});
const checks={
 ...pairedResultChecks({pairedNet,raidNet,regressions:freshResult.regressed,addedFastLosses:freshResult.addedFastLosses,addedTimeouts:freshResult.addedTimeouts},promotion),
 microsoftPictVerified:recorded||generator==='Microsoft PICT /o:2',
 knownRaidReferenceLosses:knownRaid.every(c=>knownRaidResult.pairs.some(p=>p.name===c.name&&p.seat===c.lossSeat&&p.baseline==='loss')),
 knownRaidNoRegression:knownRaidResult.regressed===0&&knownRaidResult.addedFastLosses===0&&knownRaidResult.addedTimeouts===0,
 legalAndResourceInvariants:legalAndResourceInvariants([...cache.values()]),
 originalRaidFixturesRecovered:false,finalistBrowserPlaytestVerified:false,fullRun:!smoke,
};
const report={
 source:hashes,node:process.version,...(recorded?{recordedMatrixSha256:recordedMatrixSha}:{}),mode:smoke?'smoke':'full',generator,coverage:{rows:matrix.length,validParameterPairs:allPairs.size,fullCombinations:product.length,matrix,mandatory},
 start, cap, matchCalls:calls,maxCalls,promotion,training:{cases:tuneCases,baseline:score(baseTune),screened,hill,finalist},
 fresh:{cases:freshCases,pairedNet,raidNet,compared:freshResult,isolated},
 knownRaid:{cases:knownRaidCases,compared:knownRaidResult}, checks,...promotionDecision(checks),rows:[...cache.values()],
};
process.stdout.write(JSON.stringify(report,null,2)+'\n');

if(opts.has('--check-promotion')&&report.decision==='hold')process.exitCode=2;
