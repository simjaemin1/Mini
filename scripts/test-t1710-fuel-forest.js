#!/usr/bin/env node
// @regress
// @bait 3   ← [T1383] 미끼 표지 — 미끼 판정 줄에 바꾼 자리 수(뜻 그대로)
'use strict';
// === scripts/test-t1710-fuel-forest.js — T1710: 사람 수 상한의 연료 칸이 숲을 읽는다(손잡이 `T1710_FUEL_FOREST` · 끔 기본) ===
//   식(sim/economy-sim.js `T1710` 블록 머리 주석): 켬 = 연료 칸의 나무 몫 `_woodCapRaw`(단/날) = min(ⓐ 닿는 숲이 한 해 대는 양 ÷ 365, ⓑ 사람 × 하루 몫 H)
//     ⓐ = Σ종 (숲 표 `sim/t1650-forest.json` 그 마을 종별 그루) × 큰 나무 19.5 kg ÷ 그 종 성목 해 × k ÷ 3 kg — 끔 = 종전 줄(나무꾼 일자리 × 0.9 × land.wood).
//   하네스는 ⓐ 를 **제품과 따로** 다시 센다(성목 해 = server/trees.json `mature` 그대로 — 랩 기본 `T135_MATURE=lab` 길 · 큰 나무 kg = T1617 r 띠 평균을 다시 셈).
//   K 셈 안의 실제 값은 랩 판(`scripts/t17-metrics.js` 3날)에 이 파일을 `-r` 로 얹어 :`_fuelKraw` 줄 뒤에서 `_woodCapRaw` 를 적어 읽는다(제품 글자 무변 — 메모리 안에서만 덧붙임).
//   ① 끔(손잡이 없음 · '0' · 'yes') = K 의 나무 몫이 종전 식(일자리 × 0.9 × land.wood)과 마을마다 같다(51/51 · 3날)
//   ② 켬(땔감 고증 · k 16) = K 의 나무 몫이 독립 재계산 min(ⓐ, ⓑ)와 같다(51/51 · 3날 · 상대 1e-9)
//   ③ 켬 k 32 의 ⓐ = k 16 의 두 배(마을마다) · ④ 일손이 모자라면(사람 × H < ⓐ) 일손 쪽 · ⑤ 숲이 그대로면 나무꾼 일자리(땅 크기 · land.wood)가 바뀌어도
//      나무 몫이 같다(종전 식은 바뀐다 — 대조) · ⑥ k 0(T341 길) · 표에 없는 마을 = null(종전 줄) · ⑦ `land.woodSustain` 은 min 으로만 걸린다(글자)
//   ⑧ 미끼 셋(사본 · 메모리 안 글자 바꿈) — (가) 끔이 새는 사본(손잡이 없어도 켬) → ① 빨강 / (나) k 를 안 곱한 사본 → ② · ③ 빨강 / (다) 일손 min 을 뺀 사본 → ④ 빨강
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), SIM = path.join(ROOT, 'sim', 'economy-sim.js');

