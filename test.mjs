import {DatabaseSync} from "node:sqlite"
import {relay} from "./worker/relay.mjs"
import assert from "node:assert/strict"

const conn=new DatabaseSync(':memory:')
const db={prepare(sql){const stmt=conn.prepare(sql);return {run:()=>stmt.run(),bind:(...args)=>({first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)})}}}
const owner=crypto.randomUUID(),team=key=>({key,x:0,z:0,mine:{x:1,z:1},rally:{x:0,z:0},jobs:[],frontier:[]})
const state={units:[],time:300}
const arena=teams=>({units:[],outcome:null,arena:{size:104,teams:teams.map(team)}})
async function request(payload,{raw,headers={},limits={}}={}){
  return relay(new Request('https://test.invalid/sync',{
    method:'POST',headers:{'Content-Type':'application/json',...headers},body:raw??JSON.stringify(payload)
  }),db,limits)
}
const call=async (op,code,token,input,state,opts)=>(await request({op,code,token,input,state},opts)).json()
const newRoom=async state=>{
  const result=await call('new',undefined,owner,undefined,state)
  assert.match(result.code,/^[A-F0-9]{16}$/)
  return result.code
}
const ids=Array.from({length:64},()=>crypto.randomUUID())
const rooms=await Promise.all(Array.from({length:10},()=>newRoom(state)))
for(let n=0;n<10;n++){
  let rows=await Promise.all(ids.map((id,i)=>call('guest',rooms[Math.floor(i/7)],id,{stamp:n+1})))
  assert(rows.every(r=>r.state.time===300))
  let hosts=await Promise.all(rooms.map(code=>call('host',code,owner,undefined,state)))
  let players=hosts.flatMap(h=>h.players)
  assert.equal(players.length,64)
  assert.equal(new Set(players.map(a=>a.session)).size,64)
  assert(players.every(i=>i.stamp===n+1))
  assert(hosts.every(h=>h.players.length<=7))
}
assert((await call('host',rooms[0],ids[0],undefined,state)).error)
assert.deepEqual((await call('resume',rooms[0],owner)).state,state)
console.log('64 simulated guests in 10 independent rooms, 10 rounds and host permissions OK')

