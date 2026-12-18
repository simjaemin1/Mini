#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1752-leave-bd.js — [T1752 · S3 T1750 회부 1 · 3 답] 떠남 · 출생 식의 팔 Ⓑ(`T1641_LEAVE_MBMC=B`) ===
// ★[T1876] 팔 Ⓓ(`=D`)는 걷었다(내린 팔 · 족보 1142) — ㉡ ㉢ ㉣ · 미끼 ⓑ 를 뺐고 ㉤ 는 'D' 가 이제 끔과 같은 160날인지 본다.
//
// ★카드(지시/지시_T1752.md 할 일 1 · 4):
//   ㉠ 'B' = Ⓐ 의 줄에서 a EMA 의 α 만 그날 1 ÷ H(`t1297NeedDays`) — 하루 거둠만 반으로 꺼진 날 P 변화 = (1/H)·½·P(Ⓐ 의 α 0.01 이 아니다)
//   ㉤ 끔 · '1' · 'A' = 종전 바이트(T1752 앞 가지 머리 0802e582d 의 econ 과 같은 160날) · 'B' 는 'A' 와 다른 세계(손잡이가 문다) · 'D'(걷음) = 끔
// ★미끼 하나(이 파일 안 · 바꾼 자리 정확히 1곳): ⓐ α 를 Ⓐ 의 0.01 로 되돌린 사본 → ㉠ 빨강
// ★날짜 · 벽시계 0(econ 날은 수로 준다).
// 실행: node scripts/test-t1752-leave-bd.js
'use strict';
if (process.env.T1725_WOOD_NEED == null) process.env.T1725_WOOD_NEED = '0';   // ★[T2203] 자급 나무 당김 끔(T1725) 켬 기본 전의 판 — 이 하네스는 나무 당김을 재지 않는다(옛 커밋 econ 과 견주는 판 · 작은 판 세계가 갈림)
if (process.env.T1457_NO_K_DEATH == null) process.env.T1457_NO_K_DEATH = '0'; if (process.env.T1838_HEALTH_NO_DEL == null) process.env.T1838_HEALTH_NO_DEL = '0';   // ★[T1954] 끈 세계(식이 사람을 지우는 판)를 재는 하네스 — 묶음 ⓓᶠ 켬 기본 뒤에도 끈 세계로
if (process.env.T1815_FORGE_FIRE_ONCE == null) process.env.T1815_FORGE_FIRE_ONCE = '0';   // ★[T1875] T1815 야금공 불 한 번 켬 기본 — 이 하네스의 끔 = origin/main 대조(끈 세계 전제)가 켬 기본이면 갈린다(다루는 것은 야금공 불이 아님 · 끈 판 초록)
if (process.env.T1419_FOOD_NEED == null) process.env.T1419_FOOD_NEED = '0';   // ★[T1926] 켬 기본(seen) 전 세계 — 끔 줄을 옛 econ(seen 끔 기본)과 같은 세계로 견준다(되돌림 글자 '0')
if (process.env.T1422_SIDE_WORK == null) process.env.T1422_SIDE_WORK = '0';   // ★[T2119] 곁일 T1422 켬 기본 — 이 하네스의 대조(옛 econ = 곁일 끔 세계)를 같은 세계로 견준다(되돌림 글자 '0')
if (process.env.T2094_MASON_REAL_OUT == null) process.env.T2094_MASON_REAL_OUT = '0'; if (process.env.T2114_DOOR_CAN_MAKE == null) process.env.T2114_DOOR_CAN_MAKE = '0'; if (process.env.T2093_SUBSIST_NO_FOOD == null) process.env.T2093_SUBSIST_NO_FOOD = '0'; if (process.env.T2112_SUBSIST_NO_DUP == null) process.env.T2112_SUBSIST_NO_DUP = '0';   // ★[T2151] 넷 켬 기본 — 이 하네스의 끔 = origin/main 대조(끈 세계 전제)는 넷 '0' 세계로 견준다(되돌림 글자 '0' · 제품 무관)
if (process.env.T2154_SIDE_SITES == null) process.env.T2154_SIDE_SITES = '0';   // ★[T2226] 곁일 현장 켬 기본 — econ 이 마을에 그날 땔감 바람 칸을 단다(값 0 · 지문만) → 이 하네스의 끔 = 옛 econ 바이트 대조는 끈 세계로
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const F_E = path.join(ROOT, 'sim', 'economy-sim.js');
const BASE = process.env.T1752_BASE || '0802e582d';   // T1752 앞 가지 머리(팔 Ⓑ · Ⓓ 없는 econ)
const BAIT_B_FROM = 'const al = T1752_B ? Math.min(1, 1 / Math.max(1, H0)) : T1694_ALPHA;', BAIT_B_TO = 'const al = T1694_ALPHA;';

