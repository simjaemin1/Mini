'use strict';
// (@regress 없음 — 러너 밖 · 하네스 공용 자 · 제품 무변)
// === scripts/lib-pin-pre1212.js — "앞 글자 세계 지문" 하네스의 끔 팔 못 박음 (T2269 · S14 전수) =========================
//
// ★왜: 한 손잡이의 끔 = 종전 바이트를 "그 손잡이 첫 커밋 앞 v1 · v2 파일"(앞 글자)과 세계 지문으로 대는 하네스(t1794 · t1808 · t1818 · t1831)는
//   그 뒤 켬 기본으로 뒤집힌 다른 손잡이가 지금 판만 바꿔 갈렸다(12-12 89d34c6db T1625 아는 것 장부 · 12-13 5ee7b0920 T2093 · T2112 자급 인출 ·
//   T2094 · T2114 · 463eb252f T1725 자급 나무 · feb45198b T2154 곁일 현장 …). 이 하네스들이 재는 것(제 손잡이의 끔 = 종전)은 그대로이고,
//   세계만 앞 글자가 쓰인 때의 기본으로 돌린다 — 손잡이마다 되돌림 '0'(각 손잡이 머리 줄의 정본 되돌림 값). 이미 env 에 준 값은 안 덮는다.
// 쓰는 법: 하네스 맨 위에서 `require('./lib-pin-pre1212').apply();` — 아이 프로세스는 env 를 물려받는다.
const PIN = {
  T1625_KNOWN_WORLD: '0', T2093_SUBSIST_NO_FOOD: '0', T2112_SUBSIST_NO_DUP: '0', T2114_DOOR_CAN_MAKE: '0', T2094_MASON_REAL_OUT: '0',
  T1725_WOOD_NEED: '0', T2154_SIDE_SITES: '0', T1929_FAMINE_MF: '0', T1936_HUNT_SEEN: '0', T1422_SIDE_WORK: '0', T2133_ONE_CALENDAR: '0',
};
function apply(env = process.env) { for (const [k, v] of Object.entries(PIN)) if (env[k] == null) env[k] = v; return env; }
module.exports = { PIN, apply };
