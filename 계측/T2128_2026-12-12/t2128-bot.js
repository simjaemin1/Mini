'use strict';
// T2128 봇 — 밖에서 추위를 타는 마을 몸(켬 `T2128_NPC_OUT_COLD` 꼴)을 몸 정본 함수로 굴린다(제품 0 · 세계 판 0).
//   한 걸음 = 몸 1초 = 게임 1분(하루 1,440 걸음 · 운영 배율). 기온 = 게임 식 그대로(dayT = 날 + 위상 · dayPh = 현지 위상 · 고도 0).
//   밖 걸음 = 존 `_t2128Env` 꼴(실내 거짓 · 불 곁 거짓 · 불 몫 없음 · 완충 sh · 바람 wx · 옷 방한 warm) · 집 안 걸음 = 존 `t1518NpcColdStep` 꼴(실내 참 · 불 곁 거짓 · fireF = villageFuelF = f · 완충 1 · 바람 0).
//   꼴 env: T2128_FORM = 'out0,out1,sh,wx,warm,f' — 하루 위상 [out0, out1) 동안 밖(out0 > out1 이면 자정 넘김 · out0 = out1 = 늘 밖) · 나머지는 집 안(f < 0 = 집 없음 = 늘 밖).
//   회복: 존 마을 몸은 이 판에서 밤사이 체력이 안 오름(실제 시계 켬 판 p107: 76.75 가 위상 0.80 ~ 0.22 내내 그대로) — 봇도 회복 0(T2128_REGEN=1 이면 날 머리(위상 0)에 econ 하루치 18/6 — 존 마을 몸 회복은 `_lifeDaily` 날 경계뿐 · 초당 회복 없음 zone.js `_hpRegenStep`).
//   모드: day <날> <위상 시작> <걸음> — 한 줄 맞대기(시작 체력 100 · 몸 추위 T2128_C0)
//         season <첫 날> <날 수> — 날마다 아침(위상 0) 체력 · 그 밤 최저 기온 · 죽은 날
const path = require('path');
const ROOT = path.join(__dirname, '../..');
const B = require(path.join(ROOT, 'server/body')), W = require(path.join(ROOT, 'server/weather')), C = require(path.join(ROOT, 'server/calendar'));
const [O0, O1, SH, WX, WARM, F] = (process.env.T2128_FORM || '0,0.65,0,0.916,0,1').split(',').map(Number);
const REGEN = process.env.T2128_REGEN === '1';
function outAt(ph) { if (F < 0 || O0 === O1) return true; return O0 < O1 ? (ph >= O0 && ph < O1) : (ph >= O0 || ph < O1); }
function step(p, t) {
  const ph = t - Math.floor(t), out = outAt(ph);
  const ctx = out ? { day: Math.floor(t), dayT: t, dayPh: ph, night: ph >= 0.5, elevKm: 0, warmth: WARM, windExposure: WX, cover: 0, villageShelter: SH, nearFire: false, indoor: false }
    : { day: Math.floor(t), dayT: t, dayPh: ph, night: ph >= 0.5, elevKm: 0, warmth: WARM, windExposure: 0, cover: 0, villageShelter: 1, nearFire: false, fireF: F, indoor: true, villageFuelF: F };
  B.coldStep(p, 1, ctx); B.hpDebtStep(p, 1); const n = B.takeHpDamage(p); p.hp -= n; return n;
}
function mk() { const p = { hp: 100, body: null }; B.ensure(p); if (process.env.T2128_C0) B.ensure(p).cold = +process.env.T2128_C0; return p; }
function nightMinC(d) { let m = Infinity; for (let k = 0; k <= 100; k++) { const ph = 0.5 + k * 0.005; const c = W.tempAtT(d + ph, 0, ph % 1); if (c < m) m = c; } return m; }
const MODE = process.argv[2];
if (MODE === 'day') {
  const D = +process.argv[3], P0 = +process.argv[4], NS = +process.argv[5], p = mk(); const tr = [];
  for (let s = 0; s < NS; s++) { const t = D + P0 + s / 1440; step(p, t); if (s % 60 === 59) tr.push([+(t % 1).toFixed(3), +B.ensure(p).cold.toFixed(3), +p.hp.toFixed(2)]); if (p.hp <= 0) break; }
  console.log(JSON.stringify({ form: process.env.T2128_FORM, D, P0, NS, hp: +p.hp.toFixed(2), tr: process.env.T2128_TRACE ? tr : undefined }));
} else if (MODE === 'season') {
  const D0 = +process.argv[3], N = +process.argv[4], p = mk(); const rows = []; let dead = null, hpMin = 100;
  for (let d = D0; d < D0 + N && dead == null; d++) {
    const hp0 = p.hp; let lost = 0;
    for (let s = 0; s < 1440; s++) { const t = d + s / 1440; lost += step(p, t); if (p.hp < hpMin) hpMin = p.hp; if (p.hp <= 0) { dead = d; break; } if (REGEN && s === 0 && p.hp < 100) p.hp = Math.min(100, p.hp + (p.hp < 60 ? 18 : 6)); }
    const dt = C.dateOf(d); rows.push({ d, date: `${dt.month}-${dt.dom}`, minC: +nightMinC(d).toFixed(2), hp0: +hp0.toFixed(1), lost, hp1: +Math.max(0, p.hp).toFixed(1) });
  }
  const byC = rows.slice().sort((a, b) => a.minC - b.minC), med = byC[Math.floor(byC.length / 2)], cold = byC[0];
  console.log(JSON.stringify({ form: process.env.T2128_FORM, regen: REGEN, D0, N, nights: rows.length, dead: dead != null ? (C.dateOf(dead).month + '-' + C.dateOf(dead).dom) : null, hpMin: +Math.max(0, hpMin).toFixed(1),
    medianNight: med, coldestNight: cold, lostDays: rows.filter((r) => r.lost > 0).length, last: rows[rows.length - 1] }));
}
// ── 걸음마다 몸 칸(who-hook `T2128_TRACE=1` 의 *.tr.*.json)으로 굴리기 ──
//   replay <tr 파일> <pid>          — 실제 판의 몸 칸 그대로 다시 굴려 체력을 견줌(맞대기 · 차 ±3 안이어야 season2 를 씀)
//   season2 <tr 파일> <pid> <첫 날> <날 수> — 그 몸의 마지막 온전한 하루(위상 1,440 칸)를 날마다 되풀이 · 기온만 그날 것(dayT = 날 + 위상 · dayPh = 위상)
const K = 11;
function rowsOf(file, pid) { const raw = require('fs').readFileSync(file); const o = JSON.parse((/\.gz$/.test(file) ? require('zlib').gunzipSync(raw) : raw).toString('utf8'))[pid]; if (!o) throw new Error('pid 없음 ' + pid); const r = []; for (let i = 0; i < o.n; i++) r.push(o.b.slice(i * K, i * K + K)); return { d0: o.d0, r }; }
function ctxOf(row, t, ph) { const [, , , ind, sh, wx, warm, ff, nf] = row; const c = { day: Math.floor(t), dayT: t, dayPh: ph, night: ph >= 0.5, elevKm: 0, warmth: warm, windExposure: wx, cover: 0, villageShelter: sh, nearFire: nf > 0, indoor: ind > 0 };
  if (ff >= 0) { c.fireF = ff; if (ind > 0) c.villageFuelF = ff; } return c; }
