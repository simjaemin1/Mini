#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1649-price-flow.js — 먹을 것 값표 = φ × 열량 하나의 값(곳간 + T 날 흐름) × 식단 몫 m_g [T1649 2026-12-06 · S5] ==
//
// ★사건(T1637 회부 ②): 물고기 · 고기는 잡힌 날 다 먹혀 곳간이 늘 0 — 값표가 sEff = max(0.1, 곳간)으로 읽어 상한에 붙었다(물고기 ÷ 식량 38.9).
//   고침(손잡이 `T1649_PRICE_FLOW='1'` · 끔 기본): v2 `_t1649Params` — 쓸 열량 ÷ 댈 열량(같은 날 수 T · 썩음은 곳간 항에만) · 식단 몫 m_g ∝ w ÷ (w + s).
//
// ★재는 것(아이 프로세스 · 손잡이는 실을 때 읽힌다 · 미끼는 실을 때 v2 글자를 바꾼다):
//   ① 흐름 ↑ → 값 ↓(물고기 어제 든 양을 늘리면 물고기 값이 내려간다)
//   ② 먹는 사람 ↑ → 값 ↑(인구를 늘리면 열량 값이 오른다)
//   ③ 곳간이 덜 썩으면 ↓(물고기 썩음 율을 낮춘 사본 — 같은 곳간에서 값이 내려간다)
//   ④ 재고 0 근처 튀는 자리 0 — 물고기 곳간 0 · 0.01 · 0.1 · 1(흐름 있음) 값이 이어진다 · 끝이 있다 · 끔은 곳간 0 에서 상한에 붙는다(종전 — 고친 까닭)
//   ⑤ 단위 — 곳간 · 흐름 · 인구를 다 두 배로 해도 값이 같다(값은 비만 읽는다)
//   ⑥ 식단 몫 — 고르게 대면 다 1 · 없는 군이 가장 비싸다 · 끝 = 1 + s ÷ w 안 · Σ s m = 1
//   ⑦ 먹지 않는 품목(나무)은 켬 · 끔 같은 값(이 카드 밖)
//   미끼 둘(바꾼 자리 1곳 세기 · 빨강 줄 단언): (1) 곳간 항의 썩음을 뺀 사본 → ③ 빨강 (2) 재고 바닥 0.1 을 되살린 사본(sEff = max(0.1, 곳간)) → ④ 빨강.
//
// 실행: node scripts/test-t1649-price-flow.js
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

