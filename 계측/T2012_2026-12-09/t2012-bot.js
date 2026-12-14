#!/usr/bin/env node
// (@regress 없음 — T2012 계측 · 제품 무변) 불 꺼진 집 하룻밤 표 — 곱 H × 마을 몫 S × 밤 최저 ℃.
//   T1991 봇(`계측/T1991_2026-12-09/t1991-bot.js`)과 같은 걸음: body.js 정본 coldStep · hpDebtStep · takeHpDamage 를 1초씩 720번(밤 18 ~ 6시 · 몸 720초 · 운영 배율 1).
//   몸 = 마을 사람(그 마을 화덕 세기 0 · 마을 몫 칸 0 · 불 칸 0) · 맨몸 · 집 안 · 마을 한복판(완충 1 · T2005 켬 세계면 마을 안 집이 다 이 꼴) · 바람 0.48(T1991 판 자리).
//   밤 최저 ℃ 는 고도(감률 −6.5 ℃/km — 정본 weather.tempAtT)를 골라 맞춘다(날 1,037 밤 고도 0 = −4.2 ℃).
//   쓰는 법: node t2012-bot.js [날 1037] → 표(markdown) · json 은 stdout 끝 @@ 뒤.
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '../..');
const STEPS = 720;
if (process.argv[2] === '--worker') {
  const B = require(path.join(ROOT, 'server/body')), W = require(path.join(ROOT, 'server/weather'));
  const D = +process.argv[3], el = +process.argv[4], wind = +process.argv[5];
  const p = { hp: 100, body: null }; let lost = 0, cmax = 0, minC = 99, dead = null;
  for (let s = 0; s < STEPS; s++) {
    const t = D + 0.75 + s / 1440;
    const ctx = { day: Math.floor(t), dayT: t, night: true, elevKm: el, warmth: 0, villageShelter: 1, windExposure: wind, cover: 0, nearFire: false, fireF: 0, indoor: true, villageFuelF: 0 };
    B.coldStep(p, 1, ctx); B.hpDebtStep(p, 1); const n = B.takeHpDamage(p); lost += n; p.hp -= n;
    if (p.hp <= 0 && dead == null) dead = s;
    if (p.body.cold > cmax) cmax = p.body.cold;
    const c = W.tempAtT(t, el); if (Number.isFinite(c) && c < minC) minC = c;
  }
  process.stdout.write('@@' + JSON.stringify({ lost, hp: Math.max(0, p.hp), dead, cmax: +cmax.toFixed(3), minC: +minC.toFixed(1) }));
  process.exit(0);
}
const D = +process.argv[2] || 1037, WIND = 0.48;
const W = require(path.join(ROOT, 'server/weather'));
function nightMin(el) { let m = 99; for (let s = 0; s < STEPS; s++) { const c = W.tempAtT(D + 0.75 + s / 1440, el); if (c < m) m = c; } return m; }
function elevFor(target) { let lo = 0, hi = 5; if (nightMin(0) <= target) return 0; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (nightMin(mid) > target) lo = mid; else hi = mid; } return +hi.toFixed(4); }
const TEMPS = (process.env.T2012_TEMPS || '-4,-10,-15').split(',').map(Number);
const HS = (process.env.T2012_HOUSE || '1.0,0.9').split(',');
const SS = (process.env.T2012_SHELTER || '0,0.1,0.2,0.3,0.45,0.65').split(',');
const EL = TEMPS.map((c) => (c >= nightMin(0) - 0.05 && c <= nightMin(0) + 0.3) ? 0 : elevFor(c));
const rows = [];
for (const H of HS) for (const S of SS) {
  const r = { house: H, shelter: S, cells: [] };
  for (let i = 0; i < TEMPS.length; i++) {
    const env = Object.assign({}, process.env, { T1518_FUEL_COLD: '1', T1958_COLD_HOUSE: H, T1958_COLD_SHELTER: S });
    const o = spawnSync(process.execPath, [__filename, '--worker', String(D), String(EL[i]), String(WIND)], { env, encoding: 'utf8' });
    const m = /@@(.*)$/.exec(o.stdout || ''); r.cells.push(m ? JSON.parse(m[1]) : { err: (o.stderr || '').slice(-200) });
  }
  rows.push(r);
}
console.log('| 곱 · 몫 | ' + TEMPS.map((c, i) => `밤 최저 ${rows[0].cells[i].minC} ℃(고도 ${EL[i]} km)`).join(' | ') + ' |');
console.log('|---|' + TEMPS.map(() => '---').join('|') + '|');
for (const r of rows) console.log(`| ${r.house} · ${r.shelter} | ` + r.cells.map((c) => c.err ? 'ERR' : (c.dead != null ? `0 (죽음 · ${Math.round(c.dead / 60 * 10) / 10}시간째)` : `${c.hp} (−${c.lost} · 추위 ${c.cmax})`)).join(' | ') + ' |');
process.stdout.write('\n@@' + JSON.stringify({ D, WIND, TEMPS, EL, rows }) + '\n');
