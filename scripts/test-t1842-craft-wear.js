#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1842-craft-wear.js — T1842: 재봉사 수 식(`tailorTarget` → `craftLaborTarget`)의 닳는 몫 = 실제 닳는 줄의 값(`T1842_CRAFT_WEAR` · T1868 켬 기본 · '0' 만 끔) ===
//   실제 옷 닳음(sim/economy-sim.js tickVillage `_wear`) = `clothWearDay(v, N)` = N × CLOTH_WEAR_PC × (1 + 2 × 추위) — 켬이면 재봉사 수 식의 마모 몫이 같은 함수.
//   ① 끔 = 종전 바이트 — '0' 에서(T1868 켬 기본 뒤 끔은 '0' 만 · 없음 · 'yes' 는 켬 = '1' 과 같은 격자) 재봉사 · 갑옷장이 목표 격자와 작은 세계 120날(옷 곳간 · 직업 셈)이 손잡이 첫 커밋 앞 글자와 같다
//   ② 곳간 = 목표의 10 배: 켬 = 닳는 것만(손 셈 round(N × 율 ÷ 0.5)) · 끔 = 곳간 비례(손 셈 round(곳간 × 율 ÷ 0.5))
//   ③ 곳간 < 목표: 켬 · 끔 둘 다 손 셈과 같고 차이 ≤ round((목표 − 곳간) × 율 ÷ 0.5) + 1
//   ④ 옷감 없는 마을 = 0(켬 · 끔) · ⑤ 켬 작은 세계 120날이 돈다(재봉사 ≤ 끔)
//   ⑥ 미끼 둘(메모리 안 글자 바꿈) — 켬 갈래를 곳간 × 율로 되돌린 사본은 ② 빨강 · 켬 마모 몫을 사람 수 × 2 로 바꾼 사본은 ② 빨강
const path = require('path'), fs = require('fs'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), V1 = path.join(ROOT, 'sim', 'economy-sim.js'), V2 = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const BAIT_A = ['wearDay: clothWearDay(v, v.npcs.length) });', 'decay: CLOTH_WEAR_PC * (1 + 2 * (v._coldStress || 0)) });'];
const BAIT_B = ['wearDay: clothWearDay(v, v.npcs.length) });', 'wearDay: clothWearDay(v, v.npcs.length * 2) });'];
const CHILD = (src, bait, world) => `
const fs=require('fs'),Module=require('module');const P=${JSON.stringify(V1)};
let s=${src ? `fs.readFileSync(${JSON.stringify(src)},'utf8')` : 'fs.readFileSync(P,\'utf8\')'};
${bait ? `const a=${JSON.stringify(bait[0])};if(s.split(a).length!==2)throw new Error('미끼 자리');s=s.replace(a,${JSON.stringify(bait[1])});` : ''}
s+='\\n;module.exports.__T={tailorTarget,armorsmithTarget};';
const m=new Module(P,null);m.filename=P;m.id=P;m.paths=Module._nodeModulePaths(require('path').dirname(P));m._compile(s,P);m.loaded=true;require.cache[P]=m;const E=m.exports;
const out={ on: !!(E.t1842 && E.t1842().on), grid: [], arm: [], world: null };
const MATS=E.CLOTH_MATS;
for(const N of [1,7,40,150,400]) for(const cold of [0,0.4,1]) for(const ratio of [0,0.3,0.9,1.0,1.5,4,10,25]) for(const mat of ['hemp','fur',null]){
  const st=N*1.2*ratio; const v={ npcs:new Array(N).fill(0).map(()=>({})), storage:{ clothes:st }, _coldStress:cold, counts:{} };
  if(mat) v.storage[mat]=5;
  out.grid.push([N,cold,ratio,mat,E.__T.tailorTarget(v)]);
}
for(const w of [0,3,20]) for(const a of [0,2,15,80]) out.arm.push([w,a,E.__T.armorsmithTarget({ storage:{ armor:a }, counts:{ warrior:w }, npcs:[] })]);
${world ? `
const V2=require(${JSON.stringify(V2)});
const W=V2.createWorldV2({ seed: 11, villageCount: 6, picker: 'rational', infoRange: 5000, raidPer100: 0.005 });
const snap=[]; let tl=0;
for(let d=0; d<120; d++){ V2.tickWorldV2(W); if(d%10===9) for(const v of W.villages){ const c={}; for(const p of v.npcs) c[p.currentJob]=(c[p.currentJob]||0)+1; snap.push([d,v.name,v.npcs.length,v.storage.clothes,c.tailor||0,JSON.stringify(c)]); if(d===119) tl+=c.tailor||0; } }
out.world={ snap, tl };` : ''}
console.log(JSON.stringify(out));`;
function run(code, env) {
  const e = Object.assign({}, process.env); for (const k of ['T1842_CRAFT_WEAR']) delete e[k];
  Object.assign(e, env);
  const r = cp.spawnSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) { console.log((r.stderr || '').slice(-1500)); throw new Error('아이 실패'); }
  return JSON.parse(r.stdout.trim().split('\n').pop());
}
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const tmpDir = require('./lib-tmp').dir('t1842');
const R = (x) => Math.round(x);
const rate = (c) => 0.004 * (1 + 2 * c);   // CLOTH_WEAR_PC(:4820) × 추위 가중(닳는 줄과 같은 꼴 — 손 셈)
const handOff = (N, c, st) => { const des = N * 1.2, def = Math.max(0, des - st), need = def / 30 + st * rate(c) / 0.5; return st < des ? Math.max(1, R(need)) : R(need); };
const handOn = (N, c, st) => { const des = N * 1.2, def = Math.max(0, des - st), need = def / 30 + N * rate(c) / 0.5; return st < des ? Math.max(1, R(need)) : R(need); };
function check2(o) {   // 곳간 ≥ 10 × 목표 · 옷감 있음
  let n = 0, onBad = 0, offBad = 0; const rows = o.grid.filter((g) => g[2] >= 10 && g[3]);
  for (const [N, c, ratio, , t] of rows) { n++; const st = N * 1.2 * ratio; if (o.on ? t !== handOn(N, c, st) : t !== handOff(N, c, st)) (o.on ? onBad++ : offBad++); }
  return { n, onBad, offBad };
}
console.log('T1842 — 재봉사 수 식의 닳는 몫 = 실제 닳는 줄(`T1842_CRAFT_WEAR`)');
try {
  console.log('\n① 끔 = 종전 바이트(이 손잡이 첫 커밋의 앞 글자와)');
  const first = cp.spawnSync('git', ['log', '--format=%H', '-S', 'T1842_CRAFT_WEAR', '--reverse', '--', 'sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n')[0];
  const ref = first ? first + '~1' : 'HEAD';
  const old = path.join(tmpDir, 'v1-old.js'); fs.writeFileSync(old, cp.execSync(`git show ${ref}:sim/economy-sim.js`, { cwd: ROOT, maxBuffer: 1 << 28 }));
  // ★[T2269] 앞 글자(이 손잡이 첫 커밋 앞)와 견주는 판은 그 뒤 켬 기본으로 뒤집힌 손잡이를 끔 팔 '0' 으로 못 박는다 — 지금 v1(과 그것을 읽는 v2)이
  //   그 손잡이를 켠 채로 돌면 앞 글자 세계와 갈린다(T1725 자급 나무 · T2093 · T2094 · T2114 · T1929 · T1936 · T1422 곁일 · T2154 현장). 단언 무변.
  const PIN0 = { T2093_SUBSIST_NO_FOOD: '0', T1929_FAMINE_MF: '0', T1936_HUNT_SEEN: '0', T2154_SIDE_SITES: '0', T1422_SIDE_WORK: '0', T1725_WOOD_NEED: '0', T2114_DOOR_CAN_MAKE: '0', T2094_MASON_REAL_OUT: '0' };
  const o = run(CHILD(old, null, true), PIN0);
  ok(o.grid.length === 360 && o.world.snap.length === 72, `앞 글자 판: 격자 ${o.grid.length}점 · 작은 세계(시드 11 · 6마을) 120날 표본 ${o.world.snap.length}줄`);
  const oldG = JSON.stringify([o.grid, o.arm]), oldW = JSON.stringify(o.world.snap);
  let offW = null;
  for (const [lab, env, w] of [["'0'", Object.assign({ T1842_CRAFT_WEAR: '0' }, PIN0), true]]) {   // ★[T1868] 켬 기본 — 끔은 '0' 만
    const n = run(CHILD(null, null, w), env);
    ok(!n.on && JSON.stringify([n.grid, n.arm]) === oldG && (!w || JSON.stringify(n.world.snap) === oldW), `${lab} = 앞 글자와 같음(재봉사 · 갑옷장이 목표 격자${w ? ' · 세계 120날 옷 곳간 · 직업 셈' : ''})`);
    if (w) offW = run(CHILD(null, null, true), { T1842_CRAFT_WEAR: '0' }).world;   // ★[T2269] ⑤ 의 끔 세계 = 켬 판과 이 손잡이만 다른 판(위 못 박음 없이 — 지금 기본 세계)
  }
  console.log('\n② 곳간 = 목표의 10 배 이상');
  const c2off = check2(o);
  ok(c2off.n > 0 && c2off.offBad === 0, `끔: 곳간 비례 손 셈 round(곳간 × 율 ÷ 0.5)와 같음(${c2off.n}점 · 어긋남 ${c2off.offBad})`);
  const on = run(CHILD(null, null, true), { T1842_CRAFT_WEAR: '1' });
  ok(on.on, "'1' = 켬");
  for (const [lab, env] of [['없음', {}], ["'yes'", { T1842_CRAFT_WEAR: 'yes' }]]) {   // ★[T1868] 켬 기본 — 없음 · '0' 아닌 값 = '1' 과 같은 격자 · 세계
    const n = run(CHILD(null, null, true), env);
    ok(n.on && JSON.stringify([n.grid, n.arm]) === JSON.stringify([on.grid, on.arm]) && JSON.stringify(n.world.snap) === JSON.stringify(on.world.snap), `${lab} = 켬('1' 과 같은 격자 · 세계 120날)`);
  }
  const c2 = check2(on);
  ok(c2.n > 0 && c2.onBad === 0, `켬: 닳는 것만 손 셈 round(N × 율 ÷ 0.5)와 같음(${c2.n}점 · 어긋남 ${c2.onBad})`);
  { const g = (x, N, c, r) => x.grid.find((q) => q[0] === N && q[1] === c && q[2] === r && q[3] === 'hemp')[4];
    ok(g(on, 400, 0.4, 25) === g(on, 400, 0.4, 10) && g(o, 400, 0.4, 25) > 2 * g(o, 400, 0.4, 10) * 0.99, `400명 · 추위 0.4 · 곳간 10 → 25 배: 켬 ${g(on, 400, 0.4, 10)} → ${g(on, 400, 0.4, 25)}(그대로) · 끔 ${g(o, 400, 0.4, 10)} → ${g(o, 400, 0.4, 25)}(곳간 따라)`); }
  console.log('\n③ 곳간 < 목표');
  { let n = 0, bad3 = 0, gap = 0;
    for (let i = 0; i < on.grid.length; i++) { const [N, c, ratio, mat, t] = on.grid[i]; if (!(ratio < 1) || !mat) continue; n++; const st = N * 1.2 * ratio, f = o.grid[i][4];
      if (t !== handOn(N, c, st) || f !== handOff(N, c, st)) bad3++; if (Math.abs(t - f) > R((N * 1.2 - st) * rate(c) / 0.5) + 1) gap++; }
    ok(n > 0 && bad3 === 0 && gap === 0, `켬 · 끔 둘 다 손 셈과 같음 · 차이 ≤ round(결손 × 율 ÷ 0.5) + 1(${n}점 · 손 셈 어긋남 ${bad3} · 차이 넘침 ${gap})`); }
  console.log('\n④ 옷감 없는 마을');
  ok(on.grid.filter((g) => !g[3]).every((g) => g[4] === 0) && o.grid.filter((g) => !g[3]).every((g) => g[4] === 0), `켬 · 끔 둘 다 0(${on.grid.filter((g) => !g[3]).length}점)`);
  ok(JSON.stringify(on.arm) === JSON.stringify(o.arm), '갑옷장이 목표는 켬에서도 그대로(곳간 비례 닳음 — 안 바꿈)');
  console.log('\n⑤ 켬 작은 세계 120날');
  ok(on.world.snap.length === 72 && on.world.tl <= offW.tl, `돈다 · 날 120 재봉사 켬 ${on.world.tl} ≤ 끔 ${offW.tl}`);
  console.log('\n⑥ 미끼(메모리 안 글자 바꿈 · 바꾼 자리 1 씩)');
  const ba = run(CHILD(null, BAIT_A, false), { T1842_CRAFT_WEAR: '1' }); const ca = check2(ba);
  ok(ca.onBad > 0, `미끼 A(켬 갈래를 곳간 × 율로 · 바꾼 자리 1) → ② 켬 어긋남 ${ca.onBad} = 빨강이 잡힘`);
  const bb = run(CHILD(null, BAIT_B, false), { T1842_CRAFT_WEAR: '1' }); const cb = check2(bb);
  ok(cb.onBad > 0, `미끼 B(마모 몫 사람 수 × 2 · 바꾼 자리 1) → ② 켬 어긋남 ${cb.onBad} = 빨강이 잡힘`);
} catch (e) { fail++; bad.push(String(e && e.message)); console.log('  ✗ ' + (e && e.stack)); }
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
if (fail) { for (const b of bad) console.log('  - ' + b); process.exit(1); }
