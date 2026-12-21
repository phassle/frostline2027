const $=id=>document.getElementById(id),T=THREE,V=(...a)=>new T.Vector3(...a),scene=new T.Scene,cam=new T.PerspectiveCamera(49,1,.08,480),r=renderer(),screenEl=r.domElement
document.body.prepend(screenEl)
function resize(){r.setPixelRatio(Math.min(devicePixelRatio,1.6));r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize=resize;resize()
scene.background=new T.Color(0xb7d2df);scene.fog=new T.FogExp2(0xd3e0e5,.008)
scene.add(new T.HemisphereLight(0xfffaff,0x829cc4,1.38))
let sun=new T.DirectionalLight(0xffdeb4,2.1);scene.add(sun,sun.target);sun.castShadow=true;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-95,right:95,top:98,bottom:-98,near:1,far:380});sun.position.set(-125,93,-75);sun.shadow.normalBias=.07
let woods=[],seed=27;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const sin=Math.sin,cos=Math.cos,clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),P=(x,z)=>({x,z}),box=new T.BoxGeometry().toNonIndexed(),cone=new T.ConeGeometry(1,1,7).toNonIndexed(),rock=new T.DodecahedronGeometry(1),mat=new T.MeshStandardMaterial({vertexColors:true,flatShading:true}),dark=0x202426,steel=0x404a4d,white=0xb6c1be,blue=0x365568,red=0x964237,gold=0xba7032
let pos=[],col=[]
function shape(c,x,y,z,w,h,d,g=box,rot=0,tilt=0){
let a=g.attributes.position.array,m=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,rot,tilt)),V(w,h,d)),v=V(),k=new T.Color(c)
for(let i=0;i<a.length;i+=3){v.fromArray(a,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);col.push(k.r,k.g,k.b)}}
function mesh(){let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));pos=[];col=[];let o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;return o}
let tex=document.createElement('canvas');tex.width=tex.height=2048;let ctx=tex.getContext('2d');ctx.scale(8,8);ctx.translate(128,128);ctx.fillStyle='#e2eff7';ctx.fillRect(-128,-128,256,256)
for(let i=0;i<4500;i++){ctx.fillStyle=i%2?'#91b3da14':'#ffffff35';ctx.beginPath();ctx.ellipse(rand()*256-128,rand()*256-128,rand()*6,rand()*3,rand()*6,0,7);ctx.fill()}
for(let road of [[[0,82],[0,42],[-12,14],[-12,-14],[0,-42],[0,-82]],[[-60,20],[-12,14],[32,-10],[62,-15]],[[-55,47],[51,47]],[[-55,-47],[51,-47]]]){
for(let [w,c] of [[8,'#bccddd'],[6,'#96acbc'],[4,'#adbfc9'],[.14,'#f6ead4']]){ctx.beginPath();ctx.lineWidth=w;ctx.lineJoin='round';ctx.strokeStyle=c;ctx.setLineDash(w<1?[2,2]:[]);for(let p of road)ctx.lineTo(...p);ctx.stroke()}}
for(let i=0;i<80000;i++){ctx.fillStyle='#40588017';ctx.fillRect(rand()*256-128,rand()*256-128,.17,.12)}
let texture=new T.CanvasTexture(tex);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
let floor=new T.Mesh(new T.PlaneGeometry(256,256),new T.MeshStandardMaterial({map:texture}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
function pine(n){
let t=document.createElement('canvas');t.width=256;t.height=512
let c=t.getContext('2d')
c.fillStyle='#403e37';c.fillRect(123,36,10,472)
for(let j=0;j<68;j++){
let y=440-j*6.2,w=16+y*.222
for(let sign of [-1,1]){
let len=w*(.46+.56*rand()),slope=.19+rand()*.45
for(let k=0;k<40;k++){
let u=k/40,x=128+sign*len*u,z=y+len*slope*u+rand()*5,sz=(.35+rand())*(1-u*.68)*(8+w*.18)
c.fillStyle=['#17292c','#364649','#1a3736','#3a5050'][(j+n)%4]
c.beginPath();c.moveTo(x-sign*6,z-8);c.lineTo(x+sign*sz,z+sz);c.lineTo(x+sign*5,z+1);c.fill()
if(rand()<.74){c.fillStyle=sign<0?'#dce4e5':'#9ab0bb';c.beginPath();c.ellipse(x,z-5,rand()*8+1,rand()*4+1,sign*.4,0,7);c.fill()}
}}}
return t}
const trees=Array.from({length:5},(_,i)=>pine(i))
const scenery=[]
function forest(){
for(let j=0;j<5;j++){
let m=new T.MeshStandardMaterial({map:new T.CanvasTexture(trees[j]),alphaTest:.42,side:T.DoubleSide,roughness:1});m.map.colorSpace=T.SRGBColorSpace
let list=woods.filter((u,i)=>i%5===j),o=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,list.length*3)
list.forEach(({x,z,h},i)=>{for(let k=0;k<3;k++)o.setMatrixAt(3*i+k,new T.Matrix4().compose(V(x,h*.5,z),new T.Quaternion().setFromAxisAngle(V(0,1,0),k*1.047+i),V(h*.57,h,1)))})
o.castShadow=o.receiveShadow=true;scene.add(o);scenery.push(o)}
}
function ridges(){
let geo=new T.PlaneGeometry(410,410,230,230),a=geo.attributes.position,colors=[]
geo.rotateX(-Math.PI/2)
for(let i=0;i<a.count;i++){let x=a.getX(i),z=a.getZ(i),d=Math.hypot(x*.99,z*.84)
let v=clamp((d-70)/67,0,1),h=v*(44+14*sin(.076*x+.013*z)+15*cos(.088*z-.033*x)+7*sin(.31*x+.17*z)+rand()*8)-2
a.setY(i,h);let color=new T.Color(h>24+rand()*13?0xdee6e8:0x586670);colors.push(color.r,color.g,color.b)}
geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
let hills=new T.Mesh(geo,mat);scenery.push(hills);scene.add(hills)
}
function winter(){
let data=ctx.getImageData(0,0,2048,2048),d=data.data
for(let y=0;y<2048;y++)for(let x=0;x<2048;x++){
let i=(x+y*2048)*4,k=rand()*17-12+4*sin(x*.047+y*.02)*cos(y*.033)+2*sin(x*.3+y*.17)
for(let j=0;j<3;j++)d[i+j]+=k}
ctx.putImageData(data,0,0)
for(let offset of [-1,1])for(let i=-83;i<83;i+=.31){
let x=offset*1.35-clamp((42-Math.abs(i))*.43,0,12)+sin(i*.28)*.12
ctx.fillStyle='#35404b48';ctx.fillRect(x,i,.56,.14);ctx.fillRect(i,47+offset*1.3,.15,.57)}
for(let u of woods){ctx.save();ctx.translate(u.x,u.z);ctx.rotate(.55);ctx.scale(1,.27)
let grad=ctx.createRadialGradient(0,0,0,0,0,u.h);grad.addColorStop(0,'#1b344986');grad.addColorStop(1,'#213d5c00');ctx.fillStyle=grad;ctx.fillRect(-u.h,-u.h,u.h*2,u.h*2);ctx.restore()}
}
ridges()
for(let i=0;i<1200;i++){let x=rand()*206-103,z=rand()*213-106
if(Math.abs(x)<60&&Math.abs(z)<80&&!(Math.abs(x)>34&&Math.abs(Math.abs(z)-46)>7)&&!(Math.abs(x-16)<8&&Math.abs(z-17)<6)&&!(x< -21&&Math.abs(z-28)<6))continue
let h=2+rand()*6;woods.push({x,z,h})
}
forest();winter();const snow=r.isWebGLRenderer?null:new Uint32Array(ctx.getImageData(0,0,2048,2048).data.buffer)
for(let i=0;i<260;i++){let x=(rand()>.5?1:-1)*(42+rand()*38),z=rand()*174-87,h=rand()*6;shape(0x718297,x,0,z,h*1.6,h,h,rock);shape(white,x,h*.54,z,h*1.26,h*.57,h*.83,rock)}
for(let s of [-1,1])for(let i=0;i<22;i++)shape(gold,s*(21+rand()*8),.6,(40+rand()*5),.65,1+rand()*1.8,.65,rock,0,rand()-.5)
let rocks=mesh();scenery.push(rocks);scene.add(rocks)
function model(k,t){let c=t?red:blue,B=shape,accent=t?0xdc4429:0x20aed4
if(k==1){
for(let sign of [-1,1]){
for(let j=0;j<10;j++){B(j%2?steel:dark,sign*1.586,1.02,-1.89+j*.42,.06,.36,.33);B(dark,sign*1.1,1.68,j*.16-.54,.14,.32,.11)}
B(accent,sign*1.11,1.98,.12,.08,.23,.9)
B(dark,sign*.69,1.49,1.51,.64,.24,.71)
B(0xffe3ad,sign*.95,1.23,-2.14,.28,.13,.13)}
B(dark,0,2.28,-.45,.65,.22,.52);B(0x509baa,0,2.29,-.72,.45,.11,.04)
for(let j=0;j<6;j++)B(dark,-.5+j*.2,1.47,-1.92,.1,.09,.38)
for(let [id,a] of armor){pos.push(...a);let color=new T.Color([dark,steel,c,0xcacfc9][id]);for(let i=0;i<a.length;i+=3)col.push(color.r,color.g,color.b)}}
else if(k===0){
for(let sign of [-1,1]){
B(dark,sign*.15,.13,-.04,.26,.23,.39)
B(steel,sign*.15,.38,0,.148,.34,.154,rock)
B(c,sign*.14,.73,.02,.17,.34,.18,rock)
B(dark,sign*.15,.52,-.122,.12,.143,.08,rock)
B(c,sign*.332,1.35,-.048,.154,.236,.16,rock)
B(accent,sign*.352,1.37,-.048,.145,.05,.16,rock)
B(steel,sign*.307,1.24,-.26,.123,.119,.265,rock)
B(dark,sign*.097,1.04,-.24,.15,.21,.115)}
B(c,0,1.24,0,.39,.45,.28,rock);B(steel,0,1.26,.212,.46,.56,.235)
for(let j of [-1,1])B(dark,j*.159,1.27,.34,.045,.58,.04)
B(dark,0,1.7,0,.213,.239,.21,rock);B(c,0,1.85,0,.25,.183,.263,rock)
B(steel,0,1.81,-.15,.36,.065,.27);B(0x162c34,0,1.73,-.188,.31,.095,.07)
B(dark,.25,1.36,-.75,.104,.158,.9);B(steel,.25,1.38,-1.23,.064,.055,.44);B(dark,.25,1.5,-.66,.08,.105,.28)}
else if(k===8){
B(dark,0,.7,0,2.4,.74,4);B(gold,0,1.48,-1.34,2.3,1.09,1.16);B(0x1c384d,0,1.62,-1.9,2.16,.52,.11)
for(let s of [-1,1]){B(gold,s*1.1,1.27,.65,.25,.82,2.63);for(let z of [-1.4,.5,1.45])B(dark,s*1.18,.52,z,.51,.51,.51,rock)}
B(gold,0,1.33,1.9,2.2,.9,.23)}
else if(k===9){
 B(dark,0,.2,0,3.8,.4,3.3);B(c,0,.8,0,2.9,1.15,2.3);B(white,0,1.5,0,3.15,.22,2.55)
 B(steel,0,1.8,0,.22,2.8,.22);B(accent,.55,2.8,0,1.1,.47,.12)
}
else if(k==3){B(dark,0,.6,0,3,1.2,3);B(c,0,1.7,0,2.6,1.4,2.4);for(let s of [-1,1])B(steel,s*.59,2,-1.7,.35,.37,2.9)}
else{let h=k==4?5:3
for(let sign of [-1,1]){for(let j=0;j<8;j++){B(dark,sign*4.86,1.52,j-.3-3,.21,2.84,.12);B(steel,sign*3.4,h+.29,j*.64-2.25,.9,.13,.33)}
B(accent,sign*4,2.72,0,1.81,.22,7.69)
B(dark,sign*2,h+.2,2,.75,.45,.8)}
B(dark,0,.35,0,10,.7,8);B(steel,0,h/2,0,9,h,7);B(c,0,h-.6,0,9.3,.75,7.3);B(white,0,h,0,9.4,.33,7.4)
for(let s of [-1,1]){B(dark,0,h-1.6,s*3.55,7,.82,.18);for(let j=-3;j<=3;j++)B(0x79dfff,j,h-1.6,s*3.66,.77,.48,.06);B(c,s*4,1.7,0,1.7,3.3,7.6)}
if(k==4){B(c,-1,h+.9,0,5,1.8,4);B(dark,-1,h+1.15,0,5.1,.58,4.1);B(white,-1,h+1.91,0,5.3,.24,4.3);B(dark,3,h+2.6,0,.16,5.4,.16);B(c,4.32,h+4.5,0,2.6,1.45,.09);B(white,-1,.0+h+2.08,0,1,.1,3);B(c,-1,h+2.08,0,3,.12,.8)}
else if(k===5){for(let x of [-2,2]){B(dark,x,4,0,2.4,2,3);B(steel,x,5.5,0,1.45,2,1.45);B(gold,x,6.45,0,1.5,.4,1.5);B(dark,x,6.72,0,1.18,.18,1.18)}}
else if(k===6){B(c,0,3.32,0,7,.55,5);B(white,0,3.65,0,4,.1,.94);B(white,0,3.65,0,.94,.1,4)}
else if(k===7){B(dark,0,1.53,3.75,6,2.9,.45);for(let x of [-3,3]){B(gold,x,4.4,0,.4,3,.4);B(steel,x,3.55,0,.86,.75,6)}B(gold,0,5.8,0,6.5,.43,.48);B(dark,1,4.9,0,.25,1.6,.25)}
else for(let j=-1;j<2;j++){B(dark,j*2.7,h+1,0,2,2,3);B(gold,j*2.7,h+2,0,1.8,.24,2.8)}}
return mesh()}
const models=[0,1].map(t=>[0,1,2,3,4,5,6,7,8,9].map(k=>model(k,t)))
const names=['Rifleman','Tank','Refinery','Turret','HQ','Generator','Barracks','Factory','Hauler','Outpost'],cost=[70,210,240,150,0,130,110,220,0,110],hp=[65,245,310,250,960,270,240,420,145,180],range=[15,24,0,26,17,0,0,0,0,0],rate=[.53,2,0,1.1,1.4],damage=[10,48,0,24,15],speed=[6,7],radius=[.65,1.9,5,2,5,5,5,5,1.8,2]
let outcrops=0,arena=null,seat=0,side=0,mx=60,mz=80,waiting=false
const headquarters=()=>units.filter(u=>u.k===4&&u.h>0)
const localTeam=t=>t===seat?0:t===0?seat:t
const faction=t=>arena?.teams[localTeam(t)]
function saveBase(){return {cash,rally,jobs,deliveries,radarReady,radarUntil,grid,frontier}}
function loadBase(b){
 cash=b.cash??580;rally=b.rally??P(b.x??0,b.z??35);jobs=b.jobs??[];deliveries=b.deliveries??0
 radarReady=b.radarReady??0;radarUntil=b.radarUntil??-1;grid=b.grid??0;frontier=b.frontier??[]
}
function asPlayer(n,fn){
 if(!n)return fn()
 let saved=saveBase(),b=arena.teams[n]
 side=n;loadBase(b)
 try{return fn()}finally{Object.assign(b,saveBase());side=0;loadBase(saved)}
}
function bounds(){
 if(!arena)return
 mx=mz=arena.size
 if(typeof floor!=='undefined'){
  let scale=Math.ceil((mx+95)/128)
  floor.scale.set(scale,scale,1);texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.repeat.set(scale,scale);texture.offset.set((1-scale)/2,(1-scale)/2);texture.needsUpdate=true
  for(let o of scenery)o.visible=false
  scenery[0].visible=true;scenery[0].scale.set(mx/49,1,mz/49)
  while(outcrops<arena.teams.length){
   let p=arena.teams[outcrops++].mine
   for(let j=0;j<20;j++)shape(gold,p.x+sin(7*j)*2.8,.65,p.z+cos(2*j)*2,.66,1.3+sin(j)*.8,.65,rock,0,sin(j)*.3)
   scene.add(mesh())
  }
  sun.shadow.camera.left=sun.shadow.camera.bottom=-mx
  sun.shadow.camera.right=sun.shadow.camera.top=mx
  sun.shadow.camera.updateProjectionMatrix()
 }
}
function resetField(){
 if(mode)view(0)
 for(let u of units)scene.remove(u.obj,u.sel)
 for(let e of effects)scene.remove(e.l)
 units=[];effects=[];bases=[];selected=[];groups={};placing=maintenance=-1
}
function startArena(){
 resetField();elapsed=wave=serial=0;active=false;seat=0
 arena={teams:[],size:104,winner:null}
 loot.forEach(a=>{a.owner=a.enemy=0;a.open=62.85+a.i*.72});lastPickup=null
 addBase('host');loadBase(arena.teams[0]);homeView()
}
function homeView(){
 let b=arena.teams[seat]
 focus=P(b.x,b.z);zoom=63;pick(army().filter(u=>u.k===1).slice(0,3))
}
function planBase(n,key,time){
 // Opposite starting positions, then extra rings. Existing bases never move.
 let row=0,slot=n
 while(slot>=8*(row+1)){slot-=8*(row+1);row++}
 let angle=(row?slot/(8*(row+1)):[0,.5,.25,.75,.125,.625,.375,.875][slot])*Math.PI*2
 let x=Math.round(sin(angle)*(69+row*68)),z=20+Math.round(cos(angle)*(69+row*68))
 let at=(dx,dz)=>P(x+dx*cos(angle)+dz*sin(angle),z+dz*cos(angle)-dx*sin(angle))
 let team={key,x,z,shield:time+25,dead:false,cash:580,rally:at(0,-22),mine:at(23,-12),jobs:[],deliveries:0,grid:25,radarReady:0,radarUntil:-1,
 frontier:frontier.map(({name,x,z,i})=>({name,x:i===1?-19:x,z:i===1?9:z,i,seen:false,plan:'',funded:false,done:false,work:0}))}
 const order=[[4,0,0],[2,14,0],[8,20,-4],[5,-14,0],[6,-8,12],[7,8,12],[3,0,-10]]
 for(let i=-1;i<=1;i++)order.push([1,i*6,-16])
 for(let i=0;i<6;i++)order.push([0,(i-2.5)*2.65,-21])
 return {team,size:Math.max(Math.abs(x)+34,Math.abs(z)+34,105+n*3),units:order.map(([k,dx,dz])=>({k,t:n,...at(dx,dz),heading:angle}))}
}
function addBase(key){
 const n=arena.teams.length,{team,size,units:plan}=planBase(n,key,elapsed)
 arena.teams.push(team)
 arena.size=Math.max(arena.size,size)
 bounds()
 const [hq,refinery,truck]=plan.map(({k,t,x,z,heading})=>{
  const u=spawn(k,t,x,z);u.heading=heading;return u
 })
 bases[n]=hq
 truck.home=refinery.id;truck.load=truck.mining=refinery.rebuild=0
 if(n)active=true
 return n
}
function defeat(t){
 let team=arena.teams[t];team.dead=true
 for(let u of units)if(u.t===t){u.h=0;scene.remove(u.obj,u.sel);if(u===controlled)view(0)}
 let survivors=arena.teams.filter(b=>!b.dead)
 if(survivors.length===1){arena.winner=arena.teams.indexOf(survivors[0]);finish(Number(arena.winner===0))}
 else say('HQ '+(t+1)+' destroyed')
}
function protectedBase(b){return arena&&b.k>=2&&b.k!==8&&elapsed<arena.teams[b.t].shield}
function battleTick(dt){
 for(let [i,b] of arena.teams.entries())if(!b.dead)asPlayer(i,()=>{
  baseTick(dt);advanceFrontier(dt);b.grid=grid
 })
}

const startPortfolioCampaign=()=>{
 if(typeof location==='undefined')return false
 const params=new URLSearchParams(location.search),requested=params.get('portfolio')
 return !params.has('delivery')&&location.hash!=='#delivery'&&(requested===null||requested==='1')
}
const portfolioOptIn=startPortfolioCampaign()
let serial=0,units=[],selected=[],effects=[],cash=portfolioOptIn?880:580,elapsed=0,next=35,wave=0,mode=0,controlled,focus=P(0,47),zoom=57,yaw=0,pitch=0,eye=P(0,0),placing=-1,paused=false,ended=false,keys={},fire=false,audio,muted=true,msgEnd=0,joy=P(0,0),active=false
function ring(size,c){let m=new T.Mesh(new T.RingGeometry(size-.13,size,48),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.y=.12;scene.add(m);return m}
let marker=ring(1,0x04ab93);marker.visible=false
function spawn(k,t,x,z){let obj=models[t?1:0][k].clone(),u={id:++serial,x,z,k,t,obj,h:hp[k],cd:0,sel:ring(radius[k]+.6,0x00caa4),dest:null,order:null,heading:t?Math.PI:0}
obj.position.set(x,0,z);obj.rotation.y=u.heading;scene.add(obj);u.sel.position.set(x,.1,z);units.push(u);return u}
let bases=[spawn(4,0,-10,54),spawn(4,1,6,-59)]
if(portfolioOptIn){
 // Rotate every starting unit around the midpoint of the two HQ positions.
 // Both opening groups keep their refinery/hauler behind the front line.
 for(const t of [0,1]){
  const hq=bases[t],dir=t?-1:1
  const at=(k,dx,dz)=>spawn(k,t,hq.x+dir*dx,hq.z+dir*dz)
  const refinery=at(2,15,2),hauler=at(8,20,-3)
  hauler.home=refinery.id;hauler.load=hauler.mining=refinery.rebuild=0
  at(1,0,-12);at(0,-4,-17);at(0,4,-17)
  at(5,-14,2);at(3,-10,-10)
  if(t)at(3,10,-10)
 }
}else{
 for(let t of [0,1]){let s=t?-1:1;spawn(2,t,s*17,s*50);spawn(3,t,-s*16,s*36);if(t)spawn(3,t,16,-38)
 for(let i=-1;i<=1;i++)spawn(1,t,i*6,s*(40+Math.abs(i)*3))
 for(let i=0;i<6;i++)spawn(0,t,(i-2.5)*2.65,s*(34+Math.abs(i-2.5)))}
 spawn(5,0,-23,54);spawn(6,0,-11,66);spawn(7,0,4,57);makeTruck(units.find(u=>u.k===2&&!u.t))
 spawn(5,1,-26,-40)
}
const army=(t=side)=>units.filter(u=>u.t===t&&u.k<2&&u.h>0),pick=a=>selected=a
pick(army().slice(0,3))
function tone(freq,d=.08,v=.03){if(muted||!audio)return;let o=audio.createOscillator(),g=audio.createGain();o.connect(g);g.connect(audio.destination);o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.24,audio.currentTime+d);g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d);o.start();o.stop(audio.currentTime+d)}
$('sound').onclick=()=>{audio??=new AudioContext();audio.resume();muted=!muted;$('sound').textContent=muted?'FX off':'FX on';tone(880)}
function say(msg,routine=false){if(side)return;const tag=$('tag');tag.className=routine?'routine':'';tag.hidden=false;tag.textContent=msg;msgEnd=elapsed+3;tone(700)}
let lastCombat=-10
function burst(a,b,kill=false){lastCombat=elapsed;let v=V(a.x,mode==1&&a===controlled?cam.position.y-.28:1.55,a.z),w=V(b.x,b.k>=2?2:1.33,b.z),l=new T.Mesh(kill?new T.IcosahedronGeometry(1):new T.BoxGeometry(.115,.115,v.distanceTo(w)),new T.MeshBasicMaterial({color:kill?0xff8222:a.t?0xff3211:0xffbb29,transparent:true}));l.position.lerpVectors(v,w,.5);l.lookAt(w);scene.add(l);effects.push({l,life:kill?.46:.13,kill});tone(kill?115:a.k?180:370,kill?.45:.14,.052)}
function shoot(a,b){burst(a,b);a.cd=rate[a.k]*(a.perks&2?.5:1);if(!b.obj||protectedBase(b))return;b.h-=damage[a.k]*(a===controlled||drivers.has(a)?1.55:1)*(a.k==0&&b.k==1?.7:1)
if(b.h<=0){burst(b,b,true);scene.remove(b.obj,b.sel);if(b===controlled)view(0);if(b.k===4)arena?defeat(b.t):finish(b.t)}}
function move(a,x,z,d){if(a.perks&4)d*=1.6;let l=Math.hypot(x,z)||1;a.x=clamp(a.x+x*d/l,6-mx,mx-6);a.z=clamp(a.z+z*d/l,4-mz,mz-4)}
function aimAt(a,b){return Math.atan2(a.x-b.x,a.z-b.z)}
function orders(dest,target=null){if(arena&&arena.teams.length===1)return say('Waiting for the first rival');if(guest()){send({ids:selected.map(u=>u.id),p:P(dest.x,dest.z),target:target?.id});say('Order sent',true);return}active=true;if(!selected.length)return say('Select a soldier or tank first')
let n=Math.ceil(Math.sqrt(selected.length))
selected.forEach((u,i)=>{u.dest=P(dest.x+(i%n-(n-1)/2)*4.4,dest.z+Math.floor(i/n)*4);u.order=target;u.retreat=false})
marker.position.set(dest.x,.14,dest.z);say(target?'Attack confirmed':'Moving '+selected.length+' units',true)}
function strategy(){let force=army(),left=0,right=0,tanks=force.filter(u=>u.k==1).length
for(let u of units)if(!u.t&&u.k!=4){let power=[1,3,0,4,0,0,0,0,0][u.k];if(u.x<0)left+=power;else right+=power}
let s=left<right?-1:1, flank=P(s*29,28),goal=units.find(u=>!u.t&&u.k===5&&u.x*s>0&&balance()<60)||units.find(u=>!u.t&&u.k==2&&u.x*s>0)||bases[0]
wave++;next=elapsed+Math.max(28,48-wave*2)
let n=Math.min(10,4+wave)
for(let i=0;i<n;i++){let k=i<(tanks*2>=force.length?Math.ceil(n*.6):Math.floor(n*.32))?1:0,u=spawn(k,1,s*(13+i*3.2),-46-i%2*5);u.dest=P(flank.x+i%3*3,flank.z-i%2*4);u.raid=goal}
$('report').textContent='AI  /  Flanking from the '+(s>0?'east':'west')+' toward the '+(goal.k===5?'generator':goal.k==2?'refinery':'base')+'.';say('Radar • '+n+' enemies inbound')}
const rewards=['ARMOR','RAPID FIRE','TURBO'],colorsLoot=['#5bffff','#ffad43','#bc92ff']
let loot=[[-9,24],[0,30],[9,24]].map(([x,z],i)=>({x,z,i,open:62.85+i*.72,owner:0})),lastPickup=null
function supplyTick(){
let cycle=Math.floor(elapsed/120)*120
if(loot[0].open<cycle)for(let a of loot){a.open=cycle+62.85+a.i*.72;a.owner=0;a.enemy=0}
if(elapsed-cycle<54)return
for(let item of loot){
if(item.owner)continue
let winner=null,dist=2.85
for(let u of units)if(u.k<2&&u.h>0){
let d=D(item,u)
if(elapsed>=item.open&&d<dist){winner=u;dist=d}
if(!arena&&u.t&&!u.frontierGuard&&!u.retreat&&!u.collect&&!u.perks&&d<80&&elapsed-cycle<85&&!units.some(v=>v.collect===item.i+1)){u.collect=item.i+1;u.savedTarget=u.order||u.raid||bases[0];u.raid=u.order=null;u.dest=P(item.x,item.z)}
}
if(winner){
item.owner=winner.id;item.enemy=winner.t
winner.perks=(winner.perks||0)|(1<<item.i)
if(!item.i)winner.h=Math.min(winner.h+hp[winner.k],2*hp[winner.k])
lastPickup={id:winner.id,enemy:winner.t,i:item.i,at:elapsed}
}}
for(let u of units)if(u.collect&&(loot[u.collect-1].owner||elapsed-cycle>=85||u.retreat)){
u.collect=0;if(!u.retreat){u.dest=null;u.order=u.savedTarget?.h>0?u.savedTarget:bases[0]}}
}
const gridLoad=[0,0,15,20,0,-60,10,20,0,0]
let radarUntil=-1,radarReady=0,jobs=[],rally=P(0,35),deliveries=0,grid=0,maintenance=-1,groups={},selectionBox=null
function balance(team=side){return 30-units.reduce((v,u)=>v+(u.t===team&&u.h>0?gridLoad[u.k]:0),0)}
const producer=k=>units.find(u=>u.t===side&&u.h>0&&u.k===(k?7:6))
function canPlace(k,p){return p&&Number.isFinite(p.z)&&Number.isFinite(p.x)&&(arena?D(p,faction(side))<30:(side&&campaignRace()?-p.z:p.z)>=6&&(side&&campaignRace()?-p.z:p.z)<=70&&Math.abs(p.x)<49)&&D(p,P(0,20))>radius[k]+5&&!units.some(u=>u.h>0&&D(u,p)<radius[u.k]+radius[k]+.6)}
function localAction(c){
if(arena&&faction(side).dead)return "HQ destroyed"
let {op,k,p,id}=c,u=units.find(v=>v.id===id&&v.t===side&&v.h>0)
if(op==='deal')return deal(c)
if(op==='outpost')return buildOutpost(c.site)
if(op==='scan'){if(elapsed<radarReady||balance()<0)return 'Radar unavailable';radarUntil=elapsed+8;radarReady=elapsed+45;return}
if(op==='stop'&&Array.isArray(c.ids)){for(let a of army())if(c.ids.includes(a.id)){a.dest=a.order=null}return}
if(op==='cancel'){let training={cash,jobs};FrostlineTraining.refundLast(training,cost);cash=training.cash;return}
if(op==='rally'&&p&&Number.isFinite(p.x)&&Number.isFinite(p.z)){rally=P(clamp(p.x,9-mx,mx-9),clamp(p.z,8-mz,mz-8));return}
if(op==='repair'&&u&&u.k>=2&&u.k!==8){
if(u.h>=hp[u.k])return 'Already at full health'
if(cash<1)return 'Insufficient funds'
let fix=Math.min(hp[u.k]-u.h,Math.floor(cash)*3);cash-=Math.ceil(fix/3);u.h+=fix;return}
if(op==='sell'&&u&&[2,3,5,6,7].includes(u.k)){
cash+=Math.floor(cost[u.k]*.5*u.h/hp[u.k]);u.h=0;scene.remove(u.obj,u.sel);return}
if(op!=='buy'||![0,1,2,3,5,6,7].includes(k))return 'Invalid target'
if(k<2){
let training={cash,jobs},error=FrostlineTraining.enqueue(training,k,{cost,names,producer})
cash=training.cash;return error
}
if(cash<cost[k])return 'Insufficient funds'
if(!canPlace(k,p))return arena?'Build within 30 m of your HQ':'Choose clear ground in the south'
let b=spawn(k,side,p.x,p.z);if(k===2)makeTruck(b)
cash-=cost[k]
}
function issue(c,msg){
if(arena&&arena.teams.length===1)return say("Waiting for the first rival")
active=true
if(guest()){send(c);say('Request sent');return}
let error=localAction(c);say(error||msg);return !error}
function makeTruck(b){
let u=spawn(8,side,b.x+(arena?(faction(side).mine.x>b.x?6:-6):b.x<0?-6:6),b.z+(side&&!arena?3:-3));u.home=b.id;u.load=0;u.mining=0;b.rebuild=0;return u}
function exitPoint(b,k){
let best=null,score=Infinity
for(let d of [7.6,11,15,20])for(let i=0;i<24;i++){
let a=i*Math.PI/12,p=P(b.x+d*sin(a),b.z-d*cos(a))
if(Math.abs(p.x)>mx-8||Math.abs(p.z)>mz-7||units.some(u=>D(p,u)<radius[k]+radius[u.k]+.2))continue
let value=D(p,rally)+d*1.35
for(let u of units)if(u.k>=2&&u.k!==8){
let dx=rally.x-p.x,dz=rally.z-p.z,t=clamp(((u.x-p.x)*dx+(u.z-p.z)*dz)/(dx*dx+dz*dz||1),0,1)
if(D(u,P(p.x+t*dx,p.z+t*dz))<radius[u.k]+radius[k])value+=14}
if(value<score){best=p;score=value}}
return best||P(b.x,b.z-7.5)}
function baseTick(dt){
cash+=dt*2;grid=balance()
for(let b of units)if(b.t===side&&b.k===2&&b.h>0){
let u=units.find(a=>a.k===8&&a.home===b.id&&a.h>0)
if(!u){b.rebuild=(b.rebuild||0)+dt;if(b.rebuild>=18)makeTruck(b);continue}
let target=u.load?b:arena?faction(side).mine:P(b.x<0?-24:24,side? -42:42)
if(D(u,target)>(u.load?6.7:1.6)){
u.heading=aimAt(u,target);move(u,target.x-u.x,target.z-u.z,dt*4.5)
}else if(u.load){cash+=u.load;deliveries++;u.load=0;u.mining=0}
else{u.mining+=dt*(grid<0?.45:1);if(u.mining>=5)u.load=65}
}
for(let u of units)if(u.k===8&&!units.some(b=>b.id===u.home&&b.h>0)){u.h=0;scene.remove(u.obj,u.sel)}
let ready=FrostlineTraining.advance(jobs,{dt,grid,producer})
if(ready){
let {kind,building}=ready,p=exitPoint(building,kind),u=spawn(kind,side,p.x,p.z);u.dest=P(rally.x+rand()*5-2.5,rally.z+rand()*4-2)
if(side===1&&campaignRace()){(rivalPortfolio.paidTrainedIds??=[]).push(u.id);rivalPortfolio.reinforcements=(rivalPortfolio.reinforcements??0)+1}
say(names[kind]+' ready')}
}
function detected(u){return arena?.teams[seat].dead||elapsed<radarUntil||!u.t||u.k===4||units.some(a=>!a.t&&a.h>0&&D(a,u)<(a.k===4&&grid>=0?45:a.k===8?14:a.k===0?32:28))}
// The host owns the campaign. Each secured site unlocks one new lead.
const freshRivalPlan=()=>({seed:Math.floor(Math.random()*0x100000000),site:-1,until:0,kind:'contest',crate:-1,flank:1})
let rivalPlan=freshRivalPlan()
let frontier=(portfolioOptIn?[['FjordOps',-30.25,-6.5],['DockIQ',-2,-2.5],['PolarGrid',26.25,1.5]]:[['FjordOps',13,28],['DockIQ',-19,9],['PolarGrid',17,-17]]).map(([name,x,z],i)=>({name,x,z,i,seen:false,plan:'',funded:false,work:0,done:false}))
const dealPrice=a=>a.i===1?80:120
const dealTime=a=>a.i===1?8:18
let campaignEndReason=''
let rivalPortfolio=portfolioOptIn?{cash:cash-cost[3],leanStart:true,frontier:frontier.map(a=>({...a})),rally:P(6,-44),jobs:[],deliveries:0,
 radarReady:0,radarUntil:-1,grid:0,runnerIds:[],guardIds:[],paidTrainedIds:[],buildLog:[],reinforcements:0,assaults:0,lastAssault:-1}:null
