'use strict';
// (@regress 없음 — 러너 밖 · T1701 셈 대본 · 읽기만) node 계측/T1701_2026-12-08/셈.js > 계측/T1701_2026-12-08/표.txt
// 원자료: T1539 evidence(몸 1) · origin/batch/farm-day-real-1206 의 T1682 ㉠㉡ · T1683 켬 r400 yield(몸 무제한) — 새 판 0.
// 식: scripts/t1539-table.js bodyDecomp 그대로(702 = 곳간 닿은 식량등가 delG ÷ 농부 몸-해 bd/365).
const fs = require('fs'), z = require('zlib'), cp = require('child_process');
const GIT = (ref, p) => JSON.parse(z.gunzipSync(cp.execSync(`git show '${ref}:${p}'`, { maxBuffer: 1 << 28 })));
const B = 'origin/batch/farm-day-real-1206';
const RUNS = [
  ['몸1 T1539 mw-obs', () => GIT('HEAD', '계측/T1539_2026-11-30/evidence/yield-mw-obs-1020-1020.json.gz'), '마을당 1'],
  ['무제한 T1682 ㉠(a)', () => GIT(B, '계측/T1682_2026-12-06/r400/yield-a-1020.json.gz'), 'Infinity'],
  ['무제한 T1682 ㉡(b · NO_BYGRAIN)', () => GIT(B, '계측/T1682_2026-12-06/r400/yield-b-1020.json.gz'), 'Infinity'],
  ['무제한 T1683 켬(h · HAND_HOURS)', () => GIT(B, '계측/T1683_2026-12-06/r400/yield-h-1020.json.gz'), 'Infinity'],
];
const Crops = require(require('path').resolve(__dirname, '../../server/crops'));
const GO_H = 1830, ALLM = [1,2,3,4,5,6,7,8,9,10,11,12];
function sum(y) {
  const o = { bd: 0, wd: 0, actMin: 0, harvN: 0, harvU: 0, delU: 0, delG: 0, acts: {}, kg: 0 };
  for (const m of ALLM) { const r = y.mon[m] && y.mon[m].farmer; if (!r) continue;
    for (const k in o) if (k !== 'acts' && k !== 'kg') o[k] += r[k] || 0;
    for (const l in r.acts) o.acts[l] = (o.acts[l] || 0) + r.acts[l];
    for (const c in r.crop || {}) o.kg += r.crop[c][1] * (Crops.kgOf(c) || 0); }
  return o;
}
const f = (x, n = 1) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
const out = [];
for (const [name, load, cap] of RUNS) {
  const y = load(), m = sum(y), myrs = m.bd / 365;
  let sA = 0, nA = 0; for (const d of y.days) if (d.jobs && d.jobs.farmer > 0) { sA += d.cells / d.jobs.farmer; nA++; }
  const A = sA / Math.max(1, nA);
  const sownFlags = Object.values((y.flags && y.flags.p && y.flags.p.sown) || {}).reduce((s, v) => s + v, 0);
  const sowActs = m.acts['파종'] || 0;
  const actH = m.actMin / ((y.dayMs || 1) / 1440) / 60;   // 일 타이머 시간(게임 시)
  let maxPop = 0; for (const k in (y.vsnap || {})) for (const v of y.vsnap[k]) maxPop = Math.max(maxPop, v.pop || 0);
  const last = y.days[y.days.length - 1];
  out.push({ name, cap, days: y.days.length, maxPop, myrs, bdDay: m.bd / y.days.length,
    H: m.delG / myrs, unitsHand: m.harvU / myrs, unitsDel: m.delU / myrs, fePerUnit: m.delG / m.delU, kgYr: m.kg / myrs, fePerKg: m.delG / m.kg,
    pct: 100 * (m.delG / myrs) / GO_H, A, sownActYr: sowActs / myrs, sownFlagYr: sownFlags / myrs,
    wdYr: m.wd / myrs, hPerBodyDay: actH / m.bd, hPerWorkDay: actH / m.wd,
    endPop: last.pop, endFarm: last.jobs.farmer, endCells: last.cells, empty: last.empty });
}
const L = (s) => console.log(s);
L('| 판 (몸 상한 · 날수 · 시드 1020) | 농부 몸-해 | 한 해 거둠 곳간 식량등가 | ÷ 1,830 | 곳간 닿은 낱개/몸-해 (× 식량등가/낱개) | 손에 든 낱개/몸-해 · kg/몸-해 (곳간 식량등가 ÷ 손 kg) | 맡은 칸 (econ 농부당 · 날 평균) | 심은 칸/몸-해 (파종 행위 · 판 전체 sown ÷ 몸-해) | 일한 날/몸-해 | 일 타이머 시간/몸-날 · /일한 날 | 끝 날 인구 · 농부 · 빈 마을 · 마을 최대 인구 |');
L('|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of out) L(`| ${r.name} (${r.cap} · ${r.days}날) | ${f(r.myrs, 1)} (하루 평균 몸 ${f(r.bdDay, 0)}) | **${f(r.H, 0)}** | ${f(r.pct, 0)} % | ${f(r.unitsDel, 0)} (× ${f(r.fePerUnit, 3)}) | ${f(r.unitsHand, 0)} · ${f(r.kgYr, 0)} kg (× ${f(r.fePerKg, 2)}) | ${f(r.A, 1)} | ${f(r.sownActYr, 1)} · ${f(r.sownFlagYr, 1)} | ${f(r.wdYr, 0)} | ${f(r.hPerBodyDay, 2)} · ${f(r.hPerWorkDay, 2)} | ${r.endPop} · ${r.endFarm} · ${r.empty} · ${r.maxPop} |`);
console.error(JSON.stringify(out.map(r => [r.name, Math.round(r.H), r.pct.toFixed(1)])));
