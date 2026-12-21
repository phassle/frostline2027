import fs from 'node:fs'
import {createHash} from 'node:crypto'
let files=Object.fromEntries(fs.readdirSync('client').filter(f=>!f.endsWith('.webp')).map(f=>['/'+f,fs.readFileSync('client/'+f,'utf8')]))
const poster=fs.readFileSync('client/opening-poster.webp').toString('base64')
const coachApi=fs.readFileSync('worker/coach.mjs','utf8').replace('export async','async')
const aliasCheck=`<script>
  (()=>{
    const primary='https://frostline.phasslefy.ai'
    const controller=new AbortController()
    const cancel=()=>controller.abort()
    const timer=setTimeout(cancel,1800)
    addEventListener('pointerdown',cancel,{once:true})
    addEventListener('keydown',cancel,{once:true})
    fetch(primary+'/ready',{signal:controller.signal,credentials:'omit',redirect:'error'})
      .then(r=>r.ok?r.text():'')
      .then(text=>{
        if(text==='Frostline 2027' && !controller.signal.aborted)
          location.replace(primary+location.pathname+location.search+location.hash)
      }).catch(()=>{}).finally(()=>{
        clearTimeout(timer)
        removeEventListener('pointerdown',cancel)
        removeEventListener('keydown',cancel)
      })
  })()
  </script>`
const aliasHash=createHash('sha256').update(aliasCheck.slice('<script>'.length,-'</script>'.length)).digest('base64')
const csp="default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'sha256-"+aliasHash+"'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https://frostline.phasslefy.ai"
fs.writeFileSync('worker/index.js',fs.readFileSync('worker/relay.mjs','utf8').replace('export async','async')+'\n'+coachApi+'\nconst files='+JSON.stringify(files)+`
const aliasCheck=${JSON.stringify(aliasCheck)}
const csp=${JSON.stringify(csp)}
const productionHosts=new Set(['frostline.phasslefy.ai','frostline.phasslefy.com','frostline2027.per-hassle-1b0.workers.dev'])
export default {async fetch(req,env){
  const url=new URL(req.url)
  const isProduction=productionHosts.has(url.hostname)
  const isTls=url.protocol==='https:'
  const isDeliveryEmbed=(url.pathname==='/'||url.pathname==='/index.html')&&
    url.searchParams.get('delivery')==='1'&&url.searchParams.get('embed')==='1'
  let response
  if(isProduction&&url.protocol==='http:'){
    if(req.method==='GET'||req.method==='HEAD'){
      url.protocol='https:'
      url.port=''
      response=new Response(null,{status:308,headers:{Location:url.href}})
    }else{
      // Do not redirect, read or process a potentially sensitive plaintext body.
      response=new Response('HTTPS required',{status:403,headers:{'Cache-Control':'no-store'}})
    }
  }else{
    response=await serve(req,env,url,isDeliveryEmbed)
  }
  const headers=new Headers(response.headers)
  if(isProduction&&isTls)
    headers.set('Strict-Transport-Security','max-age=31536000')
  headers.set('X-Content-Type-Options','nosniff')
  headers.set('Referrer-Policy','no-referrer')
  headers.set('X-Frame-Options',isDeliveryEmbed?'SAMEORIGIN':'DENY')
  headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()')
  if(headers.get('Content-Type')?.startsWith('text/html'))headers.set('Content-Security-Policy',isDeliveryEmbed?csp.replace("frame-ancestors 'none'","frame-ancestors 'self'"):csp)
  return new Response(req.method==='HEAD'?null:response.body,{status:response.status,headers})
}}
async function serve(req,env,url,isDeliveryEmbed){
let path=url.pathname
const previous=url.hostname==='frostline2027.per-hassle-1b0.workers.dev'
const alias=url.hostname==='frostline.phasslefy.com'
if(path==='/ready' && url.hostname==='frostline.phasslefy.ai'){
  return new Response('Frostline 2027',{headers:{'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}})
}
// Check DNS and TLS from the player's network before leaving a working address.
if(!isDeliveryEmbed && (previous||alias) && (path==='/'||path==='/index.html') && url.searchParams.get('legacy')!=='1'){
  return new Response(files['/index.html'].replace('</title>','</title>'+aliasCheck),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
}
if(path==='/sync')return relay(req,env.DB,env)
if(path==='/coach-tip')return coachEndpoint(req,env)
if(path==='/opening-poster.webp')return new Response(Uint8Array.from(atob('${poster}'),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'no-cache'}})
if(path==='/')path='/index.html'
if(path==='/coach-available')return new Response(env?.COACH_JEV_ENABLED==='1'&&env?.TYPESAFE_API_KEY&&env?.DB?'1':'0',{headers:{'cache-control':'no-store'}})
if(!Object.hasOwn(files,path))return new Response('Not found',{status:404})
return new Response(files[path],{headers:{'Content-Type':path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.js')?'application/javascript; charset=utf-8':path.endsWith('.css')?'text/css; charset=utf-8':'text/plain','Cache-Control':'no-cache'}})
}`)
