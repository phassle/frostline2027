const BufferlessHex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const answer=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store',...headers}})
const ROOM_CODE=/^(?:[A-Z0-9]{8}|[A-F0-9]{16})$/
const ROOM_TOKEN=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const SYNC_MAX_BYTES=1000000
const RELAY_MAX_COMMANDS=25
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const ROOM_MAX_PLAYERS=8, LEGACY_MAX_TEAMS=128, MAX_WORLD_UNITS=4096, MAX_GUEST_BYTES=24000
const PEER_FRESH_MS=8500
const isId=value=>Number.isSafeInteger(value)&&value>0
const validStamp=isId
const inRange=(value,min,max)=>typeof value==='number'&&Number.isFinite(value)&&value>=min&&value<=max
const pointOk=value=>record(value)&&inRange(value.x,-65536,65536)&&inRange(value.z,-65536,65536)
const idList=value=>Array.isArray(value)?[...new Set(value.slice(0,512).filter(isId))]:[]
const smallPoint=value=>pointOk(value)?{x:value.x,z:value.z}:null
const sessionOk=value=>typeof value==='string'&&(value==='host'||ROOM_TOKEN.test(value)||/^[a-f0-9]{64}$/.test(value))

function safeTree(value,depth=0,budget={left:120000}){
  if(depth>20||--budget.left<0)return false
  if(typeof value==='number')return Number.isFinite(value)
  if(Array.isArray(value))return value.length<=MAX_WORLD_UNITS&&value.every(v=>safeTree(v,depth+1,budget))
  if(record(value)){
    const keys=Object.keys(value)
    return keys.length<=MAX_WORLD_UNITS&&keys.every(key=>key.length<=128&&
      key!=='__proto__'&&key!=='constructor'&&key!=='prototype'&&safeTree(value[key],depth+1,budget))
  }
  return typeof value!=='string'||value.length<=24000
}
const finiteFields=(obj,keys)=>keys.every(key=>obj[key]==null||Number.isFinite(obj[key]))
const jobsOk=jobs=>Array.isArray(jobs)&&jobs.length<=32&&jobs.every(j=>record(j)&&[0,1].includes(j.k)&&Number.isFinite(j.time))
const frontierOk=sites=>Array.isArray(sites)&&sites.length<=32&&sites.every(site=>pointOk(site)&&
  typeof site.name==='string'&&/^[\p{L}\p{N} ._-]{1,60}$/u.test(site.name)&&
  Number.isInteger(site.i)&&inRange(site.i,0,31)&&(site.plan==null||['','Markets','Product'].includes(site.plan))&&finiteFields(site,['work']))
const valuesOk=base=>(base.jobs==null||jobsOk(base.jobs))&&(base.frontier==null||frontierOk(base.frontier))&&
  (base.rally==null||pointOk(base.rally))&&finiteFields(base,['cash','deliveries','radarReady','radarUntil','grid'])
