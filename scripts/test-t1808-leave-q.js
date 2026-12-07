#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 4
// === scripts/test-t1808-leave-q.js — [T1808 · 계측 값] 하루 걷는 수 = min(q*, 그날 못 먹는 입 수)(`T1808_Q=share` | `=meal` · Ⓑ 줄일 때만) ===
//
// ★카드(지시/지시_T1808.md 할 일 2):
//   ㉠ share — 못 먹는 입 = N × max(0, 1 − c(N))(손 셈: N 100 · c 0.95 → 5 · c 1 → 0)
//   ㉡ meal  — 못 먹는 입 = 그날 끼니에서 모자란 식량 ÷ 하루치(손 셈: 모자람 7.5 → 7.5 · 메모 없음 → 0)
//   ㉢ 정본 `t1641Leave` — 닫힌 두 마을 흉년 판(B + meal): 마을-날마다 걸은 몸 = floor(min(q*, 그날 모자람 ÷ 하루치)) 이고, q* 가 그 수보다 큰 날이 한 번은 있다(자르기가 문다)
//   ㉣ 끔 = 종전 바이트: 'B' 에 T1808_Q 없음 · '1' 에 T1808_Q=meal(Ⓑ 아님) · 'B' 에 엉뚱한 값 = T1808 앞 가지 머리(합침 커밋)의 같은 160날
//   ㉤ 켬은 문다: 'B' + meal 의 흉년 판 날별 떠남 ≠ 'B' 홀로
// ★미끼 하나(이 파일 안 · 바꾼 자리 정확히 1곳): 자르기를 지운 사본(nGo = floor(q*)) → ㉢ 빨강
// ★[T1826] ㉥ lack 손 셈 · ㉣′ share · meal 닫힌 판 = T1826 앞(9317fe594) · 미끼 둘(겹침 항 u·b ÷ N 을 지운 사본 → ㉥ 빨강).
// ★[T1834] 계측 값 `T1834_C_ATE`(Bi0 줄 · 못 먹은 입이 있는 날 몫 c(n) ≤ 오늘 먹은 양 ÷ (n × 하루치)):
//   ㉠′ 끔 = T1834 앞(24a29c95b) 바이트(Bi0 + meal · Bi0 + lack · B + T1834=1 · Bi0 + meal + T1834='x' — 한 마을 160날 · 닫힌 판)
//   ㉡′ 못 먹은 입 0(줄에 ate 없음) = 종전 모형 · ㉢′ 손 셈(제 마을 t1641Day 줄 · 받는 곳 t1641Cands 들은 줄) · ㉣″ 모자람 → 0 에 이어짐
//   ㉦ 저장 · 불러오기(JSON 왕복 · 서버 SERIALIZE_SKIP 에 없음) · 미끼 셋(바꾼 자리 1곳 · 몫 상한을 지운 사본 → ㉢′ 빨강)
// ★[T1836] 계측 값 `T1836_HARV_READ`(Bi0 줄 · 's' 철 뗀 기억 · 'c' 오늘 × 철 앞당김):
//   ㉠‴ 끔 = T1836 앞(f680f1ad9) 바이트 · ㉡‴ 철 배수 다 1 = 's' 가 종전 a 와 같음 · ㉢‴ 가을 → 겨울 꺾임 손 셈 · ㉣‴ 철 경계에서 읽기 이어짐 · ㉦′ 저장 왕복 · 미끼 넷(바꾼 자리 1곳)
// ★옛 코드(T1808 앞)는 `t1808Mouths` 가 없어 ㉠ ㉡ 빨강.
// ★날짜 · 벽시계 0(econ 날은 수로 준다).
// 실행: node scripts/test-t1808-leave-q.js
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const F_E = path.join(ROOT, 'sim', 'economy-sim.js');
const BASE = process.env.T1808_BASE || '94c18ef43';   // T1808 앞 가지 머리(S3 합침 커밋 · 계측 값 없음)
const BASE2 = process.env.T1826_BASE || '9317fe594';   // T1826 앞 가지 머리(lack 없음)
const BASE3 = process.env.T1834_BASE || '24a29c95b';   // T1834 앞 가지 머리
const BASE4 = process.env.T1836_BASE || 'f680f1ad9';   // T1836 앞 가지 머리
const BAIT_FROM = 'const nGo = T1808_Q ? Math.floor(Math.min(Q.q, t1808Mouths(v, M)) + 1e-9) : Math.floor(Q.q + 1e-9);';
const BAIT_TO = 'const nGo = Math.floor(Q.q + 1e-9);';

