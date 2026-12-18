// === server/t2290-mark.js — 술어 칸 쓰기 표지(T2290 · 2026-12-18 · S10-3) =========================================================
//
// ★손잡이 둘(① 은 T2306 부터 켬 기본 · 되돌림 `T2290_SWEEP=0` = 종전 글자 · ② 는 끔 기본):
//   `T2290_SWEEP`   — 한 바퀴(`zone.js _sweepOne`)의 T1467 건넘 술어가 참인 몸을 고리 밖에서 한 번에 건넌다(①).
//   `T2290_CARAVAN` — 커널 준비(`zone.js _wwPreOne`)가 캐러밴 몸(`simCaravan`)을 열지 않는다(②).
//   값 '1' = 켬 · 'v' = 켬 + 그림자 견줌(틱마다 옛 길의 술어로 건넌 몸을 다시 셈 · 어긋난 틱을 센다 · 행동은 켬 길).
// ★무엇 — 두 문은 "지난번에 건널 수 있던 슬롯(players 차례 번호)"을 비트로 기억하고, 그 뒤 술어가 읽는 칸을 쓴 몸만 다시 본다.
//   몸을 다시 보게 하는 것이 이 표지다: 술어 칸(`floor` · `onStairId` · `falling` · `z` · `hunger` · `thirst` · `handingOff` ·
//   `canadiaVillage` · `simVillageId` · `simCaravan`)을 **문 밖에서** 쓰는 자리가 쓰기 뒤에 `d(p)` 를 부른다(전수 표 = 보고 T2290 §1).
//   문 안(한 바퀴 다섯 걸음)이 그 몸에 쓰는 것은 표지가 필요 없다 — 문이 연 몸은 다음 틱에 다시 술어를 읽는다.
//   players 에 몸이 들고 나거나 차례가 바뀌면(`awake-list` 쓰기 판 `wver`) 두 문은 몸 전부를 종전 길로 다시 본다.
// ★몸 칸 0(몸 모양 그대로) · 새 수 0 · 시간 건너뛰기 0.
'use strict';
const _v = (k) => (typeof process !== 'undefined' && process.env && process.env[k] || '').trim();
const _m = (k) => { const v = _v(k); return v === '1' ? 1 : v === 'v' ? 2 : 0; };
// ★[T2306 · PM 12-19] ① 켬 기본 — 없음 = 켬 · `'0'` = 되돌림(종전 글자) · 'v' = 켬 + 그림자 견줌(T2290 덩이 짝 차 낮 −1.32 · 밤 −1.45 µs/사람 · 정본 같음)
const _on = (k) => { const v = _v(k); return v === '0' ? 0 : v === 'v' ? 2 : 1; };
const SWEEP = _on('T2290_SWEEP'), CARAVAN = _m('T2290_CARAVAN');
const LOUD = _v('T2290_SWEEP') !== '' || CARAVAN > 0 || _v('T2290_LOG') === '1';   // 켬 기본 뒤로는 손잡이를 적었을 때만 머리 · 셈 줄을 찍는다
const ON = SWEEP > 0 || CARAVAN > 0;
const CAP = 1 << 16;          // 쌓인 표지가 이보다 많으면 줄을 버리고 넘침으로(다음 문이 몸 전부를 다시 본다)
const D1 = [], D2 = [];
const st = { marks: 0, over1: 0, over2: 0 };
// 쓰기 뒤 표지 — 부르는 쪽은 `if (T29.ON) T29.d(p)` 꼴(끔 = 한 글자도 안 돈다)
function d(p) {
  if (!p) return;
  st.marks++;
  if (SWEEP) { if (D1.length < CAP) D1.push(p); else st.over1++; }
  if (CARAVAN) { if (D2.length < CAP) D2.push(p); else st.over2++; }
}
module.exports = { SWEEP, CARAVAN, ON, LOUD, CAP, D1, D2, st, d };