const code=await newRoom({...arena(['host']),answers:{legacy:'signaling'},offer:{type:'offer'}})
assert.deepEqual((await call('resume',code,owner)).state,arena(['host']))
const ghost=crypto.randomUUID()
assert.equal((await request({op:'guest',code,token:ghost,input:{}})).status,400)
assert.equal((await request({op:'guest',code,token:ghost,input:{stamp:'1'}})).status,400)
assert.equal(conn.prepare('SELECT count(*) AS total FROM peers WHERE code=?').get(code).total,0)
conn.prepare('INSERT INTO peers VALUES(?,?,?,?)').run(code,ghost,Date.now(),JSON.stringify({session:'a'.repeat(64),direct:true}))
assert.deepEqual((await call('host',code,owner,undefined,arena(['host']))).players,[])
const entrants=Array.from({length:9},()=>crypto.randomUUID())
const attempts=await Promise.all(entrants.map(token=>call('guest',code,token,{session:'host',stamp:1})))
const seated=attempts.map((result,i)=>({result,token:entrants[i]})).filter(x=>x.result.player)
assert.equal(seated.length,7)
assert.equal(attempts.filter(x=>x.error==='Room is full (8 players including the host).').length,2)
assert(seated.every(x=>x.result.player!==x.token&&x.result.player!=='host'))
const full=arena(['host',...seated.map(x=>x.result.player)])
const token=seated[0].token,player=seated[0].result.player
let host=await call('host',code,owner,undefined,{...full,answers:{legacy:'signaling'},offer:{type:'offer'}})
assert.equal(host.players.length,7)
assert(host.players.some(x=>x.session===player))
assert.equal((await call('guest',code,token,{stamp:2})).player,player)
conn.prepare('UPDATE peers SET seen=0 WHERE code=?').run(code)
assert.equal((await call('guest',code,token,{stamp:3})).player,player,'existing arena seat survives expiry')
assert.equal((await call('guest',code,crypto.randomUUID(),{stamp:1})).error,'Room is full (8 players including the host).')
const hiddenPeer=seated[1].result.player
const privateState={...full,peerSession:hiddenPeer,ack:41,acks:{[player]:1,[hiddenPeer]:41},locks:[[1,player],[2,hiddenPeer]]}
await call('host',code,owner,undefined,privateState)
const guestView=(await call('guest',code,token,{stamp:3})).state
assert.equal(guestView.peerSession,undefined)
assert.equal(guestView.ack,undefined)
assert.deepEqual(guestView.acks,{[player]:1})
assert.deepEqual(guestView.locks,[[1,player],[2,'']])
assert.deepEqual((await call('resume',code,owner)).state,privateState)
await call('host',code,owner,undefined,full)
const activeCoop=rooms[0]
assert.equal((await call('guest',activeCoop,crypto.randomUUID(),{stamp:1})).error,'Room is full (8 players including the host).')
conn.prepare('UPDATE peers SET seen=0 WHERE code=? AND id=?').run(activeCoop,ids[0])
assert((await call('guest',activeCoop,crypto.randomUUID(),{stamp:1})).player,'an inactive co-op seat is reclaimed')
assert.equal((await call('guest',code,owner,{})).error,'Invalid room code')
const arenaWithMany=arena(['host',...seated.map(x=>x.result.player),'1'.repeat(64)])
const oldFull='BBAC7733'
conn.prepare('INSERT INTO rooms VALUES(?,?,?,?)').run(oldFull,owner,Date.now(),JSON.stringify(arenaWithMany))
assert.equal((await call('resume',oldFull,owner)).state.arena.teams.length,9)
assert.equal((await call('guest',oldFull,crypto.randomUUID(),{stamp:1})).error,'Room is full (8 players including the host).')
assert.equal((await call('host',oldFull,owner,undefined,arenaWithMany)).error,undefined)
assert.equal((await call('new',undefined,owner,undefined,arenaWithMany)).error,'Invalid world state')
const saved=await call('resume',code,owner)
assert.equal(saved.state.answers,undefined)
assert.equal(saved.state.offer,undefined)
console.log('Atomic room cap, rejoin, active co-op seats, legacy world compatibility and signaling retirement OK')

const malformed=await request(null,{raw:'{'})
assert.equal(malformed.status,400)
assert.deepEqual(await malformed.json(),{error:'Invalid JSON request'})
assert.equal((await request(null)).status,400)
assert.equal((await request([])).status,400)
assert.equal((await request({op:'guest',code,token,input:[]})).status,400)
assert.equal((await request(null,{raw:' '.repeat(1000001)})).status,413)
const legacyState={units:[],time:24}
const legacyCode='AABB7733'
conn.prepare('INSERT INTO rooms VALUES(?,?,?,?)').run(legacyCode,owner,Date.now(),JSON.stringify(legacyState))
assert.deepEqual((await call('guest',legacyCode,token,{stamp:1})).state,legacyState)
assert.deepEqual((await call('resume',legacyCode,owner)).state,legacyState)
assert.deepEqual(await call('new',legacyCode,owner,undefined,legacyState),await call('new','AABB7734',owner,undefined,legacyState))
assert.notEqual(await newRoom(legacyState),code)
const withPerks={...state,serial:1,units:[[1,1,0,2,3,200,.5,0,null,null,null,false,7,3]],
  rivalPortfolio:{cash:800,rally:{x:1,z:2},frontier:[],jobs:[],runnerIds:[1],guardIds:[null,1,null]}}
