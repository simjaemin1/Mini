#!/usr/bin/env node
// @bait 2
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// === scripts/test-t1708-ore-demand.js — 청동 사슬: 원석 · 구리 · 주석의 파생수요(`T1708_ORE_DEMAND` · 끔 기본) ===
//
// ★지키는 것(존을 부팅하지 않는다 — econ 정본 함수를 그대로 부른다 · 아이 판: 끔 · 켬 · 미끼):
//   ① 손잡이 — `'1'` 만 켬(없음 · '0' · '' · 'true' = 끔) · 끔이면 원석(`ore_tin` · `ore_copper`) 파생수요 0 · 구리 · 주석은 종전 수(합금 발주 끔 = 0)
//   ② 켬 · 칼이 모자라고 금속이 없으면 금속 목표 > 0 · 원석 목표 = (금속 목표 − 금속 곳간)⁺ ÷ 수율 — 따로 셈(`bronzeArmoryCap` − 칼 곳간 × 자루당 금속 1 × 배합 몫)과 같다
//   ③ 문 — 칼이 다 찬 마을 0 · 대장장이도 땅 구리 · 주석도 없는 마을 0 · 금속 곳간이 목표를 넘으면 원석 0(금속은 그대로) · 굶는 마을은 굶는 한도(max(2, 전사 × 1.2))로
//   ④ 한도 식 한 정본 — `bronzeArmoryCap` 이 주조 문 줄에서 불린다(글자) · 잘 먹는 마을 = N × 0.72 × 0.45
//   ⑤ 미끼(사본 — 정본 파일 무변 · 한 줄만 바꿔 싣는다) — 각각 빨강:
//      `offleak`(끔에서도 새 줄을 더함 — 끔에서 다른 사본) · `metalonly`(원석 줄이 없음 — 이 카드의 핵심: 금속만 부르면 캐기는 그대로 0 에 갇힌다)
//
// 실행: node scripts/test-t1708-ore-demand.js
'use strict';
const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const ARMRAW = process.env.T1708_HARNESS_ARM, ARM = ARMRAW != null && ARMRAW.startsWith('arm:') ? ARMRAW.slice(4) : null, MUT = process.env.T1708_MUTANT || '';

if (ARM !== null) {
  for (const k of ['T1708_ORE_DEMAND', 'T1333_ALLOY_ORDER', 'COPPER_DERIV', 'T1449_ARMORY_WORTH', 'T1449_ARMORY_SIZE', 'T1344_BRONZE_STOCK', 'T1385_ARMORY', 'T1385_POOR']) delete process.env[k];
  if (ARM !== 'off') process.env.T1708_ORE_DEMAND = ARM === 'on' ? '1' : ARM;   // 'true' · '0' · '' 은 끔이어야
  process.env.ENABLE_VILLAGES = '0';
  if (MUT) {
    const M = require('module'), old = M._extensions['.js'];
    const R = {
      offleak: ['sim/economy-sim.js', '  return T1708_ORE_DEMAND ? Math.max(base, t1708OreDemand(v, r)) : base;', '  return Math.max(base, t1708OreDemand(v, r));'],
      metalonly: ['sim/economy-sim.js', '  if (metal !== \'*\') return short(metal) / SMELT_YIELD;', '  if (metal !== \'*\') return 0;'],
    }[MUT];
    assert(R, '미끼 모름 ' + MUT);
    M._extensions['.js'] = function (m, f) {
      if (f !== path.join(ROOT, R[0])) return old(m, f);
      let x = fs.readFileSync(f, 'utf8');
      assert(x.includes(R[1]), '미끼 자리 없음 ' + MUT);
      m._compile(x.replace(R[1], R[2]), f);
    };
  }
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const r6 = (x) => (x == null ? null : +(+x).toFixed(6));
  const N = 10, food = (days) => ({ food: days * N, fish: 0, meat: 0, cooked_food: 0 });   // 곡식 곳간 = 날 × 사람(1인 하루 1 꼴 — `_foodSecF` 는 날수로 읽는다)
  const mk = (st, cnt, land, warrior) => ({ storage: Object.assign({}, st), counts: Object.assign({ warrior: warrior || 0 }, cnt), npcs: Array.from({ length: N }, (_, i) => ({ age: 20 + i })), land: { oreMix: land || {} }, _swordFrac: 0.5 });
  const FX = {
    fedTin: mk(Object.assign(food(200), { weapon: 0 }), { smith: 2 }, { tin: 0.75, copper: 0.22 }),             // 잘 먹는 주석 땅 · 칼 0 · 금속 0
    fedFull: mk(Object.assign(food(200), { weapon: 100 }), { smith: 2 }, { tin: 0.75, copper: 0.22 }),          // 칼 곳간이 한도 위
    hungry: mk(Object.assign(food(0), { weapon: 0 }), { smith: 2 }, { tin: 0.75, copper: 0.22 }, 5),            // 굶는 마을 · 전사 5 → 한도 6
    noSmithNoLand: mk(Object.assign(food(200), { weapon: 0 }), { mason: 2 }, { lead: 1 }),                    // 대장장이 없음 · 땅 구리 · 주석 없음
    landNoSmith: mk(Object.assign(food(200), { weapon: 0 }), { miner: 2 }, { copper: 0.9 }),                  // 대장장이 없어도 땅 구리
    metalRich: mk(Object.assign(food(200), { weapon: 0, copper: 100, tin: 100 }), { smith: 2 }, { tin: 0.75, copper: 0.22 }),   // 금속이 목표 넘음
  };
  const R = ['copper', 'tin', 'ore_copper', 'ore_tin', 'ore_lead', 'wood'];
  const D = {};
  for (const [n, v] of Object.entries(FX)) { D[n] = {}; for (const r of R) D[n][r] = r6(E.derivedInputTarget(v, r)); D[n].secF = r6(E._foodSecF(v)); D[n].cap = r6(E.bronzeArmoryCap ? E.bronzeArmoryCap(v, E._foodSecF(v)) : null); D[n].gap = r6(E.t1708SwordGap ? E.t1708SwordGap(v) : null); }
  const best = E._meltSearch({ copper: E._MELT_TOTAL, tin: E._MELT_TOTAL }, (k) => (E.BASE_VALUE[k] > 0 ? E.BASE_VALUE[k] : 1));
  const src = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim.js'), 'utf8');
  console.log(JSON.stringify({ on: !!E.T1708_ORE_DEMAND, D, mix: best && best.mix, yieldK: E._SMELT_YIELD, split: !!E.OreGoods || true,
    gateCalls: (src.match(/const _bronzeArmoryCap = bronzeArmoryCap\(v, _secF\);/g) || []).length, armoryPc: 0.72 * 0.45 }));
  process.exit(0);
}

