// 나란히 8 — 12-18 뒤 전부
const {execFile}=require('child_process'),fs=require('fs');
const api=(p)=>new Promise(r=>{const go=k=>execFile('gh',['api',p],{encoding:'utf8',maxBuffer:1<<28},(e,o)=>e?(k<3?setTimeout(()=>go(k+1),1500):r(null)):r(o));go(0)});
const R='repos/simjaemin1/Mini';(async()=>{let runs=[];
for(let p=1;p<=10;p++){const w=(JSON.parse(await api(`${R}/actions/workflows/regress-unit.yml/runs?per_page=100&page=${p}&created=%3E2026-12-17`)||'{}').workflow_runs)||[];runs.push(...w);if(w.length<100)break}
const Q=[];for(const r of runs)for(let a=1;a<=r.run_attempt;a++)Q.push([r,a]);let done=0,miss=0,nolog=0;const out=[];
const work=async()=>{while(Q.length){const [r,a]=Q.shift();const J=await api(`${R}/actions/runs/${r.id}/attempts/${a}/jobs?per_page=100`);if(!J){miss++;continue}
for(const jb of JSON.parse(J).jobs||[]){if(!/^긴 판/.test(jb.name)||!jb.started_at||!jb.completed_at)continue;const sec=(new Date(jb.completed_at)-new Date(jb.started_at))/1000;if(sec<300)continue;
const f=`log-${jb.id}.txt`;let t=fs.existsSync(f)?fs.readFileSync(f,'utf8'):await api(`${R}/actions/jobs/${jb.id}/logs`);if(!t){nolog++;continue}
if(!/##### test-(tick-slicer|t2077-resume-100)\.js/.test(t))continue;fs.writeFileSync(f,t);out.push({job:jb.id,a,c:jb.conclusion,br:r.head_branch,sha:r.head_sha.slice(0,8),at:jb.started_at})}
if(++done%50==0)console.log(done,Q.length,out.length)}};
await Promise.all(Array.from({length:8},work));fs.writeFileSync('index.json',JSON.stringify(out,null,1));console.log('DONE',done,'miss',miss,'nolog',nolog,'hits',out.length)})()
