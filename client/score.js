// Frostline / Cold Pass. Original adaptive score in D minor, 116 BPM.
// All instrument samples are made locally, once per player.
;(()=>{
const button=$('music'),opt=$('scoreOpt'),step=60/116/4
if(showcase)$('reel').insertBefore(button,$('still'))
let enabled=false,master,clock=0,index=0,section=-1,timer,lead=-1,discovery=-10,running=false
const bank={},tracks=['Clear the Fog','Next Frontier','Hostile Takeover','Hell Growth','Skunk Works']
try{opt.checked=localStorage.getItem('frost.music')!=='off'}catch{}
function instruments(){
 const sr=24000,tau=2*Math.PI,S=Math.sin,E=Math.exp
 let seed=3521,prev=0
 function sample(key,length,fn){
  const b=bank[key]=audio.createBuffer(1,Math.ceil(length*sr),sr),data=b.getChannelData(0)
  for(let i=0;i<data.length;i++){
   let t=i/sr,n=(seed=seed*16807%2147483647)/1073741824-1
   data[i]=fn(t,n,n-prev)*Math.min(1,t*900,(length-t)*130)
   prev=n
  }
 }
 sample('kick',.55,(t,n)=>S(tau*(49*t+2.6*(1-E(-47*t))))*E(-8*t)+n*.16*E(-190*t))
 sample('snare',.36,(t,n,h)=>.52*h*E(-15*t)+.64*S(tau*(174*t+.5*(1-E(-68*t))))*E(-21*t))
 sample('hat',.22,(t,n,h)=>h*.48*E(-34*t))
 sample('steel',1.42,t=>(S(2600*t)+.55*S(4310*t)+.27*S(7300*t))*E(-4.3*t)*.48)
 sample('bass',.6,t=>Math.tanh(1.7*S(345.58*t)+.64*S(691.16*t)+.35*S(1036.74*t)*E(-12*t))*E(-5*t))
 sample('riff',.54,(t,n)=>{
  let w=460.65*t+.04*S(31*t)
  let pick=S(w)+.69*S(w*1.499)+.33*S(w*2.008)+.2*S(w*3)+.15*n*E(-55*t)
  return Math.tanh(pick*3.1)*E(-6.2*t)*.72
 })
 sample('bell',1.65,t=>.74*S(1842.6*t+1.6*E(-8*t)*S(3694*t))*E(-3.8*t))
 sample('pad',4.4,t=>(S(460.65*t)+S(462.6*t)+.54*S(691*t)+.3*S(921.3*t))*.31*Math.min(1,t*3)*E(-.68*t))
}
function choose(){
 const count=frontier.filter(a=>a.seen).length
 if(lead!==count){lead=count;if(count)discovery=elapsed}
 if(showcase||elapsed%120>=53&&elapsed%120<74)return 4
 if(typeof arena!=="undefined"&&arena?headquarters().some(b=>b.t&&army().some(u=>D(u,b)<31)):army().some(u=>D(u,bases[1])<31))return 3
 if(elapsed-lastCombat<5)return 2
 return elapsed-discovery<8||frontier.some(a=>a.funded&&!a.done)?1:0
}
function barStep(t,k,m){
 const i=k%16,b=Math.floor(k/16)%8,heavy=m===2||m===3,drop=m===4
 const root=[[0,-2,-4,-5,0,3,-4,-2],[0,3,5,-2,0,7,5,3],[0,0,-4,-2,0,0,3,1],[0,5,3,1,0,7,5,-2],[0,7,5,3,0,3,7,5]][m][b]
 function note(key,v,pitch=0,lag=0){
  let s=audio.createBufferSource(),g=audio.createGain()
  s.buffer=bank[key];s.playbackRate.value=2**(pitch/12);g.gain.value=v
  s.connect(g);g.connect(master);s.start(t+lag)
 }
 if(!i){note('pad',.37,root);if(b%2===0)note('pad',.16,root+12)}
 if((heavy?[0,3,6,8,11,14]:drop?[0,6,8,10]:[0,8,b%2?11:6]).includes(i))note('kick',.68)
 if(i===12||i===4&&m!==0){note('snare',heavy?.45:.29);note('snare',.13,3,.023)}
 if(b%4===3&&i>=13&&m)note('snare',.1+(i-13)*.066,15-i)
 if(i%2===0&&(m||i%4===2))note('hat',i%4?.135:.07,drop?4:0)
 if(i===6&&b%2===0)note('steel',.12,root)
 if([0,6,8,14].includes(i)||heavy&&[3,10].includes(i))note('bass',.44,root+5+(i===14?7:0))
 if(heavy){
  let pattern=m===3?[0,2,3,6,7,8,10,12,15]:[0,3,6,8,11,14]
  if(pattern.includes(i)){
   let pitch=root+(i===6?7:i===11?3:i===15?1:0)
   note('riff',.29,pitch);note('riff',.15,pitch+.11,.017)
  }
 }
 const motif=drop?[12,15,19,17,12,10,7,10]:m===1?[7,12,14,15,19,17,14,12]:[0,7,10,5,3,2,7,-2]
 if(drop&&i%2===0||m===1&&i%4===2||m===0&&[2,10].includes(i)||heavy&&b%2&&i===12){
  let p=motif[drop?i/2:(Math.floor(i/4)+b*2)%8]
  note('bell',drop?.32:.22,p);note('bell',.09,p,step*3);note('bell',.04,p,step*6)
 }
}
function pump(){
 let now=audio.currentTime,play=enabled&&!document.hidden&&!paused&&!(showcase&&freeze)
 if(play!==running){running=play;master.gain.setTargetAtTime(play?.235:0,now,play?.12:.04)}
 if(!play)return
 let m=choose()
 if(clock<now)clock=now+.04
 while(clock<now+.48){
  if(m!==section&&(index%4===0||section<0)){
   section=m;index=0;button.title=tracks[m];button.setAttribute('aria-label','Mute music · '+tracks[m])
  }
  barStep(clock,index++,section);clock+=step
 }
}
function toggle(on){
 try{
  if(on){
   audio??=new AudioContext()
   audio.resume().catch(()=>toggle(false))
   if(!master){instruments();master=audio.createGain();master.gain.value=0;master.connect(audio.destination)}
  }
  enabled=opt.checked=on
  try{localStorage.setItem('frost.music',on?'on':'off')}catch{}
  clearInterval(timer)
  button.setAttribute('aria-pressed',String(on))
  button.innerHTML=on?'♫ <span>Music on</span>':'♪ <span>Music off</span>'
  if(!on){button.title='Play music';button.setAttribute('aria-label','Play music');section=-1;index=0}
  if(master)pump()
  if(on)timer=setInterval(pump,80)
 }catch{button.textContent='Audio unavailable'}
}
button.onclick=()=>toggle(!enabled)
opt.onchange=()=>toggle(opt.checked)
for(let id of ['go','skip'])$(id).addEventListener('click',()=>{if(!enabled)toggle(opt.checked)})
document.addEventListener('visibilitychange',()=>{if(master)pump()})
})()
