#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t1652-leave-now.js — [T1652 · T1641 회부 5 · 7 · 8 · 9] 떠날 사람 수는 "오늘의 어긋남"(쌓지 않는다) · 한 사람 더의 거둠은 일 배정 정본 · 내가 보낸 사람은 안다 ===
//
// ★카드(지시/지시_T1652.md 할 일 3 — T1641 하네스 19종은 판의 오가기를 못 잡았다):
//   ㉠ 한 눈금(0.1) 입력 변화에 q* 변화 ≤ 그 눈금이 연 자리 수(받는 곳 빈 식량 자리 + 빈 침상 · 적어도 1) — 코너 ① · ② 의 자리 포함
//   ㉡ 닫힌 두 마을 세계 400날(한 마을 흉년 한 번): 떠남 총합 ≤ 처음 어긋난 사람 수 · 같은 사람이 두 번 떠난 횟수 0
//   ㉢ 같은 마을 · 같은 날 출생 > 0 ∧ 떠난 몸 > 0 = 0(식이 아니라 몸 장부 — 명부에 새로 든 아기 · 걷기 문으로 나간 몸)
//   ㉣ P(n) 이 n = N 에서 그날 실제 배정 · 거둠과 같다(W(N) = 그날 식량 일꾼 · P(N) = 그날 거둠 + 들여옴)
//   ㉤ 받는 곳 빈 자리 0(사람이 올수록 몫이 줄기만)이면 q* 가 받는 곳 사람 수에 늘 준다
//   ㉥ 끔 = 종전 바이트(origin/main 의 econ 과 같은 160날)
// ★미끼 둘(이 파일 안 · 바꾼 자리 정확히 1곳씩):
//   ⓐ 쌓기를 되살린 사본(가 — 그날 걷는 몸 = 쌓은 q* 의 정수 몫) → ㉡ "q* < 1 인 날 떠남 0" 줄이 빨강
//   ⓑ 직선 몫을 되살린 사본(나 — W(n) = n × 식량 일꾼 ÷ N · 사람이 나가도 집 몫이 안 오르고 빈 자리를 n 번째마다 다시 센다) → ㉠ 줄이 빨강
// ★날짜 · 벽시계 0(econ 날은 수로 준다).
// 실행: node scripts/test-t1652-leave-now.js
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const F_E = path.join(ROOT, 'sim', 'economy-sim.js');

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
  process.stdout.write('\n' + JSON.stringify({ on: !!E.T1641_LEAVE_MBMC, h: crypto.createHash('sha1').update(JSON.stringify(rows)).update(strip).digest('hex') }));
  process.exit(0);
}

