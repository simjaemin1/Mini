#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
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
  const e = Object.assign({}, process.env); delete e.T1641_LEAVE_MBMC; delete e.T1808_Q; Object.assign(e, env || {});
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
console.log(`\n=== T1808 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
