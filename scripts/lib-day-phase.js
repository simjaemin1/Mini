'use strict';
// (@regress 없음 — 러너 밖 · 공용 자 · 제품 무변)
// === scripts/lib-day-phase.js — 긴 하루(`VILLAGE_DAY_MS` 몇 시간) 서버 하네스의 **띄운 순간 세계 하루 자리**를 박는 정본 한 자리 [T2291] ===
//
// ★왜 [T2286 뿌리 · T2291 전수] 세계 시계 원점 `worldEpoch` 이 0 이라 세계 날 = floor(Date.now() / dayMs) 다. 하루를 6시간으로 늘린 하네스는
//   "판 20분이면 날 경계를 거의 안 건넌다"고 여겼지만, 경계가 **벽시계 고정 시각**(UTC 0 · 6 · 12 · 18시)에 서고 동쪽 마을이 그보다
//   하루의 17 ~ 28 % 먼저 자정을 넘어 현지 자정 창(`state._t731` · T731)이 UTC 04:20 · 10:30 · 16:48 · 22:30 께 한 시간 남짓 열린다.
//   그 띠에 뜬 판은 훅의 "고요한 순간"(`!st._t731`)이 판 상한까지 안 와 멈췄다(t2001 · meal-journal CI 빨강 시각이 다 이 띠 · 보고/T2286).
// ★이 자 — 하루 길이를 기준(`base`, 기본 6시간) 곁에서 골라 **지금 이 순간이 세계 하루의 `phase` 자리**(0 ~ 1)에 오게 한다:
//     dayMs = round(now / (floor(now / base) + phase))  ⇒  now / dayMs = floor(now / base) + phase(± 1 ms 몫)
//   기본 phase 0.35 = 현지 몫 0.35 ~ 0.63(경도 몫 0 ~ 0.28) — 자정 창 · 세계 경계에서 몇 시간 떨어진다(판 20분 = 6시간 하루의 0.06).
//   오늘을 박지 않고 판 머리의 시각에서 셈한다(하네스 규약 ② — 주입) · 제품 손잡이 0 · `Date` 를 안 옮긴다(lint ⑯ 와 다른 자).
// ★env `<PREFIX>_PHASE`(예: `T2042_PHASE=0.8`)를 주면 그 자리에서 뜬다 — 창 안에서 띄운 옛 꼴 재현용(미끼 · 증인 판).
// ⚠짧은 하루(몇 분 아래)엔 못 쓴다 — 정수 ms 하루로는 자리가 안 박힌다(1 ms 바꿈이 하루 몫을 now/dayMs² 만큼 옮김). 짧은 하루 판은
//   경계를 여러 번 건너도록 짠 판이라 띠와 상관이 없다(T2291 표). 벽시계 자체를 옮기려면 `lib-epoch-pin`(E2E_NOW_SHIFT_MS) · `lib-phase`.
// 부르는 곳: test-t2001 · test-t2186 · test-t2042 · test-t2063 · test-t2200 · test-t2237(`test-harness-lint` ㉒ 가 긴 하루 서버 하네스에 이 자를 요구한다).
const H6 = 6 * 3600000;

/** 지금(`now`)이 세계 하루 `phase` 자리에 오는 하루 길이(ms · 정수). env `<prefix>_PHASE` 가 있으면 그 값이 이긴다. */
function dayAt(prefix, phase, base, now) {
  const e = prefix ? process.env[prefix + '_PHASE'] : undefined;
  const p = (e !== undefined && e !== '' && Number.isFinite(+e)) ? +e : (Number.isFinite(+phase) ? +phase : 0.35);
  const B = +base > 0 ? +base : H6, n = Number.isFinite(+now) ? +now : Date.now();
  if (!(p >= 0 && p < 1)) throw new Error(`lib-day-phase: phase 는 0 ~ 1 — ${p}`);
  if (B < 3600000) throw new Error(`lib-day-phase: 기준 하루가 한 시간 아래(${B} ms) — 정수 ms 하루로는 자리가 안 박힌다`);
  return Math.round(n / (Math.floor(n / B) + p));
}
/** 하루 길이 `dayMs` 에서 `now` 의 세계 하루 자리(0 ~ 1) — 증인 줄 · 하네스 자가 검사용. */
function phaseOf(dayMs, now) { const n = Number.isFinite(+now) ? +now : Date.now(); return (n % dayMs) / dayMs; }

module.exports = { dayAt, phaseOf, H6 };