const perksCode=await newRoom(withPerks)
assert.deepEqual((await call('resume',perksCode,owner)).state,withPerks)
const finalState={...full,outcome:1,arena:{...full.arena,winner:0}}
assert.equal((await call('host',code,owner,undefined,finalState)).error,undefined)
assert.equal((await call('guest',code,token,{stamp:3})).state.arena.winner,0)
assert.equal((await call('guest',code,crypto.randomUUID(),{stamp:1})).error,'Match over. Join a new room.')
await call('host',code,owner,undefined,full)
const bad=[
  {units:'not-an-array'}, {units:[[1,999,0,0,0,1,1,1]]}, {units:Array.from({length:4097},(_,i)=>[i+1,0,0,0,0,1,1,1])},
  {units:[[1,1,0,4e99,0,1,1,1]]}, {units:[],arena:{teams:[null],size:104}},
  {units:[],meta:Array.from({length:21}).reduce(v=>[v],0)}, {units:[],jobs:[null]},
  {units:[],frontier:[{name:'bad < name',x:0,z:0,i:0}]},
  {units:[],frontier:[{name:'FjordOps',plan:'bad < plan',x:0,z:0,i:0}]}, {units:[],loot:[]},
  {units:[],acks:{one:[]}}, {units:[],serial:'1'}, {units:[],cash:'100'},
  {...full,arena:{...full.arena,teams:full.arena.teams.map(t=>({...t,jobs:'pending'}))}},
  {...full,arena:{...full.arena,teams:full.arena.teams.map(t=>({...t,frontier:[null]}))}},
  {...full,arena:{...full.arena,teams:full.arena.teams.map(t=>({...t,grid:[]}))}}
]
for(const snapshot of bad) assert.equal((await request({op:'host',code,token:owner,state:snapshot})).status,400)
assert.deepEqual((await call('resume',code,owner)).state,full,'rejected snapshots leave last good state untouched')
const burst=Array.from({length:30},(_,i)=>({n:i+1,op:'scan',spare:true}))
assert.equal((await request({op:'guest',code,token,input:{
  cmds:burst,session:'host',stamp:4,drive:1,dx:1,dz:0,y:.77,tilt:.2,shot:false,offer:{type:'offer'},direct:true,noise:{junk:1}
}})).status,200)
const afterBound=(await call('host',code,owner,undefined,full)).players.find(i=>i.session===player)
assert.deepEqual(afterBound,{session:player,stamp:4,drive:1,dx:1,dz:0,y:.77,tilt:.2,shot:false,cmds:burst.slice(0,25).map(({n,op})=>({n,op}))})
const control=await call('guest',code,token,{stamp:5,drive:0,dx:3,shot:'wrong',cmds:[
  {n:26,ids:[1,1,0,'2',3],p:{x:2,z:5,untrusted:true},target:3},
  {n:27,op:'buy',k:1}, {n:28,op:'stop',ids:[1]}, {n:29,op:'unknown'}, {n:30,op:'buy',k:9}
]})
assert.equal(control.player,player)
const moves=(await call('host',code,owner,undefined,full)).players.find(i=>i.session===player)
assert.deepEqual(moves,{session:player,stamp:5,cmds:[
  {n:26,ids:[1,3],p:{x:2,z:5},target:3},{n:27,op:'buy',k:1},{n:28,op:'stop',ids:[1]}
]})
assert.equal((await request({op:'guest',code,token,input:{stamp:'x'.repeat(24000)}})).status,413)

const seen=[]
const allow={limit:async ({key})=>(seen.push(key),{success:true})}
const deny={limit:async ({key})=>(seen.push(key),{success:false})}
const ip={'CF-Connecting-IP':'192.0.2.12'}
const exhausted=await request(null,{raw:'{',headers:ip,limits:{SYNC_LIMIT:deny}})
assert.equal(exhausted.status,429)
assert.equal(exhausted.headers.get('Retry-After'),'10')
assert.equal((await request({op:'new',token:owner,state:legacyState},{headers:ip,limits:{SYNC_LIMIT:allow,ROOM_CREATE_LIMIT:deny}})).status,429)
const opts={headers:ip,limits:{GUEST_JOIN_LIMIT:deny}}
assert.equal((await request({op:'guest',code:'DOESNTEX',token,input:{}},opts)).status,429)
assert.equal((await request({op:'guest',code,token:crypto.randomUUID(),input:{}},opts)).status,429)
assert.equal((await request({op:'guest',code,token,input:{}},opts)).status,200)
assert.deepEqual(seen,['frostline/sync/192.0.2.12','frostline/sync/192.0.2.12','frostline/create/192.0.2.12',
                       'frostline/join/192.0.2.12','frostline/join/192.0.2.12'])
console.log('Relay: JSON/body and snapshot bounds, canonical commands, server room codes, initial join and rate-limit contracts OK')
