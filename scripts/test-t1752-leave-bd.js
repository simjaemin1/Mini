#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t1752-leave-bd.js — [T1752 · S3 T1750 회부 1 · 3 답] 떠남 · 출생 식의 팔 Ⓑ · Ⓓ(`T1641_LEAVE_MBMC=B` · `=D`) ===
//
// ★카드(지시/지시_T1752.md 할 일 1 · 4):
//   ㉠ 'B' = Ⓐ 의 줄에서 a EMA 의 α 만 그날 1 ÷ H(`t1297NeedDays`) — 하루 거둠만 반으로 꺼진 날 P 변화 = (1/H)·½·P(Ⓐ 의 α 0.01 이 아니다)
//   ㉡ 'D' = min(Ⓐ 몫, 오늘 실제 몫) — 곳간이 넉넉하면 Ⓐ 모형과 c 가 같고, 곳간 0 이면 c(N) = (오늘 거둠 + 들여옴) ÷ N(Ⓐ 몫이 1 이어도)
//   ㉢ 'D' 출생 몫 — 곳간 0 · 오늘 거둠 + 들여옴 < N + 1 이면 정본 `t1641Birth` 가 0(Ⓐ 모형은 > 0)
//   ㉣ 'D' 줄은 오늘 거둠 Pt 를 싣고 P 는 Ⓐ 와 같다(같은 입력 · 같은 날) · 'B' · 'A' 줄은 Pt 가 없다
//   ㉤ 끔 · '1' · 'A' = 종전 바이트(T1752 앞 가지 머리 0802e582d 의 econ 과 같은 160날) · 'B' · 'D' 는 'A' 와 다른 세계(손잡이가 문다)
// ★미끼 둘(이 파일 안 · 바꾼 자리 정확히 1곳씩): ⓐ α 를 Ⓐ 의 0.01 로 되돌린 사본 → ㉠ 빨강 ⓑ Ⓓ 를 Ⓐ 로 되돌린 사본 → ㉡ 빨강
// ★날짜 · 벽시계 0(econ 날은 수로 준다).
// 실행: node scripts/test-t1752-leave-bd.js
'use strict';
if (process.env.T1815_FORGE_FIRE_ONCE == null) process.env.T1815_FORGE_FIRE_ONCE = '0';   // ★[T1875] T1815 야금공 불 한 번 켬 기본 — 이 하네스의 끔 = origin/main 대조(끈 세계 전제)가 켬 기본이면 갈린다(다루는 것은 야금공 불이 아님 · 끈 판 초록)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const F_E = path.join(ROOT, 'sim', 'economy-sim.js');
const BASE = process.env.T1752_BASE || '0802e582d';   // T1752 앞 가지 머리(팔 Ⓑ · Ⓓ 없는 econ)
const BAIT_B_FROM = 'const al = T1752_B ? Math.min(1, 1 / Math.max(1, H0)) : T1694_ALPHA;', BAIT_B_TO = 'const al = T1694_ALPHA;';
const BAIT_D_FROM = 'if (!T1752_D || o.Pt == null) return A;', BAIT_D_TO = 'return A;';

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
  // ㉡ ㉢ ㉣ — 같은 줄 하나로 두 모형(Ⓐ 모형 = Pt 를 뺀 줄)
  const rowOf = (food, prodK) => { const v = mkV(food); let row = null; for (let d = 1; d <= 30; d++) { const c = cntOf(v); E.t1641Day(v, d, v.npcs.length, 0, (d === 30 ? prodK : 1.05) * N0, 0); const R = v._t1641Ring; row = R[R.length - 1]; } return row; };
  const H = 30, U = E.DAILY_FOOD_CONSUMPTION || 1;
  const both = (row) => { const rA = Object.assign({}, row); delete rA.Pt; const MA = E.t1641M(Object.assign({ H }, rA, { beds: null })), MD = E.t1641M(Object.assign({ H }, row, { beds: null })); return { MA, MD }; };   // 잠자리는 풀어 둔다(출생 몫이 먹을 것만 읽게)
  const rich = rowOf(60 * 400, 0.5), poor = rowOf(0, 0.5);
  const R1 = both(rich), R0 = both(poor);
  const N = poor.N, todayShare = Math.min(1, (poor.Pt / U + poor.Imp / U) / N);
  const out = {
    on: !!E.T1641_LEAVE_MBMC, alpha, H101,
    rich: { cA: R1.MA.c(rich.N, 0), cD: R1.MD.c(rich.N, 0), Pt: rich.Pt, P: rich.P },
    poor: { cA: R0.MA.c(N, 0), cD: R0.MD.c(N, 0), today: todayShare, Pt: poor.Pt, P: poor.P, F: poor.F },
    birth: { A: E.t1641Birth(1, R0.MA), D: E.t1641Birth(1, R0.MD) },
    hasPt: poor.Pt != null,
  };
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
const judgeD = (u, tag) => {
  const r = u.rich || {}, p = u.poor || {};
  return ok(!u.err && Math.abs(r.cA - r.cD) < 1e-12 && p.F < 1 && p.cA > p.cD + 0.05 && Math.abs(p.cD - Math.min(p.today, p.cA)) < 1e-9,
    `${tag}㉡ 'D' — 곳간 넉넉하면 Ⓐ 와 같은 c · 곳간 0 이면 c(N) = min(Ⓐ, 오늘 거둠 + 들여옴 ÷ N)`, { rich: [r.cA, r.cD], poor: [p.cA, p.cD, p.today] });
};

