'use strict';
// (@regress 없음 — 러너 밖 · T1611 표 도구 · 제품 무변) 틱마다 caravan_sync* 조각 합(한 프레임에 캐러밴 동기가 얼마나 막았나) — 쓰는 법: node scripts/t1611-frames.js <RAW 폴더>
// 본문
const fs=require('fs');const R=process.argv[2];
const J=fs.readFileSync(R+'/raw/s1020.job.jsonl','utf8').trim().split('\n').map(JSON.parse).filter(o=>o.d>0&&/^caravan_sync/.test(o.nm));
const T=new Map();for(const j of J){const e=T.get(j.tick)||{d:j.d,ms:0,n:0,fx:{}};e.ms+=j.ms;e.n++;for(const f of j.fx){e.fx[f.n]=(e.fx[f.n]||0)+f.self;}T.set(j.tick,e);}
const A=[...T.values()].sort((a,b)=>b.ms-a.ms);
const days=new Set(J.map(j=>j.d));
console.log('caravan 틱',A.length,'날',days.size,'>16ms',A.filter(a=>a.ms>16).length,'>33',A.filter(a=>a.ms>33).length,'>100',A.filter(a=>a.ms>100).length,'합',Math.round(A.reduce((s,a)=>s+a.ms,0)));
for(const a of A.slice(0,8))console.log(a.d,a.ms.toFixed(1),a.n,Object.entries(a.fx).sort((x,y)=>y[1]-x[1]).slice(0,4).map(([k,v])=>k+' '+v.toFixed(1)).join(' · '));
const single=J.sort((a,b)=>b.ms-a.ms).slice(0,5);for(const j of single)console.log('job',j.d,j.nm,j.ms,j.fx.slice(0,3).map(f=>f.n+' '+f.self+'/'+f.mxs).join(' · '));
