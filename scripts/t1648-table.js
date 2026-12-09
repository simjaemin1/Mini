#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1648 할 일 1 "먼저 · 표" · 제품을 읽기만 · 제품 코드 0줄 수정)
// 날씨 시드 1020 · 존 둘(한반도 · 닛폰) · 날 1..1095(세 해) — 날마다: 지금 적설 값(snow.js 0..1) ↔ 새 물 mm → 깊이 cm ↔ 면마다 덮인 몫.
// 식(출처는 계측/T1648_2026-12-05/표-먼저.md):
//   ⓐ 강도 → mm : mm = v · K[m],  K[m] = 2·R[m] / (N[m] · p[m])  (v 가 0..p 고르게 ⇒ 오는 날 평균 = R/N · 기상청 부여 평년 R · N)
//   ⓑ 깊이 cm = SWE mm / (ρ/ρw) / 10 · ρ = 100 kg/m³ ⇒ 1 mm = 1 cm · 녹음 M = DDF · max(0, Ta − 0) · DDF = 2.74 mm/℃·일 · Ta = 정오·자정 평균
//   ⓒ 덮인 몫 f = tanh(d / (2.5 · z0)) (Yang 1997 · Niu–Yang 2007 식 3 = 식 4 의 ρ = ρnew) · z0 = h / 10
// ★[덧붙임 하나 · 기온 읽는 법] T1648_TEMP=curve(기본) — 하루를 NSUB 칸으로 나눠 날씨 정본 tempAtT(분수 날)의 굽이를 읽는다:
//   눈 몫 fs = 칸마다 p(snow) = 1 / (1 + e^(α + β·T)) 의 평균 · α = −1.54 · β = 1.24
//     (Jennings et al. 2018 Nat. Commun. 9:1148 식 2 · Supplementary Table 2 "Univariate −1.54 (0.06) 1.24 (0.04)" — 그 출처의 수 그대로)
//     강수가 낮인지 밤인지 정본이 모른다(precipAt 은 하루 값) ⇒ 하루 굽이 전체에 고르게.
//   녹음 = DDF · Σ max(0, T_k) / NSUB (그날 0 ℃ 위였던 시간의 도일 — NEH 630 ch.11 "diurnal variation … time step less than a day").
//   T1648_TEMP=old — 할 일 1 의 첫 표(밤 < 0 ⇒ 다 눈 · 녹음은 정오·자정 평균) 그대로.
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs'), path = require('path');
const R = (p) => path.join(__dirname, '..', p);
const SEED = +(process.argv[2] || 1020);
const OUT = process.argv[3] || R('계측/T1648_2026-12-05');
const SFX = { old: '', curve: '-기온', u: '-u' }[process.env.T1648_TEMP || 'u'];   // 첫 표 파일은 그대로 · 덧붙임 표 -기온 · T1660 표 -u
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
const TEMP = process.env.T1648_TEMP || 'u';
// ★[T1660] TEMP=u(기본) — 몫이 아니라 그날의 수 하나 u 로 가른다: 조각 k 의 강수는 p(T_k) > u 면 눈 · 아니면 비.
//   u = 날씨 정본이 그날 이미 뽑은 강수 난수 _h(SEED + PRECIP_OFF, d)(32비트)의 **아래 16비트** ÷ 2^16 — 새 주사위 0 · 새 물리 수 0.
//   강수가 오나 · 강도(precipAt = toFixed(4) 의 p − u)는 그 해시의 위 비트를 읽는다(1e-4 눈금 ≈ 위 14비트) ⇒ 아래 16비트는 강도와 얽히지 않는다(아래 상관 잰다).
const splitU = (W, d) => ((W._internals._h(W.CFG.SEED + W.PRECIP_OFF, d | 0) * 4294967296) & 0xffff) / 65536;
const NSUB = 48;                                  // 하루 칸 수(30분) — 굽이를 더하는 눈금일 뿐 새 물리 수 아님
const JEN = { a: -1.54, b: 1.24 };               // Jennings 2018 Supp. Table 2 univariate
const pSnow = (T) => 1 / (1 + Math.exp(JEN.a + JEN.b * T));
function dayCurve(W, d) {                         // 그날 [d, d+1) 굽이 — 눈 몫 · 0 ℃ 위 도일
  let fs = 0, dd = 0; const u = TEMP === 'u' ? splitU(W, d) : null;
  for (let k = 0; k < NSUB; k++) { const T = W.tempAtT(d + (k + 0.5) / NSUB, 0); fs += u === null ? pSnow(T) : (pSnow(T) > u ? 1 : 0); dd += Math.max(0, T); }
  return { fs: fs / NSUB, dd: dd / NSUB };
}
const cover = (dCm, hCm) => (dCm > 0 ? Math.tanh(dCm / (2.5 * hCm / 10)) : 0);

