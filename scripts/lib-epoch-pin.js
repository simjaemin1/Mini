'use strict';
// (@regress 없음 — 러너 밖 · 하네스 아이 프리로드 · 제품 손잡이 0)
// === scripts/lib-epoch-pin.js — 세계 시계 기점(`zone-config WORLD.worldEpoch`)을 env `E2E_WORLD_EPOCH` 로 못 박는다 [T1910] ===
//   쓰는 곳: `e2e-first30` 이 띄우는 central · zone 아이(`NODE_OPTIONS=-r <이 파일>`) — 부모 판과 같은 기점이어야 낮밤 · 계절 · econ 날이 한 시계다.
//   기점은 제품 설정값 한 칸(클라도 welcome `epoch` 로 받는다 · `shot-model-preview` 도 같은 칸을 바꾼다) — env 가 없으면 아무것도 안 한다.
const v = process.env.E2E_WORLD_EPOCH;
if (v !== undefined && v !== '' && Number.isFinite(+v)) require('../server/zone-config').WORLD.worldEpoch = +v;