// ── 아이 — 닫힌 두 마을 세계(걷기 문 흉내: 떠난 몸은 걸음 날 뒤 받는 마을 명부에 든다 · 닿은 날 `t1652Arrived`) ──
if (process.argv[2] === '--closed') {
  const E = require(path.resolve(process.argv[3]));
  const DAYS = Number(process.argv[4] || 400), FAM = 120, FAM_END = 180;
  E.setSeed(11);
  const SP = (() => { try { return require(path.join(ROOT, 'sim', 'economy-sim-v2')).CARAVAN_DAY_SPEED || 500; } catch (e) { return 500; } })(), DIST = 2 * SP;
  const vs = [0, 1].map((i) => { const v = E.createVillage({ name: 'c' + i, initialPop: 60, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 }); v.storage.food = 60 * 60; v.storage.wood = 60 * 50; v._distIdx = i; return v; });
  const pend = [], moves = []; let id = 0, today = 0;
  const W = { villages: vs, _distMatrix: [[0, DIST], [DIST, 0]], t1075Emigrate: (v, p, d, dest) => { pend.push({ p, dest, at: d + Math.ceil(DIST / SP) }); moves.push([d, v.name, p._tid || (p._tid = ++id)]); const b = v.name + '@' + (20 * Math.floor(d / 20)); bins[b] = (bins[b] || 0) + 1; return true; } };
  for (const v of vs) v._world = W;
  let mis = 0, fracOut = 0, n0 = 0, c0 = 1, bothDays = 0, pnBad = 0, pnN = 0, pnEx = null, bins = {}, fert0 = vs[0].land.fertility;
  for (let day = 1; day <= DAYS; day++) {
    today = day;
    for (let i = pend.length - 1; i >= 0; i--) { const e = pend[i]; if (e.at <= day) { E.t1652Arrived(e.p, e.dest, day); e.dest.npcs.push(e.p); e.dest.counts[e.p.currentJob] = (e.dest.counts[e.p.currentJob] || 0) + 1; pend.splice(i, 1); } }
    if (day === FAM) { vs[0].land.fertility = fert0 * 0.3; vs[0].storage.food *= 0.2; }   // 흉년 한 번(밭이 60날 동안 1/3 · 곳간 1/5)
    if (day === FAM_END) vs[0].land.fertility = fert0;
    for (const v of vs) {
      for (const p of v.npcs) if (!p._tid) p._tid = ++id;
      const m0 = moves.length;
      E.tickVillage(v, day);
      const born = v.npcs.filter((p) => !p._tid).length, gone = moves.length - m0;   // 몸 장부 — 명부에 새로 든 아기 · 걷기 문으로 나간 몸
      if (born > 0 && gone > 0) bothDays++;
      if (gone > 0 && (v._t1641Q || 0) < 1) fracOut++;   // 그날 q* < 1 인데 몸이 나갔다(쌓은 소수 몫이 걸어 나감)
      const R = v._t1641Ring, r = R && R[R.length - 1];
      if (r && (r.d | 0) === day) {   // ㉣ — n = N 에서 그날 실제 배정 · 거둠
        const M = E.t1652Model(Object.assign({ H: E.t1297NeedDays(day, v) }, r)), k = v.counts || {};
        const food = ['farmer', 'fisher', 'hunter'].reduce((s, j) => s + (k[j] || 0), 0) + 0.5 * (k.forager || 0);
        pnN++; const bad = [Math.abs(M.W(r.N) - r.cntF) > 1e-9, Math.abs(M.Pn(r.N) - (r.P + r.Imp)) > 1e-6 * Math.max(1, r.P), !(r.cntF <= r.capF + 1e-9 || food > r.capF), M.W(r.N + 3) > Math.max(r.cntF, r.capF) + 1e-9];   // (그날 줄 뒤 직업 바꾸기가 돌아 끝 명부의 식량 일꾼과는 다를 수 있다 — 그래서 끝 명부와는 안 견준다)
        if (bad.some(Boolean)) { pnBad++; if (!pnEx) pnEx = { day, v: v.name, bad, W: M.W(r.N), cntF: r.cntF, food, Pn: M.Pn(r.N), P: r.P, Imp: r.Imp, N: r.N, n: v.npcs.length }; }
        if (process.env.T1652_TRACE && day >= FAM - 2 && day < FAM_END + 40) process.stderr.write([day, v.name, r.N, v.npcs.length, gone, born, +M.c(r.N).toFixed(3), +(v._t1641Q || 0).toFixed(2), M.H, +r.F.toFixed(0), +r.P.toFixed(1), r.cntF, r.capF, r.beds].join(' ') + '\n');
        if (v === vs[0] && day >= FAM && day < FAM_END + 30) mis = Math.max(mis, r.N * (1 - M.c(r.N)));   // 모자란 몫(사람 하나치로) — 보고용
        if (v === vs[0] && day === FAM) { n0 = r.N; c0 = M.c(r.N); }   // 처음 어긋난 사람 수 = 흉년 첫날 몫 < 1 인 마을의 사람(고르게 나눠 먹으니 모두가 덜 먹는다)
      }
    }
  }
  const cnt = new Map(); for (const m of moves) cnt.set(m[2], (cnt.get(m[2]) || 0) + 1);
  const twice = [...cnt.values()].filter((n) => n >= 2).length;
  const outside = moves.filter((m) => m[1] !== 'c0' || m[0] < FAM || m[0] > FAM_END + 30).length;   // 흉년 마을 · 흉년 창(+ 30날) 밖의 떠남
  process.stdout.write('\n' + JSON.stringify({ on: !!E.T1641_LEAVE_MBMC, moves: moves.length, mis: Math.ceil(mis - 1e-9), n0: c0 < 1 ? n0 : 0, c0: +c0.toFixed(4), outside, fracOut, twice, bothDays, pnBad, pnN, pnEx, bins, pop: vs.map((v) => v.npcs.length), st: E._t1641Stat }));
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
  const f = path.join(ROOT, 'sim', `_t1652_${tag}_${process.pid}.js`); fs.writeFileSync(f, src.split(from).join(to)); tmp.push(f);
  return { cnt, f };
};

