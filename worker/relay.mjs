const BufferlessHex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const answer=(value,status=200,headers={})=>Response.json(value,{status,headers:{'Cache-Control':'no-store',...headers}})
const ROOM_CODE=/^(?:[A-Z0-9]{8}|[A-F0-9]{16})$/
const ROOM_TOKEN=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
const SYNC_MAX_BYTES=1000000
const RELAY_MAX_COMMANDS=25
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)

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
      if(!record(state))return answer({error:'Invalid world state'},400)
      if(!await allowRelayRequest(req,limits.ROOM_CREATE_LIMIT,'create'))return relayThrottled()
      await db.prepare("CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,owner TEXT,updated INTEGER,state TEXT)").run()
      await db.prepare("CREATE TABLE IF NOT EXISTS peers(code TEXT,id TEXT,seen INTEGER,payload TEXT,PRIMARY KEY(code,id))").run()
      await db.prepare("DELETE FROM rooms WHERE updated < ?").bind(now-604800000).run()
      await db.prepare("DELETE FROM peers WHERE seen < ?").bind(now-60000).run()
      const snapshot=JSON.stringify(state)
      for(let attempt=0;attempt<3;attempt++){
        const generated=BufferlessHex(crypto.getRandomValues(new Uint8Array(8))).toUpperCase()
        const row=await q("INSERT OR IGNORE INTO rooms VALUES(?,?,?,?) RETURNING code",generated,token,now,snapshot)
        if(row)return answer(row)
      }
      return answer({error:'World unavailable'},503)
    }
    if(op==='resume'){
      const row=await q('SELECT state FROM rooms WHERE code=? AND owner=?',code,token)
      return answer(row?{state:JSON.parse(row.state)}:{error:'Save not found'})
    }
    if(op==='host'){
      if(!record(state))return answer({error:'Invalid world state'},400)
      const row=await q('UPDATE rooms SET state=?,updated=? WHERE code=? AND owner=? RETURNING code',JSON.stringify(state),now,code,token)
      if(!row)return answer({error:'World not found'})
      const {results}=await db.prepare('SELECT id,payload FROM peers WHERE code=? AND seen>? ORDER BY id').bind(code,now-8500).all()
      return answer({players:results.map(r=>{
        const payload=JSON.parse(r.payload)
        return {...payload,cmds:Array.isArray(payload.cmds)?payload.cmds.slice(0,RELAY_MAX_COMMANDS):[],session:state.arena?payload.session:r.id}
      })})
    }
    if(op==='guest'){
      if(!record(input))return answer({error:'Invalid guest input'},400)
      if(Array.isArray(input.cmds))input.cmds=input.cmds.slice(0,RELAY_MAX_COMMANDS)
      else delete input.cmds
      if(JSON.stringify(input).length>=24000)return answer({error:'Guest input too large'},413)
      const row=await q('SELECT state,updated FROM rooms WHERE code=?',code)
      if(!row)return answer({error:'Invalid room code'})
      const snapshot=JSON.parse(row.state)
      let player=token
      if(snapshot.arena){
        player=BufferlessHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code+token)))
        input.session=player
      }
      await db.prepare('INSERT OR REPLACE INTO peers VALUES(?,?,?,?)').bind(code,token,now,JSON.stringify(input)).run()
      snapshot.answers={[player]:snapshot.answers?.[player]}
      return answer({player,state:snapshot,online:now-row.updated<8500})
    }
    return answer({error:'Invalid operation'},400)
  }catch{return answer({error:'World unavailable'})}
}
