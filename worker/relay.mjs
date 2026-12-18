const BufferlessHex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const answer=x=>Response.json(x,{headers:{'Cache-Control':'no-store'}})
export async function relay(req,db){
if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('application/json'))return new Response('',{status:405})
const raw=await req.text()
if(raw.length>1000000)return answer({error:'World too large'})
const {code,token,op,state,input}=JSON.parse(raw),now=Date.now()
if(!/^[A-Z0-9]{8}$/.test(code)||!/^[-a-f0-9]{36}$/.test(token))return answer({error:'Invalid code'})
const q=(sql,...args)=>db.prepare(sql).bind(...args).first()
if(op==='new'){
await db.prepare("CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,owner TEXT,updated INTEGER,state TEXT)").run()
await db.prepare("CREATE TABLE IF NOT EXISTS peers(code TEXT,id TEXT,seen INTEGER,payload TEXT,PRIMARY KEY(code,id))").run()
await db.prepare("DELETE FROM rooms WHERE updated < ?").bind(now-604800000).run()
await db.prepare("DELETE FROM peers WHERE seen < ?").bind(now-60000).run()
let row=await q("INSERT OR IGNORE INTO rooms VALUES(?,?,?,?) RETURNING code",code,token,now,JSON.stringify(state))
return answer(row||{error:'Code in use. Try again'})
}
try{
if(op==='resume'){let row=await q('SELECT state FROM rooms WHERE code=? AND owner=?',code,token);return answer(row?{state:JSON.parse(row.state)}:{error:'Save not found'})}
if(op==='host'){
let row=await q('UPDATE rooms SET state=?,updated=? WHERE code=? AND owner=? RETURNING code',JSON.stringify(state),now,code,token)
if(!row)return answer({error:'World not found'})
let {results}=await db.prepare('SELECT id,payload FROM peers WHERE code=? AND seen>? ORDER BY id').bind(code,now-8500).all()
return answer({players:results.map(r=>({...JSON.parse(r.payload),session:state.arena?JSON.parse(r.payload).session:r.id}))})}
if(op==='guest'&&input&&JSON.stringify(input).length<24000){
let row=await q('SELECT state,updated FROM rooms WHERE code=?',code)
if(!row)return answer({error:'Invalid room code'})
let snapshot=JSON.parse(row.state),player=token
if(snapshot.arena){
 player=BufferlessHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code+token)))
 input.session=player
}
await db.prepare('INSERT OR REPLACE INTO peers VALUES(?,?,?,?)').bind(code,token,now,JSON.stringify(input)).run()
snapshot.answers={[player]:snapshot.answers?.[player]};return answer({player,state:snapshot,online:now-row.updated<8500})
}
}catch{}
return answer({error:'World unavailable'})
}
