'use strict';
// (@regress 없음 — 러너 밖 · 판 귀 · T1543 · 제품 파일 무변)
// scripts/t1543-clock.js — 존 프로세스의 벽시계(`Date.now()` · `new Date()`)를 env `T1543_SHIFT_MS` 만큼 앞으로 민다 = "서버를 그만큼 내려 두었다가 다시 켠" 때.
//   T728 ⑥(villages.js 재기동 복원)은 저장 앵커와 지금 벽시계의 날 차로 econ 날을 **뛴다**(건너뛴 날 정산 없음) — 그 차를 만드는 데 쓴다.
//   hrtime · performance.now · 타이머는 안 민다(판은 실시간으로 돈다). zone.js 프로세스만.
const SH = +(process.env.T1543_SHIFT_MS || 0);
if (!SH || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const D = Date;
class ShiftedDate extends D {
  constructor(...a) { if (a.length === 0) super(D.now() + SH); else super(...a); }
  static now() { return D.now() + SH; }
}
global.Date = ShiftedDate;
