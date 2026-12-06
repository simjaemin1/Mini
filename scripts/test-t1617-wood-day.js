#!/usr/bin/env node
// @regress
// @bait 2   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1617-wood-day.js — T1617: 장부 나무꾼의 하루 몫 = T1616 식에서 유도(손잡이 `T1617_WOOD_DAY` · 끔 기본 · '1' 쓰러뜨리기만 · '2' 토막까지(가정)) ===
//   식(sim/economy-sim.js 의 `T1617` 블록 머리 주석 ①~⑦): 하루 kg = W × (1 − f) × ā × E[m] ÷ E[S] (팔 2 면 ÷ (1 + (n̄ − 1)/3)) × landBoost × inputMult × jobScale · 단 = kg ÷ 3.
//   하네스는 식을 **제품과 따로** 다시 센다(W = zone-config · E[m] E[S] = fell-work.js 의 massKg · sectionCm2 · f = 78그루 · fell-work 평균 타) — 제품 함수와 같은 줄로 자명 통과하지 않게.
//   ① 끔 — 손잡이 없음 · '0' · 모르는 값 셋이 **같은 글자**(30날 곳간 JSON) · 나무꾼 하루 몫 = 종전 식(0.9 × 땅 × 숙련 × 도구) 그대로(값) · 종전 `baseAmt` 식 글자가 파일에 한 번.
//   ② 켬 값 — 한 사람 하루 몫이 독립 재계산(두 팔)과 같다 · 단 ↔ kg(÷ 3) · 도구 섞음 가중(`toolBoostShared` 와 같은 ni · nb · ns · nn) · 숙련 ÷ 10 · 땅 곱 · 부산물(수지)은 종전 몫.
//   ③ 부호 — 도구 좋을수록 ↑(맨손 < 돌 < 청동 = 쇠) · 숙련 ↑ → ↑ · 팔 2 < 팔 1 · f ↑ → ↓ · W ↑ → ↑.
//   ④ 이어짐 — 숙련 · f · W · 도구 하나 바꿈에 작게만 변한다(튀는 자리 0).
//   ⑤ 상수 — 장부 사본(A0 · 오프셋 · Jenkins · 단 kg)이 `server/fell-work.js` 와 같다 · f = 1 − 78 × 평균 타 ÷ 1008 · 랩 두 벌(마을 · 전쟁)과 번들이 서버 장부와 **같은 글자**.
//   ⑥ 100명 마을 나무꾼 수 어림 = 땔감 0.84 kg/인/일 × 100 ÷ 하루 몫 — 끔 22.2 · 켬 0.05 ~ 0.3.
//   ⑦ 미끼 둘(사본 · `T1617_BAIT`) — (가) 도구 재질을 안 읽는 사본 → 도구 부호 · 두 재질이 다름 · 섞음 가중이 빨강 / (나) 걷기 몫 f 를 빼먹은 사본 → f 부호 · 독립 재계산 · 100명 어림이 빨강.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const ECON_REL = 'sim/economy-sim.js';

const BAITS = {
  // (가) 도구 재질을 안 읽는다 — 한 타 몫이 늘 돌 띠
  mat: { file: ECON_REL, from: 'return T1617.A0[band] * (1 + 2 * Math.max(0, Math.min(1, +s01 || 0)));', to: 'return T1617.A0.stone * (1 + 2 * Math.max(0, Math.min(1, +s01 || 0)));' },
  // (나) 걷기 · 나르기 몫 f 를 빼먹는다 — 온 하루가 치는 시간
  walk: { file: ECON_REL, from: 'return W * (1 - f) * aBar * T.Em / T.ES / chop;', to: 'return W * aBar * T.Em / T.ES / chop;' },
};
const BAIT_NAMES = { mat: ['③ 도구 좋을수록 ↑', '② 도구 섞음 가중', '② 두 재질이 다르다'], walk: ['③ f ↑ → ↓', '② 하루 몫 = 독립 재계산(팔 1', '⑥ 100명 마을 나무꾼 수 어림'] };

