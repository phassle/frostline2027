const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const [repo,mode,shardArg='0',totalArg='4',stepArg='.1']=process.argv.slice(2);
const shard=+shardArg,total=+totalArg,step=+stepArg;
if(!repo||!mode||!Number.isInteger(shard)||shard<0||shard>=total||!(step>0))throw Error('Usage: run.cjs CHECKOUT LABEL [SHARD COUNT STEP]');
const game=fs.readFileSync(path.resolve(repo,'client/game.js'),'utf8');
const net=fs.readFileSync(path.resolve(repo,'client/network.js'),'utf8');
const policy=fs.readFileSync(path.resolve(__dirname,'opponent-policy.js'),'utf8');
const cases=require('./frozen-cases.json');
assert.deepEqual(cases.map(r=>r.case),Array.from({length:512},(_,i)=>i));
const helpers=fs.readdirSync(path.resolve(repo,'client')).filter(x=>/^(training-rules|simulation-clock|clock)\.js$/.test(x)).map(x=>fs.readFileSync(path.resolve(repo,'client',x),'utf8')).join('\n;\n');
const start=game.indexOf('const names='),end=game.indexOf('let paths=');
assert(start>=0&&end>start,'game extraction anchors changed');
const core=game.slice(start,end)
 .replace(/function ring[\s\S]*?function spawn/,'let marker={position:{set(){}}};function ring(){return marker}function spawn')
 .replace(/let obj=models.*?clone\(\)/,'let obj={visible:true,position:{set(){}},rotation:{}}')
 .replace(/function burst[\s\S]*?function shoot/,'function burst(){} function shoot');
const program=new vm.Script(`let rnd=scenario>>>0;Math.random=()=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296};let rand=()=>.5,scene={add(){},remove(){}},$=()=>({}),P=(x,z)=>({x,z}),clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),cos=Math.cos,sin=Math.sin;function finish(won){ended=true;outcome=won};`+helpers+'\n;\n'+core+net+'\n;\n'+policy);
const play=row=>{
 const e=vm.createContext({crypto,performance,URLSearchParams,scenario:row.seed,location:{search:''},setInterval(){},console});
 program.runInContext(e);
 const b=`const cfgB=${JSON.stringify(row.opponent)};let blueAct=1;active=true;
 for(const set of [frontier,rivalPortfolio.frontier])for(const a of set){a.x=-2+(a.x+2)*${row.layout.factor};a.z=-2.5+(a.z+2.5)*${row.layout.factor};}
 if(cash!==880||rivalPortfolio.cash!==730||wave!==0||!frontier.every(a=>Math.abs(D(a,bases[0])-D(a,bases[1]))<1e-8))throw Error('Unfair start');
 for(let i=0;i<${Math.round(170/step)}&&!ended;i++){
  if(elapsed+1e-8>=blueAct){blueAct+=1;policy(cfgB,0);}
  tick(${step});
 }
 JSON.stringify({outcome,elapsed:+elapsed.toFixed(2),wave,cash:[cash,rivalPortfolio.cash],hq:bases.map(b=>Math.max(0,+b.h.toFixed(2)))})`;
 const x=JSON.parse(vm.runInContext(b,e));
 assert.equal(x.wave,0); assert(x.cash.every(c=>c>=-1e-6));
 if(x.outcome!==null)assert.equal(x.hq[x.outcome],0);
 return x;
};
const rows=[];for(const c of cases){if(c.case%total!==shard)continue;const score=play(c);rows.push({case:c.case,family:c.family,score,expected:c.expected});}
if(mode==='gate'){
 assert.equal(step,.1,'Change the step only in an explicitly separate diagnostic run');
 const rank=n=>n===0?2:n===null?1:0;
 const regressions=rows.filter(r=>rank(r.score.outcome)<rank(r.expected.outcome));
 assert.deepEqual(regressions.map(r=>r.case),[],'Frozen match outcomes regressed');
}
const out=path.resolve(process.env.FROSTLINE_RESULTS_DIR||'.frostline-results');fs.mkdirSync(out,{recursive:true});
const result=path.resolve(out,mode+'-'+shard+'.json');fs.writeFileSync(result+'.tmp',JSON.stringify({repo,step,total,shard,rows}));fs.renameSync(result+'.tmp',result);
console.log(mode,shard,rows.length,'matches');
