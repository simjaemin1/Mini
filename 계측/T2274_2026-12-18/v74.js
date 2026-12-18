// T2274 덧 — 마을별 끔(ring 정본 판 + 같은 관찰기) ↔ 켬(T2268 판) 날 400 사람 · 12월 첫날 → 날 400 겨울 꺼짐(둘 다)
//   node v74.js <켬 dir=/home/user/t2268> <끔 dir=/home/user/t2274/off>
'use strict';
const fs = require('fs');
const ON = process.argv[2] || '/home/user/t2268', OFF = process.argv[3] || '/home/user/t2274/off';
const ld = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const pc = (x) => (x == null || !isFinite(x)) ? '—' : (Math.round(x * 1000) / 10) + ' %';
const dk = (X) => Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
for (const s of ['1020', '7', '42']) {
  const a = ld(`${OFF}/w-off-${s}.json`), b = ld(`${ON}/w-on-${s}.json`), sa = ld(`${OFF}/sbc-off-${s}.json`); if (!a || !b) { console.log(`\n## ${s} (판 없음)`); continue; }
  const I = {}; a.cols.forEach((c, i) => (I[c] = i));
  const da = dk(a), db = dk(b), ea = da[da.length - 1], eb = db[db.length - 1], dec = da.find((d) => a.days[d]._mo === 12);
  const rows = [];
  for (const v in b.days[eb]) { if (v[0] === '_') continue; const offE = a.days[ea][v] ? a.days[ea][v][I.N] : null, onE = b.days[eb][v][I.N];
    const offD = a.days[dec] && a.days[dec][v] ? a.days[dec][v][I.N] : null, onD = b.days[dec] && b.days[dec][v] ? b.days[dec][v][I.N] : null;
    rows.push({ v, offD, offE, onD, onE, d: offE ? (onE - offE) / offE : null, wOff: offD ? (offE - offD) / offD : null, wOn: onD ? (onE - onD) / onD : null }); }
  const sumOff = rows.reduce((x, r) => x + (r.offE || 0), 0), sumOn = rows.reduce((x, r) => x + r.onE, 0);
  console.log(`\n## 시드 ${s} — 끔(ring + 관찰기) 날 ${ea} 사람 ${sa ? sa.eight.pop : sumOff} ↔ 켬 날 ${eb} ${sumOn} · 12월 첫날 = 날 ${dec}`);
  console.log('| 마을 | 끔 12월 첫날 → 날 400 | 끔 겨울 | 켬 12월 첫날 → 날 400 | 켬 겨울 | 날 400 켬 ÷ 끔 |'); console.log('|---|---|---|---|---|---|');
  rows.sort((x, y) => x.d - y.d);
  for (const r of rows.slice(0, 8)) console.log(`| ${r.v} | ${r.offD} → ${r.offE} | ${pc(r.wOff)} | ${r.onD} → ${r.onE} | ${pc(r.wOn)} | ${pc(r.d)} |`);
  const wOn = rows.slice().sort((x, y) => x.wOn - y.wOn).slice(0, 3).map((r) => `${r.v} 켬 겨울 ${pc(r.wOn)} · 끔 겨울 ${pc(r.wOff)} · 날 400 켬 ÷ 끔 ${pc(r.d)}`);
  console.log(`- 켬 겨울 가장 준 셋(T2268 한 장 줄): ${wOn.join(' / ')}`);
  const neg = rows.filter((r) => r.d < -0.05).length; console.log(`- 날 400 켬이 끔보다 5 % 넘게 적은 마을 ${neg} / ${rows.length}`);
}