// ── 자식(프리로드) 길: 제품 글자에 적는 줄 하나 + 미끼 바꿈 ───────────────────────────────
const BAITS = {
  ga: ["const _t1710W = T1710_FUEL_FOREST ? t1710FuelWood(v) : null;", "const _t1710W = true ? t1710FuelWood(v) : null;"],
  na: ["  return Y * k / t1617Trees().U / T1642.YEAR_D;", "  return Y * 1 / t1617Trees().U / T1642.YEAR_D;"],   // ★[T1734] 숲 하루 양이 `t1710ForestDay` 로 나뉨 — 같은 식 글자
  da: ["return per > 0 ? Math.min(forest, N * per) : forest;", "return forest;"],
};
if (process.env.T1710_H_CHILD === '1' && require.main !== module) {
  const Module = require('module'), orig = Module._extensions['.js'];
  const CAP = "  const _fuelKraw = woodCapFlow / fuelNeedPC;";
  Module._extensions['.js'] = function (m, fn) {
    if (fn === SIM) {
      let s = fs.readFileSync(fn, 'utf8');
      const sub = (a, b) => { const i = s.indexOf(a); if (i < 0 || s.indexOf(a, i + 1) >= 0) throw new Error('t1710 하네스: 자리 못 찾음/둘 — ' + a.slice(0, 60)); s = s.replace(a, () => b); };
      sub(CAP, CAP + " if (global.__T1710CAP) global.__T1710CAP(v, _woodCapRaw);");
      const b = process.env.T1710_BAIT && BAITS[process.env.T1710_BAIT]; if (b) sub(b[0], b[1]);
      return m._compile(s, fn);
    }
    return orig(m, fn);
  };
  const OUT = process.env.T1710_H_OUT, rows = {}; let V1 = null;
  global.__T1710CAP = (v, w) => {
    if (!V1) V1 = require(SIM);
    const jc = V1.jobCapacity(v).lumberjack || 0;
    rows[v.name] = { w, old: jc * 0.9 * (v.land.wood || 0), N: (v.npcs || []).length, per: +v._t1642Per || 0 };
  };
  process.on('exit', () => {
    if (!V1) V1 = require(SIM);
    const F = {}, T = require(path.join(ROOT, 'sim', 't1650-forest.json')).villages;
    for (const name of Object.keys(T)) {
      const a = V1.t1710FuelWood({ name, npcs: [], _t1642Per: 0 });
      const b = V1.t1710FuelWood({ name, npcs: new Array(10), _t1642Per: 1e-6 });
      F[name] = { a, b };
    }
    F.__none = V1.t1710FuelWood({ name: '__없는마을__', npcs: [], _t1642Per: 0 });
    const n0 = Object.keys(T)[0], L = (size, wood) => ({ size, wood, arable: 0.5, fertility: 0.5, water: 0, game: 0 });
    F.__land = [V1.t1710FuelWood({ name: n0, npcs: [], _t1642Per: 0, land: L(10, 0.3) }), V1.t1710FuelWood({ name: n0, npcs: [], _t1642Per: 0, land: L(40, 0.9) })];
    fs.writeFileSync(OUT, JSON.stringify({ on: V1.T1710_FUEL_FOREST, rows, F }));
  });
  return;
}

// ── 본 하네스 ─────────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0; const bad = [];
const ok = (c, m) => { if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; bad.push(m); console.log('  ✗ ' + m); } };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1710-'));
const CACHE = path.join(os.tmpdir(), 't1710-seedcache.json');   // 랩 교역 거리 캐시(첫 자식이 굽고 나머지가 읽는다 — 판 값 무변)
const BASE = { T1617_WOOD_DAY: '2', T1642_WOOD_SHARE: '1', T1650_WOOD_VALUE: '1', T1135_FUEL_EQ: '1' };
function child(tag, env, bait) {
  const out = path.join(TMP, tag + '.json');
  const e = Object.assign({}, process.env, { T1710_H_CHILD: '1', T1710_H_OUT: out, LAB_SEEDCACHE: CACHE, T17_JSON: path.join(TMP, tag + '.t17.json') }, env);
  for (const k of ['T1710_FUEL_FOREST', 'T1135_REGROW_K', 'T1107_REGROW_K', 'T1710_BAIT']) if (!(k in env)) delete e[k];
  if (bait) e.T1710_BAIT = bait;
  const r = cp.spawnSync(process.execPath, ['-r', __filename, path.join(ROOT, 'scripts', 't17-metrics.js'), '3', '1020'], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (!fs.existsSync(out)) { console.log((r.stderr || '').slice(-2000)); throw new Error('자식 판 실패: ' + tag); }
  return JSON.parse(fs.readFileSync(out, 'utf8'));
}
// 독립 재계산 ⓐ(단/날) — trees.json mature · T1617 r 띠 평균 kg
const TREES = require(path.join(ROOT, 'server', 'trees.json')).trees;
const MAT = {}; for (const [k, t] of Object.entries(TREES)) MAT[k] = +t.mature;
const FOREST = require(path.join(ROOT, 'sim', 't1650-forest.json')).villages;
const EM = 19.5, U = 3;   // T1617 큰 나무 평균 kg(r 띠 · 보고 T1672) · weights.js wood 3 kg — 아래 ⑨ 가 제품 값과 대조
function forestA(name, k) { const e = FOREST[name]; let y = 0; for (const [s, n] of Object.entries(e.sp || {})) y += n * EM / MAT[s]; return y * k / U / 365; }
const rel = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(b));

