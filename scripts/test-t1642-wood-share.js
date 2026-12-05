#!/usr/bin/env node
// @regress
// @bait 4   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿는다
// === scripts/test-t1642-wood-share.js — T1642: 나무 일을 "필요한 만큼만 · 하루의 몫으로"(손잡이 `T1642_WOOD_SHARE` · `T1617_WOOD_DAY` 켬 안 · 끔 기본) ===
//   식(sim/economy-sim.js 의 `T1642` 블록 머리 주석 ㉮ ~ ㉱): H(d) = q·W ÷ (2d/v + c·q) · L = max(0, (지평 쓸 나무 − 곳간) ÷ 남은 날 − 나무꾼 몫) ÷ (H 단 × 땅).
//   하네스는 H 를 **제품과 따로** 다시 센다(q = carry.js · v = zone.js MOVE_SPEED ÷ 32 · W = zone-config · c = fell-work 의 massKg · sectionCm2 평균).
//   ① 곳간이 지평 몫을 넘으면 그날 나무 일손 0(하루 틱 · 몫 일 산출 0) · 넘지 않으면 몫 일이 서고 나머지 사람의 하루가 그만큼 준다
//   ② 곳간 ↓ → 일손 ↑(이어지게 — 걸음마다 기울기가 1 ÷ (남은 날 × 하루 몫) · 튀는 자리 0)
//   ③ 겨울이 가까울수록(남은 날 ↓ · 추위 합 그대로) 일손 ↑ — 곳간 0 · 곳간 = 겨울 추위 웃돈의 절반(곳간이 그 웃돈보다 크면 남은 날이 줄수록 곳간이 남은 날을 더 덮어 L 이 준다 — 식의 뜻 · 보고)
//   ④ 숲이 멀수록 하루 몫 ↓(식 · 마을 서 있는 그루 · 랩 분위 표) · 왕복 수가 정수를 넘는 자리에서도 튀지 않는다(floor 0)
//   ⑤ 마을 사람 5 · 20 · 100 · 300 — 일손이 사람 수에 이어지게(곳간 0 · 집 다 참 = 사람 수에 비례)
//   ⑥ 단위 — 단 ↔ kg 으로 바꿔도 같은 답 · 하루 몫 단 × 3 = kg
//   ⑦ 끔 = 종전 바이트 — T1617 켬 · 이 손잡이 없음 / '0' / 모르는 값 셋이 같은 글자 · T1617 끔이면 이 손잡이를 켜도 같은 글자 · 상수 사본 = 원본 · 번들 · 랩 두 벌 = 같은 글자
//   ⑧ 미끼 둘(사본 · `T1642_BAIT`) — (가) 끔이 새는 사본(손잡이가 없으면 켬) → ⑦ 이 빨강 / (나) 왕복에 floor 를 되살린 사본 → ④ 이어짐 · 독립 재계산이 빨강.
//   ★[T1650] 나무 일 전체 = 몫 일 하나(팔릴 양 · landBoost 뺌 · 보로노이 숲 표 · 남은 그루 상한 · 나무꾼 머릿수 0 — economy-sim `T1650` 블록):
//   ⑨ 팔리는 흐름 ↑ → 일손 ↑(이어지게 — 기울기 = 1 ÷ 하루 몫) ⑩ 흐름 0(또는 들여옴) · 곳간 ≥ 쓸 양 → 일손 0 ⑪ 숲 끝이 멀어지면 같은 need 에 일손 ↑ — 랩 51마을 하나씩(단위)
//      · 짧은 랩 판(시드 1020 × 400날 · 마을-해: 숲 끝 d 가 먼 해에 한 단 낼 일손이 준 마을-해 0) ⑫ 다 벤 뒤 남은 그루 → 0 이면 일손 → 0(이어지게 · 표 끝에서 d 가 멈추는 자리 0)
//   ⑬ 켬 = 나무꾼 머릿수 0(작은 v2 세계 200날 · 날마다) · 흐름이 적힌다 ⑭ landBoost(land.wood)가 켬 하루 몫에 안 곱힌다 ⑮ T1650 블록도 번들 · 랩 두 벌에 같은 글자
//   미끼 둘 더 — (다) 켬인데 값 후보(`_ratCandsOf` 나무꾼 줄 · 7716)가 자리 문을 건너뛰어 다시 나무꾼을 고르는 사본 → ⑬ 빨강 / (라) 팔릴 양 항을 0 으로 한 사본 → ⑨ 빨강.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const ECON_REL = 'sim/economy-sim.js';