// ───────────────────────────────── 아이 — 손잡이 값마다 새 프로세스 · 한 줄 JSON ─────────────────────────────────
if (process.argv.includes('--worker')) {
  const bait = process.env.T1617_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T1617_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const E = require('../sim/economy-sim');
  const out = { knob: E.T1617_WOOD_DAY };
  // 마을 하나 — 나무꾼 nLJ 명 + 농부 · 도구 재고 · 숙련 · 땅 숲 · 하루 틱 한 번 → 그 하루 곳간 몫(단)
  const mk = (tool, nLJ, skill, wood) => {
    const v = E.createVillage({ name: 't1617', fertility: 0.5, wood: wood == null ? 1 : wood, water: 0.2, game: 0.2, stone: 0.3, ore: 0, size: 20 });
    for (const k in v.storage) v.storage[k] = 0;
    v.storage.food = 1e6; v.storage.tool = tool.tool || 0; v.storage.bronze_tool = tool.bronze || 0; v.storage.iron_tool = tool.iron || 0;
    v.npcs.forEach((n, i) => { n.currentJob = i < nLJ ? 'lumberjack' : 'farmer'; n.skills = { woodworking: skill }; });
    v.counts = {}; for (const n of v.npcs) v.counts[n.currentJob] = (v.counts[n.currentJob] || 0) + 1;
    return v;
  };
  const day = (tool, nLJ, skill, wood) => {
    const v = mk(tool, nLJ, skill, wood); E.tickVillage(v, 10);
    return { wood: v.dailyProductionBuf.wood, resin: v.dailyProductionBuf.resin, woodOut: v._woodOutLast, toolDeps: v._toolDeps, landWood: v.land.wood };
  };
  // 도구 판(8명 마을 = toolDeps 8 · 나무꾼 1) — 전원 맨손 · 전원 돌 · 전원 청동 · 전원 쇠
  const ALL = { bare: {}, stone: { tool: 100 }, bronze: { bronze: 100 }, iron: { iron: 100 } };
  out.tool = {}; for (const k of Object.keys(ALL)) out.tool[k] = day(ALL[k], 1, 0);
  out.skill = []; for (let s = 0; s <= 10; s += 0.5) out.skill.push(day(ALL.stone, 1, s).wood);
  out.skillEps = [day(ALL.stone, 1, 5 - 1e-9).wood, day(ALL.stone, 1, 5 + 1e-9).wood];
  out.skillFrac = day(ALL.stone, 1, 3).wood;   // 숙련 3 = 숙련비 0.3
  out.skill20 = day(ALL.stone, 1, 20).wood;    // 10 넘으면 1 로 잘린다
  // 섞음 — 철 2 · 청동 2 · 석기 2 · 맨손 2(도구의존 8)
  out.mix = day({ iron: 2, bronze: 2, tool: 2 }, 1, 0);
  out.mixStep = []; for (let n = 0; n <= 8; n++) out.mixStep.push(day({ tool: 8 - n, bronze: n }, 1, 0).wood);   // 석기 → 청동 하나씩 바꿈
  out.land = day(ALL.stone, 1, 0, 0.5);
  out.lj3 = day(ALL.stone, 3, 0);   // 나무꾼 셋 — 마을 관측 칸은 셋의 합
  // 순수 식(하네스가 인자를 덮는다) — f · W 부호 · 이어짐
  out.pure = {};
  if (typeof E.t1617Kg === 'function') {
    const a = E.t1617A('stone', 0), T = E.t1617Trees();
    out.pure.f = []; for (let i = 0; i <= 10; i++) out.pure.f.push(E.t1617Kg(a, 1, { f: i / 10 }));
    out.pure.fEps = [E.t1617Kg(a, 1, { f: 0.5 - 1e-9 }), E.t1617Kg(a, 1, { f: 0.5 + 1e-9 })];
    out.pure.W = []; for (let w = 0; w <= 1440; w += 144) out.pure.W.push(E.t1617Kg(a, 1, { W: w }));
    out.pure.WEps = [E.t1617Kg(a, 1, { W: 1008 - 1e-9 }), E.t1617Kg(a, 1, { W: 1008 + 1e-9 })];
    out.pure.arm1 = E.t1617Kg(a, 1); out.pure.arm2 = E.t1617Kg(a, 2);
    out.pure.T = T; out.pure.U = T.U;
    out.pure.units = E.t1617DayUnits({ _t1617Mix: [0, 0, 8, 0] }, 0, 1);
  }
  out.consts = E.T1617 ? { A0: E.T1617.A0, OFFSET: E.T1617.OFFSET, B0: E.T1617.B0, B1: E.T1617.B1, R_MIN: E.T1617.R_MIN, R_MAX: E.T1617.R_MAX } : null;
  // ① 30날 곳간 JSON(손잡이가 끔이면 글자까지 같아야 한다)
  { const v = mk({ tool: 100 }, 2, 3); for (let d = 0; d < 30; d++) E.tickVillage(v, 10 + d); out.sto = JSON.stringify([v.storage, v.treasury, v.dailyProductionBuf, v._woodOutLast]); }
  process.stdout.write('\n@@T1617@@' + JSON.stringify(out));
  process.exit(0);
}

