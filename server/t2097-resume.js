'use strict';
// ★★[T2097 2026-12-12 · T2092 맺음 · 손잡이 `T2097_RESUME_AT_STOP` — 끔 기본 · '1' 만 켬 · 끔 = 이 파일이 아무것도 안 함(종전 바이트 · 날 뜀 T728 ⑥ 그대로)]
//   **껐다 켜면 멈췄던 날에서 잇는다.** 세계의 공식 시계(하늘 · 철 · 플레이어 쪽 게임 날 · 로트 순간 · 짐승 셈 · 길 · welcome `epoch`)는 다
//   (지금 − `WORLD.worldEpoch`) ÷ 하루 한 칸을 거치고, econ 날은 메타 앵커(`villages.js` `_t728Restore`)가 그 시계에서 다시 잰다(T2092 표 ㉮ 아홉 자리).
//   ⇒ 부팅 첫머리에 한 번: 꺼져 있던 시간 = 지금 − 마지막 저장이 적은 벽시계(메타 앵커 `at` — 낮 메타 · 마감 · 종료 · 원자 저장이 다 적는다 ·
//     우아한 종료든 강제 종료든 디스크의 세계가 그 순간 것이니 같은 식) · `WORLD.worldEpoch` = 앵커에 적힌 epoch + 그 시간.
//     앵커(epoch · at)도 같은 만큼 민다(`fixAnchor` — 안 밀면 T1340 같은 날 앵커를 잃는다 · T2092 B0).
//   쌓인 밀림 = 메타 앵커 `epoch` 한 칸(저장이 `state.epoch` 를 그대로 적는다 — 새 칸 0). 새 수 0.
//   ⚠존이 둘 이상인 세계(`hostedZoneIds` 둘 이상)는 밀지 않는다 — 존 사이 날 경계(`xzone.js`)가 존마다 같은 epoch 를 전제(밀림을 central 이 쥐는 일은 뒤 카드).
//   ★[T2102 · PM 결정 "한 번 쌓인 밀림은 그 세계의 것"] 밀림이 0 이 아니면 앵커에 칸 하나 `k2097: {acc, base}`(쌓인 밀림 ms · 설정 epoch)를 적는다.
//     끔으로 다시 띄워도 이 칸이 있으면 epoch = base + acc 로 읽는다(더 밀지만 않음) → 앵커 epoch 와 같아 종전 날 뜀(T728 ⑥)이 그 위에서 돈다 ·
//     화면 날 = 마을 날(T2097 보고의 80날 어긋남 고침). 칸이 없는 세계(밀어 본 적 없는 세계)의 끔 = 종전 바이트(메타를 읽기만 하고 아무것도 안 바꿈).
//     메타는 SQLite 에서 앵커 언저리 600자만 꺼낸다(큰 JSON 을 JS 로 안 올림).
// ★★[T2199 2026-12-13 · 승인 대기 — 재민 답 뒤에만 main 에 내림] 켬 기본으로 뒤집음 — `'0'` 만 끔(되돌림 `T2097_RESUME_AT_STOP=0` = 종전 바이트).
//   재민 10-14 판정 "멈춘 동안의 시간은 따라잡지 않고 지난 채로 버린다"를 뒤집는 물음("껐다 켜면 멈췄던 날에서 이을까")의 답이 "잇기"일 때만 이 커밋을 내린다.
const ON = process.env.T2097_RESUME_AT_STOP !== '0';
const S = { on: ON, applied: false, off: 0, epoch0: null, epoch: null, at: null, acc0: 0, why: '', W: null };
const NUM = '(-?[0-9.]+(?:[eE][-+]?[0-9]+)?)';
const RE = new RegExp(`^"anchor":\\{"day":${NUM},"g":(?:${NUM}|null),"epoch":${NUM},"dayMs":${NUM},"at":${NUM}(?:,"k2097":\\{"acc":${NUM},"base":${NUM}\\})?`);
const say = (z, w) => { S.why = w; console.log(`[${z}] ⏸ [T2097] 멈춘 날에서 잇기 — ${w}`); return S; };

