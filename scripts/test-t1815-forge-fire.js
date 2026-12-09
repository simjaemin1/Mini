#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// @bait 1   ← [T1815] 미끼 판정 줄에 바꾼 자리 수(연료 단계 땔감 수요 한 줄을 종전 `+ smelters * SMELT_FUEL_PER` 로 되돌린 사본 · lint ⑲b)
// === scripts/test-t1815-forge-fire.js — 야금공의 불은 한 번만 탄다(`T1815_FORGE_FIRE_ONCE` · ★[T1875] 켬 기본 · 끔 = `=0`) [T1815 덧붙임] ====
// ★왜(T1812 회부 1): 같은 날 같은 마을에서 연료 단계가 대장장이마다 통나무 0.5(`SMELT_FUEL_PER`)를 곳간에서 빼고,
//   제련(`smeltFuelTake` · T443 켬 기본)이 숯(없으면 통나무)을 또 뺐다 — 한 불이 두 번 탔다.
//   켬 = 그날 제련이 뺀 연료(숯은 `woodPerCharcoal` 로 통나무로 고침)만큼 연료 단계의 야금공 몫을 덜어 낸다(0 밑 없음 — 둘 가운데 큰 쪽만 탄다).
// ★묻는 것(결과 · 마을 하루 곳간 통나무가 실제로 얼마 줄었나): 대장장이 10 · 잔가지가 취사 · 난방을 다 덮는 시험 마을(통나무는 야금공 몫 · 제련만 쓴다)에서
//   ① 안 녹인 날 = 0.5 × 10 그대로(켬 = 끔) ② 녹인 연료 < 몫 = 몫만(차만 더 탄다) ③ 녹인 연료 ≥ 몫 = 제련 연료만 ④ 숯을 쓴 날도 통나무로 고쳐 덜어 냄
//   ⑤ 끔 = 두 불 합(종전) ⑥ 원석을 조금 바꾸면 조금만 바뀐다(튀는 자리 0) ⑦ 미끼.
// 실행: node scripts/test-t1815-forge-fire.js   (존 안 띄움 · 몇 초)
'use strict';
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const ECON = path.join(ROOT, 'sim', 'economy-sim.js');

