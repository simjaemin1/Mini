#!/usr/bin/env node
// @bait 2
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// === scripts/test-t1743-mine-nobody.js — 판 자 전용: 몸 없는 광부는 식이 캔다(`T1743_MINE_NOBODY` · 끔 기본) ===
//
// ★지키는 것(존을 부팅하지 않는다 — econ 정본 함수를 그대로 부른다 · 아이 판: 끔 · 켬 · 켬 아닌 글자 · 미끼):
//   ① 손잡이 — `'1'` 만 켬(없음 · '0' · '' · 'true' = 끔) · 끔이면 실제 호스트의 광부 식 문은 몸 수와 무관하게 닫힘(종전)
//   ② 켬 · 실제 호스트 — 마을 안 광부 차례로 앞의 `_t1743Bodies` 명은 닫힘(몸이 캔다) · 나머지는 열림(식) · 몸 수 칸이 없는 날은 닫힘(종전)
//      몸 수 ≥ 광부 수(제품 몸 무제한)면 모두 닫힘 = 바뀌는 것 0
//   ③ 랩(호스트 등록 없음)은 켬이어도 광부 식이 열림 그대로 · 다른 직업(어부)은 손잡이와 무관
//   ④ 호스트 줄(글자) — `_lifeHandsIn` 머리(`_t1196Seats` 다음)에 `_t1743Mark(vil)` · 일괄이 몸 없는 광부 수(`_nCut`)만큼 깎는다 · 번들에 손잡이가 실렸다
//   ⑤ 미끼(사본 — 정본 파일 무변 · 한 줄만 바꿔 싣는다) — 각각 빨강:
//      `ignorebodies`(몸 수를 안 봄 — 켬이면 몸 있는 광부도 식이 캠 = 두 번 넣기) · `offleak`(끔에서도 몸 없는 광부 술어가 참)
//
// 실행: node scripts/test-t1743-mine-nobody.js
'use strict';
const path = require('path');
const fs = require('fs');
const assert = require('assert');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const ARMRAW = process.env.T1743_HARNESS_ARM, ARM = ARMRAW != null && ARMRAW.startsWith('arm:') ? ARMRAW.slice(4) : null, MUT = process.env.T1743_MUTANT || '';

