#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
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
const BAIT_NAMES = { leak: ['⑦ 끔 = 종전 바이트(T1617 켬'], floor: ['④ 왕복 수가 정수를 넘는 자리', '④ 하루 몫 = 독립 재계산'] };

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
    out.consts = { CAP_KG: E.T1642.CAP_KG, MOVE_PX_S: E.T1642.MOVE_PX_S, PX_PER_M: E.T1642.PX_PER_M, STUMP_Y: E.T1642.STUMP_Y };
  }
  process.stdout.write(JSON.stringify(out) + '\n', () => process.exit(0));   // 큰 한 줄 — 다 쓴 뒤 끝낸다(곧바로 exit 하면 파이프에서 잘린다)
  return;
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
if (!(real.o.on && real.o.on.has)) { console.log('  ✗ 제품에 T1642 가 없다(손잡이 없는 옛 제품) — ' + real.runs.map((r) => r.status + ':' + r.stderr.slice(0, 160)).join(' | ')); console.log('\n=== T1642: 통과 0 · 실패 1 ==='); process.exit(1); }
assert(Object.values(real.o).every((x) => x), '여섯 판이 다 돈다: ' + real.runs.map((r) => r.status + ':' + r.stderr.slice(0, 120)).join(' | '));
{ if (real.o.on.knob === true) { pass++; console.log('  ✓ 손잡이 값 1 이 읽힌다(T1617 켬 안)'); } else { fail++; console.log('  ✗ 손잡이 값 1 이 읽힌다'); } }
const redReal = evaluate(real.o);
for (const name of Object.keys(A)) { const r = redReal.find((x) => x[0] === name); if (r) { fail++; console.log('  ✗ ' + name + ' — ' + r[1]); } else { pass++; console.log('  ✓ ' + name); } }

console.log('\n⑧ 미끼 둘 — 사본이 빨강이어야 한다(바뀐 곳이 정확히 한 곳 · 어느 단언이 빨강인가)');
const judge = (bait) => {
  const g = gather(bait), sites = g.runs.every((r) => /T1642_BAIT_SITES=1/.test(r.stderr));
  const red = Object.values(g.o).every((x) => x) && g.o.on.has ? evaluate(g.o).map((x) => x[0]) : ['(판 죽음: ' + g.runs.map((r) => r.status + ':' + r.stderr.slice(-200)).join(' | ') + ')'];
  const want = BAIT_NAMES[bait];
  return { sites, red, want, hit: sites && want.every((w) => red.some((n) => n.startsWith(w))) };
};
const ok = (c, msg) => { if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } };
const J1 = judge('leak'), J2 = judge('floor');
ok(J1.hit, '미끼 (가) 끔이 샘(손잡이 없으면 켬) — 바꾼 자리 ' + (J1.sites ? 1 : '?') + ' · 빨강 ' + J1.red.length + '줄 · 포함: ' + J1.want.join(' · ') + ' · 빨강: ' + J1.red.join(' / '));
ok(J2.hit, '미끼 (나) 왕복에 floor 를 되살림 — 바꾼 자리 ' + (J2.sites ? 1 : '?') + ' · 빨강 ' + J2.red.length + '줄 · 포함: ' + J2.want.join(' · ') + ' · 빨강: ' + J2.red.join(' / '));
console.log(`\n=== T1642: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