if (process.env.T1649_CHILD) {
  const MUT = process.env.T1649_MUT ? JSON.parse(process.env.T1649_MUT) : null;
  const DEC = process.env.T1649_DEC || null;   // ③ — 물고기 썩음 율을 바꾼 세계
  const Module = require('module'); const _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename.endsWith(path.join('sim', 'economy-sim-v2.js'))) {
      if (MUT) { const n = content.split(MUT[0]).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ mutErr: n })); process.exit(0); } content = content.replace(MUT[0], MUT[1]); globalThis.__mutN = n; }
      if (DEC) content = content.replace('meat: 0.0005, fish: 0.0005,', 'meat: 0.0005, fish: ' + DEC + ',');
      content += '\nmodule.exports.__t1649 = { target: _targetV2, ctx: _targetCtxV2, price: _priceFromV2, K: (typeof _t1649K === "function" ? _t1649K : null) };';
    }
    return _c.call(this, content, filename);
  };
  const E = require(path.join(ROOT, 'sim', 'economy-sim.js'));
  const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2.js'));
  const X = V2.__t1649;
  const out = { mut: globalThis.__mutN || 0, on: !!E.T1649_PRICE_FLOW };
  const mk = (pop, st, y) => {
    const v = E.createVillage({ name: '시험', initialPop: pop, fertility: 1, water: 0.5, game: 0.6, wood: 1, ore: 0.5, stone: 0.25 });
    v.storage = Object.assign({}, v.storage, { food: 0, fish: 0, meat: 0, fruit: 0, vegetable: 0, mushroom: 0, wheat: 0, rice: 0, barley: 0 }, st);
    v._t1649Y = Object.assign({}, y); return v;
  };
  const px = (v, r) => X.price(X.target(v, r, X.ctx(v)));
  const ST = { food: 300, fish: 0, meat: 5, fruit: 20 }, Y = { food: 8, fish: 3, meat: 1, fruit: 2 };
  // ①
  out.flow = [0, 1, 3, 9, 27].map((f) => px(mk(20, ST, Object.assign({}, Y, { fish: f })), 'fish'));
  // ②
  out.pop = [10, 20, 40].map((p) => px(mk(p, ST, Y), 'food'));
  // ③ — 같은 곳간(물고기 곳간 큼 · 흐름 0)에서의 값(부모가 썩음 율만 다른 두 아이를 견준다)
  out.dec = px(mk(20, Object.assign({}, ST, { fish: 200 }), Object.assign({}, Y, { fish: 0 })), 'fish');
  // ④
  out.near = [0, 0.01, 0.1, 1].map((s) => px(mk(20, Object.assign({}, ST, { fish: s }), Y), 'fish'));
  out.zero = px(mk(20, ST, Object.assign({}, Y, { fish: 0 })), 'fish');   // 곳간 0 · 흐름 0 — 다른 먹을 것은 있다
  const tz = X.target(mk(20, ST, Object.assign({}, Y, { fish: 0 })), 'fish', X.ctx(mk(20, ST, Object.assign({}, Y, { fish: 0 }))));
  out.cap = tz.base * tz.maxAdj; out.food = px(mk(20, ST, Y), 'food'); out.food0 = px(mk(20, ST, Object.assign({}, Y, { fish: 0 })), 'food');
  // ⑤
  const dbl = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, 2 * x]));
  out.unit = ['food', 'fish', 'meat', 'fruit'].map((r) => [px(mk(20, ST, Y), r), px(mk(40, dbl(ST), dbl(Y)), r)]);
  // ⑥
  if (X.K) {
    const even = mk(20, {}, { food: 1, fish: 1, meat: 1, fruit: 2.5, vegetable: 2.5, mushroom: 1 / 0.3 });   // 곳간 0 · 흐름만 — 군마다 같은 열량
    out.mEven = X.K(even).m;
    const K = X.K(mk(20, ST, Y)); out.m = K.m; out.s = K.s; out.S = K.S;
  }
  // ⑦
  out.wood = px(mk(20, Object.assign({}, ST, { wood: 3 }), Y), 'wood');
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}

function child(env) {
  const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T1649_CHILD: '1' }, env), encoding: 'utf8', maxBuffer: 1 << 26 });
  const line = (r.stdout || '').trim().split('\n').pop();
  try { return JSON.parse(line); } catch (e) { return { err: (r.stderr || '').slice(-400) || line }; }
}
const ON = { T1649_PRICE_FLOW: '1' }, OFF = { T1649_PRICE_FLOW: '' };
const mono = (a, dir) => a.every((x, i) => i === 0 || (dir < 0 ? x < a[i - 1] : x > a[i - 1]));
const fmt = (a) => JSON.stringify(a.map((x) => +(+x).toPrecision(4)));
const W = 1 / 6;