// ── 아이 — 한 마을 econ 160날 ──
if (process.argv[2] === '--world') {
  const E = require(path.resolve(process.argv[3]));
  E.setSeed(11);
  const v = E.createVillage({ name: '시험', initialPop: 60, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 });
  v.storage.food = 60 * 60; v.storage.wood = 60 * 50;
  const rows = [];
  for (let d = 1; d <= 160; d++) {
    if (d === 80) { v.land.fertility *= 0.5; v.storage.food *= 0.5; }
    E.tickVillage(v, d);
    rows.push([d, v.npcs.length, +(v._dPAccum || 0).toFixed(9), +E.totalFoodEquivalent(v).toFixed(6)]);
  }
  const strip = JSON.stringify(v, (k, x) => (k === '_world' || k === '_priceCache') ? undefined : x);
  process.stdout.write('\n' + JSON.stringify({ on: !!E.T1641_LEAVE_MBMC, h: crypto.createHash('sha1').update(JSON.stringify(rows)).update(strip).digest('hex') }));
  process.exit(0);
}

// ── 아이 — 정본 `t1641Day` 줄 · `t1641M` 모형 · `t1641Birth` ──
if (process.argv[2] === '--unit') {
  const E = require(path.resolve(process.argv[3]));
  E.setSeed(7);
  const mkV = (food) => { const v = E.createVillage({ name: '집', initialPop: 60, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 }); for (const k of Object.keys(v.storage)) v.storage[k] = 0; v.storage.food = food; return v; };
  const cntOf = (v) => { const k = v.counts || {}; return ['farmer', 'fisher', 'hunter'].reduce((s, j) => s + (k[j] || 0), 0) + 0.5 * (k.forager || 0); };
  const N0 = mkV(0).npcs.length;
  // ㉠ 날 101 하루만 반(곳간 넉넉) — P 변화 ÷ (½ · P100) = 그날 α
  const vA = mkV(60 * 400); let P100 = null, P101 = null, H101 = null;
  for (let d = 1; d <= 101; d++) {
    const c = cntOf(vA), a = 1.05 * N0 / c;
    E.t1641Day(vA, d, vA.npcs.length, 0, (d === 101 ? 0.5 : 1) * a * c, 0);
    const R = vA._t1641Ring, row = R[R.length - 1];
    if (d === 100) P100 = row.P;
    if (d === 101) { P101 = row.P; H101 = E.t1297NeedDays(d, vA); }
  }
  const alpha = (P100 - P101) / (0.5 * P100);
  const out = { on: !!E.T1641_LEAVE_MBMC, alpha, H101 };
  process.stdout.write('\n' + JSON.stringify(out));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? '  ' + JSON.stringify(x) : '')); return !!c; };
