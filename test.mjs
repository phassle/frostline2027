import {DatabaseSync} from "node:sqlite"
import {relay} from "./worker/relay.mjs"
import assert from "node:assert/strict"
const conn=new DatabaseSync(':memory:')
const db={prepare(sql){const stmt=conn.prepare(sql);return {run:()=>stmt.run(),bind:(...args)=>({first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)})}}}
const owner=crypto.randomUUID()
let code
async function call(op,token=owner,input={},state={time:300}){
const res=await relay(new Request("https://test.invalid/sync",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:op==='new'?undefined:code,op,token,input,state})}),db)
return res.json()}
code=(await call("new")).code
assert.match(code,/^[A-F0-9]{16}$/)
let ids=Array.from({length:64},()=>crypto.randomUUID())
for(let n=0;n<10;n++){
let rows=await Promise.all(ids.map((id,i)=>call("guest",id,{i,stamp:n+1})))
assert(rows.every(r=>r.state.time===300))
let host=await call("host")
assert.equal(host.players.length,64);assert.equal(new Set(host.players.map(a=>a.session)).size,64)
assert(host.players.every(i=>i.stamp===n+1))}
assert((await call('host',ids[0])).error)
assert.equal((await call('resume')).state.time,300)
console.log("64 simulated guests, 10 rounds, persistence and host permissions OK")
const world={arena:{teams:[{key:'host'}]},answers:{}}
await call('host',owner,{},world)
const token=crypto.randomUUID()
const guest=await call('guest',token,{session:'host',stamp:1})
assert(guest.player&&guest.player!==token&&guest.player!=='host')
let lobby=await call('host',owner,{},world)
assert(lobby.players.some(i=>i.session===guest.player))
assert.equal((await call('guest',token,{stamp:2})).player,guest.player)
console.log('Guest identity and rejoin OK')

async function relayResult(payload,{raw,headers={},limits={}}={}){
  return relay(new Request('https://test.invalid/sync',{
    method:'POST',headers:{'Content-Type':'application/json',...headers},body:raw??JSON.stringify(payload)
  }),db,limits)
}
const malformed=await relayResult(null,{raw:'{'})
assert.equal(malformed.status,400)
assert.deepEqual(await malformed.json(),{error:'Invalid JSON request'})
assert.equal((await relayResult(null)).status,400)
assert.equal((await relayResult([])).status,400)
assert.equal((await relayResult({op:'guest',code,token,input:[] })).status,400)
assert.equal((await relayResult(null,{raw:' '.repeat(1000001)})).status,413)
const legacyState={time:24}
const legacyCode='AABB7733'
conn.prepare('INSERT INTO rooms VALUES(?,?,?,?)').run(legacyCode,owner,Date.now(),JSON.stringify(legacyState))
assert.deepEqual((await (await relayResult({op:'guest',code:legacyCode,token,input:{}})).json()).state,{...legacyState,answers:{}})
assert.deepEqual((await (await relayResult({op:'resume',code:legacyCode,token:owner})).json()).state,legacyState)
const oldCreate=async code=>await (await relayResult({op:'new',code,token:owner,state:legacyState})).json()
assert.deepEqual(await oldCreate(legacyCode),await oldCreate('AABB7734'))
const created=await (await relayResult({op:'new',token:owner,state:legacyState})).json()
assert.match(created.code,/^[A-F0-9]{16}$/)
assert.notEqual(created.code,code)
const burst=Array.from({length:30},(_,i)=>({n:i+1}))
assert.equal((await relayResult({op:'guest',code,token,input:{cmds:burst}})).status,200)
const afterBound=(await call('host',owner,{},world)).players.find(i=>i.session===guest.player)
assert.deepEqual(afterBound.cmds,burst.slice(0,25))
assert.equal((await relayResult({op:'guest',code,token,input:{stamp:'x'.repeat(24000)}})).status,413)
const seen=[]
const allow={limit:async ({key})=>(seen.push(key),{success:true})}
const deny={limit:async ({key})=>(seen.push(key),{success:false})}
const ip={'CF-Connecting-IP':'192.0.2.12'}
const exhausted=await relayResult(null,{raw:'{',headers:ip,limits:{SYNC_LIMIT:deny}})
assert.equal(exhausted.status,429)
assert.equal(exhausted.headers.get('Retry-After'),'10')
assert.equal((await relayResult({op:'new',token:owner,state:legacyState},{headers:ip,limits:{SYNC_LIMIT:allow,ROOM_CREATE_LIMIT:deny}})).status,429)
assert.deepEqual(seen,['frostline/sync/192.0.2.12','frostline/sync/192.0.2.12','frostline/create/192.0.2.12'])
console.log('Relay: JSON/body limits, server room codes, compatibility, command cap, and rate-limit contract OK')