if (ARM !== null) {
  delete process.env.T1743_MINE_NOBODY;
  if (ARM !== 'off') process.env.T1743_MINE_NOBODY = ARM === 'on' ? '1' : ARM;   // 'true' · '0' · '' 은 끔이어야
  process.env.ENABLE_VILLAGES = '0';
  if (MUT) {
    const M = require('module'), old = M._extensions['.js'];
    const R = {
      ignorebodies: ['sim/economy-sim.js', '  return k >= v._t1743Bodies;', '  return true;'],
      offleak: ['sim/economy-sim.js', "  if (!T1743_MINE_NOBODY || !v || !npc || !(typeof v._t1743Bodies === 'number')) return false;", "  if (!v || !npc || !(typeof v._t1743Bodies === 'number')) return false;"],
    }[MUT];
    assert(R, '미끼 모름 ' + MUT);
    M._extensions['.js'] = function (m, f) {
      if (f !== path.join(ROOT, R[0])) return old(m, f);
      const x = fs.readFileSync(f, 'utf8');
      assert(x.includes(R[1]), '미끼 자리 없음 ' + MUT);
      m._compile(x.replace(R[1], R[2]), f);
    };
  }
  const E = require(path.join(ROOT, 'sim', 'economy-sim'));
  let pass = 0, fail = 0;
  const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  ✗ ' + m); } };
  const on = ARM === 'on';
  const W = {}; E.bindProductionActs(W);                        // 실제 호스트 세계
  const L = {};                                                 // 랩 세계(등록 없음)
  const mk = (world, bodies) => { const a = { currentJob: 'farmer' }, m1 = { currentJob: 'miner' }, m2 = { currentJob: 'miner' }, m3 = { currentJob: 'miner' };
    const v = { _world: world, npcs: [a, m1, m2, m3], storage: {} }; if (bodies != null) v._t1743Bodies = bodies; return { v, m1, m2, m3 }; };
  ok(E.T1743_MINE_NOBODY === on, `① 손잡이 글자 '${ARM}' → ${on ? '켬' : '끔'}`);
  for (const b of [0, 1, 2, 3, 9, null]) {
    const { v, m1, m2, m3 } = mk(W, b);
    const open = [m1, m2, m3].map((m) => !E.productionFormulaOff(v, 'miner', m));
    const want = (on && b != null) ? [0 >= b, 1 >= b, 2 >= b] : [false, false, false];
    ok(JSON.stringify(open) === JSON.stringify(want), `②${on ? '' : '①'} 호스트 · 몸 ${b} → 식 열림 ${JSON.stringify(open)}(기대 ${JSON.stringify(want)})`);
    ok([m1, m2, m3].every((m) => E.t1743FormulaMiner(v, m) === (on && b != null && [m1, m2, m3].indexOf(m) >= b)), `② 술어 = 마을 안 광부 차례 ≥ 몸 수(몸 ${b})`);
    ok(E.productionFormulaOff(v, 'miner') === true, `② 사람 없이 묻는 자리(호스트 쪽 갈래)는 종전대로 닫힘(몸 ${b})`);
  }
  { const { v, m3 } = mk(L, 0); ok(E.productionFormulaOff(v, 'miner', m3) === false, '③ 랩(등록 없음) 광부 식 열림 그대로'); }
  { const { v, m3 } = mk(W, 0); ok(E.productionFormulaOff(v, 'fisher', m3) === !!E.T312_FISH_ACT, '③ 어부는 손잡이와 무관'); }
  console.log(`  ${ARM}${MUT ? ' · 미끼 ' + MUT : ''}: ${pass}/${fail}`);
  process.exit(fail ? 1 : 0);
}

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m); } };
const run = (arm, mut) => {
  const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T1743_HARNESS_ARM: 'arm:' + arm, T1743_MUTANT: mut || '' }), encoding: 'utf8', maxBuffer: 1 << 26 });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
};
console.log('=== T1743 판 자 전용 — 몸 없는 광부는 식이 캔다 ===');
for (const arm of ['off', 'on', 'true', '0', '']) { const r = run(arm); if (r.code !== 0) process.stdout.write(r.out); ok(r.code === 0, `아이 판 '${arm}' 초록`); }
// ④ 호스트 줄(글자)
const VS = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
ok(/function _lifeHandsIn\(vil\) \{\n(?:  [^\n]*\n){0,3}  _t1743Mark\(vil\);/.test(VS), '④ `_lifeHandsIn` 머리(`_t1196Seats` 다음 · econ 틱 앞)에 `_t1743Mark(vil)`');
ok(VS.includes('const teams = Math.max(1, Math.ceil(_nCut / MINE_TEAM));') && VS.includes('const _cutSkip = _t1743N != null ? !(_t1743N > 0) : _t724Skip, _nCut = _t1743N != null ? _t1743N : nMiner;'), '④ 일괄 = 몸 없는 광부 수만큼(끔 = 종전 `nMiner` · `_t724Skip`)');
const B = fs.readFileSync(path.join(ROOT, 'sim', 'economy-engine.browser.js'), 'utf8');
ok(B.includes('T1743_MINE_NOBODY') && B.includes('function t1743FormulaMiner'), '④ 번들에 손잡이가 실렸다');
console.log('미끼(각각 빨강이어야):');
{ const r = run('on', 'ignorebodies'); ok(r.code !== 0, '미끼 ignorebodies — 몸 수 술어를 늘 참으로 바꾼 사본(켬) → 빨강 · 바꾼 자리 1'); }
{ const r = run('off', 'offleak'); ok(r.code !== 0, '미끼 offleak — 손잡이 문을 뺀 사본(끔) → 빨강 · 바꾼 자리 1'); }
console.log(`\n=== ${pass} 통과 · ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
