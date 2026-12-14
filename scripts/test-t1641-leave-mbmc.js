#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 3
// === scripts/test-t1641-leave-mbmc.js — [T1641 · 재민 판정 115 · 116] 떠남 · 출생이 같은 몫 하나를 읽는다(손잡이 `T1641_LEAVE_MBMC` · 끔 기본) ===
//
// ★카드가 정한 것(지시/지시_T1641.md 할 일 4 · 덧붙임):
//   부호 — 곳간 ↓ · 하루 거둠 ↓ → 떠남 ↑ / 길 ↑ → ↓ / 받는 곳 사람 ↑ → ↓ / 곧 거둠(지평 ↓) → ↓ / 길 무한 → 0
//   어떤 입력에서도 출생 > 0 이면서 떠남 > 0 인 날이 없다(같은 마을 · 같은 날)
//   침상 · 밭이 그대로인 채 사람만 늘리면 출생이 이어지게 0 으로
//   단위를 하루치 ↔ kcal 로 바꿔도 같은 답 · 입력을 조금 바꾸면 출력도 조금(튀는 자리 0)
//   끔 = 종전 바이트(origin/main 의 econ 과 같은 하루들) · 켬 = 식의 죽음 0(부양력 K 가 하루에 절반이 되어도)
//   길 위 몸(할 일 3) — 빚 → 길 위 허기 · HP → 빚이 거울 그대로 돌아온다 · 빚이 클수록 길이 비싸다(떠남 ↓)
// ★미끼 둘(이 파일 안 · 바꾼 자리 정확히 1곳씩):
//   ⓐ 끔에서 다른 사본 — 식의 죽음 고리 문 `!T1641_LEAVE_MBMC &&` 를 `T1641_LEAVE_MBMC &&` 로(끔에서 고리가 안 돈다) → "끔 = 종전 바이트" 줄이 빨강
//   ⓑ 핵심 — 한 사람 더의 거둠 몫이 1인 평균을 넘을 수 있는 사본(`Math.min(mpOut, …)` 을 뺀다) → "출생 > 0 ∧ 떠남 > 0 없음" 줄이 빨강
//   ⓒ [첫 판 고침] 식량 자리가 차지 않는 사본(`L(n) = n`) → "빈 자리 하나" · "작은 어긋남" 줄이 빨강 — 첫 판(12-05)의 튐: 받는 곳이 사람마다 한 몫씩 늘고 집 몫이 평평해 q 가 0 → N − 1
//   (ⓑ 는 고침 뒤 "한 사람 몫이 1인 평균을 넘는 사본" → "훑기" 줄 빨강으로 옮겼다 — 길 값 띠 때문에 "출생 ∧ 떠남" 줄은 그 사본을 더는 못 문다)
// ★[첫 판 고침 12-05] 더한 줄: 작은 어긋남 → 작은 q* · 빈 자리 하나 · 훑기 열 줄(온 범위) · 코너 ① ② · ④ 작은 세계(econ 마을 · 오가기 0)
// ★날짜 · 벽시계 0(econ 날은 수로 준다).
// 실행: node scripts/test-t1641-leave-mbmc.js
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

// ── 아이 — 한 마을 econ 을 날마다 굴린다(끔 = 종전 비교 · 켬 = 식의 죽음) ──
if (process.argv[2] === '--world') {
  const E = require(path.resolve(process.argv[3]));
  E.setSeed(11);
  const v = E.createVillage({ name: '시험', initialPop: 60, fertility: 0.8, water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: 400 });
  v.storage.food = 60 * 60; v.storage.wood = 60 * 50;
  const rows = []; let fdel = 0, fdelHalf = 0, minAcc = Infinity;
  const fx = () => (v._deadTot || 0) - (v._fdDeadTot || 0) - (v._natDeadTot || 0);
  for (let d = 1; d <= 160; d++) {
    if (d === 80) {   // 80날 — 부양력 K 가 하루에 절반 아래로(흉년 · 불탄 집 · 숲 불): 땔감 · 식량 흐름 EMA 와 곳간을 그날 자른다
      v._fuelKema = (v._fuelKema || 0) / 4; v._prodKema = (v._prodKema || 0) / 4; v.land.wood *= 0.25; v.land.fertility *= 0.5; v.storage.food *= 0.5;
    }
    const f0 = fx();
    E.tickVillage(v, d);
    const df = fx() - f0; fdel += df; if (d >= 80) fdelHalf += df;
    minAcc = Math.min(minAcc, v._dPAccum || 0);
    rows.push([d, v.npcs.length, +(v._dPAccum || 0).toFixed(9), +E.totalFoodEquivalent(v).toFixed(6), df]);
  }
  const strip = JSON.stringify(v, (k, x) => (k === '_world' || k === '_priceCache') ? undefined : x);
  const h = crypto.createHash('sha1').update(JSON.stringify(rows)).update(strip).digest('hex');
  process.stdout.write('\n' + JSON.stringify({ on: !!E.T1641_LEAVE_MBMC, h, fdel, fdelHalf, minAcc, pop: v.npcs.length, maxPop: Math.max(...rows.map((r) => r[1])), minPop: Math.min(...rows.map((r) => r[1])) }));
  process.exit(0);
}

