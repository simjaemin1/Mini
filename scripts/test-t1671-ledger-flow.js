#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다 — 미끼 하나에 판정 줄 하나)
// === scripts/test-t1671-ledger-flow.js — 앞날 장부의 들어올 것 = 심은 밭 + 실제로 든 순 흐름(1인 몫) 하나 · 길 위의 짐은 안 얹는다(`T1671_LEDGER_FLOW=1` · T1619 켬 안 · 끔 기본) ===
//
// ★지키는 것(존을 부팅하지 않는다 — econ 정본 함수 · 꾸민 마을(사람 30 · 420날 · 정본 장부 함수 `t1452Day` · `t1452Rot` · `t1452Eat` · `t1452Ahead` · `t1619NeedFood`) · 날짜 상수 0):
//   ① 손잡이 — `'1'` 만 켬 · 장부가 선 판(T1619 켬)에서만 뜻 · 장부 없으면 꺼짐
//   ② 예상대로 흐르는 마을의 뜻밖의 차 하루 평균 0(둘째 해) · 날마다 캐러밴 짐이 들어오는 마을에서도 0(짐을 두 번 세면 음수로 흐른다 — 끔 판은 음수)
//   ③ 사람이 두 배인 마을(1인 흐름 같음)의 흐름 예상이 두 배
//   ④ 한 자리 — 하루 예상 · 앞날 걸음 · 출생 문이 같은 1인 흐름을 읽는다(길 위 짐을 심어도 셋 다 같은 값 · 짐 안 읽음)
//   ⑤ 끔 = 종전 바이트 — 끔 판의 장부 칸 · 예상 · 앞날 걸음 · 출생 문 값이 `origin/main` 의 `sim/economy-sim.js` 와 한 글자도 안 다르다 · 장부에 새 칸 0
//   ⑥ 미끼 둘(이 파일 안 · 바꾼 자리가 정확히 1곳인지 센다 · 정본 파일 무변 — 한 줄만 바꾼 사본을 아이에 싣는다):
//      caravan(들어올 것에 길 위 짐을 다시 얹음 → ② 짐 마을 줄 빨강) · gate(출생 문만 짐을 얹음 → ④ 한 자리 줄 빨강 · ② 는 초록)
//
// 실행: node scripts/test-t1671-ledger-flow.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const ARM = process.env.T1671_HARNESS_ARM || '', MUT = process.env.T1671_MUTANT || '';
const V1F = 'sim/economy-sim.js', V2F = 'sim/economy-sim-v2.js';
const BAITS = {
  caravan: [V1F, 'return (fm && fm[d] ? fm[d] : 0) + N * _t1671Pp(R, B, d, d0, Y, s);', 'return (fm && fm[d] ? fm[d] : 0) + N * _t1671Pp(R, B, d, d0, Y, s) + (_t1452Cv(v, d0 - 1)[d] || 0);', 'new'],
  gate: [V1F, '_t1671In(v, R, B71, d, d0, Y, s, N + 1)', '(_t1671In(v, R, B71, d, d0, Y, s, N + 1) + (_t1452Cv(v, d0)[d] || 0))', 'new'],
};
const KNOBS = ['T1297_BIRTH_FOOD', 'T1619_BIRTH_AHEAD', 'T1671_LEDGER_FLOW', 'T1306_BIRTH_GRADE', 'T1306_MIGRATE_FOOD', 'T1319_AUTUMN_LOOK', 'T1346_BIRTH_FLOW', 'T1419_FOOD_NEED', 'T1437_READS', 'T1437_BUF_AT',
  'T1437_RULER', 'T1452_AT', 'T1452_READS', 'T1452_YEAR', 'T1452_SHADOW', 'T1243_FARM_ON', 'T1374_BIRTH_HARV', 'T1374_FAMINE_HARV', 'T1276_FARM_K', 'T1421_BIRTH_YEAR', 'T570_CALENDAR'];
const DS = 420, ROT = 0.0005, CFLAT = 0.8;
let OLD = null;   // 종전 글자 — origin/main 의 economy-sim.js (없으면 null)
{ const r = spawnSync('git', ['show', 'origin/main:' + V1F], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }); if (r.status === 0 && r.stdout.length > 1000) OLD = r.stdout; }

