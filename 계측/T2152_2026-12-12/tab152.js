// 봇 판 표: node 계측/T2152_2026-12-12/tab152.js <판 폴더> [게임 하루 분 = 24]
'use strict';
const path = require('path'), fs = require('fs');
const K = require(path.join(__dirname, '../../server/kcal.js'));
const dir = process.argv[2], DAYMIN = +(process.argv[3] || 24);
const rec = JSON.parse(fs.readFileSync(path.join(dir, 'rec.json'), 'utf8'));
const snaps = fs.readFileSync(path.join(dir, 'snaps.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const first = snaps.find((s) => s.v), last = snaps[snaps.length - 1];
const out = { arms: {}, vil: {} };
for (const [k, r] of Object.entries(rec)) {
  if (k === '_spots' || !r.catches) continue;
  const vn = k.split(':')[0];
  const kg = r.catches.reduce((s, c) => s + c[2], 0);
  const kcal = r.catches.reduce((s, c) => s + c[2] * (K.kcalPerKg ? K.kcalPerKg(c[1]) : 0), 0);
  const units = r.catches.reduce((s, c) => s + (+K.econUnitsOf(c[1], 1, c[2]) || +K.econUnitsOf('fish', 1, c[2]) || 0), 0);
  const ts = r.catches.map((c) => c[0]); const gaps = ts.map((t, i) => (i ? t - ts[i - 1] : t) / 1000);
  const days = r.sec / 60 / DAYMIN;
  const v0 = first.v[vn], v1 = last.v[vn];
  const fishDayUnits = v0.out / Math.max(1, v0.fisher);   // 어부 한 사람 하루(그 마을 econ 식 · 단위)
  // 날마다(게임 하루) 나눔
  const perDay = []; for (const c of r.catches) { const d = Math.floor(c[0] / 1000 / 60 / DAYMIN); perDay[d] = perDay[d] || { n: 0, kg: 0, u: 0 }; perDay[d].n++; perDay[d].kg += c[2]; perDay[d].u += (+K.econUnitsOf(c[1], 1, c[2]) || 0); }
  out.arms[k] = { at: r.at && r.at[r.at.length - 1], walkLeft: r.walkLeft, casts: r.casts, strikes: r.strikes, n: r.catches.length, kg: +kg.toFixed(2), kcal: Math.round(kcal), units: +units.toFixed(3),
    perGameDay: { n: +(r.catches.length / days).toFixed(1), kg: +(kg / days).toFixed(2), kcal: Math.round(kcal / days), units: +(units / days).toFixed(3) },
    secPerFish: { med: +q(gaps, 0.5).toFixed(1), p90: +q(gaps, 0.9).toFixed(1) }, waitMs: { med: q(r.waits, 0.5), p90: q(r.waits, 0.9) },
    fisherDay: { units: +fishDayUnits.toFixed(3), kcal: Math.round(fishDayUnits * 2450), kg: +(fishDayUnits * 4.95).toFixed(2) },
    times: +((units / days) / fishDayUnits).toFixed(1),
    stock: { from: first.s && first.s[k], to: last.s && last.s[k] },
    species: r.catches.reduce((o, c) => (o[c[1]] = (o[c[1]] || 0) + 1, o), {}), perDay: perDay.map((p) => p && { n: p.n, kg: +p.kg.toFixed(2), u: +p.u.toFixed(3) }) };
}
for (const vn of Object.keys(first.v)) { const a = first.v[vn], b = last.v[vn]; out.vil[vn] = { N: a.N, fisher: a.fisher, water: a.water, tq: +a.tq.toFixed(3), raw0: +a.raw.toFixed(2), fs0: a.fs, fs1: b.fs, out0: +a.out.toFixed(2), out1: +b.out.toFixed(2), day0: first.day, day1: last.day, st: last.st }; }
console.log(JSON.stringify(out, null, 1));