function run(zone) {
  const W = loadWeather(SEED);
  if (zone !== 'hanbando') W.applyZoneClimate(zone, {});
  const Snow = require(R('server/snow.js')).make(W);
  const Crops = require(R('server/crops.js'));
  const N = 3 * 365, rows = [];
  let swe = 0, lastAcc = 0;   // lastAcc = 앞 날 결산에 새로 온 눈 물 mm(= 갓 눈 cm · 밀도 100) — 기상청 '신적설'과 같은 뜻   // 날 d 내내 보이는 물 mm(S(0)=0 · 결산 순서는 snow.js 그대로: 낮이 녹이고 밤이 쌓는다)
  for (let d = 0; d <= N; d++) {
    if (d >= 1) {
      const m = Crops.monthOf(d), cur = Snow.snowAt(d), dep = swe * (1000 / RHO_NEW) / 10;
      const r = { d, y: Math.floor((d - 1) / 365), m, cur, swe: +swe.toFixed(2), cm: +dep.toFixed(2), newcm: +(lastAcc * (1000 / RHO_NEW) / 10).toFixed(2) };
      for (const s of SURF) r[s.k] = +cover(dep, s.h).toFixed(3);
      rows.push(r);
    }
    // 결산 d → d+1
    const v = W.precipAt(d), m = Crops.monthOf(d);
    let acc = 0, melt;
    const mmOf = () => { const i = m - 1, p = W.precipPOfMonth(m); return v * 2 * (PRECIP_MM[i] / W.PRECIP_DAYS[i]) / p; };
    if (TEMP === 'old') {
      const tD = W.tempAt(d, false, 0), tN = W.tempAt(d, true, 0);
      const Ta = (tD + tN) / 2;
      melt = DDF * Math.max(0, Ta);
      const tPh = process.env.T1648_PHASE === "mean" ? Ta : tN;   // 민감도만 — 기본은 snow.js 그대로(밤 기온)
      if (v > 0 && tPh < 0 && m >= 1 && m <= 12) acc = mmOf();
    } else {
      const c = dayCurve(W, d);
      melt = DDF * c.dd;
      if (v > 0 && m >= 1 && m <= 12) acc = c.fs * mmOf();
    }
    swe = Math.max(0, swe - melt) + acc; lastAcc = acc;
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
// 얽힘 잼 — 비 오는 날 u(아래 16비트) ↔ 강도 몫 v/p (같은 해시의 위 비트) 피어슨 상관 · 세 해
const corr = (() => { const W = loadWeather(SEED), Crops = require(R('server/crops.js')); const xs = [], ys = [];
  for (let d = 0; d <= 3 * 365; d++) { const v = W.precipAt(d); if (v > 0) { xs.push(splitU(W, d)); ys.push(v / W.precipPOfMonth(Crops.monthOf(d))); } }
  const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  return { n, r: +(sxy / Math.sqrt(sxx * syy)).toFixed(4), meanU: +mx.toFixed(4) }; })();
const res = { seed: SEED, TEMP, corr, JEN, NSUB, RHO_NEW, DDF, DDF_RANGE, SURF, K, zones: {} };
for (const z of ['hanbando', 'nippon']) {
  const rows = run(z);
  const curS = stats(rows, (r) => r.cur > 0), newS = stats(rows, (r) => r.cm > 0), newY = stats(rows, (r) => r.yard >= 0.5), new1 = stats(rows, (r) => r.cm >= 1), cm01 = stats(rows, (r) => r.cm >= 0.1), fresh01 = stats(rows, (r) => r.newcm >= 0.1);
  const freshSum = [0, 1, 2].map((y) => +rows.filter((r) => r.y === y).reduce((a, r) => a + r.newcm, 0).toFixed(1));
  const freshMax = [0, 1, 2].map((y) => Math.max(...rows.filter((r) => r.y === y).map((r) => r.newcm)));
  const deep = [0, 1, 2].map((y) => rows.filter((r) => r.y === y).reduce((a, r) => (r.cm > a.cm ? r : a)));
  const curMax = [0, 1, 2].map((y) => rows.filter((r) => r.y === y).reduce((a, r) => (r.cur > a.cur ? r : a)));
  res.zones[z] = { freshSum, curS, newS, newYardHalf: newY, newCm1: new1, newCm01: cm01, fresh01, freshMax, deep, curMax };
  fs.writeFileSync(path.join(OUT, `날마다-${z}${SFX}.json`), JSON.stringify({ cols: Object.keys(rows[0]), rows: rows.filter((r) => r.cur > 0 || r.cm > 0).map((r) => Object.values(r)) }));
}
fs.writeFileSync(path.join(OUT, `표-먼저${SFX}.json`), JSON.stringify(res, null, 1));
for (const z of Object.keys(res.zones)) {
  const Z = res.zones[z];
  console.log(z, 'cur', JSON.stringify(Z.curS), 'new', JSON.stringify(Z.newS), 'yard≥.5', JSON.stringify(Z.newYardHalf), '≥1cm', JSON.stringify(Z.newCm1), '≥0.1cm', JSON.stringify(Z.newCm01), '신적설≥0.1', JSON.stringify(Z.fresh01), '신적설최대', JSON.stringify(Z.freshMax), '신적설합', JSON.stringify(Z.freshSum));
  console.log('  deep', Z.deep.map((r) => `${r.d}:${r.cm}cm swe${r.swe} yard${r.yard} sg${r.sgrass} th${r.thatch} tg${r.tgrass} cur${r.cur}`).join(' | '));
  console.log('  curMax', Z.curMax.map((r) => `${r.d}:${r.cur}→${r.cm}cm`).join(' | '));
}
console.log('corr', JSON.stringify(corr));
console.log(K.map((k) => `${k.m}:${k.K}`).join(' '));
