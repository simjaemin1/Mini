'use strict';
// (@regress 없음 — 러너 밖 · T2133 프리로드 · 제품 무변) 프로세스가 뜰 때부터 벽시계를 `T2133_SHIFT_MS` 만큼 앞당긴 꼴(껐다 켠 사이에 시간이 지난 것)
const K = +process.env.T2133_SHIFT_MS || 0;
if (K) { const n0 = Date.now; Date.now = () => n0() + K; }