const integerIdsOk=ids=>Array.isArray(ids)&&ids.every(isId)
function withoutSignaling(state){
  delete state.answers
  delete state.offer
  return state
}
function matchStateOk(state,{maxTeams=LEGACY_MAX_TEAMS}={}){
  if(!record(state)||!Array.isArray(state.units)||state.units.length>MAX_WORLD_UNITS||!safeTree(state)||!valuesOk(state)||
    !finiteFields(state,['elapsed','next','wave','players'])||(state.serial!=null&&(!Number.isSafeInteger(state.serial)||state.serial<0))||
    (state.acks!=null&&(!record(state.acks)||!Object.values(state.acks).every(n=>Number.isSafeInteger(n)&&n>=0)))||
    (state.loot!=null&&(!Array.isArray(state.loot)||state.loot.length<3||state.loot.length>16||
      !state.loot.every(item=>pointOk(item)&&Number.isInteger(item.i)&&inRange(item.i,0,15)&&Number.isFinite(item.open))))||
    (state.lastPickup!=null&&(!record(state.lastPickup)||!Number.isInteger(state.lastPickup.i)||!inRange(state.lastPickup.i,0,2)))||
    (state.rivalPlan!=null&&!record(state.rivalPlan)))return false
  if(state.rivalPortfolio!=null){
    const rival=state.rivalPortfolio
    if(!record(rival)||!valuesOk(rival)||!frontierOk(rival.frontier)||!jobsOk(rival.jobs)||!integerIdsOk(rival.runnerIds)||
      (rival.guardIds!=null&&(!Array.isArray(rival.guardIds)||!rival.guardIds.every(id=>id===null||isId(id))))||
      (rival.paidTrainedIds!=null&&!integerIdsOk(rival.paidTrainedIds))||
      (rival.buildLog!=null&&!Array.isArray(rival.buildLog)))return false
  }
  const {arena}=state
  if(arena!=null){
    if(!record(arena)||!inRange(arena.size,1,4096)||!Array.isArray(arena.teams)||
      arena.teams.length<1||arena.teams.length>maxTeams||arena.teams[0]?.key!=='host'||
      new Set(arena.teams.map(t=>t?.key)).size!==arena.teams.length||
      !arena.teams.every(t=>record(t)&&sessionOk(t.key)&&pointOk(t)&&pointOk(t.mine)&&valuesOk(t)&&finiteFields(t,['shield'])))return false
  }
  if(state.elapsed!=null&&!inRange(state.elapsed,0,1e9))return false
  if(state.locks!=null&&(!Array.isArray(state.locks)||!state.locks.every(lock=>Array.isArray(lock)&&isId(lock[0])&&sessionOk(lock[1]))))return false
  const ids=new Set(), maxTeam=(arena?.teams.length??2)-1
  for(const row of state.units){
    if(!Array.isArray(row)||row.length<8||row.length>20||!isId(row[0])||ids.has(row[0])||
      (state.serial!=null&&row[0]>state.serial)||
      !Number.isInteger(row[1])||!inRange(row[1],0,9)||!Number.isInteger(row[2])||!inRange(row[2],0,maxTeam)||
      !inRange(row[3],-65536,65536)||!inRange(row[4],-65536,65536)||!Number.isFinite(row[5])||
      !Number.isFinite(row[6])||!Number.isFinite(row[7])||(row[8]!=null&&!pointOk(row[8]))||
      (row[12]!=null&&(!Number.isInteger(row[12])||!inRange(row[12],0,7)))||
      (row[13]!=null&&(!Number.isInteger(row[13])||!inRange(row[13],0,3))))return false
    ids.add(row[0])
  }
  return true
}
function relayCommand(c){
  if(!record(c)||!isId(c.n))return null
  const {op,n,k,site,plan,id,target}=c,p=smallPoint(c.p)
  if(op==='stop')return {n,op,ids:idList(c.ids)}
  if(op==='scan'||op==='cancel')return {n,op}
  if(op==='rally'&&p)return {n,op,p}
  if((op==='repair'||op==='sell')&&isId(id))return {n,op,id}
  if(op==='outpost'&&Number.isInteger(site)&&inRange(site,0,2))return {n,op,site}
  if(op==='deal'&&Number.isInteger(site)&&inRange(site,0,2)&&['Markets','Product','fund'].includes(plan))return {n,op,site,plan}
  if((op==null||op==='buy')&&[0,1,2,3,5,6,7].includes(k)){
    if(k<2)return {n,op:'buy',k}
    if(p)return {n,op:'buy',k,p}
  }
  if(op==null&&p&&Array.isArray(c.ids))return {n,ids:idList(c.ids),p,...(isId(target)?{target}:{})}
  return null
}
function guestControls(input,session){
  const payload={session}
  if(validStamp(input.stamp))payload.stamp=input.stamp
  if(isId(input.drive))payload.drive=input.drive
  if(inRange(input.dx,-2,2))payload.dx=input.dx
  if(inRange(input.dz,-2,2))payload.dz=input.dz
  if(inRange(input.y,-1e9,1e9))payload.y=input.y
  if(inRange(input.tilt,-1,1))payload.tilt=input.tilt
  if(typeof input.shot==='boolean')payload.shot=input.shot
  payload.cmds=Array.isArray(input.cmds)?input.cmds.slice(0,RELAY_MAX_COMMANDS).map(relayCommand).filter(Boolean):[]
  return payload
}
const admitPeer=`WITH room_state AS (
    SELECT state FROM rooms WHERE code=?1 AND owner<>?2
  ), seats AS (
    SELECT json_extract(team.value,'$.key') AS session FROM room_state, json_each(state,'$.arena.teams') AS team
  ), active_peers AS (
    SELECT id, json_extract(payload,'$.session') AS session FROM peers WHERE code=?1 AND seen>?5
      AND json_type(payload,'$.stamp')='integer' AND json_extract(payload,'$.stamp') BETWEEN 1 AND 9007199254740991
  )
  INSERT INTO peers(code,id,seen,payload)
  SELECT ?1,?2,?3,?4 FROM room_state
  WHERE EXISTS (SELECT 1 FROM seats WHERE session=?6)
    OR EXISTS (SELECT 1 FROM active_peers WHERE id=?2)
    OR max(1,(SELECT count(*) FROM seats))+
      (SELECT count(*) FROM active_peers WHERE NOT EXISTS (SELECT 1 FROM seats WHERE seats.session=active_peers.session))<?7
  ON CONFLICT(code,id) DO UPDATE SET seen=excluded.seen,payload=excluded.payload
  RETURNING id`