// ── 아이 — 작은 세계(econ 마을 둘 · 셋 + 걷기 문 흉내: 떠난 사람은 걸음 날 뒤에 받는 마을 명부에 든다) · 날마다 굴려 오가기를 센다 ──
if (process.argv[2] === '--mini') {
  const E = require(path.resolve(process.argv[3]));
  const spec = JSON.parse(process.argv[4]), DAYS = Number(process.argv[5] || 160);
  E.setSeed(11);
  const SP = (() => { try { return require(path.join(ROOT, 'sim', 'economy-sim-v2')).CARAVAN_DAY_SPEED || 500; } catch (e) { return 500; } })(), DIST = 2 * SP;
  const vs = spec.map((x, i) => { const v = E.createVillage({ name: 'm' + i, initialPop: x[0], fertility: x[1], water: 0.3, game: 0.3, wood: 1, ore: 0, stone: 1, size: x[2] }); v.storage.food = x[0] * 60; v.storage.wood = x[0] * 50; v._distIdx = i; return v; });
  const pend = [], moves = []; let id = 0;
  const W = { villages: vs, _distMatrix: vs.map((_, i) => vs.map((_, j) => (i === j ? 0 : DIST))), t1075Emigrate: (v, p, d, dest) => { pend.push({ p, dest, at: d + Math.ceil(DIST / SP) }); moves.push([d, v.name, p._tid || (p._tid = ++id)]); return true; } };
  for (const v of vs) v._world = W;
  for (let day = 1; day <= DAYS; day++) {
    for (let i = pend.length - 1; i >= 0; i--) { const e = pend[i]; if (e.at <= day) { e.dest.npcs.push(e.p); e.dest.counts[e.p.currentJob] = (e.dest.counts[e.p.currentJob] || 0) + 1; pend.splice(i, 1); } }
    for (const v of vs) { for (const p of v.npcs) if (!p._tid) p._tid = ++id; E.tickVillage(v, day); }
  }
  const from = new Map(); let rt = 0; for (const m of moves) { if (from.has(m[2]) && from.get(m[2]) !== m[1]) rt++; from.set(m[2], m[1]); }
  process.stdout.write('\n' + JSON.stringify({ on: !!E.T1641_LEAVE_MBMC, moves: moves.length, rt, pop: vs.map((v) => v.npcs.length) }));
  process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? '  ' + JSON.stringify(x) : '')); return !!c; };
const tmp = [];
process.on('exit', () => { for (const f of tmp) { try { fs.rmSync(f, { force: true }); } catch (e) {} } });
const world = (file, env) => {
  const e = Object.assign({}, process.env); delete e.T1641_LEAVE_MBMC; Object.assign(e, env || {});
  const r = spawnSync(process.execPath, [__filename, '--world', file], { env: e, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 600000 });
  const last = String(r.stdout || '').trim().split('\n').pop();
  try { return JSON.parse(last); } catch (err) { return { err: String(err), tail: String(r.stderr || '').slice(-400) }; }
};
const copyWith = (from, to, tag) => {   // 사본(바꾼 자리 수 · 파일) — 같은 sim/ 자리(상대 require 그대로)
  const src = fs.readFileSync(F_E, 'utf8'); const cnt = src.split(from).length - 1;
  const f = path.join(ROOT, 'sim', `_t1641_${tag}_${process.pid}.js`); fs.writeFileSync(f, src.split(from).join(to)); tmp.push(f);
  return { cnt, f };
};