if (MODE === 'replay') {
  const { d0, r } = rowsOf(process.argv[3], process.argv[4]); const p = { hp: r[0][10], body: null }; B.ensure(p).cold = r[0][9];
  let minBot = p.hp, minReal = r[0][10], maxD = 0;
  for (let i = 1; i < r.length; i++) { const row = r[i]; if (Math.abs(p.hp - row[10]) > maxD) maxD = Math.abs(p.hp - row[10]);
    B.coldStep(p, row[0], ctxOf(row, d0 + row[1], row[2])); B.hpDebtStep(p, row[0]); p.hp -= B.takeHpDamage(p);
    if (p.hp < minBot) minBot = p.hp; if (row[10] < minReal) minReal = row[10]; }
  const last = r[r.length - 1];
  console.log(JSON.stringify({ pid: process.argv[4], steps: r.length, botEnd: +p.hp.toFixed(2), realEnd: last[10], botMin: +minBot.toFixed(2), realMin: minReal, maxStepDiff: +maxD.toFixed(2), coldEnd: [+B.ensure(p).cold.toFixed(3), +last[9].toFixed(3)] }));
} else if (MODE === 'season2') {
  const { r } = rowsOf(process.argv[3], process.argv[4]), D0 = +process.argv[5], N = +process.argv[6];
  const slot = new Array(1440).fill(null);   // 위상 칸마다 마지막으로 본 몸 칸(뒤의 날이 앞을 덮음 = 마지막 하루)
  for (const row of r) slot[Math.min(1439, Math.floor(row[2] * 1440))] = row;
  let last = null; for (let i = 0; i < 1440; i++) { if (slot[i]) last = slot[i]; else slot[i] = last; } for (let i = 0; i < 1440 && !slot[i]; i++) slot[i] = last;
  const outShare = slot.filter((x) => x && !(x[3] > 0)).length / 1440;
  const p = { hp: 100, body: null }; B.ensure(p); const rows = []; let dead = null, hpMin = 100;
  for (let d = D0; d < D0 + N && dead == null; d++) {
    const hp0 = p.hp; let lost = 0;
    for (let s = 0; s < 1440; s++) { const ph = s / 1440, t = d + ph; const row = slot[s]; B.coldStep(p, 1, ctxOf(row, t, ph)); B.hpDebtStep(p, 1); const n = B.takeHpDamage(p); p.hp -= n; lost += n;
      if (REGEN && s === 0 && p.hp < 100) p.hp = Math.min(100, p.hp + (p.hp < 60 ? 18 : 6)); if (p.hp < hpMin) hpMin = p.hp; if (p.hp <= 0) { dead = d; break; } }
    const dt = C.dateOf(d); rows.push({ d, date: `${dt.month}-${dt.dom}`, minC: +nightMinC(d).toFixed(2), hp0: +hp0.toFixed(1), lost, hp1: +Math.max(0, p.hp).toFixed(1) });
  }
  const byC = rows.slice().sort((a, b) => a.minC - b.minC), med = byC[Math.floor(byC.length / 2)], cold = byC[0];
  console.log(JSON.stringify({ pid: process.argv[4], outShare: +outShare.toFixed(3), regen: REGEN, D0, N, nights: rows.length, dead: dead != null ? `${C.dateOf(dead).month}-${C.dateOf(dead).dom}` : null, hpMin: +Math.max(0, hpMin).toFixed(1),
    medianNight: med, coldestNight: cold, lostDays: rows.filter((x) => x.lost > 0).length, last: rows[rows.length - 1] }));
}
