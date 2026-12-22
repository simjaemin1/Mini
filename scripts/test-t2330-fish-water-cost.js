#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2330-fish-water-cost.js — 낚을 물 찾기가 화면을 멎게 하던 것 (T2330) ====
// ★왜 [지시 T2330] 켠 겨울 손님이 물가로 걷다 굶었다(어촌1 24분 제자리 · 광산4 한 걸음 1 ~ 2분). 걸음 · 길 답이 아니라 화면이 멎은 것 —
//   `onbFishWater`(낚시 사다리 물가 걸음 · 칸이 0.1초마다 부름)가 부를 때마다 본 칸 129 × 129 을 캐시 없는 지형 술어로 다시 셌다(물이 먼 자리 한 번에 0.3 ~ 1.1초).
// 재는 것(제품 파일 `70-lobby.js` 원문을 vm 에 올림 · 값은 부름 수로 — 벽시계 0):
//   ① 둘레에 낚을 물이 없는 자리: 지형 술어 0번(종전 16,644번) · 답 null
//   ② 같은 칸에서 열 번 잇달아 불러도 고리 찾기는 한 번
//   ③ 답은 종전 식 그대로 — 무작위 지형 40판(바다 · 못 · 도랑 · 거절 받은 자리)에서 곧이곧대로 센 가장 가까운 낚을 물과 거리 같음
//   ④ 묵은 답 0 — 칸을 옮기면 · 1초가 지나면 · 「물에 닿지 않습니다」를 받으면 다시 찾고, 바로 옆 물은 늘 곧바로
// 미끼: ㉠ 칸 캐시 먼저 보기를 뺌 → ① 빨강 · ㉡ 1초 기억을 뺌 → ② 빨강
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'public', 'client', '70-lobby.js'), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined ? `  ${x}` : '')); };
const CX = 1000, CY = 1000, R = 64;
let seed = 2330; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const k = (a, b) => a + ',' + b, kp = (x, y) => k(Math.floor(x / 32), Math.floor(y / 32));

function world(src, W) {   // W = { terr, sea, ditch } 절대 칸 집합
  const clock = { t: 1e6 }, n = { terr: 0, cell: 0 };
  const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, contains: () => false }, appendChild() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  class D extends Date { static now() { return clock.t; } }
  const C = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, isFinite, Date: D, document: { getElementById: () => null, createElement: el, body: el() }, uiCfg: {}, conns: new Map(), primaryZoneId: 'z',
    myAbsPredicted: { x: CX * 32 + 16, y: CY * 32 + 16 }, window: { Terrain: { isWaterCellLocal: (z, x, y) => { n.terr++; return W.terr.has(kp(x, y)); } } } };
  vm.createContext(C); vm.runInContext(src, C, { filename: '70-lobby.js' });
  C.clientFindZoneAt = () => ({ id: 'z', worldOffsetX: 0, worldOffsetY: 0 });
  C.sfxSeaAt = (x, y) => W.sea.has(kp(x, y));
  C.isWaterAtAbs = (x, y) => { n.cell++; const q = kp(x, y); return W.sea.has(q) || W.terr.has(q) || W.ditch.has(q); };   // 00-const.js 와 같은 합(해안 칸 표 ∪ 지형 물 칸 — 도랑은 표에만 있는 칸 흉내)
  C.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 } };
  return { C, n, clock, find: () => vm.runInContext('onbFishWater(__c)', C), note: () => vm.runInContext("onbFishNote('물에 닿지 않습니다')", C), to: (x, y) => { C.myAbsPredicted = { x: x * 32 + 16, y: y * 32 + 16 }; } };
}
const none = () => ({ terr: new Set(), sea: new Set(), ditch: new Set() });

function dry(src) { const w = world(src, none()); const r = w.find(), terr = w.n.terr, cell = w.n.cell; for (let i = 0; i < 9; i++) w.find(); return { r, terr, first: cell, ten: w.n.cell }; }
const d = dry(SRC);
ok(d.r === null && d.terr === 0, '① 둘레에 낚을 물이 없음 — 답 null · 지형 술어 0번', `${d.terr}번`);
ok(d.first >= 129 * 129 - 1 && d.ten < d.first + 9 * 8, '② 같은 칸에서 열 번 — 고리 찾기 한 번(나머지는 바로 옆 네 칸만)', `칸 물음 첫 번 ${d.first} · 열 번 ${d.ten}`);