async function relayInput(req){
  if(Number(req.headers.get('content-length'))>SYNC_MAX_BYTES)return {tooLarge:true}
  const reader=req.body?.getReader()
  if(!reader)return {}
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let bytes=0,text=''
  try{
    for(;;){
      const part=await reader.read()
      if(part.done)break
      bytes+=part.value.byteLength
      if(bytes>SYNC_MAX_BYTES){await reader.cancel();return {tooLarge:true}}
      text+=decoder.decode(part.value,{stream:true})
    }
    const value=JSON.parse(text+decoder.decode())
    return record(value)?{value}:{}
  }catch{return {}}
  finally{reader.releaseLock()}
}
async function allowRelayRequest(req,binding,key){
  if(!binding)return true // local or standalone test harness
  const ip=req.headers.get('CF-Connecting-IP')
  return !!(await binding.limit({key:'frostline/'+key+'/'+(ip||'unknown')}))?.success
}
function relayThrottled(){
  return answer({error:'Too many requests. Try again shortly.'},429,{'Retry-After':'10'})
}
export async function relay(req,db,limits={}){
  if(req.method!=='POST'||req.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return new Response('',{status:405})
  try{
    // One shared bucket across all hostnames; do not key on mutable room or token input.
    if(!await allowRelayRequest(req,limits.SYNC_LIMIT,'sync'))return relayThrottled()
    const {value,tooLarge}=await relayInput(req)
    if(tooLarge)return answer({error:'World too large'},413)
    if(!value)return answer({error:'Invalid JSON request'},400)
    const {code,token,op,state,input}=value,now=Date.now()
    if(typeof token!=='string'||!ROOM_TOKEN.test(token))return answer({error:'Invalid code'},400)
    if(op!=='new'&&(typeof code!=='string'||!ROOM_CODE.test(code)))return answer({error:'Invalid code'},400)
    const q=(sql,...args)=>db.prepare(sql).bind(...args).first()
    if(op==='new'){
      // An older open tab cannot safely create: it would keep using its locally proposed code.
      if(code!==undefined)return answer({error:'Reload Frostline to create a room'})
      if(!matchStateOk(state,{maxTeams:ROOM_MAX_PLAYERS}))return answer({error:'Invalid world state'},400)
      if(!await allowRelayRequest(req,limits.ROOM_CREATE_LIMIT,'create'))return relayThrottled()
      await db.prepare("CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,owner TEXT,updated INTEGER,state TEXT)").run()
      await db.prepare("CREATE TABLE IF NOT EXISTS peers(code TEXT,id TEXT,seen INTEGER,payload TEXT,PRIMARY KEY(code,id))").run()
      await db.prepare("DELETE FROM rooms WHERE updated < ?").bind(now-604800000).run()
      await db.prepare("DELETE FROM peers WHERE seen < ?").bind(now-60000).run()
      const snapshot=JSON.stringify(withoutSignaling(state))
      for(let attempt=0;attempt<3;attempt++){
        const generated=BufferlessHex(crypto.getRandomValues(new Uint8Array(8))).toUpperCase()
        const row=await q("INSERT OR IGNORE INTO rooms VALUES(?,?,?,?) RETURNING code",generated,token,now,snapshot)
        if(row)return answer(row)
      }
      return answer({error:'World unavailable'},503)
    }
    if(op==='resume'){
      const row=await q('SELECT state FROM rooms WHERE code=? AND owner=?',code,token)
      if(!row)return answer({error:'Save not found'})
      const saved=JSON.parse(row.state)
      if(!matchStateOk(saved))return answer({error:'Saved world unavailable'})
      return answer({state:withoutSignaling(saved)})
    }
    if(op==='host'){
      if(!matchStateOk(state))return answer({error:'Invalid world state'},400)
      withoutSignaling(state)
      const teams=state.arena?.teams.length??0
      const row=await q(`UPDATE rooms SET state=?,updated=? WHERE code=? AND owner=?
        AND coalesce(json_type(state,'$.arena')='object',0)=?
        AND max(8,coalesce(json_array_length(state,'$.arena.teams'),0))>=? RETURNING code`,
      JSON.stringify(state),now,code,token,Number(Boolean(teams)),teams)
      if(!row)return answer({error:'World unavailable'})
      const {results}=await db.prepare(`SELECT id,payload FROM peers WHERE code=? AND seen>?
        AND json_type(payload,'$.stamp')='integer' AND json_extract(payload,'$.stamp') BETWEEN 1 AND 9007199254740991
        ORDER BY id LIMIT ?`)
        .bind(code,now-PEER_FRESH_MS,Math.max(ROOM_MAX_PLAYERS,teams)-1).all()
      return answer({players:results.flatMap(r=>{
        const payload=JSON.parse(r.payload)
        const session=state.arena?payload.session:r.id
        return sessionOk(session)&&session!=='host'?[guestControls(payload,session)]:[]
      })})
    }
    if(op==='guest'){
      if(!record(input))return answer({error:'Invalid guest input'},400)
      if(new TextEncoder().encode(JSON.stringify(input)).byteLength>=MAX_GUEST_BYTES)return answer({error:'Guest input too large'},413)
      const row=await q(`SELECT state,updated,
        EXISTS(SELECT 1 FROM peers WHERE code=rooms.code AND id=? AND seen>?
          AND json_type(payload,'$.stamp')='integer' AND json_extract(payload,'$.stamp') BETWEEN 1 AND 9007199254740991) AS is_returning
        FROM rooms WHERE code=? AND owner<>?`,token,now-PEER_FRESH_MS,code,token)
      if(!row){
        if(!await allowRelayRequest(req,limits.GUEST_JOIN_LIMIT,'join'))return relayThrottled()
        return answer({error:'Invalid room code'})
      }
      const snapshot=JSON.parse(row.state)
      if(!matchStateOk(snapshot))return answer({error:'Saved world unavailable'})
      const online=now-row.updated<PEER_FRESH_MS
      const player=snapshot.arena?BufferlessHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code+token))):token
      // An existing arena participant can read the final result while an ended
      // or offline room does not reserve fresh guest slots.
      const wasSeated=snapshot.arena?.teams.some(team=>team.key===player)
      if(!wasSeated&&!row.is_returning&&!await allowRelayRequest(req,limits.GUEST_JOIN_LIMIT,'join'))return relayThrottled()
      if(snapshot.arena&&!wasSeated){
        if(!online)return answer({error:'Host offline. Ask the host to resume.'})
        if(snapshot.outcome!=null)return answer({error:'Match over. Join a new room.'})
      }
      if(validStamp(input.stamp)){
        const payload=JSON.stringify(guestControls(input,player))
        const admitted=await q(admitPeer,code,token,now,payload,now-PEER_FRESH_MS,player,ROOM_MAX_PLAYERS)
        if(!admitted)return answer({error:'Room is full (8 players including the host).'})
      }else if(!wasSeated&&!row.is_returning){
        return answer({error:'Invalid guest input'},400)
      }
      withoutSignaling(snapshot)
      delete snapshot.peerSession
      delete snapshot.ack
      if(record(snapshot.acks))snapshot.acks={[player]:snapshot.acks[player]}
      if(Array.isArray(snapshot.locks))snapshot.locks=snapshot.locks.map(([id,session])=>[id,session===player?player:''])
      return answer({player,state:snapshot,online})
    }
    return answer({error:'Invalid operation'},400)
  }catch{return answer({error:'World unavailable'})}
}
