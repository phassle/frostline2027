const briefing=[
 ['Destination','Cold Pass','Protect your HQ. Win by scaling <b>two software companies</b> and integrating <b>one add-on</b>, or destroy the red HQ in the north.<br><br>Transaction scouts for software companies and add-ons. Your squad secures them. The first enemy wave moves out after 35 seconds.'],
 ['Clear the fog','Take command','Tap a tank to select it. Tap terrain to move or an enemy to attack. Drag the map to pan. Zoom in to drive your unit in <b>FPV</b>.<br><br>Use <b>Scan</b> to reveal a lead. Tap the gold map label to send your squad. Hold the ring while Chair sets the strategy and Growth puts it to work.'],
 ['Next frontier','Watch the sky','Keep a reserve at home. Use <b>Base</b> to build turrets and generators. Refineries fund reinforcements.<br><br>At <b>01:00</b>, watch for a red and white rocket. A striped courier brings three crates. Tap one to race for it. The enemy wants that loot too. The skunk returns every two minutes.']
]
let pageNo=0,leadHit=null,previousIntel=''
function showBrief(){
 let [tag,title,body]=briefing[pageNo]
 if(campaignRace()){
  if(pageNo===0)body='Protect your HQ. Win by completing and holding all three sites, or destroy the rival HQ.<br><br>The rival races for the same deals and pays for reinforcements. There are no scripted enemy waves in this campaign.'
  if(pageNo===0&&rivalPortfolio.leanStart)body='Protect your HQ. Destroy the rival HQ to win. Companies and add-ons strengthen your economy but do not end the match.<br><br>Both sides pay for reinforcements. There are no scripted enemy waves.'
  if(pageNo===1)body+=' DockIQ needs two combat units. After a deal completes, leave one guard or build a paid outpost to keep the income.'
 }
 $('chapter').textContent='0'+(pageNo+1)+' / 03   —   '+tag.toUpperCase()
 $('topic').textContent=title;$('lesson').innerHTML=body
 $('go').textContent=pageNo===2?'Enter battle':'Next  →'
 $('skip').hidden=pageNo===2
}
if(!showcase){
 showBrief();$('brief').showModal()
 $('go').onclick=()=>{if(++pageNo<3)showBrief();else $('brief').close()}
 $('skip').onclick=()=>$('brief').close()
}
$('fold').onclick=()=>{$('intel').hidden=!$('intel').hidden;$('fold').textContent=$('intel').hidden?'+':'−'}
function leadOrder(a){
 let squad=selected.filter(u=>u.h>0&&!locked.has(u.id))
 if(!squad.length)squad=army().filter(u=>!locked.has(u.id)).sort((u,v)=>D(u,a)-D(v,a)).slice(0,3)
 pick(squad);placing=maintenance=-1;orders(P(a.x,a.z))
}
function hitLead(e){
 if(!leadHit||Math.abs(e.clientX-leadHit.x)>58||Math.abs(e.clientY-leadHit.y)>13)return false
 leadOrder(leadHit.a);return true
}
$('intel').onclick=e=>{
 let {action:op,outpost}=e.target.dataset,a=frontier.find(x=>!x.done)
 if(outpost!==undefined)return issue({op:'outpost',site:Number(outpost)},'Outpost built')
 if(!op||!a)return
 if(op==='focus'||op==='send'){
  focus=P(a.x,a.z);zoom=48
  if(op==='send')leadOrder(a)
 }else issue({op:'deal',site:a.i,plan:op},op==='fund'?'Investment confirmed':'Chair • '+op)
}
function paintFrontier(){
 leadHit=null
 let a=frontier.find(x=>!x.done)
 const race=campaignRace(),held=race?frontier.filter(b=>b.done&&controlsRing(b,0)):[]
 if(mode||(!a&&!race))return
 let state=a?siteStatus(a):'Unoccupied',addon=a?.i===1,c=state==='Contested'?'#ff8465':'#ffd37c'
 g.save()
 for(let b of frontier){
  if(a&&b.i>a.i)break
  let color=b.done?(!race||held.includes(b)?'#62f5d6':'#ff8465'):c
  mini.fillStyle=color;mini.save();mini.translate(150+b.x*150/mx,158+b.z*158/mz);mini.rotate(.785);mini.fillRect(-6,-6,12,12);mini.restore()
  let p=screenPoint(b.x,0,b.z)
  if(!p)continue
  if(b.done){g.fillStyle=color;g.fillRect(p.x-4,p.y-4,8,8);if(!race)continue}
  g.beginPath()
  for(let i=0;i<=48;i++){
   let q=screenPoint(b.x+8*cos(i*Math.PI/24),.15,b.z+8*sin(i*Math.PI/24))
   if(q)g.lineTo(q.x,q.y)
  }
  g.strokeStyle=color;g.lineWidth=2;g.setLineDash([6,5]);g.stroke();g.setLineDash([])
  if(b.done)continue
  let y=p.y-42
  leadHit={x:p.x,y,a}
  g.fillStyle='#061d2bef';g.fillRect(p.x-58,y-12,116,24)
  g.fillStyle=color;g.font='bold 12px monospace';g.textAlign='center'
  g.fillText('◆ '+(a.seen?a.name.toUpperCase():'UNKNOWN')+' ↗',p.x,y+4)
 }
 g.restore()
 const rival=rivalPortfolioNotice()
 const holdStatus=race?'<br><small>Hold '+held.length+'/3 • Keep one combat unit or intact outpost in each completed ring.</small>':''
 const outposts=race?frontier.filter(b=>b.done&&controlsRing(b,0,false)&&!outpostIn(b))
  .map(b=>'<button data-outpost="'+b.i+'"'+(cash<cost[9]?' disabled':'')+'>Outpost at '+b.name+' ◆ '+cost[9]+'</button>').join(''):''
 const rivalStatus=rival?'<br><small style="color:#ffac98">'+rival+'</small>':''
 if(!a){
  const html='<b>Portfolio funded</b><br>'+(rivalPortfolio?.leanStart?'Hold completed rings to keep the income. Destroy the rival HQ to win.':'Secure all three completed rings at the same time to win.')+holdStatus+outposts+rivalStatus
  if(previousIntel!==html){$('intel').innerHTML=html;previousIntel=html;$('route').textContent='PORTFOLIO • '+held.length+' OF 3 HELD'}
  return
 }
 let action=(key,title,style='')=>'<button class="'+style+'" data-action="'+key+'">'+title+'</button>'
 let title=a.seen?a.name+(addon?' · Add-on':' · Platform'):'Clear the fog'
 let body='',buttons='',duration=addon?8:18
 if(!a.seen||state!=='Secure'){
  body=!a.seen?'Transaction • Scan or scout the gold diamond.':state==='Contested'?'Contested • Drive enemies out of the ring.':a.funded?'Progress paused. Return to the ring.':addon?(ringCrew(a)>1?'Transaction • Hold this ring with two combat units. One enemy contests it.':'Transaction • Secure this shipping data add-on for FjordOps.'):'Transaction • Move a squad into the ring.'
  buttons=action('send','Send squad','primary')
 }else if(!addon&&!a.plan){
  body='Chair • Expand abroad for +5/s or improve the product for a tank and +2/s.'
  buttons=action('Markets','Markets')+action('Product','Product')
 }else if(!a.funded){
  body=addon?'Growth • Integrate into FjordOps for 160 credits and +2/s.':'Growth • '+(a.plan==='Markets'?'Launch in a new market.':'Upgrade the platform.')
  buttons=action('fund',(addon?'Integrate ◆ 80':'Invest ◆ 120'),'primary')
 }else body='Growth • Hold the ring for '+Math.ceil(duration-a.work)+'s. Keep enemies out.'
 let html='<b>'+title+'</b><br>'+body+'<br>'+buttons+action('focus','Locate')+(a.funded?'<progress max="'+duration+'" value="'+Math.floor(a.work)+'"></progress>':'')+holdStatus+outposts+rivalStatus
 if(previousIntel!==html){$('intel').innerHTML=html;previousIntel=html;$('route').textContent='NEXT FRONTIER  /  '+a.i+' OF 3 SECURED'}
}

