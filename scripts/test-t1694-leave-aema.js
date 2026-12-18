#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1694-leave-aema.js — [T1694 · PM 답 12-07 팔 Ⓐ] 떠남 · 출생 식의 거둠 흐름 P = 식량 일꾼 한 사람 거둠의 EMA × 그날 일꾼(`T1641_LEAVE_MBMC=A`) ===
//
// ★카드(지시/지시_T1694.md 할 일 3 · PM 답):
//   ㉠ 하루 거둠만 반으로 꺼진 날(일꾼 · 곳간 그대로) 득이 안 뛴다 — P 는 α·½ 만 움직이고 q* 는 0 그대로(같은 날 '1'(종전 켬)은 열에 하나 넘게 떠난다 — 자가 문다)
//   ㉡ 한 사람 거둠이 천천히 줄면 득이 이어져 오른다(계단 0 — 하루 득 변화의 최대 ≤ 평균의 3 배 · 끝 득 > 첫 득)
//   ㉢ 사람(식량 일꾼)이 느는 날은 그날 바로 읽는다 — P ÷ 그날 일꾼 = a 의 EMA(일꾼이 바뀐 날도 그대로)
//   ㉣ 입력을 조금 바꾸면 출력이 조금만(그날 거둠 ε → P 변화 ≤ α·ε)
//   ㉤ 끔 = 종전 바이트(origin/main 의 econ 과 같은 160날) · 'A' 는 '1' 과 다른 세계(손잡이가 문다)
// ★미끼 하나(이 파일 안 · 바꾼 자리 정확히 1곳): P 로 되돌린 사본(a EMA × 일꾼 → 그날 거둠) → ㉠ 줄이 빨강
// ★날짜 · 벽시계 0(econ 날은 수로 준다).
// 실행: node scripts/test-t1694-leave-aema.js
'use strict';
if (process.env.T1725_WOOD_NEED == null) process.env.T1725_WOOD_NEED = '0';   // ★[T2203] 자급 나무 당김 끔(T1725) 켬 기본 전의 판 — 이 하네스는 나무 당김을 재지 않는다(옛 커밋 econ 과 견주는 판 · 작은 판 세계가 갈림)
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
const BAIT_FROM = 'if (v._t1694a != null) P = v._t1694a * cntF;', BAIT_TO = 'if (v._t1694a != null) P = Math.max(0, prod || 0);';

// ── 아이 — 한 마을 econ 160날(끔 = 종전 바이트) ──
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
  process.stdout.write('\n' + JSON.stringify({ on: !!E.T1641_LEAVE_MBMC, a: !!E.T1694_A, h: crypto.createHash('sha1').update(JSON.stringify(rows)).update(strip).digest('hex') }));
  process.exit(0);
}

