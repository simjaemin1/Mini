// === 계측/T1518_2026-11-30/winter-indoor.js — 달마다 낮 · 밤 추위 목표점(body.coldTarget 정본 · 맨몸) · 들판 / 마을 밖 · 마을 안 / 집 안 불 없음 / 집 안 불 곁 / 마을 밖 집 — 평균 · 최대(읽기만)
const B = require(require('path').join(__dirname, '../../server/') + 'body.js');
const Cal = require(require('path').join(__dirname, '../../server/') + 'calendar.js');
const W = require(require('path').join(__dirname, '../../server/') + 'weather.js');
console.log('weather avail', W.available(), 'stage cold', B.STAGE_AT.cold);
const rows = {};
for (let day = 0; day < 365; day++) {
  const d = Cal.dateOf ? Cal.dateOf(day) : null; const m = d && (d.month != null ? d.month : d.m);
  if (![12,1,2].includes(m) && ![11,0,1].includes(m)) {}
  const key = m;
  for (const night of [true, false]) {
    for (const [nm, ctx] of [['out_wild', {}], ['out_vil', { villageShelter: 1 }], ['in_vil_nofire', { villageShelter: 1, indoor: true }], ['in_vil_fire', { villageShelter: 1, indoor: true, nearFire: true }], ['in_wild_nofire', { indoor: true }]]) {
      const t = B.coldTarget(Object.assign({ day, night, warmth: 0 }, ctx));
      const k = key + '|' + (night ? 'N' : 'D') + '|' + nm;
      const r = rows[k] || (rows[k] = { n: 0, s: 0, mx: 0 }); r.n++; r.s += t; r.mx = Math.max(r.mx, t);
    }
  }
}
console.log(JSON.stringify(Cal.dateOf(0)), JSON.stringify(Cal.dateOf(300)));
for (const k of Object.keys(rows).sort()) { const r = rows[k]; console.log(k, (r.s / r.n).toFixed(3), r.mx.toFixed(3)); }
