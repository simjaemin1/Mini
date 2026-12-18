#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
require('./lib-pin-pre1212').apply();   // ★[T2269] 앞 글자 세계 지문 — 그 뒤 켬 기본 손잡이를 되돌림 '0' 으로(단언 무변 · lib 머리 참고)
// === scripts/test-t1818-ret-home.js — T1818: 받아 올 짐의 집 쪽 값을 적분으로(계측 값 `T1818_RET_HOME_IMPACT` · 끔 기본 · `T1794_RETURN_VALUE` 켬일 때만 읽음) ===
//   식(sim/economy-sim-v2.js `_t1818HomeP` 머리 주석): 집 쪽 한 단위 값 = `_impactSellV2(집, 품목, 닿는 양)` ÷ 닿는 양(정산이 쓰는 그 함수 · 새 수 0) — 끔 = 그날 집 값 그대로.
//   ① 끔 = 종전 바이트 — 손잡이 없음 · '0' · 'yes' · 그리고 '1' 이라도 T1794 끔이면 앞 글자(이 손잡이 첫 커밋의 앞)와 세계 지문 · 출발 목록 같음
//   ② 작은 짐은 flat 과 거의 같다(닿는 양 → 0 이면 그날 집 값) · 큰 짐은 flat 보다 작다 · 양에 단조(늘수록 안 오른다) · 손 셈 = `_impactSellV2` ÷ 양
//   ③ 켬('1' + T1794 켬)은 받아 올 짐 값을 바꾼다(같은 60날 세계에서 받아 올 값 합이 끔 팔보다 작다 · 세계 지문이 갈린다)
//   ④ 미끼 둘(메모리 안 글자 바꿈) — 켬 갈래를 그날 집 값으로 되돌린 사본은 ③ 빨강 · 적분을 맨 앞 한 점 값으로 바꾼 사본은 ② 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), V2 = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const BAIT_A = ['T1818_RET_HOME_IMPACT ? _t1818HomeP(a.v, r, buy.qty * (1 - loss)) :', 'T1818_RET_HOME_IMPACT ? (a.prices[r] || 0) :'];
const BAIT_B = ['return q > 0 ? _impactSellV2(home, r, q) / q : 0;', 'return q > 0 ? _impactSellV2(home, r, 1e-6) / 1e-6 : 0;'];
// 아이: 5마을 60날 세계(같은 기계 `createWorldV2` + `tickWorldV2`) — 글자를 바꿔 끼울 수 있게(앞 커밋 글자 · 미끼)
const CHILD = (src, bait, seed, mode) => `
const fs=require('fs'),Module=require('module');const P=${JSON.stringify(V2)};
let s=${src ? `fs.readFileSync(${JSON.stringify(src)},'utf8')` : 'fs.readFileSync(P,\'utf8\')'};
${bait ? `const a=${JSON.stringify(bait[0])};if(s.split(a).length!==2)throw new Error('미끼 자리');s=s.replace(a,${JSON.stringify(bait[1])});` : ''}
const m=new Module(P,null);m.filename=P;m.paths=Module._nodeModulePaths(require('path').dirname(P));m._compile(s,P);const E=m.exports;
const w=E.createWorldV2({ seed:${seed}, villageCount: 5, namePool: ['가','나','다','라','마'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
const dep=[]; let retSum=0, retN=0; const F={small:0,smallBad:0,big:0,bigBad:0,mono:0,monoBad:0,hand:0,handBad:0};
${mode === 'probe' ? `
w.onT1794=(d,a,b,r,out,ret)=>{ retSum+=ret; retN++; };
const probe=()=>{ for(const v of w.villages){ const pr=E.computeShadowPrices(v); for(const r of ['clothes','food','tool','wood','wheat']){ const p=pr[r]; if(!(p>0)) continue;
  const q0=1e-4, h0=E._t1818HomeP(v,r,q0); F.small++; if(!(Math.abs(h0-p)<=1e-3*p)) F.smallBad++;
  const qb=Math.max(50,(v.storage[r]||0)*2+50), hb=E._t1818HomeP(v,r,qb); F.big++; if(!(hb<p*(1-1e-6))) F.bigBad++;
  let prev=Infinity; for(const q of [0.01,1,5,20,80,300,1200,5000]){ const h=E._t1818HomeP(v,r,q); F.mono++; if(h>prev+1e-9) F.monoBad++; prev=h;
    F.hand++; if(Math.abs(h*q-E._impactSellV2(v,r,q))>1e-9*Math.max(1,Math.abs(h*q))) F.handBad++; } } } };` : 'const probe=()=>{};'}
const seen=new Set();
for(let d=0;d<60;d++){ E.tickWorldV2(w); if(d%15===14) probe(); for(const c of w.caravans||[]){ if(seen.has(c.id)) continue; seen.add(c.id); dep.push([c.departDay,c.from.name,c.to.name,c.giveRes,+c.giveAmt.toFixed(6),c.returnRes||null]); } }
const fp=w.villages.map(v=>v.name+':'+v.npcs.length+'/'+Object.keys(v.storage).sort().map(k=>k+'='+(+v.storage[k]).toFixed(6)).join(',')).join(' ');
console.log(JSON.stringify({on:!!E.T1818_RET_HOME_IMPACT,fp,dep,retSum,retN,F}));`;
function run(code, env) {
  const e = Object.assign({}, process.env); for (const k of ['T1794_RETURN_VALUE', 'T1794_NO_MEMO', 'T1818_RET_HOME_IMPACT']) delete e[k]; Object.assign(e, env);
  const r = cp.spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.log((r.stderr || '').slice(-1500)); throw new Error('아이 실패'); }
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const same = (x, y) => x.fp === y.fp && JSON.stringify(x.dep) === JSON.stringify(y.dep);
const tmpDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 't1818-'));
console.log('T1818 — 받아 올 짐의 집 쪽 값을 적분으로(`T1818_RET_HOME_IMPACT`)');
const ON = { T1794_RETURN_VALUE: '1' };
const check2 = (F, tag) => {
  ok(F.small > 0 && F.smallBad === 0, `${tag}작은 짐(0.0001) = 그날 집 값(상대 1e-3 안 · ${F.small}점 · 어긋남 ${F.smallBad})`);
  ok(F.big > 0 && F.bigBad === 0, `${tag}큰 짐(곳간 × 2 + 50) < 그날 집 값(${F.big}점 · 어긋남 ${F.bigBad})`);
  ok(F.mono > 0 && F.monoBad === 0, `${tag}양에 단조 — 양이 늘면 한 단위 값이 안 오른다(${F.mono}점 · 어긋남 ${F.monoBad})`);
  ok(F.hand > 0 && F.handBad === 0, `${tag}손 셈 — 한 단위 값 × 양 = \`_impactSellV2(집, 품목, 양)\`(${F.hand}점 · 어긋남 ${F.handBad})`);
};
try {
  const SEEDS = [7, 1020];
  console.log('\n① 끔 = 종전 바이트(이 손잡이 첫 커밋의 앞 글자와)');
  { const first = cp.spawnSync('git', ['log', '--format=%H', '-S', 'T1818_RET_HOME_IMPACT', '--reverse', '--', 'sim/economy-sim-v2.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];
    const ref = first ? first + '~1' : 'HEAD';
    const old = path.join(tmpDir, 'v2-old.js'); fs.writeFileSync(old, cp.execSync(`git show ${ref}:sim/economy-sim-v2.js`, { cwd: ROOT, maxBuffer: 1 << 28 }));
    for (const seed of SEEDS) {
      const o = run(CHILD(old, null, seed, ''), ON);
      for (const [lab, env] of [['없음', {}], ["'0'", { T1818_RET_HOME_IMPACT: '0' }], ["'yes'", { T1818_RET_HOME_IMPACT: 'yes' }]]) {
        const n = run(CHILD(null, null, seed, ''), Object.assign({}, ON, env));
        ok(!n.on && same(o, n), `시드 ${seed} · T1794 켬 · 손잡이 ${lab} = 앞 글자(${ref.slice(0, 9)}) 세계 지문 · 출발 ${n.dep.length}건 같음`);
      }
      const o0 = run(CHILD(old, null, seed, ''), {}), n0 = run(CHILD(null, null, seed, ''), { T1818_RET_HOME_IMPACT: '1' });
      ok(n0.on && same(o0, n0), `시드 ${seed} · '1' 이라도 T1794 끔이면 앞 글자와 같음(출발 ${n0.dep.length}건)`);
    } }
  console.log('\n② 작은 짐 ≈ flat · 큰 짐 < flat · 양에 단조 · 손 셈 (켬 세계 · 15날마다 다섯 마을 × 다섯 품목)');
  const R = {};
  for (const seed of SEEDS) { R[seed] = run(CHILD(null, null, seed, 'probe'), Object.assign({}, ON, { T1818_RET_HOME_IMPACT: '1' })); check2(R[seed].F, `시드 ${seed} · `); }
  console.log('\n③ 켬은 받아 올 짐 값을 바꾼다(같은 60날 · T1794 켬 끔 팔 ↔ 켬 팔)');
  for (const seed of SEEDS) {
    const off = run(CHILD(null, null, seed, 'probe'), ON), on = R[seed];
    ok(on.retN > 0 && on.retSum < off.retSum && !same(off, on), `시드 ${seed} · 받아 올 값 합 ${off.retSum.toFixed(1)} → ${on.retSum.toFixed(1)}(작아짐) · 세계 지문 갈림(출발 ${off.dep.length} → ${on.dep.length}건)`);
  }
  console.log('\n④ 미끼 둘(빨강이어야 한다)');
  { const seed = 1020, off = run(CHILD(null, null, seed, 'probe'), ON);
    const a = run(CHILD(null, BAIT_A, seed, 'probe'), Object.assign({}, ON, { T1818_RET_HOME_IMPACT: '1' }));
    const redA = !(a.retSum < off.retSum && !same(off, a));
    ok(redA, `미끼 A(켬 갈래를 그날 집 값으로) — 바꾼 자리 1 · ③ 빨강(받아 올 값 합 ${off.retSum.toFixed(1)} ↔ ${a.retSum.toFixed(1)})`);
    const b = run(CHILD(null, BAIT_B, seed, 'probe'), Object.assign({}, ON, { T1818_RET_HOME_IMPACT: '1' }));
    const redB = b.F.bigBad > 0 || b.F.handBad > 0;
    ok(redB, `미끼 B(적분을 맨 앞 한 점 값으로) — 바꾼 자리 1 · ② 빨강(큰 짐 어긋남 ${b.F.bigBad} · 손 셈 어긋남 ${b.F.handBad})`); }
} finally { fs.rmSync(tmpDir, { recursive: true, force: true }); }
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (fail) { for (const m of bad) console.log('  ✗ ' + m); process.exit(1); }
