'use strict';
// (@regress 없음 — T1609 계측 · 러너 밖) 존 프리로드 — 서버 시계를 SHIFT 만큼 민다(밤 접속 판 ⑤). 제품 코드 무변 — `node -r` 로만 쓴다.
const S = +process.env.T1609_SHIFT_MS || 0;
if (S) { const o = Date.now; Date.now = () => o() + S; }