// ── 순수 식(정본 함수 `t1652Model` · `t1652Q` 를 그대로 부른다) ──
function pure(E) {
  const out = {};
  const qOf = (h, rs, o) => {
    o = Object.assign({ H: 30, d: 0, D: 14 }, o || {});
    const M = E.t1652Model(Object.assign({ H: o.H }, h));
    const cands = rs.filter((r) => isFinite(r.t)).map((r, i) => ({ key: i, t: r.t, add: r.add || 0, M: E.t1652Model(Object.assign({ H: o.H }, r)) }));
    const ds = new Array(Math.max(1, Math.round(h.N))).fill(o.d);
    return E.t1652Q(M, cands, ds, { D: o.D, pack: Math.min(M.F / M.N, 25 / 0.7) }).q;
  };
  const opened = (rs) => Math.max(1, rs.reduce((s, r) => s + Math.max(0, (r.capF || 0) - (r.cntF || 0)) + Math.max(0, (r.beds == null ? 0 : r.beds) - r.N), 0));
  // ㉠ 훑기 — 눈금 0.1 · 한 걸음의 |Δq*| ÷ 그 눈금이 연 자리 수(두 끝 가운데 큰 쪽) ≤ 1
  {
    const home = { N: 40, F: 120, P: 20, Imp: 0, cntF: 20, capF: 21, beds: 44 };
    const rc = [{ N: 30, F: 600, P: 28, Imp: 0, cntF: 15, capF: 16, beds: 34, t: 3 }, { N: 50, F: 500, P: 52, Imp: 0, cntF: 25, capF: 26, beds: 54, t: 5 }];
    const crowd = { N: 80, F: 400, P: 50, Imp: 0, cntF: 40, capF: 41, beds: 90 };   // 식량 자리가 다 찬 마을(남는 손이 나간 자리를 메운다)
    const w = (h, k, x) => Object.assign({}, h, { [k]: x }), w0 = (k, x) => [Object.assign({}, rc[0], { [k]: x }), rc[1]];
    const scans = {
      집_거둠: [0, 60, (x) => [w(home, 'P', x), rc]], 집_곳간: [0, 1200, (x) => [w(home, 'F', x * 10), rc]], 집_침상: [30, 80, (x) => [w(home, 'beds', x), rc]],
      붐빈_거둠: [0, 120, (x) => [w(crowd, 'P', x), rc]], 받는_거둠: [0, 80, (x) => [home, w0('P', x)]], 받는_자리: [15, 40, (x) => [home, w0('capF', x)]],
      받는_침상: [25, 80, (x) => [home, w0('beds', x)]], 길: [0, 30, (x) => [home, w0('t', x)]],
      코너1_받을곳_굶음: [0, 30, (x) => [w(home, 'F', 0), [{ N: 30, F: 0, P: x, Imp: 0, cntF: 15, capF: 16, beds: 34, t: 3 }, { N: 50, F: 0, P: x * 50 / 30, Imp: 0, cntF: 25, capF: 26, beds: 54, t: 5 }]]],
      코너2_겨울길: [1, 40, (x) => [home, [{ N: 30, F: 600, P: 28, Imp: 0, cntF: 15, capF: 16, beds: 34, t: x }]], { H: 24 }],
    };
    out.scan = {};
    for (const k of Object.keys(scans)) {
      const [a, b, f, o] = scans[k];
      let prev = null, worst = 0, mx = 0;
      for (let i = 0, x = a; x <= b + 1e-9; i++, x = a + i * 0.1) {
        const [h, rs] = f(x), q = qOf(h, rs, o), op = opened(rs);
        if (prev) worst = Math.max(worst, Math.abs(q - prev.q) / Math.max(op, prev.op));
        prev = { q, op }; mx = Math.max(mx, q);
      }
      out.scan[k] = [+worst.toFixed(4), +mx.toFixed(2)];
    }
  }
  // ㉤ 받는 곳 빈 자리 0(식량 자리 다 참 · 빈 침상 0) — 받는 곳 사람 ↑ → q* ↓
  {
    const home = { N: 40, F: 0, P: 12, Imp: 0, cntF: 20, capF: 21, beds: 44 };
    const qs = []; for (let N = 50; N <= 120; N++) qs.push(qOf(home, [{ N, F: 300, P: 40, Imp: 0, cntF: 10, capF: 10, t: 2 }]));   // 빈 식량 자리 0 · 침상 끝없음(빈 침상이 몫을 안 바꾼다) · 받는 곳 몫 < 1
    let up = 0, flatPos = 0; for (let i = 1; i < qs.length; i++) { if (qs[i] > qs[i - 1] + 1e-12) up++; if (qs[i - 1] > 1e-9 && !(qs[i] < qs[i - 1])) flatPos++; }
    out.recvN = { first: +qs[0].toFixed(3), last: +qs[qs.length - 1].toFixed(3), up, flatPos };
  }
  return out;
}
function judge(o, tag) {
  const rows = {};
  rows.scan = ok(Object.values(o.scan).every((x) => x[0] <= 1 + 1e-9) && o.scan.집_거둠[1] > 1, `${tag}㉠ 한 눈금(0.1) 변화에 q* 변화 ≤ 그 눈금이 연 자리 수(빈 식량 자리 + 빈 침상) — 열 줄(코너 ① · ② 포함) [최악 비 · 가장 큰 q*]`, o.scan);
  rows.recvN = ok(o.recvN.first > 1 && o.recvN.up === 0 && o.recvN.flatPos === 0, `${tag}㉤ 받는 곳 빈 자리 0 이면 받는 곳 사람 ↑ → q* 가 늘 준다(q* > 0 인 동안 엄격히)`, o.recvN);
  return rows;
}

