#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2331-near-find-cost.js — 「지금 할 일」 칸의 둘레 찾기 둘이 쓸데없이 다 묻던 것 (T2331) ====
// ★왜 [지시 T2331] 칸은 0.1초마다 셈한다. ㉮ 자연물 찾기 `onbNearRes` 는 보이는 자연물 전부(숲 5천 그루)의 마을 땅 · 물가를 가린 뒤 맨 앞 하나만 썼고(한 번 약 20 ms),
//   ㉯ 갈대 물가 찾기 `onbReedNear` 는 물가가 아닌 칸까지 바위 술어(첫 조회가 비쌈)를 물었다(산 곁 첫 번 70 ~ 150 ms). 둘 다 앞에서 정해지면 뒤를 안 묻게 차례만 바꿨다.
// 재는 것(제품 `70-lobby.js` 원문을 vm 에 올림 · 값은 부름 수 — 벽시계 0):
//   ① 열린 숲 5천 그루: 물 칸 물음이 몇 번 안 됨(종전 2만 번)
//   ② 자연물 찾기의 답 = 곧이곧대로 센 답(무작위 세계 400판 · 마을 땅 · 물 · 바위 섞음 · 네 갈래가 다 나옴)
//   ③ 물 없는 자리의 갈대 찾기: 바위 물음 0번(종전 6천 번 남짓)
//   ④ 갈대 찾기의 답 = 곧이곧대로 센 답(무작위 세계 60판)
// 미끼: ㉠ 자연물 찾기가 앞에서 안 끝나면 → ① 빨강 · ㉡ 물가 것을 뒤로 안 미루면 → ② 빨강 · ㉢ 바위를 먼저 물으면 → ③ 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path'), vm = require('vm');
const WE = require('../public/water-e.js');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'public', 'client', '70-lobby.js'), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? `  ${x}` : '')); };
let seed = 2331; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const CX = 500, CY = 500, S = 32, k = (a, b) => a + ',' + b, kp = (x, y) => k(Math.floor(x / S), Math.floor(y / S));

function load(src) {   // 세계 하나를 갈아 끼우는 판 — W = { water, sea, rock } 칸 집합 · res 자연물 · villages(땅 반경 원)
  const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => false }, appendChild() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const X = { W: null, n: { water: 0, rock: 0 } };
  const C = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, isFinite, Date, document: { getElementById: () => null, createElement: el, body: el() }, uiCfg: {}, conns: new Map(), primaryZoneId: 'z', window: {}, WaterE: WE, CL_BUILDING_SIZE: S, inventory: {}, myAbsPredicted: { x: CX * S + 16, y: CY * S + 16 } };
  vm.createContext(C); vm.runInContext(src, C, { filename: '70-lobby.js' });
  C.sfxSeaAt = (x, y) => X.W.sea.has(kp(x, y));
  C.isWaterAtAbs = (x, y) => { X.n.water++; return X.W.water.has(kp(x, y)) || X.W.sea.has(kp(x, y)); };
  C.isTerrainBlockedAtAbs = (x, y) => { X.n.rock++; return X.W.rock.has(kp(x, y)) || X.W.water.has(kp(x, y)) || X.W.sea.has(kp(x, y)); };
  X.set = (W) => { X.W = W; X.n.water = X.n.rock = 0; C.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, resources: new Map(W.res.map((r, i) => [i, r])), simVillages: W.vill || [] }; vm.runInContext('onbReedMemo = null', C); return X; };
  X.near = (types) => { C.__t = types; return vm.runInContext('onbNearRes(__c, __t)', C); };
  X.reed = () => vm.runInContext('onbReedNear(__c)', C);
  return X;
}
const bare = () => ({ water: new Set(), sea: new Set(), rock: new Set(), res: [], vill: [] });
const me = { x: CX * S + 16, y: CY * S + 16 };
const tree = (x, y) => ({ type: 'tree', hp: 5, x, y, r: 10 });
function forest() { const W = bare(); for (let i = 0; i < 5000; i++) W.res.push(tree(me.x + 60 + rnd() * 1400, me.y - 700 + rnd() * 1400)); return W; }