// ── 아이 판 ─────────────────────────────────────────────────────────────────────
if (ARM) {
  for (const k of KNOBS) delete process.env[k];
  const on = ARM !== 'noledger' && ARM !== 'noT1297';
  process.env.T1297_BIRTH_FOOD = '1';
  if (ARM !== 'noledger') process.env.T1619_BIRTH_AHEAD = '1';
  if (ARM === 'new' || ARM === 'noledger') process.env.T1671_LEDGER_FLOW = '1';
  else if (ARM.startsWith('k:')) process.env.T1671_LEDGER_FLOW = ARM.slice(2);
  process.env.ENABLE_VILLAGES = '0';
  const out = { arm: ARM, mut: MUT || null, loadErr: null, knob: null, ledger: null };
  if (MUT) {
    const M = require('module'), old = M._extensions['.js'], B = BAITS[MUT];
    if (MUT === 'oldsrc') {
      if (!OLD) out.loadErr = 'no old ref';
      else M._extensions['.js'] = function (m, f) { if (f !== path.join(ROOT, V1F)) return old(m, f); m._compile(OLD, f); };
    } else if (!B) out.loadErr = 'bait unknown ' + MUT;
    else M._extensions['.js'] = function (m, f) {
      if (f !== path.join(ROOT, B[0])) return old(m, f);
      const x = fs.readFileSync(f, 'utf8');
      if (x.split(B[1]).length !== 2) throw new Error('bait site count ' + MUT);
      m._compile(x.replace(B[1], B[2]), f);
    };
  }
  let E = null, V2 = null;
  const quiet = (f) => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
  try { quiet(() => { E = require(path.join(ROOT, V1F)); V2 = require(path.join(ROOT, V2F)); }); }
  catch (e) { out.loadErr = String((e && e.message) || e).slice(0, 300); }
  if (E && V2) { out.knob = E.T1671_LEDGER_FLOW === undefined ? 'undef' : E.T1671_LEDGER_FLOW; out.ledger = E.T1452_LEDGER; }
  if (E && V2 && !MUT.startsWith('xx')) try {
    quiet(() => {
      const DAILY = E.DAILY_FOOD_CONSUMPTION, S = out.syn = {};
      const mk = (n) => {
        if (E.setSeed) E.setSeed(1);
        const v = E.createVillage({ fertility: 1.0, water: 0.5, stone: 0.5, ore: 0, wood: 0.5, game: 0.5, arable: 1, size: 70, initialPop: n, name: 'T1671S' });
        const C = n * DAILY;
        v.counts = { farmer: 10 }; v.surplusEMA = { food: -0.1 * C }; v._importEMA = 0; v._t368FoodTot = 0;
        for (const k of Object.keys(v.storage)) if (typeof v.storage[k] === 'number') v.storage[k] = 0;
        v.storage.food = 250 * C;
        v._world = { day: 0, caravans: [] };
        return v;
      };
      // 하루 — 흐름(1인 몫 × 사람) → 도착한 짐 → 썩음 → 끼니(정본 장부 함수만)
      const step = (v, d, pp, rot) => {
        const n = v.npcs.length, C = n * DAILY, fp = v.storage.food;
        v.storage.food += n * pp(d);
        for (const c of v._world.caravans) if (!c._done && c.arriveDay === d) { v.storage.food += c.giveAmt * E.storageFoodPer(v, c.giveRes); c._done = true; }
        v._world.caravans = v._world.caravans.filter((c) => !c._done);
        if (rot) { const s0 = v.storage.food, r = s0 * ROT; v.storage.food -= r; E.t1452Rot(v, r, s0); }
        const eat = Math.min(C, v.storage.food); v.storage.food -= eat; E.t1452Eat(v, eat, C - eat);
        void fp;
      };
      const sine = (d) => DAILY * (0.9 + 0.5 * Math.sin(2 * Math.PI * d / 365));
      const flat = () => CFLAT * DAILY;
      const inflow = (v) => { const R = v._t1452; return R.pN + R.pC + (R.rho || 0) * Math.max(0, R.S); };   // 하루 예상의 들어올 것
      // 1인 순 흐름이 d 에 얼마인지 — 사람 N 이 늘거나 말거나
      const run = (n, pp, opt) => {
        opt = opt || {};
        const v = mk(n), xs = [];
        for (let d = 1; d <= DS; d++) {
          v._world.day = d; E.t1452Day(v, d);
          xs.push(v._t1452.x);
          if (d === DS) break;
          if (opt.G) v._world.caravans.push({ from: {}, to: v, giveRes: 'food', giveAmt: opt.G * n * DAILY, wantRes: 'stone', wantAmt: 1, state: 'outbound', arriveDay: d + 2, returnArriveDay: d + 4 });
          step(v, d, pp, opt.rot);
        }
        return { v, xs };
      };
      const meanY2 = (xs) => (xs[xs.length - 1] - xs[365]) / (xs.length - 1 - 365);   // 둘째 해 하루 평균 뜻밖의 차
      // ② 흘러 오는 마을들
      { const a = run(30, sine, { rot: true }); S.plain = { mean: meanY2(a.xs) };
        const b = run(30, sine, { rot: true, G: 0.3 }); S.goods = { mean: meanY2(b.xs) }; }
      // ③ 사람 두 배
      { const a = run(30, flat), b = run(60, flat); S.dbl = { a: inflow(a.v), b: inflow(b.v), na: 30, nb: 60 }; }
      // ④ 한 자리 — 길 위 짐(열흘 뒤 50 날치)을 심고 셋이 읽는 1인 흐름을 거꾸로 푼다(썩음 0 · 흐름 일정 · 날 DS)
      { const n = 30, a = run(n, flat), v = a.v, R = v._t1452, C = n * DAILY, C1 = C + DAILY, Y = 365;
        v._world.caravans.push({ from: {}, to: v, giveRes: 'food', giveAmt: 50 * C, wantRes: 'stone', wantAmt: 1, state: 'outbound', arriveDay: DS + 10, returnArriveDay: DS + 20 });
        R.t19 = null; R.out = null;
        const A = E.t1452Ahead(v, DS), q = E.t1619NeedFood(v), t19 = R.t19;
        S.one = { c: CFLAT * DAILY, pred: inflow(v) / n, ahead: (A.p30 - R.S) / 30 / n + DAILY, gateIn: 0, Y, hL: R.hL, q, minW: t19.minW, S: R.S };
        S.one.gateIn = ((t19.minW - R.S) / Y + C1) / (n + 1); }
      // ⑤ 끔 바이트 — 사인 흐름 + 썩음 + 날마다 짐 · 여러 날의 장부 · 예상 · 앞날 걸음 · 출생 문
      { const v = mk(30), dig = [], keep = new Set([100, 200, 300, 366, 420]);
        for (let d = 1; d <= DS; d++) {
          v._world.day = d; E.t1452Day(v, d);
          const R = v._t1452;
          if (keep.has(d)) { const A = E.t1452Ahead(v, d); dig.push([d, R.pN, R.pC, R.x, R.rho, R.hL, A && [A.depth, A.buf, A.need, A.p30, A.p90, A.rate], E.t1619NeedFood(v)]); }
          if (d === DS) break;
          v._world.caravans.push({ from: {}, to: v, giveRes: 'food', giveAmt: 0.2 * 30 * DAILY, wantRes: 'stone', wantAmt: 1, state: 'outbound', arriveDay: d + 2, returnArriveDay: d + 4 });
          step(v, d, sine, true);
        }
        const R = v._t1452;
        S.off = { dig: JSON.stringify(dig), hI: JSON.stringify(R.hI), hX: JSON.stringify(R.hX), keys: Object.keys(R).sort().join(','), grid: R.hI.every((x) => Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-6) }; }
    });
  } catch (e) { out.syn = { err: String((e && e.stack) || e).slice(0, 600) }; }
  console.log('@@T1671 ' + JSON.stringify(out));
  process.exit(0);
}

