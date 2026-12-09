#!/usr/bin/env node
// @regress
// @bait 3
'use strict';
// === scripts/test-t1995-tool-use-floor.js — T1995 연장 값 바닥(`T1995_TOOL_USE_FLOOR` · 끔 기본 · `'1'` 만 켬) ===
//   연장 결손(도구 쓰는 일꾼 > 곳간 연장)인 마을은 연장 한 자루 값을 "쓰는 값"(`t1580ToolGain(v)` × 그 마을 먹을 것 값) 밑으로 안 매긴다 —
//   그림자 값(`computeShadowPrices` · `shadowPricesOf`)과 파는 쪽 정산(`_impactBuyV2`) 두 곳.
//   ① 끔(미설정 · `=0` · 숫자 아님) = 바닥 없음 — 결손 마을 연장 값이 바닥 아래로 남고 셈 칸이 다 0 · 켬과 결손 없는 마을 값표 · 정산이 같다.
//   ② 켬 — 결손 마을: 세 연장 그림자 값 ≥ 바닥 · 정산 한 자루 평균 값 ≥ 바닥 · 같은 예산에 파는 양 ≤ 끔 · 못 판 몫이 셈에.
//   ③ 켬 — 결손 없는 마을: 값표 전체 · 정산이 끔과 같다(바이트).
//   ④ 플레이어 길(`shadowPricesOf` 두 칸 — 거래소 견적이 읽는 칸)이 전 표(`computeShadowPrices`)의 그 칸과 같은 수(켬 · 끔).
//   ⑤ 번들 · 랩 두 장에 같은 손잡이 글자.
//   ⑥ [T2000] `=sell` — 정산 바닥은 `=1` 과 같은 답(결손 마을 평균 ≥ 바닥 · 파는 양 ≤ 끔) · 그림자 값 표(두 마을 전체)는 끔과 같음 ·
//      플레이어 길(`server/trade.js planSliced` — 먹을 것을 내고 연장을 받음)의 첫 조각이 매긴 연장 값 ≥ 바닥(끔은 바닥 아래) · 결손 없는 마을 견적은 끔과 같음.
//   미끼 셋(제품 한 곳씩 · 자식 프로세스): nobuy  정산 바닥을 뺀 사본 → ② 빨강 · nogap  결손 조건을 뺀 사본 → ③ 빨강 · noquote  견적 받을 값 바닥을 뺀 사본(`server/trade.js`) → ⑥ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  nobuy: { file: 'sim/economy-sim-v2.js', from: "if (T1995_TOOL_USE_FLOOR && _T1995_TOOLS[r]) { const f = _t1995Buy(", to: "if (false && _T1995_TOOLS[r]) { const f = _t1995Buy(" },
  nogap: { file: 'sim/economy-sim-v2.js', from: "  if (!(v1.t1580ToolGap(v) > 0)) return 0;\n", to: "\n" },
  noquote: { file: 'server/trade.js', from: "pB = _t2000Take(econV2, v, takeRes, +p[takeRes] || 0);", to: "pB = +p[takeRes] || 0;" },
};
const TOOLS = ['tool', 'bronze_tool', 'iron_tool'];
if (process.argv.includes('--worker')) {
  const bait = process.env.T1995_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T1995_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const V2 = require('../sim/economy-sim-v2'), v1 = require('../sim/economy-sim');
  const w = V2.createWorldV2({ seed: 7, villageCount: 7, picker: 'rational' });
  for (let d = 0; d < 20; d++) V2.tickWorldV2(w);
  const [gv, nv] = [w.villages[0], w.villages[1]];
  // 결손 마을: 곳간 연장을 일꾼의 4할로(돌 석기 · 청동 · 철 나눠) — 결손 > 0
  const deps = (() => { let n = 0; for (const j in gv.counts || {}) { const jd = v1.JOBS[j]; if (jd && jd.toolDependent) n += gv.counts[j] || 0; } return n; })();
  gv.storage.tool = deps * 0.3; gv.storage.bronze_tool = deps * 0.1; gv.storage.iron_tool = 0;
  nv.storage.tool = Math.max(nv.storage.tool || 0, 200);
  const r6 = (x) => Math.round(x * 1e6) / 1e6;
  const one = (v) => {
    const all = V2.computeShadowPrices(v), two = V2.shadowPricesOf(v, ['tool', 'food']), three = V2.shadowPricesOf(v, ['bronze_tool', 'grain']);
    const buys = {};
    for (const r of ['tool', 'bronze_tool']) for (const b of [1, 5, 40]) { const q = V2._impactBuyV2(v, r, b, 0); buys[r + ':' + b] = { qty: q.qty, cost: q.cost }; }
    const T = require('../server/trade.js'), s = T.CFG.SPREAD;
    const sl = (r) => { const pl = T.planSliced(V2, v, 'food', r, 2, 1e9); const pf = all.food; return pl.ratio > 0 ? pf * (1 - s) / ((1 + s) * pl.ratio) : null; };   // 첫 조각이 매긴 받을 것 한 단위 값
    return { gap: v1.t1580ToolGap(v), X: V2.t1995Floor ? V2.t1995Floor(v) : null, all, two, three, buys, q: { tool: sl('tool'), bronze_tool: sl('bronze_tool') } };
  };
  const out = { on: V2.T1995_TOOL_USE_FLOOR, mode: V2.T1995_MODE, g: one(gv), n: one(nv), stat: V2.t1995Stat() };
  process.stdout.write('\n@@T1995@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env); delete env.T1995_TOOL_USE_FLOOR; delete env.T1995_BAIT;
  if (flag != null) env.T1995_TOOL_USE_FLOOR = flag; if (bait) env.T1995_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 28 });
  const i = (r.stdout || '').indexOf('@@T1995@@');
  if (i < 0) throw new Error('일꾼 출력 없음: ' + (r.stderr || '').slice(-400));
  return { o: JSON.parse(r.stdout.slice(i + 9)), stderr: r.stderr || '' };
}
const EPS = 1e-9;
const A = {
  off: (o, on) => {
    assert.strictEqual(o.on, false);
    for (const k in o.stat) assert.strictEqual(o.stat[k], 0, '셈 ' + k + ' = 0');
    assert(o.g.gap > 0 && o.g.X > 0, '결손 마을이 서 있다');
    assert(o.g.all.tool < o.g.X, '끔 = 결손 마을 연장 값이 바닥 아래로 남는다');
    assert.deepStrictEqual(o.n, on.n, '끔 = 켬의 결손 없는 마을과 같다');
  },
  onGap: (o, off) => {
    assert.strictEqual(o.on, true);
    for (const r of TOOLS) assert(o.g.all[r] >= o.g.X - EPS, r + ' 그림자 값 ≥ 바닥');
    for (const k in o.g.buys) {
      const b = o.g.buys[k], b0 = off.g.buys[k];
      assert(b.qty <= b0.qty + EPS, k + ' 같은 예산에 파는 양 ≤ 끔');
      if (b.qty > 0) assert(b.cost / b.qty >= o.g.X - 1e-7, k + ' 한 자루 평균 ≥ 바닥');
    }
    assert(o.stat.bindN > 0 && o.stat.heldQ > 0, '못 판 몫이 셈에');
    for (const k in o.g.all) if (!TOOLS.includes(k)) assert.strictEqual(o.g.all[k], off.g.all[k], k + ' 다른 품목 무변');
  },
  onNoGap: (o, off) => { assert.strictEqual(o.n.gap, 0); assert.deepStrictEqual(o.n.all, off.n.all, '값표 같음'); assert.deepStrictEqual(o.n.buys, off.n.buys, '정산 같음'); },
  sell: (o, off, on1) => {
    assert.strictEqual(o.mode, 'sell');
    assert.deepStrictEqual(o.g.all, off.g.all, '결손 마을 그림자 값 표 = 끔'); assert.deepStrictEqual(o.n.all, off.n.all, '결손 없는 마을 그림자 값 표 = 끔');
    assert.deepStrictEqual(o.g.buys, on1.g.buys, '정산 = `=1` 과 같은 답'); assert.deepStrictEqual(o.n.buys, off.n.buys, '결손 없는 마을 정산 = 끔');
    for (const r of ['tool', 'bronze_tool']) { assert(off.g.q[r] < o.g.X - 1e-9, r + ' 끔 견적은 바닥 아래(자명 통과 금지)'); assert(o.g.q[r] >= o.g.X * (1 - 1e-9), r + ' sell 견적 받을 값 ≥ 바닥'); }
    assert.deepStrictEqual(o.n.q, off.n.q, '결손 없는 마을 견적 = 끔');
    assert(o.stat.qBind > 0 && o.stat.pxN === 0, '견적 바닥이 걸리고 그림자 값 바닥은 안 불림');
  },
  player: (o) => { for (const m of ['g', 'n']) { const M = o[m]; assert.strictEqual(M.two.tool, M.all.tool); assert.strictEqual(M.two.food, M.all.food); assert.strictEqual(M.three.bronze_tool, M.all.bronze_tool); assert.strictEqual(M.three.grain, M.all.grain); } },
};
console.log('=== test-t1995-tool-use-floor ===');
const Ru = run(null), R0 = run('0'), Rx = run('abc'), R1 = run('1');
console.log('  결손 마을 바닥', R1.o.g.X.toFixed(3), '· 끔 tool', R0.o.g.all.tool.toFixed(3), '→ 켬', R1.o.g.all.tool.toFixed(3), '· 셈', JSON.stringify(R1.o.stat));
check('① 미설정 = 끔(셈 0 · 결손 마을 값 바닥 아래 · 결손 없는 마을 켬과 같음)', () => A.off(Ru.o, R1.o));
check('① `=0` · 숫자 아님 = 미설정과 같은 답', () => { assert.deepStrictEqual(R0.o, Ru.o); assert.deepStrictEqual(Rx.o, Ru.o); });
check('② 켬 — 결손 마을 연장 값 · 정산 ≥ 바닥 · 파는 양 ≤ 끔 · 못 판 몫 셈', () => A.onGap(R1.o, R0.o));
check('③ 켬 — 결손 없는 마을 값표 · 정산 = 끔', () => A.onNoGap(R1.o, R0.o));
check('④ 플레이어 길(두 칸 값) = 전 표 그 칸(켬 · 끔)', () => { A.player(R1.o); A.player(R0.o); });
const Rs = run('sell');
check('⑥ [T2000] `=sell` — 정산 = `=1` · 그림자 값 표 = 끔 · 플레이어 견적 받을 연장 값 ≥ 바닥', () => A.sell(Rs.o, R0.o, R1.o));
check('④ `=sell` 에서도 플레이어 길 두 칸 값 = 전 표 그 칸', () => A.player(Rs.o));
check('⑤ 번들 · 랩 두 장에 같은 손잡이 글자', () => {
  const needle = 'function _t1995Buy(v, P, S, s0, budget, cap, qty0) {';
  for (const f of ['sim/economy-engine.browser.js', 'lab/마을실험실.html', 'lab/전쟁실험실.html']) assert(fs.readFileSync(path.join(ROOT, f), 'utf8').includes(needle), f);
});
function baitRed(b, fn, flag) {
  const r1 = run(flag || '1', b);
  assert(r1.stderr.includes('T1995_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다');
  let red = false; try { fn(r1.o); } catch (e) { red = true; }
  assert(red, '빨강이어야 한다');
}
check('미끼 nobuy — 바꾼 자리 1곳(정산 바닥 뺌): ② 빨강', () => baitRed('nobuy', (o) => A.onGap(o, R0.o)));
check('미끼 nogap — 바꾼 자리 1곳(결손 조건 뺌): ③ 빨강', () => baitRed('nogap', (o) => A.onNoGap(o, R0.o)));
check('미끼 noquote — 바꾼 자리 1곳(견적 받을 값 바닥 뺌): ⑥ 빨강', () => baitRed('noquote', (o) => A.sell(o, R0.o, R1.o), 'sell'));
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
