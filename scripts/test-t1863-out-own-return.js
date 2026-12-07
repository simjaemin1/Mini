#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1863-out-own-return.js — T1863: 떠날 때 받는 곳 값 읽기(T1831 적분)가 받는 마을 제 캐러밴의 돌아오는 짐을 안다(`T1863_OUT_OWN_RETURN` · 끔 기본 · T1831 켬일 때만) ===
//   식(sim/economy-sim-v2.js `_t1863Resv` 머리 주석): T1831 적분 f 를 곳간 + 먼저 닿을 그 마을 제 캐러밴의 돌아오는 같은 품목(q0) 뒤에서 읽는다 · 장부 = 있는 `_t1136RvAdd` · `_t1136Rv`.
//   ㉠ 끔 = 종전 바이트 — 없음 · '0' · 'yes' · 그리고 '1' 이라도 T1831 끔이면 손잡이 첫 커밋 앞 글자와 세계 지문 · 출발 목록 같음
//   ㉡ 먼저 닿을 돌아오는 짐이 있으면 읽은 f 가 낮다(곡선 위) · 손 셈(`_impactF` 차)과 같다
//   ㉢ 우리보다 늦게 닿을 짐은 값 무변 · 남의 마을 캐러밴(그 마을로 가는 / 그 마을에서 돌아가는) 짐도 값 무변 · 가는 길 캐러밴 짐 무변
//   ㉣ 켬(+ T1831 · T1794)은 60날 세계를 바꾼다(끔 팔과 지문 다름)
//   ㉤ 미끼 둘(메모리 안 글자 바꿈) — 장부를 안 읽은 사본은 ㉣ 빨강 · 장부 열쇠를 받는 마을(c.to)로 바꾼 사본은 ㉢ 남의 마을 무변이 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), V2 = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const BAIT_A = ["_r63 ? _t1136Rv(_r63, b.v, cand.res, day + travelDaysForDistance(dist)) : 0", '0'];
const BAIT_B = ["_t1136RvAdd(R, c.from, [{ res: c._returningRes, amt: c._returningAmt }], c.returnArriveDay)", "_t1136RvAdd(R, c.to, [{ res: c._returningRes, amt: c._returningAmt }], c.returnArriveDay)"];
const CHILD = (src, bait, seed, mode) => `
const fs=require('fs'),Module=require('module');const P=${JSON.stringify(V2)};
let s=${src ? `fs.readFileSync(${JSON.stringify(src)},'utf8')` : 'fs.readFileSync(P,\'utf8\')'};
${bait ? `const a=${JSON.stringify(bait[0])};if(s.split(a).length!==2)throw new Error('미끼 자리');s=s.replace(a,${JSON.stringify(bait[1])});` : ''}
const m=new Module(P,null);m.filename=P;m.paths=Module._nodeModulePaths(require('path').dirname(P));m._compile(s,P);const E=m.exports;
const w=E.createWorldV2({ seed:${seed}, villageCount: 5, namePool: ['가','나','다','라','마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
const dep=[]; const G={n:0,low:0,hand:0,handBad:0,late:0,lateBad:0,other:0,otherBad:0,out:0,outBad:0};
const probe=()=>{ if(!E._t1863Resv) return; const day=w.day||0; const keep=w.caravans; const [bv,ov]=[w.villages[0],w.villages[1]];
  for(const r of ['clothes','tool','wood','hemp','leather']){ const s0=bv.storage[r]||0; bv.storage[r]=1;
    const P0=E._priceParamsV2(bv,r), S=E._impactSegs(P0); if(S.flat!=null){ bv.storage[r]=s0; continue; }
    const q=20, tBy=day+3, f0=E._t1831OutF(bv,r,q,0);
    const own={state:'inbound',from:bv,to:ov,_returningRes:r,_returningAmt:30,returnArriveDay:day+1};
    const late={state:'inbound',from:bv,to:ov,_returningRes:r,_returningAmt:30,returnArriveDay:day+9};
    const toB={state:'inbound',from:ov,to:bv,_returningRes:r,_returningAmt:30,returnArriveDay:day+1};
    const outB={state:'outbound',from:bv,to:ov,giveRes:r,giveAmt:30,_returningRes:r,_returningAmt:30,arriveDay:day+1,returnArriveDay:day+2};
    const rv=(list)=>{ w.caravans=list; const R=E._t1863Resv(w); w.caravans=keep; return E._t1136Probe.rv(R,bv,r,tBy); };
    const q0=rv([own]); const f1=E._t1831OutF(bv,r,q,q0); G.n++; if(q0===30&&f1<f0-1e-9) G.low++;
    { const P=E._priceParamsV2(bv,r),SS=E._impactSegs(P),s=P.sEff; const mm=SS.flat!=null?SS.flat:s<=SS.sLo?SS.pLo:s>=SS.sHi?SS.pHi:SS.k*Math.pow(s,-P.e); const h=Math.min(1,((E._impactF(P,SS,s+q0+q)-E._impactF(P,SS,s+q0))/q)/mm); G.hand++; if(Math.abs(h-f1)>1e-9) G.handBad++; }
    G.late++; if(rv([late])!==0) G.lateBad++;
    G.other++; if(rv([toB])!==0) G.otherBad++;
    G.out++; if(rv([outB])!==0) G.outBad++;
    bv.storage[r]=s0; } };
const seen=new Set();
for(let d=0;d<60;d++){ E.tickWorldV2(w); if(d===29&&${mode === 'probe'}) probe(); for(const c of w.caravans||[]){ if(seen.has(c.id)) continue; seen.add(c.id); dep.push([c.departDay,c.from.name,c.to.name,c.giveRes,+c.giveAmt.toFixed(6),c.returnRes||null]); } }
const fp=w.villages.map(v=>v.name+':'+v.npcs.length+'/'+Object.keys(v.storage).sort().map(k=>k+'='+(+v.storage[k]).toFixed(6)).join(',')).join(' ');
console.log(JSON.stringify({on:!!E.T1863_OUT_OWN_RETURN,fp,dep,G}));`;
function run(code, env) {
  const e = Object.assign({}, process.env); for (const k of ['T1794_RETURN_VALUE', 'T1794_NO_MEMO', 'T1818_RET_HOME_IMPACT', 'T1831_OUT_IMPACT', 'T1863_OUT_OWN_RETURN', 'T784_CARGO_AGE']) delete e[k]; Object.assign(e, env);
  const r = cp.spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.log((r.stderr || '').slice(-1500)); throw new Error('아이 실패'); }
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const same = (x, y) => x.fp === y.fp && JSON.stringify(x.dep) === JSON.stringify(y.dep);
const tmpDir = require('./lib-tmp').dir('t1863');
console.log('T1863 — 떠날 때 받는 곳 값 읽기가 받는 마을 제 캐러밴의 돌아오는 짐을 안다(`T1863_OUT_OWN_RETURN`)');
const ON = { T1794_RETURN_VALUE: '1', T1831_OUT_IMPACT: '1' };
try {
  const SEEDS = [7, 1020];
  console.log('\n㉠ 끔 = 종전 바이트(이 손잡이 첫 커밋의 앞 글자와)');
  const first = cp.spawnSync('git', ['log', '--format=%H', '-S', 'T1863_OUT_OWN_RETURN', '--reverse', '--', 'sim/economy-sim-v2.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];
  const ref = first ? first + '~1' : 'HEAD';
  const old = path.join(tmpDir, 'v2-old.js'); fs.writeFileSync(old, cp.execSync(`git show ${ref}:sim/economy-sim-v2.js`, { cwd: ROOT, maxBuffer: 1 << 28 }));
  for (const seed of SEEDS) {
    const o = run(CHILD(old, null, seed, ''), ON);
    ok(o.dep.length > 0, `시드 ${seed} 앞 글자 판(T1831 켬) 출발 ${o.dep.length}`);
    for (const [lab, env] of [['없음', {}], ["'0'", { T1863_OUT_OWN_RETURN: '0' }], ["'yes'", { T1863_OUT_OWN_RETURN: 'yes' }]]) {
      const n = run(CHILD(null, null, seed, ''), Object.assign({}, ON, env));
      ok(!n.on && same(o, n), `시드 ${seed} · ${lab} = 앞 글자와 세계 지문 · 출발 목록 같음`);
    }
    const o0 = run(CHILD(old, null, seed, ''), { T1794_RETURN_VALUE: '1' }), n0 = run(CHILD(null, null, seed, ''), { T1794_RETURN_VALUE: '1', T1863_OUT_OWN_RETURN: '1' });
    ok(same(o0, n0), `시드 ${seed} · '1' 이라도 T1831 끔이면 앞 글자(T1831 끔)와 같음`);
  }
  console.log('\n㉡ ㉢ ㉣ 켬(+ T1831 · T1794)');
  for (const seed of SEEDS) {
    const n = run(CHILD(null, null, seed, 'probe'), Object.assign({}, ON, { T1863_OUT_OWN_RETURN: '1' })); const G = n.G;
    ok(n.on, `시드 ${seed} '1' = 켬`);
    ok(G.n > 0 && G.low === G.n, `시드 ${seed} ㉡ 먼저 닿을 제 캐러밴 돌아오는 짐 30 → 장부 30 · f 가 낮다(${G.low}/${G.n} 품목)`);
    ok(G.hand > 0 && G.handBad === 0, `시드 ${seed} ㉡ f = 손 셈 \`_impactF\` 차(곳간 + 30 뒤 20 낱개 ÷ 그 자리 한계 값 · 어긋남 ${G.handBad}/${G.hand})`);
    ok(G.late > 0 && G.lateBad === 0, `시드 ${seed} ㉢ 우리보다 늦게 닿을 짐(날 +9 ↔ 우리 +3) → 장부 0(어긋남 ${G.lateBad}/${G.late})`);
    ok(G.other > 0 && G.otherBad === 0, `시드 ${seed} ㉢ 남의 마을 캐러밴(그 마을에서 받아 제 집으로) 짐 → 장부 0(어긋남 ${G.otherBad}/${G.other})`);
    ok(G.out > 0 && G.outBad === 0, `시드 ${seed} ㉢ 가는 길 캐러밴 짐 → 장부 0(어긋남 ${G.outBad}/${G.out})`);
    const off = run(CHILD(null, null, seed, ''), ON), on2 = run(CHILD(null, null, seed, ''), Object.assign({}, ON, { T1863_OUT_OWN_RETURN: '1' }));
    ok(!same(off, on2), `시드 ${seed} ㉣ 켬은 60날 세계를 바꾼다(끔 팔과 지문 다름)`);
  }
  console.log('\n㉤ 미끼(메모리 안 글자 바꿈)');
  const offA = run(CHILD(null, null, 1020, ''), ON), ba = run(CHILD(null, BAIT_A, 1020, ''), Object.assign({}, ON, { T1863_OUT_OWN_RETURN: '1' }));
  ok(same(offA, ba), `미끼 A(떠남 줄이 장부를 안 읽음 · 바꾼 자리 1) → ㉣ "켬은 세계를 바꾼다" 가 빨강이 됨(켬 사본 = 끔)`);
  const bb = run(CHILD(null, BAIT_B, 1020, 'probe'), Object.assign({}, ON, { T1863_OUT_OWN_RETURN: '1' }));
  ok(bb.G.otherBad > 0, `미끼 B(장부 열쇠를 받는 마을 c.to 로 · 바꾼 자리 1) → ㉢ 남의 마을 무변이 빨강(어긋남 ${bb.G.otherBad}/${bb.G.other})`);
} catch (e) { fail++; bad.push(String(e && e.message)); console.log('  ✗ ' + (e && e.stack)); }
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (fail) { for (const b of bad) console.log('  - ' + b); process.exit(1); }