function checks(R, label) {
  const res = {};
  // ① 끔
  for (const [t, d] of Object.entries(R.off)) {
    const names = Object.keys(d.rows); const same = names.filter((n) => rel(d.rows[n].w, d.rows[n].old) < 1e-12).length;
    res['off_' + t] = same === names.length && names.length > 0 && d.on === false;
  }
  // ② 켬 k 16 = min(ⓐ, ⓑ)
  { const d = R.on16, names = Object.keys(d.rows); let good = 0;
    for (const n of names) { const r = d.rows[n], A = forestA(n, 16), B = r.N * r.per, want = r.per > 0 ? Math.min(A, B) : A; if (rel(r.w, want) < 1e-9) good++; }
    res.on16 = good === names.length && names.length > 0; res.on16n = good + '/' + names.length; }
  // ③ k 32 = 2 × k 16 (ⓐ)
  { let good = 0, n = 0; for (const name of Object.keys(FOREST)) { const a16 = R.on16.F[name].a, a32 = R.on32.F[name].a; if (a16 == null) continue; n++; if (rel(a32, 2 * a16) < 1e-12 && rel(a16, forestA(name, 16)) < 1e-9) good++; } res.k2 = good === n && n > 0; res.k2n = good + '/' + n; }
  // ④ 일손 쪽 — 사람 10 × H 1e-6 단 < ⓐ
  { let good = 0, n = 0; for (const name of Object.keys(FOREST)) { const f = R.on16.F[name]; if (f.a == null) continue; n++; if (rel(f.b, 10 * 1e-6) < 1e-9) good++; } res.labor = good === n && n > 0; res.laborn = good + '/' + n; }
  return res;
}

console.log('T1710 — 연료 칸의 나무 몫이 숲을 읽는다(손잡이 `T1710_FUEL_FOREST`)');
const R = { off: {}, on16: null, on32: null };
R.off.none = child('off_none', Object.assign({}, BASE, { T1135_REGROW_K: '16' }));
R.off.zero = child('off_zero', Object.assign({}, BASE, { T1135_REGROW_K: '16', T1710_FUEL_FOREST: '0' }));
R.off.yes = child('off_yes', Object.assign({}, BASE, { T1135_REGROW_K: '16', T1710_FUEL_FOREST: 'yes' }));
R.on16 = child('on16', Object.assign({}, BASE, { T1135_REGROW_K: '16', T1710_FUEL_FOREST: '1' }));
R.on32 = child('on32', Object.assign({}, BASE, { T1135_REGROW_K: '32', T1710_FUEL_FOREST: '1' }));
const C = checks(R);
console.log('\n① 끔 = K 의 나무 몫이 종전 식(나무꾼 일자리 × 0.9 × land.wood) — 랩 3날 · 51마을');
ok(C.off_none, '손잡이 없음 — 종전 식과 같음(' + Object.keys(R.off.none.rows).length + '마을)');
ok(C.off_zero, "'0' — 종전 식과 같음");
ok(C.off_yes, "'yes'(모르는 값) — 종전 식과 같음");
console.log('\n② 켬(땔감 고증 · k 16) = 독립 재계산 min(ⓐ 숲 × k, ⓑ 사람 × H)');
ok(C.on16, 'K 셈 안 나무 몫 = min(ⓐ, ⓑ) ' + C.on16n);
ok(Object.keys(R.on16.rows).some((n) => rel(R.on16.rows[n].w, R.on16.rows[n].old) > 1e-6), '켬 값이 종전 식과 다르다(손잡이가 실제로 K 에 닿음)');
console.log('\n③ k 32 의 ⓐ = k 16 의 두 배 · ⓐ = 독립 재계산');
ok(C.k2, 'ⓐ(k 32) = 2 × ⓐ(k 16) · ⓐ(k 16) = Σ종 그루 × 19.5 ÷ 성목 해 × 16 ÷ 3 ÷ 365 — ' + C.k2n);
console.log('\n④ 일손이 모자라면 일손 쪽');
ok(C.labor, '사람 10 × H 1e-6 단 = 나무 몫 ' + C.laborn);
console.log('\n⑤ 숲이 그대로면 나무꾼 일자리가 바뀌어도 나무 몫이 같다(종전 식은 바뀐다)');
{ const V1 = require(SIM), L = (size, wood) => ({ name: 'x', land: { size, wood, arable: 0.5, fertility: 0.5, water: 0, game: 0 } });
  const [p, q] = R.on16.F.__land;
  const oldA = (V1.jobCapacity(L(10, 0.3)).lumberjack || 0) * 0.9 * 0.3, oldB = (V1.jobCapacity(L(40, 0.9)).lumberjack || 0) * 0.9 * 0.9;
  ok(p != null && p === q, '켬 나무 몫 — 땅 크기 10 → 40 · land.wood 0.3 → 0.9 에도 ' + (p == null ? '—' : p.toFixed(3)) + ' 단/날 그대로');
  ok(oldA !== oldB, '대조: 종전 식은 땅이 바뀌면 바뀐다 ' + oldA.toFixed(2) + ' → ' + oldB.toFixed(2)); }
