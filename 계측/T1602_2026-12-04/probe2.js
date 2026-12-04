'use strict';
// (둘째 꼴 HEAD 6ee4d4b5 용: a2 앵커 둘 — 첫 꼴 6ee4d4b5 전 판은 pr2_raw.json.gz) T1602 진단2 — allocRealCandidates 의 forager · farmer · fisher 항을 품목별로 적고(150 · 175 · 200날 첫 부름), 그날 잠재 산출을 누가 냈는지 가른다.
// require-hook · 디스크 무변 · 읽기만 · ★줄 수 안 바꿈(같은 줄 끝에만 덧붙임 — 스택 줄 번호 = 원문 줄 번호).
const path=require('path'),fs=require('fs'),Module=require('module');
const OUT=process.env.PR2_OUT||'/tmp/pr2.json';
const VS=new Set((process.env.PR2_V||'농촌13,농촌18,농촌12,어촌2,임업2').split(','));
const TG=[150,175,200], JOBS3=new Set(['forager','farmer','fisher']);
const R=(x)=>+(+x).toFixed(6);
const recs=[], pend={}, done={}, pot={}; let X=null;
globalThis.__a1=function(v,day,e,ne){ if(!VS.has(v.name)) return; for(const t of TG){ const k=v.name+'|'+t; if(day>=t&&!done[k]){ done[k]=1;
  const rec={v:v.name,day,tgt:t,e:Object.assign({},e),ne:ne?Object.assign({},ne):null,counts:Object.assign({},v.counts),terms:[],blend:[],rk:null}; pend[v.name]=rec; recs.push(rec); } } };
globalThis.__a2=function(v,job,r,x,n,ne,ctx,iv,oldFn){ const p=pend[v.name]; if(!p||p.day!==((v._world&&v._world.day)|0)&&p.day!==(v._world&&v._world.day)||!JOBS3.has(job)) return; X=X||globalThis.__X2;
  p.terms.push({job,r,e:R(x),n,ne:ne?R(ne[job]||0):null,W:R(ctx.w(r)),old:oldFn?R(oldFn()):null,sfp:R(X.sfp(v,r)),Wf:R(ctx.w('food')),iv:R(iv),period:ctx.period}); };
globalThis.__a3=function(v,job,g0,gain,s,g,m,n,ctx){ const p=pend[v.name]; if(!p||!JOBS3.has(job)||p.blend.some(b=>b.job===job)) return;
  p.blend.push({job,g0:R(g0),gain:R(gain),s:R(s),g:R(g),m:R(m),n,period:ctx.period}); };
globalThis.__a4=function(v,r,h){ const p=pend[v.name]; if(!p||p.rk) return; X=X||globalThis.__X2; const cnt=v.counts;
  const tr=X.tr(v); p.rk={h:R(h),tr:R(tr[0]),toolRel:R(tr[1]),avgRel:R(tr[2]),list:r.filter(c=>JOBS3.has(c[0])).map(c=>[c[0],R(c[1])]),all:r.slice(0,6).map(c=>[c[0],R(c[1])])}; delete pend[v.name]; };
globalThis.__a5=function(v){ const day=(v._world&&v._world.day)|0; const o={}; if(!VS.has(v.name)||day<120||day>200) return o;
  const D=pot[v.name]=pot[v.name]||{}; const rec=D[day]=D[day]||{};
  return new Proxy(o,{set(t,p,val){ const old=t[p]||0; const d=(+val||0)-old; t[p]=val;
    if(d&&typeof p==='string'){ const st=new Error().stack.split('\n'); let ln='?'; for(const s of st){ if(s.includes('economy-sim.js')){ const m=s.match(/economy-sim\.js:(\d+):/); if(m){ln=m[1];break;} } }
      const lab=(ln==='5375'||ln==='5381')?ln+'|'+(globalThis.__job||'?'):ln; const a=rec[p]=rec[p]||{}; a[lab]=(a[lab]||0)+d; }
    return true; }}); };
const SIM=path.join('sim','economy-sim.js'); const _c=Module.prototype._compile;
function rep(c,a,b,tag){ const n=c.split(a).length-1; if(n!==1){console.error('PROBE2 자리 '+n+'개: '+tag);return c;} return c.replace(a,()=>b); }
Module.prototype._compile=function(c,f){ if(f.endsWith(SIM)){
  c=rep(c,'  v._allocDay = day;','  v._allocDay = day; globalThis.__a1&&globalThis.__a1(v,day,e,_ne);','a1');
  c=rep(c,'qv += x * _t1602ItemVal(v, ctx.w, keys[k], terms[t][1]); } }','const _iv = _t1602ItemVal(v, ctx.w, keys[k], terms[t][1]); qv += x * _iv; globalThis.__a2&&globalThis.__a2(v,job,keys[k],x,n,_ne,ctx,_iv,terms[t][1]); } }','a2');
  c=rep(c,'qv += x * _t1602ItemVal(v, ctx.w, r, null); } }','const _iv = _t1602ItemVal(v, ctx.w, r, null); qv += x * _iv; globalThis.__a2&&globalThis.__a2(v,job,r,x,n,_ne,ctx,_iv,null); } }','a2g');
  c=rep(c,'g = s * g + (1 - s) * gain; }   // ★[T1602 ②]','const _g0 = g; g = s * g + (1 - s) * gain; globalThis.__a3&&globalThis.__a3(v,job,_g0,gain,s,g,m,n,ctx); }   // ★[T1602 ②]','a3');
  c=rep(c,'    const _r = _t1545R = _t1545Ranked(v, world, counts, forageLandMean, cap, t1545Hunger(v, foodEquiv));','    const _r = _t1545R = _t1545Ranked(v, world, counts, forageLandMean, cap, t1545Hunger(v, foodEquiv)); globalThis.__a4&&globalThis.__a4(v,_r,t1545Hunger(v, foodEquiv));','a4');
  c=rep(c,'const dailyProductionPotential = {};','const dailyProductionPotential = globalThis.__a5 ? globalThis.__a5(v) : {};','a5');
  c=rep(c,'    const jdef = JOBS[npc.currentJob];\n    const f = jdef.field;','    const jdef = JOBS[npc.currentJob]; globalThis.__job = npc.currentJob;\n    const f = jdef.field;','job');
  c+='\nglobalThis.__X2={sfp:storageFoodPer,tr:(v)=>{const a=_t1580ToolRel(v,toolDepCount(v)),b=_t1580ToolAvgRel(v);return [b?a/b:1,a,b];},flags:{T1421:T1421_FARM_PRICE,T1408:T1408_FARM_VALUE,T1226:t1226On()}};\n';
 } return _c.call(this,c,f);};
process.on('exit',()=>{ fs.writeFileSync(OUT,JSON.stringify({recs,pot,flags:globalThis.__X2&&globalThis.__X2.flags})); });
