#!/usr/bin/env node
// @regress
// @bait 8   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
if (process.env.T1842_CRAFT_WEAR == null) process.env.T1842_CRAFT_WEAR = '0';   // ★[land1116] T1842 재봉사 수 고침 켬 기본 — 켬이면 ⑪ 짧은 랩 판의 표본 세계가 달라져 '뒤로 간 마을-해 0'이 1/51(농촌18 해 1 · 단당 일손 −2 %)로 선다(끔 전제 · 켠 세계에서 ⑪ 을 다시 고르는 것은 다음 카드)
if (process.env.T1929_FAMINE_MF == null) process.env.T1929_FAMINE_MF = '0';   // ★[land1122 · PM 12-09] T1929 굶는 해 고침 켬 기본(land1121) — 켬이면 ⑪ 짧은 랩 판의 표본 세계가 달라져 '뒤로 간 마을-해'가 1/51(농촌15 해 1)이 된다. 이 하네스는 끈 세계 표본을 잰다(=0 이면 44/0 · 새 세계의 ⑪ 은 S1 회부)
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
//   ★[T1650] 나무 일 전체 = 몫 일 하나(쓸 양 몫 + 값 몫 · landBoost 뺌 · 보로노이 숲 표 · 남은 그루 상한 · 나무꾼 머릿수 0 — economy-sim `T1650` 블록 · 손잡이 `T1650_WOOD_VALUE` · T1642 켬 안):
//   ⑨ 나무 값 ↑ → 일손 ↑(이어지게 · 튐 0) ⑩ 곳간 ↑ → 일손 ↓(기울기 ≤ 1 ÷ (남은 날 × 하루 몫)) · 쓸 양 + S* 위면 0 ⑪ 숲 끝이 멀어지면 쓸 양 몫 ↑ · 값 몫 ↓(값이 바닥 · 천장에 안 붙은 띠)
//      · 랩 표 51마을 하나씩(같은 need 에 일손 ↑) · 짧은 랩 판(시드 1020 × 400날 · 나무꾼 머릿수 0) ⑫ 다 벤 뒤 남은 그루 → 0 이면 일손 → 0(이어지게 · d 는 칸 끝)
//   ⑬ 켬 = 나무꾼 머릿수 0(작은 v2 세계 200날 · 날마다) · 값 몫이 선다 ⑭ landBoost(land.wood)가 켬 하루 몫에 안 곱힌다 ⑮ T1650 블록 · v2 값 곡선도 번들 · 랩 두 벌에 같은 글자
//   ⑯ 처음 흐름 0 인 두 마을 세계 — 한쪽(숲 0)이 나무가 모자라면 다른 쪽이 첫날부터 값 몫으로 베어 판다(닭과 달걀 0) ⑰ `T1650_WOOD_VALUE` 끔 · '0' · 모르는 값 = T1642 켬 종전 글자
//   ★[T1665 나] 랩 숲이 서버와 같은 식으로 다시 자란다(서버 T341 `woodRegrowR` · `woodRegrowPerDay` 그 두 함수 · 손잡이 `T1650_WOOD_VALUE` 안):
//   ⑱ 벤 만큼 숲이 줄고 서버 식대로 되살아난다(날마다 g = 독립 재계산 r·N·(1 − N/K) · r = 4(h ÷ w̄) ÷ K · 서 있는 그루 = S0 − 벤 누계 + Σg · 서버 줄 글자)
//   ⑲ 지속 가능한 양(T341 MSY = 그날 수식 나무)으로 베면 숲 끝 거리가 멎는다(남은 그루 → K/2 · 끝 1000날 d 증가 < 처음 1000날의 5 %) ⑳ 끔(T1642 켬만) = 되살림 칸 안 적힘
//   미끼 하나 더 — (마) 다시 자람을 끈 사본(r = 0) → ⑱ · ⑲ 빨강.
//   ★[T1665 가 · 회부 ①] ㉑ 썩음 율 ↑ → 순값 S* ↓(이어지게 · 튐 0) ㉒ 썩음 0 이면 순 S* = 총 S*(같은 비트 · 순수 식 · 하루 머리 둘 다)
//   ㉓ 랩 = 서버 같은 답 — 같은 econ 칸(나무꾼 몫 `_woodOutLast` · 몫 일 `_t1642L × _t1642Per`)을 넣으면 랩 `t1665Regrow` 와 서버 줄 `woodRegrowR(vil.econ, …)` · `woodRegrowPerDay` 가 같은 r · g(= 독립 4((나무꾼 몫 + 몫 일) ÷ w̄) ÷ K)
//   미끼 둘 더 — (바) 살아남을 몫을 1 로(순값 → 총) → ㉑ 빨강 / (사) 서버 h 를 `_woodOutLast` 로 되돌림 → ㉓ · ⑱ 빨강.
//   ★[T1672 할 일 1] 랩 숲이 서버 종 시계 × k 로 다시 자란다(k = 서버 `chunk.REGROW.REGROW_K()` · 무리 장부 · 손잡이 `T1650_WOOD_VALUE` 안 · 판 k 4 · 8):
//   ㉔ 랩에서 벤 그루가 어린나무 · 큰 나무로 돌아오는 날 = 서버 `regrowStageOf('tree', 날, 종)` 가 처음 그 단계를 내는 날 = 독립 ⌈종별 햇수(`trees.stageYearsOf`) × 해 길이(`events.yearDaysOf`) ÷ k⌉ — 종마다
//   ㉕ k 를 두 배(4 → 8)로 하면 돌아오는 날이 절반(±1날 · 올림) ㉖ k 미설정 = T1665 그대로(k = 0 · 무리 장부 안 생김 · T341 이 돈다) · k > 0 이면 T341 안 돈다
//   ㉗ 어린나무 한 그루 kg = 서버 묘목 무게(`fell-work.massKg(0.45 r, 'sapling')` 독립 · 0.45 = chunk.js 글자) · 돌아온 어린나무부터 벤다 · 남은 그루 단 = 큰 나무 × Em + 어린나무 × 묘목 kg
//   미끼 하나 더 — (아) k 를 무시한 사본(경과 날 ÷ k — 종 시계 × 1) → ㉔ · ㉕ 빨강.
//   미끼 둘 더 — (다) 켬인데 값 후보(`_ratCandsOf` 나무꾼 줄)가 자리 문을 건너뛰어 다시 나무꾼을 고르는 사본 → ⑬ 빨강 / (라) 값 몫 대신 나간 흐름 평균으로 되돌린 사본 → ⑨ · ⑯ 빨강.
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
BAITS.flowback = { file: ECON_REL, from: 'Sstar = D ? t1665NetTarget(pf, alt / per, PF.hi, R.need, D[0], D[1], ((v._consEMA && v._consEMA.wood) || 0) + (v._t1665ExpEMA || 0)) : t1650Target(pf, alt / per, PF.hi);', to: 'Sstar = Math.max(0, v._t1650Flow || 0) * R.days;' };   // ★[T1650 덧붙임 (라)] 값 몫 대신 나간 흐름 평균(옛 T1650 — 흐름을 적는 자리가 없으니 0 에 갇힌다)
BAITS.noregrow = { file: ECON_REL, from: 'const r = woodRegrowR(v, e.S0, wBar);', to: 'const r = 0;' };   // ★[T1665 (마)] 랩 숲 다시 자람을 끔
BAITS.gross = { file: ECON_REL, from: 'return Math.exp(I / fl);', to: 'return 1;' };   // ★[T1665 가 (바)] 살아남을 몫 = 1(순값 → 총 S*)
BAITS.ignorek = { file: ECON_REL, from: "const c = Q.st[Q.si], g = C.regrowStageOf('tree', day - c[0], sp);", to: "const c = Q.st[Q.si], g = C.regrowStageOf('tree', (day - c[0]) / t1672K(), sp);" };   // ★[T1672 (아)] k 무시(그루터기 끝이 k 1 날)
BAITS.woodout = { file: ECON_REL, from: 'const day = T1650_WOOD_VALUE ? t1665CutH(v) : ', to: 'const day = ' };   // ★[T1665 회부 ① (사)] 서버 h 를 `_woodOutLast` 로 되돌림(켬 = 나무꾼 0 → r = 0)
const BAIT_NAMES = { ignorek: ['㉔ 랩에서 벤 그루가 돌아오는 날 = 서버', '㉕ k 를 두 배로 하면 돌아오는 날이 절반'], gross: ['㉑ 썩음 율 ↑ → 순값 S* ↓'], woodout: ['㉓ 랩 = 서버 같은 답', '⑱ 벤 만큼 숲이 줄고 서버 식대로'], noregrow: ['⑱ 벤 만큼 숲이 줄고 서버 식대로', '⑲ 지속 가능한 양으로 베면 숲 끝 거리가 멎는다'], ljcand: ['⑬ 켬 = 나무꾼 머릿수 0'], flowback: ['⑨ 나무 값 ↑ → 일손 ↑', '⑯ 처음 흐름 0 인 두 마을'], leak: ['⑦ 끔 = 종전 바이트(T1617 켬'], floor: ['④ 왕복 수가 정수를 넘는 자리', '④ 하루 몫 = 독립 재계산'] };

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
  const out = { knob: !!E.T1642_WOOD_SHARE, knob50: !!E.T1650_WOOD_VALUE, has: typeof E.t1642H === 'function' };
  // 끔 바이트 — 작은 v2 세계 60날(시드 고정) · 곳간 · 직업 · 사람
  {
    const V2 = require('../sim/economy-sim-v2');
    if (E.setSeed) E.setSeed(42);
    const w = V2.createWorldV2({ seed: 42, villageCount: 4, namePool: ['가', '나', '다', '라'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
    for (let d = 0; d < 60; d++) V2.tickWorldV2(w);
    out.twin = JSON.stringify(w.villages.map((v) => [v.npcs.length, v.storage, v.counts, v.housing]));
  }
  if (out.knob50 && out.has && E.t1650Plan) {   // ★[T1650 ⑬] 켬 · 작은 v2 세계 200날 — 날마다 나무꾼 머릿수 · 값 몫
    const V2 = require('../sim/economy-sim-v2');
    if (E.setSeed) E.setSeed(42);
    const w = V2.createWorldV2({ seed: 42, villageCount: 4, namePool: ['가', '나', '다', '라'], infoRange: 5000, raidPer100: 0.005, picker: 'rational' });
    const lj0 = w.villages.reduce((a, v) => a + ((v.counts && v.counts.lumberjack) || 0), 0);
    let ljMax = 0, ljDays = 0, sDays = 0;
    for (let d = 0; d < 200; d++) { V2.tickWorldV2(w); const n = w.villages.reduce((a, v) => a + ((v.counts && v.counts.lumberjack) || 0) + v.npcs.filter((k) => k.currentJob === 'lumberjack').length, 0); ljMax = Math.max(ljMax, n); if (n) ljDays++; if (w.villages.some((v) => v._t1650S > 0)) sDays++; }
    out.t1650World = { lj0, ljMax, ljDays, sDays, moved: w.villages.reduce((a, v) => a + (v._t1650Moved || 0), 0), L: w.villages.map((v) => v._t1642L) };
  }
  if (out.knob50 && out.has && E.t1650Plan) {   // ★[T1650 ⑯] 처음 흐름 0 인 두 마을 — 가 = 숲 0(벨 그루 없음) · 나 = 숲 가까움 · 교역 길 하나
    const V2 = require('../sim/economy-sim-v2');
    if (E.setSeed) E.setSeed(7);
    const w = V2.createWorldV2({ seed: 7, villageCount: 2, namePool: ['가', '나'], infoRange: 5000, raidPer100: 0, picker: 'rational' });
    const [A, B] = w.villages; A._t1642Stand = { d: [], rMax: 300 }; B._t1642Stand = { d: new Array(20000).fill(60), rMax: 300 }; A.storage.wood = 0; B.storage.wood = 0;   // 두 곳간 0 · 흐름 0 에서 시작
    const legs = { AB: 0, BA: 0, n: 0 }, prev = w.onTradeLeg;
    w.onTradeLeg = function (e) { const add = (r, u) => { if (r !== 'wood' || !(u > 0)) return; legs.n++; if (e.from === B.name && e.to === A.name) legs.BA += u; else legs.AB += u; }; add(e.res, e.units); add(e.second, e.secondUnits); return prev ? prev.apply(this, arguments) : undefined; };
    const days = []; let first = null;
    for (let d = 0; d < 300; d++) {
      const sB = (B.storage && B.storage.wood) || 0;
      V2.tickWorldV2(w);
      const R = B._t1642NeedLast, use = R ? Math.max(0, R.need - sB) / R.days / (B._t1642Per || 1) : 0;
      if (first == null && B._t1650S > 0 && B._t1642L > use + 1e-12) first = d;
      if (d % 10 === 0) days.push({ d, AS: A._t1650Stand, BS: B._t1650S, BL: B._t1642L, use, Aw: (A.storage && A.storage.wood) || 0, Bw: (B.storage && B.storage.wood) || 0 });
    }
    out.twoVil = { legs, first, days, AL: A._t1642L };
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
    if (E.t1650Plan && out.knob50) {   // ★[T1650 ⑨ ~ ⑫ · ⑭]
      // 값 몫 판 — 값표 꼴 곡선(기준 1.67 × k · 탄력 0.9 · 목표 T · 웃돈 상한 631 · 바닥 0.01 · 재고 바닥 0.1 — v2 나무 칸과 같은 꼴) · 피커 값표(모든 칸 100)
      const curve = (k, T) => ({ at: (S) => 1.67 * k * Math.max(0.01, Math.min(631, Math.pow(T / Math.max(0.1, S), 0.9))), hi: T * Math.pow(0.01, -1 / 0.9) });
      const P100 = new Proxy({}, { get: () => 100 });
      const planV = (N, s, d0, k, T, land, dec) => { const v = mk(N, s, A0, d0); if (land != null) v.land.wood = land; v._t1642Stand.d = new Array(1e5).fill(d0); if (dec) { v._t1665Dec = [dec[0], dec[1]]; v._consEMA = { wood: dec[2] }; }   // 그루 넉넉(남은 그루 상한이 안 무는 판 — ⑫ 가 따로 본다)
        v._world = { day: 10, villages: [v], picker: 'rational', priceFn: () => P100, t1650PriceFn: () => curve(k, T) }; v.tradeStats = { caravansSent: 0, caravansRaided: 0, cargoSent: 0, foodImported: 0 }; E.t1642Plan(v, 10);
        return { L: v._t1642L, per: v._t1642Per, need: v._t1642NeedLast.need, days: v._t1642NeedLast.days, S: v._t1650S, alt: v._t1650Alt }; };
      const v0 = planV(100, 0, 100, 1, 400);
      out.v0 = v0;
      out.priceSweep = []; for (let i = 0; i <= 400; i++) { const k = 0.2 * Math.pow(25, i / 400); out.priceSweep.push([k, planV(100, v0.need * 0.5, 100, k, 400).L]); }
      out.storeV = []; { const top = (v0.need + v0.S) * 1.2; for (let i = 0; i <= 400; i++) { const s = top * i / 400; out.storeV.push([s, planV(100, s, 100, 1, 400).L]); } }
      out.distV = []; for (let d = 20; d <= 400; d += 2) { const r = planV(100, 0, d, 1, 400); out.distV.push([d, r.L, r.need / r.days / r.per, r.S, r.per, r.alt]); }
      const planF = (N, s, d0, land) => { const v = mk(N, s, A0, d0); if (land != null) v.land.wood = land; E.t1642Plan(v, 10); return { L: v._t1642L, per: v._t1642Per, need: v._t1642NeedLast.need, days: v._t1642NeedLast.days }; };
      out.landB = [0.45, 1, 2.5].map((x) => planF(20, 0, 100, x));
      if (E.t1665NetTarget) {   // ★[T1665 가 ㉑ ㉒] 순값 S* — 같은 값 곡선(k 1 · T 400) · y 2 · need 100 · th 400 · 흐름 5 · 기본 율 0 다음 1e-6 → 0.1(로그 400 걸음 · 기본 0.0003 이 그 안)
        const cv = curve(1, 400), pf = (S) => Math.max(0.05, Math.min(200, cv.at(S) || 1));
        out.net = { gross: E.t1650Target(pf, 2, cv.hi), rot0: E.t1665NetTarget(pf, 2, cv.hi, 100, 400, 0, 5), sweep: [] };
        for (let i = -1; i <= 400; i++) { const b = i < 0 ? 0 : 1e-6 * Math.pow(1e5, i / 400); out.net.sweep.push([b, E.t1665NetTarget(pf, 2, cv.hi, 100, 400, b, 5)]); }
        out.net.planG = planV(100, 0, 100, 1, 400).S; out.net.plan0 = planV(100, 0, 100, 1, 400, null, [400, 0, 5]).S; out.net.planR = planV(100, 0, 100, 1, 400, null, [400, 0.0003, 5]).S;
      }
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
    {   // ★[T1665 ⑱ ~ ⑳] 랩 숲 다시 자람 — 표 마을 셋 · 날마다 그루 S0/2000 씩 6000날(켬) · 끔은 100날 벤 뒤 칸이 안 적히는가
      const Tb = E.t1642Table(), Tr = E.t1617Trees(), names = Object.keys((Tb && Tb.villages) || {}).filter((n) => Tb.villages[n].S0 > 200).slice(0, 3);
      if (out.knob50) out.regrow = names.map((name) => {
        const e = Tb.villages[name], v = { name }, hU = (e.S0 / 2000) * Tr.Em / Tr.U, rows = [];
        for (let d = 0; d < 6000; d++) { const N0 = E.t1665Standing(v); v._t1642L = 1; v._t1642Per = hU; E.t1642CutDay(v, hU); rows.push([d, N0, v._t1665G, E.t1642Dist(v, 1), v._t1642CutCum, v._t1665Back, E.t1650StandUnits(v) * Tr.U / Tr.Em]); }
        return { name, S0: e.S0, wBar: Tr.Em / Tr.U, hU, rows };
      });
      else if (names.length && out.knob) { const v = { name: names[0] }; for (let d = 0; d < 100; d++) { v._t1642L = 1; v._t1642Per = 1; E.t1642CutDay(v, 1); } out.regrowOff = { back: v._t1665Back === undefined ? 'none' : v._t1665Back, g: v._t1665G === undefined ? 'none' : v._t1665G, has: typeof E.t1665Regrow }; }
    }
    if (out.knob50 && E.t1665Regrow) {   // ★[T1665 회부 ① ㉓] 랩 = 서버 — 같은 econ 칸을 둘에 넣는다(나무꾼 몫 · 몫 일 L · 하루 몫)
      const Tb = E.t1642Table(), Tr = E.t1617Trees(), name = Object.keys((Tb && Tb.villages) || {}).find((n) => Tb.villages[n].S0 > 200);
      if (name) { const e = Tb.villages[name], wBar = Tr.Em / Tr.U, N0 = Math.round(e.S0 * 0.6);
        out.labSrv = [[0, 1, 37], [2.5, 0, 0], [1.2, 0.7, 40]].map(([wol, L, per]) => {
          const v = { name, _woodOutLast: wol, _t1642L: L, _t1642Per: per, _t1642CutCum: e.S0 - N0 }, labG = E.t1665Regrow(v, N0), labR = v._t1665R;
          const srvR = E.woodRegrowR(v, e.S0, wBar), srvG = E.woodRegrowPerDay(N0, e.S0, srvR);   // 서버 줄 `woodRegrowR(vil.econ, _S.K, _S.wBar)` · `woodRegrowPerDay(_S.N, _S.K, _r)` — 같은 econ 칸
          return { wol, L, per, S0: e.S0, N0, wBar, labR, labG, srvR, srvG };
        }); }
    }
    {   // ★[T1672 ㉔ ~ ㉗] 종 시계 × k — 표 마을 하나 · 0날에 10그루 · 날마다 단계 · 서버 함수로 종마다 그 날을 같이 센다
      const Tb = E.t1642Table(), Tr = E.t1617Trees(), name = Object.keys((Tb && Tb.villages) || {}).find((n) => Tb.villages[n].S0 > 200);
      const K = E.t1672K ? E.t1672K() : null;
      out.t1672 = { K, has: typeof E.t1672Advance };
      if (name && K > 0) {
        const C = require('../server/chunk'), v = { name }, Em = Tr.Em;
        E.t1642CutDay(v, 10 * Em / Tr.U, 0);
        const L = v._t1672, lab = {}, stump0 = L.stump;
        for (let d = 1; d < 8000; d++) { E.t1672Advance(v, d); for (const s of L.keys) { const Q = L.q[s], x = lab[s] || (lab[s] = [null, null]); if (x[0] == null && Q.sa.length > 0) x[0] = d; if (x[1] == null && Q.ai > 0) x[1] = d; } }
        const srv = {}; for (const s of L.keys) { let a = null, b = null; for (let d = 0; d < 80000; d++) { const g = C.regrowStageOf('tree', d, s === '_' ? null : s); if (a == null && g !== 'stump') a = d; if (g === 'mature') { b = d; break; } } srv[s] = [a, b]; }
        out.t1672.ret = { name, keys: L.keys, lab, srv, stump0, sh: L.sh };
        // ㉗ 어린나무부터 벤다 — 새 마을 · 0날 S0/4 그루 · 첫 종이 어린나무로 선 날(서버 날)에 그 어린나무 kg 의 반을 베어 본다
        const v2 = { name }, e = Tb.villages[name]; E.t1642CutDay(v2, (e.S0 / 4) * Em / Tr.U, 0);
        const day = Math.min(...L.keys.map((s) => srv[s][0]));
        {
          E.t1672Advance(v2, day); const L2 = v2._t1672, sap0 = L2.sap, stump0b = L2.stump, unitsStand = E.t1650StandUnits(v2), N0 = E.t1665Standing(v2);
          const cutKg = sap0 * E.t1672SapKg() / 2, trees = E.t1672Cut(v2, day, cutKg);
          out.t1672.sap = { day, sap0, stump0: stump0b, unitsStand, N0, cutKg, trees, sap1: L2.sap, stump1: L2.stump, EmS: E.t1672SapKg(), Em, U: Tr.U, S0: e.S0, SAP_R: E.T1672.SAP_R };
        }
        const v3 = { name }; for (let d = 0; d < 100; d++) { v3._t1642L = 1; v3._t1642Per = 1; E.t1642CutDay(v3, 1, d); }
        out.t1672.t341 = { g: v3._t1665G === undefined ? 'none' : v3._t1665G, back: v3._t1665Back === undefined ? 'none' : v3._t1665Back, led: !!v3._t1672 };
      } else if (name && out.knob50) {
        const v3 = { name }; for (let d = 0; d < 100; d++) { v3._t1642L = 1; v3._t1642Per = 1; E.t1642CutDay(v3, 1, d); }
        out.t1672.t341 = { g: v3._t1665G === undefined ? 'none' : v3._t1665G, back: v3._t1665Back === undefined ? 'none' : v3._t1665Back, led: !!v3._t1672 };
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
  const env = Object.assign({}, process.env, { T1617_WOOD_DAY: '2', T1642_WOOD_SHARE: '1', T1650_WOOD_VALUE: '1', T1725_WOOD_NEED: '0' }); delete env.T1642_BAIT;   // ★[T2203] 자급 나무 고침(T1725 미설정 = 켬) 앞 세계에 못 박음
  const r = spawnSync(process.execPath, [__filename, '--lab'], { env, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 1200000, stdio: ['ignore', 'ignore', 'pipe', 'pipe'] });
  let o = null; try { o = JSON.parse(String(r.output[3] || '').trim()); } catch (e) { o = null; }
  return { o, stderr: String(r.stderr || '').slice(-300), status: r.status };
}

// ───────────────────────────────── 어미 ─────────────────────────────────
function run(t1617, t1642, bait, t1650, k) {
  const env = Object.assign({}, process.env);
  delete env.T1617_WOOD_DAY; delete env.T1642_WOOD_SHARE; delete env.T1642_BAIT; delete env.T1650_WOOD_VALUE;
  delete env.T1107_REGROW_K; delete env.T1135_REGROW_K; delete env.T1135_FUEL_EQ;   // ★[T1672] 서버 k 손잡이 셋(`REGROW.REGROW_K`)은 판마다 정한다
  env.T1725_WOOD_NEED = '0';   // ★[T2203] 자급 나무 고침 앞 세계(⑪ · ⑯ 은 그 세계의 단언)
  if (k !== undefined) env.T1107_REGROW_K = k;
  if (t1650 !== undefined) env.T1650_WOOD_VALUE = t1650;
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
  '⑨ 나무 값 ↑ → 일손 ↑(이어지게 · 튐 0)': (o) => {
    const F = o.v50.priceSweep; assert(F && F.length > 2, '판 없음'); let up = 0, mx = 0;
    for (let i = 1; i < F.length; i++) { const dL = F[i][1] - F[i - 1][1]; assert(dL >= -1e-12, `${i} 줄었다 ${F[i - 1][1]} → ${F[i][1]}`); if (dL > 1e-12) up++; mx = Math.max(mx, dL); }
    const span = F[F.length - 1][1] - F[0][1]; assert(span > 0, '값이 오르면 일손이 는다'); assert(up > 200, `값을 따라 는 걸음 ${up}/400`);
    assert(mx < 0.05 * span, `값 한 걸음(×${Math.pow(25, 1 / 400).toFixed(4)})에 일손 튐 ${mx} · 폭 ${span}`);
  },
  '⑩ 곳간 ↑ → 일손 ↓(기울기 ≤ 1 ÷ (남은 날 × 하루 몫)) · 쓸 양 + S* 위면 0': (o) => {
    const S = o.v50.storeV, b = o.v50.v0, slope = 1 / (b.days * b.per); assert(b.S > 0, `S* ${b.S}`);
    for (let i = 1; i < S.length; i++) { const dS = S[i][0] - S[i - 1][0], dL = S[i - 1][1] - S[i][1]; assert(dL >= -1e-12, `${i} 늘었다`); assert(dL <= slope * dS * (1 + 1e-9) + 1e-12, `${i} 튐 ${dL} > ${slope * dS}`); }
    assert(S[0][1] > 0 && S[S.length - 1][1] === 0, `끝 둘 ${S[0][1]} · ${S[S.length - 1][1]}`);
    const knee = S.find((x) => x[1] === 0); assert(knee && Math.abs(knee[0] - (b.need + b.S)) <= (S[1][0] - S[0][0]) * 1.0001, `0 이 되는 곳간 ${knee && knee[0]} = 쓸 양 + S* ${b.need + b.S}`);
  },
  '⑪ 숲 끝이 멀어지면 쓸 양 몫 ↑ · 값 몫 ↓(값이 바닥 · 천장에 안 붙은 띠)': (o) => {
    const D = o.v50.distV; let n = 0;
    for (let i = 1; i < D.length; i++) {
      const [d0, L0, u0, S0] = D[i - 1], [d1, L1, u1, S1] = D[i]; void d0; void d1;
      assert(u1 > u0, `쓸 양 몫 ${u0} → ${u1}`);
      if (!(S0 > 0 && S1 > 0 && S0 < 400 * Math.pow(100, 1 / 0.9) && S1 < 400 * Math.pow(100, 1 / 0.9))) continue;   // 띠 안(S* 가 0 · hi 에 안 붙음)
      n++; assert((L1 - u1) < (L0 - u0), `값 몫 ${L0 - u0} → ${L1 - u1}(d ${D[i][0]})`);
    }
    assert(n > 100, `띠 안 걸음 ${n}`);
  },
  '⑪ 숲 끝이 멀어지면 같은 need 에 일손 ↑ — 랩 51마을 하나씩(단위)': (o) => {
    const V = o.v50.vil; const names = Object.keys(V); assert(names.length >= 51, `마을 ${names.length}`); let pairs = 0;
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
    for (const [n, R] of Object.entries(o.v50.vilFine)) {
      const last = R[R.length - 1]; assert.strictEqual(last[2], 0, `${n} 다 벤 뒤 L ${last[2]}`); assert.strictEqual(last[3], 0, `${n} 남은 그루`);
      const mx = Math.max(...R.map((r) => r[2])); assert(mx > 0, `${n} 일손 0 뿐`);
      for (let i = 1; i < R.length; i++) assert(Math.abs(R[i][2] - R[i - 1][2]) <= 0.05 * mx, `${n} ${i} 튐 ${R[i - 1][2]} → ${R[i][2]}(최대 ${mx})`);
      const C = o.v50.vil[n]; assert(C[C.length - 1][1] > C[0][1], `${n} 숲 끝이 칸 끝까지 간다`);
    }
  },
  '⑬ 켬 = 나무꾼 머릿수 0(작은 v2 세계 200날 · 날마다) · 값 몫이 선다': (o) => {
    const t = o.v50.t1650World; assert(t, '판 없음'); assert.strictEqual(t.ljMax, 0, `나무꾼 ${t.ljMax}명 · ${t.ljDays}날`); assert(t.sDays > 100, `값 몫 S* > 0 인 날 ${t.sDays}/200`);
  },
  '⑭ landBoost(land.wood)가 켬 하루 몫 · 일손에 안 곱힌다': (o) => {
    const B = o.v50.landB; for (const b of B) { assert(close(b.per, B[0].per, 1e-12), `per ${b.per}`); assert(close(b.L, B[0].L, 1e-12), `L ${b.L}`); }
  },
  '⑮ T1650 블록 · v2 값 곡선도 번들 · 랩 두 벌에 같은 글자': (o, P) => {
    const a = P.econSrc.indexOf('// ★★[T1650'), e = P.econSrc.indexOf('}\n', P.econSrc.indexOf('function t1650Unjob')) + 2;
    assert(a > 0 && e > a, '블록 표지'); const block = P.econSrc.slice(a, e);
    const V2S = fs.readFileSync(path.join(ROOT, 'sim/economy-sim-v2.js'), 'utf8'), fa = V2S.indexOf('function t1650PriceFn'), fb = V2S.indexOf('}\n', fa) + 2, fn = V2S.slice(fa, fb);
    const v2 = V2S.split('\n').filter((l) => l.includes('world.t1650PriceFn = t1650PriceFn'));
    assert(fa > 0, 'v2 값 곡선'); assert.strictEqual(v2.length, 2, `값 곡선 다는 자리 ${v2.length}`);
    assert.strictEqual(V2S.split('\n').filter((l) => /t1650Flow/.test(l)).length, 0, '옛 흐름 자리 0');
    for (const [n, src] of Object.entries(P.copies)) { assert(src.indexOf(block) >= 0, `${n} 에 T1650 블록`); assert(src.indexOf(fn) >= 0, `${n} 에 v2 값 곡선`); for (const l of v2) assert(src.indexOf(l) >= 0, `${n} 에 다는 줄`); }
  },
  '⑯ 처음 흐름 0 인 두 마을 — 숲 0 인 쪽이 모자라면 다른 쪽이 첫날부터 값 몫으로 베어 판다(닭과 달걀 0)': (o) => {
    const t = o.v50.twoVil; assert(t, '판 없음');
    assert(t.first === 0, `값 몫이 선 첫날 ${t.first}`);
    assert(t.days.every((x) => x.AS === 0), '가 = 남은 그루 0'); assert.strictEqual(t.AL, 0, '가 는 못 벤다');
    assert(t.legs.BA > 0, `나 → 가 나무 ${t.legs.BA}(가 → 나 ${t.legs.AB} · 건 ${t.legs.n})`);
    assert(t.days.filter((x) => x.BS > 0).length >= t.days.length * 0.9, '나 의 값 몫 S* 가 판 내내 선다');
  },
  '⑰ `T1650_WOOD_VALUE` 끔 · \'0\' · 모르는 값 = T1642 켬 종전 글자 · T1642 끔이면 켜도 안 읽힌다': (o) => {
    assert.strictEqual(o.v50.knob50, true); assert.strictEqual(o.on.knob50, false); assert.strictEqual(o.v50zero.knob50, false); assert.strictEqual(o.v50junk.knob50, false); assert.strictEqual(o.v50no42.knob50, false);
    assert.strictEqual(o.v50zero.twin, o.on.twin, "'0'"); assert.strictEqual(o.v50junk.twin, o.on.twin, "'yes'"); assert.strictEqual(o.v50no42.twin, o.a1.twin, 'T1642 끔');
    assert.notStrictEqual(o.v50.twin, o.on.twin, '켬은 달라야 한다');
  },
  '⑱ 벤 만큼 숲이 줄고 서버 식대로 되살아난다(g = r·N·(1 − N/K) · r = 4(h ÷ w̄) ÷ K 독립 재계산 · 서버 줄 글자)': (o, P) => {
    const SV = fs.readFileSync(path.join(ROOT, 'server/villages.js'), 'utf8');
    for (const t of ['_lifeEcon().woodRegrowR(vil.econ, _S.K | 0, _S.wBar || 0)', '_lifeEcon().woodRegrowPerDay(_S.N | 0, _S.K | 0, _r)', 'const key = vil._t341Cut.shift();']) assert(SV.indexOf(t) >= 0, `서버 줄이 바뀌었다: ${t}`);
    const fa = P.econSrc.indexOf('function t1665Regrow'), body = P.econSrc.slice(fa, P.econSrc.indexOf('\n}\n', fa));
    assert(fa > 0 && /woodRegrowR\(/.test(body) && /woodRegrowPerDay\(/.test(body), '랩이 서버의 두 함수를 부른다');
    assert(o.v50.regrow && o.v50.regrow.length === 3, '판 없음');
    for (const R of o.v50.regrow) {
      const K = R.S0, r = 4 * (R.hU / R.wBar) / K; let sumG = 0, n = 0;
      for (const [d, N0, g, , cut, back, stand] of R.rows) {
        let G = N0 > 0 && N0 < K ? r * N0 * (1 - N0 / K) : 0; if (N0 + G > K) G = K - N0; G = Math.min(G, Math.max(0, cut - (back - g)));
        assert(close(g, G, 1e-9), `${R.name} ${d}날 g ${g} ↔ 독립 ${G}`); sumG += g; n++;
        assert(close(stand, Math.max(0, K - cut + back), 1e-9), `${R.name} ${d}날 서 있는 그루 ${stand} ↔ S0 − 벤 + Σg ${K - cut + back}`);
      }
      const last = R.rows[R.rows.length - 1];
      assert(close(last[5], sumG, 1e-9) && sumG > 0.3 * K, `${R.name} 되살린 그루 ${sumG}`);
      assert(R.rows[999][6] < K * 0.9, `${R.name} 벤 만큼 준다(${R.rows[999][6]} / ${K})`);
    }
  },
  '⑲ 지속 가능한 양으로 베면 숲 끝 거리가 멎는다(남은 그루 → K/2 · 끝 1000날 d 증가 < 처음 1000날의 5 %)': (o) => {
    for (const R of o.v50.regrow) {
      const d = (i) => R.rows[i][3], first = d(999) - d(0), late = d(5999) - d(4999), end = R.rows[5999][6];
      assert(first > 0, `${R.name} 처음엔 멀어진다`); assert(late >= 0 && late < 0.05 * first, `${R.name} 끝 1000날 d +${late} ↔ 처음 +${first}`);
      assert(end > 0.49 * R.S0 && end < 0.6 * R.S0, `${R.name} 남은 그루 ${end} / ${R.S0}(→ K/2)`);
    }
  },
  '⑳ 끔(T1642 켬 · T1650 끔) = 되살림 칸 안 적힘': (o) => {
    assert(o.on.regrowOff, '끔 판 없음'); assert.strictEqual(o.on.regrowOff.back, 'none'); assert.strictEqual(o.on.regrowOff.g, 'none'); assert(!o.v50.regrowOff, '켬엔 끔 판 아님');
  },
  '㉑ 썩음 율 ↑ → 순값 S* ↓(이어지게 · 튐 0 · 기본 율 0 · 1e-6 → 0.1 로그 걸음)': (o) => {
    const N = o.v50.net; assert(N, '판 없음'); const W = N.sweep, top = W[0][1];
    for (let i = 1; i < W.length; i++) { assert(W[i][1] <= W[i - 1][1] + 1e-9 * top, `${W[i][0]} 에서 오른다 ${W[i - 1][1]} → ${W[i][1]}`); assert(W[i - 1][1] - W[i][1] <= 0.02 * top, `${W[i][0]} 튐 ${W[i - 1][1]} → ${W[i][1]}`); }
    assert(W[W.length - 1][1] < 0.2 * top, `끝 S* ${W[W.length - 1][1]} ↔ 처음 ${top}`); assert(N.planR < N.planG, `하루 머리 — 기본 율에서 순 ${N.planR} < 총 ${N.planG}`);
  },
  '㉒ 썩음 0 이면 순 S* = 총 S*(같은 비트 · 순수 식 · 하루 머리)': (o) => {
    const N = o.v50.net; assert(N, '판 없음'); assert(N.gross > 0, `총 S* ${N.gross}`);
    assert.strictEqual(N.rot0, N.gross); assert.strictEqual(N.sweep[0][1], N.gross); assert.strictEqual(N.plan0, N.planG);
  },
  '㉓ 랩 = 서버 같은 답(같은 econ 칸 → 같은 r · g = 독립 4((나무꾼 몫 + 몫 일) ÷ w̄) ÷ K)': (o) => {
    const L = o.v50.labSrv; assert(L && L.length === 3, '판 없음');
    for (const x of L) {
      assert.strictEqual(x.labR, x.srvR, `r 랩 ${x.labR} ↔ 서버 ${x.srvR}`); assert.strictEqual(x.labG, x.srvG, `g 랩 ${x.labG} ↔ 서버 ${x.srvG}`);
      const r = 4 * ((x.wol + x.L * x.per) / x.wBar) / x.S0; assert(close(x.srvR, r, 1e-12), `r ${x.srvR} ↔ 독립 ${r}(나무꾼 ${x.wol} · 몫 일 ${x.L} × ${x.per})`);
      assert(close(x.srvG, r * x.N0 * (1 - x.N0 / x.S0), 1e-12), `g ${x.srvG}`);
    }
    assert(L[0].srvR > 0, '나무꾼 0 · 몫 일만 벤 날도 다시 자란다');
  },
  '㉔ 랩에서 벤 그루가 돌아오는 날 = 서버 `regrowStageOf` × k 의 날(종마다 · 어린나무 · 큰 나무 · 독립 ⌈햇수 × 해 ÷ k⌉)': (o) => {
    const Tr = require(path.join(ROOT, 'server', 'trees')), Ev = require(path.join(ROOT, 'server', 'events')), CH = require(path.join(ROOT, 'server', 'chunk')), Y = Ev.yearDaysOf();
    for (const [run, k] of [['k4', 4], ['k8', 8]]) {
      const t = o[run].t1672; assert.strictEqual(t.K, k, run + ' 랩 k = 서버 REGROW_K'); const R = t.ret; assert(R && R.keys.length >= 1, run + ' 장부');
      assert(close(R.stump0, 10, 1e-9), run + ' 0날 벤 그루 10 = 그루터기 ' + R.stump0);
      for (const s of R.keys) {
        const g = Tr.stageYearsOf(s, CH.REGROW.TREE_STUMP_Y(), CH.REGROW.TREE_FULL_Y()), want = [Math.ceil(g[0] * Y / k - 1e-9), Math.ceil(g[1] * Y / k - 1e-9)];
        assert.deepStrictEqual(R.lab[s], R.srv[s], run + ' ' + s + ' 랩 ' + R.lab[s] + ' = 서버 ' + R.srv[s]);
        assert.deepStrictEqual(R.srv[s], want, run + ' ' + s + ' 서버 ' + R.srv[s] + ' = 독립 ' + want + '(햇수 ' + g + ' · 해 ' + Y + ')');
      }
    }
  },
  '㉕ k 를 두 배로 하면 돌아오는 날이 절반(4 → 8 · ±1날)': (o) => {
    const a = o.k4.t1672.ret, b = o.k8.t1672.ret;
    for (const s of a.keys) for (const i of [0, 1]) { const d4 = a.lab[s][i], d8 = b.lab[s][i]; assert(d4 > 2 && Math.abs(d8 - d4 / 2) <= 1, s + ' ' + ['어린나무', '큰 나무'][i] + ' k4 ' + d4 + ' · k8 ' + d8); }
  },
  '㉖ k 미설정 = T1665 그대로(k 0 · 장부 없음 · T341 돈다) · k > 0 = T341 안 돈다': (o) => {
    for (const run of ['v50', 'v50no42']) { const t = o[run].t1672; if (!t) continue; assert.strictEqual(t.K, 0, run + ' k 0'); if (t.t341) { assert(!t.t341.led, run + ' 장부 없음'); assert(t.t341.g !== 'none', run + ' T341 g 적힘'); } }
    assert(o.v50.t1672 && o.v50.t1672.t341, 'v50 표 마을 판');
    for (const run of ['k4', 'k8']) { const t = o[run].t1672.t341; assert(t.led && t.g === 'none' && t.back === 'none', run + ' T341 안 돎 · 장부 ' + JSON.stringify(t)); }
    for (const run of ['on', 'a1', 'off']) assert(!(o[run] && o[run].t1672 && o[run].t1672.K > 0), run + ' 켬 밖 k 0');
  },
  '㉗ 어린나무 kg = 서버 묘목 무게 · 돌아온 어린나무부터 벤다 · 남은 그루 단 = 큰 나무 Em + 어린나무 묘목 kg': (o) => {
    const csrc = fs.readFileSync(path.join(ROOT, 'server', 'chunk.js'), 'utf8');
    for (const run of ['k4', 'k8']) {
      const x = o[run].t1672.sap; assert(x, run + ' 어린나무 판');
      assert(csrc.includes("else if (outType === 'sapling') { entity.r *= " + x.SAP_R + ';'), 'SAP_R 사본 ' + x.SAP_R + ' = chunk.js 글자');
      let sm = 0, n = 0; for (let r = 4; r <= 20; r++) { sm += FW.massKg(r * 0.45, 'sapling', 1, x.U); n++; }
      assert(close(x.EmS, sm / n, 1e-12) && x.EmS < x.Em, run + ' 묘목 kg ' + x.EmS + ' = 독립 ' + sm / n);
      assert(x.sap0 > 0 && close(x.sap0 + x.stump0, x.S0 / 4, 1e-9), run + ' 그 날 어린나무 ' + x.sap0 + ' + 그루터기 ' + x.stump0 + ' = 벤 그루');
      assert(close(x.N0, x.S0 - x.stump0, 1e-9), run + ' 어린나무도 선 그루(서버 _T325_TYPES)');
      assert(close(x.unitsStand, ((x.S0 - x.stump0 - x.sap0) * x.Em + x.sap0 * x.EmS) / x.U, 1e-9), run + ' 남은 그루 단');
      assert(close(x.trees, x.sap0 / 2, 1e-9) && close(x.sap1, x.sap0 / 2, 1e-9) && close(x.stump1, x.stump0 + x.sap0 / 2, 1e-9), run + ' 반 kg = 어린나무 반 그루 ' + x.trees + ' · ' + x.sap1);
    }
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
  const R = { on: run('1', '1', bait), a1: run('1', undefined, bait), a1zero: run('1', '0', bait), a1junk: run('1', 'yes', bait), off: run(undefined, undefined, bait), offOn: run(undefined, '1', bait),
    v50: run('1', '1', bait, '1'), v50zero: run('1', '1', bait, '0'), v50junk: run('1', '1', bait, 'yes'), v50no42: run('1', undefined, bait, '1'),
    k4: run('1', '1', bait, '1', '4'), k8: run('1', '1', bait, '1', '8') };
  const o = {}; for (const k in R) o[k] = R[k].o; return { runs: Object.values(R), o };
}
function evaluate(o) { const red = []; for (const [name, fn] of Object.entries(A)) { try { fn(o, P); } catch (e) { red.push([name, e && e.message]); } } return red; }

console.log('=== T1642 나무 몫 일 · 하루 몫 H(d)(손잡이 `T1642_WOOD_SHARE` · T1617 켬 안 · 끔 기본) ===');
const real = gather(null);
{ const L = runLab(); real.o.lab = L.o; if (!L.o) console.log('  (랩 판: ' + L.status + ' ' + L.stderr + ')'); }
if (!(real.o.on && real.o.on.has)) { console.log('  ✗ 제품에 T1642 가 없다(손잡이 없는 옛 제품) — ' + real.runs.map((r) => r.status + ':' + r.stderr.slice(0, 160)).join(' | ')); console.log('\n=== T1642: 통과 0 · 실패 1 ==='); process.exit(1); }
assert(Object.values(real.o).every((x) => x), '열 판이 다 돈다: ' + real.runs.map((r) => r.status + ':' + r.stderr.slice(0, 120)).join(' | '));
{ if (real.o.on.knob === true) { pass++; console.log('  ✓ 손잡이 값 1 이 읽힌다(T1617 켬 안)'); } else { fail++; console.log('  ✗ 손잡이 값 1 이 읽힌다'); } }
const redReal = evaluate(real.o);
for (const name of Object.keys(A)) { const r = redReal.find((x) => x[0] === name); if (r) { fail++; console.log('  ✗ ' + name + ' — ' + r[1]); } else { pass++; console.log('  ✓ ' + name); } }

console.log('\n⑧ 미끼 여덟 — 사본이 빨강이어야 한다(바뀐 곳이 정확히 한 곳 · 어느 단언이 빨강인가)');
const judge = (bait) => {
  const g = gather(bait); g.o.lab = real.o.lab; const sites = g.runs.every((r) => /T1642_BAIT_SITES=1/.test(r.stderr));
  const red = Object.values(g.o).every((x) => x) && g.o.on.has ? evaluate(g.o).map((x) => x[0]) : ['(판 죽음: ' + g.runs.map((r) => r.status + ':' + r.stderr.slice(-200)).join(' | ') + ')'];
  const want = BAIT_NAMES[bait];
  return { sites, red, want, hit: sites && want.every((w) => red.some((n) => n.startsWith(w))) };
};
const ok = (c, msg) => { if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } };
const J8 = judge('ignorek');
const J1 = judge('leak'), J2 = judge('floor'), J3 = judge('ljcand'), J4 = judge('flowback'), J5 = judge('noregrow'), J6 = judge('gross'), J7 = judge('woodout');
ok(J1.hit, '미끼 (가) 끔이 샘(손잡이 없으면 켬) — 바꾼 자리 ' + (J1.sites ? 1 : '?') + ' · 빨강 ' + J1.red.length + '줄 · 포함: ' + J1.want.join(' · ') + ' · 빨강: ' + J1.red.join(' / '));
ok(J2.hit, '미끼 (나) 왕복에 floor 를 되살림 — 바꾼 자리 ' + (J2.sites ? 1 : '?') + ' · 빨강 ' + J2.red.length + '줄 · 포함: ' + J2.want.join(' · ') + ' · 빨강: ' + J2.red.join(' / '));
ok(J3.hit, '미끼 (다) 켬인데 값 후보 나무꾼 줄이 자리 문을 건너뜀 — 바꾼 자리 ' + (J3.sites ? 1 : '?') + ' · 빨강 ' + J3.red.length + '줄 · 포함: ' + J3.want.join(' · ') + ' · 빨강: ' + J3.red.join(' / '));
ok(J4.hit, '미끼 (라) 값 몫 대신 나간 흐름 평균으로 되돌림 — 바꾼 자리 ' + (J4.sites ? 1 : '?') + ' · 빨강 ' + J4.red.length + '줄 · 포함: ' + J4.want.join(' · ') + ' · 빨강: ' + J4.red.join(' / '));
ok(J5.hit, '미끼 (마) 랩 숲 다시 자람을 끔(r = 0) — 바꾼 자리 ' + (J5.sites ? 1 : '?') + ' · 빨강 ' + J5.red.length + '줄 · 포함: ' + J5.want.join(' · ') + ' · 빨강: ' + J5.red.join(' / '));
ok(J6.hit, '미끼 (바) 살아남을 몫 = 1(순값 → 총 S*) — 바꾼 자리 ' + (J6.sites ? 1 : '?') + ' · 빨강 ' + J6.red.length + '줄 · 포함: ' + J6.want.join(' · ') + ' · 빨강: ' + J6.red.join(' / '));
ok(J7.hit, '미끼 (사) 서버 h 를 `_woodOutLast` 로 되돌림 — 바꾼 자리 ' + (J7.sites ? 1 : '?') + ' · 빨강 ' + J7.red.length + '줄 · 포함: ' + J7.want.join(' · ') + ' · 빨강: ' + J7.red.join(' / '));
ok(J8.hit, '미끼 (아) k 를 무시(경과 날 ÷ k) — 바꾼 자리 ' + (J8.sites ? 1 : '?') + ' · 빨강 ' + J8.red.length + '줄 · 포함: ' + J8.want.join(' · ') + ' · 빨강: ' + J8.red.join(' / '));
console.log(`\n=== T1642: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
// [T2266 탐침] 긴 판 전부 만짐 — 조각 분 재기(되돌림)