console.log("① 팔 Ⓑ — 정본 `t1641Day` 줄(켬 B)");
const UB = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'B' });
judgeB(UB, '');
const UA = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'A' });
ok(!UA.err && Math.abs(UA.alpha - 0.01) < 1e-6, "자가 문다 — 'A' 는 같은 날 α 0.01", UA.alpha);

console.log("② 팔 Ⓓ — 정본 `t1641M` · `t1641Birth`(켬 D)");
const UD = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'D' });
judgeD(UD, '');
ok(!UD.err && UD.birth.A > 0 && UD.birth.D === 0, "㉢ 'D' — 곳간 0 · 오늘 것 < N + 1 이면 출생 몫 0(Ⓐ 모형은 > 0)", UD.birth);
ok(!UD.err && UD.hasPt && Math.abs(UD.poor.P - UA.poor.P) < 1e-9 && !UA.hasPt && !UB.hasPt, "㉣ 'D' 줄만 오늘 거둠 Pt 를 싣고 P 는 'A' 와 같다", { D: [UD.poor.P, UD.poor.Pt], A: UA.poor.P, Apt: UA.hasPt, Bpt: UB.hasPt });

console.log('③ ㉤ 끔 · 1 · A = 종전 바이트 · B · D 는 다른 세계');
let OLD = null;
try { OLD = execFileSync('git', ['show', BASE + ':sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { OLD = null; }
const fOld = path.join(ROOT, 'sim', `_t1752_old_${process.pid}.js`);
if (OLD) { fs.writeFileSync(fOld, OLD); tmp.push(fOld); }
for (const k of ['', '1', 'A']) {
  const env = k ? { T1641_LEAVE_MBMC: k } : {};
  const wo = OLD ? child(['--world', fOld], env) : null, wn = child(['--world', F_E], env);
  ok(!!wo && !wo.err && !wn.err && wo.h === wn.h, `㉤ '${k || '끔'}' = ${BASE} econ 과 같은 160날`, [wn.h, wo && wo.h]);
}
const wA = child(['--world', F_E], { T1641_LEAVE_MBMC: 'A' }), wB = child(['--world', F_E], { T1641_LEAVE_MBMC: 'B' }), wD = child(['--world', F_E], { T1641_LEAVE_MBMC: 'D' });
ok(!wB.err && !wD.err && wB.on && wD.on && wB.h !== wA.h && wD.h !== wA.h, "㉤ 'B' · 'D' 는 켬이고 'A' 와 다른 160날(손잡이가 문다)", [wA.h, wB.h, wD.h]);

console.log('④ 미끼 둘(이 파일 안 · 바꾼 자리 1곳씩)');
const silentJudge = (fn) => { const save = { pass, fail }; const s = console.log; console.log = () => {}; let r; try { r = fn(); } finally { console.log = s; pass = save.pass; fail = save.fail; } return r; };
{
  const B = copyWith(BAIT_B_FROM, BAIT_B_TO, 'baitB');
  const ub = child(['--unit', B.f], { T1641_LEAVE_MBMC: 'B' });
  const r = silentJudge(() => judgeB(ub, '미끼 '));
  ok(B.cnt === 1 && !ub.err && r === false, '★미끼 ⓐ 바꾼 자리 1곳(α 를 0.01 로 되돌린 사본) — ㉠ 빨강', [B.cnt, ub.err, ub.alpha]);
}
{
  const D = copyWith(BAIT_D_FROM, BAIT_D_TO, 'baitD');
  const ud = child(['--unit', D.f], { T1641_LEAVE_MBMC: 'D' });
  const r = silentJudge(() => judgeD(ud, '미끼 '));
  ok(D.cnt === 1 && !ud.err && r === false, '★미끼 ⓑ 바꾼 자리 1곳(Ⓓ 를 Ⓐ 로 되돌린 사본) — ㉡ 빨강', [D.cnt, ud.err, ud.poor]);
}
console.log(`\n=== T1752 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
