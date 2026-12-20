import fs from 'node:fs'
let files=Object.fromEntries(fs.readdirSync('client').filter(f=>!f.endsWith('.webp')).map(f=>['/'+f,fs.readFileSync('client/'+f,'utf8')]))
const poster=fs.readFileSync('client/opening-poster.webp').toString('base64')
const coachApi=fs.readFileSync('worker/coach.mjs','utf8').replace('export async','async')
fs.writeFileSync('worker/index.js',fs.readFileSync('worker/relay.mjs','utf8').replace('export async','async')+'\n'+coachApi+'\nconst files='+JSON.stringify(files)+`
export default {async fetch(req,env){
const url=new URL(req.url)
let path=url.pathname
const previous=url.hostname==='frostline2027.per-hassle-1b0.workers.dev'
const alias=url.hostname==='frostline.phasslefy.com'
if(path==='/ready' && url.hostname==='frostline.phasslefy.ai'){
  return new Response('Frostline 2027',{headers:{'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}})
}
// Check DNS and TLS from the player's network before leaving a working address.
if((previous||alias) && (path==='/'||path==='/index.html') && url.searchParams.get('legacy')!=='1'){
  const check=\`<script>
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
  </script>\`
  return new Response(files['/index.html'].replace('</title>','</title>'+check),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
}
if(path==='/sync')return relay(req,env.DB)
if(path==='/coach-tip')return coachEndpoint(req,env)
if(path==='/opening-poster.webp')return new Response(Uint8Array.from(atob('${poster}'),c=>c.charCodeAt(0)),{headers:{'Content-Type':'image/webp','Cache-Control':'no-cache'}})
if(path==='/')path='/index.html'
if(path==='/coach-available')return new Response(env?.COACH_JEV_ENABLED==='1'&&env?.TYPESAFE_API_KEY&&env?.DB?'1':'0',{headers:{'cache-control':'no-store'}})
if(!Object.hasOwn(files,path))return new Response('Not found',{status:404})
return new Response(files[path],{headers:{'Content-Type':path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.js')?'application/javascript; charset=utf-8':path.endsWith('.css')?'text/css; charset=utf-8':'text/plain','Cache-Control':'no-cache'}})
}}`)
