const fs=require('node:fs'),path=require('node:path')
const source=fs.readFileSync('simulation.cjs','utf8'), end=source.indexOf('let host=state(),clients=')
const head=source.slice(0,end).replace('vm.createContext({crypto,','vm.createContext({crypto,URLSearchParams,location:{search},').replace('let rand=()=>.5,','let seed=__SEED__;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};let rand=Math.random,')
function match(folder,style,seed){
 const load=id=>id==='fs'?{readFileSync:(p,...arg)=>fs.readFileSync(path.resolve(folder,p),...arg)}:require(id)
 const t=new Function('require','URLSearchParams','search',head.replace('__SEED__',seed)+'\nreturn state;')(load,URLSearchParams,folder==='.'?'?portfolio=1':'')()
 t(`let trace=[],seen=new Set(),style="${style}";
  if(style!=='idle'){selected=army();orders(P(-20,63))}
  for(let i=0;i<3200&&!ended;i++){
   if(style==='defend'&&i%60===0){
    let h=bases[0]; const damaged=units.find(u=>u.t===0&&u.k===4&&u.h<hp[4]-45&&u.h>0);
    if(damaged&&cash>=100)localAction({op:'repair',id:damaged.id})
    if(units.filter(u=>u.t===0&&u.k===3&&u.h>0).length<3&&balance()>=20&&cash>=150){
     const at=[P(h.x-7,h.z-13),P(h.x+12,h.z-14),P(h.x+15,h.z-5)].find(p=>canPlace(3,p));
     if(at)localAction({op:'buy',k:3,p:at});
    }
    if(jobs.length===0&&cash>=210)localAction({op:'buy',k:1});
   }
   tick(.05);
   const p=typeof rivalPortfolio!=='undefined'&&rivalPortfolio?.frontier;
   if(p)for(const a of p)for(const tag of ['funded','done'])if(a[tag]&&!seen.has(a.name+tag)){
    seen.add(a.name+tag);trace.push([a.name,tag,+elapsed.toFixed(2)]);
   }
  }`)
 return JSON.parse(t(`JSON.stringify({elapsed:+elapsed.toFixed(2),ended,outcome,hq:bases.map(b=>Math.max(0,b.h)),wave,trace,reason:typeof campaignEndReason==='undefined'?null:campaignEndReason})`))
}
const rows=[];
for(const style of ['idle','home','defend'])for(const seed of [7,41,113])for(const version of ['baseline','candidate']){
 rows.push({style,seed,version,...match(version==='baseline'?'../frostline-rival-main-baseline':'.',style,seed)});
}
console.log(JSON.stringify(rows,null,2))