{
  let bad = 0, far = 0, adj = 0, nul = 0;
  for (let g = 0; g < 40; g++) {
    const W = none(), dens = [0, 1, 3, 12][g % 4];
    for (const s of ['terr', 'sea', 'ditch']) for (let i = 0; i < dens; i++) { const x = CX - 70 + Math.floor(rnd() * 140), y = CY - 70 + Math.floor(rnd() * 140), z = 1 + Math.floor(rnd() * 4); for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) W[s].add(k(x + a, y + b)); }
    if (g % 5 === 4) W.terr.add(k(CX + 1, CY));
    const w = world(SRC, W), noted = g % 5 === 4 && g % 2 === 0; if (noted) { w.find(); w.note(); }
    const r = w.find();
    const wet = (x, y) => (W.sea.has(k(x, y)) || W.terr.has(k(x, y))) && !(noted && Math.max(Math.abs(x - CX), Math.abs(y - CY)) <= 1);
    const A = !noted && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => wet(CX + a, CY + b));
    let bd = Infinity; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if ((x || y) && wet(CX + x, CY + y)) bd = Math.min(bd, Math.hypot(x, y) * 32);
    if (A) { adj++; if (!(r && r.adj)) bad++; } else if (bd === Infinity) { nul++; if (r !== null) bad++; } else { far++; if (!r || r.adj || Math.abs(r.d - bd) > 1e-6 || !wet(Math.floor(r.x / 32), Math.floor(r.y / 32))) bad++; }
  }
  ok(bad === 0 && far >= 10 && adj >= 2 && nul >= 5, '③ 무작위 지형 40판 — 곧이곧대로 센 가장 가까운 낚을 물과 같음', `어긋남 ${bad} · 먼 물 ${far} · 바로 옆 ${adj} · 없음 ${nul}`);
}
{
  const W = none(); W.terr.add(k(CX + 40, CY)); const w = world(SRC, W);
  const a = w.find(); w.to(CX + 5, CY); const b = w.find();
  ok(a.d === 40 * 32 && b.d === 35 * 32, '④ 칸을 옮기면 곧바로 다시 찾음', `${a.d / 32} → ${b.d / 32}칸`);
  W.terr.add(k(CX + 15, CY)); w.clock.t += 1001; const c = w.find();
  ok(c.d === 10 * 32, '④ 1초가 지나면 같은 칸에서도 다시 찾음', `${c.d / 32}칸`);
  W.terr.add(k(CX + 6, CY)); const e = w.find();
  ok(!!e.adj, '④ 바로 옆 물은 1초를 안 기다림');
  w.note(); const f = w.find();
  ok(!f.adj && f.d === 10 * 32, '④ 「물에 닿지 않습니다」 뒤에는 곧바로 다른 물', `${f.d / 32}칸`);
}
{
  const bait = (re) => { const n = (SRC.match(new RegExp(re.source, 'gm')) || []).length; return { n, d: dry(SRC.replace(re, '')) }; };
  const a = bait(/^  if \(typeof isWaterAtAbs === 'function' && !isWaterAtAbs\(x, y\)\) return false;.*\n/m);
  ok(a.n === 1 && a.d.r === null && a.d.terr > 16000, '★미끼 ㉠ 칸 캐시 먼저 보기를 빼면(바꾼 자리 1) ① 빨강', `바꾼 자리 ${a.n} · 지형 술어 ${a.d.terr}번`);
  const b = bait(/^  if \(onbFishMemo && .*\n/m);
  ok(b.n === 1 && b.d.r === null && b.d.ten >= 10 * 16000, '★미끼 ㉡ 1초 기억을 빼면(바꾼 자리 1) ② 빨강', `바꾼 자리 ${b.n} · 칸 물음 ${b.d.ten}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
