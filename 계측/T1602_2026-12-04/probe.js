'use strict';
// T1602 — 직업 저울 표 대 실현 재기(require-hook · 디스크 무변 · 읽기만). sim/economy-sim.js 원문을 로드 때 고쳐 쓴다.
// 환경: PR_FROM(기본 150) 이날부터 · PR_OUT(기본 /tmp/t1602.json) · PR_PURE=1 이면 표 셈을 안 하고 생산만(디버그)
const path=require('path'),fs=require('fs'),Module=require('module');
const OUT=process.env.PR_OUT||'/tmp/t1602.json', FROM=+(process.env.PR_FROM||150);
const R=(x)=>+(+x).toFixed(5);
const JOBS4=['farmer','forager','fisher','hunter'];
const rows=[], starve=[], flags={};
let X=null;
globalThis.__pb=function(v,tb,td){ v.__pr={prod:{},wk:{},tb:R(tb),td}; };      // 하루 시작(도구 배수 계산 직후)
globalThis.__pw=function(v,job){ const p=v.__pr; if(p) p.wk[job]=(p.wk[job]||0)+1; };   // 그 직업 일하러 든 사람
globalThis.__pr=function(v,job,r,net,unit){ const p=v.__pr; if(!p||!(unit>0)) return; (p.prod[job]||(p.prod[job]={}))[r]=((p.prod[job]||{})[r]||0)+net*unit; };
globalThis.__sk=function(v,p,cause){ if(!v||!p) return; starve.push([v.name,(v._world&&v._world.day)|0,p.currentJob,cause]); };
globalThis.__rkl=function(v,r,h){ v.__rkl={r:r.map(c=>[c[0],c[1]]),h}; };
globalThis.__tick=function(v,day,fe){ const p=v.__pr; v.__pr=null; if(day<FROM||!p) return; X=X||globalThis.__X;
  const N=v.npcs.length, c={}; for(const j of JOBS4) c[j]=v.counts[j]||0;
  const prod={}; for(const j in p.prod){ let s=0; for(const r in p.prod[j]) s+=p.prod[j][r]; prod[j]=R(s); }
  const row={v:v.name,day,N,c,wk:p.wk,prod,tb:p.tb,td:p.td,cf:v._clearedFrac==null?null:R(v._clearedFrac),pad:v._paddyShare==null?null:R(v._paddyShare),
    fe:R(fe),fsc:v._forageScale==null?null:R(v._forageScale),fsus:v.land.forageSustain==null?null:R(v.land.forageSustain),
    tool:R((v.storage.tool||0)+(v.storage.bronze_tool||0)+(v.storage.iron_tool||0)),tq:v._toolQ==null?null:R(v._toolQ),
    fert:R(v.land.fertility||0),dead:v._deadTot||0};
  if(!process.env.PR_PURE){ const world=v._world, cnt=v.counts, flm=Math.max(0.3,(v.land.fertility+v.land.wood+v.land.stone)/3);
    const RC=X.rc(v,world,cnt,flm,()=>true), w=RC.w, wf=w('food')||1;   // ★_t1545Ranked 는 안 부른다(실현 배분 allocRealCandidates 가 EMA 를 접는다 = 판을 바꾼다) — 피커가 실제로 부른 목록만 훔쳐 적는다
    const kk=v.__rkl; v.__rkl=null; const rk=kk?kk.r:[];
    const t={}; for(const j of JOBS4){ const cd=RC.candidates.find(x=>x[0]===j), rr=rk.find(x=>x[0]===j);
      t[j]={opp:R(X.opp({currentJob:j,skills:{}},v,w)/wf), cand:cd?R(cd[1]/RC.period/wf):null, rk:rr?R(rr[1]/kk.h/RC.period/wf):null, gain:R(X.val(v,j,w,1,cnt[j]||0,1)/wf)};
      const L=v.land, fsq=v._forageScale!=null?v._forageScale:1;   // 먹을 것 몫만(표 opp 의 식 그대로 · 약초 · 돌 · 가죽 뺌)
      t[j].opF=R((j==='forager'?flm*0.25*w('vegetable')*fsq:j==='hunter'?(L.game||0)*0.7*w('meat'):X.opp({currentJob:j,skills:{}},v,w))/wf);
      if(j==='forager') t[j].opS=R((L.stone||0)*0.9*w('stone')*fsq/wf); }
    row.t=t; row.wf=R(wf); if(kk) row.rkh=R(kk.h); }
  rows.push(row); };
