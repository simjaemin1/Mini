'use strict';
// (@regress 없음 — 러너 밖 · T1889 셈 대본 · 읽기만) node 계측/T1889_2026-12-09/셈89.js > 계측/T1889_2026-12-09/표89.txt
// T1701 셈.js 와 같은 식(scripts/t1539-table.js bodyDecomp: 한 해 거둠 = 농부 몸이 곳간에 닿게 한 식량등가 delG ÷ 농부 몸-해 bd/365)에
// 세 칸을 더한다:
//   ⓐ 마을 값 = 판 내내 마을 곳간에 든 생산(관찰기 `prod.sum` = 마을마다 날마다 `dailyProductionBuf` 합)을 식량등가로(economy-sim totalFoodEquivalent · T1243 켬 식) ÷ 사람-해(날마다 인구 합 ÷ 365)
//   ⓑ 농부 몸 곳간 넣음 ÷ 사람-해(몸 하나 값이 아니라 마을 사람 하나에 돌아간 몫)
//   ⓒ T1690 관찰기 칸(있는 판만): 농부 몸-날의 게임 회계 일 분(_t1212Note 밭 + 개간) — 심는 철(30 ~ 120 · 213 ~ 274) · 걸음 표본 600분 넘은 몸-날
process.env.T1243_FARM_ON = '1';
const fs = require('fs'), z = require('zlib'), cp = require('child_process'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const GIT = (ref, p) => JSON.parse(z.gunzipSync(cp.execSync(`git show '${ref}:${p}'`, { maxBuffer: 1 << 28, cwd: ROOT })));
const LOC = (p) => { const f = path.join(__dirname, p); return JSON.parse(fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : z.gunzipSync(fs.readFileSync(f + '.gz')).toString('utf8')); };
const LINES = (buf) => buf.toString('utf8').trim().split('\n').map(JSON.parse);
const B = 'origin/batch/farm-day-real-1206';
const T90 = {
  git: (p) => () => LINES(z.gunzipSync(cp.execSync(`git show '${B}:${p}'`, { maxBuffer: 1 << 29, cwd: ROOT }))),
  loc: (p) => () => { const f = path.join(__dirname, p); return LINES(fs.existsSync(f) ? fs.readFileSync(f) : z.gunzipSync(fs.readFileSync(f + '.gz'))); },
};
const RUNS = [
  ['몸1 T1539 mw-obs (옛 판틀 · 캐러밴 0 · 몸 시계·출생·죽음 끔)', () => GIT('HEAD', '계측/T1539_2026-11-30/evidence/yield-mw-obs-1020-1020.json.gz'), '마을당 1', null],
  ['무제한 T1682 ㉠(a)', () => GIT(B, '계측/T1682_2026-12-06/r400/yield-a-1020.json.gz'), 'Infinity', null],
  ['무제한 T1682 ㉡(b · NO_BYGRAIN)', () => GIT(B, '계측/T1682_2026-12-06/r400/yield-b-1020.json.gz'), 'Infinity', null],
  ['무제한 T1683 켬(h · HAND_HOURS)', () => GIT(B, '계측/T1683_2026-12-06/r400/yield-h-1020.json.gz'), 'Infinity', T90.git('계측/T1690_2026-12-06/r160/t1690-h-1020.days.jsonl.gz')],
  ['**몸1 T1683 켬 판틀(c1 · 이 카드)**', () => LOC('r400/yield-c1-1020.json'), '마을당 1(env 없음 → KID_CAP 1)', T90.loc('r400/t1690-c1-1020.days.jsonl')],
  ['무제한 T1683 켬 · 시드 7(h7 · 덧붙임)', () => LOC('s7/yield-h7-7.json'), 'Infinity', null],
];
const Crops = require(path.join(ROOT, 'server/crops'));
const V1 = require(path.join(ROOT, 'sim/economy-sim'));
const GO_H = 1830, ALLM = [1,2,3,4,5,6,7,8,9,10,11,12];
const SEASON = (d) => (d >= 30 && d <= 120) || (d >= 213 && d <= 274);
function sum(y, J) {
  const o = { bd: 0, wd: 0, actMin: 0, harvN: 0, harvU: 0, delU: 0, delG: 0, acts: {}, kg: 0 };
  for (const m of ALLM) { const r = y.mon[m] && y.mon[m][J]; if (!r) continue;
    for (const k in o) if (k !== 'acts' && k !== 'kg') o[k] += r[k] || 0;
    for (const l in r.acts) o.acts[l] = (o.acts[l] || 0) + r.acts[l];
    for (const c in r.crop || {}) o.kg += r.crop[c][1] * (Crops.kgOf(c) || 0); }
  return o;
}
function t90(L, maxDay) {   // 심는 철 농부 몸-날(걸음 표본 600분 넘은 날) — tab90.js §3 과 같은 거름
  let n = 0, fm = 0, cm = 0, nAll = 0, fmAll = 0, cmAll = 0, nW = 0, fmW = 0, cmW = 0;
  for (const l of L) { if (l.day > maxDay) continue; for (const b of l.body) { const [, , , , , f, c, sm] = b; if (sm < 600) continue;
    nAll++; fmAll += f; cmAll += c; if (f + c > 0) { nW++; fmW += f; cmW += c; }
    if (!SEASON(l.day)) continue; n++; fm += f; cm += c; } }
  return { n, h: (fm + cm) / Math.max(1, n) / 60, hf: fm / Math.max(1, n) / 60, nAll, hAll: (fmAll + cmAll) / Math.max(1, nAll) / 60, nW, hW: (fmW + cmW) / Math.max(1, nW) / 60, last: L[L.length - 1].day };
}
const f = (x, n = 1) => (x == null || !isFinite(x)) ? '-' : (+x).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n });
const out = [];
for (const [name, load, cap, l90] of RUNS) {
  let y; try { y = load(); } catch (e) { console.error('없음:', name, e.message.split('\n')[0]); continue; }
  const m = sum(y, 'farmer'), myrs = m.bd / 365;
  let sA = 0, nA = 0; for (const d of y.days) if (d.jobs && d.jobs.farmer > 0) { sA += d.cells / d.jobs.farmer; nA++; }
  const sowActs = m.acts['파종'] || 0;
  const sownFlags = Object.values((y.flags && y.flags.p && y.flags.p.sown) || {}).reduce((s, v) => s + v, 0);
  const actH = m.actMin / ((y.dayMs || 1) / 1440) / 60;
  let popDays = 0; for (const d of y.days) popDays += d.pop || 0; const pyrs = popDays / 365;
  const st = y.prod && y.prod.sum || {}; const vFE = V1.totalFoodEquivalent({ storage: new Proxy(st, { get: (t, k) => t[k] || 0 }) });
  const last = y.days[y.days.length - 1];
  const r = { name, cap, days: y.days.length, myrs, bdDay: m.bd / y.days.length, H: m.delG / myrs, pct: 100 * (m.delG / myrs) / GO_H,
    A: sA / Math.max(1, nA), sownActYr: sowActs / myrs, sownFlagYr: sownFlags / myrs, wdYr: m.wd / myrs, hPerBodyDay: actH / m.bd, hPerWorkDay: actH / m.wd,
    endPop: last.pop, endFarm: last.jobs.farmer, empty: last.empty, popAvg: popDays / y.days.length, prodDays: y.prod && y.prod.days,
    villPP: vFE / pyrs, farmPP: m.delG / pyrs, delG: m.delG, vFE };
  if (l90) { const L = l90(); r.t90 = t90(L, 159); r.t90all = t90(L, 9999); }
  out.push(r);
}
const L = (s) => console.log(s);
L('## 가. 농부 몸 값 (T1701 §1 표와 같은 칸 · 시드 1020 — 덧붙임 줄만 시드 7)');
L('| 판 (몸 상한 · 날수) | 농부 몸-해 (하루 평균 몸) | 한 해 거둠 곳간 식량등가 | ÷ 1,830 | 맡은 칸 (econ 농부당 · 날 평균) | 심은 칸/몸-해 (파종 행위 · 판 전체 sown) | 일한 날/몸-해 | 일 타이머 시간 /일한 날 · /몸-날 | 끝 날 인구 · 농부 · 빈 마을 |');
L('|---|---|---:|---:|---:|---|---:|---|---|');
for (const r of out) L(`| ${r.name} (${r.cap} · ${r.days}날) | ${f(r.myrs, 1)} (${f(r.bdDay, 0)}) | **${f(r.H, 0)}** | ${f(r.pct, 0)} % | ${f(r.A, 1)} | ${f(r.sownActYr, 1)} · ${f(r.sownFlagYr, 1)} | ${f(r.wdYr, 0)} | ${f(r.hPerWorkDay, 1)} h · ${f(r.hPerBodyDay, 1)} h | ${r.endPop} · ${r.endFarm} · ${r.empty} |`);
L('\n## 나. 마을 값 (사람 하나에 돌아간 몫)');
L('| 판 | 사람-해 (날 평균 인구) | 마을 곳간에 든 생산 (dailyProductionBuf · 식량등가) ÷ 사람-해 | 그 가운데 농부 몸이 곳간에 넣은 것 ÷ 사람-해 | 농부 몸 몫 |');
L('|---|---:|---:|---:|---:|');
for (const r of out) L(`| ${r.name} | ${f(r.popAvg * r.days / 365, 0)} (${f(r.popAvg, 0)}) | **${f(r.villPP, 0)}** | ${f(r.farmPP, 1)} | ${f(100 * r.delG / r.vFE, 1)} % |`);
L('\n## 다. 하루 밭일 시간 — T1690 관찰기 칸(게임 회계 `_t1212Note` 밭 + 개간 분 · 걸음 표본 600분 넘은 농부 몸-날)');
L('| 판 | 날 1 ~ 159 심는 철 몸-날 | 밭 + 개간 h/몸-날 (밭만) | 날 1 ~ 159 모든 몸-날: h/몸-날 | 일한 몸-날(밭 + 개간 > 0)당 h | 판 전체(날 ~ 끝) 심는 철 h/몸-날 · 일한 몸-날당 h |');
L('|---|---:|---|---|---|---|');
for (const r of out) if (r.t90) L(`| ${r.name} | ${f(r.t90.n, 0)} | **${f(r.t90.h, 2)}** (${f(r.t90.hf, 2)}) | ${f(r.t90.hAll, 2)} | ${f(r.t90.hW, 2)} | ${r.t90all.last > 159 ? f(r.t90all.h, 2) + ' · ' + f(r.t90all.hW, 2) + ` (날 ~ ${r.t90all.last})` : '(160날 판)'} |`);
console.error(JSON.stringify(out.map(r => [r.name, Math.round(r.H), r.pct.toFixed(1), Math.round(r.villPP)])));