// ── 아이 — 마을 한 날 줄(정본 `t1641Day`)을 거둠만 바꿔 날마다 부르고 · 그 줄로 첫 득 · q*(정본 `t1652Model` · `t1652Q`) ──
if (process.argv[2] === '--unit') {
  const E = require(path.resolve(process.argv[3]));
  E.setSeed(7);
  const mkV = () => { const v = E.createVillage({ name: '집', initialPop: 60, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 }); v.storage = { food: 60 * 4 }; return v; };
  const H = 40, D = E.t1197DieDays();
  const dest = E.t1652Model({ H, N: 40, F: 40 * 200, P: 60, Imp: 0, cntF: 30, capF: 60 }, 1);   // 넉넉한 받는 곳(빈 식량 자리 · 곳간)
  const qOf = (v, row) => {
    const M = E.t1652Model(Object.assign({}, row, { H }), 1);
    const Q = E.t1652Q(M, [{ key: 'u', t: 3, add: 0, M: dest }], new Array(M.N).fill(0), { D, pack: 0 });
    return { q: Q.q, g0: Q.g0 };
  };
  const run = (prodOf, cntOf) => {   // prodOf(d, cntF) → 그날 거둠 · cntOf(d) → 식량 일꾼 덧셈(농부 수)
    const v = mkV(); const out = [];
    for (let d = 1; d <= 400; d++) {
      if (cntOf) { const add = cntOf(d); if (add) v.counts.farmer = (v.counts.farmer || 0) + add; }
      const k = v.counts || {}, cntF = ['farmer', 'fisher', 'hunter'].reduce((s, j) => s + (k[j] || 0), 0) + 0.5 * (k.forager || 0);
      E.t1641Day(v, d, v.npcs.length, 0, prodOf(d, cntF), 0);
      const R = v._t1641Ring, row = R[R.length - 1];
      const r = qOf(v, row); out.push({ d, P: row.P, cntF: row.cntF, N: row.N, q: r.q, g0: r.g0 });
    }
    return out;
  };
  const N0 = mkV().npcs.length;
  const a0 = (cntF) => 1.05 * N0 / cntF;   // 그날 거둠 = 사람 1.05 배(c(N) = 1 · 떠남 0)
  // ㉠ 날 101 하루만 반
  const A1 = run((d, c) => (d === 101 ? 0.5 : 1) * a0(c) * c);
  // ㉡ 날 201 ~ 400 한 사람 거둠이 1.05 → 0.55 배로 곧게
  const A2 = run((d, c) => (d <= 200 ? 1.05 : 1.05 - 0.5 * (d - 200) / 200) * N0);
  // ㉢ 날 150 에 농부 +10(그날 거둠은 같은 a × 새 일꾼)
  let aFix = null; const A3 = run((d, c) => { if (aFix == null) aFix = a0(c); return aFix * c; }, (d) => (d === 150 ? 10 : 0));
  // ㉣ 날 101 거둠 +0.01
  const A4 = run((d, c) => a0(c) * c + (d === 101 ? 0.01 : 0));
  const pick = (A, d) => A[d - 1];
  const jump = { P100: pick(A1, 100).P, P101: pick(A1, 101).P, q100: pick(A1, 100).q, q101: pick(A1, 101).q, g100: pick(A1, 100).g0, g101: pick(A1, 101).g0, N: pick(A1, 101).N };
  let maxDg = 0; for (let d = 202; d <= 400; d++) maxDg = Math.max(maxDg, Math.abs(pick(A2, d).g0 - pick(A2, d - 1).g0));
  const slope = { g200: pick(A2, 200).g0, g400: pick(A2, 400).g0, maxDg, maxQ: Math.max(...A2.slice(200).map((x) => x.q)) };
  const w = { r149: pick(A3, 149).P / pick(A3, 149).cntF, r150: pick(A3, 150).P / pick(A3, 150).cntF, c149: pick(A3, 149).cntF, c150: pick(A3, 150).cntF };
  const eps = { dP: pick(A4, 101).P - pick(run((d, c) => a0(c) * c), 101).P };
  process.stdout.write('\n' + JSON.stringify({ on: !!E.T1641_LEAVE_MBMC, a: !!E.T1694_A, jump, slope, w, eps }));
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
const copyWith = (from, to, tag) => {   // 사본(바꾼 자리 수 · 파일) — 같은 sim/ 자리(상대 require 그대로)
  const src = fs.readFileSync(F_E, 'utf8'); const cnt = src.split(from).length - 1;
  const f = path.join(ROOT, 'sim', `_t1694_${tag}_${process.pid}.js`); fs.writeFileSync(f, src.split(from).join(to)); tmp.push(f);
  return { cnt, f };
};
const ALPHA = 0.01;
function judge(u, tag) {
  const rows = {}, j = u.jump || {};
  rows.jump = ok(!u.err && u.a && Math.abs(j.P101 - j.P100) <= ALPHA * 0.5 * j.P100 * (1 + 1e-6) && Math.floor(j.q101 + 1e-9) === 0 && Math.abs(j.g101 - j.g100) < 0.05,
    `${tag}㉠ 하루 거둠만 반으로 꺼진 날 P 는 α·½ 만 · 걷는 사람 0 · 첫 득 변화 < 0.05`, j);
  const s = u.slope || {};
  rows.slope = ok(!u.err && s.g400 - s.g200 > 0.1 && s.maxDg <= 3 * (s.g400 - s.g200) / 200, `${tag}㉡ 한 사람 거둠이 곧게 줄면 첫 득이 이어져 오른다(끝 − 처음 > 0.1 · 하루 변화 최대 ≤ 평균의 3 배 — 계단 0)`, s);
  const w = u.w || {};
  rows.w = ok(!u.err && w.c150 > w.c149 && Math.abs(w.r150 - w.r149) < 1e-9, `${tag}㉢ 식량 일꾼이 느는 날 P ÷ 그날 일꾼 = a 의 EMA 그대로(사람 수는 그날 바로)`, w);
  const e = u.eps || {};
  rows.eps = ok(!u.err && Math.abs(e.dP - ALPHA * 0.01) < 1e-9, `${tag}㉣ 그날 거둠 +0.01 → P +α·0.01(조금만)`, e);
  return rows;
}

console.log('① 팔 Ⓐ — 정본 `t1641Day` 줄 · `t1652Model` · `t1652Q`(켬 A)');
const U = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'A' });
judge(U, '');
const U1 = child(['--unit', F_E], { T1641_LEAVE_MBMC: '1' });
ok(!U1.err && U1.on && !U1.a && Math.floor(U1.jump.q101 + 1e-9) > U1.jump.N / 10, "자가 문다 — 종전 켬('1')은 같은 날 열에 하나 넘게 떠난다(P = 그날 거둠)", U1.jump);

console.log('② ㉤ 끔 = 종전 바이트 · A 는 다른 세계');
let OLD = null;
try { OLD = execFileSync('git', ['show', 'origin/main:sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { OLD = null; }
const fOld = path.join(ROOT, 'sim', `_t1694_old_${process.pid}.js`);
if (OLD) { fs.writeFileSync(fOld, OLD); tmp.push(fOld); }
const wOld = OLD ? child(['--world', fOld]) : null, wOff = child(['--world', F_E]);
ok(!!wOld && !wOld.err && !wOff.err && wOff.h === wOld.h && wOff.on === false && wOff.a === false, '㉤ 끔 = origin/main econ 과 같은 160날(날마다 사람 · 쌓인 몫 · 곳간 + 끝 마을 전부)', [wOff.h, wOld && wOld.h]);
const wA = child(['--world', F_E], { T1641_LEAVE_MBMC: 'A' }), w1 = child(['--world', F_E], { T1641_LEAVE_MBMC: '1' });
ok(!wA.err && !w1.err && wA.on && wA.a && w1.on && !w1.a && wA.h !== w1.h, "㉤ 'A' 는 켬 + 팔 Ⓐ — '1' 과 다른 160날(손잡이가 문다)", [wA.h, w1.h]);

console.log('③ 미끼 하나(이 파일 안 · 바꾼 자리 1곳)');
{
  const B = copyWith(BAIT_FROM, BAIT_TO, 'baitP');
  const ub = child(['--unit', B.f], { T1641_LEAVE_MBMC: 'A' });
  const save = { pass, fail }; const silent = console.log; console.log = () => {};
  let rows; try { rows = judge(ub, '미끼 '); } finally { console.log = silent; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && !ub.err && rows.jump === false, '★미끼 바꾼 자리 1곳(P 를 그날 거둠으로 되돌린 사본) — ㉠ 줄이 빨강', [B.cnt, ub.err, rows && Object.keys(rows).filter((k) => !rows[k])]);
}
console.log(`\n=== T1694 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