function arenaHud(){
 const me=arena.teams[seat],alive=arena.teams.filter(t=>!t.dead).length
 const remaining=Math.ceil(me.shield-elapsed)
 $('route').textContent='HQ '+(seat+1)+'  /  '+alive+' LEFT  ·  FREE FOR ALL'
 $('report').textContent=arena.hostPaused?'Host paused the game':arena.teams.length===1?'Waiting for a rival • '+room:me.dead?'HQ lost • Spectating':remaining>0?'Buildings protected • '+remaining+'s':'Last HQ standing wins'
 if(me.dead||frontier.every(a=>a.done))$('intel').textContent=me.dead?'Watch the remaining commanders fight.':'Portfolio complete • Destroy rival HQs.'
 if($('lobby').open)$('roster').textContent=arena.teams.map((a,i)=>'HQ '+(i+1)+(i===seat?' · YOU':'')+'   '+(a.dead?'Eliminated':a.shield>elapsed?'Shield '+Math.ceil(a.shield-elapsed)+'s':'Active')).join('\n')
 if(mode)return
 for(let b of headquarters()){
  let id=localTeam(b.t),t=arena.teams[id],x=150+b.x*150/mx,y=158+b.z*158/mz
  mini.fillStyle=b.t?'#ff8b67':'#5affdf';mini.fillRect(x-11,y-11,22,22)
  mini.fillStyle='#061d2b';mini.textAlign='center';mini.font='bold 17px monospace';mini.fillText(id+1,x,y+6)
  mini.fillStyle='#ffd063';mini.fillRect(146+t.mine.x*150/mx,154+t.mine.z*158/mz,8,8)
  let p=screenPoint(t.mine.x,1,t.mine.z)
  if(p){g.save();g.fillStyle='#65400c';g.fillRect(p.x-23,p.y-10,46,16);g.font='bold 10px monospace';g.textAlign='center';g.fillStyle='#ffdc78';g.fillText('◆ ORE',p.x,p.y+2);g.restore()}
  if(!b.t&&placing>=0||t.shield>elapsed){
   g.save();g.strokeStyle=b.t?'#ff7547aa':'#26eedfbb';g.setLineDash([6,6]);g.lineWidth=2;g.beginPath()
   for(let i=0;i<=64;i++){let q=screenPoint(b.x+30*sin(i*Math.PI/32),.15,b.z+30*cos(i*Math.PI/32));if(q)g.lineTo(q.x,q.y)}
   g.stroke();g.restore()
  }
 }
}
