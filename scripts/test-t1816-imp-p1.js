#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 1
// === scripts/test-t1816-imp-p1.js — [T1816 · 계측 값] `T1641_LEAVE_MBMC=BP1` — Ⓑ 의 줄에서 `Imp` 만 지평 길이 EMA(α = 1 ÷ H) + 길 위 짐 ÷ H ===
//
// ★카드(지시/지시_T1816.md 할 일 2):
//   ㉠ 손 셈(정본 t1816P1): 첫날 = 종전 들여옴 EMA(6 → 6) · 이튿날 들여옴 36 · H 30 → 29/30 × 6 + 36/30 = 7 · 길 위 짐 60(주식) · H 30 → +2 · H 1 → 그날 들여옴 그대로
//   ㉡ 'BP1' 이 아니면 값이 안 선다(T1816_P1 = false)
//   ㉢ 정본 t1641Day — 닫힌 두 마을 판에 손으로 들여옴 덩어리(날 100 · 600)를 붓고, 날마다 줄 `_t1641Ring` 의 Imp = 하네스가 따로 셈한 EMA(그날 들여옴 · 그날 H)
//   ㉣ 끔 = 종전 바이트: 없음 · 'B' · 'BP4' · '1' = T1816 앞 가지 머리의 같은 160날(BP4 는 길 위 짐 셈을 함수로 뺐다 — 같은 값)
//   ㉤ 켬은 문다: 'BP1' 의 같은 판 날별 떠남 · 줄 Imp ≠ 'BP4'(고리 창에서 덩어리가 빠지는 날이 다르다)
// ★미끼 하나(이 파일 안 · 바꾼 자리 정확히 1곳): EMA 를 지운 사본(그날 들여옴만) → ㉢ 빨강
// ★옛 코드(T1816 앞)는 `t1816P1` 이 없어 ㉠ 빨강.
// ★날짜 · 벽시계 0(econ 날은 수로 준다).
// 실행: node scripts/test-t1816-imp-p1.js
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const F_E = path.join(ROOT, 'sim', 'economy-sim.js');
const BASE = process.env.T1816_BASE || '51669e3d5';   // T1816 앞 가지 머리(T1811 보고 · 계측 값 없음)
const BAIT_FROM = 'v._t1816E = v._t1816E == null ? Math.max(0, imp0 || 0) : (1 - 1 / h) * v._t1816E + x / h;';
const BAIT_TO = 'v._t1816E = v._t1816E == null ? Math.max(0, imp0 || 0) : x;';