const BAITS = {
  // (가) 끔이 샌다 — 손잡이가 없어도 켬(T1617 켬 판의 끔 바이트가 달라진다)
  leak: { file: ECON_REL, from: "process.env.T1642_WOOD_SHARE === '1');", to: "process.env.T1642_WOOD_SHARE !== '0');" },
  // (나) 왕복에 floor — 하루 왕복 수를 정수로 자른다(T341 `_t341TripsPerDay` 의 계단)
  floor: { file: ECON_REL, from: 'return q * W / (2 * Math.max(0, +d || 0) / sp + c * q);', to: 'return q * c * q * Math.floor(W / (2 * Math.max(0, +d || 0) / sp + c * q)) / (c * q);' },
};
BAITS.ljcand = { file: ECON_REL, from: "else if (slot('lumberjack')) candidates.push(", to: "else if (true) candidates.push(" };   // ★[T1650 (다)] 값 후보 길이 다시 나무꾼을(자리 문 건너뜀)
BAITS.nosell = { file: ECON_REL, from: 'const sell = Math.max(0, v._t1650Flow || 0) * R.days', to: 'const sell = 0 * R.days' };   // ★[T1650 (라)] 팔릴 양 항 0
const BAIT_NAMES = { ljcand: ['⑬ 켬 = 나무꾼 머릿수 0'], nosell: ['⑨ 팔리는 흐름 ↑ → 일손 ↑'], leak: ['⑦ 끔 = 종전 바이트(T1617 켬'], floor: ['④ 왕복 수가 정수를 넘는 자리', '④ 하루 몫 = 독립 재계산'] };