// ───────────────────────────────── 부모 ─────────────────────────────────
function run(flag, bait) {
  const env = Object.assign({}, process.env);
  delete env.T1617_WOOD_DAY; delete env.T1617_BAIT;
  if (flag !== undefined) env.T1617_WOOD_DAY = flag;
  if (bait) env.T1617_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T1617@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
const FW = require('../server/fell-work');
const ZC = require('../server/zone-config');
const U = FW.U_WOOD;
// ── 독립 재계산 — 제품 함수를 부르지 않는다(fell-work 의 함수 · zone-config 의 낮 몫만)
const REF = (() => {
  let sm = 0, ss = 0, sh = 0, n = 0;
  for (let r = 4; r <= 20; r++) { sm += FW.massKg(r, 'tree', 1, U); ss += FW.sectionCm2(r, 'tree', 'oak', 1, U); sh += FW.hitsToFell(FW.sectionCm2(r, 'tree', 'oak', 1, U), FW.perHit('stone', 0), 0); n++; }
  const W = 1440 * ZC.WORLD.dayPhaseRatio, hits = sh / n, f = 1 - 78 * hits / W, Em = sm / n, ES = ss / n, nbar = Em / U;
  const kg = (aBar, arm) => W * (1 - f) * aBar * Em / ES / (arm === 2 ? 1 + (nbar - 1) / 3 : 1);
  const a = (band, s) => FW.A0[band] * (1 + 2 * s);
  return { W, hits, f, Em, ES, nbar, kg, a };
})();
const close = (x, y, rel) => Math.abs(x - y) <= (rel == null ? 1e-9 : rel) * Math.max(1, Math.abs(y));
const OLD = (skill, boost) => 0.9 * 1 * (1 + skill * 0.05) * boost * 1 * 1;   // 종전 식(baseAmt) — 땅 1 · 입력 1 · 스케일 1

// 단언 묶음 — 이름 → (끔 · 팔 1 · 팔 2 결과 · 부모 자료). 미끼는 같은 묶음을 그대로 다시 돌려 "그 이름"이 빨강인지 본다.
const A = {
  '① 끔 — 손잡이 없음 · 0 · 모르는 값이 같은 글자(30날 곳간)': (o) => {
    assert(o.off && o.zero && o.junk, '끔 세 판이 돈다'); assert.strictEqual(o.off.knob, 0);
    assert.strictEqual(o.zero.sto, o.off.sto); assert.strictEqual(o.junk.sto, o.off.sto);
    assert.strictEqual(o.off.consts && o.off.consts.OFFSET, 2.5, '끔에서도 모듈은 선다(상수만 · 아무도 안 부른다)');
  },
  '① 끔 — 나무꾼 하루 몫 = 종전 식 그대로(맨손 0.25 · 돌 1.4 · 철 1.8 · 숙련 × 0.05)': (o) => {
    const t = o.off.tool; assert(close(t.bare.wood, OLD(0, 0.25), 1e-12) && close(t.stone.wood, OLD(0, 1.4), 1e-12) && close(t.iron.wood, OLD(0, 1.8), 1e-12), `${t.bare.wood} ${t.stone.wood} ${t.iron.wood}`);
    assert(close(o.off.skill[20], OLD(10, 1.4), 1e-12), '숙련 10 = ×1.5');
    assert(close(t.stone.woodOut, 0.9 * 1 * 1 * 1.4, 1e-12) || close(t.stone.woodOut, OLD(0, 1.4), 1e-12), `관측 칸 ${t.stone.woodOut}`);
  },
  '① 끔 — 종전 `baseAmt` 식 글자가 파일에 그대로 한 번': (o, P) => {
    assert.strictEqual(P.econSrc.split('jdef.base * landBoost * skillMul * toolBoost * inputMult * jobScale\n').length - 1, 1);
    assert(/process\.env\.T1617_WOOD_DAY === '1' \? 1/.test(P.econSrc) && /=== '2' \? 2 : 0\)\) \|\| 0;/.test(P.econSrc), '손잡이 읽는 글자');
  },
  '② 하루 몫 = 독립 재계산(팔 1 · 돌 · 숙련 0)': (o) => {
    const x = o.arm1.tool.stone.wood * U, y = REF.kg(REF.a('stone', 0), 1);
    assert(close(x, y, 1e-9), `제품 ${x} kg · 독립 ${y} kg`);
  },
  '② 하루 몫 = 독립 재계산(팔 2 · 청동 · 숙련 0 — 토막 ÷ (1 + (n̄ − 1)/3))': (o) => {
    const x = o.arm2.tool.bronze.wood * U, y = REF.kg(REF.a('bronze', 0), 2);
    assert(close(x, y, 1e-9), `제품 ${x} kg · 독립 ${y} kg`);
  },
  '② 두 재질이 다르다(독립 재계산 — 청동 = 쇠 = 돌 × 4 · 맨손 = 돌 × 0.25 ÷ 1.4 ÷ 1)': (o) => {
    const t = o.arm1.tool;
    assert(close(t.bronze.wood / t.stone.wood, 4, 1e-9) && close(t.iron.wood, t.bronze.wood, 1e-12), `청동/돌 ${t.bronze.wood / t.stone.wood}`);
    assert(close(t.bare.wood / t.stone.wood, 0.25 / 1.4 / 1, 1e-9) || close(t.bare.wood / t.stone.wood, (8 * 0.25 / 1.4) / 8, 1e-9), `맨손/돌 ${t.bare.wood / t.stone.wood}`);
  },
  '② 단 ↔ kg — 곳간 몫(단) × 3 = 식의 kg · 순수 함수 단 = kg ÷ 3': (o) => {
    const kg = o.arm1.pure.arm1; assert(close(o.arm1.pure.units * U, kg, 1e-12), '단 × U = kg'); assert.strictEqual(o.arm1.pure.U, 3);
    assert(close(o.arm1.tool.stone.wood * 3, kg, 1e-9), `곳간 ${o.arm1.tool.stone.wood * 3} vs ${kg}`);
  },
  '② 도구 섞음 가중(철 2 · 청동 2 · 석기 2 · 맨손 2 = toolBoostShared 와 같은 ni · nb · ns · nn)': (o) => {
    const a = (2 * REF.a('iron', 0) + 2 * REF.a('bronze', 0) + 2 * REF.a('stone', 0) + 2 * REF.a('bare', 0)) / 8, x = o.arm1.mix.wood * U, y = REF.kg(a, 1);
    assert(o.arm1.mix.toolDeps === 8 && close(x, y, 1e-9), `제품 ${x} · 독립 ${y}`);
  },
  '② 숙련 ÷ 10(숙련 3 = 0.3 · 10 넘으면 1 로 잘림)': (o) => {
    const a = (s) => REF.kg(REF.a('stone', s), 1) / U;
    assert(close(o.arm1.skillFrac, a(0.3), 1e-9), `숙련 3 ${o.arm1.skillFrac} vs ${a(0.3)}`);
    assert(close(o.arm1.skill20, a(1), 1e-9) && close(o.arm1.skill[20], a(1), 1e-9), '숙련 10 · 20 = 숙련비 1');
  },
  '② 땅 숲 곱(land.wood 0.5 면 절반 · 지금처럼)': (o) => { assert(close(o.arm1.land.wood, o.arm1.tool.stone.wood * 0.5, 1e-9), `${o.arm1.land.wood}`); },
  '② 부산물(수지)은 종전 몫 — 켬에서 목재만 오른다': (o) => {
    for (const k of ['bare', 'stone', 'bronze', 'iron']) { assert(o.arm1.tool[k].resin > 0, '수지가 난다'); assert(close(o.arm1.tool[k].resin, o.off.tool[k].resin, 1e-12), `${k} 수지 ${o.arm1.tool[k].resin} vs 끔 ${o.off.tool[k].resin}`); assert(o.arm2.tool[k].resin === o.arm1.tool[k].resin, '두 팔 같다'); }
  },
  '② 마을 관측 칸 `_woodOutLast` = 나무꾼 × 같은 하루 몫(셋이면 합)': (o) => { assert(close(o.arm1.tool.stone.woodOut, o.arm1.tool.stone.wood, 1e-9), '하나'); assert(close(o.arm1.lj3.woodOut, o.arm1.lj3.wood, 1e-9) && close(o.arm1.lj3.wood, 3 * o.arm1.tool.stone.wood, 1e-9), `셋 ${o.arm1.lj3.woodOut} vs ${o.arm1.lj3.wood} vs 3 × ${o.arm1.tool.stone.wood}`); },
  '③ 도구 좋을수록 ↑(맨손 < 돌 < 청동 = 쇠)': (o) => {
    for (const arm of [o.arm1, o.arm2]) { const t = arm.tool; assert(t.bare.wood < t.stone.wood && t.stone.wood < t.bronze.wood && t.bronze.wood <= t.iron.wood, `${t.bare.wood} ${t.stone.wood} ${t.bronze.wood} ${t.iron.wood}`); }
  },
  '③ 숙련 ↑ → ↑(단조 · 숙련 10 = 숙련 0 의 3배)': (o) => {
    for (const arm of [o.arm1, o.arm2]) { for (let i = 1; i < arm.skill.length; i++) assert(arm.skill[i] > arm.skill[i - 1], `숙련 ${i / 2}`); assert(close(arm.skill[20] / arm.skill[0], 3, 1e-9)); }
  },
  '③ 팔 2 < 팔 1 · 비 = 1 + (n̄ − 1)/3': (o) => {
    assert(o.arm2.pure.arm2 < o.arm1.pure.arm1); assert(close(o.arm1.pure.arm1 / o.arm2.pure.arm2, 1 + (o.arm1.pure.T.nbar - 1) / 3, 1e-12));
    assert(o.arm2.tool.stone.wood < o.arm1.tool.stone.wood);
  },
  '③ f ↑ → ↓ · f = 1 이면 0 · W ↑ → ↑ · W = 0 이면 0': (o) => {
    const f = o.arm1.pure.f; for (let i = 1; i < f.length; i++) assert(f[i] < f[i - 1], `f ${i / 10}`); assert.strictEqual(f[10], 0);
    const W = o.arm1.pure.W; for (let i = 1; i < W.length; i++) assert(W[i] > W[i - 1], `W ${i}`); assert.strictEqual(W[0], 0);
  },
  '④ 이어짐 — 숙련 · f · W 를 1e-9 바꾸면 상대 1e-8 안 · 도구 하나 바꾸면 한 칸만큼(튀는 자리 0)': (o) => {
    const a = o.arm1; const rel = (e) => Math.abs(e[1] - e[0]) / Math.max(1, Math.abs(e[0])); assert(rel(a.skillEps) < 1e-8, '숙련'); assert(rel(a.pure.fEps) < 1e-8, 'f'); assert(rel(a.pure.WEps) < 1e-8, 'W');
    const m = a.mixStep, step = (m[8] - m[0]) / 8; for (let i = 1; i < m.length; i++) assert(close(m[i] - m[i - 1], step, 1e-9), `도구 ${i}`);
    for (let i = 1; i < a.skill.length; i++) assert(close(a.skill[i] - a.skill[i - 1], (a.skill[20] - a.skill[0]) / 20, 1e-9), `숙련 ${i / 2} 걸음`);
  },
  '⑤ 장부 상수 사본 = fell-work.js(A0 · 오프셋 · Jenkins · 단 kg · 반경 띠)': (o) => {
    const c = o.arm1.consts; assert.deepStrictEqual(c.A0, FW.A0); assert.strictEqual(c.OFFSET, FW.OFFSET.tree); assert.strictEqual(c.B0, FW.JENKINS.hard.b0); assert.strictEqual(c.B1, FW.JENKINS.hard.b1);
    assert.strictEqual(o.arm1.pure.U, FW.U_WOOD); assert(c.R_MIN === 4 && c.R_MAX === 20);
  },
  '⑤ 그루 평균 · f = 1 − 78 × 평균 타 ÷ 1008(독립) — f 0.5084': (o) => {
    const T = o.arm1.pure.T; assert(close(T.Em, REF.Em, 1e-12) && close(T.ES, REF.ES, 1e-12) && close(T.nbar, 6.5, 1e-12), 'E[m] · E[S]'); assert(close(T.hits, REF.hits, 1e-12) && close(T.f, REF.f, 1e-12), `f ${T.f} vs ${REF.f}`);
    assert(Math.abs(REF.W - 1008) < 1e-9 && REF.f > 0.50 && REF.f < 0.52, `W ${REF.W} f ${REF.f}`);
  },
  '⑤ 랩 두 벌(마을 · 전쟁)과 번들이 서버 장부와 같은 글자': (o, P) => {
    const a = P.econSrc.indexOf('const T1617_WOOD_DAY'), b = P.econSrc.indexOf('/** 켬 · 나무꾼 1인 하루 몫'), e = P.econSrc.indexOf('}\n', P.econSrc.indexOf('function t1617DayUnits')) + 2;
    assert(a > 0 && b > a && e > b, '장부 블록 표지'); const block = P.econSrc.slice(a, e);
    assert(block.length > 2000, '블록 길이');
    for (const [n, src] of Object.entries(P.copies)) assert(src.indexOf(block) >= 0, `${n} 에 장부 블록이 같은 글자로 있다(다시 굽기: node sim/build-econ-bundle.js && node sim/inline-engine.js)`);
    for (const [n, src] of Object.entries(P.copies)) { assert(src.indexOf('if (T1617_WOOD_DAY) v._t1617Mix = [ni, nb, ns, nn];') >= 0 && src.indexOf('if (_t1617Old != null) baseAmt = _t1617Old * (npc._t1422F || 1);') >= 0 && src.indexOf('t1617DayUnits(v, skillLvl / 10) * landBoost * inputMult * jobScale') >= 0, `${n} 에 접점 셋`); }
  },
  '⑥ 100명 마을 나무꾼 수 어림(땔감 0.84 kg/인/일 × 100 ÷ 하루 몫) — 끔 22.2 · 켬 0.05 ~ 0.3': (o) => {
    const need = 0.84 * 100, off = need / (o.off.tool.stone.wood * U), on1 = need / (o.arm1.tool.stone.wood * U), on2 = need / (o.arm2.tool.stone.wood * U);
    assert(close(off, 22.2, 0.01), `끔 ${off}`); assert(on1 > 0.04 && on1 < 0.07, `팔 1 ${on1}`); assert(on2 > 0.12 && on2 < 0.18, `팔 2 ${on2}`);
    const ind = need / REF.kg(REF.a('stone', 0), 1); assert(close(on1, ind, 1e-9), `독립 ${ind}`);
  },
};

