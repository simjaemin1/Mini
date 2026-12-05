#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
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
// ★날짜 · 벽시계 0(econ 날은 수로 준다).
// 실행: node scripts/test-t1641-leave-mbmc.js
'use strict';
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
  const base = { N: 40, F: 200, P: 32, Imp: 0, cntF: 20, capF: 21, beds: 44 };   // 집 몫 ≈ 0.97 · 받는 곳 둘은 몫 1 · 빈 침상 넷씩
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
    harv: [qOf(Object.assign({}, base, { P: 30 }), rcv), q0, qOf(Object.assign({}, base, { P: 33 }), rcv)],
    road: [q0, qOf(base, rcv.map((r) => Object.assign({}, r, { t: r.t * 1.5 }))), qOf(base, rcv.map((r) => Object.assign({}, r, { t: r.t * 2 })))],
    recvN: [q0, qOf(base, rcv.map((r) => Object.assign({}, r, { N: r.N + 2 }))), qOf(base, rcv.map((r) => Object.assign({}, r, { N: r.N + 4 })))],
    H: [q0, qOf(base, rcv, { H: 26 }), qOf(base, rcv, { H: 22 })],
    inf: qOf(base, rcv.map((r) => Object.assign({}, r, { t: Infinity }))),
    debt: [0, 4, 8, 12, 12.9, 13.5].map((d) => E.t1641MB(30, d, 14, 6, 5, 1)),   // 제 짐 5 < 길 6 — 하루 굶고 걷는 몸의 MB(빚 ↑ → ↓ · 길에서 죽을 몸은 짐만)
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
  rows.debt = ok(strictDec(o.sign.debt) && near(o.sign.debt[5], 5), `${tag}빚 진 몸(길 위 허기) ↑ → 떠나는 몫 MB ↓(길을 못 버틸 몸은 길이 곧 비용 · 이어지게)`, o.sign.debt);
  rows.both = ok(o.both === 0 && o.bothN > 20000, `${tag}출생 > 0 ∧ 떠남 > 0 인 마을-날 0(정해진 뒤집힘 줄 + 흩뿌린 입력)`, [o.both, o.bothN]);
  rows.bed = ok(o.bedRamp.first > 0 && o.bedRamp.last === 0 && o.bedRamp.up === 0 && o.bedRamp.jump < 0.25 && o.bedRamp.zeroAt <= 49.05, `${tag}침상 · 밭 그대로 사람만 ↑ → 출생이 이어지게 0(사람 0.05 걸음에 튐 < 0.25 · 침상 50 에서 0)`, o.bedRamp);
  rows.unit = ok(near(o.unit.q1, o.unit.qk, 1e-9) && near(o.unit.b1, o.unit.bk, 1e-9), `${tag}하루치 ↔ kcal — 같은 q* · 같은 출생`, o.unit);
  rows.cont = ok(o.cont.worst < 1e-3 && o.cont.worstB < 1e-3, `${tag}입력 1e-7 → 출력 < 1e-3(튀는 자리 0 · 3,000 줄 × 여섯 칸)`, o.cont);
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

console.log('③ 미끼 둘(이 파일 안 · 바꾼 자리 1곳씩)');
{
  const B = copyWith('while (!T1641_LEAVE_MBMC && v._dPAccum <= -1', 'while (T1641_LEAVE_MBMC && v._dPAccum <= -1', 'baitA');
  const wb = world(B.f, {});
  ok(B.cnt === 1 && !wb.err && wb.h !== (wOld && wOld.h), '★미끼 ⓐ 바꾼 자리 1곳(끔에서 식의 죽음 고리를 끈 사본) — "끔 = 종전 바이트" 줄이 빨강', [B.cnt, wb.h, wb.err]);
}
{
  const B = copyWith('const mpIn = Math.min(mpOut, cntF > 0', 'const mpIn = Math.max(0, cntF > 0', 'baitB');
  delete require.cache[require.resolve(B.f)];
  const EB = require(B.f);
  const save = { pass, fail }; const silent = console.log; console.log = () => {};
  let rows; try { rows = judge(checks(EB), '미끼 ⓑ '); } finally { console.log = silent; pass = save.pass; fail = save.fail; }
  ok(B.cnt === 1 && rows && rows.both === false, '★미끼 ⓑ 바꾼 자리 1곳(한 사람 더의 거둠 몫이 1인 평균을 넘는 사본) — "출생 > 0 ∧ 떠남 > 0 없음" 줄이 빨강', [B.cnt, rows && Object.keys(rows).filter((k) => !rows[k])]);
}
console.log(`\n=== T1641 하네스: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