// ── 어미 ─────────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (d !== undefined ? '  ← ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const J = (x) => JSON.stringify(x);
const child = (arm, mut) => {
  const env = Object.assign({}, process.env, { T1671_HARNESS_ARM: arm }); if (mut) env.T1671_MUTANT = mut; else delete env.T1671_MUTANT;
  const r = spawnSync(process.execPath, [__filename], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 256 << 20 });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@T1671 '));
  if (!line) return { loadErr: 'no output rc=' + r.status + ' ' + String(r.stderr || '').slice(-300) };
  return JSON.parse(line.slice(8));
};
const near = (a, b, e) => a != null && b != null && isFinite(a) && isFinite(b) && Math.abs(a - b) <= (e || 1e-6);
const SRC = fs.readFileSync(path.join(ROOT, V1F), 'utf8');
const cnt = (s) => SRC.split(s).length - 1;
const MEAN_TOL = 0.02;   // 둘째 해 하루 평균 뜻밖의 차(날치) — 윤년 하루 어긋남 · 썩음 율 접힘의 몫

const N = child('new'), B = child('base'), K1 = child('k:true'), K0 = child('k:0'), NL = child('noledger'), OLDC = OLD ? child('base', 'oldsrc') : null;
console.log('① 손잡이');
ok(N.knob === true && N.ledger === true, '① 켬(`T1619` 켬 + `T1671_LEDGER_FLOW=1`) = 손잡이 켬 · 장부 섬', J({ knob: N.knob, ledger: N.ledger, err: N.loadErr }));
ok(B.knob === false && K1.knob === false && K0.knob === false, '① `\'1\'` 만 켬 — 끔 · `true` · `0` 은 꺼짐', J([B.knob, K1.knob, K0.knob]));
ok(NL.knob === false && NL.ledger === false, '① 장부가 안 선 판(T1619 끔)에서는 손잡이를 켜도 꺼짐', J({ knob: NL.knob, ledger: NL.ledger }));