// ── 순수 식(정본 함수를 그대로 부른다) ──
function checks(E, label) {
  const out = {};
  const base = { N: 40, F: 120, P: 24, Imp: 0, cntF: 20, capF: 44, beds: 44 };   // 집 몫 0.7(자리가 남아 거둠이 사람에 곧게 — 평평) · 받는 곳 둘은 몫 1 · 빈 침상 넷씩(찰수록 준다)
  const rcv = [{ N: 30, F: 300, P: 31, Imp: 0, cntF: 15, capF: 16, beds: 34, t: 3 }, { N: 50, F: 500, P: 52, Imp: 0, cntF: 25, capF: 26, beds: 54, t: 5 }];
  const rich = { N: 40, F: 1600, P: 10, Imp: 0, cntF: 20, capF: 21, beds: 44 };   // 제 몫 곳간 40 사람-날 > 제 짐 상한(35.7) — 곳간이 집 몫에만 든다
  const qOf = (h, rs, o) => {
    o = Object.assign({ H: 30, d: 0, D: 14, u: 1, packCap: 25 / 0.7 }, o || {});
    const M = E.t1641Model(Object.assign({ H: o.H }, h), o.u);
    const cands = rs.filter((r) => isFinite(r.t)).map((r, i) => ({ key: i, t: r.t, M: E.t1641Model(Object.assign({ H: o.H }, r), o.u) }));
    return E.t1641Q(M, cands, { d: o.d, D: o.D, pack: Math.min(M.F / M.N, o.packCap) }).q;
  };
  const q0 = qOf(base, rcv);
  out.q0 = q0;
  out.sign = {
    store: [1700, 1600, 1500].map((F) => qOf(Object.assign({}, rich, { F }), rcv, { H: 60 })),   // 곳간 ↓ · 제 짐이 상한(25 kg)에 닿는 쪽
    storeAny: [qOf(Object.assign({}, base, { F: 200 }), rcv), qOf(Object.assign({}, base, { F: 300 }), rcv), qOf(Object.assign({}, base, { F: 400 }), rcv)],   // 제 몫 곳간 ≥ 길(짐이 길을 먹인다) — 그 아래는 곳간이 짐도 비워 길이 비싸진다(부호가 안 선다 · 보고)
    harv: [qOf(Object.assign({}, base, { P: 20 }), rcv), q0, qOf(Object.assign({}, base, { P: 28 }), rcv)],
    road: [q0, qOf(base, rcv.map((r) => Object.assign({}, r, { t: r.t * 1.5 }))), qOf(base, rcv.map((r) => Object.assign({}, r, { t: r.t * 2 })))],
    recvN: [q0, qOf(base, rcv.map((r) => Object.assign({}, r, { N: r.N + 2 }))), qOf(base, rcv.map((r) => Object.assign({}, r, { N: r.N + 4 })))],
    H: [q0, qOf(base, rcv, { H: 26 }), qOf(base, rcv, { H: 22 })],
    inf: qOf(base, rcv.map((r) => Object.assign({}, r, { t: Infinity }))),
    debt: [0, 4, 8, 12, 12.9, 13.5].map((d) => E.t1641MB(30, d, 14, 6, 5, 1)),   // 제 짐 5 < 길 6 — 하루 굶고 걷는 몸의 MB(빚 ↑ → ↓ · 길에서 죽을 몸은 0 — 길 위 날은 몫 0)
  };
  // 길 무한 → 후보 아님(호스트 길 행렬 · 정본 `t1641Cands`)
  {
    const mk = (i, N) => ({ name: 'v' + i, _distIdx: i, npcs: new Array(N).fill(0).map(() => ({})), _t1641Ring: [{ d: 5, N, F: 900, P: 40, Imp: 0, cntF: 15, capF: 20, beds: 60 }] });
    const vs = [mk(0, 40), mk(1, 30), mk(2, 30)];
    const W = { villages: vs, _distMatrix: [[0, 2000, Infinity], [2000, 0, Infinity], [Infinity, Infinity, 0]] };
    for (const x of vs) x._world = W;
    const c = E.t1641Cands(vs[0], 10, 30);
    out.candInf = c.map((x) => x.key.name);
    W.t1641Lag = (a, b) => (b.name === 'v1' ? null : undefined);   // 호스트: 교역로 없음 = null
    out.candNoRoute = E.t1641Cands(vs[0], 10, 30).map((x) => x.key.name);
    delete W._distMatrix; out.candNoM = E.t1641Cands(vs[0], 10, 30).length;   // 행렬 없음 = 곧은 거리로 고르지 않는다
  }
  // 출생 > 0 ∧ 떠남 > 0 — 정해진 줄(한 사람 더의 거둠이 하루치보다 큰 마을 · T1641 표 "뒤집힘") + 흩뿌린 입력 2만
  {
    let both = 0, n = 0; let s = 7;
    const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const one = (h, rs, o) => {
      o = Object.assign({ H: 30, d: 0, D: 14 }, o || {});
      const M = E.t1641Model(Object.assign({ H: o.H }, h));
      const b = E.t1641Birth(5, M);
      const cands = rs.map((r, i) => ({ key: i, t: r.t, M: E.t1641Model(Object.assign({ H: o.H }, r)) }));
      const q = E.t1641Q(M, cands, { d: o.d, D: o.D, pack: Math.min(M.F / M.N, 25 / 0.7) }).q;
      n++; if (b > 0 && q > 0) both++;
    };
    one({ N: 20, F: 0, P: 19, Imp: 0, cntF: 5, capF: 6, beds: 40 }, [{ N: 10, F: 2000, P: 30, Imp: 0, cntF: 5, capF: 5, beds: 40, t: 1 }]);
    for (let i = 0; i < 20000; i++) {
      const N = 2 + Math.floor(rnd() * 120), cntF = rnd() * N, h = { N, F: rnd() * N * 40, P: rnd() * N * 2.5, Imp: rnd() < 0.3 ? rnd() * 5 : 0, cntF, capF: cntF + rnd() * 6 - 1, beds: N * (0.7 + rnd() * 0.8) };
      const rs = []; for (let k = 0, K = 1 + Math.floor(rnd() * 4); k < K; k++) { const Nu = 2 + Math.floor(rnd() * 120), cu = rnd() * Nu; rs.push({ N: Nu, F: rnd() * Nu * 60, P: rnd() * Nu * 2.5, Imp: 0, cntF: cu, capF: cu + rnd() * 6, beds: Nu * (0.7 + rnd()), t: rnd() * 10 }); }
      one(h, rs, { H: 5 + rnd() * 60, d: rnd() < 0.5 ? 0 : rnd() * 13 });
    }
    out.both = both; out.bothN = n;
  }
  // 침상 · 밭이 그대로인 채 사람만 늘린다 — 출생이 이어지게 0 으로
  {
    const pts = [];
    for (let N = 20; N <= 60; N += 0.05) pts.push(E.t1641Birth(4, E.t1641Model({ N, F: 600, P: 45, Imp: 0, cntF: 15, capF: 18, beds: 50, H: 30 })));
    let jump = 0, up = 0; for (let i = 1; i < pts.length; i++) { jump = Math.max(jump, Math.abs(pts[i] - pts[i - 1])); if (pts[i] > pts[i - 1] + 1e-12) up++; }
    out.bedRamp = { first: pts[0], last: pts[pts.length - 1], jump, up, zeroAt: 20 + 0.05 * pts.findIndex((x) => x === 0) };
  }
  // 단위 — 하루치 ↔ kcal(하루치 2,000 kcal)
  {
    const K = 2000, sc = (h) => Object.assign({}, h, { F: h.F * K, P: h.P * K, Imp: h.Imp * K });
    const qk = qOf(sc(base), rcv.map(sc), { u: K, packCap: 25 / 0.7 * K });
    const bk = E.t1641Birth(3, E.t1641Model(Object.assign({ H: 30 }, sc({ N: 30, F: 600, P: 45, Imp: 1, cntF: 15, capF: 18, beds: 50 })), K));
    const b1 = E.t1641Birth(3, E.t1641Model(Object.assign({ H: 30 }, { N: 30, F: 600, P: 45, Imp: 1, cntF: 15, capF: 18, beds: 50 })));
    out.unit = { q1: q0, qk, b1, bk };
  }
  // 튀는 자리 — 입력을 1e-7 만큼 바꾸면 q · 출생도 그만큼
  {
    let s = 99, worst = 0, worstB = 0;
    const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    for (let i = 0; i < 3000; i++) {
      const N = 5 + Math.floor(rnd() * 80), cntF = rnd() * N;
      const h = { N, F: rnd() * N * 30, P: rnd() * N * 1.5, Imp: 0, cntF, capF: cntF + rnd() * 4, beds: N * (0.8 + rnd() * 0.5) };
      const r = { N: 5 + Math.floor(rnd() * 80), F: rnd() * 3000, P: rnd() * 80, Imp: 0, cntF: 10, capF: 12, beds: 120, t: rnd() * 8 };
      const o = { H: 10 + rnd() * 40, d: rnd() * 10 };
      const keys = ['F', 'P', 'capF', 'beds'];
      const qA = qOf(h, [r], o), bA = E.t1641Birth(3, E.t1641Model(Object.assign({ H: o.H }, h)));
      for (const k of keys) {
        const eps = 1e-7 * Math.max(1, Math.abs(h[k]));
        const h2 = Object.assign({}, h, { [k]: h[k] + eps });
        worst = Math.max(worst, Math.abs(qOf(h2, [r], o) - qA));
        worstB = Math.max(worstB, Math.abs(E.t1641Birth(3, E.t1641Model(Object.assign({ H: o.H }, h2))) - bA));
      }
      const r2 = Object.assign({}, r, { t: r.t + 1e-7 }); worst = Math.max(worst, Math.abs(qOf(h, [r2], o) - qA));
      worst = Math.max(worst, Math.abs(qOf(h, [r], Object.assign({}, o, { d: o.d + 1e-7 })) - qA));
    }
    out.cont = { worst, worstB };
  }
  // ★[첫 판 고침] 작은 어긋남 → 작은 q*(사람 수에 견줘) — 자리보다 사람이 많은 마을(떠나면 남는 사람 몫이 오른다) · 받는 곳은 크고 넉넉하다
  {
    const big = [{ N: 200, F: 20000, P: 300, Imp: 0, cntF: 100, capF: 400, beds: 400, t: 1 }];
    const crowd = (P) => ({ N: 100, F: 0, P, Imp: 0, cntF: 50, capF: 55, beds: 120 });
    out.small = { q85: qOf(crowd(85), big), q95: qOf(crowd(95), big), q99: qOf(crowd(99), big) };
    // 받는 곳 자리 하나 — 빈 식량 자리가 하나인 받는 곳은 그 하나만큼만 거둠이 는다(옛 식은 n 번째마다 한 몫)
    const M1 = E.t1641Model({ N: 30, F: 0, P: 30, Imp: 0, cntF: 30, capF: 31, beds: 1000, H: 30 });
    out.slot = [0, 1, 2, 5, 10].map((j) => +(M1.Pn(30 + j) - M1.Pn(30)).toFixed(6));
    const M2 = E.t1641Model({ N: 100, F: 0, P: 50, Imp: 0, cntF: 50, capF: 55, beds: 1000, H: 30 });
    out.stay = [0, 5, 20, 40].map((k) => +M2.c(100 - k).toFixed(6));   // 남는 사람 몫이 나갈수록 오른다
  }
  // ★[첫 판 고침] 훑기 — 입력 하나를 온 범위에서 잔 걸음으로 옮기며 q* 의 한 걸음 변화(가장 큰 것)를 잰다(한 점이 아니라 온 줄)
  {
    const home = { N: 80, F: 400, P: 50, Imp: 0, cntF: 40, capF: 60, beds: 90 };
    const rc = [{ N: 60, F: 900, P: 70, Imp: 0, cntF: 30, capF: 40, beds: 70, t: 2 }, { N: 120, F: 1500, P: 130, Imp: 0, cntF: 60, capF: 100, beds: 130, t: 4 }];
    const w = (k, v) => Object.assign({}, home, { [k]: v }), w0 = (k, v) => [Object.assign({}, rc[0], { [k]: v }), rc[1]];
    const scans = {
      집_거둠: [0, 120, 0.05, (x) => qOf(w('P', x), rc)], 집_곳간: [0, 4000, 2, (x) => qOf(w('F', x), rc)], 집_침상: [30, 120, 0.05, (x) => qOf(w('beds', x), rc)],
      집_자리: [0, 120, 0.05, (x) => qOf(w('capF', x), rc)], 받는_거둠: [0, 200, 0.1, (x) => qOf(home, w0('P', x))], 받는_자리: [0, 150, 0.05, (x) => qOf(home, w0('capF', x))],
      받는_침상: [20, 200, 0.1, (x) => qOf(home, w0('beds', x))], 길: [0, 30, 0.01, (x) => qOf(home, w0('t', x))], 지평: [5, 60, 0.02, (x) => qOf(home, rc, { H: x })],
      빚: [0, 13.99, 0.005, (x) => qOf(home, rc, { d: x })],
    };
    out.scan = {};
    for (const k of Object.keys(scans)) {
      const [a, b, st, f] = scans[k]; let prev = f(a), worst = 0, mx = prev;
      for (let i = 1, x = a + st; x <= b + 1e-9; i++, x = a + i * st) { const q = f(x); worst = Math.max(worst, Math.abs(q - prev)); prev = q; mx = Math.max(mx, q); }
      out.scan[k] = [+worst.toFixed(4), +mx.toFixed(2)];
    }
  }
  // ★[첫 판 고침 · 코너 ①] 받을 곳이 다 굶는 해 — 받는 곳 흐름을 건강 → 굶음으로 내린다 · 잔 눈금 0.1
  {
    const home = { N: 40, F: 0, P: 12, Imp: 0, cntF: 20, capF: 21, beds: 44 };
    const r1 = (P, F) => [{ N: 30, F, P, Imp: 0, cntF: 15, capF: 16, beds: 34, t: 3 }, { N: 50, F, P: P * 50 / 30, Imp: 0, cntF: 25, capF: 26, beds: 54, t: 5 }];
    const grid = [30, 24, 18, 12, 9, 6, 3, 0].map((P) => qOf(home, r1(P, P === 30 ? 900 : 0)));
    const fine = []; for (let i = 0; i <= 10; i++) fine.push(qOf(home, [{ N: 30, F: 0, P: 12 + 0.1 * i, Imp: 0, cntF: 15, capF: 16, beds: 34, t: 3 }]));
    let big = 0; for (let i = 1; i < fine.length; i++) big = Math.max(big, Math.abs(fine[i] - fine[i - 1]));
    out.c1 = { grid, big, eq: qOf(home, r1(12 * 30 / 40, 0)) };
  }
  // ★[첫 판 고침 · 코너 ②] 겨울 길 — 지평 H = 24(겨울 남은 날) · 길 1 ~ 40 날 · 잔 눈금 0.1 날
  {
    const home = { N: 40, F: 120, P: 20, Imp: 0, cntF: 20, capF: 21, beds: 44 };
    const rc2 = (t) => [{ N: 30, F: 600, P: 28, Imp: 0, cntF: 15, capF: 16, beds: 34, t }];
    const qs = [1, 2, 4, 8, 12, 16, 20, 24, 28, 32, 40].map((t) => qOf(home, rc2(t), { H: 24 }));
    let jump = 0, prev = qOf(home, rc2(1), { H: 24 }); for (let i = 1; i <= 110; i++) { const q = qOf(home, rc2(1 + 0.1 * i), { H: 24 }); jump = Math.max(jump, Math.abs(q - prev)); prev = q; }
    out.c2 = { qs, jump };
  }
  // 길 위 몸 — 빚 → 허기 · HP → 빚(거울 그대로)
  {
    const rt = [0, 2, 5, 9, 13].map((fd) => { const r = E.t1641RoadStart({ _fd: fd }); return [fd, +r.h.toFixed(4), +r.hp.toFixed(4), +E.t1641RoadDebt(r.h, r.hp).toFixed(6)]; });
    out.road = rt;
  }
  return out;
}

