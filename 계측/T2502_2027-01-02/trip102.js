#!/usr/bin/env node
// T2502 — node trip102.js <이름>=<판 폴더>[,…] … : 이웃 마을 다녀오기 하나마다 한 줄(R.tr = 10초마다 적은 onbTrip 자취)
//   떠난 분 · 마을 · 들은 물건 · 가서 돌아서기까지 분 · 돌아오는 분 · 그사이 그 마을에 낸 것 · 헛걸음(아무것도 못 냄) · 집 앞/뒤
'use strict';
const fs = require('fs'), M = (s) => (s / 60).toFixed(1), Z = {}; console.log('| 판 | 마을 | 떠난 분 | 어디 · 무엇 | 가서 일한 분 | 돌아온 분 | 낸 것 | 움집 |\n|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [n, p] = a.split('='); for (const d of p.split(',')) for (const r of JSON.parse(fs.readFileSync(d + '/run.json')).guests) { const T = []; let l = null;
  for (const q of r.tr || []) { const t = q[3]; if (!t) { l = null; continue; } const k = t.t + '|' + t.vid; if (!l || l.k !== k) T.push(l = { k, t, a: q[0], b: q[0], c: null, e: q[0] }); l.e = q[0]; if (t.back) { if (l.c == null) l.c = q[0]; } else if (l.c == null) l.b = q[0]; }
  for (const x of T) { const end = x.c == null ? x.e : x.c, g = r.notices.filter((q) => q[0] >= x.a - 5 && q[0] <= x.e + 15 && String(q[1]).startsWith(x.t.name + '에 ') && /바쳤습니다/.test(q[1])).map((q) => /에 (.+?)을\(를\) 바쳤/.exec(q[1])?.[1] || String(q[1]).slice(0, 30)), hut = r.ms['움집'] != null && x.a >= r.ms['움집'];
    const z = Z[n] = Z[n] || { n: 0, t: 0, v: 0, vt: 0 }; z.n++; z.t += x.e - x.a; if (!g.length && !(x.c == null && x.e > 3500)) { z.v++; z.vt += x.e - x.a; }
    console.log(`| ${n} | ${r.vname} | ${M(x.a)} | ${x.t.name} · ${x.t.item} ${x.t.n} | ${M(end - x.a)} | ${x.c == null ? '—' : M(x.e - x.c)} | ${g.join(' · ') || (x.c == null && x.e > 3500 ? '판 끝' : '**못 냄**')} | ${hut ? '뒤' : '앞'} |`); } } }
console.log(''); for (const n in Z) console.log(`${n}: 다녀오기 ${Z[n].n}번 ${M(Z[n].t)}분 · 아무것도 못 낸 것 ${Z[n].v}번 ${M(Z[n].vt)}분`);
