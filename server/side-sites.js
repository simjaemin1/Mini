'use strict';
// === server/side-sites.js — ★[T2490 2026-12-31 · PM 카드] 곁일 현장 훑기의 빠른 셈(값 무변 · 손잡이 `T2490_SITE` · `=0` 종전) ===
//   왜(보고/T2490): 켠 겨울 손님 열둘의 0.2 ~ 1초 멈춤 가운데 가장 큰 뿌리가 "마을 하나가 다시 뜬 뒤 처음 묻는 곁일 현장"이었다.
//     그 한 번이 고리 칸 셈(이웃 영토를 칸마다 글자 열쇠로 물음) + 칸 5 ~ 6만의 청크 찾기 + 그 둘레 청크 판 수십 장을 한 틱에 다 졌다.
//     큰 몫은 `villages._t2490WoodHas`(필요 없는 날은 숲을 안 훑는다)가 덜고, 여기는 남은 훑기의 두 셈이다.
//   여기는 순수 함수뿐이다 — 마을 칸 · 판 · 장부를 안 고친다.
const cellOf = (k) => { const i = k.indexOf(','); return [+k.slice(0, i), +k.slice(i + 1)]; };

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

module.exports = { ON: process.env.T2490_SITE !== '0', ringCells, axisTable };
