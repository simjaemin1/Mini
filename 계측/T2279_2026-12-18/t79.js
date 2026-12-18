// T2279 표 1 — 끔 ↔ 켬 마을 날 사슬(root-hook 결과 · 마디마다 obs.<pid>.json 을 날로 합침)
//   node t79.js <끔 폴더> <켬 폴더> <마을,…> [이웃,…]
'use strict';
const fs = require('fs'), path = require('path');
const [OFF, ON, VS, NB] = process.argv.slice(2);
function load(dir) {
  const fl = fs.readdirSync(dir).filter((f) => /^obs\.\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const days = {}; let cols = null, st = null;
  fl.sort((a, b) => Math.min(...Object.keys(a.days).filter((k) => /^\d+$/.test(k)).map(Number)) - Math.min(...Object.keys(b.days).filter((k) => /^\d+$/.test(k)).map(Number)));
  for (const j of fl) { cols = j.cols; st = st || j.st; for (const [k, r] of Object.entries(j.days)) { if (!/^\d+$/.test(k)) continue; if (days[k] && !days[k]._seg0) continue; if (days[k] && r._seg0) continue; days[k] = r; } }
  return { cols, st, days };
}
const A = load(OFF), B = load(ON), I = {}; A.cols.forEach((c, i) => (I[c] = i));
const dk = (X) => Object.keys(X.days).map(Number).sort((a, b) => a - b);
// 마을 v 의 날 줄을 누계로(출생 · 들어옴은 날 칸 → 누계 · seg0 날은 남은 몫으로)
function series(X, v) {
  const out = []; let prev = null, born = 0, arr = 0;
  for (const d of dk(X)) { const r = X.days[d][v]; if (!r) continue;
    if (prev) { if (X.days[d]._seg0) { const res = (r[I.N] - prev[I.N]) + (r[I.dead] - prev[I.dead]) + (r[I.emig] - prev[I.emig]); born += Math.max(0, res); } else { born += r[I.born]; arr += r[I.arr]; } }
    out.push({ d, r, born, arr, mo: X.days[d]._mo }); prev = r; }
  return out;
}
const R = (x) => Math.round(x * 10) / 10;
const lines = [];
const vs = VS.split(','), nb = (NB || '').split(',').filter(Boolean);
for (const v of vs.concat(nb)) {
  const a = series(A, v), b = series(B, v); if (!a.length || !b.length) { lines.push(`## ${v} 없음`); continue; }
  const bm = new Map(b.map((x) => [x.d, x]));
  let first = null, firstCols = [];
  for (const x of a) { const y = bm.get(x.d); if (!y) continue; if (first == null && x.r[I.N] !== y.r[I.N]) { first = x.d; } }
  // N 이 처음 갈린 날 앞에서 처음 갈린 칸(기온 · 추위 빼고 · 3 % 넘게)
  const skip = new Set(['tDay', 'coldS', 'counts']);
  const fc = {}; for (const x of a) { const y = bm.get(x.d); if (!y) continue; for (const c of A.cols) { if (skip.has(c) || fc[c] != null) continue; const p = x.r[I[c]], q = y.r[I[c]]; if (typeof p !== 'number' || typeof q !== 'number') continue; const den = Math.max(Math.abs(p), Math.abs(q), 1e-9); if (Math.abs(p - q) / den > 0.03 && Math.abs(p - q) > 1e-6) fc[c] = x.d; } }
  const ea = a[a.length - 1], eb = b[b.length - 1];
  const N0 = a[0].r[I.N];
  const dec = (X) => ({ born: X.born, arr: X.arr, dead: X.r[I.dead], fd: X.r[I.fd], nat: X.r[I.nat], cold: X.r[I.cold], war: X.r[I.war], emig: X.r[I.emig], N: X.r[I.N] });
  const da = dec(ea), db = dec(eb);
  lines.push(`## ${v} — 날 ${ea.d} 사람 끔 ${da.N} ↔ 켬 ${db.N}(${db.N - da.N}) · 날 1 ${N0}`);
  lines.push(`- 사람이 처음 갈린 날 ${first} · 칸이 처음 3 % 넘게 갈린 날: ${Object.entries(fc).sort((x, y) => x[1] - y[1]).slice(0, 12).map(([c, d]) => c + ' ' + d).join(' · ')}`);
  lines.push(`- 누계(끔 → 켬 · 차): 출생 ${da.born} → ${db.born}(${db.born - da.born}) · 들어옴 ${da.arr} → ${db.arr}(${db.arr - da.arr}) · 죽음 ${da.dead} → ${db.dead}(${db.dead - da.dead}; 굶어 ${da.fd}→${db.fd} · 늙어 ${da.nat}→${db.nat} · 추위 ${da.cold}→${db.cold} · 싸움 ${da.war}→${db.war}) · 떠남 ${da.emig} → ${db.emig}(${db.emig - da.emig})`);
  // 달마다 몫(끔 · 켬): 사람 · 출생 · 죽음 · 떠남 · 곳간 날치 · 나무 · 화덕 F · 침상 · 행복 · 건강
  lines.push('| 날(달) | 사람 끔 · 켬 | 출생 끔 · 켬 | 들어옴 | 죽음 | 떠남 | 곳간 날치 | 나무 곳간 | 화덕 F | 땔감 몫 | 집 · 침상 | 건강 | 행복 | dP | 갇힘 | 낮 기온 |');
  lines.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const marks = []; for (let d = 25; d <= ea.d; d += 25) marks.push(d); if (first && !marks.includes(first)) marks.push(first); marks.sort((x, y) => x - y);
  let pa = a[0], pb = b[0];
  for (const m of marks) { const x = a.find((z) => z.d >= m), y = bm.get(x ? x.d : -1); if (!x || !y) continue;
    const g = (z, c) => z.r[I[c]];
    lines.push(`| ${x.d}(${x.mo}) | ${g(x, 'N')} · ${g(y, 'N')} | ${x.born - pa.born} · ${y.born - pb.born} | ${x.arr - pa.arr} · ${y.arr - pb.arr} | ${g(x, 'dead') - g(pa, 'dead')} · ${g(y, 'dead') - g(pb, 'dead')} | ${g(x, 'emig') - g(pa, 'emig')} · ${g(y, 'emig') - g(pb, 'emig')} | ${R(g(x, 'foodDays'))} · ${R(g(y, 'foodDays'))} | ${R(g(x, 'wood'))} · ${R(g(y, 'wood'))} | ${g(x, 'hearthF')} · ${g(y, 'hearthF')} | ${g(x, 'fuelCov')} · ${g(y, 'fuelCov')} | ${R(g(x, 'housing'))} · ${R(g(y, 'housing'))} | ${g(x, 'health')} · ${g(y, 'health')} | ${g(x, 'happy')} · ${g(y, 'happy')} | ${g(x, 'dP')} · ${g(y, 'dP')} | ${g(x, 'gated')} · ${g(y, 'gated')} | ${R(g(x, 'tDay'))} · ${R(g(y, 'tDay'))} |`);
    pa = x; pb = y; }
  lines.push('');
}
console.log(lines.join('\n'));
