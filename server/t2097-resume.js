'use strict';
// ★★[T2097 2026-12-12 · T2092 맺음 · 손잡이 `T2097_RESUME_AT_STOP` — 끔 기본 · '1' 만 켬 · 끔 = 이 파일이 아무것도 안 함(종전 바이트 · 날 뜀 T728 ⑥ 그대로)]
//   **껐다 켜면 멈췄던 날에서 잇는다.** 세계의 공식 시계(하늘 · 철 · 플레이어 쪽 게임 날 · 로트 순간 · 짐승 셈 · 길 · welcome `epoch`)는 다
//   (지금 − `WORLD.worldEpoch`) ÷ 하루 한 칸을 거치고, econ 날은 메타 앵커(`villages.js` `_t728Restore`)가 그 시계에서 다시 잰다(T2092 표 ㉮ 아홉 자리).
//   ⇒ 부팅 첫머리에 한 번: 꺼져 있던 시간 = 지금 − 마지막 저장이 적은 벽시계(메타 앵커 `at` — 낮 메타 · 마감 · 종료 · 원자 저장이 다 적는다 ·
//     우아한 종료든 강제 종료든 디스크의 세계가 그 순간 것이니 같은 식) · `WORLD.worldEpoch` = 앵커에 적힌 epoch + 그 시간.
//     앵커(epoch · at)도 같은 만큼 민다(`fixAnchor` — 안 밀면 T1340 같은 날 앵커를 잃는다 · T2092 B0).
//   쌓인 밀림 = 메타 앵커 `epoch` 한 칸(저장이 `state.epoch` 를 그대로 적는다 — 새 칸 0). 새 수 0.
//   ⚠존이 둘 이상인 세계(`hostedZoneIds` 둘 이상)는 밀지 않는다 — 존 사이 날 경계(`xzone.js`)가 존마다 같은 epoch 를 전제(밀림을 central 이 쥐는 일은 뒤 카드).
//   ⚠켬 세계를 끔으로 다시 띄우면 epoch 가 설정값(0)으로 돌아가 앵커 epoch 와 달라진다 → `_t728Restore` 가 "앵커 시계가 달라 날을 안 뛴다"(econ 날 그대로) ·
//     공식 시계(하늘 · 철 · 플레이어 게임 날)는 쌓인 밀림만큼 한꺼번에 뛴다(보고 T2097 표).
const ON = process.env.T2097_RESUME_AT_STOP === '1';
const S = { on: ON, applied: false, off: 0, epoch0: null, epoch: null, at: null, why: '' };
const NUM = '(-?[0-9.]+(?:[eE][-+]?[0-9]+)?)';
const RE = new RegExp(`"anchor":\\{"day":${NUM},"g":(?:${NUM}|null),"epoch":${NUM},"dayMs":${NUM},"at":${NUM}`, 'y');

function boot(db, zoneId, WORLD, nowMs) {
  if (!ON) return S;
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  try {
    const H = require('./zone-config').hostedZoneIds(process.env);
    if (H && H.size > 1) { S.why = `존 ${H.size} — 밀지 않음`; console.log(`[${zoneId}] ⏸ [T2097] 멈춘 날에서 잇기 — ${S.why}`); return S; }
    const row = db && db.getWorldMeta ? db.getWorldMeta(zoneId) : null;
    if (!row || !row.data) { S.why = '메타 행 없음(첫 부팅)'; console.log(`[${zoneId}] ⏸ [T2097] 멈춘 날에서 잇기 — ${S.why}`); return S; }
    const s = String(row.data), i = s.indexOf('"anchor":{');
    if (i < 0) { S.why = '앵커 없음'; console.log(`[${zoneId}] ⏸ [T2097] 멈춘 날에서 잇기 — ${S.why}`); return S; }
    RE.lastIndex = i; const m = RE.exec(s);
    if (!m) { S.why = '앵커 꼴 모름'; console.log(`[${zoneId}] ⏸ [T2097] 멈춘 날에서 잇기 — ${S.why}`); return S; }
    const ep = +m[3], dayMs = +m[4], at = +m[5];
    const curDay = parseInt(process.env.VILLAGE_DAY_MS || '', 10) || WORLD.dayLengthMs;   // `villages.js` state.dayMs 와 같은 산수
    if (dayMs !== curDay) { S.why = `하루 길이 ${dayMs} ≠ 지금 ${curDay} — 밀지 않음`; console.log(`[${zoneId}] ⏸ [T2097] 멈춘 날에서 잇기 — ${S.why}`); return S; }
    S.off = Math.max(0, now - at); S.epoch0 = WORLD.worldEpoch || 0; S.at = at;
    WORLD.worldEpoch = ep + S.off; S.epoch = WORLD.worldEpoch; S.applied = true;
    console.log(`[${zoneId}] ⏯ [T2097] 멈춘 날에서 잇기 — 꺼져 있던 시간 ${(S.off / 60000).toFixed(1)}분 · epoch ${ep} → ${S.epoch}(쌓인 밀림 ${((S.epoch - S.epoch0) / 3600000).toFixed(2)}시간)`);
  } catch (e) { S.why = '오류 ' + e.message; console.log(`[${zoneId}] ⏸ [T2097] 멈춘 날에서 잇기 — ${S.why}`); }
  return S;
}
// 메타 앵커를 같은 시계로 — `_t728Restore` 가 epoch · at 를 견주기 전에 부른다(끔 · 안 민 판 = 무동작)
function fixAnchor(M) {
  if (!S.applied || !M || !M.anchor) return;
  M.anchor.epoch = S.epoch; if (Number.isFinite(M.anchor.at)) M.anchor.at += S.off;
}
module.exports = { ON, boot, fixAnchor, stat: () => Object.assign({}, S) };
