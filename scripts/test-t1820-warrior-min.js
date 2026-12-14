#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// @bait 1   ← [T1820] 미끼 판정 줄에 바꾼 자리 수(옮긴 전사 줄의 손잡이 글자를 `false` 로 바꾼 사본 · lint ⑲b)
// === scripts/test-t1820-warrior-min.js — 전사 최소(재민 확정 사람의 3 %)를 돌 채집 · 석공 줄 앞에서 읽는다 · 곳간 40일 문은 안 읽는다(`T1820_WARRIOR_MIN` · 끔 기본) ====
// ★왜(T1815): 곳간이 넉넉한 마을도 21날에 한 번 오는 피커 부름을 전사 줄(`pickDeficitJob_rational`) 앞의 돌 채집 · 석공 줄이 가져가 전사가 0 이었다.
//   PM 결정 "최소는 최소다" — 켬 = 전사 < 평시 목표 ∧ 무기 ≥ 전사 + 1 ∧ 자리면 그 줄들보다 먼저 전사 · 40일 문(Claude 가 단 수)은 안 읽는다 · 기근 블록은 그대로 앞.
// ★묻는 것(결과 · 피커가 돌려준 일): 곳간 넉넉 · 돌 모자람 · 도구 넉넉 · 사람 20 인 시험 마을에서
//   ① 전사 0 · 무기 2 → 켬 = warrior · 끔 = 종전(돌 모자람 줄 forager) ② 무기 0 → 켬도 종전 줄 ③ 전사 = 목표 → 켬도 종전 줄
//   ④ 곳간 30일 밑(기근) → 켬 = 끔(기근 블록이 먼저) ⑤ 곳간 35일(40일 문이 닫히던 자리) · 돌 넉넉 → 켬 = warrior · 끔 ≠ warrior
//   ⑥ 끔 = 손잡이 앞 코드와 하루하루 같은 마을(60날 · 곳간 · 직업 수 바이트 같음) ⑦ 미끼.
// 실행: node scripts/test-t1820-warrior-min.js   (존 안 띄움 · 몇 초)
'use strict';
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const ECON = path.join(ROOT, 'sim', 'economy-sim.js');

if (process.env.T1820_SUB) {   // 아이
  process.env.T1074_FOOD_DEBT = process.env.T1074_FOOD_DEBT || '0'; process.env.T858_NO_SHIELD = process.env.T858_NO_SHIELD || '0'; process.env.T1249_ORE_FIX = process.env.T1249_ORE_FIX || '0';
  const _l = console.log; console.log = () => {};
  const econ = require(process.env.T1820_SUB);
  if (econ.setSeed) econ.setSeed(1);
  const lp = { fertility: 1.2, arable: 1, water: 0.8, wood: 0.5, game: 0.74, stone: 1.0, ore: 0.1, size: 400, baseSize: 400, woodSustain: 5, fishSustain: null, forageSustain: 9.87, marginalQ: 0.497, coastal: false };
  const mk = (o) => { const v = econ.createVillage({ ...lp, name: '시험마을', initialPop: 20 }); v.housing = 40; v._world = { picker: 'rational', day: 1 };
    for (const k of Object.keys(v.storage)) if (/^ore_/.test(k)) v.storage[k] = 0;
    v.storage.tool = 100; v.storage.stone = o.stone; v.storage.weapon = o.weap;
    const fe = econ.totalFoodEquivalent(v); v.storage.food = Math.max(0, (v.storage.food || 0) + (o.days * v.npcs.length - fe));
    for (const n of v.npcs) if (n.currentJob === 'warrior') { v.counts.warrior--; n.currentJob = 'farmer'; v.counts.farmer = (v.counts.farmer || 0) + 1; }
    for (let i = 0; i < o.warr; i++) { const n = v.npcs[i]; v.counts[n.currentJob]--; n.currentJob = 'warrior'; v.counts.warrior = (v.counts.warrior || 0) + 1; }
    return v; };
  const out = {};
  if (process.env.T1820_MODE === 'pick') {
    for (const [k, o] of Object.entries(JSON.parse(process.env.T1820_CASES))) { const v = mk(o); out[k] = { job: econ._pickDeficitJobRationalForTest(v, v._world), fd: +(econ.totalFoodEquivalent(v) / v.npcs.length).toFixed(1), stoneShort: econ.t1363StoneShort ? econ.t1363StoneShort(v) : null }; }
  } else {   // 60날 마을 하루하루(끔 바이트)
    const v = econ.createVillage({ ...lp, name: '시험마을', initialPop: 20 }); v._world = { picker: 'rational', day: 0, autoSwitchInterval: 7 };
    const h = []; for (let d = 1; d <= 60; d++) { v._world.day = d; econ.tickVillage(v, d); h.push(JSON.stringify([v.npcs.length, v.counts, v.storage])); }
    out.h = require('crypto').createHash('sha1').update(h.join('\n')).digest('hex'); out.N = v.npcs.length;
  }
  console.log = _l; console.log(JSON.stringify(out)); process.exit(0);
}

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const CASES = { a: { days: 200, stone: 0, weap: 2, warr: 0 }, b: { days: 200, stone: 0, weap: 0, warr: 0 }, c: { days: 200, stone: 0, weap: 3, warr: 1 }, d: { days: 5, stone: 0, weap: 2, warr: 0 }, e: { days: 35, stone: 500, weap: 2, warr: 0 } };
const run = (on, mod, mode) => { const env = Object.assign({}, process.env, { T1820_SUB: mod || ECON, T1820_MODE: mode || 'pick', T1820_CASES: JSON.stringify(CASES) }); delete env.T1820_WARRIOR_MIN; if (on) env.T1820_WARRIOR_MIN = '1';
  return JSON.parse(execFileSync(process.execPath, [__filename], { env, encoding: 'utf8', cwd: ROOT, timeout: 120000 }).trim().split('\n').pop()); };