// ───────────────────────────────── 아이 — 손잡이 값마다 새 프로세스 · 한 줄 JSON ─────────────────────────────────
if (process.argv.includes('--worker')) {
  const bait = process.env.T1642_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T1642_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const E = require('../sim/economy-sim');
  const out = { knob: !!E.T1642_WOOD_SHARE, has: typeof E.t1642H === 'function' };
  // 끔 바이트 — 작은 v2 세계 60날(시드 고정) · 곳간 · 직업 · 사람
  {
    const V2 = require('../sim/economy-sim-v2');
    if (E.setSeed) E.setSeed(42);
    const w = V2.createWorldV2({ seed: 42, villageCount: 4, namePool: ['가', '나', '다', '라'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
    for (let d = 0; d < 60; d++) V2.tickWorldV2(w);
    out.twin = JSON.stringify(w.villages.map((v) => [v.npcs.length, v.storage, v.counts, v.housing]));
  }
  if (out.knob && out.has && E.t1650Plan) {   // ★[T1650 ⑬] 켬 · 작은 v2 세계 200날 — 날마다 나무꾼 머릿수 · 흐름
    const V2 = require('../sim/economy-sim-v2');
    if (E.setSeed) E.setSeed(42);
    const w = V2.createWorldV2({ seed: 42, villageCount: 4, namePool: ['가', '나', '다', '라'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
    const lj0 = w.villages.reduce((a, v) => a + ((v.counts && v.counts.lumberjack) || 0), 0);
    let ljMax = 0, ljDays = 0, flowAbs = 0;
    for (let d = 0; d < 200; d++) { V2.tickWorldV2(w); const n = w.villages.reduce((a, v) => a + ((v.counts && v.counts.lumberjack) || 0) + v.npcs.filter((k) => k.currentJob === 'lumberjack').length, 0); ljMax = Math.max(ljMax, n); if (n) ljDays++; flowAbs += w.villages.reduce((a, v) => a + Math.abs(v._t1650Flow || 0), 0); }
    out.t1650World = { lj0, ljMax, ljDays, flowAbs, moved: w.villages.reduce((a, v) => a + (v._t1650Moved || 0), 0), L: w.villages.map((v) => v._t1642L) };
  }
  if (out.knob && out.has) {
    const U = E.t1617Trees().U;
    // 몫 일 판 — 사람 N · 곳간 나무 s(단) · 지평 { H, cs } · 숲 끝 d0(서 있는 그루 1,000 · 모두 d0 m) · 집 다 참(집 몫 0)
    const mk = (N, s, A, d0) => {
      const v = E.createVillage({ name: 't1642', fertility: 0.5, wood: 1, water: 0.2, game: 0.2, stone: 0.3, ore: 0, size: 20, initialPop: N });
      while (v.npcs.length > N) v.npcs.pop();
      for (const k in v.storage) v.storage[k] = 0;
      v.storage.food = 1e6; v.storage.tool = 1e3; v.storage.wood = s; v.housing = N * 2;
      v.npcs.forEach((n) => { n.currentJob = 'farmer'; n.skills = { woodworking: 0 }; });
      v.counts = { farmer: v.npcs.length }; v._t1617Mix = [0, 0, 1, 0];
      v._t1642Ahead = A; v._t1642Stand = { d: new Array(1000).fill(d0), rMax: 300 };
      return v;
    };
    const plan = (N, s, A, d0) => { const v = mk(N, s, A, d0); E.t1642Plan(v, 10); return { L: v._t1642L, per: v._t1642Per, need: v._t1642NeedLast.need, days: v._t1642NeedLast.days, N: v.npcs.length, rest: v._t1642Rest }; };
    const A0 = { H: 200, cs: 60 };
    const base = plan(100, 0, A0, 100);
    out.base = base;
    // ① 하루 틱 — 곳간이 지평 몫 위 / 0
    const tick = (s) => { const v = mk(20, s, A0, 100); E.tickVillage(v, 10); return { L: v._t1642L, share: v._t1642ShareOut || 0, food: v.dailyProductionBuf.food || 0, wood: v.dailyProductionBuf.wood || 0, rest: v._t1642Rest }; };
    const p20 = plan(20, 0, A0, 100);
    out.tickHi = tick(p20.need * 1.01); out.tickLo = tick(0); out.p20 = p20;
    // ② 곳간 sweep(지평 몫의 1.1배 → 0 · 400걸음)
    out.storeSweep = []; for (let i = 0; i <= 400; i++) { const s = base.need * 1.1 * (1 - i / 400); out.storeSweep.push([s, plan(100, s, A0, 100).L]); }
    // ③ 겨울이 다가온다 — 남은 날 300 → 90(추위 합 그대로 · 곳간 = 지평 몫의 1/3)
    out.winter = []; for (let H = 300; H >= 90; H -= 5) out.winter.push([H, plan(100, 0, { H, cs: 60 }, 100).L]);
    out.winterS = []; { const sur = base.need * 0.6 * 60 / (200 + 0.6 * 60); for (let H = 300; H >= 90; H -= 5) out.winterS.push([H, plan(100, sur * 0.5, { H, cs: 60 }, 100).L]); }   // 곳간 = 겨울 추위 웃돈의 절반
    // ④ 숲 끝 — 식(독립 재계산 맞대기) · 마을 하루 몫 · 랩 분위 표
    const c0 = E.t1642C(E.t1617ABar([0, 0, 1, 0], 0), E.T1617_WOOD_DAY);
    out.c0 = c0; out.q = E.t1642Q(); out.v = E.t1642V(); out.W = E.t1642H(0, 1, { q: 1, v: 1 });   // d 0 · c 1 · q 1 → W
    out.Hd = []; for (let d = 0; d <= 1000; d += 2) out.Hd.push([d, E.t1642H(d, c0)]);
    out.Hfine = []; for (let d = 40; d <= 60; d += 0.01) out.Hfine.push([d, E.t1642H(d, c0)]);
    out.dayUnits = [8, 50, 200, 500].map((d) => { const v = mk(20, 0, A0, d); return [d, E.t1642DayUnits(v, 0), v._t1642D]; });
    { const Q = []; for (let i = 0; i <= 20; i++) Q.push(10 + 9 * i); const tbl = { R: 200, villages: { X: { S0: 1000, Q } } };
      out.qmean = []; for (let g = 0; g <= 1; g += 0.0025) out.qmean.push([g, E.t1642QMean(Q, g, g + 0.003)]);
      out.firstMean = []; const D = []; for (let i = 0; i < 200; i++) D.push(5 + i * 0.7); for (let k = 0; k <= 50; k += 0.05) out.firstMean.push([k, E.t1642FirstMean(D, k)]);
      void tbl; }
    // ⑤ 사람 수
    out.pop = [5, 20, 100, 300].map((N) => plan(N, 0, A0, 100));
    out.popFine = []; for (let N = 5; N <= 40; N++) out.popFine.push(plan(N, 0, A0, 100).L);
    // ⑥ 단위 — 같은 양을 단 · kg 으로
    const lu = E.t1642Labor(base.need, base.need * 0.4, base.days, 0.7, base.per, 100), lk = E.t1642Labor(base.need * U, base.need * 0.4 * U, base.days, 0.7 * U, base.per * U, 100);
    out.units = { lu, lk, U, unitsKg: E.t1642DayUnits(mk(20, 0, A0, 77), 0) * U, kg: E.t1642H(77, c0) };
    if (E.t1650Plan) {   // ★[T1650 ⑨ ~ ⑫ · ⑭]
      const planF = (N, s, f, d0, land) => { const v = mk(N, s, A0, d0); if (land != null) v.land.wood = land; v._t1650Flow = f; E.t1642Plan(v, 10); return { L: v._t1642L, per: v._t1642Per, need: v._t1642NeedLast.need, days: v._t1642NeedLast.days, sell: v._t1650Sell }; };
      const b0 = planF(100, 0, 0, 100);
      out.flowSweep = []; for (let i = 0; i <= 400; i++) { const f = (i / 400) * 3 * b0.need / b0.days; out.flowSweep.push([f, planF(100, b0.need * 1.2, f, 100).L]); }
      out.flowZero = [planF(100, b0.need, 0, 100).L, planF(100, b0.need * 1.5, 0, 100).L, planF(100, b0.need, -5, 100).L, planF(100, b0.need * 0.999, 0, 100).L];
      out.landB = [0.45, 1, 2.5].map((x) => planF(20, 0, 0, 100, x));
      // ⑪ · ⑫ 랩 표 마을 하나씩 — 같은 사람(20) · 같은 지평 · 곳간 0 · 벤 누계만 0 → S0 로(서 있는 그루 없는 판 = 랩 길)
      const Tb = E.t1642Table(); out.vil = {};
      for (const name of Object.keys((Tb && Tb.villages) || {})) {
        const e = Tb.villages[name]; if (!(e.S0 > 0)) continue; const rows = [];
        for (let i = 0; i <= 200; i++) { const v = mk(20, 0, A0, 100); delete v._t1642Stand; v.name = name; v._t1642CutCum = e.S0 * i / 200; v._t1642WantY = 1; E.t1642Plan(v, 10); rows.push([v._t1642CutCum, v._t1642D, v._t1642L, v._t1650Stand, v._t1642NeedLast.need / v._t1642NeedLast.days]); }
        out.vil[name] = rows;
        const Tr = E.t1617Trees(), k = Math.min(e.S0 * 0.95, 3 * rows[0][4] * 200 * Tr.U / Tr.Em), fine = [];   // 끝 몫(남은 그루가 지평 몫의 3배 → 0 · 처음 5 % 가파른 분위는 ⑪ 이 본다) 고운 걸음
        for (let i = 0; i <= 200; i++) { const v = mk(20, 0, A0, 100); delete v._t1642Stand; v.name = name; v._t1642CutCum = e.S0 - k + k * i / 200; v._t1642WantY = 1; E.t1642Plan(v, 10); fine.push([v._t1642CutCum, v._t1642D, v._t1642L, v._t1650Stand]); }
        (out.vilFine || (out.vilFine = {}))[name] = fine;
      }
    }
    out.consts = { CAP_KG: E.T1642.CAP_KG, MOVE_PX_S: E.T1642.MOVE_PX_S, PX_PER_M: E.T1642.PX_PER_M, STUMP_Y: E.T1642.STUMP_Y };
  }
  process.stdout.write(JSON.stringify(out) + '\n', () => process.exit(0));   // 큰 한 줄 — 다 쓴 뒤 끝낸다(곧바로 exit 하면 파이프에서 잘린다)
  return;
}

// ★[T1650 ⑪] 짧은 랩 판(시드 1020 × 400날 · 켬) — 마을-해마다 숲 끝 d 평균 · 한 단 낼 일손(ΣL ÷ Σ(L × 하루 몫))
if (process.argv.includes('--lab')) {
  const V2 = require('../sim/economy-sim-v2'), orig = V2.tickWorldV2, S = {}; let day = 0;
  V2.tickWorldV2 = function (w) {
    const r = orig.apply(this, arguments), y = Math.floor(day / 365);
    for (const v of w.villages) {
      const s = S[v.name] || (S[v.name] = []), Y = s[y] || (s[y] = { n: 0, d: 0, L: 0, Lp: 0, lj: 0 });
      Y.n++; Y.d += v._t1642D || 0; Y.L += v._t1642L || 0; Y.Lp += (v._t1642L || 0) * (v._t1642Per || 0); Y.lj += (v.counts && v.counts.lumberjack) || 0;
    }
    day++; return r;
  };
  process.on('exit', () => { try { fs.writeSync(3, JSON.stringify({ days: day, S }) + '\n'); } catch (e) { /* 부모가 fd 3 을 안 열었다 */ } });
  process.argv = [process.argv[0], path.join(ROOT, 'scripts/t17-metrics.js'), process.env.T1650_LAB_DAYS || '400', '1020'];
  require(path.join(ROOT, 'scripts/t17-metrics.js'));
  return;
}
function runLab() {
  const env = Object.assign({}, process.env, { T1617_WOOD_DAY: '2', T1642_WOOD_SHARE: '1' }); delete env.T1642_BAIT;
  const r = spawnSync(process.execPath, [__filename, '--lab'], { env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 1200000, stdio: ['ignore', 'ignore', 'pipe', 'pipe'] });
  let o = null; try { o = JSON.parse(String(r.output[3] || '').trim()); } catch (e) { o = null; }
  return { o, stderr: String(r.stderr || '').slice(-300), status: r.status };
}

// ───────────────────────────────── 어미 ─────────────────────────────────
function run(t1617, t1642, bait) {
  const env = Object.assign({}, process.env);
  delete env.T1617_WOOD_DAY; delete env.T1642_WOOD_SHARE; delete env.T1642_BAIT;
  if (t1617 !== undefined) env.T1617_WOOD_DAY = t1617;
  if (t1642 !== undefined) env.T1642_WOOD_SHARE = t1642;
  if (bait) env.T1642_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 300000 });
  let o = null; try { o = JSON.parse(String(r.stdout).split('\n').filter((l) => l.startsWith('{"knob"')).pop()); } catch (e) { o = null; }   // 판 로그(console.log · 비동기)와 섞여도 JSON 한 줄만
  return { o, stderr: String(r.stderr || ''), status: r.status };
}
const close = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const FW = require(path.join(ROOT, 'server', 'fell-work.js'));
// 독립 재계산 — 제품 함수를 부르지 않는다
const REF = (() => {
  const Z = require(path.join(ROOT, 'server', 'zone-config'));
  const W = 1440 * Z.WORLD.dayPhaseRatio;
  const q = require(path.join(ROOT, 'server', 'carry')).CFG.CAP_KG;
  const MOVE = +((fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8').match(/const MOVE_SPEED = (\d+);/) || [])[1]);
  const U = FW.U_WOOD;
  let sm = 0, ss = 0, n = 0;
  for (let r = 4; r <= 20; r++) { const m = FW.massKg(r, 'tree', 1, U); sm += m; ss += FW.sectionCm2(r, 'tree', 'oak', 1, U); n++; }
  const Em = sm / n, ES = ss / n, aStone = FW.A0.stone;
  const c = ES / (aStone * Em);   // 분/kg — 돌 · 숙련 0 · 팔 1
  return { W, q, v: MOVE / 32, U, c, MOVE, H: (d, cc) => q * W / (2 * d / (MOVE / 32) + (cc == null ? c : cc) * q) };
})();

const A = {
  '① 곳간이 지평 몫을 넘으면 그날 나무 일손 0(하루 틱 · 몫 일 산출 0)': (o) => {
    const t = o.on.tickHi; assert.strictEqual(t.L, 0, `L ${t.L}`); assert.strictEqual(t.share, 0, `몫 산출 ${t.share}`); assert.strictEqual(t.rest, 1, `나머지 ${t.rest}`);
  },
  '① 곳간 0 이면 몫 일이 서고(소수 · 1 아래) 나머지 사람의 하루가 그만큼 준다': (o) => {
    const t = o.on.tickLo, h = o.on.tickHi; assert(t.L > 0 && t.L < 20, `L ${t.L}`); assert(t.L !== Math.round(t.L), '소수 그대로');
    assert(t.share > 0, '몫 산출'); assert(close(t.rest, 1 - t.L / 20, 1e-12), `나머지 ${t.rest}`);
    assert(close(t.food / h.food, t.rest, 1e-9), `식량 ${t.food} / ${h.food} = ${t.food / h.food} · 나머지 ${t.rest}`);
  },
  '② 곳간 ↓ → 일손 ↑(이어지게 · 기울기 = 1 ÷ (남은 날 × 하루 몫))': (o) => {
    const S = o.on.storeSweep, b = o.on.base, slope = 1 / (b.days * b.per);
    for (let i = 1; i < S.length; i++) {
      const dS = S[i - 1][0] - S[i][0], dL = S[i][1] - S[i - 1][1];
      assert(dL >= -1e-12, `${i} 줄었다`); assert(dL <= slope * dS * (1 + 1e-9) + 1e-12, `${i} 튐 ${dL} > ${slope * dS}`);
    }
    assert(S[0][1] === 0 && S[S.length - 1][1] > 0, '끝 둘');
  },
  '③ 겨울이 가까울수록(남은 날 ↓) 일손 ↑': (o) => {
    for (const X of [o.on.winter, o.on.winterS]) {
      for (let i = 1; i < X.length; i++) assert(X[i][1] > X[i - 1][1], `H ${X[i][0]}: ${X[i][1]} ≤ ${X[i - 1][1]}`);
      const r = X.map((x, i) => (i ? Math.abs(x[1] - X[i - 1][1]) / X[i - 1][1] : 0)); assert(Math.max(...r) < 0.08, `걸음 5날에 ${Math.max(...r)}`);
    }
  },
  '④ 숲이 멀수록 하루 몫 ↓(식 · 마을 서 있는 그루)': (o) => {
    const H = o.on.Hd; for (let i = 1; i < H.length; i++) assert(H[i][1] < H[i - 1][1], `d ${H[i][0]}`);
    const D = o.on.dayUnits; for (let i = 1; i < D.length; i++) assert(D[i][1] < D[i - 1][1], `마을 d ${D[i][0]}`);
    for (const x of D) assert(close(x[2], x[0], 1e-12), `마을 숲 끝 ${x[2]} = ${x[0]}`);
  },
  '④ 하루 몫 = 독립 재계산(q · v · W · c — carry · zone · zone-config · fell-work)': (o) => {
    assert(close(o.on.c0, REF.c, 1e-9), `c ${o.on.c0} vs ${REF.c}`);
    for (const [d, h] of o.on.Hd) assert(close(h, REF.H(d), 1e-9), `d ${d}: ${h} vs ${REF.H(d)}`);
    assert(close(o.on.Hd[0][1], REF.W / REF.c, 1e-9), 'd 0 = 온 낮 쓰러뜨리기');
  },
  '④ 왕복 수가 정수를 넘는 자리에서도 튀지 않는다(floor 0)': (o) => {
    const F = o.on.Hfine; let m = 0; for (let i = 1; i < F.length; i++) m = Math.max(m, Math.abs(F[i][1] - F[i - 1][1]) / F[i - 1][1]);
    assert(m < 1e-3, `0.01 m 걸음에 ${m}`);
    const trips = (d) => REF.W / (2 * d / REF.v + REF.c * REF.q); assert(Math.floor(trips(40)) !== Math.floor(trips(60)), '창 안에 정수 경계가 있다');
  },
  '④ 랩 분위 표 · 서 있는 그루 평균이 이어진다': (o) => {
    const Q = o.on.qmean; for (let i = 1; i < Q.length; i++) { assert(Q[i][1] >= Q[i - 1][1] - 1e-9, `분위 ${Q[i][0]}`); assert(Math.abs(Q[i][1] - Q[i - 1][1]) < 1, `분위 튐 ${Q[i][0]}`); }
    const M = o.on.firstMean; for (let i = 1; i < M.length; i++) { assert(M[i][1] >= M[i - 1][1] - 1e-9, `k ${M[i][0]}`); assert(Math.abs(M[i][1] - M[i - 1][1]) < 0.05, `k 튐 ${M[i][0]}`); }
  },
  '⑤ 마을 사람 5 · 20 · 100 · 300 — 일손이 사람 수에 이어지게(비례)': (o) => {
    const P = o.on.pop; for (const p of P) assert(p.L > 0 && p.N > 0, `N ${p.N}`);
    for (const p of P) assert(close(p.L / p.N, P[0].L / P[0].N, 1e-9), `N ${p.N}: L/N ${p.L / p.N} vs ${P[0].L / P[0].N}`);
    assert.deepStrictEqual(P.map((p) => p.N), [5, 20, 100, 300]);
    const F = o.on.popFine, st = F[1] - F[0]; for (let i = 1; i < F.length; i++) assert(close(F[i] - F[i - 1], st, 1e-9), `한 사람 걸음 ${i}`);
  },
  '⑥ 단위 — 단 ↔ kg 으로 바꿔도 같은 답 · 하루 몫 단 × 3 = kg': (o) => {
    const u = o.on.units; assert(u.lu > 0 && close(u.lu, u.lk, 1e-12), `단 ${u.lu} · kg ${u.lk}`); assert.strictEqual(u.U, 3); assert(close(u.unitsKg, u.kg, 1e-12), `${u.unitsKg} vs ${u.kg}`);
  },
  '⑦ 끔 = 종전 바이트(T1617 켬 · 이 손잡이 없음 · \'0\' · 모르는 값)': (o) => {
    assert.strictEqual(o.a1.knob, false); assert.strictEqual(o.a1zero.knob, false); assert.strictEqual(o.a1junk.knob, false);
    assert.strictEqual(o.a1zero.twin, o.a1.twin, "'0'"); assert.strictEqual(o.a1junk.twin, o.a1.twin, "'yes'");
    assert.notStrictEqual(o.on.twin, o.a1.twin, '켬은 달라야 한다(판이 손잡이에 닿는다)');
  },
  '⑦ T1617 끔이면 이 손잡이를 켜도 같은 글자': (o) => {
    assert.strictEqual(o.off.knob, false); assert.strictEqual(o.offOn.knob, false); assert.strictEqual(o.offOn.twin, o.off.twin);
  },
  '⑦ 상수 사본 = 원본(carry CAP_KG · zone MOVE_SPEED · chunk 그루터기 해)': (o) => {
    const c = o.on.consts; assert.strictEqual(c.CAP_KG, REF.q); assert.strictEqual(c.MOVE_PX_S, REF.MOVE); assert.strictEqual(c.PX_PER_M, 32);
    const CH = fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8'); assert(new RegExp("TREE_STUMP_Y: \\(\\) => _rgNum\\('T122_STUMP_Y', " + c.STUMP_Y + '\\)').test(CH), '그루터기 해');
    assert(close(o.on.v, 2, 1e-12) && close(o.on.W, 1008, 1e-12), `v ${o.on.v} W ${o.on.W}`);
  },
  '⑨ 팔리는 흐름 ↑ → 일손 ↑(이어지게 · 기울기 = 1 ÷ 하루 몫)': (o) => {
    const F = o.on.flowSweep; assert(F && F.length > 2, '판 없음'); const per = o.on.landB[1].per; void per;
    assert.strictEqual(F[0][1], 0, '흐름 0 · 곳간 1.2 지평 → 0'); assert(F[F.length - 1][1] > 0, '흐름이 크면 일손이 선다');
    let up = 0; for (let i = 1; i < F.length; i++) { const dL = F[i][1] - F[i - 1][1], df = F[i][0] - F[i - 1][0]; assert(dL >= -1e-12, `${i} 줄었다`); assert(dL <= df / o.on.base.per * (1 + 1e-9) + 1e-12, `${i} 튐 ${dL}`); if (dL > 0) up++; }
    assert(up > 100, `흐름을 따라 는 걸음 ${up}`);
  },
  '⑩ 흐름 0(또는 들여옴) · 곳간 ≥ 쓸 양 → 일손 0': (o) => {
    const z = o.on.flowZero; assert.strictEqual(z[0], 0); assert.strictEqual(z[1], 0); assert.strictEqual(z[2], 0, '들여오는 마을(흐름 < 0)'); assert(z[3] > 0 && z[3] < 1e-3, `곳간이 쓸 양 바로 밑이면 작은 일손 ${z[3]}`);
  },
  '⑪ 숲 끝이 멀어지면 같은 need 에 일손 ↑ — 랩 51마을 하나씩(단위)': (o) => {
    const V = o.on.vil; const names = Object.keys(V); assert(names.length >= 51, `마을 ${names.length}`); let pairs = 0;
    for (const n of names) { const R = V[n]; for (let i = 1; i < R.length; i++) {
      const [, d0, L0, st0, w0] = R[i - 1], [, d1, L1, st1] = R[i]; void st1;
      if (!(st0 / 200 > w0 * 1.0001) || !(R[i][3] / 200 > w0 * 1.0001)) continue;   // 남은 그루 상한이 안 무는 구간만(같은 need)
      assert(R[i][4] === w0, `${n} need 같음`);
      if (d1 > d0 + 1e-9) { pairs++; assert(L1 > L0, `${n} ${i}: d ${d0} → ${d1} · L ${L0} → ${L1}`); } else assert(L1 >= L0 - 1e-15, `${n} ${i} 뒤로`);
    } }
    assert(pairs > 51 * 20, `견준 걸음 ${pairs}`);
  },
  '⑪ 짧은 랩 판(시드 1020 × 400날) — 숲 끝이 먼 해에 한 단 낼 일손이 준 마을-해 0': (o) => {
    const Lb = o.lab; assert(Lb && Lb.S, '랩 판이 돌지 않았다'); let cmp = 0, back = [];
    for (const [n, Ys] of Object.entries(Lb.S)) for (let y = 1; y < Ys.length; y++) {
      const a = Ys[y - 1], b = Ys[y]; if (!a || !b || !(a.Lp > 0) || !(b.Lp > 0)) continue;
      const da = a.d / a.n, db = b.d / b.n, ua = a.L / a.Lp, ub = b.L / b.Lp;
      if (db > da + 1e-9) { cmp++; if (!(ub > ua)) back.push(`${n} 해 ${y}: d ${da.toFixed(1)} → ${db.toFixed(1)} · 단당 일손 ${ua.toPrecision(4)} → ${ub.toPrecision(4)}`); }
    }
    o._t1650LabCmp = cmp; assert(cmp >= 20, `견준 마을-해 ${cmp}`); assert.strictEqual(back.length, 0, `뒤로 간 마을-해 ${back.length}/${cmp}: ${back.slice(0, 3).join(' · ')}`);
    for (const Ys of Object.values(Lb.S)) for (const Y of Ys) if (Y) assert.strictEqual(Y.lj, 0, '랩 판 나무꾼 머릿수');
  },
  '⑫ 다 벤 뒤 남은 그루 → 0 이면 일손 → 0(이어지게 · d 는 칸 끝)': (o) => {
    for (const [n, R] of Object.entries(o.on.vilFine)) {
      const last = R[R.length - 1]; assert.strictEqual(last[2], 0, `${n} 다 벤 뒤 L ${last[2]}`); assert.strictEqual(last[3], 0, `${n} 남은 그루`);
      const mx = Math.max(...R.map((r) => r[2])); assert(mx > 0, `${n} 일손 0 뿐`);
      for (let i = 1; i < R.length; i++) assert(Math.abs(R[i][2] - R[i - 1][2]) <= 0.05 * mx, `${n} ${i} 튐 ${R[i - 1][2]} → ${R[i][2]}(최대 ${mx})`);
      const C = o.on.vil[n]; assert(C[C.length - 1][1] > C[0][1], `${n} 숲 끝이 칸 끝까지 간다`);
    }
  },
  '⑬ 켬 = 나무꾼 머릿수 0(작은 v2 세계 200날 · 날마다) · 흐름이 적힌다': (o) => {
    const t = o.on.t1650World; assert(t, '판 없음'); assert.strictEqual(t.ljMax, 0, `나무꾼 ${t.ljMax}명 · ${t.ljDays}날`); assert(t.flowAbs > 0, '흐름 0');
    assert(o.a1.twin !== undefined);
  },
  '⑭ landBoost(land.wood)가 켬 하루 몫 · 일손에 안 곱힌다': (o) => {
    const B = o.on.landB; for (const b of B) { assert(close(b.per, B[0].per, 1e-12), `per ${b.per}`); assert(close(b.L, B[0].L, 1e-12), `L ${b.L}`); }
  },
  '⑮ T1650 블록 · 흐름 아홉 자리도 번들 · 랩 두 벌에 같은 글자': (o, P) => {
    const a = P.econSrc.indexOf('// ★★[T1650'), e = P.econSrc.indexOf('}\n', P.econSrc.indexOf('function t1650Unjob')) + 2;
    assert(a > 0 && e > a, '블록 표지'); const block = P.econSrc.slice(a, e);
    const v2 = fs.readFileSync(path.join(ROOT, 'sim/economy-sim-v2.js'), 'utf8').split('\n').filter((l) => l.includes('v1.t1650Flow('));
    assert.strictEqual(v2.length, 9, `흐름 자리 ${v2.length}`);
    for (const [n, src] of Object.entries(P.copies)) { assert(src.indexOf(block) >= 0, `${n} 에 T1650 블록`); for (const l of v2) assert(src.indexOf(l) >= 0, `${n} 에 흐름 줄`); }
  },
  '⑦ 번들 · 랩 두 벌 = 장부와 같은 글자(T1642 블록)': (o, P) => {
    const a = P.econSrc.indexOf('const T1642_WOOD_SHARE'), e = P.econSrc.indexOf('}\n', P.econSrc.indexOf('function t1642CutDay')) + 2;
    assert(a > 0 && e > a, '블록 표지'); const block = P.econSrc.slice(a, e);
    for (const [n, src] of Object.entries(P.copies)) assert(src.indexOf(block) >= 0, `${n} 에 블록이 같은 글자로(다시 굽기: node sim/build-econ-bundle.js && node sim/inline-engine.js)`);
  },
};

let pass = 0, fail = 0;
const P = {
  econSrc: fs.readFileSync(path.join(ROOT, ECON_REL), 'utf8'),
  copies: { '번들': fs.readFileSync(path.join(ROOT, 'sim/economy-engine.browser.js'), 'utf8'), '마을실험실': fs.readFileSync(path.join(ROOT, 'lab/마을실험실.html'), 'utf8'), '전쟁실험실': fs.readFileSync(path.join(ROOT, 'lab/전쟁실험실.html'), 'utf8') },
};
function gather(bait) {
  const R = { on: run('1', '1', bait), a1: run('1', undefined, bait), a1zero: run('1', '0', bait), a1junk: run('1', 'yes', bait), off: run(undefined, undefined, bait), offOn: run(undefined, '1', bait) };
  const o = {}; for (const k in R) o[k] = R[k].o; return { runs: Object.values(R), o };
}
function evaluate(o) { const red = []; for (const [name, fn] of Object.entries(A)) { try { fn(o, P); } catch (e) { red.push([name, e && e.message]); } } return red; }

console.log('=== T1642 나무 몫 일 · 하루 몫 H(d)(손잡이 `T1642_WOOD_SHARE` · T1617 켬 안 · 끔 기본) ===');
const real = gather(null);
{ const L = runLab(); real.o.lab = L.o; if (!L.o) console.log('  (랩 판: ' + L.status + ' ' + L.stderr + ')'); }
if (!(real.o.on && real.o.on.has)) { console.log('  ✗ 제품에 T1642 가 없다(손잡이 없는 옛 제품) — ' + real.runs.map((r) => r.status + ':' + r.stderr.slice(0, 160)).join(' | ')); console.log('\n=== T1642: 통과 0 · 실패 1 ==='); process.exit(1); }
assert(Object.values(real.o).every((x) => x), '여섯 판이 다 돈다: ' + real.runs.map((r) => r.status + ':' + r.stderr.slice(0, 120)).join(' | '));
{ if (real.o.on.knob === true) { pass++; console.log('  ✓ 손잡이 값 1 이 읽힌다(T1617 켬 안)'); } else { fail++; console.log('  ✗ 손잡이 값 1 이 읽힌다'); } }
const redReal = evaluate(real.o);
for (const name of Object.keys(A)) { const r = redReal.find((x) => x[0] === name); if (r) { fail++; console.log('  ✗ ' + name + ' — ' + r[1]); } else { pass++; console.log('  ✓ ' + name); } }

console.log('\n⑧ 미끼 넷 — 사본이 빨강이어야 한다(바뀐 곳이 정확히 한 곳 · 어느 단언이 빨강인가)');
const judge = (bait) => {
  const g = gather(bait); g.o.lab = real.o.lab; const sites = g.runs.every((r) => /T1642_BAIT_SITES=1/.test(r.stderr));
  const red = Object.values(g.o).every((x) => x) && g.o.on.has ? evaluate(g.o).map((x) => x[0]) : ['(판 죽음: ' + g.runs.map((r) => r.status + ':' + r.stderr.slice(-200)).join(' | ') + ')'];
  const want = BAIT_NAMES[bait];
  return { sites, red, want, hit: sites && want.every((w) => red.some((n) => n.startsWith(w))) };
};
const ok = (c, msg) => { if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } };
const J1 = judge('leak'), J2 = judge('floor'), J3 = judge('ljcand'), J4 = judge('nosell');
ok(J1.hit, '미끼 (가) 끔이 샘(손잡이 없으면 켬) — 바꾼 자리 ' + (J1.sites ? 1 : '?') + ' · 빨강 ' + J1.red.length + '줄 · 포함: ' + J1.want.join(' · ') + ' · 빨강: ' + J1.red.join(' / '));
ok(J2.hit, '미끼 (나) 왕복에 floor 를 되살림 — 바꾼 자리 ' + (J2.sites ? 1 : '?') + ' · 빨강 ' + J2.red.length + '줄 · 포함: ' + J2.want.join(' · ') + ' · 빨강: ' + J2.red.join(' / '));
ok(J3.hit, '미끼 (다) 켬인데 값 후보 나무꾼 줄이 자리 문을 건너뜀 — 바꾼 자리 ' + (J3.sites ? 1 : '?') + ' · 빨강 ' + J3.red.length + '줄 · 포함: ' + J3.want.join(' · ') + ' · 빨강: ' + J3.red.join(' / '));
ok(J4.hit, '미끼 (라) 팔릴 양 항 0 — 바꾼 자리 ' + (J4.sites ? 1 : '?') + ' · 빨강 ' + J4.red.length + '줄 · 포함: ' + J4.want.join(' · ') + ' · 빨강: ' + J4.red.join(' / '));
console.log(`\n=== T1642: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