function asCampaignRival(fn){
 const player=saveBase(),oldSide=side
 side=1;loadBase(rivalPortfolio)
 try{return fn()}finally{Object.assign(rivalPortfolio,saveBase());side=oldSide;loadBase(player)}
}
const campaignRace=()=>!arena&&!!rivalPortfolio
const ringCrew=a=>a.i===1&&campaignRace()?2:1
const outpostIn=a=>units.find(u=>u.k===9&&u.h>0&&D(u,a)<8)
function controlsRing(a,t=side,useOutpost=true){
 // Holding differs from initial occupation: a structure never scouts, funds or advances a pending deal.
 return !army(1-t).some(u=>D(u,a)<8)&&
   (army(t).some(u=>D(u,a)<8)||(useOutpost&&a.done&&outpostIn(a)?.t===t))
}
function outpostPlacement(a){
 // Only the outpost action bypasses normal HQ construction bounds. It picks a
 // clear footprint fully inside the one completed ring; all other builds keep canPlace().
 const p=[P(a.x,a.z)]
 for(const r of [3.7,5.4])for(let i=0;i<8;i++){const t=i*Math.PI/4;p.push(P(a.x+r*cos(t),a.z+r*sin(t)))}
 return p.find(q=>D(q,a)+radius[9]<8&&Math.abs(q.x)+radius[9]<mx&&Math.abs(q.z)+radius[9]<mz&&
  !units.some(u=>u.h>0&&D(u,q)<radius[u.k]+radius[9]+.6))
}
function buildOutpost(id){
 if(!campaignRace())return 'Outposts require the new campaign'
 const a=frontier.find(q=>q.i===id&&q.done)
 if(!a||!controlsRing(a,side,false))return 'Complete and guard an uncontested ring first'
 if(outpostIn(a))return 'This ring already has an outpost'
 if(cash<cost[9])return 'Outpost costs '+cost[9]+' credits'
 const p=outpostPlacement(a)
 if(!p)return 'Clear a space inside this ring'
 cash-=cost[9];spawn(9,side,p.x,p.z)
}
function portfolioWin(){
 if(campaignRace()&&rivalPortfolio.leanStart)return
 if(!frontier.every(a=>a.done))return
 if(campaignRace()&&!frontier.every(a=>controlsRing(a)))return
 campaignEndReason=side?'rival-portfolio':'player-portfolio'
 finish(Number(side===0))
}
function guardRivalDeals(){
 const guards=rivalPortfolio.guardIds??=[]
 const ready=army().filter(u=>!u.retreat&&!u.collect)
 for(const a of frontier.filter(x=>x.done)){
  const outpost=outpostIn(a)
  if(outpost?.t===side&&controlsRing(a,side)){
   guards[a.i]=null
   continue
  }
  let guard=ready.find(u=>u.id===guards[a.i])
  if(!guard){
   const unclaimed=ready.filter(u=>!guards.includes(u.id)&&!u.frontierGuard&&!u.raid&&!u.order)
   // Keep one of the troops that actually completed the ring where possible.
   guard=unclaimed.filter(u=>D(u,a)<8).sort((u,v)=>D(u,a)-D(v,a))[0]||
     unclaimed.sort((u,v)=>D(u,a)-D(v,a))[0]
   guards[a.i]=guard?.id??null
  }
  if(guard){
   const index=rivalPortfolio.runnerIds.indexOf(guard.id)
   if(index!==-1)rivalPortfolio.runnerIds.splice(index,1)
   if(!guard.order&&D(guard,a)>1.5)guard.dest=P(a.x,a.z)
   // Rival buys through the same public action and retains room for the next deal.
   if(!outpost&&cash>=cost[9]+120&&!buildOutpost(a.i))guards[a.i]=null
  }
 }
}
function rivalPortfolioNotice(){
 if(arena||!rivalPortfolio)return ''
 const portfolio=rivalPortfolio.frontier,done=portfolio.filter(a=>a.done).length
 const a=portfolio.find(a=>!a.done),held=portfolio.filter(a=>a.done&&controlsRing(a,1)).length
 if(!a)return 'Rival portfolio completed • '+held+'/3 held'
 if(!a.funded)return 'Rival '+done+'/3 completed · '+held+' held • '+(rivalPortfolio.runnerIds.length?'scouting':'preparing')
 const left=Math.max(0,Math.ceil(dealTime(a)-a.work))
 const state=army(0).some(u=>D(u,a)<8)||army(1).filter(u=>D(u,a)<8).length<ringCrew(a)?'paused':left+'s'
 return 'Rival '+done+'/3 completed · '+held+' held • '+a.name+(a.plan?' ('+a.plan+')':' integration')+' • '+state
}
function rivalPaidArmy(){
 const hold=120, log=rivalPortfolio.buildLog??=[]
 const hq=bases[1]
 const buy=k=>{
  if(cash<cost[k]+hold)return false
  let p
  if(k>=2){
   const slots=[]
   for(const r of [11,16,22,26])for(let i=0;i<16;i++){
    const a=i*Math.PI/8
    slots.push(P(hq.x+r*cos(a),hq.z+r*sin(a)))
   }
   const rear=P(hq.x+5,hq.z-12)
   p=slots.filter(p=>canPlace(k,p)).sort((a,b)=>D(a,rear)-D(b,rear))[0]
   if(!p)return false
  }
  if(localAction({op:'buy',k,p}))return false
  log.push([k,cost[k],Math.round(elapsed)]);if(log.length>80)log.shift()
  return true
 }
 const has=k=>units.some(u=>u.t===side&&u.h>0&&u.k===k)
 if(!has(2))buy(2)
 else if(!has(5)&&(balance()<10||rivalPortfolio.leanStart&&!producer(1)&&balance()<gridLoad[7]))buy(5)
 else if(!producer(0)&&elapsed<110&&balance()>=gridLoad[6])buy(6)
 else if(!producer(1)&&balance()>=gridLoad[7])buy(7)
 else if(jobs.length<2&&army().length+jobs.length<18){
  if(producer(1))buy(1)
  else if(producer(0)&&army().length<10)buy(0)
 }
 if(elapsed<80||elapsed-(rivalPortfolio.lastAssault??-1)<33)return
 const paid=rivalPortfolio.paidTrainedIds=(rivalPortfolio.paidTrainedIds??[]).filter(id=>army().some(u=>u.id===id))
 const excluded=[...rivalPortfolio.runnerIds,...(rivalPortfolio.guardIds??[])]
 const squad=army().filter(u=>!excluded.includes(u.id)&&!u.frontierGuard&&!u.retreat&&!u.collect&&!u.order)
 const trained=squad.filter(u=>paid.includes(u.id))
 if(trained.length<2||squad.length<4||!bases[0]?.h)return
 // Preserve at least one reserve and only raid with a genuinely reinforced force.
 const old=selected
 selected=[...trained,...squad.filter(u=>!paid.includes(u.id))].slice(0,Math.min(5,squad.length-1))
 rivalPortfolio.lastAssaultPaid=selected.filter(u=>paid.includes(u.id)).length
 orders(bases[0],bases[0])
 selected=old
 rivalPortfolio.assaults=(rivalPortfolio.assaults??0)+1
 rivalPortfolio.lastAssault=elapsed
}
const leaguePolicy=Object.freeze({"id":"g3-0","reserve":110,"turretLine":13,"repair":0.45,"turrets":1,"refineries":3,"econUntil":75,"infantry":0,"attackAt":49,"minAttack":8,"deals":true,"markets":false,"outpost":true,"adapt":false,"edge":2,"flank":0,"focus":false,"harass":true})
function runLeaguePolicy(c,t){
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

function rivalDecisionInterval(level){
 return level==='beginner'?4:level==='intermediate'?2:1;
}
function tickRivalPortfolio(dt){
 if(!rivalPortfolio||arena||ended)return
 if(rivalPortfolio.leanStart){
  const rivalDecisionGap=rivalDecisionInterval(role?'advanced':rivalPortfolio.difficulty);
  const decision=Math.floor((elapsed+1e-8)/rivalDecisionGap)>Math.floor((elapsed-dt+1e-8)/rivalDecisionGap);
  asCampaignRival(()=>{if(decision)runLeaguePolicy(leaguePolicy,1);baseTick(dt);advanceFrontier(dt)});
  return
 }
 const before=rivalPortfolio.frontier.filter(a=>a.done).length
 const announced=rivalPortfolio.frontier.find(a=>!a.done)?.funded
 const decision=Math.floor(elapsed-dt)<Math.floor(elapsed)
 asCampaignRival(()=>{
  // Existing campaign economy rules: same starting budget, passive rate and earned truck receipts.
  baseTick(dt)
  const a=frontier.find(x=>!x.done)
  if(decision&&elapsed>=20)guardRivalDeals()
  if(decision&&a&&elapsed>=20){
   const ready=army().filter(u=>!u.retreat&&!u.collect&&!rivalPortfolio.guardIds.includes(u.id))
   const keep=ready.filter(u=>rivalPortfolio.runnerIds.includes(u.id))
   const available=ready.filter(u=>!rivalPortfolio.runnerIds.includes(u.id)&&!u.frontierGuard&&!u.raid&&!u.order)
     .sort((u,v)=>D(u,a)-D(v,a))
   const crew=[...keep,...available].slice(0,ringCrew(a))
   rivalPortfolio.runnerIds=crew.map(u=>u.id)
   for(const [i,u] of crew.entries())if(!u.order){
    // Approach DockIQ from the edge away from visible blue pressure, then
    // spread inside the ring so a single scout never counts as two.
    const threat=a.i===1&&army(0).find(v=>D(v,u)<(u.k===0?32:28)&&D(v,a)<13)
    const hold=P(a.x+(ringCrew(a)>1?(i?2:-2):0),a.z)
    const goal=threat&&D(u,a)>10?P(hold.x+(threat.x>=a.x?-4:4),hold.z):hold
    if(D(u,goal)>1.5)u.dest=goal
   }
   // Plan choice uses rival-owned units only. A thin force values a real tank.
   if(a.i!==1&&!a.plan)deal({site:a.i,plan:army().filter(v=>v.k===1).length<3?'Product':'Markets'})
   if(!a.funded)deal({site:a.i,plan:'fund'})
  }
  if(decision&&elapsed>=20&&Math.round(elapsed)%3===0)rivalPaidArmy()
  advanceFrontier(dt)
 })
 const after=rivalPortfolio.frontier.filter(a=>a.done).length
 if(ended)return
 if(after>before)say('Rival completed '+rivalPortfolio.frontier[after-1].name)
 else if(!announced&&rivalPortfolio.frontier.find(a=>!a.done)?.funded)say(rivalPortfolioNotice())
}
function siteStatus(a){
 let near=u=>D(u,a)<8
 return units.some(u=>u.t!==side&&u.k<2&&u.h>0&&near(u))?'Contested':army().filter(near).length>=ringCrew(a)?'Secure':'Unoccupied'
}
function deal(c){
 let a=frontier.find(x=>!x.done)
 if(!a||a.i!==c.site||!a.seen||siteStatus(a)!=='Secure')return 'Secure the active site first'
 if(!a.plan&&a.i!==1&&['Markets','Product'].includes(c.plan)){a.plan=c.plan;return}
 if(a.funded||c.plan!=='fund'||(!a.plan&&a.i!==1))return 'Check the current objective'
 let price=dealPrice(a)
 if(cash<price)return 'Insufficient funds • Build a refinery'
 cash-=price;a.funded=true
}
function advanceFrontier(dt){
 let a=frontier.find(x=>!x.done)
 for(let b of frontier)if(b.done&&(!campaignRace()||controlsRing(b)))cash+=dt*(b.plan==='Markets'?5:2)
 if(!a){if(campaignRace())portfolioWin();return}
 if(elapsed<radarUntil||army().some(u=>D(u,a)<23))a.seen=true
 if(!a.funded||siteStatus(a)!=='Secure')return
 a.work+=dt
 if(a.work<dealTime(a))return
 a.done=true
 if(a.plan==='Product')spawn(1,side,a.x+4,a.z+2)
 if(a.i===1)cash+=160
 if(a.i===2){if(arena){cash+=360;say('Portfolio complete • +360 credits')}else portfolioWin();return}
 say(a.i===1?'DockIQ integrated • +160 credits':a.name+' scaled • '+(a.plan==='Product'?'Tank deployed':'Income +5/s'))
}
// Campaign sites, a funded deal, and the delivery are public. Other sightings
// come from the rival's own units, never the player's money, orders or radar.
function chooseRivalPlan(site,nextSite,visible,guards){
 let nearby=visible.filter(u=>D(u,site)<15).length
 let cycle=Math.floor(elapsed/120)*120
 let scout=guards.find(u=>u.frontierGuard===2&&!u.retreat&&!u.perks)
 let crate=scout&&loot.find(a=>!a.owner&&elapsed-cycle>=54&&elapsed<a.open+5
   &&D(scout,a)/speed[scout.k]/.76<Math.max(3,a.open+4-elapsed))
 let candidates=[{kind:'contest',score:Math.max(1,8-nearby*2)}]
 if(nextSite&&guards.length>1)candidates.push({kind:'leapfrog',score:1+nearby*2})
 if(crate)candidates.push({kind:'supply',score:5,crate:crate.i})
 // Stable tie-breaks and opposite-side routes vary between new worlds.
 let roll=(Math.imul(rivalPlan.seed^((site.i+1)*97+Math.floor(elapsed/12)),1664525)+1013904223)>>>0
 let best=Math.max(...candidates.map(p=>p.score)),ties=candidates.filter(p=>p.score===best)
 let chosen=ties[roll%ties.length]
 return {seed:rivalPlan.seed,site:site.i,until:elapsed+9,kind:chosen.kind,crate:chosen.crate??-1,flank:rivalPlan.site===site.i&&rivalPlan.kind===chosen.kind?rivalPlan.flank:roll&2?1:-1}
}
function contestFrontier(){
 let site=frontier.find(a=>!a.done)
 if(!site||elapsed<12)return
 let completed=site.i, enemies=army(1), guards=enemies.filter(u=>u.frontierGuard)
 let watchers=units.filter(u=>u.t===1&&u.h>0&&u.k!==9)
 let visible=army(0).filter(u=>watchers.some(v=>D(u,v)<(v.k===4?45:v.k===0?32:v.k===8?14:28)))
 if(!completed&&!guards.length&&!site.funded&&!visible.some(u=>D(u,site)<10))return
 let limit=completed?2:1, changed=false
 site.patrolSent??=guards.length
 while(site.patrolSent<limit){
  let candidate=null
  for(let u of enemies)if(!rivalPortfolio?.runnerIds?.includes(u.id)&&!rivalPortfolio?.guardIds?.includes(u.id)&&!u.frontierGuard&&!u.retreat&&!u.collect&&!u.raid&&!u.order&&!u.dest&&(!candidate||D(u,site)<D(candidate,site)))candidate=u
  if(!candidate)break
  candidate.frontierGuard=guards.some(u=>u.frontierGuard===1)?2:1
  guards.push(candidate)
  site.patrolSent++
  changed=true
 }
 let nextSite=frontier[site.i+1]

 // Keep the normal commitment unless a publicly funded deal is about to
 // close and only the diverted scout can get back in time.
 const remaining=(site.i===1?8:18)-site.work;
 const committed=rivalPlan.site===site.i&&rivalPlan.until>elapsed&&rivalPlan.kind!=='contest';
 const primary=guards.find(u=>u.frontierGuard===1&&u.k<2&&!u.retreat&&!u.collect);
 const scout=guards.find(u=>u.frontierGuard===2&&u.k<2&&!u.retreat&&!u.collect);
 const eta=u=>Math.max(0,D(u,site)-7.2)/(speed[u.k]*.76*(u.perks&4?1.6:1));
 const imminent=committed&&site.funded&&remaining>0&&remaining<=3.5&&primary&&scout&&
   eta(primary)>=remaining&&eta(scout)+.35<remaining;
 if(imminent){
  rivalPlan={...rivalPlan,kind:'contest',crate:-1,until:elapsed+9};
  if(site.seen)say('Rival scouts regrouping at '+site.name);
 } else if(rivalPlan.site!==site.i||elapsed>=rivalPlan.until||rivalPlan.kind==='supply'&&loot[rivalPlan.crate]?.owner){
  let before=rivalPlan.kind
  rivalPlan=chooseRivalPlan(site,nextSite,visible,guards)
  if(guards.length&&before!==rivalPlan.kind&&site.seen)
   say(rivalPlan.kind==='leapfrog'?'Rival splitting its patrol':rivalPlan.kind==='supply'?'Rival heading for the delivery':'Rival focusing on '+site.name)
  else if(changed&&site.seen)say('Rival scouts moving toward '+site.name)
 }else if(changed&&site.seen)say('Rival scouts moving toward '+site.name)
 for(let u of guards)if(!u.retreat&&!u.collect){
  let target=site
  if(u.frontierGuard===2){
   if(rivalPlan.kind==='leapfrog'&&nextSite)target=nextSite
   if(rivalPlan.kind==='supply')target=loot[rivalPlan.crate]||site
  }
  let offset=target===loot[rivalPlan.crate]?0:rivalPlan.flank*(u.frontierGuard===1?-2.2:2.2)
  let hold=P(target.x+offset,target.z-(offset?1.2:0))
  if(u.order||u.raid||u.dest&&D(u.dest,hold)>.01||!u.dest&&D(u,hold)>1){
   u.order=u.raid=null;u.dest=hold
  }
 }
}
function tick(dt){
if(!guest()){remoteTick(dt);elapsed+=dt;supplyTick();if(arena)battleTick(dt);else{advanceFrontier(dt);tickRivalPortfolio(dt)}if(ended)return
if(elapsed>msgEnd){$('tag').hidden=true;marker.visible=false}else marker.visible=true
if(!arena){baseTick(dt)
if(!campaignRace()&&elapsed>=next)strategy()
if(!rivalPortfolio?.leanStart&&Math.floor(elapsed-dt)<Math.floor(elapsed))contestFrontier()
if(campaignRace())$('report').textContent='RIVAL CAMPAIGN • Reinforcements are paid.'
else if(!wave)$('report').textContent='AI  /  First attack in '+Math.ceil(next-elapsed)+' s. Build defenses.'
else if(next-elapsed<12)$('report').textContent='AI  /  Next wave in '+Math.ceil(next-elapsed)+' s.'
}}
let dx=(+!!keys.d)-(+!!keys.a)+joy.x,dz=(+!!keys.s)-(+!!keys.w)+joy.z
if(!mode){focus.x=clamp(focus.x+dx*dt*zoom*.65,5-mx,mx-5);focus.z=clamp(focus.z+dz*dt*zoom*.65,2-mz,mz-2)}
else{
yaw+=dt*1.7*((+!!keys.arrowleft)-(+!!keys.arrowright));pitch=clamp(pitch+dt*((+!!keys.arrowup)-(+!!keys.arrowdown)),-1,1)
if((!guest()||mode===2)&&(dx||dz))move(eye,dx*cos(yaw)+dz*sin(yaw),dz*cos(yaw)-dx*sin(yaw),Math.min(1,Math.hypot(dx,dz))*dt*(mode==2?10:speed[eye.k]))
if(mode==2)for(let u of units)if(u.k>=2&&D(u,eye)<radius[u.k]+1)move(eye,eye.x-u.x||.001,eye.z-u.z,radius[u.k]+1-D(u,eye));if(mode==1){eye.heading=yaw;if(!guest()&&(fire||keys[' '])&&eye.cd<=0){let best=null,min=range[eye.k]*1.65
for(let b of units)if(b.t&&b.h>0&&detected(b)){let d=D(eye,b),v=Math.cos(aimAt(eye,b)-yaw)
if(d<min&&v>0&&Math.sqrt(Math.max(0,1-v*v))*d<radius[b.k]+.65&&Math.abs(cam.position.y+Math.tan(pitch)*d-(b.k>=2?2:1.4))<(b.k>=2?3:1.65)){best=b;min=d}}
shoot(eye,best||P(eye.x-sin(yaw)*min,eye.z-cos(yaw)*min))}}}
if(guest()){interpolate(dt);return}
const campaignPower=arena?null:[balance(0),balance(1)]
for(let a of units){
if(a.h<=0||ended)continue;a.cd-=dt
if(a!==controlled&&!drivers.has(a)&&range[a.k]&&(a.k!==3||((arena?arena.teams[a.t].grid:campaignPower[a.t])>=0))){
let best=null,score=Infinity
for(let b of units)if(b.t!==a.t&&b.h>0&&!protectedBase(b)){let d=D(a,b);if(d>range[a.k])continue
let q=d*.5+b.h/hp[b.k]*6+(b.k==2?4:b.k===8||b.k===5?-3:0)-(a.k===1&&b.k===1?4:0)-(b===a.order?50:0)
if(q<score){score=q;best=b}}
if(a.order?.h<=0){a.order=null;a.dest=null}
if(a.k<2){
if(a.raid&&a.dest&&D(a,a.dest)<3){a.dest=null;a.order=a.raid.h>0?a.raid:bases[0];a.raid=null}
if(!arena&&a.t&&a.h<hp[a.k]*.23&&!a.retreat){a.retreat=true;a.dest=P(3,-48);a.order=null;a.raid=null}
if(a.retreat&&a.z<-41){a.h+=dt*8;if(a.h>hp[a.k]*.85){a.retreat=false;a.order=bases[0]}}
let dest=a.order||a.dest
if(dest&&D(a,dest)>1&&(!best||a.frontierGuard||a.collect||a.retreat||((arena||!a.t)&&!a.order))){a.heading=aimAt(a,dest);move(a,dest.x-a.x,dest.z-a.z,dt*speed[a.k]*(a.t&&!arena?.76:1))}
else if(a.dest&&!a.raid&&D(a,a.dest)<1)a.dest=null
}
if(best){if(a.k<2||a.k==3)a.heading=aimAt(a,best);if(a.cd<=0)shoot(a,best)}}
if(a.k<2)for(let b of units)if(a!==b){let d=D(a,b),gap=radius[a.k]+radius[b.k];if(d<gap)move(a,a.x-b.x||.001,a.z-b.z,(gap-d)*(b.k>=2?1:.4))}
a.obj.position.set(a.x,0,a.z);a.obj.rotation.y=a.heading;a.sel.position.set(a.x,.1,a.z);a.sel.visible=!mode&&selected.includes(a)
}
units=units.filter(u=>u.h>0);selected=selected.filter(u=>u.h>0)
for(let e of effects){e.life-=dt;e.l.material.opacity=Math.min(1,e.life*7);if(e.kill)e.l.scale.setScalar(1+(.46-e.life)*6);if(e.life<=0){scene.remove(e.l);e.l.geometry.dispose();e.l.material.dispose()}}
effects=effects.filter(e=>e.life>0)
}
let paths=['M8 16Q8 3 19 3T31 16L35 18V21H4V18ZM9 23H30V28L22 32H16L9 28Z','M2 21H36L33 29H6ZM5 19L10 13H14V8H25L28 12H40V15H29L32 19Z','M1 29V11L12 17V10L24 17L26 3H33L36 29ZM6 21V25H10V21ZM15 21V25H19V21Z','M8 29L12 16H27L31 29ZM9 14V6H26V9H40V12H26V14Z']
paths.push('','M22 1L7 19H17L14 33L33 12H23Z','M4 13L20 3L36 13V31H4ZM17 14V19H12V24H17V29H23V24H28V19H23V14Z','M1 30V6H38V30H32V13H7V30ZM12 19H27V23H12ZM12 26H27V30H12Z')
let page=0,buttons=[]
function panel(tab){
page=tab;$('build').replaceChildren();buttons=[]
let list=tab===0?[0,1,2,3,'Base ›']:tab===1?[5,6,7,'Tools ›','‹ Army']:['Repair','Sell','Rally','Stop','‹ Army']
for(let k of list){
let b=document.createElement('button');$('build').append(b)
if(typeof k==='number'){
buttons.push([k,b]);b.innerHTML='<svg viewBox="0 0 40 34"><path fill-rule="evenodd" d="'+paths[k]+'"/></svg>'+names[k]+'<small>◆ '+cost[k]+'</small>'
b.onclick=()=>{active=true;maintenance=-1;placing=-1;if(k<2)return issue({op:'buy',k},names[k]+' queued')
placing=k;say('Place '+names[k].toLowerCase()+' on clear ground')}
}else{
b.textContent=k;b.className='action';b.onclick=()=>{placing=maintenance=-1
if(k==='Base ›')return panel(1)
if(k==='Tools ›')return panel(2)
if(k==='‹ Army')return panel(0)
if(k==='Stop'){issue({op:'stop',ids:selected.map(a=>a.id)},'Holding position');return}
maintenance=k.toLowerCase();say(k==='Rally'?'Choose a rally point':k+' • Select a building')}}
}}
panel(0)
function buildAt(p){if(!canPlace(placing,p))return say('Choose clear ground in the south')
let k=placing;placing=-1;issue({op:'buy',k,p:P(p.x,p.z)},names[k]+' built')}
$('queueBtn').onclick=()=>issue({op:'cancel'},'Last order refunded')
$('toolsBtn').onclick=()=>{placing=maintenance=-1;panel(page===2?0:2)}
function rectangle(e){
let left=Math.min(selectionBox.x,e.clientX),right=Math.max(selectionBox.x,e.clientX),top=Math.min(selectionBox.y,e.clientY),bottom=Math.max(selectionBox.y,e.clientY)
Object.assign($('box').style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'})
return army().filter(a=>{let p=screenPoint(a.x,1,a.z);return p&&p.x>=left&&p.x<=right&&p.y>=top&&p.y<=bottom})}
function tacticalHud(){
grid=balance()
$('power').textContent='⚡ '+(grid>=0?'+':'')+grid+(grid<0?' LOW':'')
$('power').style.color=grid<0?'#ff8b67':'#75f4d0'
$('queueBtn').hidden=!jobs.length
if(jobs.length){let j=jobs.find(a=>producer(a.k));$('queueBtn').textContent=(j?names[j.k]+' '+Math.ceil(j.time)+'s':'Build '+names[jobs[0].k?7:6])+' · '+jobs.length+' queued  ×'}
for(let [k,b] of buttons){b.disabled=cash<cost[k];b.classList.toggle('on',k===placing)}
if(!mode&&maintenance!==-1)$('tips').textContent=maintenance==='rally'?'Set rally point • Select all cancels':maintenance==='repair'?'Tap building • 3 HP per credit':'Sell building • up to 50% refund'
if(!mode&&placing>=0)$('tips').textContent='Place '+names[placing]+' • Power '+(-gridLoad[placing])+' ⚡ • Select all cancels'
if(!mode&&grid<0)$('report').textContent='LOW POWER • Turrets offline. Build a generator.'
else if($('report').textContent.startsWith('LOW POWER'))$('report').textContent='Power restored • Defenses online'
if(!mode&&page===1&&placing<0&&maintenance===-1)$('tips').textContent='Generator +60 ⚡ • Barracks −10 • Factory −20'
if(!mode){let p=screenPoint(rally.x,0,rally.z)
if(p){g.fillStyle='#15394a';g.fillRect(p.x,p.y-22,2,22);g.fillStyle='#00b394';g.fillRect(p.x+2,p.y-22,15,10)}}
}
function view(m){if(controlled)controlled.obj.visible=true
controlled=null;maintenance=placing=-1
if(m==1){controlled=selected.find(a=>!locked.has(a.id))||army().find(a=>!locked.has(a.id));if(!controlled)return say('No free units available')
eye=controlled;eye.dest=eye.order=null;yaw=eye.heading;pick([eye])}
if(m==2){eye=P(focus.x,focus.z);yaw=0;for(let u of units)if(D(u,eye)<radius[u.k]+1)eye.z=u.z+radius[u.k]+1}
if(!m&&mode){focus=P(eye.x,eye.z);if(document.pointerLockElement)document.exitPointerLock()}
if(m)zoom=0;else zoom=57;mode=m;pitch=0;fire=false;joy=P(0,0);document.body.className=m?'ground'+(m==1?' fighting':''):'';$('fp').textContent=m?'↑ Overview':'FPV';$('aim').hidden=m!=1;active=true
}
$('fp').onclick=()=>view(mode?0:1);$('walk').onclick=()=>view(2)
$('all').onclick=()=>{maintenance=placing=-1;pick(army());say('All selected',true)};$('attack').onclick=()=>{maintenance=placing=-1;if(!selected.length)pick(army());let target=arena?headquarters().filter(b=>b.t).sort((a,b)=>D(a,focus)-D(b,focus))[0]:bases[1]
if(target)orders(target,target);else say('Waiting for rivals')}
$('plus').onclick=()=>dolly(.68);$('minus').onclick=()=>dolly(1.38);$('home').onclick=()=>{if(arena)return homeView();focus=P(0,47);zoom=57}
$('map').onpointerdown=e=>{let b=e.target.getBoundingClientRect();focus=P((e.clientX-b.left)/b.width*2*mx-mx,(e.clientY-b.top)/b.height*2*mz-mz)}
let ray=new T.Raycaster,plane=new T.Plane(V(0,1,0),0),drag=null
function ground(x,y){ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},cam);return ray.ray.intersectPlane(plane,V())}
function clickAt(e){let p=ground(e.clientX,e.clientY);if(placing>=0)return buildAt(p)
if(!p)return
if(maintenance===-1&&hitLead(e))return
if(maintenance==='rally'){maintenance=-1;issue({op:'rally',p:P(p.x,p.z)},'Rally point set');return}
if(maintenance!==-1){let u=units.find(b=>!b.t&&b.k>=2&&b.k!==8&&D(p,b)<radius[b.k]+1.5)
if(!u)return say('Choose a friendly building')
let op=maintenance;maintenance=-1;issue({op,id:u.id},op==='sell'?'Building sold':'Repairs applied');return}
for(let [i,a] of loot.entries())if(!a.owner&&elapsed>=a.open-1.24){let q=screenPoint(a.x,2,a.z);if(D(p,a)<2.5||q&&Math.abs(q.x-e.clientX)<42&&Math.abs(q.y-14-e.clientY)<35){
let old=selected;selected=old.filter(u=>!locked.has(u.id)).sort((u,v)=>D(u,a)-D(v,a)).slice(0,1);orders(P(a.x,a.z));selected=old;return}}
let b=null,min=Infinity
for(let u of units){if(!detected(u))continue;let d=D(u,p),s=V(u.x,u.k>=2?2:1,u.z).project(cam),px=Math.hypot((s.x+1)*innerWidth/2-e.clientX,(1-s.y)*innerHeight/2-e.clientY)
if((px<22||d<radius[u.k]+.7)&&px<min){min=px;b=u}}
if(b&&!b.t){if(b.k>=2)return say(names[b.k]+' • '+Math.ceil(b.h)+' / '+hp[b.k]+(b.k===2?' • 65 per shipment':b.k===8?' • '+(b.load?'Returning':b.mining?'Mining':'Outbound'):''));pick(e.shiftKey?selected.includes(b)?selected.filter(a=>a!==b):[...selected,b]:[b]);say(names[b.k]+' selected');return}
orders(b||p,b)}
screenEl.oncontextmenu=e=>e.preventDefault()
screenEl.onwheel=e=>{e.preventDefault();dolly(Math.exp(clamp(e.deltaY*.0025,-.5,.5)))}
screenEl.onpointerdown=e=>{active=true;if(!mode&&e.shiftKey){selectionBox={x:e.clientX,y:e.clientY};screenEl.setPointerCapture(e.pointerId);$('box').hidden=false;rectangle(e);return}screenEl.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};if(mode==1&&e.pointerType=='mouse'&&e.button==0)fire=trigger=true}
function look(x,y){yaw-=x*.004;pitch=clamp(pitch-y*.004,-1,1)}
document.onmousemove=e=>{if(document.pointerLockElement&&mode)look(e.movementX,e.movementY)}
screenEl.onpointermove=e=>{if(selectionBox){rectangle(e);return}if(!drag||drag.id!=e.pointerId||document.pointerLockElement)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<5)return;drag.moved=true
if(mode)look(dx,dy);else{let p=ground(drag.x,drag.y),q=ground(e.clientX,e.clientY);focus.x=clamp(focus.x+p.x-q.x,5-mx,mx-5);focus.z=clamp(focus.z+p.z-q.z,2-mz,mz-2)}
drag.x=e.clientX;drag.y=e.clientY}
screenEl.onpointerup=e=>{if(selectionBox){let group=rectangle(e);if(Math.hypot(e.clientX-selectionBox.x,e.clientY-selectionBox.y)<6)clickAt(e);else if(group.length)pick(group);selectionBox=null;$('box').hidden=true;return}if(!pinching&&!mode&&drag&&!drag.moved)clickAt(e);drag=null;fire=false}
screenEl.onpointercancel=()=>{selectionBox=null;$('box').hidden=true;drag=null;fire=false}
$('shoot').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);fire=trigger=true};$('shoot').onpointerup=$('shoot').onpointercancel=()=>fire=false
$('stick').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);stickMove(e)}
function stickMove(e){let b=$('stick').getBoundingClientRect();joy=P((e.clientX-b.left-43)/34,(e.clientY-b.top-43)/34)}
$('stick').onpointermove=e=>{if(e.buttons)stickMove(e)};$('stick').onpointerup=$('stick').onpointercancel=()=>joy=P(0,0)
onkeydown=e=>{if($('lobby').open||$('brief').open||$('opening').open)return;let k=e.key.toLowerCase();if(e.repeat)return;if(k=='p'&&!ended)return paused?resumeGame():pauseGame();if(paused)return;keys[k]=true;if(k=='f')view(mode?0:1);if(k=='escape'){if(mode)view(0);maintenance=placing=-1}if(k=='v'&&!mode)view(2);if(!mode&&/^[1-9]$/.test(k)){e.preventDefault();if(e.ctrlKey||e.altKey){groups[k]=selected.map(u=>u.id);say('Group '+k+' saved')}else{let squad=army().filter(u=>groups[k]?.includes(u.id));if(squad.length)pick(squad);else if(k==='1')pick(army());else say('Ctrl or Alt + '+k+' to save a group')}}if(!mode&&k==='x')issue({op:'stop',ids:selected.map(a=>a.id)},'Holding position');if(k==' ')e.preventDefault()}
onkeyup=e=>keys[e.key.toLowerCase()]=false
onblur=()=>{keys={};fire=false;joy=P(0,0)}
function pauseGame(title='Paused'){paused=true;simulationClock.reset();onblur();if(document.pointerLockElement)document.exitPointerLock();$('title').textContent=title;$('info').innerHTML='<b>Protect your HQ. Destroy the red HQ or scale two companies and integrate an add-on.</b><br>Clear the fog with Scan or scout the gold diamond. Keep troops inside the ring and enemies out. Chair chooses Markets (+5 credits/s) or Product (+2/s and a tank). Growth costs 120 credits. Integrating DockIQ costs 80 and returns 160 plus 2/s.<br><br>Select a unit, then tap terrain to move or an enemy to attack. Shift adds units. Drag to pan. Shift-drag selects a squad. Ctrl or Alt + 1–9 saves it. Press its number to recall it. X stops movement.<br><br><b>Base</b> opens construction. A refinery sends a hauler for 65 credits per load. Lost haulers return after 18 s. Barracks train infantry and factories build tanks. A power shortage disables turrets and radar and slows production. Tap the queue to refund the last item.<br><br><b>Tools</b> lets you repair, sell or set a rally point. Scout with troops or use Scan to reveal all enemies for 8 s. The enemy HQ is always marked.<br><br><b>Zoom</b> with the wheel, pinch or + to enter your selected unit. Scroll back or press F to return. V opens ground view. Move with WASD or the joystick. Drag to aim and fire with Space, click or FIRE. P pauses the game.<br><br>At 01:00 and every two minutes after that, the Monterro rocket brings the skunk with fresh loot. Tap a crate to race for it. Unclaimed crates expire at the end of each two-minute cycle. Armor adds one full health bar. Rapid Fire doubles fire rate. Turbo adds 60% speed. The first unit to arrive keeps its upgrade until destroyed.<br><br>In multiplayer, the host controls time. Your allies can drive other units.';if(campaignRace())$('info').innerHTML=$('info').innerHTML.replace('<b>Protect your HQ. Destroy the red HQ or scale two companies and integrate an add-on.</b>','<b>Protect your HQ. Destroy the rival HQ to win. Rings fund your economy but do not win the match.</b><br>DockIQ needs two combat units to complete. A guard or an uncontested 110-credit outpost holds a completed ring. The rival pays for reinforcements; there are no scripted waves.');if(arena)$('info').innerHTML=$('info').innerHTML.replace(/<b>Protect.*?<br><br>Select/,'<b>Free for all • Last HQ standing wins.</b><br>Build within 30 m of your HQ. Every new base gets 25 seconds of building protection. Attack targets the enemy HQ nearest your camera. Select a unit and tap any rival HQ to choose another target. Companies grant income and reinforcements. A complete portfolio earns 360 extra credits.<br><br>Select').replace('Your allies can drive other units.','Each commander owns a separate army.');$('modal').showModal()}
function finish(won){outcome=won;ended=true;pauseGame(won?'Victory!':'Defeat');$('info').textContent=(won?((campaignRace()?campaignEndReason==='player-portfolio':frontier.every(a=>a.done))?'Two companies scaled. DockIQ integrated.':'Enemy HQ destroyed.'):campaignEndReason==='rival-portfolio'?'Rival secured all three deals and won the portfolio race.':'Your HQ was destroyed.')+' Time '+$('time').textContent+(campaignRace()?'':' • Waves '+wave);if(arena)$('info').textContent='HQ '+(arena.winner+1)+' wins • '+arena.teams.length+' commanders • '+$('time').textContent;$('resume').hidden=true}
function resumeGame(){if(ended)return;$('modal').close();paused=false;simulationClock.reset()}
$('modal').oncancel=e=>{e.preventDefault();resumeGame()};$('pause').onclick=()=>pauseGame();$('help').onclick=()=>pauseGame('Field manual');$('resume').onclick=resumeGame;$('reset').onclick=()=>location.reload()
const mini=$('map').getContext('2d'),overlay=document.createElement('canvas'),g=overlay.getContext('2d')
overlay.style='position:fixed;inset:0;pointer-events:none';screenEl.after(overlay)
$('scan').onclick=()=>issue({op:'scan'},'Radar sweep • 8 seconds')
const veil=document.createElement('canvas'),fogCtx=veil.getContext('2d')
function drawFog(){
if(mode||zoom<20||elapsed<radarUntil||arena?.teams[seat].dead)return
let w=Math.ceil(innerWidth/4),h=Math.ceil(innerHeight/4)
if(veil.width!==w||veil.height!==h){veil.width=w;veil.height=h}
let c=fogCtx;c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h);c.fillStyle='#06132b82';c.fillRect(0,0,w,h);c.globalCompositeOperation='destination-out'
for(let u of units)if(!u.t){
let sight=u.k===9?0:u.k===4&&grid>=0?45:u.k===8?14:u.k===0?32:28
c.beginPath()
for(let i=0;i<40;i++){let p=screenPoint(u.x+sin(i*Math.PI/20)*sight,0,u.z+cos(i*Math.PI/20)*sight);if(p)c.lineTo(p.x/4,p.y/4)}
c.closePath();c.fillStyle='black';c.fill()}
g.save();g.filter='blur(8px)';g.drawImage(veil,0,0,innerWidth,innerHeight);g.restore()}
function paintRadar(){
let live=elapsed<radarUntil
$('scan').textContent=live?'Live':elapsed<radarReady?Math.ceil(radarReady-elapsed)+'s':'Scan'
$('scan').disabled=grid<0||elapsed<radarReady
mini.save();mini.scale(150/mx,158/mz);mini.translate(mx,mz)
if(!live){mini.beginPath();for(let u of units)if(!u.t&&u.k!==9){mini.moveTo(u.x,u.z);mini.arc(u.x,u.z,u.k===4&&grid>=0?45:u.k===8?14:u.k===0?32:28,0,7)}
mini.clip();mini.fillStyle='#377f8766';mini.fillRect(-mx,-mz,mx*2,mz*2)}
else{mini.fillStyle='#24b29c88';mini.fillRect(-mx,-mz,mx*2,mz*2)}
mini.restore()
}
function draw(){
let W=innerWidth,H=innerHeight
if(overlay.width!=W||overlay.height!=H){overlay.width=W;overlay.height=H}
g.clearRect(0,0,W,H)
flyCamera(W,H);animateDrop()
r.render(scene,cam);drawFog()
let shade=g.createRadialGradient(W/2,H/2,H*.22,W/2,H/2,Math.hypot(W,H)*.52);shade.addColorStop(0,'#19314200');shade.addColorStop(1,'#091f364c');g.fillStyle=shade;g.fillRect(0,0,W,H)
g.fillStyle='#ffffff91';for(let i=0;i<130;i++){let time=performance.now()/1000;g.fillRect((W+i*134.94+time*(12+i%20))%W,(i*56.1+time*(23+i%39))%H,1+i%2,1+i%3)}
mini.fillStyle='#132e3d';mini.fillRect(0,0,300,316);mini.strokeStyle='#294451';for(let i=0;i<320;i+=40){mini.strokeRect(i,0,40,316);mini.strokeRect(0,i,300,40)}
paintRadar();for(let u of units){if(!detected(u))continue;let c=u.t?'#ff5743':'#53f4db',n=u.k>=2?13:7
mini.fillStyle=c;mini.fillRect(150+u.x*150/mx-n/2,158+u.z*158/mz-n/2,n,n)
if(mode||flight<12)continue
let a=V(u.x,u.k==4?11:u.k==5?8:u.k>=5&&u.k<=7?6:u.k==2?6:3.3,u.z).project(cam),x=(1+a.x)*W/2,y=(1-a.y)*H/2
if(a.z>1||a.z< -1)continue
if(u.k<2){g.fillStyle=locked.has(u.id)?'#fab85b':u.t?'#c8322e':'#057d9e';g.beginPath();g.moveTo(x-5,y-7);g.lineTo(x+5,y-7);g.lineTo(x,y-2);g.fill()}
if(u.k>=2||selected.includes(u)||u.h<hp[u.k]||u.t){let w=u.k>=2?54:24;g.fillStyle='#102235';g.fillRect(x-w/2-1,y-1,w+2,5);g.fillStyle=c;g.fillRect(x-w/2,y,w*u.h/(hp[u.k]*(u.perks&1?2:1)),3)
if(u.k>=2&&zoom<93){g.fillStyle='#0c2032ed';g.fillRect(x-35,y-17,70,17);g.fillStyle=c;g.font='bold 10px Arial';g.textAlign='center';g.fillText(u.k===8?(u.load?'◆ 65':u.mining?'MINING':'HAULER'):u.k===4?(arena?'HQ '+(localTeam(u.t)+1):u.t?'ENEMY':'HQ 01'):names[u.k].toUpperCase(),x,y-5)}}}
mini.strokeStyle='white';mini.lineWidth=2;mini.strokeRect(150+(focus.x-zoom*.42*cam.aspect)*150/mx,158+(focus.z-zoom*.52)*158/mz,zoom*.84*cam.aspect*150/mx,zoom*164/mz)
paintDrop();paintFrontier();$('money').textContent='◆ '+Math.floor(cash)
$('time').textContent=[Math.floor(elapsed/60),Math.floor(elapsed%60)].map(n=>String(n).padStart(2,'0')).join(':')
$('count').textContent='♟ '+army().length
$('sel').textContent=selected.length==1?names[selected[0].k].toUpperCase()+' • '+Math.ceil(selected[0].h)+' HP':selected.length+' SELECTED'
$('tips').textContent=mode?(mode==1?names[eye.k]+' • '+Math.ceil(eye.h)+' HP • '+(eye.cd>0?'Reloading':'Ready'):'Free camera')+(matchMedia('(pointer:fine)').matches?'  /  WASD · Drag or arrows':'  /  Drag to look around'):placing>=0?'Choose location • Select all cancels':!active?'Select a tank and zoom in • Drag to pan':'Select unit → tap terrain or enemy'
if(!mode&&elapsed%120>=60&&loot.some(a=>!a.owner))$('tips').textContent='Tap a crate to send a selected unit • First there wins'
let who=controlled||selected[0]
if(who?.perks&&(mode||selected.length===1))$('sel').textContent='#'+who.id+' • '+rewards.filter((v,i)=>who.perks&(1<<i)).join(' + ')
if(controlled?.perks)$('tips').textContent=Math.ceil(who.h)+' HP • '+$('sel').textContent
tacticalHud();if(arena)arenaHud()
}
const SIMULATION_STEP_MS=20, SIMULATION_CATCH_UP_MS=300
function createSimulationClock({now,ready,beforeSteps,step}){
 let last=0,budget=0,running=false
 function reset(){last=now();budget=0;running=ready()}
 function advance(){
  const time=now(),delta=Math.max(0,time-last)
  last=time
  if(!ready()){budget=0;running=false;return}
  // Do not catch up time spent paused, waiting for a rival, or before the first order.
  if(!running){running=true;return}
  // A slow/hidden tab can progress when timers run, but never replay a long suspension.
  budget=Math.min(SIMULATION_CATCH_UP_MS,budget+delta)
  if(budget<SIMULATION_STEP_MS)return
  beforeSteps(time)
  while(budget>=SIMULATION_STEP_MS&&ready()){
   budget-=SIMULATION_STEP_MS
   step(SIMULATION_STEP_MS/1000)
  }
  if(!ready()){budget=0;running=false}
 }
 return {reset,advance}
}
function simulationReady(){
 return !showcase&&!paused&&!ended&&(active||guest())&&(!arena||arena.teams.length>1)
}
const simulationClock=createSimulationClock({
 now:()=>performance.now(),ready:simulationReady,
 // Apply queued host controls before the first step of each batch, independent of transport.
 beforeSteps:now=>{if(role==='host'&&!waiting)applyInputs(now)},step:tick
})
function loop(now){
 if(showcase)playDelivery(now)
 else if(!paused&&!$('opening').open){
  if(!simulationReady()){
   marker.visible=false
   for(let u of units)u.sel.visible=selected.includes(u)
   $('report').textContent=campaignRace()?'PORTFOLIO RACE • Scout the gold diamond.':'AI  /  Ready. First wave after 35 s.'
  }
  draw()
 }
 requestAnimationFrame(loop)
}
window.addEventListener("load",()=>{
 simulationClock.reset()
 setInterval(simulationClock.advance,SIMULATION_STEP_MS)
 requestAnimationFrame(loop)
})
function renderer(){
let canvas=document.createElement('canvas')
if(canvas.getContext('webgl2',{antialias:true}))return new T.WebGLRenderer({canvas,antialias:true})
let c=canvas.getContext('2d'),cache=new WeakMap()
function polygon(points,color,stroke=false){c.beginPath();for(let p of points)c.lineTo(p.x,p.y);c.closePath();c.fillStyle=color;c.fill();if(stroke){c.lineWidth=.55;c.strokeStyle=color;c.stroke()}}
function faces(geo){if(cache.has(geo))return cache.get(geo)
let list=[],p=geo.attributes.position,colors=geo.attributes.color
for(let i=0;i<p.count;i+=3){let a=V().fromBufferAttribute(p,i),b=V().fromBufferAttribute(p,i+1),d=V().fromBufferAttribute(p,i+2),n=b.clone().sub(a).cross(d.clone().sub(a)).normalize(),color=new T.Color().fromBufferAttribute(colors,i).multiplyScalar(.53+Math.max(0,n.dot(V(-.5,.84,.2)))*.74).getStyle();list.push({a,b,d,color})}
cache.set(geo,list);return list}
return {domElement:canvas,setSize(w,h){canvas.width=w;canvas.height=h},shadowMap:{},setPixelRatio(){},render(){
cam.updateMatrixWorld();let w=canvas.width,h=canvas.height,m=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
function project(v){v.applyMatrix4(m);v.x=(1+v.x)*w/2;v.y=(1-v.y)*h/2;return v}
function point(x,y,z){return project(V(x,y,z))}
let sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#7898b2');sky.addColorStop(.58,'#ffe8d0');sky.addColorStop(1,'#ffffff');c.fillStyle=sky;c.fillRect(0,0,w,h)
let horizon=h*(.5+Math.tan(cam.rotation.x)*1.098)
if(horizon>0)for(let j=0;j<3;j++){
c.fillStyle=['#b5c6d2','#95a9b8','#758894'][j]
c.beginPath();c.moveTo(0,horizon)
for(let x=0;x<w;x+=2){let t=x/h-angle+j*2,z=h*(.22-.054*j+.061*sin(t*16)+.028*sin(44*t)+.014*cos(94*t)+.006*sin(230*t)+.005*sin(423*t));c.lineTo(x,horizon-z)}
c.lineTo(w,horizon);c.fill()}
c.fillStyle='#dfecf6';c.fillRect(0,horizon,w,h-horizon)
let begin=Math.max(0,Math.ceil(horizon))
if(begin<h){
let pixels=c.createImageData(w,h-begin),buf=new Uint32Array(pixels.data.buffer)
for(let i=begin;i<h;i++){let a=ground(0,i+.1),b=ground(w,i+.1);if(!a||!b)continue
let x=(a.x+128)*8,z=(a.z+128)*8,dx=(b.x-a.x)*8/w,dz=(b.z-a.z)*8/w,idx=(i-begin)*w
for(let j=0;j<w;j++,x+=dx,z+=dz)buf[idx+j]=arena?snow[((z&2047)*2048)+(x&2047)]:(x>=0&&x<2048&&z>=0&&z<2048)?snow[(z|0)*2048+(x|0)]:0xfff6ecdf}
c.putImageData(pixels,0,begin)
if(horizon>0){let mist=c.createLinearGradient(0,horizon-100,0,horizon+115);mist.addColorStop(0,'#e1ebf000');mist.addColorStop(.46,'#e1ebf0ce');mist.addColorStop(1,'#e1ebf000');c.fillStyle=mist;c.fillRect(0,horizon-100,w,215)}}
for(let mine of arena?arena.teams.map(t=>t.mine):[P(-24,42),P(24,42)]){let p=point(mine.x,0,mine.z);if(p.z<1&&p.z>0){let scale=Math.min(60,h/(cam.position.distanceTo(V(mine.x,0,mine.z))+1));for(let j=0;j<21;j++){let v=p.x+sin(j*3.7)*scale*3,z=p.y+cos(j*2.7)*scale*1.6;c.fillStyle=j%2?'#e49524':'#ffce61';polygon([{x:v,y:z-scale},{x:v+scale*.46,y:z},{x:v,y:z+scale*.4},{x:v-scale*.46,y:z}],c.fillStyle)}}}
let visible=[]
for(let u of [...(arena?[]:woods),...(showcase?[]:units),...props]){let p=point(u.x,0,u.z),q=point(u.x,1,u.z),s=Math.abs(p.y-q.y)
if((!u.special&&p.y>h+Math.max(300,h*.55))||p.z>1||p.z<0||p.x< -s*7||p.x>w+s*7||u.obj?.visible===false)continue
visible.push({u,p,s})}
visible.sort((a,b)=>b.p.z-a.p.z)
for(let {u,p,s} of visible){let x=p.x,y=p.y,size=u.obj?radius[u.k]:u.h*.2
c.fillStyle='#52739b42';c.beginPath();c.ellipse(x+s*size*.48,y+s*.36*size,s*size*1.35,s*size*.69,.28,0,7);c.fill()
if(!u.obj){let H=s*u.h;c.drawImage(trees[Math.abs(Math.floor(u.x))%5],x-H*.29,y-H,H*.58,H);continue}
if(!mode&&selected.includes(u)){c.beginPath();c.ellipse(x,y,s*(size+.7),s*(size+.7)*.8,0,0,7);c.lineWidth=2;c.strokeStyle='#00af96';c.stroke()}
if(s<7&&!u.special){c.fillStyle=u.t?"#df382f":"#047bd9";c.fillRect(x-size*s,y-s*2,size*s*2,s*2);continue}u.obj.updateMatrixWorld();let tris=[]
u.obj.traverse(part=>{
if(!part.geometry)return
let transform=v=>project(v.clone().applyMatrix4(part.matrixWorld))
for(let f of faces(part.geometry)){let a=transform(f.a),b=transform(f.b),d=transform(f.d);if(a.z>1||b.z>1||d.z>1||(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x)>=0)continue;tris.push({points:[a,b,d],depth:a.z+b.z+d.z,color:f.color})}
})
tris.sort((a,b)=>b.depth-a.depth);for(let t of tris)polygon(t.points,t.color,true)}
for(let e of effects){let p=project(e.l.position.clone());if(p.z>1)continue;c.fillStyle='#ff8622';c.beginPath();c.arc(p.x,p.y,e.kill?26:5,0,7);c.fill()}
}}
}
let flight=57,prevTime=0,anchor=P(0,47),angle=0,tilt=-.927,contacts=new Map(),pinching=false,span=0
function dolly(f){
if(mode){if(f>1){view(0);zoom=13}return}
zoom=clamp(zoom*f,4,145)
if(zoom<=6){if(army().some(u=>!locked.has(u.id)))view(1);else view(2)}
}
function separation(){let [a,b]=contacts.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
screenEl.addEventListener('pointerdown',e=>{contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(contacts.size===2){pinching=true;span=separation();drag=null;fire=false}})
screenEl.addEventListener('pointermove',e=>{if(!contacts.has(e.pointerId))return;contacts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinching){let s=separation();if(s&&span)dolly(span/s);span=s}})
for(let ev of ['pointerup','pointercancel'])screenEl.addEventListener(ev,e=>{contacts.delete(e.pointerId);if(!contacts.size)pinching=false})
function flyCamera(w,h){
let now=performance.now(),dt=Math.min(.09,(now-prevTime)/1000);prevTime=now
let mix=1-Math.exp(-dt*6),smooth=t=>(t=clamp(t,0,1))*t*(3-2*t)
flight+=(zoom-flight)*mix;if(flight<.04)flight=0
let target=mode?eye:selected.find(a=>!locked.has(a.id))||focus,blend=mode?1:smooth((36-zoom)/25)
anchor.x+=((1-blend)*focus.x+blend*target.x-anchor.x)*mix
anchor.z+=((1-blend)*focus.z+blend*target.z-anchor.z)*mix;if(flight<.1){anchor.x=eye.x;anchor.z=eye.z}
let near=1-smooth(flight/26),head=mode?yaw:target.heading||0
angle+=Math.atan2(sin(head*near-angle),cos(head*near-angle))*(flight<.15?1:mix)
let height=mode===2?1.8:target.k?2.65:1.9
tilt+=((mode?pitch:0)*near-.9273*(1-near)-tilt)*(flight<.15?1:mix)
let back=flight*(.6+.38*near)
cam.position.set(anchor.x+sin(angle)*back,height*near+flight*.8,anchor.z+cos(angle)*back)
cam.rotation.order='YXZ';cam.rotation.set(tilt,angle,0)
for(let u of units)u.obj.visible=(u!==controlled||flight>2.6)&&detected(u)
if(mode===1&&flight<4){
g.save();g.globalAlpha=1-smooth(flight/4);g.translate(w/2,h);g.scale(h/620,h/620)
if(!eye.k)g.translate(150,0)
let metal=g.createLinearGradient(-55,0,55,0);['#090f16','#434f50','#84908b','#313c40','#0d1318'].forEach((v,i)=>metal.addColorStop(i/4,v))
g.fillStyle=metal;g.beginPath();g.moveTo(-64,0);g.lineTo(-12,-226);g.lineTo(12,-226);g.lineTo(64,0);g.fill()
for(let y of [-215,-203,-150,-66]){let n=64+y*.225;g.fillStyle='#192327';g.fillRect(-n,y,n*2,9);g.fillStyle='#697573';g.fillRect(-n,y,n*2,2)}
if(eye.k){g.fillStyle=metal;g.fillRect(-w,-48,2*w,48);g.fillStyle='#19252a';g.fillRect(-w,-45,2*w,45)}
g.restore()
g.save();g.translate(w/2,h/2);g.strokeStyle='#162619';g.lineWidth=2;g.beginPath();for(let j=-5;j<=5;j++)if(j){g.moveTo(j*13,0);g.lineTo(j*13,j%2?5:10)}g.moveTo(-70,0);g.lineTo(-9,0);g.moveTo(9,0);g.lineTo(70,0);g.moveTo(0,8);g.lineTo(0,62);g.stroke();g.restore()
}}

