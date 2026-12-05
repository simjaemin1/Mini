#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1648 할 일 1 "먼저 · 표" · 제품을 읽기만 · 제품 코드 0줄 수정)
// 날씨 시드 1020 · 존 둘(한반도 · 닛폰) · 날 1..1095(세 해) — 날마다: 지금 적설 값(snow.js 0..1) ↔ 새 물 mm → 깊이 cm ↔ 면마다 덮인 몫.
// 식(출처는 계측/T1648_2026-12-05/표-먼저.md):
//   ⓐ 강도 → mm : mm = v · K[m],  K[m] = 2·R[m] / (N[m] · p[m])  (v 가 0..p 고르게 ⇒ 오는 날 평균 = R/N · 기상청 부여 평년 R · N)
//   ⓑ 깊이 cm = SWE mm / (ρ/ρw) / 10 · ρ = 100 kg/m³ ⇒ 1 mm = 1 cm · 녹음 M = DDF · max(0, Ta − 0) · DDF = 2.74 mm/℃·일 · Ta = 정오·자정 평균
//   ⓒ 덮인 몫 f = tanh(d / (2.5 · z0)) (Yang 1997 · Niu–Yang 2007 식 3 = 식 4 의 ρ = ρnew) · z0 = h / 10
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path');
const R = (p) => path.join(__dirname, '..', p);
const SEED = +(process.argv[2] || 1020);
const OUT = process.argv[3] || R('계측/T1648_2026-12-05');
fs.mkdirSync(OUT, { recursive: true });

function loadWeather(seed) {   // t1614-snow-count 와 같은 문법
  const p = require.resolve(R('server/weather.js'));
  const saved = process.env.WEATHER_SEED;
  delete require.cache[p]; process.env.WEATHER_SEED = String(seed);
  let m; try { m = require(p); } finally { delete require.cache[p]; if (saved === undefined) delete process.env.WEATHER_SEED; else process.env.WEATHER_SEED = saved; }
  return m;
}
// ── ⓐ 기상청 부여 평년(1991–2020) 월 강수량 mm — weather.js PRECIP_DAYS 와 같은 표 ──
const PRECIP_MM = [24.9, 37.6, 50.9, 85.3, 97.5, 157.1, 295.7, 284.8, 146.0, 63.6, 51.8, 31.4];
// ── ⓑ ──
const RHO_NEW = 100;        // kg/m³ — Niu & Yang 2007 ρnew · avalanche.org 평균 12:1(83) · 이탈리아 알프스 50–175
const DDF = +(process.env.T1648_DDF || 2.74);   // mm/℃·일 — NRCS NEH 630 ch.11 "정보 없을 때" 값(범위 1.6–6.0) · 민감도만 env 로
const DDF_RANGE = [1.6, 6.0];
// ── ⓒ 면마다 거칠기 요소 높이 h(cm) · z0 = h/10(Counehan 1971 · WMO-No.8 표와 견줌) ──
const SURF = [
  { k: 'yard',   n: '다진 마당', h: 5,  src: 'WMO "mud flats … no vegetation" z0 0.005 m ⇒ h 5 cm' },
  { k: 'plank',  n: '판자',     h: 1,  src: '가정 — 판 틈 · 높낮이 1 cm' },
  { k: 'thatch', n: '초가',     h: 5,  src: '가정 — 볏짚 단 결 5 cm(z0 0.5 cm · 마당과 같음)' },
  { k: 'sgrass', n: '짧은 풀',  h: 10, src: 'Oke 짧은 풀 z0 0.5–2 cm 의 가운데 1 cm ⇒ h 10 cm(= CLM z0g 0.01 m)' },
  { k: 'furrow', n: '이랑',     h: 20, src: '가정 — 이랑 높이 20 cm(z0 2 cm · WMO "low crops" 0.10 보다 작다)' },
  { k: 'rock',   n: '바위',     h: 30, src: '가정 — 바위 높낮이 30 cm' },
  { k: 'tgrass', n: '긴 풀',    h: 50, src: 'Oke 작물 z0 5 cm ⇒ h 50 cm' },
];
const cover = (dCm, hCm) => (dCm > 0 ? Math.tanh(dCm / (2.5 * hCm / 10)) : 0);