if (process.env.T1815_SUB) {   // 아이: 시험 마을 하루 · 인자 = 원석 · 숯
  process.env.T1074_FOOD_DEBT = process.env.T1074_FOOD_DEBT || '0'; process.env.T858_NO_SHIELD = process.env.T858_NO_SHIELD || '0'; process.env.T1249_ORE_FIX = process.env.T1249_ORE_FIX || '0';
  const _l = console.log; console.log = () => {};
  const econ = require(process.env.T1815_SUB);
  if (econ.setSeed) econ.setSeed(1);
  const lp = { fertility: 1.2, arable: 1, water: 0.8, wood: 0, game: 0.74, stone: 1.0, ore: 0.1, size: 400, baseSize: 400, woodSustain: 0, fishSustain: null, forageSustain: 9.87, marginalQ: 0.497, coastal: false };
  const out = [];
  for (const [ore, ch] of JSON.parse(process.env.T1815_CASES)) {
    const v = econ.createVillage({ ...lp, name: '시험마을', initialPop: 10 });
    v.housing = 40; v.storage.wood = 200; v.storage.food = 50000; v.storage.twig = 1e6; v.storage.charcoal = ch;
    for (const k of Object.keys(v.storage)) if (/^ore_/.test(k)) v.storage[k] = 0;
    v.storage.ore_copper = ore;
    for (const n of v.npcs) { v.counts[n.currentJob]--; n.currentJob = 'smith'; v.counts.smith = (v.counts.smith || 0) + 1; }
    const w0 = v.storage.wood; econ.tickVillage(v, 1);
    out.push({ smiths: v.counts.smith, dWood: w0 - v.storage.wood, smW: v._smeltFuelWood || 0, smCh: v._smeltFuelCh || 0 });
  }
  console.log = _l; console.log(JSON.stringify(out)); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const near = (a, b) => Math.abs(a - b) < 1e-9;
const CASES = [[0, 0], [0.8, 0], [5, 0], [0.8, 1], [0.81, 0]];
const run = (on, mod) => { const env = Object.assign({}, process.env, { T1815_SUB: mod || ECON, T1815_CASES: JSON.stringify(CASES) }); env.T1815_FORGE_FIRE_ONCE = on ? '1' : '0';
  return JSON.parse(execFileSync(process.execPath, [__filename], { env, encoding: 'utf8', cwd: ROOT, timeout: 120000 }).trim().split('\n').pop()); };
const S = require(path.join(ROOT, 'server', 'smelt-uses'));
const wpc = S.woodPerCharcoal(), per = S.fuelPerOre().charcoal;
console.log(`\n=== 야금공의 불은 한 번만 (T1815 · 통나무/숯 ${wpc} · 원석 1 = 숯 ${per}) ===\n`);
const on = run(true), off = run(false);
const runDef = () => { const env = Object.assign({}, process.env, { T1815_SUB: ECON, T1815_CASES: JSON.stringify(CASES) }); delete env.T1815_FORGE_FIRE_ONCE; return JSON.parse(execFileSync(process.execPath, [__filename], { env, encoding: 'utf8', cwd: ROOT, timeout: 120000 }).trim().split('\n').pop()); };
const share = (r) => r.smiths * 0.5, eq = (r) => r.smW + r.smCh * wpc;
ok(on[0].smiths === 10 && near(on[0].dWood, 5) && near(off[0].dWood, 5) && on[0].smW === 0, '① 안 녹인 날 = 0.5 × 대장장이 10 = 5 (켬 = 끔)', `켬 ${on[0].dWood} · 끔 ${off[0].dWood}`);
const e1 = 0.8 * per * wpc;   // 원석 0.8 · 숯 0 → 제련 통나무 = 0.8 × 2 × 1.5
ok(near(on[1].smW, e1) && e1 < 5 && near(on[1].dWood, 5) && near(off[1].dWood, e1 + 5), `② 녹인 연료 ${e1.toFixed(2)} < 몫 5 → 켬 = 5(차 ${(5 - e1).toFixed(2)} 만 더) · 끔 = ${(e1 + 5).toFixed(2)}`, `켬 ${on[1].dWood.toFixed(4)} · 끔 ${off[1].dWood.toFixed(4)}`);
ok(on[2].smW > 5 && near(on[2].dWood, on[2].smW) && near(off[2].dWood, off[2].smW + 5), '③ 녹인 연료 ≥ 몫 → 켬 = 제련 연료만 · 끔 = 제련 + 5', `제련 ${on[2].smW.toFixed(2)} · 켬 ${on[2].dWood.toFixed(2)} · 끔 ${off[2].dWood.toFixed(2)}`);
const e3 = 1 * wpc + (0.8 * per - 1) * wpc;   // 숯 1 먼저 · 모자란 숯 0.6 은 통나무로
ok(near(on[3].smCh, 1) && near(eq(on[3]), e3) && near(on[3].dWood, on[3].smW + (5 - e3)), `④ 숯 1 을 쓴 날도 통나무로 고쳐(${e3.toFixed(2)}) 덜어 냄 → 켬 = ${(on[3].smW + 5 - e3).toFixed(2)}`, `켬 ${on[3].dWood.toFixed(4)} · 끔 ${off[3].dWood.toFixed(4)}`);
ok(off.every((r) => near(r.dWood, r.smW + share(r))), '⑤ 끔(`=0`) = 두 불 합(제련 통나무 + 0.5 × 대장장이 · 종전)', off.map((r) => r.dWood.toFixed(2)).join(' · '));
ok(Math.abs(on[4].dWood - on[1].dWood) < 0.05 && Math.abs(off[4].dWood - off[1].dWood) < 0.1, '⑥ 원석 0.80 → 0.81 이면 하루 통나무도 조금만(튀는 자리 0)', `켬 ${on[1].dWood.toFixed(3)} → ${on[4].dWood.toFixed(3)}`);
{ const d = runDef(); ok(JSON.stringify(d) === JSON.stringify(on) && JSON.stringify(d) !== JSON.stringify(off), '⑧ [T1875] env 없음(기본) = 켬 · ≠ 끔(=0)', `기본 ${d[1].dWood.toFixed(4)} · 켬 ${on[1].dWood.toFixed(4)} · 끔 ${off[1].dWood.toFixed(4)}`); }
{ // ⑦ 미끼 — 연료 단계 한 줄을 종전 글자로 되돌린 사본은 켬에서도 두 번 탄다(② 가 문다)
  const src = fs.readFileSync(ECON, 'utf8'), a = '+ (T1815_FORGE_FIRE_ONCE ? t1815ForgeShare(v, smelters) : smelters * SMELT_FUEL_PER);', na = src.split(a).length - 1;
  const bait = path.join(path.dirname(ECON), `._t1815-bait-${process.pid}.js`);
  fs.writeFileSync(bait, src.replace(a, '+ smelters * SMELT_FUEL_PER;'));
  let b = null; try { b = run(true, bait); } finally { fs.rmSync(bait, { force: true }); }
  ok(na === 1 && b && near(b[1].dWood, e1 + 5) && !near(b[1].dWood, 5), '⑦ 미끼 — 종전 줄로 되돌린 사본은 켬에서도 제련 + 5 (② 가 빨강)', `바꾼 자리 ${na} · 미끼 ${b && b[1].dWood.toFixed(4)}`);
}
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