// ── 곧이곧대로 센 답(제품과 따로 적은 식 — 다 가린 뒤 고른다) ──
const inLand = (W, x, y) => W.vill.find((v) => Math.hypot(x - (v.cx + 0.5) * S, y - (v.cy + 0.5) * S) <= v.tr) || null;
const wetC = (W, x, y) => W.water.has(kp(x, y)) || W.sea.has(kp(x, y)), blk = (W, x, y) => W.rock.has(kp(x, y)) || wetC(W, x, y);
const line = (W, x, y, d, L) => { for (let s = S; s < L; s += S) if (blk(W, me.x + (x - me.x) * s / d, me.y + (y - me.y) * s / d)) return false; return true; };
function nearRef(W) {
  const A = W.res.map((r, i) => ({ i, x: r.x, y: r.y, rr: r.r, d: Math.hypot(r.x - me.x, r.y - me.y) })).sort((a, b) => a.d - b.d || a.i - b.i);
  if (!A.length) return ['없음'];
  for (const t of A) {
    t.land = !!inLand(W, t.x, t.y); t.clear = line(W, t.x, t.y, t.d, t.d - t.rr - S);
    const s = Math.min(t.d, 40), q = t.d > 0 ? s / t.d : 0, sx = t.x + (me.x - t.x) * q, sy = t.y + (me.y - t.y) * q;
    let dw = null; for (const [a, b] of [[S, 0], [-S, 0], [0, S], [0, -S]]) if (wetC(W, sx + a, sy + b)) { const e = Math.hypot((Math.floor((sx + a) / S) + 0.5) * S - sx, (Math.floor((sy + b) / S) + 0.5) * S - sy); if (dw == null || e < dw) dw = e; }
    t.wet = dw != null && dw < s;
  }
  const out = A.filter((t) => !t.land), a = out.find((t) => !t.wet && t.clear), b = out.find((t) => t.wet && t.clear);
  if (a) return ['마른', a.x, a.y]; if (b) return ['물가', b.x, b.y]; if (out.length) return ['막힘', out[0].x, out[0].y]; return ['땅', A[0].x, A[0].y];
}
function randW(g) {
  const W = bare(), blob = (set, n, r) => { for (let i = 0; i < n; i++) { const x = CX - r + Math.floor(rnd() * 2 * r), y = CY - r + Math.floor(rnd() * 2 * r), z = 1 + Math.floor(rnd() * 4); for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) if (Math.max(Math.abs(x + a - CX), Math.abs(y + b - CY)) > 1) set.add(k(x + a, y + b)); } };
  blob(W.water, [0, 8, 40][g % 3], 14); blob(W.rock, [0, 10, 60][(g >> 1) % 3], 14); if (g % 7 === 0) blob(W.sea, 6, 14);
  if (g % 5 === 1) for (let a = -2; a <= 2; a++) for (const b of [-2, 2]) { W.rock.add(k(CX + a, CY + b)); W.rock.add(k(CX + b, CY + a)); }   // 바위에 둘러싸임 → 막힘
  if (g % 4 === 3) W.vill.push({ id: 1, name: '가', cx: CX + Math.floor(rnd() * 8), cy: CY, tr: 200 + rnd() * 500 });
  const n = 1 + Math.floor(rnd() * 25); for (let i = 0; i < n; i++) W.res.push(tree(me.x - 420 + rnd() * 840, me.y - 420 + rnd() * 840));
  return W;
}
function nearEq(X) {
  let bad = 0; const kinds = {}; seed = 77;
  for (let g = 0; g < 400; g++) {
    const W = randW(g), e = nearRef(W), r = X.set(W).near(['tree']); kinds[e[0]] = (kinds[e[0]] || 0) + 1;
    if (!r || r.x !== e[1] || r.y !== e[2] || !!r.cut !== (e[0] === '막힘') || !!r.land !== (e[0] === '땅') || 'rr' in r) bad++;
  }
  return { bad, kinds };
}
const FW = forest();
const forestAsk = (X) => { const r = X.set(FW).near(['tree']); return { n: X.n.water, r }; };
const reedDry = (X) => { const r = X.set(bare()).reed(); return { n: X.n.rock, r }; };

