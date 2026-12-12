'use strict';
// (@regress 없음 — T2066 계측 · 제품 0 · 세계 판 0) 기온 식(server/weather.js tempAtT)만으로 겨울밤 최저 표.
//   node 계측/T2066_2026-12-12/nightmin.js [해 수=10]  — 씨앗은 env WEATHER_SEED(없으면 제품 기본 20260831)
//   밤 최저 = 그 밤 현지 해 몫 0.70 ~ 1.00(+ 다음 날 0 앞 · 해 뜸 06:00 앞)을 1/200 날 걸음으로 훑은 최소 · 고도 0(zone `elevKmAt` = 0)
//   겨울 = 그해 11월 1일 ~ 다음 해 3월 31일(달력 `dateOf`)
const path = require('path'); const R = path.resolve(__dirname, '..', '..');
const W = require(path.join(R, 'server', 'weather')), C = require(path.join(R, 'server', 'calendar'));
const N = +(process.argv[2] || 10), TH = [-4, -10, -12, -15];
const rows = [];
let d = 0;
while (true) {
  const a = C.dateOf(d); if (a.year > N + 1) break;
  // 밤 = 날 d 의 저녁(해 몫 0.70)부터 다음 해 뜸까지 · econ 분수 일 t 는 해 몫과 같은 몫으로 둠(연주기 · 편차는 며칠 주기라 몫 어긋남 영향 < 0.1 ℃)
  let m = Infinity, at = 0;
  for (let k = 0; k <= 60; k++) { const ph = 0.70 + k * 0.005; const t = d + ph; const c = W.tempAtT(t, 0, ph % 1); if (c < m) { m = c; at = ph; } }
  rows.push({ d, y: a.year, mo: a.month, dom: a.dom, m: Math.round(m * 10) / 10, at });
  d++;
}
const win = {};
for (const r of rows) {
  const wy = r.mo >= 11 ? r.y : (r.mo <= 3 ? r.y - 1 : null); if (wy == null || wy < 1 || wy > N) continue;
  const w = win[wy] || (win[wy] = { n: 0, min: Infinity, minAt: null, c: TH.map(() => 0), streak: TH.map(() => 0), cur: TH.map(() => 0) });
  w.n++; if (r.m < w.min) { w.min = r.m; w.minAt = `${r.y}-${r.mo}-${r.dom}(날 ${r.d})`; }
  TH.forEach((t, i) => { if (r.m < t) { w.c[i]++; w.cur[i]++; w.streak[i] = Math.max(w.streak[i], w.cur[i]); } else w.cur[i] = 0; });
}
const out = { seed: W.CFG.SEED, winters: Object.entries(win).map(([y, w]) => ({ winter: `${y}~${+y + 1}`, nights: w.n, min: w.min, minAt: w.minAt, below: Object.fromEntries(TH.map((t, i) => [t, w.c[i]])), longestRun: Object.fromEntries(TH.map((t, i) => [t, w.streak[i]])) })) };
const all = out.winters; out.sum = { winters: all.length, min: Math.min(...all.map((w) => w.min)), meanPerWinter: Object.fromEntries(TH.map((t) => [t, +(all.reduce((s, w) => s + w.below[t], 0) / all.length).toFixed(1)])), wintersWithAny: Object.fromEntries(TH.map((t) => [t, all.filter((w) => w.below[t] > 0).length])) };
// 1월 평균 밤 최저(평년값과 견줄 칸)
const jan = rows.filter((r) => r.mo === 1 && r.y >= 2 && r.y <= N + 1); out.sum.janMeanNightMin = +(jan.reduce((s, r) => s + r.m, 0) / jan.length).toFixed(1);
console.log(JSON.stringify(out));