// ── 아이 — 손 셈 ──
if (process.argv[2] === '--unit') {
  const E = require(path.resolve(process.argv[3]));
  if (typeof E.t1808Mouths !== 'function') { process.stdout.write('\n' + JSON.stringify({ err: 'no t1808Mouths' })); process.exit(0); }
  const M = (c) => ({ N: 100, c: () => c });
  const out = { q: E.T1808_Q, s95: E.t1808Mouths({}, M(0.95)), s100: E.t1808Mouths({}, M(1)), m75: E.t1808Mouths({ _t1808Gap: 7.5 * E.DAILY_FOOD_CONSUMPTION }, M(0.95)), m0: E.t1808Mouths({}, M(0.5)), 
    // ★[T1826] lack — u + b − u·b ÷ N(N 100 · 하루치 U)
    lB0: E.t1808Mouths({ _t1808Gap: 7.5 * E.DAILY_FOOD_CONSUMPTION }, M(0.95)), lU0: E.t1808Mouths({ housing: 90 }, M(1)), lMap: E.t1808Mouths({ housing: 200, _mapBeds: 80 }, M(1)),
    lBoth: E.t1808Mouths({ _t1808Gap: 100 * E.DAILY_FOOD_CONSUMPTION, housing: 0 }, M(1)), lMid: E.t1808Mouths({ _t1808Gap: 20 * E.DAILY_FOOD_CONSUMPTION, housing: 70 }, M(1)),
    lJ: Math.max(Math.abs(E.t1808Mouths({ _t1808Gap: 20 * E.DAILY_FOOD_CONSUMPTION, housing: 70 - 1e-6 }, M(1)) - E.t1808Mouths({ _t1808Gap: 20 * E.DAILY_FOOD_CONSUMPTION, housing: 70 }, M(1))),
      Math.abs(E.t1808Mouths({ _t1808Gap: (20 + 1e-6) * E.DAILY_FOOD_CONSUMPTION, housing: 70 }, M(1)) - E.t1808Mouths({ _t1808Gap: 20 * E.DAILY_FOOD_CONSUMPTION, housing: 70 }, M(1)))) };
  process.stdout.write('\n' + JSON.stringify(out)); process.exit(0);
}
// ── 아이 — [T1834] 먹은 양 몫 손 셈 ──
if (process.argv[2] === '--ate') {
  const E = require(path.resolve(process.argv[3]));
  if (typeof E.t1834Ate !== 'function') { process.stdout.write('\n' + JSON.stringify({ err: 'no t1834Ate' })); process.exit(0); }
  const U = E.DAILY_FOOD_CONSUMPTION;
  // 곳간 넉넉한 줄: F 큼 → 종전 cF = 1(n ≤ 120)
  const row = { d: 5, N: 100, F: 100000 * U, P: 100 * U, Imp: 0, cntF: 50, capF: 60, beds: null, bR: 0, H: 10 };
  const m0 = E.t1641M(row), mA = E.t1641M(Object.assign({}, row, { ate: 60 * U }));
  const nn = [1, 50, 60, 100, 120];
  const g0 = nn.map((n) => m0.c(n)), gA = nn.map((n) => mA.c(n));
  // ㉡′ ate 없음 = 종전(같은 함수 t1652Model 의 c)
  const old = E.t1652Model(row); const same0 = nn.every((n) => m0.c(n) === old.c(n) && m0.cF(n) === old.cF(n));
  // ㉣″ ate → N × 하루치 에서 c(N) → 종전
  const near = E.t1641M(Object.assign({}, row, { ate: 100 * U * (1 - 1e-7) }));
  const cont = Math.abs(near.c(100) - m0.c(100));
  // 제 마을: t1641Day 가 오늘 먹은 양을 줄에 싣는다
  E.setSeed(11);
  const v = E.createVillage({ name: 'h', initialPop: 40, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 });
  v._t1834Ate = 10 * U; E.t1641Day(v, 5, 40, 0.01, 30 * U, 0);
  const hr = v._t1641Ring[v._t1641Ring.length - 1];
  const hM = E.t1641M(Object.assign({ H: 10 }, hr));
  const v2 = E.createVillage({ name: 'h2', initialPop: 40, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 });
  v2._t1834Ate = null; E.t1641Day(v2, 5, 40, 0.01, 30 * U, 0);
  const hr2 = v2._t1641Ring[v2._t1641Ring.length - 1];
  // 받는 곳: 들은 줄(ate 있음)을 t1641Cands 가 같은 함수로 읽는다
  const a = E.createVillage({ name: 'a', initialPop: 30, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 });
  const b = E.createVillage({ name: 'b', initialPop: 30, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 });
  a._distIdx = 0; b._distIdx = 1; const W = { villages: [a, b], _distMatrix: [[0, 500], [500, 0]] }; a._world = b._world = W;
  b._t1641Ring = [Object.assign({}, row, { d: 1, N: 30, ate: 15 * U })];
  const C = E.t1641Cands(a, 10, 10); const dM = C.length ? C[0].M : null;
  // ㉦ 저장 · 불러오기 — JSON 왕복 뒤 같은 몫
  const back = JSON.parse(JSON.stringify({ a: v._t1834Ate, R: v._t1641Ring }));
  const bM = E.t1641M(Object.assign({ H: 10 }, back.R[back.R.length - 1]));
  const out = { on: E.T1834_C_ATE, g0, gA, same0, cont,
    hAte: hr.ate / U, hHas2: Object.prototype.hasOwnProperty.call(hr2, 'ate'), hC40: hM.c(40), hC20: hM.c(20), hOld40: E.t1652Model(Object.assign({ H: 10 }, hr)).c(40),
    dN: C.length, dC30: dM ? dM.c(30) : null, dC31: dM ? dM.c(31) : null, dC10: dM ? dM.c(10) : null,
    sv: back.a === v._t1834Ate && bM.c(40) === hM.c(40) && bM.c(20) === hM.c(20) };
  process.stdout.write('\n' + JSON.stringify(out)); process.exit(0);
}
// ── 아이 — [T1836] 철을 뗀 거둠 읽기 손 셈 ──
if (process.argv[2] === '--hr') {
  const E = require(path.resolve(process.argv[3]));
  if (typeof E.t1836Read !== 'function') { process.stdout.write('\n' + JSON.stringify({ err: 'no t1836Read' })); process.exit(0); }
  const SMr = require(path.join(ROOT, 'sim', 'economy-sim-v2'))._t1152Probe.seasonMult;
  const ONE = {}; for (const k in SMr) { ONE[k] = {}; for (const j in SMr[k]) ONE[k][j] = 1; }
  const mk = () => { E.setSeed(11); const v = E.createVillage({ name: 'h', initialPop: 40, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 }); return v; };
  const cntOf = (v) => ['farmer', 'fisher', 'hunter'].reduce((a, j) => a + (v.counts[j] || 0), 0) + 0.5 * (v.counts.forager || 0);
  const run = (tbl, d0, d1, prodOf) => { E.t1836Season(tbl); const v = mk(), out = []; for (let d = d0; d <= d1; d++) { const c = cntOf(v); E.t1641Day(v, d, v.npcs.length, 0, prodOf(v, d, c), 0); const r = v._t1641Ring[v._t1641Ring.length - 1]; out.push([d, r.P / Math.max(1e-12, r.cntF), v._t1694a, v._t1836s]); } return { v, out }; };
  // ㉡‴ 철 배수 다 1 · 흔들리는 거둠 → 's' 줄 P ÷ 일꾼 = 종전 EMA a
  const wob = (v, d, c) => c * (1 + 0.3 * Math.sin(d / 7));
  const A1 = run(ONE, 1, 120, wob); const same = A1.out.every((x) => Math.abs(x[1] - x[2]) <= 1e-12 * Math.max(1, Math.abs(x[2])));   // 철 배수 합의 떠돌이 소수(Σw ÷ W) 만큼만
  // ㉢‴ 일꾼당 거둠 = 1 × M(오늘)(철만 바뀜) · 가을 200 ~ 겨울 290
  const prodM = (v, d, c) => c * E.t1836Mul(v, d, 1).m0;
  const A2 = run(SMr, 200, 290, prodM);
  const at = (o, d) => o.out.find((x) => x[0] === d);
  const H = E.t1297NeedDays(280, A2.v), m280 = E.t1836Mul(A2.v, 280, H), m274 = E.t1836Mul(A2.v, 274, E.t1297NeedDays(274, A2.v));
  let jump = 0; for (let i = 1; i < A2.out.length; i++) jump = Math.max(jump, Math.abs(A2.out[i][1] - A2.out[i - 1][1]));
  let jumpOld = 0; for (let i = 1; i < A2.out.length; i++) jumpOld = Math.max(jumpOld, Math.abs(A2.out[i][2] - A2.out[i - 1][2]));
  const back = JSON.parse(JSON.stringify({ s: A2.v._t1836s }));
  const out = { on: E.T1836_HARV_READ, same, n1: A1.out.length, r280: at(A2, 280)[1], f280: m280.mf, r274: at(A2, 274)[1], f274: m274.mf, old280: at(A2, 280)[2], jump, jumpOld, sv: back.s === A2.v._t1836s && A2.v._t1836s != null };
  process.stdout.write('\n' + JSON.stringify(out)); process.exit(0);
}
// ── 아이 — 한 마을 econ 160날(끔 바이트) ──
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
  process.stdout.write('\n' + JSON.stringify({ h: crypto.createHash('sha1').update(JSON.stringify(rows)).update(strip).digest('hex') }));
  process.exit(0);
}
// ── 아이 — 닫힌 두 마을 흉년 판(test-t1652-leave-now --closed 의 꼴 · 떠난 몸은 걸음 날 뒤 받는 마을에 든다) — 밭이 60날 1/20 로 꺼지고 곳간은 두 배(끼니는 다 먹는데 몫은 꺼지는 날이 생긴다) ──
if (process.argv[2] === '--closed') {
  const E = require(path.resolve(process.argv[3]));
  const DAYS = 260, FAM = 120, FAM_END = 180;
  E.setSeed(11);
  const SP = (() => { try { return require(path.join(ROOT, 'sim', 'economy-sim-v2')).CARAVAN_DAY_SPEED || 500; } catch (e) { return 500; } })(), DIST = 2 * SP;
  const vs = [0, 1].map((i) => { const v = E.createVillage({ name: 'c' + i, initialPop: 60, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 }); v.storage.food = 60 * 60; v.storage.wood = 60 * 50; v._distIdx = i; return v; });
  const pend = []; let moves = 0;
  const W = { villages: vs, _distMatrix: [[0, DIST], [DIST, 0]], t1075Emigrate: (v, p, d, dest) => { pend.push({ p, dest, at: d + Math.ceil(DIST / SP) }); moves++; return true; } };
  for (const v of vs) v._world = W;
  let bad = 0, bound = 0, days = 0, ex = null; const log = [];
  const fert0 = vs[0].land.fertility;
  for (let day = 1; day <= DAYS; day++) {
    for (let i = pend.length - 1; i >= 0; i--) { const e = pend[i]; if (e.at <= day) { E.t1652Arrived(e.p, e.dest, day); e.dest.npcs.push(e.p); e.dest.counts[e.p.currentJob] = (e.dest.counts[e.p.currentJob] || 0) + 1; pend.splice(i, 1); } }
    if (day === FAM) { vs[0].land.fertility = fert0 * 0.05; vs[0].storage.food *= 2; }
    if (day === FAM_END) vs[0].land.fertility = fert0;
    for (const v of vs) {
      const m0 = moves; v._t1641Q = undefined;
      E.tickVillage(v, day);
      const gone = moves - m0, q = v._t1641Q;
      if (gone > 0) log.push([day, v.name, gone]);
      if (q == null) continue;
      days++;
      const mouths = Math.max(0, v._t1808Gap || 0) / E.DAILY_FOOD_CONSUMPTION, want = Math.floor(Math.min(q, mouths) + 1e-9);
      if (gone !== want && !(gone < want && v.npcs.length <= 1)) { bad++; if (!ex) ex = { day, v: v.name, gone, q, mouths }; }
      if (Math.floor(q + 1e-9) > want) bound++;
    }
  }
  process.stdout.write('\n' + JSON.stringify({ q: E.T1808_Q, moves, bad, bound, days, ex, sig: crypto.createHash('sha1').update(JSON.stringify(log)).digest('hex').slice(0, 12) }));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? '  ' + JSON.stringify(x) : '')); return !!c; };