let pass = 0, fail = 0;
const P = {
  econSrc: fs.readFileSync(path.join(ROOT, ECON_REL), 'utf8'),
  copies: { '번들': fs.readFileSync(path.join(ROOT, 'sim/economy-engine.browser.js'), 'utf8'), '마을실험실': fs.readFileSync(path.join(ROOT, 'lab/마을실험실.html'), 'utf8'), '전쟁실험실': fs.readFileSync(path.join(ROOT, 'lab/전쟁실험실.html'), 'utf8') },
};
function gather(bait) { const off = run(undefined, bait), zero = run('0', bait), junk = run('yes', bait), a1 = run('1', bait), a2 = run('2', bait); return { runs: [off, zero, junk, a1, a2], o: { off: off.o, zero: zero.o, junk: junk.o, arm1: a1.o, arm2: a2.o } }; }
function evaluate(o) { const red = []; for (const [name, fn] of Object.entries(A)) { try { fn(o, P); } catch (e) { red.push([name, e && e.message]); } } return red; }

console.log('=== T1617 장부 나무꾼 하루 몫(손잡이 `T1617_WOOD_DAY` · 끔 기본) ===');
const real = gather(null);
assert(real.o.off && real.o.arm1 && real.o.arm2 && real.o.zero && real.o.junk, '다섯 판이 다 돈다: ' + real.runs.map((r) => r.status + ':' + r.stderr.slice(0, 120)).join(' | '));
{ const k1 = real.o.arm1.knob, k2 = real.o.arm2.knob; if (k1 === 1 && k2 === 2) { pass++; console.log('  ✓ 손잡이 값 1 · 2 가 읽힌다'); } else { fail++; console.log(`  ✗ 손잡이 값 1 · 2 가 읽힌다 — ${k1} · ${k2}`); } }
const redReal = evaluate(real.o);
for (const name of Object.keys(A)) { const r = redReal.find((x) => x[0] === name); if (r) { fail++; console.log('  ✗ ' + name + ' — ' + r[1]); } else { pass++; console.log('  ✓ ' + name); } }