const P = load(SRC);
{ const a = forestAsk(P); ok(a.r && !a.r.cut && a.n <= 200, '① 열린 숲 5천 그루 — 앞에서 정해지면 뒤 나무의 물가를 안 묻는다', `물 칸 물음 ${a.n}번`); }
{ const e = nearEq(P); ok(e.bad === 0 && ['마른', '물가', '막힘', '땅'].every((q) => e.kinds[q] >= 5), '② 자연물 찾기의 답 = 곧이곧대로 센 답(400판)', `어긋남 ${e.bad} · ${JSON.stringify(e.kinds)}`); }
{ const a = reedDry(P); ok(a.r === null && a.n === 0, '③ 물 없는 자리의 갈대 찾기 — 바위 물음 0번', `${a.n}번`); }
{
  let bad = 0; const kinds = { 곧게: 0, 막힘: 0, 땅: 0, 없음: 0 }; seed = 99;
  for (let g = 0; g < 60; g++) {
    const W = randW(g); let best = null; const rank = (t) => (t.land ? 2 : t.cut ? 1 : 0);
    for (let dy = -40; dy <= 40; dy++) for (let dx = -40; dx <= 40; dx++) {
      const x = (CX + dx) * S + 16, y = (CY + dy) * S + 16; if (blk(W, x, y)) continue;
      const N = [[S, 0], [-S, 0], [0, S], [0, -S]]; if (N.some(([a, b]) => W.sea.has(kp(x + a, y + b))) || !N.some(([a, b]) => W.water.has(kp(x + a, y + b)))) continue;
      if (W.res.some((r) => { const q = Math.hypot(r.x - x, r.y - y); return q < 48 && q <= S; })) continue;   // 물 칸 가운데까지 32 px 보다 가깝거나 같은 자연물이 먼저
      const d = Math.hypot(x - me.x, y - me.y), t = { d, cut: !line(W, x, y, d, d - S), land: !!inLand(W, x, y) };
      if (!best || rank(t) < rank(best) || (rank(t) === rank(best) && d < best.d)) best = t;
    }
    const r = P.set(W).reed(); kinds[!best ? '없음' : best.land ? '땅' : best.cut ? '막힘' : '곧게']++;
    if (!best ? r !== null : (!r || Math.abs(r.d - best.d) > 1e-6 || !!r.land !== best.land || (!!r.cut !== best.cut))) bad++;
  }
  ok(bad === 0 && kinds.곧게 >= 10 && kinds.없음 >= 5, '④ 갈대 찾기의 답 = 곧이곧대로 센 답(60판)', `어긋남 ${bad} · ${JSON.stringify(kinds)}`);
}
{
  const bait = (from, to) => { const n = SRC.split(from).length - 1; return { n, X: load(SRC.replace(from, () => to)) }; };
  // ★[T2374] 같은 칸은 1초에 한 번만 묻게 되어(`onbCellAsk`) 이 미끼의 물음도 2만 → 2천 번으로 줄었다 — 문턱 15000 → 1000(제품은 백 번 밑)
  const a = bait('  for (const t of cand) {\n    if (cell > 0) { const L', '  if (wetAt) for (const t of cand) wetAt(t);\n  for (const t of cand) {\n    if (cell > 0) { const L'), fa = forestAsk(a.X);
  ok(a.n === 1 && fa.r && fa.n > 1000, '★미끼 ㉠ 뒤 나무까지 물가를 다 물으면(바꾼 자리 1) ① 빨강', `바꾼 자리 ${a.n} · ${fa.n}번`);
  const b = bait('    if (wetAt && wetAt(t)) wet.push(t);\n    else if (clear(t))', '    if (clear(t))'), fb = nearEq(b.X);
  ok(b.n === 1 && fb.bad > 0, '★미끼 ㉡ 물가 것을 뒤로 안 미루면(바꾼 자리 1) ② 빨강', `바꾼 자리 ${b.n} · 어긋남 ${fb.bad}`);
  const c = bait('      if (isWaterAtAbs(x, y)) continue;\n', '      if (isWaterAtAbs(x, y) || blocked(x, y)) continue;\n'), fc = reedDry(c.X);
  ok(c.n === 1 && fc.r === null && fc.n > 6000, '★미끼 ㉢ 바위를 먼저 물으면(바꾼 자리 1) ③ 빨강', `바꾼 자리 ${c.n} · ${fc.n}번`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
