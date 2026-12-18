import {DatabaseSync} from "node:sqlite"
import {relay} from "./worker/relay.mjs"
import assert from "node:assert/strict"
const conn=new DatabaseSync(':memory:')
const db={prepare(sql){const stmt=conn.prepare(sql);return {run:()=>stmt.run(),bind:(...args)=>({first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)})}}}
const owner=crypto.randomUUID(),code="AABB7733"
async function call(op,token=owner,input={},state={time:300}){
const res=await relay(new Request("https://test.invalid/sync",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,op,token,input,state})}),db)
return res.json()}
assert.equal((await call("new")).code,code)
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