console.log('\n⑦ 미끼 둘 — 사본이 빨강이어야 한다(바뀐 곳이 정확히 한 곳 · 어느 단언이 빨강인가)');
const judge = (bait) => {
  const g = gather(bait), sites = g.runs.every((r) => /T1617_BAIT_SITES=1/.test(r.stderr));
  const red = g.o.arm1 && g.o.arm2 && g.o.off ? evaluate(g.o).map((x) => x[0]) : ['(판 죽음)'];
  const want = BAIT_NAMES[bait];
  return { sites, red, want, hit: sites && want.every((w) => red.some((n) => n.startsWith(w))) };
};
const ok = (c, msg) => { if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg); } };
const J1 = judge('mat'), J2 = judge('walk');
ok(J1.hit, '미끼 (가) 도구 재질을 안 읽음(한 타 몫이 늘 돌 띠) — 바꾼 자리 ' + (J1.sites ? 1 : '?') + ' · 빨강 ' + J1.red.length + '줄 · 포함: ' + J1.want.join(' · '));
ok(J2.hit, '미끼 (나) 걷기 몫 f 를 빼먹음(온 하루가 침) — 바꾼 자리 ' + (J2.sites ? 1 : '?') + ' · 빨강 ' + J2.red.length + '줄 · 포함: ' + J2.want.join(' · '));
console.log(`\n=== T1617: 통과 ${pass} · 실패 ${fail} ===`);
process.exit(fail ? 1 : 0);