const SIM=path.join('sim','economy-sim.js'); const _c=Module.prototype._compile;
function rep(c,a,b,tag){ const n=c.split(a).length-1; if(n!==1){console.error('PROBE 자리 '+n+'개: '+tag);return c;} return c.replace(a,()=>b); }
Module.prototype._compile=function(c,f){ if(f.endsWith(SIM)){
  c=rep(c,'  // 봉쇄 = 교역만 차단. 산출 자체는 영향 없음','  globalThis.__pb&&globalThis.__pb(v,toolBoostShared,toolDeps);\n  // 봉쇄 = 교역만 차단. 산출 자체는 영향 없음','tb');
  c=rep(c,'    const jdef = JOBS[npc.currentJob];\n    const f = jdef.field;','    globalThis.__pw&&globalThis.__pw(v,npc.currentJob);\n    const jdef = JOBS[npc.currentJob];\n    const f = jdef.field;','pw');
  c=rep(c,'      const tax = amt * TAX_RATE;\n      if (T1179_CROP_SEASON','      globalThis.__pr&&globalThis.__pr(v,npc.currentJob,r,amt-amt*TAX_RATE,_t86Factor(r));\n      const tax = amt * TAX_RATE;\n      if (T1179_CROP_SEASON','pr');
  c=rep(c,"if(T1192_FISH_SPECIES&&exactPreserve){if(!(amt>0))return;v.storage[r]=","if(T1192_FISH_SPECIES&&exactPreserve){if(!(amt>0))return;globalThis.__pr&&globalThis.__pr(v,npc.currentJob,r,amt,_t86Factor(r));v.storage[r]=",'pr2');
  c=rep(c,'    const _r = _t1545R = _t1545Ranked(v, world, counts, forageLandMean, cap, t1545Hunger(v, foodEquiv));\n','    const _r = _t1545R = _t1545Ranked(v, world, counts, forageLandMean, cap, t1545Hunger(v, foodEquiv));\n    globalThis.__rkl&&globalThis.__rkl(v,_r,t1545Hunger(v, foodEquiv));\n','ranked');
  c=rep(c,'  const N_pop = v.npcs.length;\n','  globalThis.__tick&&globalThis.__tick(v,day,totalFoodEquivalent(v));\n  const N_pop = v.npcs.length;\n','tick');
  c=rep(c,'  const i = v.npcs.indexOf(p); if (i < 0) return false;\n  _t1075Starved(v, v.npcs.length);','  const i = v.npcs.indexOf(p); if (i < 0) return false;\n  globalThis.__sk&&globalThis.__sk(v,p,"starve_t1197Kill");\n  _t1075Starved(v, v.npcs.length);','k1');
  c=rep(c,'    const dead = v.npcs.splice(oldestIdx, 1)[0];','    globalThis.__sk&&globalThis.__sk(v,v.npcs[oldestIdx],"famine_oldest_legacy");\n    const dead = v.npcs.splice(oldestIdx, 1)[0];','k3');
  c=rep(c,'        const dead = v.npcs.splice(_fdk, 1)[0];','        globalThis.__sk&&globalThis.__sk(v,v.npcs[_fdk],"starve_fdDebt");\n        const dead = v.npcs.splice(_fdk, 1)[0];','k4');
  c+='\nglobalThis.__X={rc:_ratCandsOf,rk:_t1545Ranked,opp:opportunityCost,val:t1580Val,st80:_t1580Stat,JOBS,flags:{T1179:T1179_CROP_SEASON,F1243:T1243_FARM_ON,T347:T347_FORAGE_ACT,T325:T325_WOOD_ACT}};\n';
 } return _c.call(this,c,f);};
process.on('exit',()=>{ const fl=globalThis.__X&&globalThis.__X.flags; fs.writeFileSync(OUT,JSON.stringify({from:FROM,flags:fl,rows,starve})); });
