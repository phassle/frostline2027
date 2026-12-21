import {writeFile,readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'

const dry=process.argv.includes('--dry-run')
const name='frostline2027'
const database=name+'-rooms'
const {CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:token}=process.env
const cfg='dist/wrangler.json'
const databasePath='https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database'
async function databaseRequest(create=false){
  const res=await fetch(databasePath+(create?'':'?name='+database),{
    method:create?'POST':'GET',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:create?JSON.stringify({name:database}):undefined,
    signal:AbortSignal.timeout(20000)
  })
  const data=await res.json()
  if(!res.ok||!data.success)throw Error('Cloudflare D1 request failed (HTTP '+res.status+'). Check the account and D1 Edit permission.')
  return data.result
}
// Validate the schema against the relay before provisioning a fresh public database.
const source=await readFile('worker/relay.mjs','utf8')
const schema=Array.from(source.matchAll(/db\.prepare\("(CREATE TABLE IF NOT EXISTS [^"]+)"\)/g),m=>m[1])
assert.equal(schema.length,2,'Update D1 setup for the new relay schema')
let id='00000000-0000-4000-8000-000000000000'
if(!dry){
  assert(token&&/^[a-f0-9]{32}$/i.test(account||''),'Set the Cloudflare account ID and API token in GitHub Actions secrets.')
  const matches=(await databaseRequest()).filter(db=>db.name===database)
  assert(matches.length<=1,'Ambiguous D1 database name')
  const db=matches[0]??await databaseRequest(true)
  assert(db.name===database&&db.uuid,'Expected a named D1 database')
  id=db.uuid
  for(const sql of schema){
    const res=await fetch(databasePath+'/'+id+'/query',{
      method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({sql}),signal:AbortSignal.timeout(20000)
    })
    assert(res.ok&&(await res.json()).success,'Failed to initialize the multiplayer tables')
  }
}
await writeFile(cfg,JSON.stringify({
  name,main:'server/index.js',compatibility_date:'2025-11-01',
  workers_dev:true,preview_urls:false,
  vars:{COACH_JEV_ENABLED:process.env.FROSTLINE_ENABLE_JEV_COACH==='1'?'1':'0'},
  // Each Worker binding applies across every hostname reaching this Worker.
  // Normal multiplayer relay polls can use five requests/second per participant.
  ratelimits:[
    {name:'SYNC_LIMIT',namespace_id:'820911001',simple:{limit:6000,period:60}},
    {name:'ROOM_CREATE_LIMIT',namespace_id:'820911002',simple:{limit:24,period:60}},
    {name:'GUEST_JOIN_LIMIT',namespace_id:'820911004',simple:{limit:32,period:60}},
    {name:'COACH_IP_LIMIT',namespace_id:'820911003',simple:{limit:6,period:60}}
  ],
  d1_databases:[{binding:'DB',database_name:database,database_id:id}]
}))
const args=['deploy','--config',cfg]
if(dry)args.push('--dry-run')
const output=execFileSync('wrangler',args,{encoding:'utf8',stdio:['ignore','pipe','inherit'],env:{...process.env,WRANGLER_SEND_METRICS:'false'}})
console.log(output)
if(!dry){
  const url=output.match(/https:\/\/frostline2027\.[a-z0-9-]+\.workers\.dev/i)?.[0]
  assert(url,'No workers.dev address found. Check the account subdomain.')
  const primary='https://frostline.phasslefy.ai'
  const alias='https://frostline.phasslefy.com'
  const previous='https://frostline2027.per-hassle-1b0.workers.dev'
  // Check all player entry points, not just the current Wrangler hostname.
  const deadline=Date.now()+360000
  for(const origin of new Set([url,previous,alias,primary])){
    for(let i=0;;i++){
      try{
        const fallbackOrigin=origin===alias||origin===previous
        if([primary,alias,previous].includes(origin)){
          const plain=new URL('/?delivery=1',origin)
          const secure=plain.href
          plain.protocol='http:'
          const redirect=await fetch(plain,{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(8000)})
          assert([301,302,307,308].includes(redirect.status) &&
            new URL(redirect.headers.get('location')||'',plain).href===secure,'HTTPS upgrade unavailable on '+origin)
          const secured=await fetch(secure,{method:'HEAD',redirect:'error',signal:AbortSignal.timeout(8000)})
          assert(secured.ok&&/max-age=[1-9]\d*/i.test(secured.headers.get('strict-transport-security')||'')&&
            secured.headers.get('x-frame-options')==='DENY'&&
            (secured.headers.get('content-security-policy')||'').includes("frame-ancestors 'none'"),
          'HTTPS response policy unavailable on '+origin)
        }
        for(const suffix of ['/', '/?delivery=1', ...(fallbackOrigin?['/?legacy=1']:[])]){
          const expected=new URL(suffix,origin)
          const page=await fetch(expected,{redirect:'error',signal:AbortSignal.timeout(8000)})
          assert(page.ok && page.url===expected.href,'Game or delivery unavailable on '+expected.href)
          const html=await page.text()
          assert(html.includes('Frostline 2027'),'Unexpected game response on '+origin)
          assert.equal(html.includes("fetch(primary+'/ready'"),fallbackOrigin&&expected.searchParams.get('legacy')!=='1',
            'Unexpected browser forwarding wrapper on '+expected.href)
        }
        if(origin===primary){
          const ready=await fetch(primary+'/ready',{redirect:'error',signal:AbortSignal.timeout(8000)})
          assert(ready.ok && (await ready.text())==='Frostline 2027' && ready.headers.get('access-control-allow-origin')==='*' && ready.headers.get('cache-control')==='no-store','Redirect check unavailable')
        }
        const supply=await fetch(origin+'/supply.js',{redirect:'error',signal:AbortSignal.timeout(8000)})
        assert(supply.ok && (await supply.text()).includes('Special delivery'),'Delivery script unavailable')
        const ping=await fetch(origin+'/sync',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({op:'guest',code:crypto.randomUUID().slice(0,8).toUpperCase(),token:crypto.randomUUID(),input:{}}),redirect:'error',signal:AbortSignal.timeout(8000)})
        const result=await ping.json()
        assert(ping.ok&&result.error==='Invalid room code','D1 relay unavailable')
        console.log('Verified game, delivery and relay on',origin)
        break
      }catch(error){
        const backoff=Math.min(30000,4000*2**i)
        if(Date.now()+backoff>=deadline)throw error
        console.warn('Waiting for',origin,error.cause?.code||error.message)
        await delay(backoff)
      }
    }
  }
  if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,'[Play Frostline 2027](https://frostline.phasslefy.ai/) · [Watch the delivery](https://frostline.phasslefy.ai/?delivery=1) — game and multiplayer relay verified.\n',{flag:'a'})
}
