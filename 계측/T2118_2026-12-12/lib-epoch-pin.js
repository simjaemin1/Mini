'use strict';
// (@regress 없음 — 러너 밖 · 하네스 아이 프리로드 · 제품 손잡이 0)
// === scripts/lib-epoch-pin.js — 세계 시계 기점(`zone-config WORLD.worldEpoch`)을 env `E2E_WORLD_EPOCH` 로 못 박는다 [T1910] ===
//   쓰는 곳: `e2e-first30` 이 띄우는 central · zone 아이(`NODE_OPTIONS=-r <이 파일>`) — 부모 판과 같은 기점이어야 낮밤 · 계절 · econ 날이 한 시계다.
//   기점은 제품 설정값 한 칸(클라도 welcome `epoch` 로 받는다 · `shot-model-preview` 도 같은 칸을 바꾼다) — env 가 없으면 아무것도 안 한다.
const v = process.env.E2E_WORLD_EPOCH;
if (v !== undefined && v !== '' && Number.isFinite(+v)) require(require('path').join(__dirname, '..', '..', 'server', 'zone-config')).WORLD.worldEpoch = +v;

// ★[T2106 덧] **세계 시각(낮 · 해 질 녘 · 밤)을 못 박는다** — env `E2E_NOW_SHIFT_MS`(부모가 `todShift()` 로 한 번 셈해 아이 셋에 같은 값을 준다).
//   왜 기점(worldEpoch)이 아니라 시계를 미나: 경도 하루(T720 켬 기본)의 서버 현지 시각(`localTod` · 몸 · 몹 · 기온)은 기점을 안 읽고 실제 UTC 를 읽는다 —
//   기점만 바꾸면 화면 하늘(클라 `worldPhase` = 기점 기준)과 몸 시계가 갈린다(T2083 의 "밤 그림이 낮"은 몸 시계만 바꾼 반대 꼴).
//   `Date.now` 하나를 같은 몫 밀면 서버 현지 시각 · 세계 몫 · 클라 하늘(welcome `serverNow` 로 차를 재 따라온다)이 한 시각을 가리킨다.
//   밀 몫은 하루보다 짧다(달력 · econ 날은 많아야 하루 어긋남 — 그림 판 몫). env 가 없으면 아무것도 안 한다(종전 그대로).
const _sh = process.env.E2E_NOW_SHIFT_MS;
if (_sh !== undefined && _sh !== '' && Number.isFinite(+_sh) && +_sh !== 0) {
  const _real = Date.now, d = +_sh;
  Date.now = function () { return _real.call(Date) + d; };
}

/** 이름 → 현지 시(0 ~ 24) — day 12:00 · dusk 해 지기 48분 전(어둠이 오는 중) · night 01:00(어둠 다 덮음) · 수는 그대로 시. */
function todHour(name) {
  const C = require(require('path').join(__dirname, '..', '..', 'server', 'zone-config'));
  const sunset = 24 * (C.SUNRISE_FRAC + C.WORLD.dayPhaseRatio);   // 해 짐(낮 몫 끝) — 지금 22:48
  if (name === 'day') return 12;
  if (name === 'dusk') return sunset - 0.8;
  if (name === 'night') return 1;
  const h = +name;
  if (!Number.isFinite(h)) throw new Error(`lib-epoch-pin: 시각 이름을 모름 — ${name}(day · dusk · night · 0 ~ 24)`);
  return ((h % 24) + 24) % 24;
}
/** 자리 xAbs(px)의 서버 현지 시각(`localTod` — 몸 · 몹 · 기온이 읽는 시계 · 경도 하루 끔이면 세계 몫 + 해 뜸)이 `tod` 가 되게 밀 몫(ms · 0 ≤ 몫 < 하루).
 *  ★화면 하늘(HUD 시각 · 밤 어둠)은 클라 `worldPhase` 가 셈한다 — 지금 클라는 welcome `worldClock` 의 `lonDay` 칸을 안 옮겨(30-n-net 1031) 경도 하루 켬에서도
 *    옛 식(존 안 x 몫 × 0.045 + 06:00)으로 그린다. 그래서 하늘은 서버 현지 시각과 자리에 따라 조금 갈린다(T2106 판: 첫 마을에서 하늘이 13분 앞) —
 *    그림 판은 클라 `gameTimeString()` · `darknessLevel()` 을 그림마다 같이 적는다(이 셈을 클라 식으로 베끼지 않는다).
 *  ★시각은 흐른다(실제 1초 = 게임 1분) — 못 박는 것은 아이가 뜨는 순간의 시각이다. 기동 · 짓기에 걸리는 몫만큼 앞당겨 주고, 밤 그림은 하늘이 어두워질 때까지 기다린다. */
function todShift(tod, xAbs, now = Date.now()) {
  const C = require(require('path').join(__dirname, '..', '..', 'server', 'zone-config'));
  const d = C.WORLD.dayLengthMs, want = todHour(tod) / 24;
  const cur = C.T720_LON_DAY ? C.localTod(xAbs, now) : (C.worldPhase(now) + C.SUNRISE_FRAC) % 1;
  return Math.round((((want - cur) % 1) + 1) % 1 * d);
}
/** 자리 xAbs 의 서버 현지 시각 "HH:MM"(밀린 시각 now 에서). */
function todNow(xAbs, now = Date.now()) {
  const d = require(require('path').join(__dirname, '..', '..', 'server', 'zone-config')).WORLD.dayLengthMs, m = Math.round((1 - todShift(0, xAbs, now) / d) * 1440) % 1440;
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
/** 아이 env 에 얹을 것(NODE_OPTIONS 프리로드 + 밀 몫) — `Object.assign(env, epochPinEnv(shift, env.NODE_OPTIONS))`. */
function epochPinEnv(shift, nodeOptions) {
  const pre = `-r ${require('path').join(__dirname, 'lib-epoch-pin.js')}`;
  return { E2E_NOW_SHIFT_MS: String(shift | 0), NODE_OPTIONS: nodeOptions ? `${nodeOptions} ${pre}` : pre };
}
module.exports = { todHour, todShift, todNow, epochPinEnv };