const E = (() => { process.env.T1641_LEAVE_MBMC = '1'; return require(F_E); })();
console.log('① 순수 식(정본 `t1652Model` · `t1652Q`)');
if (!ok(typeof E.t1652Model === 'function' && typeof E.t1652Q === 'function' && typeof E.t1652Arrived === 'function', '정본 함수가 선다(`t1652Model` · `t1652Q` · `t1652Arrived`)')) { console.log(`\n=== T1652 하네스: 통과 ${pass} · 실패 ${fail} ===`); process.exit(1); }
judge(pure(E), '');

console.log('② 닫힌 두 마을 세계 400날(c0 에 흉년 한 번 · 120 ~ 180날 · 켬)');
const closed = (f) => child(['--closed', f, '400'], { T1641_LEAVE_MBMC: '1' });
const C = closed(F_E);
const judgeClosed = (c, tag) => ({
  total: ok(!c.err && c.on && c.n0 > 0 && c.moves > 0 && c.moves <= c.n0 && c.outside === 0, `${tag}㉡ 떠남 총합 ≤ 처음 어긋난 사람 수(흉년 첫날 몫 < 1 인 마을의 사람) · 흉년 마을 · 흉년 창(+ 30날) 밖의 떠남 0`, { moves: c.moves, n0: c.n0, c0: c.c0, outside: c.outside, deficit: c.mis, pop: c.pop }),
  frac: ok(!c.err && c.fracOut === 0, `${tag}㉡ 그날 q* < 1 인 마을-날 떠난 몸 0(소수 몫은 쌓이지 않는다 — 가)`, { fracOut: c.fracOut }),
  twice: ok(!c.err && c.twice === 0, `${tag}㉡ 같은 사람이 두 번 떠난 횟수 0`, { twice: c.twice }),
  both: ok(!c.err && c.bothDays === 0, `${tag}㉢ 같은 마을 · 같은 날 출생 > 0 ∧ 떠난 몸 > 0 = 0(몸 장부)`, { bothDays: c.bothDays }),
  pn: ok(!c.err && c.pnN >= 700 && c.pnBad === 0, `${tag}㉣ P(n) 이 n = N 에서 그날 실제 배정(그날 줄의 식량 일꾼 = 자리 정본 순서) · 거둠 + 들여옴과 같다(마을-날 전부)`, { pnN: c.pnN, pnBad: c.pnBad, ex: c.pnEx }),
});
judgeClosed(C, '');

