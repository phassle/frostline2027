const vm=require('node:vm'),assert=require('node:assert/strict')
const nodes={},$=id=>nodes[id]??={checked:true,addEventListener(){},setAttribute(k,v){this[k]=v}}
let pump,gain,notes=0
class AudioContext{
 currentTime=0
 resume(){return Promise.resolve()}
 createBuffer(n,len,sr){const a=new Float32Array(len);return {getChannelData:()=>a}}
 createGain(){return {connect(){},gain:{setTargetAtTime(v){gain=v}}}}
 createBufferSource(){return {connect(){},playbackRate:{},start(t){
  assert(Number.isFinite(t)&&this.playbackRate.value>0)
  const data=this.buffer.getChannelData()
  assert(data.every(Number.isFinite)&&data.some(x=>x>.05));notes++
 }}}
}
const ctx={$,AudioContext,setInterval(f){pump=f},clearInterval(){},document:{addEventListener(){}},audio:null,paused:false,showcase:false,army:()=>[],frontier:[{seen:false}],lastCombat:-10,elapsed:0}
vm.runInNewContext(require('fs').readFileSync('client/score.js','utf8'),ctx)
$('music').onclick()
function expect(title){
 for(let i=0;i<20;i++){ctx.audio.currentTime+=.12;pump()}
 assert.equal($('music').title,title)
}
expect('Clear the Fog')
ctx.frontier[0].seen=true;expect('Next Frontier')
ctx.lastCombat=0;expect('Hostile Takeover')
ctx.army=()=>[{}];ctx.D=()=>20;ctx.bases=[{},{}];expect('Hell Growth')
ctx.elapsed=180;expect('Skunk Works')
ctx.paused=true;pump();assert.equal(gain,0)
ctx.paused=false;pump();assert(gain>0)
$('music').onclick();assert.equal(gain,0)
console.log('5 tracks, pause, resume, mute and',notes,'sample triggers OK')