const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-9);
const dec = (a) => a.every((x, i) => i === 0 || x <= a[i - 1] + 1e-12), strictDec = (a) => a.every((x, i) => i === 0 || x < a[i - 1]);
function judge(o, tag) {
  const rows = {};
  rows.base = ok(o.q0 > 0.5 && o.q0 < 39, `${tag}기준 줄 — 집 몫 < 받는 곳 몫 · q* 가 선다`, o.q0);
  rows.store = ok(o.sign.store[0] < o.sign.store[1] && o.sign.store[1] < o.sign.store[2] && dec(o.sign.storeAny), `${tag}곳간 ↓ → 떠남 ↑(제 짐이 상한에 닿는 쪽은 엄격히 · 짐이 길을 먹이는 쪽은 줄지 않음)`, o.sign.store.concat(o.sign.storeAny));
  rows.harv = ok(strictDec(o.sign.harv), `${tag}하루 거둠 ↓ → 떠남 ↑`, o.sign.harv);
  rows.road = ok(strictDec(o.sign.road), `${tag}길 ↑ → 떠남 ↓`, o.sign.road);
  rows.recvN = ok(strictDec(o.sign.recvN), `${tag}받는 곳 사람 ↑ → 떠남 ↓`, o.sign.recvN);
  rows.H = ok(strictDec(o.sign.H), `${tag}곧 거둠(지평 ↓) → 떠남 ↓`, o.sign.H);
  rows.inf = ok(o.sign.inf === 0 && o.candInf.join() === 'v1' && o.candNoRoute.length === 0 && o.candNoM === 0, `${tag}길 무한 → 0 · 교역로 없음 → 후보 아님 · 행렬 없음 → 곧은 거리로 안 고름`, [o.sign.inf, o.candInf, o.candNoRoute, o.candNoM]);
  rows.debt = ok(strictDec(o.sign.debt) && near(o.sign.debt[5], 0), `${tag}빚 진 몸(길 위 허기) ↑ → 떠나는 몫 MB ↓(길을 못 버틸 몸은 길이 곧 비용 · 이어지게)`, o.sign.debt);
  rows.both = ok(o.both === 0 && o.bothN > 20000, `${tag}출생 > 0 ∧ 떠남 > 0 인 마을-날 0(정해진 뒤집힘 줄 + 흩뿌린 입력)`, [o.both, o.bothN]);
  rows.bed = ok(o.bedRamp.first > 0 && o.bedRamp.last === 0 && o.bedRamp.up === 0 && o.bedRamp.jump < 0.25 && o.bedRamp.zeroAt <= 49.05, `${tag}침상 · 밭 그대로 사람만 ↑ → 출생이 이어지게 0(사람 0.05 걸음에 튐 < 0.25 · 침상 50 에서 0)`, o.bedRamp);
  rows.unit = ok(near(o.unit.q1, o.unit.qk, 1e-9) && near(o.unit.b1, o.unit.bk, 1e-9), `${tag}하루치 ↔ kcal — 같은 q* · 같은 출생`, o.unit);
  rows.cont = ok(o.cont.worst < 1e-3 && o.cont.worstB < 1e-3, `${tag}입력 1e-7 → 출력 < 1e-3(튀는 자리 0 · 3,000 줄 × 여섯 칸)`, o.cont);
  rows.small = ok(o.small.q85 > 0 && o.small.q85 <= 14 && o.small.q95 <= 3 && o.small.q99 < 1e-9 && o.small.q85 > o.small.q95, `${tag}작은 어긋남 → 작은 q*(사람 100 · 몫 0.85 / 0.95 / 0.99 · 받는 곳 넉넉) — 넘친 사람 + 길 값 띠만큼`, o.small);
  rows.slot = ok(o.slot[1] > 0 && o.slot[1] <= 1 && near(o.slot[2], 1, 1e-9) && near(o.slot[4], 1, 1e-9) && o.stay[1] > o.stay[0] && o.stay[2] > o.stay[1], `${tag}받는 곳 빈 자리 하나 → 거둠은 그 하나만큼만(몇 명이 와도) · 자리보다 많은 마을은 나갈수록 남는 몫이 오른다`, { slot: o.slot, stay: o.stay });
  rows.scan = ok(Object.values(o.scan).every((x) => x[0] <= 1), `${tag}훑기 열 줄 — 온 범위 잔 걸음에서 q* 한 걸음 변화 ≤ 1 명(튀는 자리 0)`, o.scan);
  rows.c1 = ok(o.c1.grid.every((x) => isFinite(x) && x >= 0) && dec(o.c1.grid) && o.c1.grid[7] < 1e-9 && o.c1.big <= 1 && o.c1.eq < 1e-9, `${tag}코너 ① 받을 곳이 다 굶는 해 — 유한 · 굶을수록 ↓ · 집만큼 굶으면 0 · 흐름 0.1 눈금에 ≤ 1 명`, o.c1);
  rows.c2 = ok(o.c2.qs.every((x) => isFinite(x) && x >= 0) && dec(o.c2.qs) && o.c2.qs[o.c2.qs.length - 1] < 1e-9 && o.c2.jump < 1, `${tag}코너 ② 겨울 길(H 24) — 유한 · 길수록 ↓ · 겨울 안에 못 닿으면 0 · 길 0.1 날에 < 1 명`, o.c2);
  rows.roadBody = ok(o.road.every((r) => near(r[0], r[3], 1e-6)) && o.road[0][1] >= o.road[1][1] && o.road[1][1] > o.road[2][1] && o.road[4][2] <= 100, `${tag}길 위 몸 — 빚 → 허기 · HP → 빚(거울 그대로 · 빚 클수록 허기 낮음)`, o.road);
  return rows;
}

