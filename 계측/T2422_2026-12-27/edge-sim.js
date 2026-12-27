// [T2422] 빈터 가장자리 걸음 셈 — 서버 칸 지도(lotmap)에서 칸 말만 글자대로 따르는 손을 가장자리 32곳에서 들여보낸다.
//   [WIDE=<wide json>] node edge-sim.js <지도 json …>   옛 = 막힌 칸의 반대쪽 "한두 걸음"(제품 식 그대로) · 새 = 제품 `onbLotSpotPick`
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
const DW = require(path.join(ROOT, 'public', 'dir-word.js')).dirWord, S = 32;
const src = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), i0 = src.indexOf('function onbLotSpotPick('), i1 = src.indexOf('function onbLotField('), CTX = vm.createContext({ Math, Set, Map, Infinity, Float64Array, Int8Array }), pick = i0 < 0 ? null : (vm.runInContext(src.slice(i0, src.indexOf('\n}\n', Math.max(i0, i1)) + 2), CTX), vm.runInContext('onbLotSpotPick', CTX));
const WD = process.env.WIDE ? new Map(JSON.parse(fs.readFileSync(process.env.WIDE, 'utf8')).map((w) => [w.id, w])) : null;   // 빈터 밖 땅(wide-hook) — 돌아가는 길을 보려면 있어야
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)); const o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
const mid = (w) => Math.atan2(ANG[w].y, ANG[w].x); const first = (w) => { for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (DW(Math.cos(a), Math.sin(a)) === w) return a; } };
function lotOf(L) {
  const M = new Map(L.cells.map((c) => [(L.cx + c[0]) + ',' + (L.cy + c[1]), c])), F = Math.floor;
  const why = (x, y) => { const c = M.get(x + ',' + y); return c ? c[2] : 0; }, wall = (px, py) => { const w = WD && WD.get(L.id); if (w) { const r = w.rows[F(py / S) - w.cy + w.R]; return !(r && r[F(px / S) - w.cx + w.R] === '.'); } const c = M.get(F(px / S) + ',' + F(py / S)); return !!(c && c[3]); };
  const inn = (px, py) => Math.hypot(px - L.x, py - L.y) <= L.r;
  const probe = (px, py) => { const cx = F(px / S), cy = F(py / S), bad = []; let gate = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const w = why(cx + dx, cy + dy); if (w) bad.push([dx, dy, w]); if (!inn((cx + dx) * S + 16, (cy + dy) * S + 16)) gate = true; } return { bad, gate: !bad.length && gate, ok: !bad.length && !gate }; };
  return { L, why, wall, inn, probe };
}
function step(A, p, a, d) { for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) { const b = a + da * Math.PI / 180, q = { x: p.x + Math.cos(b) * d, y: p.y + Math.sin(b) * d }; if (!A.wall(q.x, q.y)) return q; } return p; }
function walk(A, p, neu, hand) {   // → { n, end } n = 옮긴 수(못 잡으면 -1)
  let gates = 0, sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 60; n++) {
    const o = !A.inn(p.x, p.y), so = o && neu ? pick({ x: p.x, y: p.y }, { x: A.L.x, y: A.L.y, r: A.L.r }, S, (cx, cy) => !!A.why(cx, cy), A.wall, DW, A.L.id) : null; if (so && so.far) { p = step(A, p, mid(DW(so.x - p.x, so.y - p.y)), so.steps * S); continue; }
    if (o) { const d = Math.hypot(A.L.x - p.x, A.L.y - p.y); p = step(A, p, Math.atan2(A.L.y - p.y, A.L.x - p.x), Math.min(d, 26)); continue; }
    const q = A.probe(p.x, p.y); if (q.ok) return { n, p, gate: gates };
    let w = null, d = 64;
    if (neu) { const s = pick({ x: p.x, y: p.y }, { x: A.L.x, y: A.L.y, r: A.L.r }, S, (cx, cy) => !!A.why(cx, cy), A.wall, DW, A.L.id); if (!s) return { n: -1, none: 1 }; w = DW(s.x - p.x, s.y - p.y); d = s.steps * S; }
    else if (q.bad.length) { const sx = q.bad.reduce((t, c) => t + c[0], 0), sy = q.bad.reduce((t, c) => t + c[1], 0); if (sx || sy) w = DW(-sx, -sy); }   // 고르게 막힘 = 마을 반대쪽(여기선 모름 → 못 셈)
    if (q.gate && !neu) gates++;   // 옛 칸: 빈터 밖으로 삐져나간 집터 = "마을 영토 안 … 영토 밖으로"(거꾸로 된 말 · 쪽 없음) → 손은 아무 쪽(판틀 그대로)
    p = step(A, p, w ? (neu || hand === 'mid' ? mid : first)(w) : rnd() * 2 * Math.PI, d);
  }
  return { n: -1, loop: 1, gate: gates };
}
module.exports = { lotOf, walk };
if (require.main === module) for (const f of process.argv.slice(2)) {
  const V = JSON.parse(fs.readFileSync(path.join(ROOT, '계측/T2403_2026-12-26/villages.json'), 'utf8')), nm = (id) => (V.find((v) => v.id === id) || {}).name || id;
  const T = { lots: 0, spots0: [], starts: 0, old: 0, oldGate: 0, neu: 0, hist: {} }, rows = [];
  for (const L of JSON.parse(fs.readFileSync(f, 'utf8'))) { const A = lotOf(L); T.lots++; let good = 0; const why = {};
    for (const c of L.cells) { const px = (L.cx + c[0]) * S + 16, py = (L.cy + c[1]) * S + 16; if (A.inn(px, py)) { if (c[2]) why[c[2]] = (why[c[2]] || 0) + 1; if (!c[3] && A.probe(px, py).ok) good++; } }
    if (!good) T.spots0.push(nm(L.id)); let o = 0, n = 0, g = 0, m = 0; const dirs = [];
    for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16, p = { x: L.x + Math.cos(a) * (L.r - 6), y: L.y + Math.sin(a) * (L.r - 6) }; if (A.wall(p.x, p.y)) continue; m++; const r = walk(A, p, false); if (r.gate) g++; if (r.n < 0) { o++; dirs.push(DW(Math.cos(a), Math.sin(a))); }
      if (pick) { const q = walk(A, p, true); if (q.n < 0) n++; else T.hist[q.n] = (T.hist[q.n] || 0) + 1; } }
    T.starts += m; T.old += o; T.oldGate += g; T.neu += n; rows.push([nm(L.id), m, good, o, g, n, JSON.stringify(why), [...new Set(dirs)].join('/')]); }
  console.log(path.basename(f), JSON.stringify(T)); if (process.env.ROWS) for (const r of rows) console.log('  ' + r.join(' | '));
}
