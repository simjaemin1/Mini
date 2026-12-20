#!/usr/bin/env node
// @regress
// @bait 1   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
require('./lib-pin-pre1212').apply();   // ★[T2269] 앞 글자 세계 지문 — 그 뒤 켬 기본 손잡이를 되돌림 '0' 으로(단언 무변 · lib 머리 참고)
// === scripts/test-t1831-out-impact.js — T1831: 떠날 때 원정 값의 나가는 다리 판 값을 적분으로(계측 값 `T1831_OUT_IMPACT` · 끔 기본 · `T1794_RETURN_VALUE` 켬일 때만 읽음) ===
//   식(sim/economy-sim-v2.js `_t1831OutF` 머리 주석): 받는 값 pTo 에 f = (`_impactSellV2(받는 마을, 품목, q)` ÷ q) ÷ (같은 함수의 그 자리 한계 값) 를 건다 · q = 실을 양 × (1 − 기대 손실).
//   ㉠ 끔 = 종전 바이트 — 없음 · '0' · 'yes' 그리고 '1' 이라도 T1794 끔이면 손잡이 첫 커밋 앞 글자와 세계 지문 · 출발 목록 같음
//   ㉡ 받는 곳간이 목표를 한참 넘는 마을(값 곡선 바닥)에서는 f = 1(켬 = 끔)
//   ㉢ 빈 곳간 마을로 100 낱개: f × pTo = 손 셈 적분 < flat · 같은 60날 세계에서 떠날 때 나가는 다리 값이 손 셈과 같고 flat 보다 작거나 같음(작은 줄 있음) · 세계가 갈림
//   ㉣ 양을 늘려도 f 가 뛰는 데 없음(이어짐 · 안 오름)
//   ㉤ 미끼(메모리 안 글자 바꿈) — 적분을 flat 으로 되돌린 사본은 ㉢ 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), V2 = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const BAIT = ['pTo * _t1831OutF(b.v, cand.res, N_units * (1 - expectedLossRatio)) : pTo;', 'pTo : pTo;'];
const CHILD = (src, bait, seed, mode) => `
const fs=require('fs'),Module=require('module');const P=${JSON.stringify(V2)};
let s=${src ? `fs.readFileSync(${JSON.stringify(src)},'utf8')` : 'fs.readFileSync(P,\'utf8\')'};
${bait ? `const a=${JSON.stringify(bait[0])};if(s.split(a).length!==2)throw new Error('미끼 자리');s=s.replace(a,${JSON.stringify(bait[1])});` : ''}
const m=new Module(P,null);m.filename=P;m.paths=Module._nodeModulePaths(require('path').dirname(P));m._compile(s,P);const E=m.exports;
const w=E.createWorldV2({ seed:${seed}, villageCount: 5, namePool: ['가','나','다','라','마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
const dep=[]; const F={n:0,bad:0,gt:0,lt:0,food:0,fn:{glut:0,glutBad:0,empty:0,emptyBad:0,hand:0,handBad:0,mono:0,monoBad:0,jump:0}};
${mode === 'probe' ? `
const mp=(bv,r)=>{ const P=E._priceParamsV2(bv,r), S=E._impactSegs(P), s=P.sEff; return S.flat!=null?S.flat:s<=S.sLo?S.pLo:s>=S.sHi?S.pHi:S.k*Math.pow(s,-P.e); };   // 손 셈 한계 값 = 곡선 p(s) = base × clamp((목표/s)^e)
const hf=(bv,r,q)=>{ const mm=mp(bv,r); if(!(mm>0)) return 1; const f=(E._impactSellV2(bv,r,q)/q)/mm; return Number.isFinite(f)&&f>0?Math.min(1,f):1; };
w.onT1794=(d,a,b,r,out,ret,tot,N,Nu,loss,tc)=>{ if(E._t1152Probe.foodPer(b.v,r)>0){ F.food++; return; } const pFrom=a.prices[r], pTo=b.prices[r]*0.95; const flat=E._legProfitPerUnit(pFrom,pTo,tc,loss)*Nu, hand=E._legProfitPerUnit(pFrom,pTo*hf(b.v,r,Nu*(1-loss)),tc,loss)*Nu;
  F.n++; if(Math.abs(out-hand)>1e-9*Math.max(1,Math.abs(hand))) F.bad++; if(out>flat+1e-9*Math.max(1,Math.abs(flat))) F.gt++; if(out<flat-1e-6*Math.max(1,Math.abs(flat))) F.lt++; };