if (process.argv[2] === '--unit') {
  const E = require(path.resolve(process.argv[3]));
  if (typeof E.t1816P1 !== 'function') { process.stdout.write('\n' + JSON.stringify({ err: 'no t1816P1', on: E.T1816_P1 })); process.exit(0); }
  const a = {}; const d1 = E.t1816P1(a, 30, 6); a._t1816Day = 36; const d2 = E.t1816P1(a, 30, 6);
  const b = { _t1816E: 0, _t1816Day: 0 }; b._world = { caravans: [{ from: b, state: 'inbound', _returningRes: 'food', _returningAmt: 60 }, { from: b, state: 'inbound', _returningRes: 'wood', _returningAmt: 60 }, { from: {}, state: 'inbound', _returningRes: 'food', _returningAmt: 60 }] };
  const d3 = E.t1816P1(b, 30, 0);
  const c = { _t1816E: 5, _t1816Day: 9 }; const d4 = E.t1816P1(c, 1, 0);
  process.stdout.write('\n' + JSON.stringify({ on: E.T1816_P1, d1, d2, d3, d4 })); process.exit(0);
}
if (process.argv[2] === '--world') {
  const E = require(path.resolve(process.argv[3]));
  E.setSeed(11);
  const v = E.createVillage({ name: '시험', initialPop: 60, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 });
  v.storage.food = 60 * 60; v.storage.wood = 60 * 50;
  const rows = [];
  for (let d = 1; d <= 160; d++) {
    if (d === 80) { v.land.fertility *= 0.5; v.storage.food *= 0.5; }
    if (d === 60) { v.storage.food += 900; v.tradeStats.foodImported = (v.tradeStats.foodImported || 0) + 900; }
    E.tickVillage(v, d);
    rows.push([d, v.npcs.length, +(v._dPAccum || 0).toFixed(9), +E.totalFoodEquivalent(v).toFixed(6)]);
  }
  const strip = JSON.stringify(v, (k, x) => (k === '_world' || k === '_priceCache') ? undefined : x);
  process.stdout.write('\n' + JSON.stringify({ h: crypto.createHash('sha1').update(JSON.stringify(rows)).update(strip).digest('hex') }));
  process.exit(0);
}
// 닫힌 두 마을 판(test-t1808-leave-q --closed 의 꼴) + 날 100 에 c0 에 들여옴 덩어리 600 · 날 120 ~ 180 c0 밭 1/20
if (process.argv[2] === '--closed') {
  const E = require(path.resolve(process.argv[3]));
  const DAYS = 240, FAM = 120, FAM_END = 180, LUMP = 100;
  E.setSeed(11);
  const SP = (() => { try { return require(path.join(ROOT, 'sim', 'economy-sim-v2')).CARAVAN_DAY_SPEED || 500; } catch (e) { return 500; } })(), DIST = 2 * SP;
  const vs = [0, 1].map((i) => { const v = E.createVillage({ name: 'c' + i, initialPop: 60, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 }); v.storage.food = 60 * 60; v.storage.wood = 60 * 50; v._distIdx = i; return v; });
  const pend = []; let moves = 0;
  const W = { villages: vs, caravans: [], _distMatrix: [[0, DIST], [DIST, 0]], t1075Emigrate: (v, p, d, dest) => { pend.push({ p, dest, at: d + Math.ceil(DIST / SP) }); moves++; return true; } };
  for (const v of vs) v._world = W;
  const fert0 = vs[0].land.fertility; const log = [], imps = []; let bad = 0, rowsN = 0, ex = null; const exp = new Map();
  for (let day = 1; day <= DAYS; day++) {
    for (let i = pend.length - 1; i >= 0; i--) { const e = pend[i]; if (e.at <= day) { E.t1652Arrived(e.p, e.dest, day); e.dest.npcs.push(e.p); e.dest.counts[e.p.currentJob] = (e.dest.counts[e.p.currentJob] || 0) + 1; pend.splice(i, 1); } }
    if (day === FAM) vs[0].land.fertility = fert0 * 0.05;
    if (day === FAM_END) vs[0].land.fertility = fert0;
    if (day === LUMP) { vs[0].storage.food += 600; vs[0].tradeStats.foodImported = (vs[0].tradeStats.foodImported || 0) + 600; }
    for (const v of vs) {
      const m0 = moves, fi0 = (v.tradeStats.foodImported || 0) - (v._lastImportSnapshot || 0), emaOld = v._importEMA || 0;
      E.tickVillage(v, day);
      if (moves > m0) log.push([day, v.name, moves - m0]);
      const R = v._t1641Ring, r = R && R[R.length - 1];
      if (!r || (r.d | 0) !== day) continue;
      imps.push(+(+r.Imp).toFixed(9));
      if (process.env.T1641_LEAVE_MBMC !== 'BP1') continue;
      const H = Math.max(1, E.t1297NeedDays(day, v)), x = fi0;
      const prev = exp.has(v) ? exp.get(v) : null;
      const want = prev == null ? Math.max(0, v._importEMA != null ? (0.99 * emaOld + 0.01 * x) : 0) : (1 - 1 / H) * prev + x / H;
      exp.set(v, want); rowsN++;
      if (Math.abs(r.Imp - want) > 1e-9 * Math.max(1, want)) { bad++; if (!ex) ex = { day, v: v.name, got: r.Imp, want, H, x }; }
    }
  }
  process.stdout.write('\n' + JSON.stringify({ on: E.T1816_P1, moves, bad, rowsN, ex, sig: crypto.createHash('sha1').update(JSON.stringify(log)).digest('hex').slice(0, 12), isig: crypto.createHash('sha1').update(JSON.stringify(imps)).digest('hex').slice(0, 12) }));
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
  const f = path.join(ROOT, 'sim', `_t1816_${tag}_${process.pid}.js`); fs.writeFileSync(f, src.split(from).join(to)); tmp.push(f);
  return { cnt, f };
};
const near = (a, b) => Math.abs(a - b) < 1e-9;
const judgeC = (r, tag) => ok(!r.err && r.on === true && r.rowsN > 0 && r.bad === 0, `${tag}㉢ 정본 t1641Day — 날마다 줄 Imp = 따로 셈한 EMA(그날 들여옴 · 그날 H)`, r);