const tmp = [];
process.on('exit', () => { for (const f of tmp) { try { fs.rmSync(f, { force: true }); } catch (e) {} } });
const child = (args, env) => {
  const e = Object.assign({}, process.env); delete e.T1641_LEAVE_MBMC; delete e.T1808_Q; delete e.T1834_C_ATE; delete e.T1836_HARV_READ; Object.assign(e, env || {});
  const r = spawnSync(process.execPath, [__filename].concat(args), { env: e, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 900000 });
  try { return JSON.parse(String(r.stdout || '').trim().split('\n').pop()); } catch (err) { return { err: String(err), tail: String(r.stderr || '').slice(-400) }; }
};
const copyWith = (from, to, tag) => {
  const src = fs.readFileSync(F_E, 'utf8'); const cnt = src.split(from).length - 1;
  const f = path.join(ROOT, 'sim', `_t1808_${tag}_${process.pid}.js`); fs.writeFileSync(f, src.split(from).join(to)); tmp.push(f);
  return { cnt, f };
};
const judgeC = (r, tag) => ok(!r.err && r.q === 'meal' && r.days > 0 && r.bad === 0 && r.bound > 0,
  `${tag}㉢ 정본 t1641Leave — 걸은 몸 = floor(min(q*, 그날 모자람 ÷ 하루치)) · 자르기가 문 날 > 0`, r);