const S = N.syn || {}, SB = B.syn || {};
console.log('\n② 뜻밖의 차 하루 평균(둘째 해)');
ok(S.plain && Math.abs(S.plain.mean) <= MEAN_TOL, '★② 예상대로 흐르는 마을의 뜻밖의 차 하루 평균 0', J(S.plain));
ok(S.goods && Math.abs(S.goods.mean) <= MEAN_TOL && SB.goods && SB.goods.mean < -0.05, '★② 날마다 캐러밴 짐이 들어오는 마을에서도 0 — 끔 판(길 위 짐을 또 얹음)은 음수로 흐른다', J({ on: S.goods, off: SB.goods }));

console.log('\n③ 사람이 두 배');
ok(S.dbl && near(S.dbl.b, 2 * S.dbl.a, 1e-6 * Math.max(1, S.dbl.a)) && S.dbl.a > 0, '★③ 사람이 두 배(1인 흐름 같음)인 마을의 흐름 예상이 두 배', J(S.dbl));

console.log('\n④ 한 자리');
{
  const O = S.one || {};
  const ok3 = O.c > 0 && near(O.pred, O.c, 1e-3) && near(O.ahead, O.c, 1e-3) && near(O.gateIn, O.c, 1e-3);
  ok(ok3 && O.hL >= O.Y, '★④ 하루 예상 · 앞날 걸음 · 출생 문이 읽는 1인 흐름이 같다(길 위 짐 50날치를 심어도 — 셋 다 짐을 안 읽는다)', J(O));
}

console.log('\n⑤ 끔 = 종전 바이트');
{
  const O = SB.off || {}, P = OLDC && OLDC.syn && OLDC.syn.off;
  ok(!!P && O.dig === P.dig && O.hI === P.hI && O.hX === P.hX, '★⑤ 끔 판(T1619 켬 · T1671 없음)의 장부 칸 · 예상 · 앞날 걸음 · 출생 문이 `origin/main` 글자와 한 글자도 안 다르다', P ? J({ dig: O.dig === P.dig, hI: O.hI === P.hI, hX: O.hX === P.hX }) : '종전 글자(origin/main)를 못 읽음');
  ok(O.grid === true && !/_t71|pNn/.test(O.keys || '_t71'), '⑤ 끔 판 장부에 새 칸 0 · 고리는 종전 천분 칸', J({ grid: O.grid, keys: O.keys }));
}

console.log('\n⑥ 미끼 — 한 자리만 바꾼 사본은 빨강');
function baitRun(nm) {
  const Bt = BAITS[nm], n = cnt(Bt[1]);
  if (n !== 1) return { n, red: false, info: '바꿀 자리 ' + n };
  const M = child(Bt[3], nm), T = M.syn || {};
  if (M.loadErr || T.err || !T.one) return { n, red: false, info: J({ err: M.loadErr || T.err }) };
  const goodsOk = T.goods && Math.abs(T.goods.mean) <= MEAN_TOL;
  const O = T.one, oneOk = near(O.pred, O.c, 1e-3) && near(O.ahead, O.c, 1e-3) && near(O.gateIn, O.c, 1e-3);
  const red = nm === 'caravan' ? !goodsOk : !oneOk, other = nm === 'caravan' ? true : goodsOk;
  return { n, red: red && other, info: red && other ? undefined : J({ red, other, goods: T.goods, one: O }) };
}
{ const R = baitRun('caravan'); ok(R.n === 1 && R.red, `★⑥ 미끼 caravan — 들어올 것에 길 위 짐을 다시 얹은 사본 → ② 짐 마을 줄 빨강(바꾼 자리 ${R.n})`, R.info); }
{ const R = baitRun('gate'); ok(R.n === 1 && R.red, `★⑥ 미끼 gate — 출생 문만 짐을 얹은 사본 → ④ 한 자리 줄 빨강 · ② 는 초록(바꾼 자리 ${R.n})`, R.info); }

console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
