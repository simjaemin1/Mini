'use strict';
// T1569 — 직업 전환 추적(require-hook · 디스크 무변 · 읽기만). sim/economy-sim.js 원문을 로드 때 고쳐 쓴다.
const path=require('path'),fs=require('fs'),Module=require('module');
const OUT=process.env.TR_OUT||'/tmp/t1569.json';
const R=(x)=>+(+x).toFixed(3);
const days=[], sw=[], deaths=[], births=[], looks=[], pre=new Map();
const isV=(v)=>/^농촌/.test(v.name);
let rk=null, ctx=null, early=null;
const dayOf=(v)=>Math.floor((v._world&&v._world.day)||0);
const jobsOf=(v)=>{const o={};for(const k in v.counts)if(v.counts[k])o[k]=v.counts[k];return o;};
globalThis.__rk=function(v,r,h,fe,N){ if(!isV(v))return; rk={h:R(h),feN:R(fe/Math.max(N,1)),top:r.slice(0,6).map(c=>[c[0],R(c[1])]),farmer:(r.find(c=>c[0]==='farmer')||[0,null])[1]}; if(rk.farmer!=null)rk.farmer=R(rk.farmer); };
globalThis.__asj=function(v,day){ if(!isV(v))return; rk=null; ctx=null; early=null; pre.set(v.name,{day,acc:R(v._t1545Acc||0)}); };
globalThis.__early=function(v,tag,info){ if(!isV(v))return; early={tag,info}; };
globalThis.__nb=function(v,day,need){ if(!isV(v))return; looks.push({v:v.name,day,need,res:'no-candidate(cooldown30/all-in-need)',rk}); };
globalThis.__gate=function(v,day,need,gain,bestCost,bestIdx){ if(!isV(v))return; const n=v.npcs[bestIdx]; const N=v.npcs.length; const fe=globalThis.__fe(v);
  ctx={v:v.name,day,need,gain:R(gain),oldValue:R(bestCost),h:R(globalThis.__h(v)),victim:n.id,from:n.currentJob,
   lastChange:n.lastJobChangeDay,sinceLast:day-n.lastJobChangeDay,decision:gain>bestCost?'switch':'hold',
   feN:R(fe/Math.max(N,1)),famineBlock30:fe<N*30,switchInt10Band:fe<N*30,crisis10:fe<N*10,
   needRaw:R(gain/(globalThis.__food(need)?globalThis.__h(v):1)),rk,early,acc:(pre.get(v.name)||{}).acc};
  if(!(gain>bestCost)) looks.push(Object.assign({res:'hold545'},ctx)); };
globalThis.__sw=function(npc,newJob,day,v){ if(!v||!isV(v))return; const c=ctx; ctx=null;
  const st=new Error().stack.split('\n').slice(2,5).map(s=>(s.match(/at (\S+)/)||[])[1]).join('<');
  sw.push({v:v.name,day,npc:npc.id,from:npc.currentJob,to:newJob,branch:(c&&c.victim===npc.id)?'autoSwitch-T1545':'other:'+st,ctx:c||null,age:R(npc.age)}); };
globalThis.__rmk=function(v,p,cause){ if(!v||!p||!isV(v))return; deaths.push({v:v.name,day:dayOf(v),npc:p.id,job:p.currentJob,cause,age:R(p.age),fd:R(p._fd||0)}); p.__tr_rm=1; };
globalThis.__tr=function(v,day,fe){ if(!isV(v))return; const N=v.npcs.length;
  const cur=new Map(v.npcs.map(n=>[n.id,n.currentJob])); const prev=v.__trPrev;
  if(prev){ for(const [id,j] of cur) if(!prev.has(id)) births.push({v:v.name,day,npc:id,job:j});
    for(const [id,j] of prev) if(!cur.has(id)&&!deaths.some(d=>d.v===v.name&&d.npc===id)) deaths.push({v:v.name,day,npc:id,job:j,cause:'untagged-removal',age:null,fd:null}); }
  v.__trPrev=cur; const pr=pre.get(v.name);
  days.push({v:v.name,day,N,gN:R(fe/Math.max(N,1)),g:R(fe),h:R(globalThis.__h(v)),housing:v.housing!=null?R(v.housing):null,jobs:jobsOf(v),acc:R(v._t1545Acc||0)}); };
