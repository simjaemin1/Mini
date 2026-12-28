'use strict';
// T2439 표 — doorlog 줄을 읽어 마을마다 첫 부탁 날 · 품목. node tab.js [--first 15] 1020=<door.jsonl> 7=… 
//   실제 분 = 첫 하루 마감까지 + 24 × (날 − 1). 판틀(T2425)은 하루의 0.227 에 뜨므로 첫 마감이 약 15분 뒤다(가장 동쪽 마을 자정 약 12분 + 마감이 도는 약 3분 · 하루 24분 — 실제 세계는 0 ~ 24분 사이 아무 때).
const fs = require('fs'), A = process.argv.slice(2), si = A.indexOf('--first'), F0 = si >= 0 ? +A.splice(si, 2)[1] : 15, min = (d) => (d == null ? null : F0 + 24 * (d - 1));
const med = (a) => { const s = a.map((x) => (x == null ? Infinity : x)).sort((x, y) => x - y); return s[(s.length - 1) >> 1]; }, ORE = (r) => /^ore/.test(r);
const all = {};
for (const a of A) { const [s, f] = a.split('='), L = fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => { try { return JSON.parse(x); } catch (e) { return {}; } }).filter((r) => r.v && r.k === 'day');
  const V = {}; for (const r of L) for (const v of r.v) { const m = V[v.id] || (V[v.id] = { n: v.n, any: null, easy: null, short: null }); for (const q of v.q) { if (m.any == null || (m.any === r.d && !m.it.includes(q[0]))) { m.any = r.d; m.it = (m.it || []).concat(q[0]); } if (m.easy == null && !ORE(q[0])) { m.easy = r.d; m.eit = q[0]; } }
    if (m.short == null && Object.values(v.i).some((x) => x[2].includes('s'))) m.short = r.d; }
  const vs = Object.values(V), last = L[L.length - 1].d, n = (k, d) => vs.filter((v) => v[k] != null && v[k] <= d).length, it = {}; for (const v of vs) if (v.any != null) { const k = v.it.map((x) => (ORE(x) ? '광석' : x)).sort()[0]; it[k] = (it[k] || 0) + 1; }
  all[s] = V;
  console.log(`\n### 시드 ${s} · ${last}날까지`);
  for (const [k, t] of [['any', '아무 부탁'], ['easy', '광석 아닌 부탁']]) { const x = vs.map((v) => v[k]), m = med(x), f0 = Math.min(...x.filter((y) => y != null)); console.log(`${t}: 한 시간(날 2) ${n(k, 2)} · 하루(날 1) ${n(k, 1)} · 사흘 ${n(k, 3)} · 이레 ${n(k, 7)} · 열나흘 ${n(k, 14)} · 스무하루 ${n(k, 21)} · 서른날 ${n(k, 30)} ÷ ${vs.length} · 가장 이른 날 ${f0}(${min(f0)}분) · 가운데 ${isFinite(m) ? `날 ${m}(${(min(m) / 60).toFixed(1)}시간)` : `${last}날 안에 안 옴`} · 끝까지 없음 ${x.filter((y) => y == null).length}`); }
  console.log('첫 부탁 품목: ' + Object.entries(it).sort((a, b) => b[1] - a[1]).map((x) => x.join(' ')).join(' · '));
  const E = {}; for (const r of L) { let c = 0, e = 0; for (const v of r.v) { if (v.q.length) c++; if (v.q.some((q) => !ORE(q[0]))) e++; } E[r.d] = [c, e]; } console.log('그날 부탁이 걸려 있는 마을(광석 아닌 것): ' + [1, 2, 3, 4, 5, 7, 10, 14, 21, 30, 45, 60, 90, 120].filter((d) => E[d]).map((d) => `날${d} ${E[d][0]}(${E[d][1]})`).join(' · ')); }
if (process.env.EACH) { const S = Object.keys(all); console.log('\n| 마을 | ' + S.map((s) => `시드 ${s}: 첫 부탁 날 · 품목 | 광석 아닌 첫 부탁`).join(' | ') + ' |\n|---|' + S.map(() => '---|---|').join('')); for (const id in all[S[0]]) console.log(`| ${all[S[0]][id].n} | ` + S.map((s) => { const v = all[s][id]; return `${v.any == null ? '없음' : `${v.any} · ${v.it.join(' ')}`} | ${v.easy == null ? '없음' : `${v.easy} · ${v.eit}`}`; }).join(' | ') + ' |'); }
