// T2279 — 마을마다 끔 ↔ 켬 사람 틈이 처음 −5 % 밑으로 내려가 끝까지 머문 날 · 틈을 철(달)로 나눔(출생 · 죽음 · 떠남 · 들어옴 차)
//   node gap.js <끔> <켬> [마을 수=12]
'use strict';
const fs = require('fs'), path = require('path');
const [OFF, ON, NV] = process.argv.slice(2);
const load = (dir) => { const fl = fs.readdirSync(dir).filter((f) => /^obs\.\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); const days = {}; let cols; for (const j of fl) { if (Object.keys(j.days).length < 2) continue; cols = cols && cols.length > j.cols.length ? cols : j.cols; for (const [k, r] of Object.entries(j.days)) if (/^\d+$/.test(k) && (!days[k] || days[k]._seg0)) days[k] = r; } return { days, cols }; };
const A = load(OFF), B = load(ON), I = {}; A.cols.forEach((c, i) => (I[c] = i));
const ds = Object.keys(A.days).map(Number).filter((d) => B.days[d]).sort((a, b) => a - b), E = ds[ds.length - 1];
const vs = Object.keys(A.days[E]).filter((v) => v[0] !== '_').map((v) => ({ v, d: (B.days[E][v][0] - A.days[E][v][0]) / A.days[E][v][0] })).sort((a, b) => a.d - b.d).slice(0, +(NV || 12));
const SEAS = (mo) => (mo >= 3 && mo <= 5 ? '봄' : mo >= 6 && mo <= 8 ? '여름' : mo >= 9 && mo <= 11 ? '가을' : '겨울');
const out = ['| 마을 | 날 ' + E + ' 끔 → 켬 | 틈이 −5 % 밑에 머문 첫날(달) | 봄 틈 | 여름 틈 | 가을 틈 | 겨울 틈(12 ~ 2월) | 끝 봄 | 겨울 죽음 끔 · 켬 | 겨울 출생 끔 · 켬 |', '|---|---|---|---|---|---|---|---|---|---|'];
for (const { v, d } of vs) {
  let stay = null; for (let i = ds.length - 1; i >= 0; i--) { const a = A.days[ds[i]][v], b = B.days[ds[i]][v]; if (!a || !b) break; if ((b[0] - a[0]) / a[0] <= -0.05) stay = ds[i]; else break; }
  // 철마다 틈 변화(켬 − 끔 사람 차의 변화) — 첫 해 봄 · 여름 · 가을 · 겨울 · 둘째 봄
  const seg = []; let cur = null, g0 = 0, prevG = 0;
  for (const dd of ds) { const a = A.days[dd][v], b = B.days[dd][v]; if (!a || !b) continue; const s = SEAS(A.days[dd]._mo); const g = b[0] - a[0];
    if (!cur || cur.s !== s) { if (cur) seg.push(cur); cur = { s, g0: prevG, g1: g }; } else cur.g1 = g; prevG = g; }
  if (cur) seg.push(cur);
  const f = (i) => (seg[i] ? `${seg[i].g1 - seg[i].g0 >= 0 ? '+' : ''}${seg[i].g1 - seg[i].g0}` : '—');
  // 겨울 죽음 · 출생(누계 차)
  const w = ds.filter((dd) => SEAS(A.days[dd]._mo) === '겨울'), w0 = w[0], w1 = w[w.length - 1];
  const dd = (X, c) => X.days[w1][v][I[c]] - X.days[w0][v][I[c]];
  let bA = 0, bB = 0; for (const x of w) { if (!A.days[x]._seg0) bA += A.days[x][v][I.born]; if (!B.days[x]._seg0) bB += B.days[x][v][I.born]; }
  out.push(`| ${v} | ${A.days[E][v][0]} → ${B.days[E][v][0]}(${Math.round(d * 1000) / 10} %) | ${stay}(${stay ? A.days[stay]._mo : '—'}월) | ${f(0)} | ${f(1)} | ${f(2)} | ${f(3)} | ${f(4)} | ${dd(A, 'dead')} · ${dd(B, 'dead')} | ${bA} · ${bB} |`);
}
console.log(out.join('\n'));
