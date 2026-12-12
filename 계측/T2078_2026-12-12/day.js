'use strict';
// (@regress 없음 — T2078 덧 · 봇 · 고침 0) 마을 몸이 밖에서도 플레이어와 같은 추위 걸음을 밟는다면: 불 땐 집에서 밤을 지낸 몸이 겨울 낮(06:00 ~ 18:00)을 마을 안 밖에서 일하고 저녁에 몸 추위 · 체력이 얼마인가.
//   지금 꼴 = 밖 걸음 0 → 06:00 의 몸 추위가 18:00 까지 그대로(얼어 있음). 마을 땔감 있음(villageFuelF 1 · 마을 몫 0.65 그대로) · 가림 1 · 바람 0 · 고도 0 · 회복 = 마을 몸(자정만 · 낮 0).
//   쓰는 법: node day.js <날> <방한>
const path = require('path');
process.env.T1518_FUEL_COLD = '1'; process.env.T2045_COLD_OVER = '1';
if (process.argv[4] === 'dark') { process.env.T1958_COLD_SHELTER = '0'; process.env.T1958_COLD_HOUSE = '1.0'; }   // body 를 부르기 전에
const ROOT = path.join(__dirname, '../..');
const B = require(path.join(ROOT, 'server/body')), W = require(path.join(ROOT, 'server/weather'));
const D = +process.argv[2], WARM = +process.argv[3], DARK = process.argv[4] === 'dark';   // dark = 불 꺼진 마을(밤 화덕 0 · 낮도 마을 땔감 0 · 마을 몫 S 0)
const p = { hp: 100, body: null }; B.ensure(p);
function stp(t, indoor, fire) { const ph = t - Math.floor(t);
  B.coldStep(p, 1, { day: Math.floor(t), dayT: t, dayPh: ph, night: ph >= 0.5, elevKm: 0, warmth: WARM, windExposure: 0, cover: 0, villageShelter: 1, nearFire: false, fireF: fire, indoor, villageFuelF: DARK ? 0 : 1 });
  B.hpDebtStep(p, 1); p.hp -= B.takeHpDamage(p); }
for (let s = 0; s < 720; s++) stp(D - 1 + 0.5 + s / 1440, true, DARK ? 0 : 1);   // 불 땐 집 밤(앞날 18:00 ~ 06:00)
const c06 = B.ensure(p).cold, hp06 = p.hp; let cMax = c06, maxC = -99;
for (let s = 0; s < 720; s++) { const t = D + s / 1440; stp(t, false, 0); if (p.body.cold > cMax) cMax = p.body.cold; const c = W.tempAtT(t, 0, t % 1); if (c > maxC) maxC = c; }
console.log(JSON.stringify({ D, warmth: WARM, dark: DARK, dayMaxC: +maxC.toFixed(1), now: { cold18: +c06.toFixed(3), hp18: Math.round(hp06) }, step: { cold18: +p.body.cold.toFixed(3), coldMax: +cMax.toFixed(3), hp18: Math.round(p.hp) } }));