// Older saves with no difficulty still use the original Advanced cadence.
const difficultyChoices=[['beginner','Beginner'],['intermediate','Intermediate'],['advanced','Advanced']];
function soloDifficultyAvailable(){
 return !role&&!showcase&&campaignRace()&&rivalPortfolio.leanStart&&!ended;
}
function mountDifficulty(id,before,canChange){
 const label=document.createElement('label'),select=document.createElement('select');
 label.htmlFor=select.id=id; label.textContent='Difficulty ';
 for(const [value,title] of difficultyChoices){
  const option=document.createElement('option');option.value=value;option.textContent=title;select.append(option);
 }
 select.addEventListener('change',()=>{
  if(soloDifficultyAvailable()&&canChange()&&difficultyChoices.some(([value])=>value===select.value)){
   rivalPortfolio.difficulty=select.value;
  }
 });
 label.append(select);before.before(label);
 return select;
}
document.addEventListener('DOMContentLoaded',()=>{
 if(!soloDifficultyAvailable())return;
 const initial=mountDifficulty('rival-difficulty',$('soundtrack'),()=>!active&&$('brief').open);
 initial.value='intermediate';
 rivalPortfolio.difficulty=initial.value;
 const midMatch=mountDifficulty('pause-rival-difficulty',$('info'),()=>!$('brief').open&&paused&&$('modal').open&&$('title').textContent==='Paused');
 const label=midMatch.parentElement;
 label.hidden=true;
 $('modal').addEventListener('beforetoggle',event=>{
  if(event.newState!=='open')return;
  label.hidden=$('title').textContent!=='Paused'||$('brief').open||!soloDifficultyAvailable();
  if(!label.hidden)midMatch.value=rivalPortfolio.difficulty??'advanced';
 });
});
