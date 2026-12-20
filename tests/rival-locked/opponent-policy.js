function policy(c,t){
 const own=units.filter(u=>u.t===t&&u.h>0), forces=army(), hq=bases[t], enemyHQ=bases[1-t], dir=t?1:-1;
 if(!hq||hq.h<=0)return;
 const visible=units.filter(u=>u.t!==t&&u.h>0&&own.some(v=>D(u,v)<(v.k===4&&balance()>=0?45:v.k===8?14:v.k===0?32:28)));
 const pressure=visible.filter(u=>u.k<2&&D(u,hq)<36), strength=a=>a.reduce((s,u)=>s+(u.k===1?3:1)*u.h/hp[u.k],0);
 const count=k=>own.filter(u=>u.k===k).length;
 const viable=forces.filter(u=>!u.retreat&&!u.collect);
 const sorted=(a,p)=>[...a].sort((x,y)=>D(x,p)-D(y,p)||x.id-y.id);
 const send=(a,p,target=null)=>{
   if(!a.length)return;
   const prev=selected;selected=a;
   if(a.some(u=>target?u.order!==target:u.order||!u.dest&&D(u,p)>2||u.dest&&D(u.dest,p)>8))orders(p,target);
   selected=prev;
 };
 const buy=k=>{
   if(cash<cost[k]+c.reserve)return false;
   if(k<2)return !localAction({op:'buy',k});
   const point=k===3?P(hq.x,hq.z+dir*c.turretLine):k===2?P(hq.x+dir*14,hq.z+dir*7):P(hq.x-dir*12,hq.z-dir*6);
   const spots=[];
   for(const r of [0,6,12,16,22])for(let i=0;i<8;i++){
     const a=i*Math.PI/4,p=P(point.x+cos(a)*r,point.z+sin(a)*r);
     if(canPlace(k,p))spots.push(p);
   }
   spots.sort((a,b)=>D(a,point)-D(b,point));
   return spots.length>0&&!localAction({op:'buy',k,p:spots[0]});
 };
 const m=Math.round(elapsed);
 if(m%3===0){
   const repair=own.filter(u=>[2,3,4,5].includes(u.k)&&u.h<hp[u.k]*c.repair&&
     (u.k!==3||balance()>=0)).sort((a,b)=>a.h/hp[a.k]-b.h/hp[b.k])[0];
   if(repair&&cash>c.reserve+65&&(pressure.length||repair.k===2))localAction({op:'repair',id:repair.id});
   if(!count(2))buy(2);
   else if(balance()<10||!count(7)&&balance()<gridLoad[7])buy(5);
   else if(count(3)<c.turrets&&(m<=c.attackAt||pressure.length))buy(3);
   else if(count(2)<c.refineries&&m<c.econUntil&&!pressure.length&&balance()>=gridLoad[2])buy(2);
   else if(!producer(0)&&c.infantry&&balance()>=gridLoad[6])buy(6);
   else if(!producer(1)&&balance()>=gridLoad[7])buy(7);
   else if(jobs.length<2&&forces.length+jobs.length<22){
     if(producer(0)&&c.infantry&&(m<c.attackAt||pressure.length)&&count(0)<c.infantry&&cash<cost[1]+c.reserve)buy(0);
     else if(producer(1))buy(1);
   }
 }
 const held=new Set;
 for(const site of frontier.filter(a=>a.done)) {
   if(outpostIn(site)?.t===t)continue;
   const inRing=sorted(viable.filter(u=>!held.has(u.id)&&D(u,site)<8),site)[0];
   if(inRing){held.add(inRing.id);if(c.outpost&&cash>=cost[9]+c.reserve&&!pressure.length)localAction({op:'outpost',site:site.i});}
 }
 const activeSite=frontier.find(a=>!a.done);
 const ready=viable.filter(u=>!held.has(u.id));
 let builtGuard=[];
 if(activeSite&&c.deals&&ready.length>=ringCrew(activeSite)&&!(pressure.length&&c.adapt)){
   const crew=sorted(ready,activeSite).slice(0,ringCrew(activeSite));
   for(const u of crew) if(D(u,activeSite)>=7.4)send([u],P(activeSite.x,activeSite.z));
   builtGuard=crew.map(u=>u.id);
   if(activeSite.seen){
     if(!activeSite.plan&&activeSite.i!==1)localAction({op:'deal',site:activeSite.i,plan:c.markets?'Markets':'Product'});
     if(!activeSite.funded&&cash>=dealPrice(activeSite)+c.reserve)localAction({op:'deal',site:activeSite.i,plan:'fund'});
   }
 }
 const armyLeft=ready.filter(u=>!builtGuard.includes(u.id));
 const nearHQ=P(hq.x+dir*c.flank,hq.z+dir*13);
 if(pressure.length&&c.adapt&&strength(armyLeft)<strength(pressure)+c.edge){
   const target=sorted(pressure,hq)[0];
   if(c.focus&&D(target,hq)<22)send(armyLeft,target,target);else send(armyLeft,nearHQ);
   return;
 }
 if(m<c.attackAt||strength(armyLeft)<c.minAttack){send(armyLeft,nearHQ);return;}
 const offense=armyLeft.length>4&&c.adapt?sorted(armyLeft,enemyHQ).slice(0,-1):armyLeft;
 const nearby=visible.filter(u=>u.k<2&&offense.some(v=>D(u,v)<23));
 const economic=visible.filter(u=>[2,5,8].includes(u.k)&&offense.some(v=>D(u,v)<32));
 const target=c.focus&&nearby.length?[...nearby].sort((a,b)=>a.h-b.h||a.id-b.id)[0]:
             c.harass&&economic.length?sorted(economic,enemyHQ)[0]:enemyHQ;
 if(c.flank&&target===enemyHQ&&offense.some(u=>D(u,enemyHQ)>39)&&!nearby.length){
   const staging=P(enemyHQ.x+dir*c.flank,enemyHQ.z-dir*21);
   if(offense.some(u=>D(u,staging)<12))send(offense,target,target);else send(offense,staging);
 } else send(offense,target,target);
}
