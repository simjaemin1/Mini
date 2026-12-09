// === server/awake-raw.js — 손잡이 `T1498_AWAKE` 를 읽는 자리 하나 (T1603 · 2026-12-04 · S4) ==========================================
// ★켬 기본 = '3'(바퀴 ① 방송 · 저장이 사람 줄만 + ③ 잠든 몸을 색인 · 밀기에서 건넘) — T1583(사람 0 · 400날 · 세 시드 730날 날마다 바이트 같음) ·
//   T1603(사람 20 · 가상 시계 5날 · 봇마다 받은 묶음 · 저장 patch · 날 지문 바이트 같음)을 보고 올렸다(PM 12-03 결정).
// ★끄는 길: `T1498_AWAKE=0`(또는 빈 글자) = 종전 바이트(이 모듈을 읽는 넷이 다 끔). 값 4 · 5 · 'v'(verify)는 종전 그대로 켜는 손잡이다(끔 기본).
//   환경에 이름이 **없을 때만** 기본을 쓴다 — 하네스가 빈 글자로 준 '끔'은 끔이다.
// 읽는 곳(이 파일만 본다 · 사본 0): `awake-list.js` · `stand-skip.js` · `body-cols.js` · `chunk.js`.
'use strict';
const E = (typeof process !== 'undefined' && process.env) || {};
const DEF = '3';
module.exports = (E.T1498_AWAKE === undefined ? DEF : String(E.T1498_AWAKE)).trim();