// 앵커 언저리만 꺼냄 — 행 없음 null · 앵커 없음 ''
function _anchorText(db, zoneId) {
  if (db && db.db && db.db.prepare) {
    const r = db.db.prepare(`SELECT substr(data, instr(data, '"anchor":{'), 600) AS a, instr(data, '"anchor":{') AS i FROM world_meta WHERE zone = ?`).get(zoneId);
    if (!r) return null; return r.i > 0 ? String(r.a) : '';
  }
  const row = db && db.getWorldMeta ? db.getWorldMeta(zoneId) : null;
  if (!row || !row.data) return null; const s = String(row.data), i = s.indexOf('"anchor":{'); return i < 0 ? '' : s.slice(i, i + 600);
}

function boot(db, zoneId, WORLD, nowMs) {
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  S.W = WORLD; S.epoch0 = WORLD.worldEpoch || 0;
  try {
    const H = require('./zone-config').hostedZoneIds(process.env);
    if (H && H.size > 1) return ON ? say(zoneId, `존 ${H.size} — 밀지 않음`) : S;
    const a = _anchorText(db, zoneId);
    if (a == null) return ON ? say(zoneId, '메타 행 없음(첫 부팅)') : S;
    const m = a ? RE.exec(a) : null;
    if (!m) return ON ? say(zoneId, a ? '앵커 꼴 모름' : '앵커 없음') : S;
    const ep = +m[3], dayMs = +m[4], at = +m[5], hasK = m[6] != null, acc = hasK ? +m[6] : 0, base = hasK ? +m[7] : null;
    // 끔: 밀림 칸이 있는 세계만 — 그 밀림을 그대로 읽는다(꺼져 있던 시간은 안 민다 · 종전 날 뜀이 앵커와 같은 시계 위에서 돈다)
    if (!ON) {
      if (!hasK) return S;   // 종전 바이트
      if (base !== S.epoch0) { console.log(`[${zoneId}] ⏸ [T2097] 쌓인 밀림 칸 — 설정 epoch ${base} ≠ 지금 ${S.epoch0} · 안 읽음`); return S; }
      S.acc0 = acc; WORLD.worldEpoch = base + acc; S.epoch = WORLD.worldEpoch; S.applied = true; S.off = 0; S.at = at;
      console.log(`[${zoneId}] ⏹ [T2097] 손잡이 끔 — 쌓인 밀림 ${(acc / 3600000).toFixed(2)}시간은 그 세계의 것으로 읽음 · epoch ${S.epoch}(꺼져 있던 시간은 안 밂 · 종전 날 뜀)`);
      return S;
    }
    const curDay = parseInt(process.env.VILLAGE_DAY_MS || '', 10) || WORLD.dayLengthMs;   // `villages.js` state.dayMs 와 같은 산수
    if (dayMs !== curDay) return say(zoneId, `하루 길이 ${dayMs} ≠ 지금 ${curDay} — 밀지 않음`);
    if (hasK && base !== S.epoch0) return say(zoneId, `설정 epoch ${base} ≠ 지금 ${S.epoch0} — 밀지 않음`);
    // ★[T2104 덧] 강제 종료 뒤 — 마지막 메타 저장(`at`)보다 사유지 시계의 "살아 있었다"(`deedclock:<존>.alive` · 주기 저장 길 30초 · T1402 · 새 쓰기 0)가 늦으면 그것부터 센다
    //   "살아 있었다"는 그때의 epoch 와 짝이어야 한다 — 켬이 밀어 둔 세계면 사유지 시계 줄에 그 epoch(`e2097` · `aliveMark` · 켬 · 민 세계만 적음)가 있다.
    //   짝이 없으면 앵커 epoch 가 설정값(밀어 본 적 없는 세계 — 그 사이 epoch 가 안 바뀜)일 때만 쓴다 · 아니면 종전대로 앵커 `at`.
    let alive = NaN, aEp = NaN; try { const r = db && db.getWorldMeta ? db.getWorldMeta('deedclock:' + zoneId) : null; if (r && r.data) { const d = JSON.parse(String(r.data)); alive = +d.alive; aEp = +d.e2097; } } catch (e) {}
    let last = at, ep2 = ep;
    if (Number.isFinite(alive) && alive > at && alive <= now) { if (Number.isFinite(aEp)) { last = alive; ep2 = aEp; } else if (ep === S.epoch0) last = alive; }
    S.alive = last !== at ? alive : null;
    S.acc0 = ep2 - S.epoch0; S.off = Math.max(0, now - last); S.at = at;
    WORLD.worldEpoch = ep2 + S.off; S.epoch = WORLD.worldEpoch; S.applied = true;
    console.log(`[${zoneId}] ⏯ [T2097] 멈춘 날에서 잇기 — 꺼져 있던 시간 ${(S.off / 60000).toFixed(1)}분 · epoch ${ep2} → ${S.epoch}(쌓인 밀림 ${((S.epoch - S.epoch0) / 3600000).toFixed(2)}시간)`);
  } catch (e) { say(zoneId, '오류 ' + e.message); }
  return S;
}
// 메타 앵커를 같은 시계로 — `_t728Restore` 가 epoch · at 를 견주기 전에 부른다(안 민 판 = 무동작 · 끔 읽기는 앵커 epoch 가 이미 같아 무동작)
function fixAnchor(M) {
  if (!S.applied || !M || !M.anchor) return;
  M.anchor.epoch = S.epoch; if (Number.isFinite(M.anchor.at)) M.anchor.at += S.off;
}
// 저장 앵커에 붙일 칸 — 밀림 0 이면 {}(종전 바이트)
function mark(epoch) {
  if (!S.applied || S.epoch0 == null) return {};
  const acc = (Number.isFinite(epoch) ? epoch : (S.W ? S.W.worldEpoch : S.epoch)) - S.epoch0;
  return acc ? { k2097: { acc, base: S.epoch0 } } : {};
}
// ★★[T2104 · 노트북을 덮었다 열면 — 프로세스가 얼었다 깸] 켬에서만: 틱 사이 벽시계 틈이 문턱(`FREEZE_MS`)을 넘으면 서버가 돌지 않은 시간이다 —
//   껐다 켬과 같은 방식으로 그 틈만큼 `WORLD.worldEpoch` · 마을 `state.epoch`(+ 벽시계 축 캐러밴 몸 칸)을 밀고 쌓인 밀림(`k2097.acc`)에 더한다.
//   문턱 = 기술 상수(게임 수 아님): 평시 가장 긴 틱 틈(보고 T2104 표 1 · 날 마감 포함)보다 넉넉히 큰 120초. `zone.js` 게임 틱 머리가 부른다.
//   끔 = 무동작(종전 — 얼었다 깨면 벽시계대로 날이 간다).
const FREEZE_MS = 120000;
const F = { n: 0, ms: 0 };
function guard(now, last, zoneId) {
  if (!ON || !S.W || !(now - last > FREEZE_MS)) return 0;
  const sh = now - last, ep = S.W.worldEpoch || 0;
  S.W.worldEpoch = ep + sh; S.epoch = S.W.worldEpoch; S.applied = true; F.n++; F.ms += sh;
  try { const V = require('./villages'); if (V.__t2104Shift) V.__t2104Shift(sh); } catch (e) { console.log(`[${zoneId}] ⏸ [T2097] 얼었다 깸 — 마을 시계 못 밂 ${e.message}`); }
  console.log(`[${zoneId}] ⏯ [T2097] 얼었다 깸 — 벽시계 틈 ${(sh / 60000).toFixed(1)}분 · epoch ${ep} → ${S.epoch}(쌓인 밀림 ${((S.epoch - S.epoch0) / 3600000).toFixed(2)}시간)`);
  return sh;
}
// 사유지 시계 "살아 있었다" 줄(zone `_t1402Save` · 30초 주기 저장 길)에 얹을 칸 — 켬 · 민 세계만 그때의 epoch(끔 · 안 민 세계 = {} = 종전 바이트)
function aliveMark() { return ON && S.applied && S.W ? { e2097: S.W.worldEpoch || 0 } : {}; }
module.exports = { ON, FREEZE_MS, aliveMark, boot, fixAnchor, mark, guard, freezeStat: () => Object.assign({}, F), stat: () => { const o = Object.assign({}, S); delete o.W; return o; } };
