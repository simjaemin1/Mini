#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1828-sap-future.js — T1828: 어린나무 문(T1746 `t1746SapCap`)의 앞날 값 = 그 마을 나무 값 기억(계측 값 `T1828_SAP_FUTURE` · 끔 기본) ===
//   식(sim/economy-sim.js `t1828Mem` 머리 주석): 문의 오른쪽 `R* × 바탕 값` → `R* × 기억` · 기억 = 그날 제 나무 값 `PF.at(곳간)` 의 EMA ·
//   α = 1 ÷ 다 자라는 날(`regrowStageOf('tree', d, 종)` 이 처음 'mature' 인 d 의 종 몫 가중) · 첫 값 = 바탕 · `v._t1828 = [날, 값]`(평범 칸 · 저장에 실림).
//   ① 끔 = 종전 바이트 — 없음 · '0' · 'yes' 에서 상한이 손잡이 첫 커밋 앞 글자와 같고 `v._t1828` 을 안 쓴다
//   ② 기억 = 바탕이면 종전과 같은 상한 · ③ 기억 = 바탕 × 2 면 상한 ≤ 종전 · 기억 = 바탕 × 0.5 면 상한 ≥ 종전
//   ④ 기억에 이어짐(기억을 잘게 올리면 상한이 안 오르고 뛰지 않음) · ⑤ 기억 손 셈(첫 값 = 바탕 · 하루 한 번 · α = 1 ÷ 다 자라는 날) · JSON 오감 그대로
//   ⑥ 미끼 둘(메모리 안 글자 바꿈) — 켬 갈래를 바탕으로 되돌린 사본은 ③ 빨강 · EMA 를 그날 값으로 바꾼 사본은 ⑤ 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), V1 = path.join(ROOT, 'sim', 'economy-sim.js');
const BAIT_A = ['R * (T1828_SAP_FUTURE ? t1828Mem(v, day, PF, S) : PF.base)', 'R * (T1828_SAP_FUTURE ? PF.base : PF.base)'];
const BAIT_B = ['m[1] += (p - m[1]) / D;', 'm[1] = p;'];
const CHILD = (src, bait) => `
const fs=require('fs'),Module=require('module');const P=${JSON.stringify(V1)};
let s=${src ? `fs.readFileSync(${JSON.stringify(src)},'utf8')` : 'fs.readFileSync(P,\'utf8\')'};
${bait ? `const a=${JSON.stringify(bait[0])};if(s.split(a).length!==2)throw new Error('미끼 자리');s=s.replace(a,${JSON.stringify(bait[1])});` : ''}
const m=new Module(P,null);m.filename=P;m.paths=Module._nodeModulePaths(require('path').dirname(P));m._compile(s,P);const E=m.exports;
const C=require(${JSON.stringify(path.join(ROOT, 'server', 'chunk'))});
const names=Object.keys(E.t1642Table().villages).filter(n=>E.t1642Table().villages[n].S0>50).slice(0,4);
let K=400; const base=3, PF={ base, hi: 1e9, at:(S)=>base*Math.max(0.05,Math.min(200,K/(S+40))) };   // 값 곡선(줄어드는 꼴) — 마을마다 K 를 R* 건넘이 어린나무 칸 가운데에 오게
const mk=(n)=>({ name:n, _world:{ t1650PriceFn:()=>PF }, storage:{ wood:0 } });
const out={ on: !!E.T1828_SAP_FUTURE, rows: [], touched: 0, F:{} };
for(const n of names){
  const v=mk(n); const T=E.t1617Trees(); E.t1672Cut(v, 0, T.Em*E.t1642Table().villages[n].S0*0.6);
  let d0=1; while(d0<4000){ const L=E.t1672Advance(v,d0); if(L.sap>0) break; d0++; }
  { const L=v._t1672, Es=E.t1672SapKg(), mat=Math.max(0,L.S0-L.stump-L.sap)*T.Em/T.U, sap=L.sap*Es/T.U; K=(T.Em/Es)*(mat+sap*0.5+40); }
  for(const S of [0,20,80,200,600]){ for(const mm of [null,1,2,0.5]){ const w=mk(n); w._t1672=JSON.parse(JSON.stringify(v._t1672)); w._t1672.day=null; if(mm!=null) w._t1828=[d0+1, base*mm];
      const cap=E.t1746SapCap(w, d0+1, S); out.rows.push([n,S,mm,cap]); if(mm==null&&w._t1828!==undefined&&!E.T1828_SAP_FUTURE) out.touched++; } }
  if(E.T1828_SAP_FUTURE){
    // ④ 이어짐: 기억을 잘게 올리며 상한
    const capAt=(x)=>{ const w=mk(n); w._t1672=JSON.parse(JSON.stringify(v._t1672)); w._t1672.day=null; w._t1828=[d0+1, base*x]; return E.t1746SapCap(w,d0+1,80); };
    const scan=(h)=>{ const c=[]; for(let x=0.3;x<=4.3+1e-9;x+=h) c.push(capAt(x)); return c; };
    const c1=scan(0.02), c2=scan(0.01); const rng=Math.max(1e-9,Math.max(...c2)-Math.min(...c2)); let up=0, j1=0, j2=0;
    for(let i=1;i<c1.length;i++){ if(c1[i]>c1[i-1]+1e-9) up++; j1=Math.max(j1,Math.abs(c1[i]-c1[i-1])/rng); }
    for(let i=1;i<c2.length;i++){ if(c2[i]>c2[i-1]+1e-9) up++; j2=Math.max(j2,Math.abs(c2[i]-c2[i-1])/rng); }
    const jump=[j1,j2];
    (out.F.cont||(out.F.cont=[])).push([n,up,jump,rng]);
    // ⑤ 손 셈: 첫 값 = 바탕 · 하루 한 번 · α = 1 ÷ D
    const D=E.t1828MatureDays(v); const L=E.t1672Ledger(v); let w=0,t=0; for(const k of L.keys){ let md=null; for(let d=0;d<20000;d++) if(C.regrowStageOf('tree',d,k==='_'?null:k)==='mature'){ md=d; break; } if(md!=null){ w+=L.sh[k]*md; t+=L.sh[k]; } }
    const z=mk(n); let hand=base, bad=0; const Ss=[0,30,10,300,5,5,90];
    for(let i=0;i<Ss.length;i++){ const day=100+i; const r1=E.t1828Mem(z,day,PF,Ss[i]); const r2=E.t1828Mem(z,day,PF,Ss[i]*3+7); hand+= (PF.at(Ss[i])-hand)/(w/t); if(Math.abs(r1-hand)>1e-9*hand||r2!==r1) bad++; }
    const js=JSON.parse(JSON.stringify(z._t1828)); (out.F.ema||(out.F.ema=[])).push([n,D,w/t,bad,js[0]===z._t1828[0]&&js[1]===z._t1828[1]]);
  }
}
console.log(JSON.stringify(out));`;
function run(code, env) {
  const e = Object.assign({}, process.env); for (const k of ['T1828_SAP_FUTURE']) delete e[k];
  Object.assign(e, { T1617_WOOD_DAY: '2', T1642_WOOD_SHARE: '1', T1650_WOOD_VALUE: '1', T1135_FUEL_EQ: '1', T1135_REGROW_K: '32', T1107_REGROW_K: '32', T1746_SAPLING_VALUE: '1' }, env);
  const r = cp.spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.log((r.stderr || '').slice(-1500)); throw new Error('아이 실패'); }
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const tmpDir = require('./lib-tmp').dir('t1828');
const byKey = (o) => { const M = {}; for (const r of o.rows) M[r[0] + '|' + r[1] + '|' + r[2]] = r[3]; return M; };
function check3(o, ref) {   // ref = 앞 글자 판(끔)의 상한 · o = 켬 판(기억을 미리 둔 줄)
  const M = byKey(o), R = byKey(ref); let eq = 0, eqBad = 0, lo = 0, loBad = 0, hi = 0, hiBad = 0, strict = 0;
  for (const k in R) { const [n, S, mm] = k.split('|'); if (mm !== 'null') continue; const off = R[k];
    const a = M[`${n}|${S}|1`], b = M[`${n}|${S}|2`], c = M[`${n}|${S}|0.5`];
    eq++; if (a !== off) eqBad++;
    lo++; if (!(b <= off + 1e-9)) loBad++; if (b < off - 1e-9) strict++;
    hi++; if (!(c >= off - 1e-9)) hiBad++; }
  return { eq, eqBad, lo, loBad, hi, hiBad, strict };
}
console.log('T1828 — 어린나무 문의 앞날 값 = 그 마을 나무 값 기억(`T1828_SAP_FUTURE`)');
try {
  console.log('\n① 끔 = 종전 바이트(이 손잡이 첫 커밋의 앞 글자와)');
  const first = cp.spawnSync('git', ['log', '--format=%H', '-S', 'T1828_SAP_FUTURE', '--reverse', '--', 'sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];
  const ref = first ? first + '~1' : 'HEAD';
  const old = path.join(tmpDir, 'v1-old.js'); fs.writeFileSync(old, cp.execSync(`git show ${ref}:sim/economy-sim.js`, { cwd: ROOT, maxBuffer: 1 << 28 }));
  const o = run(CHILD(old, null), {});
  const oldRows = JSON.stringify(o.rows.filter((r) => r[2] === null));
  ok(o.rows.length >= 40, `앞 글자 판 ${o.rows.length}줄(마을 ${new Set(o.rows.map((r) => r[0])).size} · 곳간 다섯 · 어린나무 선 날)`);
  for (const [lab, env] of [['없음', {}], ["'0'", { T1828_SAP_FUTURE: '0' }], ["'yes'", { T1828_SAP_FUTURE: 'yes' }]]) {
    const n = run(CHILD(null, null), env);
    ok(!n.on && JSON.stringify(n.rows.filter((r) => r[2] === null)) === oldRows && n.touched === 0, `${lab} = 앞 글자 상한과 같음 · \`v._t1828\` 안 씀`);
  }
  console.log('\n② ③ 켬: 기억 = 바탕 → 종전 상한 · 기억 × 2 → 상한 ≤ · 기억 × 0.5 → 상한 ≥');
  const on = run(CHILD(null, null), { T1828_SAP_FUTURE: '1' });
  ok(on.on, "'1' = 켬");
  const c3 = check3(on, o);
  ok(c3.eq > 0 && c3.eqBad === 0, `기억 = 바탕 → 상한 = 앞 글자(끔) 상한(${c3.eq}점 · 어긋남 ${c3.eqBad})`);
  ok(c3.lo > 0 && c3.loBad === 0 && c3.strict > 0, `기억 = 바탕 × 2 → 상한 ≤ 종전(${c3.lo}점 · 어긋남 ${c3.loBad} · 작아진 점 ${c3.strict})`);
  ok(c3.hi > 0 && c3.hiBad === 0, `기억 = 바탕 × 0.5 → 상한 ≥ 종전(${c3.hi}점 · 어긋남 ${c3.hiBad})`);
  console.log('\n④ 기억에 이어짐');
  for (const [n, up, j, rng] of on.F.cont) ok(up === 0 && j[0] < 0.5 && j[1] <= 0.6 * j[0], `${n}: 기억 0.3 → 4.3 바탕 상한이 안 오름(오른 점 ${up}) · 한 걸음 최대 폭의 ${(100 * j[0]).toFixed(2)} % → 걸음 반이면 ${(100 * j[1]).toFixed(2)} %(뛰는 데 없음 · 폭 ${rng.toFixed(2)})`);
  console.log('\n⑤ 기억 손 셈');
  for (const [n, D, hand, b, js] of on.F.ema) ok(Math.abs(D - hand) < 1e-9 && D > 100 && D < 400 && b === 0 && js, `${n}: 다 자라는 날 ${D.toFixed(1)} = regrowStageOf 종 몫 가중 · EMA 일곱 날 손 셈 어긋남 ${b} · 같은 날 두 번 = 한 번 · JSON 오감 그대로`);
  console.log('\n⑥ 미끼(메모리 안 글자 바꿈 · 바꾼 자리 1 씩)');
  const ba = run(CHILD(null, BAIT_A), { T1828_SAP_FUTURE: '1' }); const ca = check3(ba, o);
  ok(ca.strict === 0, `미끼 A(켬 갈래를 바탕으로 · 바꾼 자리 1) → ③ "작아진 점" 0 = 빨강이 잡힘(${ca.strict})`);
  const bb = run(CHILD(null, BAIT_B), { T1828_SAP_FUTURE: '1' });
  ok(bb.F.ema.some((x) => x[3] > 0), `미끼 B(EMA 를 그날 값으로 · 바꾼 자리 1) → ⑤ 손 셈 어긋남 ${bb.F.ema.map((x) => x[3]).join('/')} = 빨강이 잡힘`);
} catch (e) { fail++; bad.push(String(e && e.message)); console.log('  ✗ ' + (e && e.stack)); }
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (fail) { for (const b of bad) console.log('  - ' + b); process.exit(1); }