console.log('\n⑥ k 0(T341 길) · 표에 없는 마을 = null(종전 줄)');
{ const k0 = child('on_k0', Object.assign({}, BASE, { T1710_FUEL_FOREST: '1', T1135_FUEL_EQ: '' }));
  const names = Object.keys(k0.rows); ok(names.length > 0 && names.every((n) => rel(k0.rows[n].w, k0.rows[n].old) < 1e-12), 'k 0 = 켬이어도 종전 식(' + names.length + '마을)');
  ok(R.on16.F.__none === null, '표에 없는 마을 = null'); }
console.log('\n⑦ land.woodSustain 은 min 으로만(글자)');
{ const s = fs.readFileSync(SIM, 'utf8');
  ok(s.includes('const _woodProdCap = v.land.woodSustain != null ? Math.min(_woodCapRaw, v.land.woodSustain) : _woodCapRaw;'), '`_woodProdCap` = min(나무 몫, woodSustain) — 더하지 않는다');
  ok(s.includes('const _t1710W = T1710_FUEL_FOREST ? t1710FuelWood(v) : null;'), '문 한 곳 — 끔이면 함수를 안 부른다'); }

console.log('\n⑧ 미끼 셋 — 사본이 빨강이어야 한다(바뀐 곳 정확히 한 곳)');
{ const rb = { off: {} };
  rb.off.none = child('bait_ga_off', Object.assign({}, BASE, { T1135_REGROW_K: '16' }), 'ga');
  rb.off.zero = R.off.zero; rb.off.yes = R.off.yes; rb.on16 = R.on16; rb.on32 = R.on32;
  const c = checks(rb); ok(!c.off_none, '미끼 (가) 끔이 샘 — 바꾼 자리 1 · ① 손잡이 없음 빨강'); }
{ const rb = { off: R.off, on16: child('bait_na_16', Object.assign({}, BASE, { T1135_REGROW_K: '16', T1710_FUEL_FOREST: '1' }), 'na'), on32: child('bait_na_32', Object.assign({}, BASE, { T1135_REGROW_K: '32', T1710_FUEL_FOREST: '1' }), 'na') };
  const c = checks(rb); ok(!c.on16 && !c.k2, '미끼 (나) k 를 안 곱함 — 바꾼 자리 1 · ② ' + c.on16n + ' · ③ ' + c.k2n + ' 빨강'); }
{ const rb = { off: R.off, on16: child('bait_da_16', Object.assign({}, BASE, { T1135_REGROW_K: '16', T1710_FUEL_FOREST: '1' }), 'da'), on32: R.on32 };
  const c = checks(rb); ok(!c.labor, '미끼 (다) 일손 min 을 뺌 — 바꾼 자리 1 · ④ ' + c.laborn + ' 빨강'); }

console.log('\n⑨ 하네스 상수 = 제품 값');
{ const V1 = require(SIM); ok(Math.abs(V1.t1617Trees().Em - EM) < 1e-9 && V1.t1617Trees().U === U, '큰 나무 kg ' + V1.t1617Trees().Em + ' · 단 kg ' + V1.t1617Trees().U); }

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* 남아도 무해 */ }
console.log(`\n=== T1710: 통과 ${pass} · 실패 ${fail} ===`);
if (fail) { console.log('실패: ' + bad.join(' | ')); process.exit(1); }
