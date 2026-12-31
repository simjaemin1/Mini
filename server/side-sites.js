'use strict';
// === server/side-sites.js — ★[T2490 2026-12-31 · PM 카드] 곁일 현장 훑기의 빠른 셈(값 무변 · 손잡이 `T2490_SITE` · `=0` 종전) ===
//   왜(보고/T2490): 켠 겨울 손님 열둘의 0.2 ~ 1초 멈춤 가운데 가장 큰 뿌리가 "마을 하나가 다시 뜬 뒤 처음 묻는 곁일 현장"이었다.
//     그 한 번이 고리 칸 셈(이웃 영토를 칸마다 글자 열쇠로 물음) + 칸 5 ~ 6만의 청크 찾기 + 그 둘레 청크 판 수십 장을 한 틱에 다 졌다.
//   여기는 순수 함수뿐이다 — 마을 칸 · 판 · 장부를 안 고친다.
const cellOf = (k) => { const i = k.indexOf(','); return [+k.slice(0, i), +k.slice(i + 1)]; };

/** 영토의 상자 — 집합 크기가 그대로면 앞 답(영토는 늘기만 한다 · 마을 칸에는 안 적는다). */
const _box = new WeakMap();
function boxOf(own) {
  const h = _box.get(own); if (h && h.n === own.size) return h;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const k of own) { const c = cellOf(k); if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0]; if (c[1] < y0) y0 = c[1]; if (c[1] > y1) y1 = c[1]; }
  const b = { n: own.size, x0, y0, x1, y1 }; _box.set(own, b); return b;
}

/** 고리 칸 [x, y, …] — `villages._t398CellsR` 의 ⓐ 부풀리기 · 행 우선 차례 · 남의 영토 빼기와 같은 답. `nb` = 겹치는 이웃 영토 집합들. */
function ringCells(own, b, nb, R) {
  const bx0 = b.x0 - R, by0 = b.y0 - R, W = b.x1 - b.x0 + 1 + 2 * R, H = b.y1 - b.y0 + 1 + 2 * R;
  const g = new Uint8Array(W * H), h = new Uint8Array(W * H);   // g: 1 = 내 영토 · 2 = 남의 영토
  for (const s of nb) for (const k of s) { const c = cellOf(k), x = c[0] - bx0, y = c[1] - by0; if (x >= 0 && x < W && y >= 0 && y < H) g[y * W + x] = 2; }
  for (const k of own) { const c = cellOf(k); g[(c[1] - by0) * W + (c[0] - bx0)] = 1; }
  for (let y = 0; y < H; y++) {   // 가로 — ±R 안에 내 칸이 있나(마지막 내 칸까지의 거리를 왼 · 오른에서)
    const row = y * W; let last = -1e9;
    for (let x = 0; x < W; x++) { if (g[row + x] === 1) last = x; if (x - last <= R) h[row + x] = 1; }
    last = 1e9;
    for (let x = W - 1; x >= 0; x--) { if (g[row + x] === 1) last = x; if (last - x <= R) h[row + x] = 1; }
  }
  const n = new Int32Array(W), xy = [];   // 세로 — 창 [y − R, y + R] 안 h 의 수
  for (let y = 0; y <= Math.min(H - 1, R); y++) for (let x = 0, i = y * W; x < W; x++, i++) n[x] += h[i];
  for (let y = 0; y < H; y++) {
    if (y > 0) {
      if (y + R < H) for (let x = 0, i = (y + R) * W; x < W; x++, i++) n[x] += h[i];
      if (y - R - 1 >= 0) for (let x = 0, i = (y - R - 1) * W; x < W; x++, i++) n[x] -= h[i];
    }
    for (let x = 0, i = y * W; x < W; x++, i++) if (n[x] > 0 && g[i] === 0) xy.push(bx0 + x, by0 + y);
  }
  return xy;
}

/** 칸 번호 하나(가로나 세로)에 닿는 청크 번호들 — `chunk.cellChunksOf` 가 두 축을 따로 가르므로 축마다 한 번씩만 물어 표로 쥔다(차례 = −1 · 0 · +1). */
function axisTable(lo, hi, cs, cellChunksOf) {
  const T = [];   // 다른 축은 청크 1 의 한가운데 칸에 둔다(그 축의 답이 늘 하나 · 넘침 없음)
  const mid = Math.floor(cs * 1.5 / 32);
  for (let v = lo; v <= hi; v++) { const q = cellChunksOf(v, mid, cs), a = []; for (let i = 0; i < q.length; i += 2) if (q[i + 1] === 1) a.push(q[i]); T.push(a); }
  return T;
}

/** 이 마을 훑기가 물을 수 있는 청크 [qx, qy, …](영토 + 고리 칸에 닿는 것 다 · 음수 칸은 훑기가 건너뛴다). */
function chunksOf(own, xy, cs, cellChunksOf) {
  let x1 = 0, y1 = 0; const C = [];
  for (const k of own) { const c = cellOf(k); if (c[0] < 0 || c[1] < 0) continue; C.push(c[0], c[1]); }
  for (let i = 0; i < xy.length; i += 2) if (xy[i] >= 0 && xy[i + 1] >= 0) C.push(xy[i], xy[i + 1]);
  let x0 = Infinity, y0 = Infinity;
  for (let i = 0; i < C.length; i += 2) { if (C[i] < x0) x0 = C[i]; if (C[i] > x1) x1 = C[i]; if (C[i + 1] < y0) y0 = C[i + 1]; if (C[i + 1] > y1) y1 = C[i + 1]; }
  if (!C.length) return [];
  const X = axisTable(x0, x1, cs, cellChunksOf), Y = axisTable(y0, y1, cs, cellChunksOf), seen = new Set(), out = [];
  for (let i = 0; i < C.length; i += 2) for (const qy of Y[C[i + 1] - y0]) for (const qx of X[C[i] - x0]) { const k = qx * 65536 + qy; if (!seen.has(k)) { seen.add(k); out.push(qx, qy); } }
  return out;
}

module.exports = { ON: process.env.T2490_SITE !== '0', boxOf, ringCells, axisTable, chunksOf };
