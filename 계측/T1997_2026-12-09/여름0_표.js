// T1997 표 — 해(달력 정본 events.calendarOf · 윤해 있음)마다 값이 0 인 해 안 날(dayOfYear) · 두 모형 · 0 ~ 20 해 + 123만 날 앞뒤 두 해
const S = require('/home/user/winter/server/snow'), W = require('/home/user/winter/server/weather'), E = require('/home/user/winter/server/events');
const frac = S.make(W), mm = S.makeMm(W);
function years(from, to) {   // 날 from..to-1 을 달력 해로 묶는다
  const rows = new Map();
  for (let d = from; d < to; d++) {
    const c = E.calendarOf(d), a = frac.at(d), b = mm.at(d);
    let r = rows.get(c.year); if (!r) rows.set(c.year, r = { year: c.year, days: 0, fz: [], mz: [], fPeak: 0, mPeak: 0 });
    r.days++; if (a === 0) r.fz.push(c.dayOfYear); if (b === 0) r.mz.push(c.dayOfYear);
    r.fPeak = Math.max(r.fPeak, a); r.mPeak = Math.max(r.mPeak, b);
  }
  return [...rows.values()];
}
const run = (z) => { let best = [0, -1], cur = null; for (const i of z) { if (cur && i === cur[1] + 1) cur[1] = i; else cur = [i, i]; if (cur[1] - cur[0] > best[1] - best[0]) best = cur.slice(); } return best; };
const t0 = Date.now();
const out = [];
const A = 21 * 365;
for (const r of years(0, A)) out.push(r);
const F = 1230000 - 2 * 366;
for (let d = A; d < F; d++) { frac.at(d); mm.at(d); }
for (const r of years(F, 1230000 + 2 * 366)) out.push(r);
const rows = out.map((r) => ({ year: r.year, days: r.days, frac0: r.fz.length, fracRun: run(r.fz), fracPeak: +r.fPeak.toFixed(4), mm0: r.mz.length, mmRun: run(r.mz), mmPeakMm: +r.mPeak.toFixed(3) }));
const full = rows.filter((r) => r.days >= 365);
const lo = Math.max(...full.map((r) => Math.max(r.fracRun[0], r.mmRun[0]))), hi = Math.min(...full.map((r) => Math.min(r.fracRun[1], r.mmRun[1])));
console.log(JSON.stringify({ secs: (Date.now() - t0) / 1000, alwaysZeroDoy: [lo, hi], rows }, null, 0));
require('fs').writeFileSync('/root/t1997/table2.json', JSON.stringify({ alwaysZeroDoy: [lo, hi], rows }, null, 1));
