'use strict';
// (@regress 없음 — T2147 계측 · 제품 0 · 세계 판 0) T2066 nightmin.js 꼴 + 켬 팔(존 기동과 같은 문 `applyZoneClimate('hanbando')`).
//   node 계측/T2147_2026-12-12/nightmin.js [해 수=100]   — 켬 = env T2147_HANBANDO_NORMALS=1
//   밤 최저 = 해 몫 0.70 ~ 1.00 을 1/200 날 걸음으로 훑은 최소 · 낮 최고 = 해 몫 0.00 ~ 0.70 최대 · 고도 0 · 겨울 = 11월 1일 ~ 3월 31일.
//   서리 = 밤 최저 < 0 ℃ — 가을 첫 서리(7월 뒤 첫 밤) · 봄 마지막 서리(7월 앞 마지막 밤) · 해마다 날짜(달 · 일)의 가운데.
const path = require('path'); const R = path.resolve(__dirname, '..', '..');
const W = require(path.join(R, 'server', 'weather')), C = require(path.join(R, 'server', 'calendar'));
const ap = W.applyZoneClimate('hanbando');
const N = +(process.argv[2] || 100), TH = [-4, -7, -10];
const rows = [];
for (let d = 0; ; d++) {
  const a = C.dateOf(d); if (a.year > N + 1) break;
  let m = Infinity, M = -Infinity;
  for (let k = 0; k <= 60; k++) { const ph = 0.70 + k * 0.005; const c = W.tempAtT(d + ph, 0, ph % 1); if (c < m) m = c; }
  for (let k = 0; k <= 70; k++) { const ph = k * 0.01; const c = W.tempAtT(d + ph, 0, ph); if (c > M) M = c; }
  rows.push({ d, y: a.year, mo: a.month, dom: a.dom, doy: a.doy != null ? a.doy : null, m, M });
}
const win = {};
for (const r of rows) {
  const wy = r.mo >= 11 ? r.y : (r.mo <= 3 ? r.y - 1 : null); if (wy == null || wy < 1 || wy > N) continue;
  const w = win[wy] || (win[wy] = { min: Infinity, c: TH.map(() => 0) }); if (r.m < w.min) w.min = r.m;
  TH.forEach((t, i) => { if (r.m < t) w.c[i]++; });
}
const W8 = Object.values(win);
const jan = rows.filter((r) => r.mo === 1 && r.y >= 2 && r.y <= N + 1), jul = rows.filter((r) => r.mo === 7 && r.y >= 1 && r.y <= N);
const avg = (xs) => +(xs.reduce((s, x) => s + x, 0) / xs.length).toFixed(1);
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); return s[s.length >> 1]; };
const first = [], last = [];
for (let y = 1; y <= N; y++) {
  const ys = rows.filter((r) => r.y === y);
  const spring = ys.filter((r) => r.mo < 7 && r.m < 0); if (spring.length) last.push(spring[spring.length - 1].mo * 100 + spring[spring.length - 1].dom);
  const fall = ys.filter((r) => r.mo > 7 && r.m < 0); if (fall.length) first.push(fall[0].mo * 100 + fall[0].dom);
}
const md = (v) => v == null ? null : `${Math.floor(v / 100)}월 ${v % 100}일`;
console.log(JSON.stringify({ on: W.T2147_HANBANDO_NORMALS, applied: ap, seed: W.CFG.SEED, winters: W8.length,
  janNightMinMean: avg(jan.map((r) => r.m)), janMeanOfDay: avg(jan.map((r) => (r.m + r.M) / 2)), coldestNight: +Math.min(...W8.map((w) => w.min)).toFixed(1),
  coldestPerWinterMedian: +med(W8.map((w) => w.min)).toFixed(1),
  nightsBelowPerWinter: Object.fromEntries(TH.map((t, i) => [t, +(W8.reduce((s, w) => s + w.c[i], 0) / W8.length).toFixed(1)])),
  julDayMaxMean: avg(jul.map((r) => r.M)), julNightMinMean: avg(jul.map((r) => r.m)), augDayMaxMean: avg(rows.filter((r) => r.mo === 8 && r.y <= N).map((r) => r.M)),
  firstFrostMedian: md(med(first)), lastFrostMedian: md(med(last)) }, null, 1));
