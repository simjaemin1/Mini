'use strict';
// T1602 가르기 — 태어남 · 죽음(원인별) · 직업 합 계수기(require-hook · 디스크 무변 · 줄 수 안 바꿈 · 줄 내용 기준 앵커라 af61ab1d 에도 걸린다)
const path=require('path'),fs=require('fs'),Module=require('module');
const OUT=process.env.PR3_OUT||'/tmp/pr3.json'; const C={}, VS=new Map();
globalThis.__c=function(k){ C[k]=(C[k]||0)+1; }; globalThis.__v3=function(v){ VS.set(v.name,v); };
const SIM=path.join('sim','economy-sim.js'); const _c=Module.prototype._compile;
Module.prototype._compile=function(c,f){ if(f.endsWith(SIM)){ const L=c.split('\n'); const seen={}; const bad=[];
  const add=(i,k)=>{ L[i]+=' globalThis.__c&&globalThis.__c("'+k+'");'; };
  for(let i=0;i<L.length;i++){ const t=L[i].trim();
    if(t==='v.npcs.splice(i, 1);'){ seen.sp=(seen.sp||0)+1; add(i, seen.sp===1?'starve_kill':seen.sp===2?'natural':'splice_extra'); }
    else if(t==='v.npcs.push(npc);'){ seen.pu=(seen.pu||0)+1; add(i, seen.pu===1?'seed':seen.pu===2?'birth':'push_extra'); }
    else if(t==='const dead = v.npcs.splice(oldestIdx, 1)[0];') add(i,'famine_oldest');
    else if(t==='const dead = v.npcs.splice(_fdk, 1)[0];') add(i,'starve_fd');
    else if(t.startsWith('{ const at = v.npcs.indexOf(p); if (at >= 0) { v.npcs.splice(at, 1);')) add(i,'emigrate');
    else if(t==='const npc = src.npcs.splice(youngestIdx, 1)[0];') add(i,'mig_out');
    else if(t==='best.npcs.push(npc);') add(i,'mig_in');
    else if(t==='const N_pop = v.npcs.length;'){ L[i]+=' globalThis.__v3&&globalThis.__v3(v);'; seen.tick=1; } }
  if(seen.sp!==2||seen.pu!==2||!seen.tick) console.error('PROBE3 앵커 이상',JSON.stringify(seen));
  c=L.join('\n'); }
  return _c.call(this,c,f); };
process.on('exit',()=>{ const J={}; let N=0; const per={}; for(const [n,v] of VS){ N+=v.npcs.length; for(const j in v.counts) J[j]=(J[j]||0)+(v.counts[j]||0); }
  fs.writeFileSync(OUT,JSON.stringify({C,N,jobs:J,villages:VS.size})); });