function run(zone) {
  const W = loadWeather(SEED);
  if (zone !== 'hanbando') W.applyZoneClimate(zone, {});
  const Snow = require(R('server/snow.js')).make(W);
  const Crops = require(R('server/crops.js'));
  const N = 3 * 365, rows = [];
  let swe = 0;   // 날 d 내내 보이는 물 mm(S(0)=0 · 결산 순서는 snow.js 그대로: 낮이 녹이고 밤이 쌓는다)
  for (let d = 0; d <= N; d++) {
    if (d >= 1) {
      const m = Crops.monthOf(d), cur = Snow.snowAt(d), dep = swe * (1000 / RHO_NEW) / 10;
      const r = { d, y: Math.floor((d - 1) / 365), m, cur, swe: +swe.toFixed(2), cm: +dep.toFixed(2) };
      for (const s of SURF) r[s.k] = +cover(dep, s.h).toFixed(3);
      rows.push(r);
    }
    // 결산 d → d+1
    const tD = W.tempAt(d, false, 0), tN = W.tempAt(d, true, 0);
    const Ta = (tD + tN) / 2;
    const melt = DDF * Math.max(0, Ta);
    const v = W.precipAt(d), m = Crops.monthOf(d);
    let acc = 0;
    const tPh = process.env.T1648_PHASE === "mean" ? Ta : tN;   // 민감도만 — 기본은 snow.js 그대로(밤 기온)
    if (v > 0 && tPh < 0 && m >= 1 && m <= 12) {
      const i = m - 1, p = W.precipPOfMonth(m);
      acc = v * 2 * (PRECIP_MM[i] / W.PRECIP_DAYS[i]) / p;
    }
    swe = Math.max(0, swe - melt) + acc;
  }
  return rows;
}
function stats(rows, f) {
  const out = [];
  for (let y = 0; y < 3; y++) {
    const ry = rows.filter((r) => r.y === y);
    let run = 0, best = 0;
    for (const r of ry) { if (f(r)) { run++; best = Math.max(best, run); } else run = 0; }
    out.push({ days: ry.filter(f).length, run: best });
  }
  return out;
}
const K = PRECIP_MM.map((mm, i) => {
  const W = loadWeather(SEED); const p = W.precipPOfMonth(i + 1);
  return { m: i + 1, R: mm, N: W.PRECIP_DAYS[i], p: +p.toFixed(4), perWet: +(mm / W.PRECIP_DAYS[i]).toFixed(2), K: +(2 * (mm / W.PRECIP_DAYS[i]) / p).toFixed(1), max: +(2 * mm / W.PRECIP_DAYS[i]).toFixed(1) };
});
const res = { seed: SEED, RHO_NEW, DDF, DDF_RANGE, SURF, K, zones: {} };
for (const z of ['hanbando', 'nippon']) {
  const rows = run(z);
  const curS = stats(rows, (r) => r.cur > 0), newS = stats(rows, (r) => r.cm > 0), newY = stats(rows, (r) => r.yard >= 0.5);
  const deep = [0, 1, 2].map((y) => rows.filter((r) => r.y === y).reduce((a, r) => (r.cm > a.cm ? r : a)));
  const curMax = [0, 1, 2].map((y) => rows.filter((r) => r.y === y).reduce((a, r) => (r.cur > a.cur ? r : a)));
  res.zones[z] = { curS, newS, newYardHalf: newY, deep, curMax };
  fs.writeFileSync(path.join(OUT, `날마다-${z}.json`), JSON.stringify({ cols: Object.keys(rows[0]), rows: rows.filter((r) => r.cur > 0 || r.cm > 0).map((r) => Object.values(r)) }));
}
fs.writeFileSync(path.join(OUT, '표-먼저.json'), JSON.stringify(res, null, 1));
for (const z of Object.keys(res.zones)) {
  const Z = res.zones[z];
  console.log(z, 'cur', JSON.stringify(Z.curS), 'new', JSON.stringify(Z.newS), 'yard≥.5', JSON.stringify(Z.newYardHalf));
  console.log('  deep', Z.deep.map((r) => `${r.d}:${r.cm}cm swe${r.swe} yard${r.yard} sg${r.sgrass} th${r.thatch} tg${r.tgrass} cur${r.cur}`).join(' | '));
  console.log('  curMax', Z.curMax.map((r) => `${r.d}:${r.cur}→${r.cm}cm`).join(' | '));
}
console.log(K.map((k) => `${k.m}:${k.K}`).join(' '));
