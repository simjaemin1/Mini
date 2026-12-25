'use strict';
// T2387 — 탐침 워크플로 로그 풀기(판마다 마감 초 · 팔마다 곳간 식량/사람 수 · 빨강 줄).  쓰기: node ci-풀기.js <run id>
const {execFileSync:X}=require('child_process'),fs=require('fs'),z=require('zlib');const R='repos/simjaemin1/Mini',api=p=>X('gh',['api',p],{encoding:'utf8',maxBuffer:1<<28});
const run=process.argv[2];const J=JSON.parse(api(`${R}/actions/runs/${run}/jobs?per_page=50`)).jobs;
for(const j of J){if(j.status!=='completed')continue;const f=`/tmp/q/${j.id}.txt`;if(!fs.existsSync(f))fs.writeFileSync(f,api(`${R}/actions/jobs/${j.id}/logs`));
 const t=fs.readFileSync(f,'utf8').split('\n').map(l=>l.slice(29));
 for(const l of t){let m;if((m=/^PROBE (\S+) (.*)/.exec(l)))console.log('\n## '+m[1],m[2]);
  else if(/^P \S+ +(✗|===)/.test(l))console.log('  ',l.slice(0,330));
  else if((m=/^DAYS (\S+) (\S+)/.exec(l))){const L=z.gunzipSync(Buffer.from(m[2],'base64')).toString().trim().split('\n').map(JSON.parse);console.log('   마감 초:',L.map(a=>a.arm+' '+a.open.map(o=>{const e=a.end.find(e=>e[0]===o[0]);return e?(e[1]-o[1]).toFixed(0):'-'}).join('/')).join(' · '))}
  else if((m=/^RAW (\S+) (H4\S+)/.exec(l))){const D=JSON.parse(z.gunzipSync(Buffer.from(m[2],'base64')).toString().trim().split('\n').pop()).mass;console.log('   식량:',Object.entries(D).map(([a,v])=>a+' '+v.reduce((s,r)=>s+r[3],0).toFixed(0)+'/'+v.reduce((s,r)=>s+r[2],0)).join(' · '))}}}
