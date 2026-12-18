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
  d1_databases:[{binding:'DB',database_name:database,database_id:id}]
}))
const args=['deploy','--config',cfg]
if(dry)args.push('--dry-run')
const output=execFileSync('wrangler',args,{encoding:'utf8',stdio:['ignore','pipe','inherit'],env:{...process.env,WRANGLER_SEND_METRICS:'false'}})
console.log(output)
if(!dry){
  const url=output.match(/https:\/\/frostline2027\.[a-z0-9-]+\.workers\.dev/i)?.[0]
  assert(url,'No workers.dev address found. Check the account subdomain.')
  for(let i=0;i<10;i++){
    try{
      const page=await fetch(url,{signal:AbortSignal.timeout(8000)})
      assert(page.ok&&(await page.text()).includes('Frostline 2027'),'Game page unavailable')
      const ping=await fetch(url+'/sync',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({op:'guest',code:crypto.randomUUID().slice(0,8).toUpperCase(),token:crypto.randomUUID(),input:{}}),signal:AbortSignal.timeout(8000)})
      const result=await ping.json()
      assert(ping.ok&&result.error==='Invalid room code','D1 relay unavailable')
      break
    }catch(error){if(i===9)throw error;await delay(4000)}
  }
  if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,'[Play Frostline 2027]('+url+') — game and multiplayer relay verified.\n',{flag:'a'})
}