const E = (() => { process.env.T1641_LEAVE_MBMC = '1'; return require(F_E); })();
console.log('① 순수 식(정본 함수 · 손잡이와 무관)');
const have = typeof E.t1641Q === 'function' && typeof E.t1641Model === 'function';
if (!ok(have, '정본 함수가 선다(`t1641Model` · `t1641Birth` · `t1641Q` · `t1641Cands` · 길 위 몸)')) { console.log(`\n=== T1641 하네스: 통과 ${pass} · 실패 ${fail} ===`); process.exit(1); }
judge(checks(E), '');

console.log('② 끔 = 종전 바이트 · 켬 = 식의 죽음 0(80날에 부양력 K 를 절반 아래로)');
let OLD = null;
try { OLD = execFileSync('git', ['show', 'origin/main:sim/economy-sim.js'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch (e) { OLD = null; }
const fOld = path.join(ROOT, 'sim', `_t1641_old_${process.pid}.js`);
if (OLD) { fs.writeFileSync(fOld, OLD); tmp.push(fOld); }
const wOld = OLD ? world(fOld, {}) : null, wOff = world(F_E, {}), wOn = world(F_E, { T1641_LEAVE_MBMC: '1' });
ok(!!wOld && !wOld.err && wOff.h === wOld.h && wOff.on === false, '끔 = origin/main econ 과 같은 160날(날마다 사람 · 쌓인 몫 · 곳간 + 끝 마을 전부)', [wOff.h, wOld && wOld.h]);
ok(wOff.fdel > 0, '자가 문다 — 끔 판은 K 를 자른 뒤 식이 사람을 지운다', { fdel: wOff.fdel, half: wOff.fdelHalf });
ok(wOn.on === true && wOn.fdel === 0 && wOn.fdelHalf === 0 && wOn.minAcc >= 0, '켬 = 식의 죽음 0(K 를 자른 날 · 그 뒤도) · 쌓인 몫이 음수로 안 간다', wOn);

console.log('④ 작은 세계 — 이웃과 맞선 마을은 오가지 않는다(econ 마을 · 160날 · 걸음 2날 · 켬)');
{
  const mini = (spec) => { const e = Object.assign({}, process.env, { T1641_LEAVE_MBMC: '1' }); const r = spawnSync(process.execPath, [__filename, '--mini', F_E, JSON.stringify(spec), '160'], { env: e, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 600000 }); try { return JSON.parse(String(r.stdout || '').trim().split('\n').pop()); } catch (err) { return { err: String(r.stderr || '').slice(-400) }; } };
  const eq = mini([[60, 0.5, 300], [60, 1.0, 500], [40, 0.8, 400]]), poor = mini([[120, 0.4, 200], [40, 1.0, 500]]);
  ok(!eq.err && eq.on && eq.rt === 0 && eq.moves <= 20, '이웃 셋이 저마다 자라 맞선 세계 — 떠남 ≤ 20 · 갔다가 되돌아온 사람 0(첫 판 식: 떠남 335 · 되돌아옴 168)', eq);
  ok(!poor.err && poor.on && poor.rt === 0 && poor.moves <= 200, '척박한 마을(120) ↔ 넉넉한 마을 — 떠남은 척박한 마을 사람 수 언저리 · 되돌아옴 0(첫 판 식: 떠남 5,614 · 되돌아옴 5,325)', poor);
}

console.log('③ 미끼 셋(이 파일 안 · 바꾼 자리 1곳씩)');
{
  const B = copyWith('while (!T1641_LEAVE_MBMC && v._dPAccum <= -1', 'while (T1641_LEAVE_MBMC && v._dPAccum <= -1', 'baitA');
  const wb = world(B.f, {});
  ok(B.cnt === 1 && !wb.err && wb.h !== (wOld && wOld.h), '★미끼 ⓐ 바꾼 자리 1곳(끔에서 식의 죽음 고리를 끈 사본) — "끔 = 종전 바이트" 줄이 빨강', [B.cnt, wb.h, wb.err]);
}
{
  const B = copyWith('const a = cntF > 0 ? Math.min(mpOut, P / cntF) : 0;', 'const a = cntF > 0 ? (P / cntF) : 0;', 'baitB');
  delete require.cache[require.resolve(B.f)];
  const EB = require(B.f);
  const save = { pass, fail }; const silent = console.log; console.log = () => {};
  let rows; try { rows = judge(checks(EB), '미끼 ⓑ '); } finally { console.log = silent; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && rows && rows.scan === false, '★미끼 ⓑ 바꾼 자리 1곳(한 사람 몫이 1인 평균을 넘는 사본 — 사람이 올수록 몫이 오른다) — "훑기" 줄이 빨강(q* 가 튄다)', [B.cnt, rows && Object.keys(rows).filter((k) => !rows[k])]);
}
{
  const B = copyWith('const L = (n) => n - _t1641Hc(n - capF + 0.5), LN = L(N);', 'const L = (n) => n, LN = L(N);', 'baitC');
  delete require.cache[require.resolve(B.f)];
  const EC = require(B.f);
  const save = { pass, fail }; const silent = console.log; console.log = () => {};
  let rows; try { rows = judge(checks(EC), '미끼 ⓒ '); } finally { console.log = silent; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && rows && rows.slot === false && rows.small === false, '★미끼 ⓒ 바꾼 자리 1곳(식량 자리가 차지 않는 사본 — 첫 판의 튐: 받는 곳이 사람마다 한 몫씩 늘고 · 집 몫이 평평) — "빈 자리 하나" · "작은 어긋남" 줄이 빨강', [B.cnt, rows && Object.keys(rows).filter((k) => !rows[k])]);
}
console.log(`\n=== T1641 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
