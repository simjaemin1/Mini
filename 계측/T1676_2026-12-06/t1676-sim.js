'use strict';
// T1676 할 일 1 — mQ 를 걷었을 때 어촌 14곳 하루 잡이 표 (분석 전용 · 제품 코드 무변 · 서버 판 0)
// node t1676-sim.js <water.json> <eat-r-1020.json> <out.json> [옵션 JSON]
// 식(= villages.js `_t1659Batch` 를 기댓값으로 옮김): 어부 한 사람의 한 짐 = 띠 b 로 걸어가(왕복 d칸 ÷ 2칸/초 × 2 = d 초) 25 kg 를 낚는 시간 60×25/(KGH·s) 초.
//   짐마다 그때 시간당 몫이 가장 큰 띠(= 한 짐 시간 T = d + 1500/(KGH·s) 가 가장 짧은 띠)로 간다. 남은 낮 안에서 마지막 짐은 덜 채운다.
//   ㉠ mD 를 둔다: 마을 하루 총 잡이 ≤ 수요 D(kg) — 찬 뒤 나머지 일꾼은 쉰다. mQ 없음.
//   ㉡ mD 도 없다: 그 짐의 시간당 kg(= 1500/T) ≤ 문턱 h* 이면 그날 멈춘다(T1217: 한 시간 잡힌 값 ≤ 한 시간 쉰 값).
//   매 날 끝: 띠마다 로지스틱 한 걸음(r = 0.8/365.2425 · 정확해).
const fs = require('fs');
const [WAT, EAT, OUT, OPT] = process.argv.slice(2);
const W = JSON.parse(fs.readFileSync(WAT, 'utf8')), E = JSON.parse(fs.readFileSync(EAT, 'utf8'));
const O = Object.assign({ kgH: 7.0, hStar: 1.03, kgF: 7 / 3, nMul: 1, years: 60, variants: ['A', 'B'] }, OPT ? JSON.parse(OPT) : {});
const CAP = 25, DAY_S = 1008, HOUR_S = 60, R = W.rDay, ER = Math.exp(-R), BAND_CELLS = 100 / W.CELL_M;
// ㉡ 문턱 h*(kg/시) = 쉰 값 × 4.949 ÷ 한 단위 값 — 쉰 값 = 0.25/(N×16.8) · 한 단위 값(빚) = 1/(N×14) → N 이 지워진다(경계 u = N × 단위 값)
//   u = 0.0714(빚 · 먹음) → h* = 0.0149 × 4.949 / 0.0714 = 1.03 kg/시 · u = 0.25 → 0.295 · u = 0.02 → 3.68
const mean = (a) => { a = a.filter((x) => x != null); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0; };
const MS = ['어촌1', '어촌2', '어촌3', '어촌4', '어촌5', '어촌7', '어촌8', '어촌9', '어촌10', '어촌11', '어촌12', '어촌14', '어촌15', '어촌16'];   // T1659 table1 환산 어부 ≥ 1 인 14곳
const REF = ['어촌6', '어촌13'];
function simulate(vil, N, D, mode) {
  const yr = [];   // 덧붙임 하나: 해마다 잡이(kg) · 어부 하루 잡이 — 고증 안으로 내려오는 해 · 그때까지 더 잡은 양
  const nb = vil.bands.length, K = new Float64Array(nb), d = new Float64Array(nb), s = new Float64Array(nb).fill(1), cells = new Float64Array(nb);
  let msyDay = 0, kTot = 0, last = -1;
  for (let i = 0; i < nb; i++) { const b = vil.bands[i]; cells[i] = b.seaC + b.freshC; K[i] = b.seaC * W.kgSea + b.freshC * W.kgFresh; d[i] = (i + 0.5) * BAND_CELLS; msyDay += R * K[i] / 4; kTot += K[i]; if (K[i] > 0) last = i; }
  const days = Math.round(O.years * W.YEAR_D), winN = 10 * 365;
  const acc = () => ({ days: 0, catch: 0, grow: 0, busyS: 0, work: 0 });
  const A200 = acc(), Y1 = acc(), FIN = acc(), PREV = acc();
  const bandCatchFin = new Float64Array(nb), sSumFin = new Float64Array(nb);
  const kgH = O.kgH, hStar = (O.hStarBy && O.hStarBy[vil.name] != null) ? O.hStarBy[vil.name] : O.hStar, kgF = O.kgF, LOAD = Math.max(1, Math.floor(CAP / kgF));
  for (let day = 0; day < days; day++) {
    let dayCatch = 0, dayBusy = 0, working = 0, dLeft = mode === 'A' ? D : Infinity, over = false;
    for (let f = 0; f < N && !over; f++) {
      let rem = DAY_S, busy = 0;
      for (;;) {
        // 띠 고르기: 한 짐(LOAD 마리) 시간 T = 걸음 d + LOAD × 입질 기댓값 ew(= kgF × 60 ÷ (KGH·s))가 가장 짧은 띠
        let best = -1, bT = Infinity;
        for (let i = 0; i < nb; i++) { if (!(K[i] > 0) || !(s[i] > 1e-7)) continue; const T = d[i] + LOAD * kgF * HOUR_S / (kgH * s[i]); if (T < bT) { bT = T; best = i; } }
        if (best < 0) { over = true; break; }
        if (mode === 'B' && HOUR_S * LOAD * kgF / bT <= hStar) { over = true; break; }   // 모든 사람이 같은 값을 본다 — 그날 다 멈춘다
        const ew = kgF * HOUR_S / (kgH * s[best]);                                     // 한 마리 기다림(초)
        // 온전한 마리(= 코드 mT · mD · 띠 재고의 floor): 남은 낮 · 짐 · 수요 · 그 띠 재고
        let m = Math.min(LOAD, Math.floor((rem - d[best]) / ew + 1e-9), Math.floor(dLeft / kgF + 1e-9), Math.floor(s[best] * K[best] / kgF + 1e-9));
        if (!(m >= 1)) { if (dLeft < kgF) over = true; break; }
        const kg = m * kgF, t = d[best] + m * ew;
        s[best] -= kg / K[best]; if (s[best] < 0) s[best] = 0;
        rem -= t; busy += t; dayCatch += kg; dLeft -= kg;
        if (day >= days - winN) bandCatchFin[best] += kg;
        if (dLeft < kgF) { over = true; break; }
        if (rem <= 1) break;
      }
      if (busy > 0) { working++; dayBusy += busy; }
    }
    let grow = 0;
    for (let i = 0; i < nb; i++) { if (!(K[i] > 0) || !(s[i] > 0)) continue; const s2 = 1 / (1 + (1 / s[i] - 1) * ER); grow += (s2 - s[i]) * K[i]; s[i] = s2; }
    const add = (a) => { a.days++; a.catch += dayCatch; a.grow += grow; a.busyS += dayBusy; a.work += working; };
    { const y = Math.floor(day / W.YEAR_D); if (!yr[y]) yr[y] = { catch: 0, days: 0 }; yr[y].catch += dayCatch; yr[y].days++; }
    if (day < 200) add(A200); if (day < 365) add(Y1);
    if (day >= days - winN) { add(FIN); for (let i = 0; i < nb; i++) sSumFin[i] += s[i]; }
    else if (day >= days - 2 * winN) add(PREV);
  }
  // 정착 판정: 마지막 10해 ↔ 그 앞 10해 잡이 차
  const W_ = (a) => ({ catchD: a.catch / a.days, growD: a.grow / a.days, perFisher: a.catch / a.days / N, hours: a.busyS / a.days / HOUR_S / N, working: a.work / a.days, ratio: a.grow > 0 ? a.catch / a.grow : Infinity, share: D > 0 ? a.catch / a.days / D : null });
  let used = -1; const sMean = Array.from(sSumFin, (x) => x / winN);
  for (let i = 0; i < nb; i++) if (K[i] > 0 && sMean[i] < 0.95) used = i;
  let kUsed = 0, sUsed = 0; for (let i = 0; i <= used; i++) { kUsed += K[i]; sUsed += K[i] * sMean[i]; }
  let kAll = 0, sAll = 0; for (let i = 0; i < nb; i++) { kAll += K[i]; sAll += K[i] * sMean[i]; }
  return { yr: yr.map((y) => ({ catchD: y.catch / y.days, perFisher: y.catch / y.days / N })), sMeanBands: Array.from(sMean), kBands: Array.from(K), N, D, msyDay, kTot, nCells: cells.reduce((a, b) => a + b, 0), last, lastCell: last >= 0 ? (last + 1) * BAND_CELLS : 0, used, usedCell: used >= 0 ? (used + 1) * BAND_CELLS : 0,
    sUsed: kUsed ? sUsed / kUsed : null, sAll: kAll ? sAll / kAll : null, fin: W_(FIN), prev: W_(PREV), a200: W_(A200), y1: W_(Y1), msyRatio: FIN.catch / FIN.days / msyDay,
    msyUsed: (() => { let m = 0; for (let i = 0; i <= used; i++) m += R * K[i] / 4; return m; })() };
}
const byName = {}; for (const v of W.villages) byName[v.name] = v;
const out = { opt: O, rows: [] };
for (const name of [...MS, ...REF]) {
  const v = byName[name], F = (O.fisherBy && O.fisherBy[name] != null) ? O.fisherBy[name] : mean(E.vil[name].fisher.slice(-20)), N = Math.max(1, Math.round(F * O.nMul)), D = v.offFishUnits / 200 * W.kgPerUnit;
  const row = { name, fisherRaw: F, N, D, ref: REF.includes(name) };
  for (const m of O.variants) row[m] = simulate(v, N, D, m);
  out.rows.push(row);
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('wrote', OUT, out.rows.length);
