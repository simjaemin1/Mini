#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1850-arrive-best.js — T1850: 도착 문 = 세 길 가운데 가장 큰 값(`T1850_ARRIVE_BEST` · 끔 기본) ===
//   ㉠ 여기서 팔고 받아 올 짐을 사서 집으로 · ㉡ 훑는 마을 가운데 그곳 ㉠ 사슬 − 더 걷는 운반비가 가장 큰 곳 · ㉢ 실은 채 집으로(sim/economy-sim-v2.js `t1850Pick`)
//   ① 끔 = 종전 바이트 — 없음 · '0' · 'yes' 에서 작은 세계(시드 11 · 8마을) 120날 교역 장부 · 곳간 · 사람이 손잡이 첫 커밋 앞 글자와 같다
//   ② 켬: 고른 길 = 세 값 가운데 가장 큰 길(모든 닿음) · 세 꼴(㉠ · ㉡ · ㉢ 이 가장 큼)이 다 나온다 · 고른 대로 움직였다(㉠ = 판 장부 · ㉡ = 갈 곳이 고른 곳 · ㉢ = 빈손 귀환)
//   ③ ㉡ 값 = 그곳 ㉠ 사슬 − 더 걷는 운반비(손 셈 — 같은 사슬을 다시 불러 뺌)
//   ④ 미끼 둘(메모리 안 글자 바꿈) — ㉠ 을 빼면 ② "㉠ 꼴" 빨강 · ㉡ 의 더 걷는 값을 빼면 ③ 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), V2 = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const BAIT_A = ['  const A = _t1850Chain(world, c, c.to, pricesTo, pricesFrom, q, q2, day, day);', '  const A = -Infinity;'];
const BAIT_B = [' - L.tc * q - (L2 ? L2.tc * q2 : 0);', ' - 0;'];
const HOOK = [['  const k = (B > A && B > C) ? 1 : (C > A ? 2 : 0);\n', '  const k = (B > A && B > C) ? 1 : (C > A ? 2 : 0);\n  if (global.__K50) global.__K50(c, k, A, B, C, alt);\n'],
  [' - L.tc * q - (L2 ? L2.tc * q2 : 0);\n', ' - L.tc * q - (L2 ? L2.tc * q2 : 0);\n    if (global.__V50) global.__V50(val, L.tc * q + (L2 ? L2.tc * q2 : 0), _t1850Chain(world, c, b, computeShadowPrices(b), pricesFrom, q * (1 - L.loss), q2 * (1 - L.loss), day + travelDaysForDistance(dH), day));\n']];
