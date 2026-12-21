let role='',room='',secret='',partner=null,pilot=null,queue=[],seq=0,ack=0,match='',busy=false,connected=false,lastSeen=0,trigger=false,outcome=null,peerSession='',peerActive=false
let session=crypto.randomUUID()
const idUnit=id=>units.find(u=>u.id===id),guest=()=>role==='guest'
function send(cmd){if(queue.length<25)queue.push({...cmd,n:++seq})}
function unitRow(u){return [u.id,u.k,u.t,+u.x.toFixed(3),+u.z.toFixed(3),u.h,u.heading,u.cd,u.dest,u.order?.id,u.raid?.id,u.retreat,u.perks,u.collect,u.savedTarget?.id,u.home,u.load,u.mining,u.rebuild,u.frontierGuard]}
function snapshot(){if(arena)Object.assign(arena.teams[0],saveBase());return {arena,frontier,rivalPlan:arena?null:rivalPlan,rivalPortfolio:arena?null:rivalPortfolio,campaignEndReason,jobs,rally,deliveries,radarReady,radarUntil,loot,lastPickup,cash,elapsed,next,wave,active,ack,peerSession,outcome,locks:[...drivers].map(([a,i])=>[a.id,i.session]),acks,answers,players:players.length+1,host:controlled?.id,paused,serial,units:units.map(unitRow)}}
function initialArenaState(){
 const {team,size,units:plan}=planBase(0,'host',0)
 const draft=plan.map((unit,i)=>({...unit,id:i+1,h:hp[unit.k],cd:0,dest:null}))
 const [,refinery,truck]=draft
 truck.home=refinery.id;truck.load=truck.mining=refinery.rebuild=0
 return {arena:{teams:[team],size,winner:null},frontier:team.frontier,rivalPlan:null,rivalPortfolio:null,campaignEndReason:'',
  jobs:team.jobs,rally:team.rally,deliveries:0,radarReady:0,radarUntil:-1,
  loot:loot.map((item,i)=>({...item,owner:0,enemy:0,open:62.85+i*.72})),lastPickup:null,
  cash:team.cash,elapsed:0,next:35,wave:0,active:false,ack:0,peerSession:'',
  outcome:null,locks:[],acks:{},answers:{},players:1,paused:false,serial:draft.length,units:draft.map(unitRow)}
}
function importState(s,resuming=false){
if(!s?.units)return
let init=false
if(s.arena){
 let idx=resuming&&role!=='guest'?0:s.arena.teams.findIndex(b=>b.key===session)
 if(idx<0){waiting=true;return}
 init=!arena||waiting
 if(init){resetField();seat=idx;waiting=false;seq=s.acks?.[session]||0}
 if(!init&&s.elapsed<elapsed&&s.outcome===null)return
 let resized=arena?.size!==s.arena.size
 arena=s.arena;if(resized)bounds()
 if(resuming&&idx===0)acks=s.acks||{}
}
if(s.frontier)frontier=s.frontier
// A save predating the portfolio race keeps its original win/lose rules.
rivalPortfolio=arena?null:s.rivalPortfolio??null
campaignEndReason=s.campaignEndReason||''
if(s.rivalPlan)rivalPlan=s.rivalPlan
else if(resuming&&!arena)rivalPlan=freshRivalPlan()
if(s.loot){loot=s.loot;lastPickup=s.lastPickup}
if(s.jobs){jobs=s.jobs;rally=s.rally;deliveries=s.deliveries;radarReady=s.radarReady;radarUntil=s.radarUntil}
cash=s.cash;elapsed=s.elapsed;next=s.next;wave=s.wave;active=s.active;partner=idUnit(s.host)
if(arena)loadBase(arena.teams[seat])
queue=queue.filter(c=>c.n>(s.acks?.[session]||0))
locked=new Set((s.locks||[]).filter(pair=>pair[1]!==session).map(pair=>pair[0]))
if(controlled&&locked.has(controlled.id)){view(0);say('Unit already occupied')}
population=s.players||1
let ids=new Set(s.units.map(row=>row[0]))
for(let u of units)if(!ids.has(u.id)){scene.remove(u.obj,u.sel);if(u===controlled)view(0);if(!resuming&&!init)burst(u,u,true)}
units=units.filter(u=>ids.has(u.id));selected=selected.filter(u=>ids.has(u.id))
for(let [id,k,t,x,z,h,heading,cd,dest] of s.units){
t=localTeam(t);let u=idUnit(id)
if(u&&(u.k!==k||u.t!==t)){if(u===controlled)view(0);scene.remove(u.obj,u.sel);units=units.filter(a=>a!==u);selected=selected.filter(a=>a!==u);u=null}if(!u){u=spawn(k,t,x,z);u.id=id}
if(!resuming&&u.h>h)burst(u,u,true)
Object.assign(u,{h,heading,cd,dest,tx:x,tz:z})
if(resuming||D(u,P(x,z))>9){u.x=x;u.z=z}
if(k===4)bases[t]=u
}
serial=s.serial
for(let [id,,,,,,,,,o,raid,retreat,perks,collect,saved,home,load,mining,rebuild,frontierGuard] of s.units)Object.assign(idUnit(id),{order:idUnit(o),raid:idUnit(raid),retreat,perks,collect,savedTarget:idUnit(saved),home,load,mining,rebuild,frontierGuard})
if(s.host&&s.host===controlled?.id){view(0);say('Host is driving this unit')}
if(init){homeView();if(seat&&$('lobby').open)$('lobby').close()}
if(s.outcome!==null&&!ended)finish(arena?Number(arena.winner===seat):s.outcome)
if(arena){arena.hostPaused=s.paused;return}
$('report').textContent=s.paused?'Host paused the game':campaignRace()?'PORTFOLIO RACE • Rival raids use paid reinforcements.':('Wave '+wave+' • Next in '+Math.ceil(next-elapsed)+' s')
}
function commands(input){
 if(!arena)return executeCommands(input)
 let n=arena.teams.findIndex(b=>b.key===input.session)
 if(n>0&&!arena.teams[n].dead)asPlayer(n,()=>executeCommands(input))
}
function executeCommands(input){
pilot=null;partner=null
if(!input)return
peerSession=input.session;ack=acks[peerSession]||0
let a=idUnit(input.drive)
if(a&&a.t===side&&a.k<2&&a!==controlled&&!drivers.has(a)){drivers.set(a,input);a.dest=a.order=null}
for(let c of (Array.isArray(input.cmds)?input.cmds.slice(0,25):[])){if(!c)continue;
if(!Number.isInteger(c.n)||c.n<=ack)continue;ack=c.n;acks[peerSession]=ack;active=true
let k=c.k,p=c.p
if(c.op||Number.isInteger(k)){localAction({...c,op:c.op||'buy'})}else if(Array.isArray(c.ids)&&p&&Number.isFinite(p.x)&&Number.isFinite(p.z)){
let saved=selected;selected=army().filter(u=>c.ids.includes(u.id)&&u!==controlled&&!drivers.has(u))
if(selected.length)orders(P(clamp(p.x,6-mx,mx-6),clamp(p.z,4-mz,mz-4)),units.find(u=>u.t!==side&&u.id===c.target))
selected=saved}
}}
function remoteTick(dt){for(let [u,i] of drivers)drive(dt,u,i)}
function drive(dt,partner,pilot){
if(!pilot||!partner||partner===controlled||partner.h<=0||performance.now()-pilot.received>900)return
let a=partner,{dx,dz,y,tilt,shot}=pilot
if(![dx,dz,y,tilt].every(Number.isFinite))return
a.heading=y;move(a,dx*cos(y)+dz*sin(y),dz*cos(y)-dx*sin(y),dt*speed[a.k]*Math.min(1,Math.hypot(dx,dz)))
if(shot&&a.cd<=0){let d=range[a.k]*1.65,best
for(let b of units)if(b.t!==a.t&&b.h>0&&(arena||detected(b))&&D(a,b)<d&&cos(aimAt(a,b)-y)>0&&Math.abs(sin(aimAt(a,b)-y))*D(a,b)<radius[b.k]+.65&&Math.abs((a.k?2.55:1.9)+Math.tan(tilt)*D(a,b)-(b.k>=2?2:1.4))<(b.k>=2?3:1.65)){best=b;d=D(a,b)}
shoot(a,best||P(a.x-sin(y)*d,a.z-cos(y)*d))}
}
function interpolate(dt){
for(let a of units){if(a.tx!=null){a.x+=(a.tx-a.x)*Math.min(1,dt*10);a.z+=(a.tz-a.z)*Math.min(1,dt*10)}
a.obj.position.set(a.x,0,a.z);a.obj.rotation.y=a===controlled?yaw:a.heading;a.sel.position.set(a.x,.1,a.z);a.sel.visible=!mode&&selected.includes(a)}
for(let e of effects){e.life-=dt;e.l.material.opacity=Math.max(0,e.life*2);if(e.life<=0){scene.remove(e.l);e.l.geometry.dispose();e.l.material.dispose()}}
effects=effects.filter(e=>e.life>0);if(elapsed>msgEnd)$('tag').hidden=true
}
function controls(){
let input={session,drive:controlled?.id,dx:(+!!keys.d)-(+!!keys.a)+joy.x,dz:(+!!keys.s)-(+!!keys.w)+joy.z,y:yaw,tilt:pitch,shot:!!(trigger||fire||keys[' ']),cmds:queue}
trigger=false;return {...input,offer,stamp:++stamp}}
async function request(op,initialState){let input=op==='guest'?(direct()?{session,direct:true}:controls()):null;let res=await fetch('/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:op==='new'?undefined:room,token:secret,op,input:op==='guest'?input:undefined,state:op==='host'||op==='new'?(initialState??snapshot()):undefined}),signal:AbortSignal.timeout(6000)})
if(res.status===429){const e=Error('Too many requests. Try again shortly.');e.retryDelay=1000*Math.max(1,Math.min(60,Number(res.headers.get('Retry-After'))||10));throw e}
if(!res.ok)throw Error('Server unreachable')
let d=await res.json();if(d.error)throw Error(d.error);return d
}
async function sync(){
if(!role||busy)return;busy=true;let retryDelay=0
try{let final=ended;let d=await request(role);sentFinal=final;lastSeen=performance.now()
if(guest()){if(!ended&&(waiting||!direct()||d.state.outcome!==null))importState(d.state);connected=d.online||direct();acceptAnswer(d.state?.answers?.[session])}
else{players=d.players;for(let i of players){if(arena&&!ended&&!arena.teams.some(b=>b.key===i.session)){let num=addBase(i.session);say("HQ "+(num+1)+" joined")}if(i.offer)respond(i);if(!i.direct)receive(i)}connected=players.length>0;if(!arena&&connected&&!peerActive){active=true;say('Reinforcements connected')}peerActive=connected;population=players.length+1}
let count=guest()?Number(direct()):[...channels.values()].filter(c=>c.readyState==='open').length
$('net').textContent=room+' · '+(guest()&&!connected?'offline':population+' online')+(count?' · P2P':'')
}catch(error){retryDelay=error.retryDelay||0;$('net').textContent='Reconnecting…'}finally{busy=false;if(!ended||(!guest()&&!sentFinal))setTimeout(sync,Math.max(retryDelay,guest()?(direct()?2200:200):players.some(i=>!i.direct)?200:1200))}
}
async function connect(op,ffa=false){
if(busy)return;busy=true;$('status').textContent='Connecting…'
const previous={room,secret,session};let acceptedRoom=false
try{
let saved=JSON.parse(localStorage.frostSave||'null')
room=op==='new'?'':op==='resume'?saved.room:$('code').value.trim().toUpperCase()
secret=op==='resume'?saved.secret:op==='guest'?(sessionStorage['guest.'+room]||crypto.randomUUID()):crypto.randomUUID()
if(op==='guest')session=secret
// The request draft never changes the active world, even while the relay is pending.
const draft=ffa?initialArenaState():undefined
let d=await request(op,draft)
if(op==='new'){if(typeof d.code!=='string'||!/^[A-F0-9]{16}$/.test(d.code))throw Error('Room unavailable');room=d.code}
if(op==='guest'&&d.state.arena&&!d.online)throw Error('Host offline. Ask the host to resume.')
if(op==='guest'&&d.state.arena&&d.state.outcome!==null)throw Error('Match over. Join a new room.')
acceptedRoom=true
role=op==='guest'?'guest':'host'
if(guest()){if(d.player)session=d.player;if(d.state.arena)sessionStorage['guest.'+room]=secret}
if(draft){waiting=true;paused=ended=false;outcome=null;importState(draft,true)}
else if(d.state)importState(d.state,true)
if(!guest())localStorage.frostSave=JSON.stringify({room,secret})
$('status').textContent='Room '+room+' • '+(guest()?'Connected':'Share this code with teammates')
$('setup').hidden=true;$('leave').hidden=false;$('net').textContent=room
if(guest()){
 if(waiting)$('status').textContent='Room '+room+' • Deploying your own HQ…'
 else if($('lobby').open)$('lobby').close()
 startPeer()
}else if(arena)$('status').textContent='Free for all • Room '+room+' • Share this code. The battle begins when a rival joins.'
busy=false;sync()
}catch(e){if(!acceptedRoom)({room,secret,session}=previous);$('status').textContent=e instanceof SyntaxError?'Multiplayer requires the live server':e.message;busy=false}
}
$('net').onclick=()=>{$('resumeWorld').hidden=!localStorage.frostSave;$('lobby').showModal()}
$('duel').onclick=()=>connect('new',true);$('newWorld').onclick=()=>connect('new');$('resumeWorld').onclick=()=>connect('resume');$('join').onclick=()=>connect('guest')
$('leave').onclick=()=>location.reload();$('closeLobby').onclick=()=>$('lobby').close()
let sentFinal=false,players=[],population=1,acks={},answers={},drivers=new Map(),locked=new Set(),inbox=new Map(),channels=new Map(),links=new Map(),offer=null,stamp=Date.now()*100,accepted=false
function receive(i){
if(!i?.session||!Number.isFinite(i.stamp)||i.stamp<=(inbox.get(i.session)?.stamp||0))return
inbox.set(i.session,{...i,received:performance.now()})}
function applyInputs(now=performance.now()){
drivers.clear()
for(let [key,i] of inbox){let age=now-i.received
if(age<1100)commands(i)
if(age>12000){inbox.delete(key);delete answers[key];links.get(key)?.close();links.delete(key);channels.delete(key)}}
locked=new Set([...drivers.keys()].map(a=>a.id))
}
function direct(){return channels.get('host')?.readyState==='open'}
function wire(ch,id){channels.set(id,ch);ch.onmessage=e=>{try{let data=JSON.parse(e.data)
if(id==='host'){if(!ended)importState(data)}else receive({...data,session:id})}catch{}}}
function peer(id){let pc=new RTCPeerConnection({iceServers:[]});links.set(id,pc);return pc}
async function local(pc,desc){await pc.setLocalDescription(desc);if(pc.iceGatheringState!=='complete')await new Promise(ok=>{pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')ok()};setTimeout(ok,1800)});return pc.localDescription.toJSON()}
async function startPeer(){try{let pc=peer('host');wire(pc.createDataChannel('frost',{ordered:true,maxRetransmits:0}),'host');offer=await local(pc,await pc.createOffer())}catch{}}
async function respond(i){if(links.has(i.session))return
try{let pc=peer(i.session);pc.ondatachannel=e=>wire(e.channel,i.session);await pc.setRemoteDescription(i.offer);answers[i.session]=await local(pc,await pc.createAnswer());setTimeout(()=>delete answers[i.session],15000)}catch{}}
async function acceptAnswer(desc){if(!desc||accepted)return;accepted=true;try{await links.get('host').setRemoteDescription(desc)}catch{accepted=false}}
setInterval(()=>{if(!role||waiting)return
if(ended&&guest())return
let data
for(let [id,ch] of channels)if(ch.readyState==='open'&&ch.bufferedAmount<64000){
if(!data){let obj=guest()?controls():snapshot();delete obj.answers;delete obj.offer;data=JSON.stringify(obj)}
try{ch.send(data)}catch{}}
},65)
