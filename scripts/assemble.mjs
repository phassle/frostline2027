import fs from 'node:fs'
let files=Object.fromEntries(fs.readdirSync('client').map(f=>['/'+f,fs.readFileSync('client/'+f,'utf8')]))
fs.writeFileSync('worker/index.js',fs.readFileSync('worker/relay.mjs','utf8').replace('export async','async')+'\nconst files='+JSON.stringify(files)+`
export default {async fetch(req,env){
let path=new URL(req.url).pathname
if(path==='/sync')return relay(req,env.DB)
if(path==='/')path='/index.html'
if(!Object.hasOwn(files,path))return new Response('Not found',{status:404})
return new Response(files[path],{headers:{'Content-Type':path.endsWith('.html')?'text/html; charset=utf-8':path.endsWith('.js')?'application/javascript; charset=utf-8':'text/plain','Cache-Control':'no-cache'}})
}}`)