console.log('\n=== 전사 최소를 돌 채집 · 석공 줄 앞에서 (T1820) ===\n');
const on = run(true), off = run(false);
const s = (k) => `켬 ${on[k].job} · 끔 ${off[k].job} · 곳간 ${on[k].fd}일`;
ok(on.a.job === 'warrior' && off.a.job !== 'warrior' && on.a.stoneShort === true, '① 곳간 넉넉 · 돌 모자람 · 전사 0 · 무기 2 → 켬 = 전사 · 끔 = 종전 줄', s('a') + ` · 끔 ${off.a.job}(돌 모자람 ${on.a.stoneShort})`);
ok(on.b.job === off.b.job && on.b.job !== 'warrior', '② 무기 0 → 켬도 종전 줄', s('b'));
ok(on.c.job === off.c.job && on.c.job !== 'warrior', '③ 전사 = 목표(1) → 켬도 종전 줄', s('c'));
ok(on.d.job === off.d.job && on.d.job !== 'warrior' && on.d.fd < 30, '④ 곳간 30일 밑 → 켬 = 끔(기근 블록이 먼저)', s('d'));
ok(on.e.job === 'warrior' && off.e.job !== 'warrior' && on.e.fd > 30 && on.e.fd < 40, '⑤ 곳간 35일(40일 문 자리) · 돌 넉넉 → 켬 = 전사 · 끔 = 아님', s('e'));
{ // ⑥ 끔 = 손잡이 앞 코드(이 파일에서 T1820 세 줄을 걷어 낸 사본)와 60날 같은 마을
  const src = fs.readFileSync(ECON, 'utf8');
  const old = src.replace(/\n  \/\/ ★\[T1820 · 2026-12-07[^\n]*\n  \/\/   켬 = 아래 전사 줄[^\n]*\n  if \(T1820_WARRIOR_MIN && [^\n]*\n/, '\n').replace('if (!T1820_WARRIOR_MIN && (counts.warrior', 'if ((counts.warrior').replace('(T1820_WARRIOR_MIN || foodEquiv > N * 40)', 'foodEquiv > N * 40');
  const f = path.join(path.dirname(ECON), `._t1820-old-${process.pid}.js`); fs.writeFileSync(f, old);
  let a = null, b = null; try { a = run(false, null, 'day'); b = run(false, f, 'day'); } finally { fs.rmSync(f, { force: true }); }
  ok(old !== src && !/T1820_WARRIOR_MIN &&|T1820_WARRIOR_MIN \|\|/.test(old) && a.h === b.h, '⑥ 끔(기본) = 손잡이 앞 글자 사본과 60날 바이트 같음', `${a.h.slice(0, 12)} · ${b.h.slice(0, 12)} · 사람 ${a.N}`);
}
{ // ⑦ 미끼 — 옮긴 줄의 손잡이를 false 로 바꾼 사본은 켬에서도 종전 줄(① 이 빨강)
  const src = fs.readFileSync(ECON, 'utf8'), a = "  if (T1820_WARRIOR_MIN && (counts.warrior || 0) < warriorTarget(v)", na = src.split(a).length - 1;
  const f = path.join(path.dirname(ECON), `._t1820-bait-${process.pid}.js`); fs.writeFileSync(f, src.replace(a, "  if (false && (counts.warrior || 0) < warriorTarget(v)"));
  let b = null; try { b = run(true, f); } finally { fs.rmSync(f, { force: true }); }
  ok(na === 1 && b && b.a.job !== 'warrior', '⑦ 미끼 — 옮긴 줄을 끈 사본은 켬에서도 종전 줄(① 이 빨강)', `바꾼 자리 ${na} · 미끼 ${b && b.a.job}`);
}
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