const tmp = [];
process.on('exit', () => { for (const f of tmp) { try { fs.rmSync(f, { force: true }); } catch (e) {} } });
const child = (args, env) => {
  const e = Object.assign({}, process.env); delete e.T1641_LEAVE_MBMC; Object.assign(e, env || {});
  const r = spawnSync(process.execPath, [__filename].concat(args), { env: e, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 900000 });
  try { return JSON.parse(String(r.stdout || '').trim().split('\n').pop()); } catch (err) { return { err: String(err), tail: String(r.stderr || '').slice(-400) }; }
};
const copyWith = (from, to, tag) => {
  const src = fs.readFileSync(F_E, 'utf8'); const cnt = src.split(from).length - 1;
  const f = path.join(ROOT, 'sim', `_t1752_${tag}_${process.pid}.js`); fs.writeFileSync(f, src.split(from).join(to)); tmp.push(f);
  return { cnt, f };
};
const judgeB = (u, tag) => ok(!u.err && u.on && u.H101 > 1 && Math.abs(u.alpha - 1 / u.H101) < 1e-6 && Math.abs(u.alpha - 0.01) > 1e-4,
  `${tag}㉠ 'B' — 하루 꺼진 날 P 가 움직인 몫 = 1 ÷ 그날 H(Ⓐ 의 0.01 아님)`, { alpha: u.alpha, H: u.H101 });

console.log("① 팔 Ⓑ — 정본 `t1641Day` 줄(켬 B)");
const UB = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'B' });
judgeB(UB, '');
const UA = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'A' });
ok(!UA.err && Math.abs(UA.alpha - 0.01) < 1e-6, "자가 문다 — 'A' 는 같은 날 α 0.01", UA.alpha);

console.log('② ㉤ 끔 · 1 · A = 종전 바이트 · B 는 다른 세계 · D(걷음) = 끔');
let OLD = null;
try { OLD = execFileSync('git', ['show', BASE + ':sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { OLD = null; }
const fOld = path.join(ROOT, 'sim', `_t1752_old_${process.pid}.js`);
if (OLD) { fs.writeFileSync(fOld, OLD); tmp.push(fOld); }
for (const k of ['', '1', 'A']) {
  const env = k ? { T1641_LEAVE_MBMC: k } : {};
  const wo = OLD ? child(['--world', fOld], env) : null, wn = child(['--world', F_E], env);
  ok(!!wo && !wo.err && !wn.err && wo.h === wn.h, `㉤ '${k || '끔'}' = ${BASE} econ 과 같은 160날`, [wn.h, wo && wo.h]);
}
const w0 = child(['--world', F_E], {}), wA = child(['--world', F_E], { T1641_LEAVE_MBMC: 'A' }), wB = child(['--world', F_E], { T1641_LEAVE_MBMC: 'B' }), wD = child(['--world', F_E], { T1641_LEAVE_MBMC: 'D' });
ok(!wB.err && wB.on && wB.h !== wA.h, "㉤ 'B' 는 켬이고 'A' 와 다른 160날(손잡이가 문다)", [wA.h, wB.h]);
ok(!wD.err && !w0.err && !wD.on && wD.h === w0.h, "㉤ 'D'(T1876 걷음)는 끔과 같은 160날", [wD.h, w0.h]);

console.log('③ 미끼 하나(이 파일 안 · 바꾼 자리 1곳)');
const silentJudge = (fn) => { const save = { pass, fail }; const s = console.log; console.log = () => {}; let r; try { r = fn(); } finally { console.log = s; pass = save.pass; fail = save.fail; } return r; };
{
  const B = copyWith(BAIT_B_FROM, BAIT_B_TO, 'baitB');
  const ub = child(['--unit', B.f], { T1641_LEAVE_MBMC: 'B' });
  const r = silentJudge(() => judgeB(ub, '미끼 '));
  ok(B.cnt === 1 && !ub.err && r === false, '★미끼 ⓐ 바꾼 자리 1곳(α 를 0.01 로 되돌린 사본) — ㉠ 빨강', [B.cnt, ub.err, ub.alpha]);
}
console.log(`\n=== T1752 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
