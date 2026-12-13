// =============================================================================
// public/water-e.js — **물가 맨손 E 의 차례 정본**(서버 · 클라 공용) [T2208 · PM 결정 ② ④]
//
// ★왜: 서버 `tryGather`(server/zone.js)는 지목 없는 E 에서 선 자리 네 칸(±32 px)에 민물이 있으면 물 갈래(목 안 마름 = 갈대)가 먼저였다 —
//   물가 나무 · 덤불 바로 앞에서 E 를 눌러도 갈대만 벴다(T2202 뒤 판 임업2 101번 · 1,270초). 이 파일이 "물이냐 자연물이냐"를 한 곳에서 가른다.
//   서버는 `require('../public/water-e.js')` 로 이 파일을 읽고, 클라(「지금 할 일」 칸 `onbNearRes`)는 `<script src="water-e.js">` 로 같은 파일을 읽는다(사본 0).
// ★규칙(PM 결정 ②): 목이 안 마른 몸 · 지목 없는 E — 닿는 거리 안 캘 자연물과 물 칸 가운데 **몸에서 더 가까운 것**(같으면 자연물).
//   서버는 몸이 바라보는 쪽을 모른다(조준은 공격 메시지에만 실림 — 끊는 규칙대로 가까운 것만).
//   물 칸 거리 = 서버 물 갈래가 보는 네 칸(±32 px) 가운데 **갈대가 나는 물**(큰 물 = 서버 `isWaterTileLocal` · 클라 `isWaterAtAbs` — `Forage.sourceAt` ① 그대로)인 칸의
//   가운데까지 가장 짧은 것. 개울 · 우물 칸은 갈대가 안 나 뺀다(그 곁의 목 안 마른 E 는 뭍과 같이 닿는 자연물이 먼저).
// =============================================================================
(function (root) {
  'use strict';
  const OFFS = [[32, 0], [-32, 0], [0, 32], [0, -32]];   // 서버 `tryGather` 물 갈래와 같은 네 칸(순서도 같음)
  // 선 자리 (x, y) 에서 네 칸에 물(isWet)이 있으면 그 칸 가운데까지 가장 짧은 거리 · 없으면 null
  function waterDist(x, y, isWet, cell) {
    let best = null;
    for (const [dx, dy] of OFFS) {
      const px = x + dx, py = y + dy;
      if (!isWet(px, py)) continue;
      const cx = Math.floor(px / cell) * cell + cell / 2, cy = Math.floor(py / cell) * cell + cell / 2;
      const d = Math.hypot(cx - x, cy - y);
      if (best == null || d < best) best = d;
    }
    return best;
  }
  // 닿는 자연물(거리 dRes · 없으면 null)이 물 칸(거리 dWater · 없으면 null)보다 먼저인가 — 같으면 자연물
  function resFirst(dRes, dWater) { return dRes != null && (dWater == null || dRes <= dWater); }
  const API = { OFFS: OFFS, waterDist: waterDist, resFirst: resFirst };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.WaterE = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