console.log('③ ㉥ 끔 = 종전 바이트(origin/main 의 econ 과 같은 160날)');
let OLD = null;
try { OLD = execFileSync('git', ['show', 'origin/main:sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { OLD = null; }
const fOld = path.join(ROOT, 'sim', `_t1652_old_${process.pid}.js`);
if (OLD) { fs.writeFileSync(fOld, OLD); tmp.push(fOld); }
const wOld = OLD ? child(['--world', fOld]) : null, wOff = child(['--world', F_E]);
ok(!!wOld && !wOld.err && !wOff.err && wOff.h === wOld.h && wOff.on === false, '㉥ 끔 = origin/main econ 과 같은 160날(날마다 사람 · 쌓인 몫 · 곳간 + 끝 마을 전부)', [wOff.h, wOld && wOld.h]);

console.log('④ 미끼 둘(이 파일 안 · 바꾼 자리 1곳씩)');
{
  const B = copyWith('const nGo = Math.floor(Q.q + 1e-9);', 'const nGo = Math.floor((v._t1652Bait = (v._t1652Bait || 0) + Q.q) + 1e-9); v._t1652Bait -= nGo;', 'baitA');
  const cb = closed(B.f);
  const save = { pass, fail }; const silent = console.log; console.log = () => {};
  let rows; try { rows = judgeClosed(cb, '미끼 ⓐ '); } finally { console.log = silent; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && !cb.err && rows.frac === false, '★미끼 ⓐ 바꾼 자리 1곳(쌓기를 되살린 사본 — 소수 몫이 쌓여 걸어 나간다) — ㉡ "q* < 1 인 날 떠남 0" 줄이 빨강', [B.cnt, cb.moves, cb.mis, cb.err, rows && Object.keys(rows).filter((k) => !rows[k])]);
}
{
  const B = copyWith('const W = (n) => n <= N ? Math.min(cntF, Math.max(0, n)) : cntF + Math.min(n - N, free);', 'const W = (n) => Math.max(0, n) * cntF / N;', 'baitB');
  delete require.cache[require.resolve(B.f)];
  const EB = require(B.f);
  const save = { pass, fail }; const silent = console.log; console.log = () => {};
  let rows; try { rows = judge(pure(EB), '미끼 ⓑ '); } finally { console.log = silent; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && rows && rows.scan === false, '★미끼 ⓑ 바꾼 자리 1곳(직선 몫을 되살린 사본 — 나간 자리가 집 몫을 안 올리고 · 빈 자리를 n 번째마다 다시 센다) — ㉠ 줄이 빨강(q* 가 튄다)', [B.cnt, rows && Object.keys(rows).filter((k) => !rows[k])]);
}
console.log(`\n=== T1652 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