const CHILD = (src, bait, hook) => `
const fs=require('fs'),Module=require('module'),path=require('path');const P=${JSON.stringify(V2)};
let s=fs.readFileSync(${JSON.stringify(src || V2)},'utf8');
const rep=(a,b)=>{ if(s.split(a).length!==2) throw new Error('자리 '+a.slice(0,40)); s=s.replace(a,()=>b); };
${hook ? `for(const [a,b] of ${JSON.stringify(HOOK)}) rep(a,b);` : ''}
${bait ? `rep(${JSON.stringify(bait[0])},${JSON.stringify(bait[1])});` : ''}
const m=new Module(P,null);m.filename=P;m.id=P;m.paths=Module._nodeModulePaths(path.dirname(P));m._compile(s,P);m.loaded=true;require.cache[P]=m;const V=m.exports;
const K=[], VV=[]; const pend=new Map();
global.__K50=(c,k,A,B,C,alt)=>{ K.push([k,A,B,C]); pend.set(c,{k,alt:alt?alt.v.name:null,i:K.length-1}); };
global.__V50=(val,cost,ch)=>{ if(VV.length<4000) VV.push([val,cost,ch]); };
const W=V.createWorldV2({ seed: 11, villageCount: 8, picker: 'rational', infoRange: 5000, raidPer100: 0.005 });
let act=[0,0,0], actBad=0;
for(let d=0; d<120; d++){ V.tickWorldV2(W); for(const [c,p] of pend){ const ok = p.k===0 ? (!c._abandoned && c.to && (c._returningRes!==undefined)) : p.k===1 ? (c.to && c.to.name===p.alt) : !!c._abandoned; if(ok) act[p.k]++; else actBad++; } pend.clear(); }
const snap=W.villages.map(v=>[v.name,v.npcs.length,Object.keys(v.storage).sort().map(k=>+(+v.storage[k]||0).toFixed(6))]);
console.log(JSON.stringify({ on: !!V.T1850_ARRIVE_BEST, K, VV, act, actBad, trades: W.tradeLog.length, log: W.tradeLog.slice(-200).map(r=>[r.day,r.from,r.to,r.sent&&r.sent.res,r.sent&&r.sent.amt,r.bought&&r.bought.amt,!!r.rerouted,!!r.abandoned]), snap }));`;
function run(code, env) {
  const e = Object.assign({}, process.env); delete e.T1850_ARRIVE_BEST; Object.assign(e, env);
  const r = cp.spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.log((r.stderr || '').slice(-1500)); throw new Error('아이 실패'); }
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const tmpDir = require('./lib-tmp').dir('t1850');
const argmax = (r) => { let b = 0; for (let i = 1; i < 3; i++) if (r[1 + i] > r[1 + b]) b = i; return b; };
const shape = (o) => { const s = [0, 0, 0]; let badK = 0; for (const r of o.K) { const b = argmax(r); s[b]++; if (b !== r[0]) badK++; } return { s, badK }; };
console.log('T1850 — 도착 문 = 세 길 가운데 가장 큰 값(`T1850_ARRIVE_BEST`)');
try {
  console.log('\n① 끔 = 종전 바이트(손잡이 첫 커밋 앞 글자와)');
  const first = cp.spawnSync('git', ['log', '--format=%H', '-S', 'T1850_ARRIVE_BEST', '--reverse', '--', 'sim/economy-sim-v2.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];
  const ref = first ? first + '~1' : 'HEAD';
  const old = path.join(tmpDir, 'v2-old.js'); fs.writeFileSync(old, cp.execSync(`git show ${ref}:sim/economy-sim-v2.js`, { cwd: ROOT, maxBuffer: 1 << 28 }));
  const o = run(CHILD(old, null, false), {});
  ok(o.trades > 50 && o.snap.length === 8, `앞 글자 판: 작은 세계 120날 교역 장부 ${o.trades}줄 · 마을 8`);
  const ref1 = JSON.stringify([o.trades, o.log, o.snap]);
  for (const [lab, env] of [['없음', {}], ["'0'", { T1850_ARRIVE_BEST: '0' }], ["'yes'", { T1850_ARRIVE_BEST: 'yes' }]]) {
    const n = run(CHILD(null, null, false), env);
    ok(!n.on && JSON.stringify([n.trades, n.log, n.snap]) === ref1, `${lab} = 앞 글자와 같음(교역 장부 끝 200줄 · 곳간 · 사람)`);
  }
  console.log('\n② 켬: 고른 길 = 가장 큰 값');
  const on = run(CHILD(null, null, true), { T1850_ARRIVE_BEST: '1' });
  const S = shape(on);
  ok(on.on && on.K.length > 100, `'1' = 켬 · 닿음 ${on.K.length}`);
  ok(S.badK === 0, `모든 닿음에서 고른 길 = 세 값 가운데 가장 큰 길(어긋남 ${S.badK})`);
  ok(S.s[0] > 0 && S.s[1] > 0 && S.s[2] > 0, `세 꼴이 다 나옴 — ㉠ 가장 큼 ${S.s[0]} · ㉡ ${S.s[1]} · ㉢ ${S.s[2]}`);
  ok(on.actBad === 0 && on.act[0] > 0 && on.act[1] > 0 && on.act[2] > 0, `고른 대로 움직임 — ㉠ ${on.act[0]} · ㉡ ${on.act[1]} · ㉢ ${on.act[2]} · 어긋남 ${on.actBad}`);
  console.log('\n③ ㉡ 값 = 그곳 사슬 − 더 걷는 운반비');
  { let n = 0, b3 = 0, pos = 0; for (const [val, cost, ch] of on.VV) { n++; if (cost > 0) pos++; if (Math.abs(ch - cost - val) > 1e-9 * Math.max(1, Math.abs(ch))) b3++; }
    ok(n > 100 && pos > 0 && b3 === 0, `${n}점(운반비 > 0 ${pos}) · 손 셈 어긋남 ${b3}`); }
  console.log('\n④ 미끼(메모리 안 글자 바꿈 · 바꾼 자리 1 씩)');
  const ba = run(CHILD(null, BAIT_A, true), { T1850_ARRIVE_BEST: '1' }); const SA = shape(ba);
  ok(!(SA.s[0] > 0 && ba.act[0] > 0), `미끼 A(㉠ 을 뺌 · 바꾼 자리 1) → ② "㉠ 꼴" ${SA.s[0]} · ㉠ 움직임 ${ba.act[0]} = 빨강이 잡힘`);
  const bb = run(CHILD(null, BAIT_B, true), { T1850_ARRIVE_BEST: '1' });
  { let b3 = 0; for (const [val, cost, ch] of bb.VV) if (Math.abs(ch - cost - val) > 1e-9 * Math.max(1, Math.abs(ch))) b3++;
    ok(b3 > 0, `미끼 B(더 걷는 값을 뺌 · 바꾼 자리 1) → ③ 어긋남 ${b3} = 빨강이 잡힘`); }
} catch (e) { fail++; bad.push(String(e && e.message)); console.log('  ✗ ' + (e && e.stack)); }
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (fail) { for (const b of bad) console.log('  - ' + b); process.exit(1); }