console.log('① 손 셈(정본 t1808Mouths)');
const us = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'B', T1808_Q: 'share' });
ok(!us.err && us.q === 'share' && Math.abs(us.s95 - 5) < 1e-9 && us.s100 === 0, '㉠ share — N 100 · c 0.95 → 5 · c 1 → 0', us);
const um = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'B', T1808_Q: 'meal' });
ok(!um.err && um.q === 'meal' && Math.abs(um.m75 - 7.5) < 1e-9 && um.m0 === 0, '㉡ meal — 모자람 7.5 하루치 → 7.5 · 메모 없음 → 0', um);
const un = child(['--unit', F_E], { T1641_LEAVE_MBMC: '1', T1808_Q: 'meal' });
ok(!un.err && un.q === null && !(un.s95 >= 0 && us.q === null), "Ⓑ 아님('1')이면 값이 안 선다(T1808_Q = null)", un);

const ul = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'lack' });
ok(!ul.err && ul.q === 'lack' && Math.abs(ul.lB0 - 7.5) < 1e-9 && Math.abs(ul.lU0 - 10) < 1e-9 && Math.abs(ul.lMap - 20) < 1e-9 && Math.abs(ul.lBoth - 100) < 1e-9 && Math.abs(ul.lMid - 44) < 1e-9 && ul.lJ < 1e-5,
  '㉥ [T1826] lack — b 0 이면 meal(7.5) · u 0 이면 b(침상 90 → 10 · 지도 침상 80 → 20) · 둘 다 N → N · u 20 · b 30 → 44 · u · b 에 이어짐', ul);
