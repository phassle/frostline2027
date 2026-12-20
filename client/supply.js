const scarlet=0xe31912,ivory=0xfff9e9,midnight=0x101729
const ball=new T.SphereGeometry(1,12,8).toNonIndexed(),smallBall=new T.SphereGeometry(1,8,5).toNonIndexed()
function oval(c,x,y,z,w,h,d,tilt=0,geo=ball){shape(c,x,y,z,w,h,d,geo,0,tilt)}
function surface(c,rows,cols,fn){
for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
let a=fn(i/cols,j/rows),b=fn((i+1)/cols,j/rows),d=fn(i/cols,(j+1)/rows),e=fn((i+1)/cols,(j+1)/rows)
let color=new T.Color(typeof c==='function'?c(i,j):c)
for(let v of [a,b,d,d,b,e]){pos.push(...v);col.push(color.r,color.g,color.b)}
}}
function lathe(profile,c,cols=36,x=0,z=0){
surface(c,profile.length-1,cols,(u,v)=>{let [y,r]=profile[Math.round(v*(profile.length-1))],a=u*Math.PI*2-Math.PI/6;return [x+r*sin(a),y,z+r*cos(a)]})}
function enamel(){
let o=mesh();o.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.09,flatShading:true});scene.add(o);return o}
function lander(){
lathe([[2.05,.001],[2.05,.64],[2.19,.67],[3.6,.79],[5.1,.94],[5.8,1.02]],scarlet)
lathe([[5.8,1.02],[7.28,1.13],[8.95,1.23],[10.78,1.28],[12.68,1.255],[14.58,1.08]],(i,j)=>(Math.floor(i/6)+j)%2?scarlet:ivory)
lathe([[14.58,1.08],[15.4,.91],[16.4,.65],[17.4,.32],[18.22,.025],[18.26,.001]],scarlet)
for(let j=0;j<3;j++){
let a=j*Math.PI*2/3-.16
let fin=new T.Shape();fin.moveTo(.54,2.38);fin.bezierCurveTo(1.95,2.44,2.67,1.65,2.73,.95);fin.lineTo(3.84,1.05);fin.bezierCurveTo(3.89,3.2,2.7,4.87,.93,5.75);fin.lineTo(.54,2.38)
let plate=new T.ExtrudeGeometry(fin,{depth:.15,bevelEnabled:true,bevelThickness:.055,bevelSize:.05,bevelSegments:2,curveSegments:12})
plate.translate(0,0,-.075)
shape(scarlet,0,0,0,1,1,1,plate,a-Math.PI/2)
lathe([[0,0],[.025,.39],[.16,.54],[.45,.64],[.9,.68],[1.37,.64],[1.84,.49],[2.25,.28],[2.57,.01]],scarlet,18,3.32*sin(a),3.32*cos(a))
}
return enamel()}
const ink=0x101526,fur=0x20283b,cream=0xfff1cd,black=0x040608
function capsule(c,a,b,r){
let start=V(...a),end=V(...b),v=end.clone().sub(start),mid=start.lerp(end,.5),geo=smallBall.clone()
geo.scale(r,v.length()/2+r*.45,r);geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()));shape(c,mid.x,mid.y,mid.z,1,1,1,geo)}
function buildSkunk(){
const parts=[]
function part(x,y,z){let obj=mesh();parts.push({obj,x,y,z});return obj}
oval(ink,0,1.47,0,.68,.78,.62)
oval(fur,0,2.22,.17,.57,.99,.51)
oval(cream,0,2.45,.595,.275,.606,.13)
oval(cream,0,2.05,.61,.13,.43,.09)
for(let side of [-1,1])oval(cream,.45*side,1.8,-.35,.105,.51,.14,.21*side,smallBall)
let torso=part(0,0,0)
oval(ink,0,0,0,.78,.735,.735)
oval(cream,0,.18,.24,.209,.603,.55)
oval(cream,0,-.19,.66,.432,.286,.471)
oval(black,0,-.106,1.1,.155,.112,.12)
for(let side of [-1,1]){
oval(ink,.55*side,.475,0,.222,.25,.19)
oval(0x494352,.573*side,.48,.139,.12,.143,.081,0,smallBall)
oval(cream,.45*side,-.144,.49,.263,.102,.164,.26*side)
oval(cream,.345*side,.263,.555,.178,.065,.09,-.36*side,smallBall)
oval(0x786040,.312*side,.057,.679,.128,.139,.084)
oval(black,.307*side,.065,.744,.094,.111,.057)
oval(0xffffff,.277*side,.112,.795,.029,.035,.02,0,smallBall)
for(let j=-1;j<2;j++)capsule(black,[.22*side,-.2,1.016],[.79*side,-.18+j*.105,1.07],.013)
capsule(ink,[0,-.305,1.065],[.2*side,-.267,1.012],.016)
}
let head=part(0,3.39,.32)
let profile=[[0,0,.19],[.04,-.45,.31],[.17,-.87,.39],[.53,-1.27,.53],[1.13,-1.46,.63],[1.85,-1.55,.8],[2.47,-1.83,.92],[3,-2.14,.86],[3.41,-2.52,.62],[3.62,-2.8,.29],[3.65,-2.96,.001]]
surface((i,j)=>[2,3,4,5,14,15,16,17].includes(i)?j<4?0xf9cd7c:cream:ink,10,20,(u,v)=>{
let [y,z,r]=profile[Math.round(v*10)],a=u*2*Math.PI
return [r*sin(a)-.51*v,y+r*cos(a)*(.12+v*.54),z+r*cos(a)*.8]})
let tail=part(0,1.3,-.25)
let arms=[],legs=[],paws=[]
for(let s of [-1,1]){
capsule(fur,[0,0,0],[.57*s,-.52,.11],.19)
capsule(cream,[.08*s,.07,.07],[.6*s,-.4,.22],.083)
arms.push(part(.35*s,2.81,.15))
capsule(ink,[0,0,0],[-.26*s,-.44,.29],.15)
oval(black,-.26*s,-.44,.30,.153,.168,.17,0,smallBall)
paws.push(part(.57*s,-.52,.11))
capsule(ink,[0,0,0],[.23*s,-.81,.03],.26)
capsule(black,[.23*s,-.7,.03],[.32*s,-1.03,.04],.144)
for(let j=-1;j<2;j++)oval(black,.32*s+j*.104,-1.055,.23,.087,.09,.26,0,smallBall)
legs.push(part(.36*s,1.16,0))}
let obj=new T.Group();for(let part of parts){obj.add(part.obj);part.obj.position.set(part.x,part.y,part.z)}
arms.forEach((v,i)=>v.add(paws[i]));scene.add(obj)
return {obj,paws,k:0,special:true,x:0,z:20,torso,head,tail,arms,legs}}
const courier=buildSkunk()
function ease(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function deliver(t){
let out=ease((t-60)/1.45),back=ease((t-65.4)/1.8),u=out-back,a=courier,walk=sin(u*Math.PI),stride=sin(t*16)*walk
a.obj.visible=t>60&&t<67.2;a.x=3.45*u;a.z=20+5.25*u
a.obj.position.set(a.x,Math.abs(stride)*.24+1.6*(1-u),a.z)
a.obj.scale.setScalar(.18+u*1.03)
a.obj.rotation.y=.62-.94*ease((t-60.9)/.65)+3.99*ease((t-65)/.64)
a.tail.rotation.z= .47+.12*sin(t*4)
a.tail.rotation.x=.06*sin(t*5)
a.head.rotation.y=sin((t-62.36)*3.1)*.39
a.head.rotation.z=.12*cos(t*4)
a.head.rotation.x=-.19+.08*sin(t*5)
let toss=0
for(let item of loot)toss=Math.max(toss,Math.exp(-((t-item.open%120+1.24)**2)*55))
a.arms.forEach((v,i)=>{v.rotation.x=-toss*1.62+stride*(i?1:-1)*.6;v.rotation.z=i===1?ease((t-63.7)/.24)*(1-ease((t-64.97)/.26))*(1.14+sin(t*15)*.29):0})
a.paws[1].rotation.z=ease((t-63.7)/.24)*(1-ease((t-64.97)/.26))*(2.06+sin(t*15)*.29)
a.legs.forEach((v,i)=>v.rotation.x=stride*(i?1:-1)*.76)
}
let ship=lander(),landing=ring(5.5,0xfc6c54),boxes=loot.map((p,i)=>{
shape(midnight,0,.78,0,2.1,1.5,1.79);let c=parseInt(colorsLoot[i].slice(1),16)
for(let s of [-1,1])shape(c,s*.68,.78,0,.17,1.6,1.88)
shape(ivory,0,1.58,0,.74,.06,.22);shape(ivory,0,1.58,0,.22,.06,.75)
let obj=mesh();scene.add(obj);return {obj,k:3,halo:ring(2,c),x:0,z:0,special:true}})
let rocket={obj:ship,k:3,x:0,z:20,special:true},props=[rocket,courier,...boxes],hot=new T.PointLight(0xff8024,0,28)
scene.add(hot)
let banner=document.createElement('button');document.body.append(banner)
banner.style='position:fixed;top:clamp(60px,10vh,105px);left:50%;transform:translateX(-50%);background:#010031ed;color:#ffec9b;border:1px solid #fc6c54;letter-spacing:1px;font: bold 12px monospace;white-space:nowrap;box-shadow:0 3px 20px #0003'
banner.hidden=true;banner.id='drop'
function locate(){if(mode)view(0);focus=P(0,20);zoom=46;placing=-1}
banner.onclick=locate
let previewed=false,heard=-1,phase=-1,flame=0
function animateDrop(){
let t=elapsed%120;deliver(t)
if(t<53)previewed=false
if(t>=53&&t<61&&!previewed){previewed=true;if(!arena&&!mode&&focus.z>24&&zoom>=40)locate()}
let down=Math.max(0,60-t),up=Math.max(0,t-68),y=1.52*down**2+1.94*up**2
ship.visible=t>=53&&t<=75;ship.position.set(0,y,20);landing.visible=!showcase&&t>=49&&t<73
flame=ship.visible?clamp(Math.max(down,up*4,t>67&&t<68?(t-67)*.6:0),0,1):0
hot.position.set(0,y+.5,20);hot.intensity=flame*130
for(let [i,b] of boxes.entries()){
let a=loot[i],p=clamp((t-a.open%120+1.24)/1.24,0,1)
b.x=3.45*(1-p)+p*a.x;b.z=26+p*(a.z-26);b.obj.visible=p>0&&!a.owner;b.halo.visible=p>=1&&!a.owner
b.obj.position.set(b.x,3.26*(1-p)+sin(p*Math.PI)*3.2+.18,b.z);b.obj.rotation.y=p*Math.PI*2;b.halo.position.set(b.x,.09,b.z)
}
let stage=t<53?0:t<60?1:t<68?2:t<74?3:4
if(stage!==phase){phase=stage;if(stage===1)tone(950,.5);if(stage===2||stage===3)tone(105,1,.14)}
if(lastPickup&&lastPickup.at!==heard){heard=lastPickup.at;if(elapsed-heard<4)say(((arena?lastPickup.enemy!==seat:lastPickup.enemy)?'Enemy':'Ally')+' #'+lastPickup.id+' • '+rewards[lastPickup.i])}
let left=loot.filter(a=>!a.owner).length
banner.hidden=t<46||t>73&&!left
banner.textContent='MONTERRO  /  '+(t<60?'Landing in '+Math.ceil(60-t)+'s':t<62?'Special delivery':t<68?'Loot deployed':t<73?'Liftoff':left+' crates left')+'  ↗'
}
function screenPoint(x,y,z){let a=V(x,y,z).project(cam);return a.z<1&&a.z>0?{x:(1+a.x)*innerWidth/2,y:(1-a.y)*innerHeight/2}:null}
function glow(x,y,r,c){let grad=g.createRadialGradient(x,y,0,x,y,Math.max(1,r));grad.addColorStop(0,c);grad.addColorStop(1,'#ffffff00');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)}
function paintDrop(){
let t=elapsed%120;if(t<46)return
g.save();let p=screenPoint(0,0,20),s=screenPoint(1,0,20)
if(p&&s&&(landing.visible||showcase)){let scale=Math.min(80,Math.max(5,Math.hypot(s.x-p.x,s.y-p.y)))
if(!showcase){g.lineWidth=2;g.strokeStyle='#ff502c';g.setLineDash([6,6]);g.beginPath();g.ellipse(p.x,p.y,5.7*scale,5.7*scale*Math.max(.1,-sin(tilt)),0,0,7);g.stroke();g.setLineDash([])}
if(t>56&&t<71)for(let i=0;i<55;i++){let f=(i*.217+t*.61)%1,a=i*14.32,d=3+f*10,q=screenPoint(sin(a)*d,f*2,20+cos(a)*d)
if(q){g.globalAlpha=(1-f)*clamp(Math.max(1-Math.abs(t-59.7)/3,1-Math.abs(t-68.6)/3),0,1);glow(q.x,q.y,(.4+f*2.9)*scale,'#ffffffdb')}}g.globalAlpha=1}
if(ship.visible){
let h=ship.position.y,a=screenPoint(0,h+1.4,20),b=screenPoint(0,h+1.4,21)
if(a&&b&&flame){let k=clamp(Math.hypot(a.x-b.x,a.y-b.y),8,75)
glow(a.x,a.y,k*4*flame,'#ff6300');for(let i=0;i<18;i++){let q=screenPoint(0,h+1.3-i*.29*flame,20);if(q)glow(q.x,q.y,k*(1.55-i*.06),i<10?'#ffffdd':'#ff922fbb')}}
let m=screenPoint(0,h+11.73,21.275),right=screenPoint(.53,h+11.73,21.275),top=screenPoint(0,h+12.26,21.275)
if(m&&right&&top&&cam.position.z>21.3){
g.save();g.transform(right.x-m.x,right.y-m.y,m.x-top.x,m.y-top.y,m.x,m.y)
g.strokeStyle='#13111b';g.lineWidth=.085;g.beginPath();g.arc(0,0,1.01,0,Math.PI*2);g.stroke()
g.fillStyle='#13111b';g.textAlign='center';g.textBaseline='middle';g.scale(.01,.01);g.font='bold 80px Arial';g.fillText('M',-7,4);g.font='bold 29px Arial';g.fillText('o',36,22);g.restore()}}
mini.fillStyle='#ffdf77'
if(landing.visible)mini.fillRect(144,152+20*158/mz,12,12)
for(let [i,b] of boxes.entries())if(b.obj.visible){
let pos=b.obj.position,q=screenPoint(pos.x,pos.y+2,pos.z)
mini.fillStyle=colorsLoot[i];mini.fillRect(146+b.x*150/mx,154+b.z*158/mz,8,8)
if(!q||showcase&&pos.y>.4)continue
glow(q.x,q.y,32,colorsLoot[i]+'ac')
g.textAlign='center';g.font='bold 11px monospace';g.fillStyle='#010031e8';let w=g.measureText(rewards[i]).width+14
g.fillRect(q.x-w/2,q.y-33,w,18);g.fillStyle=colorsLoot[i];g.fillText(rewards[i],q.x,q.y-20)
g.fillRect(q.x-1,q.y-15,2,15)}
g.restore()
}
const showcase=new URLSearchParams(location.search).has('delivery')||location.hash==='#delivery'
let reelStart=0,freeze=false
if(showcase){
document.body.className='reel'
let css=document.createElement('style');css.textContent=`
body.reel> :not(canvas):not(#reel){display:none!important}
#reel{position:fixed;inset:auto 0 0;background:linear-gradient(transparent,#010031dc);display:flex;align-items:center;gap:8px;padding:36px 4vw 20px}
#reel[hidden]{display:none!important}
#reel div{flex:1;font:bold 17px Arial;color:#fafaf4}
#reel small{color:#ffec9b;margin-bottom:4px}#reel a{color:#010031;background:#ffec9b;border-radius:6px;padding:11px;text-decoration:none;font:bold 13px Arial}
@media(max-width:600px){#reel{flex-wrap:wrap}#reel div{min-width:100%}}
`;document.head.append(css)
let ui=document.createElement('div');ui.id='reel';ui.innerHTML='<div><small>FROSTLINE 2027　 /　 MONTERRO</small>Special delivery</div><button id="still">Pause</button><button id="again">Replay</button><a href="/">Play game</a>';document.body.append(ui);if(new URLSearchParams(location.search).get('embed')==='1')ui.hidden=true
$('again').onclick=()=>{reelStart=0;freeze=false;$('still').textContent='Pause'}
$('still').onclick=()=>{freeze=!freeze;$('still').textContent=freeze?'Resume':'Pause';reelStart=performance.now()-(elapsed-55)*1000}
for(let u of units){u.obj.visible=u.sel.visible=false}
marker.visible=false
}
function playDelivery(now){
if(!reelStart)reelStart=now
if(!freeze)elapsed=55+((now-reelStart)/1000)%18
const t=elapsed,fit=Math.max(1,1.03/cam.aspect),close=ease((t-60.6)/2.6)*(1-ease((t-65.1)/2.5)),rise=Math.min(15,Math.max(0,59-t)**2*1.1+Math.max(0,t-68)**2)
let x=sin((t-61)*.27)*3-2.8*close
cam.position.set(x,8.5-4*close+rise,20+fit*(26-9*close)+close*1.5)
cam.lookAt(2.15+close*.48,8.9-5.7*close+rise,21+close*4)
angle=cam.rotation.y;tilt=cam.rotation.x
if(overlay.width!==innerWidth||overlay.height!==innerHeight){overlay.width=innerWidth;overlay.height=innerHeight}
g.clearRect(0,0,innerWidth,innerHeight)
animateDrop();r.render(scene,cam);paintDrop()
}