console.log('=== T1649 먹을 것 값표 — 곳간 + 흐름 · 열량 하나 · 식단 몫 ===');
const A = child(ON);
if (A.err) { ok(false, '아이(켬)가 섰다', A.err); }
else {
  ok(A.on === true, '켬 아이가 손잡이를 읽었다');
  ok(mono(A.flow, -1), '① 흐름 ↑ → 물고기 값 ↓(어제 든 물고기 0 · 1 · 3 · 9 · 27)', fmt(A.flow));
  ok(mono(A.pop, +1), '② 먹는 사람 ↑ → 식량 값 ↑(인구 10 · 20 · 40)', fmt(A.pop));
  const ratios = A.near.slice(1).map((x, i) => Math.max(x / A.near[i], A.near[i] / x));
  ok(A.near.every((x) => isFinite(x) && x > 0 && x < A.cap / 10) && Math.max(...ratios) < 1.05 && mono(A.near, -1), '④ 물고기 곳간 0 · 0.01 · 0.1 · 1(흐름 있음) — 값이 이어지고(걸음 < 5 %) 곳간이 늘면 내린다 · 상한의 1/10 밑', fmt(A.near));
    ok(isFinite(A.zero) && A.zero < A.cap / 10 && A.zero <= A.food0 * (1 + 1 / W) * 1.0001 && A.zero > A.food0, '④ 곳간 0 · 흐름 0 인 물고기 — 끝이 있다(상한의 1/10 밑 · 같은 마을 식량 값 × (1 + 1 ÷ w) 안 · 식량보다 비싸다)', `물고기 ${(+A.zero).toPrecision(4)} · 식량 ${(+A.food0).toPrecision(4)} · 상한 ${(+A.cap).toPrecision(4)}`);
  ok(A.unit.every(([a, b]) => Math.abs(a / b - 1) < 1e-9), '⑤ 곳간 · 흐름 · 인구를 다 두 배로 — 값이 같다', JSON.stringify(A.unit.map(([a, b]) => +(a / b).toFixed(12))));
  if (A.mEven) {
    ok(Object.values(A.mEven).every((x) => Math.abs(x - 1) < 1e-9), '⑥ 고르게 대는 마을 — 식단 몫 다 1', JSON.stringify(A.mEven));
    const s = {}; let S = 0; for (const g in A.s) S += A.s[g]; for (const g of Object.keys(A.m)) s[g] = (A.s[g] || 0) / S;
    const absent = Object.keys(A.m).filter((g) => !(s[g] > 0)), mx = Math.max(...Object.values(A.m));
    const sum = Object.keys(A.m).reduce((a, g) => a + s[g] * A.m[g], 0);
    const bound = Object.keys(A.m).every((g) => Object.keys(A.m).every((h) => A.m[g] / A.m[h] <= (W + s[h]) / W * (1 + 1e-9)));
    ok(absent.length > 0 && absent.every((g) => Math.abs(A.m[g] - mx) < 1e-12) && Math.abs(sum - 1) < 1e-9 && bound, '⑥ 없는 군이 가장 비싸다 · Σ s m = 1 · m 비 ≤ (w + s) ÷ w', `없는 군 ${absent.join(',')} · Σ ${sum.toFixed(9)}`);
  } else ok(false, '⑥ `_t1649K` 가 있다');
}
const A3 = child(Object.assign({}, ON, { T1649_DEC: '0.0001' }));
ok(!A.err && !A3.err && A3.dec < A.dec, '③ 곳간이 덜 썩는 세계(물고기 0.0005 → 0.0001) — 같은 곳간에서 값이 내린다', `${(+A.dec).toPrecision(5)} → ${(+A3.dec).toPrecision(5)}`);
const B = child(OFF);
ok(!B.err && B.on === false && B.flow.every((x) => x === B.flow[0]), '끔 — 손잡이 안 읽음 · 물고기 값이 흐름을 안 읽는다(종전 길 — 곳간만)', fmt(B.flow || []));
ok(!B.err && !A.err && A.wood === B.wood, '⑦ 먹지 않는 품목(나무)은 켬 · 끔 같은 값', `${A.wood} · ${B.wood}`);

// ── 미끼 ──
const m1 = child(Object.assign({}, ON, { T1649_MUT: JSON.stringify(['* Math.pow(1 - (DECAY_V2[r] || 0), T)', '* 1']) }));
const m1d = child(Object.assign({}, ON, { T1649_DEC: '0.0001', T1649_MUT: JSON.stringify(['* Math.pow(1 - (DECAY_V2[r] || 0), T)', '* 1']) }));
ok(m1.mut === 1 && !(m1d.dec < m1.dec), `미끼 ① 곳간 항의 썩음을 뺀 사본 — ③ 줄이 빨강(바꾼 자리 ${m1.mut})`, `${m1.dec} → ${m1d.dec}`);
const m2 = child(Object.assign({}, ON, { T1649_MUT: JSON.stringify(['target: K.Tc / phi, sEff: K.S / phi,', 'target: K.Tc / phi, sEff: Math.max(0.1, v.storage[r] || 0),']) }));
{ const rt = (m2.near || []).slice(1).map((x, i) => Math.max(x / m2.near[i], m2.near[i] / x)); ok(m2.mut === 1 && !(Math.max(...rt) < 1.05 && m2.near.every((x) => x < m2.cap / 10)), `미끼 ② 재고 바닥 0.1 을 되살린 사본 — ④ 이어짐 줄이 빨강(바꾼 자리 ${m2.mut})`, fmt(m2.near || [])); }

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