console.log('② ㉢ 정본 떠남 — 닫힌 두 마을 흉년 판');
const cm = child(['--closed', F_E], { T1641_LEAVE_MBMC: 'B', T1808_Q: 'meal' });
judgeC(cm, '');
const cb = child(['--closed', F_E], { T1641_LEAVE_MBMC: 'B' });
ok(!cb.err && !cm.err && cb.q === null && cb.sig !== cm.sig, '㉤ 켬은 문다 — B + meal 의 날별 떠남 ≠ B 홀로', { B: [cb.moves, cb.sig], meal: [cm.moves, cm.sig] });

console.log('③ ㉣ 끔 = 종전 바이트(' + BASE + ')');
let OLD = null;
try { OLD = execFileSync('git', ['show', BASE + ':sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { OLD = null; }
const fOld = path.join(ROOT, 'sim', `_t1808_old_${process.pid}.js`);
if (OLD) { fs.writeFileSync(fOld, OLD); tmp.push(fOld); }
for (const [k, q] of [['B', ''], ['1', 'meal'], ['B', 'x']]) {
  const env = Object.assign({ T1641_LEAVE_MBMC: k }, q ? { T1808_Q: q } : {});
  const wo = OLD ? child(['--world', fOld], env) : null, wn = child(['--world', F_E], env);
  ok(!!wo && !wo.err && !wn.err && wo.h === wn.h, `㉣ '${k}' + T1808_Q='${q || '없음'}' = ${BASE} 와 같은 160날`, [wn.h, wo && wo.h]);
}

console.log('③′ [T1826] share · meal = T1826 앞(' + BASE2 + ') 닫힌 판 같은 떠남');
{
  let O2 = null; try { O2 = execFileSync('git', ['show', BASE2 + ':sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { O2 = null; }
  const f2 = path.join(ROOT, 'sim', `_t1808_old2_${process.pid}.js`); if (O2) { fs.writeFileSync(f2, O2); tmp.push(f2); }
  for (const q of ['share', 'meal']) {
    const a = O2 ? child(['--closed', f2], { T1641_LEAVE_MBMC: 'B', T1808_Q: q }) : null, n = child(['--closed', F_E], { T1641_LEAVE_MBMC: 'B', T1808_Q: q });
    ok(!!a && !a.err && !n.err && a.sig === n.sig && a.moves === n.moves, `㉣′ B + ${q} 닫힌 판 = ${BASE2}`, [n.moves, n.sig, a && a.sig]);
  }
}
console.log('④ 미끼(이 파일 안 · 바꾼 자리 1곳)');
{
  const B = copyWith(BAIT_FROM, BAIT_TO, 'bait');
  const r = child(['--closed', B.f], { T1641_LEAVE_MBMC: 'B', T1808_Q: 'meal' });
  const save = { pass, fail }; const s = console.log; console.log = () => {}; let res; try { res = judgeC(r, '미끼 '); } finally { console.log = s; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && !r.err && res === false, '★미끼 바꾼 자리 1곳(자르기를 지운 사본) — ㉢ 빨강', [B.cnt, r.bad, r.bound]);
}
{
  const B = copyWith('    return u + b - u * b / N;', '    return u + b;', 'bait2');
  const r = child(['--unit', B.f], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'lack' });
  ok(B.cnt === 1 && !r.err && Math.abs(r.lMid - 44) > 1e-6, '★미끼 둘(T1826 · 겹침 항을 지운 사본) — ㉥ lMid ≠ 44', [B.cnt, r.lMid]);
}
console.log('⑤ [T1834] 먹은 양 몫(T1834_C_ATE)');
const judgeA = (r, tag) => ok(!r.err && r.on === true
  && r.g0.every((x) => x === 1) && Math.abs(r.gA[0] - 1) < 1e-12 && Math.abs(r.gA[1] - 1) < 1e-12 && Math.abs(r.gA[2] - 1) < 1e-12 && Math.abs(r.gA[3] - 0.6) < 1e-12 && Math.abs(r.gA[4] - 0.5) < 1e-12
  && Math.abs(r.hAte - 10) < 1e-12 && r.hHas2 === false && Math.abs(r.hC40 - 0.25) < 1e-12 && Math.abs(r.hC20 - 0.5) < 1e-12 && r.hOld40 > 0.25 + 1e-6
  && r.dN === 1 && Math.abs(r.dC30 - 0.5) < 1e-12 && Math.abs(r.dC31 - 15 / 31) < 1e-12 && Math.abs(r.dC10 - 1) < 1e-12,
  `${tag}㉢′ 손 셈 — 먹은 60 하루치 · n 100 → 0.6 · 120 → 0.5 · 60 이하 → 1 · 제 마을 t1641Day 줄(먹은 10 · n 40 → 0.25 · 20 → 0.5) · 받는 곳 들은 줄(먹은 15 · n 30 → 0.5 · 31 → 15/31 · 10 → 1)`, r);
const ua = child(['--ate', F_E], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'meal', T1834_C_ATE: '1' });
judgeA(ua, '');
ok(!ua.err && ua.same0 === true, '㉡′ 줄에 ate 없음(못 먹은 입 0) = 종전 t1652Model 몫(n 1 · 50 · 60 · 100 · 120)', ua.same0);
ok(!ua.err && ua.cont < 1e-6, '㉣″ 먹은 양 → N × 하루치(모자람 → 0) 이면 c(N) → 종전', ua.cont);
const vsrc = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8'), sk = (vsrc.match(/const SERIALIZE_SKIP = new Set\(\[[\s\S]*?\]\)/) || [''])[0];
ok(!ua.err && ua.sv === true && sk.length > 0 && !/_t1834Ate|_t1641Ring/.test(sk), '㉦ 저장 · 불러오기 — JSON 왕복 뒤 같은 몫 · 서버 SERIALIZE_SKIP 에 _t1834Ate · _t1641Ring 없음', [ua.sv, sk.length]);
const uo = child(['--ate', F_E], { T1641_LEAVE_MBMC: 'B', T1808_Q: 'meal', T1834_C_ATE: '1' });
ok(!uo.err && uo.on === false && uo.hHas2 === false && uo.hAte == null, "Bi0 아님('B')이면 값이 안 선다 · 줄에 ate 안 실림", [uo.on, uo.hAte]);
{
  let O3 = null; try { O3 = execFileSync('git', ['show', BASE3 + ':sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { O3 = null; }
  const f3 = path.join(ROOT, 'sim', `_t1808_old3_${process.pid}.js`); if (O3) { fs.writeFileSync(f3, O3); tmp.push(f3); }
  for (const [k, q, c] of [['Bi0', 'meal', ''], ['Bi0', 'lack', ''], ['B', 'meal', '1'], ['Bi0', 'meal', 'x']]) {
    const env = Object.assign({ T1641_LEAVE_MBMC: k, T1808_Q: q }, c ? { T1834_C_ATE: c } : {});
    const wo = O3 ? child(['--world', f3], env) : null, wn = child(['--world', F_E], env);
    const co = O3 ? child(['--closed', f3], env) : null, cn = child(['--closed', F_E], env);
    ok(!!wo && !wo.err && !wn.err && wo.h === wn.h && !!co && !co.err && !cn.err && co.sig === cn.sig && co.moves === cn.moves,
      `㉠′ 끔 '${k}' + ${q} + T1834_C_ATE='${c || '없음'}' = ${BASE3} 와 같은 160날 · 닫힌 판`, [wn.h && wn.h.slice(0, 8), wo && wo.h && wo.h.slice(0, 8), cn.moves, cn.sig, co && co.sig]);
  }
  const cA = child(['--closed', F_E], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'meal', T1834_C_ATE: '1' }), cM = child(['--closed', F_E], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'meal' });
  console.log('  · 닫힌 판 Bi0 + meal 떠남 ' + cM.moves + ' · + T1834_C_ATE ' + cA.moves + (cA.sig !== cM.sig ? ' (날별 다름)' : ' (같음)'));
}
{
  const B = copyWith('  const cF = (n, dF) => n <= 0 ? 1 : Math.min(A.cF(n, dF), E / n);', '  const cF = (n, dF) => n <= 0 ? 1 : A.cF(n, dF);', 'bait3');
  const r = child(['--ate', B.f], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'meal', T1834_C_ATE: '1' });
  const save = { pass, fail }; const s = console.log; console.log = () => {}; let res; try { res = judgeA(r, '미끼 '); } finally { console.log = s; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && !r.err && res === false, '★미끼 셋(T1834 · 바꾼 자리 1곳 · 먹은 양 상한을 지운 사본) — ㉢′ 빨강', [B.cnt, r.gA]);
}
console.log('⑥ [T1836] 철을 뗀 거둠 읽기(T1836_HARV_READ)');
const judgeH = (r, tag) => ok(!r.err && r.on === 's' && Math.abs(r.r280 - r.f280) < 1e-9 && Math.abs(r.r274 - r.f274) < 1e-9 && Math.abs(r.f280 - 0.8) < 0.06 && r.old280 > r.r280 * 1.05,
  `${tag}㉢‴ 손 셈 — 일꾼당 거둠 = M(오늘) 이면 's' 읽기 = 앞 H 날 M 평균(날 274 가을 끝 · 280 겨울 · 종전 a 는 늦음)`, r);
const uh = child(['--hr', F_E], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'meal', T1836_HARV_READ: 's' });
judgeH(uh, '');
ok(!uh.err && uh.same === true && uh.n1 === 120, "㉡‴ 철 배수 다 1 = 's' 줄 P ÷ 일꾼이 종전 EMA a 와 같음(120날 · 흔들리는 거둠 · 상대 1e-12)", [uh.same, uh.n1]);
ok(!uh.err && uh.jump < 0.02 && uh.jump <= uh.jumpOld + 0.02, "㉣‴ 철 경계(가을 → 겨울)에서 's' 읽기 날 차 최대 < 0.02(앞 H 날 평균이라 이어짐)", [uh.jump, uh.jumpOld]);
ok(!uh.err && uh.sv === true && !/_t1836s/.test(sk), '㉦′ 저장 · 불러오기 — 기억 _t1836s JSON 왕복 · SERIALIZE_SKIP 에 없음', uh.sv);
const uc = child(['--hr', F_E], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'meal', T1836_HARV_READ: 'c' });
ok(!uc.err && uc.on === 'c' && Math.abs(uc.r274 - uc.f274) < 1e-9 && Math.abs(uc.r280 - uc.f280) < 1e-9, "'c' 손 셈 — 오늘 × 앞 H 날 M 평균 ÷ M(오늘) = 앞 H 날 M 평균(기억 없음)", [uc.r274, uc.f274, uc.r280]);
const ub = child(['--hr', F_E], { T1641_LEAVE_MBMC: 'B', T1808_Q: 'meal', T1836_HARV_READ: 's' });
ok(!ub.err && ub.on === null, "Bi0 아님('B')이면 값이 안 선다", ub.on);
{
  let O4 = null; try { O4 = execFileSync('git', ['show', BASE4 + ':sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { O4 = null; }
  const f4 = path.join(ROOT, 'sim', `_t1808_old4_${process.pid}.js`); if (O4) { fs.writeFileSync(f4, O4); tmp.push(f4); }
  for (const [k, q, c] of [['Bi0', 'meal', ''], ['B', 'meal', 's'], ['Bi0', 'meal', 'x'], ['Bi0', 'lack', '']]) {
    const env = Object.assign({ T1641_LEAVE_MBMC: k, T1808_Q: q }, c ? { T1836_HARV_READ: c } : {});
    const wo = O4 ? child(['--world', f4], env) : null, wn = child(['--world', F_E], env);
    const co = O4 ? child(['--closed', f4], env) : null, cn = child(['--closed', F_E], env);
    ok(!!wo && !wo.err && !wn.err && wo.h === wn.h && !!co && !co.err && !cn.err && co.sig === cn.sig && co.moves === cn.moves,
      `㉠‴ 끔 '${k}' + ${q} + T1836_HARV_READ='${c || '없음'}' = ${BASE4} 와 같은 160날 · 닫힌 판`, [wn.h && wn.h.slice(0, 8), wo && wo.h && wo.h.slice(0, 8), cn.moves, cn.sig, co && co.sig]);
  }
}
{
  const B = copyWith('  if (x != null) { const xs = x / K.m0;', '  if (x != null) { const xs = x;', 'bait4');
  const r = child(['--hr', B.f], { T1641_LEAVE_MBMC: 'Bi0', T1808_Q: 'meal', T1836_HARV_READ: 's' });
  const save = { pass, fail }; const s = console.log; console.log = () => {}; let res; try { res = judgeH(r, '미끼 '); } finally { console.log = s; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && !r.err && res === false, "★미끼 넷(T1836 · 바꾼 자리 1곳 · 철 배수로 안 나눈 사본) — ㉢‴ 빨강", [B.cnt, r.r280, r.f280]);
}
console.log(`\n=== T1808 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
