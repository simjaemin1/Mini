// @harness-only — T2309 표 뽑개(하네스 아님): 평년값 켬 ↔ `T2147_HANBANDO_NORMALS=0` 에서 플레이어가 겪는 날씨 날 수(해발 0 · 한반도 존).
//   제품을 존처럼 싣는다(zone.js 와 같은 `applyZoneClimate('hanbando')` 한 번) · 순수 함수만 부른다 · 날짜 박음 0(달력 정본에서 읽음).
//   쓰는 법: node 계측/T2309_2026-12-19/wxyear.js [해 수=2]  /  T2147_HANBANDO_NORMALS=0 node …
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const Wx = require(path.join(ROOT, 'server', 'weather.js'));
Wx.applyZoneClimate('hanbando');
const Snow = require(path.join(ROOT, 'server', 'snow.js'));
const Ev = require(path.join(ROOT, 'server', 'events.js'));
const YEARS = +(process.argv[2] || 2);
const cal = (d) => { const c = Ev.calendarOf(d); return `${c.year}년 ${c.month}/${c.dom}`; };
const out = [];
for (let y = 0; y < YEARS; y++) {
  const c0 = Ev.calendarOf(y * 365 + 1), ys = c0.yearStart, ye = c0.yearEnd;   // 달력 해(1/1 ~ 12/31)
  let snowD = 0, snowCmD = 0, maxCm = 0, maxD = -1, first = -1, last = -1, frostD = 0, frostFirst = -1, frostLast = -1, precipD = 0, accD = 0;
  let minNight = 99, maxDay = -99; const lab = {};
  for (let d = Math.max(0, ys); d <= ye; d++) {
    const s = Snow.mm.at(d), cm = Snow.mm.depthCmAt ? Snow.mm.depthCmAt(d) : 0;
    if (s > 0) { snowD++; if (first < 0) first = d; last = d; }
    if (cm >= 1) snowCmD++;
    if (cm > maxCm) { maxCm = cm; maxD = d; }
    const f = Snow.mm.frostOf(d); if (f > 0) { frostD++; if (frostFirst < 0) frostFirst = d; frostLast = d; }
    if (Wx.precipAt(d) > 0) precipD++;
    if (Snow.mm.accOf(d) > 0) accD++;
    const tn = Wx.tempAt(d, true, 0), td = Wx.tempAt(d, false, 0);
    if (tn < minNight) minNight = tn; if (td > maxDay) maxDay = td;
    const ln = Wx.label(Wx.outdoorCold(d, true, 0)).ko; lab[ln] = (lab[ln] || 0) + 1;
  }
  // 첫눈 = 가을 이후 처음 쌓인 날(해 머리의 겨울 눈과 가르려고 7/1 뒤)
  let fallFirst = -1; for (let d = Math.max(0, ys); d <= ye; d++) { const c = Ev.calendarOf(d); if (c.month >= 7 && Snow.mm.accOf(d) > 0) { fallFirst = d; break; } }
  let fallFrost = -1; for (let d = Math.max(0, ys); d <= ye; d++) { const c = Ev.calendarOf(d); if (c.month >= 7 && Snow.mm.frostOf(d) > 0) { fallFrost = d; break; } }
  out.push({ year: c0.year, days: [Math.max(0, ys), ye], snowOnGround: snowD, snow1cm: snowCmD, maxCm: +maxCm.toFixed(2), maxAt: maxD >= 0 ? cal(maxD) : '-',
    snowFallNights: accD, precipDays: precipD, fallFirstSnow: fallFirst >= 0 ? cal(fallFirst) : '-', frostNights: frostD, fallFirstFrost: fallFrost >= 0 ? cal(fallFrost) : '-',
    minNightC: +minNight.toFixed(1), maxDayC: +maxDay.toFixed(1), nightLabels: lab });
}
console.log(JSON.stringify({ normals: process.env.T2147_HANBANDO_NORMALS === '0' ? '=0' : '켬', rows: out }));