const probe=()=>{ const G=F.fn; for(const v of w.villages){ for(const r of ['clothes','food','tool','wood','wheat']){ const s0=v.storage[r]||0;
  { const P=E._priceParamsV2(v,r), S=E._impactSegs(P); if(S.flat==null&&!(S.sHi>0&&isFinite(S.sHi))) { v.storage[r]=s0; continue; } v.storage[r]=S.flat!=null?s0+100:S.sHi*2+1000; } const fg=E._t1831OutF(v,r,100); G.glut++; if(Math.abs(fg-1)>1e-9) G.glutBad++;
  v.storage[r]=0; const fe=E._t1831OutF(v,r,100); const mm=mp(v,r); if(mm>0){ G.empty++; if(!(fe<1-1e-6)) G.emptyBad++; G.hand++; if(Math.abs(fe*mm*100-E._impactSellV2(v,r,100))>1e-9*Math.max(1,E._impactSellV2(v,r,100))) G.handBad++; }
  const sc=(h)=>{ let prev=E._t1831OutF(v,r,1), j=0; for(let q=1+h;q<=400+1e-9;q+=h){ const f=E._t1831OutF(v,r,q); G.mono++; if(f>prev+1e-9) G.monoBad++; j=Math.max(j,Math.abs(prev-f)); prev=f; } return j; }; const j1=sc(1), j2=sc(0.5); if(j1>0) G.jump=Math.max(G.jump, j2/j1);
  v.storage[r]=s0; } } };` : 'const probe=()=>{};'}
const seen=new Set();
for(let d=0;d<60;d++){ E.tickWorldV2(w); if(d===29) probe(); for(const c of w.caravans||[]){ if(seen.has(c.id)) continue; seen.add(c.id); dep.push([c.departDay,c.from.name,c.to.name,c.giveRes,+c.giveAmt.toFixed(6),c.returnRes||null]); } }
const fp=w.villages.map(v=>v.name+':'+v.npcs.length+'/'+Object.keys(v.storage).sort().map(k=>k+'='+(+v.storage[k]).toFixed(6)).join(',')).join(' ');
console.log(JSON.stringify({on:!!E.T1831_OUT_IMPACT,fp,dep,F}));`;
function run(code, env) {
  const e = Object.assign({}, process.env); for (const k of ['T1794_RETURN_VALUE', 'T1794_NO_MEMO', 'T1818_RET_HOME_IMPACT', 'T1831_OUT_IMPACT', 'T784_CARGO_AGE']) delete e[k]; Object.assign(e, env);
  const r = cp.spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.log((r.stderr || '').slice(-1500)); throw new Error('아이 실패'); }
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const same = (x, y) => x.fp === y.fp && JSON.stringify(x.dep) === JSON.stringify(y.dep);
const tmpDir = require('./lib-tmp').dir('t1831');
console.log('T1831 — 떠날 때 나가는 다리 판 값을 적분으로(`T1831_OUT_IMPACT`)');
const ON = { T1794_RETURN_VALUE: '1' };
const check3 = (o) => ({ dec: o.F.n > 0 && o.F.bad === 0 && o.F.gt === 0, lt: o.F.lt });
try {
  const SEEDS = [7, 1020];
  console.log('\n㉠ 끔 = 종전 바이트(이 손잡이 첫 커밋의 앞 글자와)');
  const first = cp.spawnSync('git', ['log', '--format=%H', '-S', 'T1831_OUT_IMPACT', '--reverse', '--', 'sim/economy-sim-v2.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];
  const ref = first ? first + '~1' : 'HEAD';
  const old = path.join(tmpDir, 'v2-old.js'); fs.writeFileSync(old, cp.execSync(`git show ${ref}:sim/economy-sim-v2.js`, { cwd: ROOT, maxBuffer: 1 << 28 }));
  for (const seed of SEEDS) {
    const o = run(CHILD(old, null, seed, ''), ON);
    ok(o.dep.length > 0, `시드 ${seed} 앞 글자 판 출발 ${o.dep.length}`);
    for (const [lab, env] of [['없음', {}], ["'0'", { T1831_OUT_IMPACT: '0' }], ["'yes'", { T1831_OUT_IMPACT: 'yes' }]]) {
      const n = run(CHILD(null, null, seed, ''), Object.assign({}, ON, env));
      ok(!n.on && same(o, n), `시드 ${seed} · ${lab} = 앞 글자와 세계 지문 · 출발 목록 같음`);
    }
    const o0 = run(CHILD(old, null, seed, ''), {}), n0 = run(CHILD(null, null, seed, ''), { T1831_OUT_IMPACT: '1' });
    ok(same(o0, n0), `시드 ${seed} · '1' 이라도 T1794 끔이면 앞 글자(T1794 끔)와 같음`);
  }
  console.log('\n㉡ ㉢ ㉣ 켬(+ T1794 켬)');
  for (const seed of SEEDS) {
    const n = run(CHILD(null, null, seed, 'probe'), Object.assign({}, ON, { T1831_OUT_IMPACT: '1' }));
    const G = n.F.fn;
    ok(n.on, `시드 ${seed} '1' = 켬`);
    ok(G.glut > 0 && G.glutBad === 0, `시드 ${seed} ㉡ 곳간 = 곡선이 바닥에 닿는 곳(sHi) × 2 + 1000 → f = 1(1e-9 안 · ${G.glut}점 · 어긋남 ${G.glutBad})`);
    ok(G.empty > 0 && G.emptyBad === 0 && G.hand > 0 && G.handBad === 0, `시드 ${seed} ㉢ 빈 곳간 · 100 낱개 → f < 1 · f × 한계 값 × 100 = \`_impactSellV2(…, 100)\`(${G.empty}점 · 어긋남 ${G.emptyBad} · 손 셈 어긋남 ${G.handBad})`);
    const c = check3(n);
    ok(c.dec && c.lt > 0, `시드 ${seed} ㉢ 60날 세계 떠날 때 나가는 다리 값 ${n.F.n}줄 = 손 셈 적분(어긋남 ${n.F.bad} · 먹을 것 줄 ${n.F.food} 은 T1384 길 위 할인이 받는 값에 들어 손 셈 밖) · flat 보다 큼 ${n.F.gt} · 작음 ${c.lt}`);
    ok(G.mono > 0 && G.monoBad === 0 && G.jump <= 0.75, `시드 ${seed} ㉣ 양 1 → 400 f 가 안 오름(오른 점 ${G.monoBad}) · 걸음을 반으로 하면 가장 큰 한 걸음도 ${G.jump.toFixed(3)} 배(뛰는 데 없음)`);
    const off = run(CHILD(null, null, seed, ''), ON);
    ok(!same(off, n), `시드 ${seed} 켬은 세계를 바꾼다(끔 팔과 지문 다름)`);
  }
  console.log('\n㉤ 미끼(메모리 안 글자 바꿈)');
  const b = run(CHILD(null, BAIT, 1020, 'probe'), Object.assign({}, ON, { T1831_OUT_IMPACT: '1' }));
  const cb = check3(b);
  ok(!(cb.dec && cb.lt > 0), `미끼(적분을 flat 으로 · 바꾼 자리 1) → ㉢ 빨강이 잡힘(손 셈 어긋남 ${b.F.bad} · 작음 ${cb.lt})`);
} catch (e) { fail++; bad.push(String(e && e.message)); console.log('  ✗ ' + (e && e.stack)); }
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (fail) { for (const b of bad) console.log('  - ' + b); process.exit(1); }