const run = (arm, mut) => {
  const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T1708_HARNESS_ARM: 'arm:' + arm, T1708_MUTANT: mut || '' }), encoding: 'utf8', maxBuffer: 1 << 26 });
  const line = (r.stdout || '').trim().split('\n').filter((l) => l.startsWith('{')).pop();
  if (!line) throw new Error('아이 판 실패 ' + arm + ' ' + (mut || '') + '\n' + (r.stderr || '').slice(-800));
  return JSON.parse(line);
};
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const near = (a, b) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));
const checks = (off, on, say) => {
  const res = [];
  const t = (c, m) => res.push([!!c, m]);
  // ① 손잡이
  t(!off.on && on.on, '① 손잡이 — 끔 · 켬');
  t(['fedTin', 'hungry', 'landNoSmith'].every((n) => off.D[n].ore_tin === 0 && off.D[n].ore_copper === 0), '① 끔 = 원석 파생수요 0');
  t(['fedTin', 'hungry'].every((n) => off.D[n].copper === 0 && off.D[n].tin === 0), '① 끔 = 구리 · 주석 종전(합금 발주 끔 = 0)');
  // ② 켬 · 양
  const f = on.D.fedTin, mix = on.mix || {};
  const capFed = 10 * on.armoryPc;
  t(near(f.cap, capFed) && near(f.gap, capFed), `② 잘 먹는 마을 한도 = N × 0.72 × 0.45 = ${capFed.toFixed(3)} · 모자람 = 한도 − 칼 0`);
  t(f.copper > 0 && f.tin > 0, '② 켬 · 칼이 모자라고 금속이 없으면 구리 · 주석 목표 > 0');
  t(near(f.copper, capFed * (mix.copper || 0)) && near(f.tin, capFed * (mix.tin || 0)), '② 금속 목표 = 모자람 × 자루당 금속 1 × 배합 몫(따로 셈)');
  t(near(f.ore_tin, f.tin / on.yieldK) && near(f.ore_copper, f.copper / on.yieldK), '② 원석 목표 = 금속 모자람 ÷ 수율 0.33');
  t(f.ore_lead === 0 && f.wood === off.D.fedTin.wood, '② 조리법 밖(납 원석 · 나무)은 그대로');
  // ③ 문
  t(['copper', 'tin', 'ore_copper', 'ore_tin'].every((r) => on.D.fedFull[r] === 0), '③ 칼이 다 찬 마을 0');
  t(['copper', 'tin', 'ore_copper', 'ore_tin'].every((r) => on.D.noSmithNoLand[r] === 0), '③ 대장장이도 땅 구리 · 주석도 없는 마을 0');
  t(on.D.landNoSmith.ore_copper > 0, '③ 대장장이가 없어도 땅에 구리가 있으면 선다');
  t(on.D.metalRich.ore_tin === 0 && on.D.metalRich.ore_copper === 0 && on.D.metalRich.copper > 0, '③ 금속 곳간이 목표를 넘으면 원석 0(금속 목표는 그대로)');
  t(near(on.D.hungry.cap, 6) && near(on.D.hungry.gap, 6), '③ 굶는 마을 = 굶는 한도 max(2, 전사 5 × 1.2) = 6');
  // ④ 한 정본
  t(on.gateCalls === 1, '④ 주조 문 줄이 `bronzeArmoryCap` 을 부른다(사본 0)');
  if (say) for (const [c, m] of res) ok(c, m);
  return res.every(([c]) => c);
};
console.log('T1708 원석 · 금속 파생수요');
const off = run('off'), on = run('on');
checks(off, on, true);
for (const a of ['0', '', 'true']) ok(!run(a).on, `① '${a}' = 끔`);
console.log('미끼(각각 빨강이어야):');
{ const red = !checks(run('off', 'offleak'), run('on', 'offleak'), false); ok(red, '미끼 offleak — 한 줄 바꾼 사본 → 빨강 · 바꾼 자리 1'); }
{ const red = !checks(run('off', 'metalonly'), run('on', 'metalonly'), false); ok(red, '미끼 metalonly — 한 줄 바꾼 사본 → 빨강 · 바꾼 자리 1'); }
console.log(`\n${pass}/${fail}`);
process.exit(fail ? 1 : 0);
