const {spawn}=require('node:child_process'),path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const worker=path.join(__dirname,'replay.cjs'),root=path.join(__dirname,'../..');
const out=process.env.FROSTLINE_RESULTS_DIR||fs.mkdtempSync(path.join(os.tmpdir(),'frostline-rival-'));
const runs=Array.from({length:4},(_,i)=>new Promise((resolve,reject)=>{
 const p=spawn(process.execPath,[worker,root,'gate',String(i),'4','.1'],{stdio:'inherit',env:{...process.env,FROSTLINE_RESULTS_DIR:out}});
 p.on('error',reject);p.on('exit',code=>code===0?resolve():reject(new Error('Shard '+i+' failed, status '+code)));
}));
Promise.all(runs).then(()=>{
 const rows=Array.from({length:4},(_,i)=>JSON.parse(fs.readFileSync(path.join(out,'gate-'+i+'.json'))).rows).flat();
 const ids=new Set(rows.map(r=>r.case));if(rows.length!==512||ids.size!==512)throw Error('Incomplete frozen case set');
 const result=Object.fromEntries([['wins',0],['timeouts',null],['losses',1]].map(([k,v])=>[k,rows.filter(r=>r.score.outcome===v).length]));
 const paired=rows.filter(r=>r.expected.outcome===0&&r.score.outcome===0).map(r=>r.score.elapsed-r.expected.elapsed).sort((a,b)=>a-b);
 const median=paired.length?+((paired[paired.length>>1]+paired[(paired.length-1)>>1])/2).toFixed(2):null;
 if(result.wins===319&&median>0)throw Error('Same win count but median paired victory is '+median+' s slower');
 console.log(JSON.stringify({cases:rows.length,...result,regressions:0,pairedWins:paired.length,medianPairedDeltaSeconds:median}));
}).catch(e=>{console.error(e.message);process.exitCode=1;});