console.log('① 손 셈(정본 t1816P1)');
const u = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'BP1' });
ok(!u.err && u.on === true && near(u.d1, 6) && near(u.d2, 7) && near(u.d3, 2) && near(u.d4, 9), '㉠ 첫날 6 → 6 · 이튿날 36 → 7 · 길 위 주식 60 ÷ 30 = 2(나무 · 남의 짐 뺌) · H 1 → 9', u);
const un = child(['--unit', F_E], { T1641_LEAVE_MBMC: 'BP4' });
ok(!un.err && un.on === false, "㉡ 'BP1' 이 아니면 값이 안 선다", un);

console.log('② ㉢ 정본 t1641Day — 닫힌 두 마을 · 들여옴 덩어리');
const c1 = child(['--closed', F_E], { T1641_LEAVE_MBMC: 'BP1' });
judgeC(c1, '');
const c4 = child(['--closed', F_E], { T1641_LEAVE_MBMC: 'BP4' });
ok(!c1.err && !c4.err && c1.isig !== c4.isig && c1.sig !== c4.sig, "㉤ 켬은 문다 — 'BP1' 줄 Imp · 날별 떠남 ≠ 'BP4'", { BP1: [c1.moves, c1.sig, c1.isig], BP4: [c4.moves, c4.sig, c4.isig] });

console.log('③ ㉣ 끔 = 종전 바이트(' + BASE + ')');
let OLD = null;
try { OLD = execFileSync('git', ['show', BASE + ':sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { OLD = null; }
const fOld = path.join(ROOT, 'sim', `_t1816_old_${process.pid}.js`);
if (OLD) { fs.writeFileSync(fOld, OLD); tmp.push(fOld); }
for (const k of ['', 'B', 'BP4', '1']) {
  const env = k ? { T1641_LEAVE_MBMC: k } : {};
  const wo = OLD ? child(['--world', fOld], env) : null, wn = child(['--world', F_E], env);
  ok(!!wo && !wo.err && !wn.err && wo.h === wn.h, `㉣ T1641_LEAVE_MBMC='${k || '없음'}' = ${BASE} 와 같은 160날`, [wn.h, wo && wo.h]);
}
{ const co = OLD ? child(['--closed', fOld], { T1641_LEAVE_MBMC: 'BP4' }) : null;
  ok(!!co && !co.err && co.sig === c4.sig && co.isig === c4.isig, `㉣ 'BP4' 닫힌 판(길 위 짐 함수로 뺌) = ${BASE} 와 같은 날별 떠남 · 줄 Imp`, [c4.sig, c4.isig, co && co.sig, co && co.isig]); }

console.log('④ 미끼(이 파일 안 · 바꾼 자리 1곳)');
{
  const B = copyWith(BAIT_FROM, BAIT_TO, 'bait');
  const r = child(['--closed', B.f], { T1641_LEAVE_MBMC: 'BP1' });
  const save = { pass, fail }; const s = console.log; console.log = () => {}; let res; try { res = judgeC(r, '미끼 '); } finally { console.log = s; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && !r.err && res === false, '★미끼 바꾼 자리 1곳(EMA 를 지운 사본) — ㉢ 빨강', [B.cnt, r.bad, r.rowsN]);
}
console.log(`\n=== T1816 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