const SIM=path.join('sim','economy-sim.js'); const _c=Module.prototype._compile;
function rep(c,a,b,tag){ const n=c.split(a).length-1; if(n!==1){console.error('TRACE 자리 '+n+'개: '+tag);return c;} return c.replace(a,()=>b); }
Module.prototype._compile=function(c,f){ if(f.endsWith(SIM)){
  c=rep(c,'  const N_pop = v.npcs.length;\n','  globalThis.__tr&&globalThis.__tr(v,day,totalFoodEquivalent(v));\n  const N_pop = v.npcs.length;\n','tick');
  c=rep(c,'    const _r = _t1545R = _t1545Ranked(v, world, counts, forageLandMean, cap, t1545Hunger(v, foodEquiv));\n','    const _r = _t1545R = _t1545Ranked(v, world, counts, forageLandMean, cap, t1545Hunger(v, foodEquiv));\n    globalThis.__rk&&globalThis.__rk(v,_r,t1545Hunger(v, foodEquiv),foodEquiv,N);\n','ranked');
  c=rep(c,'function autoSwitchJob(v, day, world) {\n','function autoSwitchJob(v, day, world) {\n  globalThis.__asj&&globalThis.__asj(v,day);\n','asj');
  c=rep(c,'  if (bestIdx >= 0) {\n    // ★히스테리시스','  if (bestIdx < 0) globalThis.__nb&&globalThis.__nb(v,day,need);\n  if (bestIdx >= 0) {\n    // ★히스테리시스','nb');
  c=rep(c,"      const gain = _needValueOf(v, need, w) * (_T1085_FOOD[need] ? t1545Hunger(v) : 1);\n","      const gain = _needValueOf(v, need, w) * (_T1085_FOOD[need] ? t1545Hunger(v) : 1);\n      globalThis.__gate&&globalThis.__gate(v,day,need,gain,bestCost,bestIdx);\n",'gate');
  c=rep(c,"        && hasSlot(v, 'forager', cap, counts)) return 'forager';","        && hasSlot(v, 'forager', cap, counts)) { globalThis.__early&&globalThis.__early(v,'forager<STONE_NET(L7646)',{landStone:v.land.stone,stoneStock:v.storage.stone,stoneWork:stoneWorkStock(v),toolCrit:_toolCrit}); return 'forager'; }",'stonenet');
  c=rep(c,"      if (_toolCrit && (counts.mason || 0) < masonTarget(v)) return 'mason';","      if (_toolCrit && (counts.mason || 0) < masonTarget(v)) { globalThis.__early&&globalThis.__early(v,'mason<toolCrit(L7640)',{toolCrit:_toolCrit,masons:counts.mason||0,target:masonTarget(v)}); return 'mason'; }",'toolcrit');
  c=rep(c,'  const oldJob = npc.currentJob;\n  if (v) {\n    v.counts[oldJob]','  const oldJob = npc.currentJob;\n  globalThis.__sw&&globalThis.__sw(npc,newJob,day,v);\n  if (v) {\n    v.counts[oldJob]','sw');
  c=rep(c,'  const i = v.npcs.indexOf(p); if (i < 0) return false;\n  _t1075Starved(v, v.npcs.length);','  const i = v.npcs.indexOf(p); if (i < 0) return false;\n  globalThis.__rmk&&globalThis.__rmk(v,p,"starve_t1197Kill");\n  _t1075Starved(v, v.npcs.length);','k1');
  c=rep(c,'    const i = v.npcs.indexOf(p); if (i < 0) continue;\n    v.npcs.splice(i, 1);\n    v.counts[p.currentJob] = (v.counts[p.currentJob] || 0) - 1;\n    v._deathsToday = (v._deathsToday || 0) + 1; v._deadTot = (v._deadTot || 0) + 1; v._natDeadTot','    const i = v.npcs.indexOf(p); if (i < 0) continue;\n    globalThis.__rmk&&globalThis.__rmk(v,p,"natural_t1206");\n    v.npcs.splice(i, 1);\n    v.counts[p.currentJob] = (v.counts[p.currentJob] || 0) - 1;\n    v._deathsToday = (v._deathsToday || 0) + 1; v._deadTot = (v._deadTot || 0) + 1; v._natDeadTot','k2');
  c=rep(c,'    const dead = v.npcs.splice(oldestIdx, 1)[0];','    globalThis.__rmk&&globalThis.__rmk(v,v.npcs[oldestIdx],"famine_oldest_legacy");\n    const dead = v.npcs.splice(oldestIdx, 1)[0];','k3');
  c=rep(c,'        const dead = v.npcs.splice(_fdk, 1)[0];','        globalThis.__rmk&&globalThis.__rmk(v,v.npcs[_fdk],"starve_fdDebt");\n        const dead = v.npcs.splice(_fdk, 1)[0];','k4');
  c=rep(c,'      { const at = v.npcs.indexOf(p); if (at >= 0) { v.npcs.splice(at, 1);','      { const at = v.npcs.indexOf(p); if (at >= 0) { globalThis.__rmk&&globalThis.__rmk(v,p,"emigrate"); v.npcs.splice(at, 1);','k5');
  c+='\nglobalThis.__h=t1545Hunger; globalThis.__fe=totalFoodEquivalent; globalThis.__food=(j)=>!!_T1085_FOOD[j];\n';
 } return _c.call(this,c,f);};
process.on('exit',()=>{fs.writeFileSync(OUT,JSON.stringify({days,sw,deaths,births,looks}));});
