// T2290 µs 판 짝 표 — table.json(us-line run 폴더)에서 판마다 낮 · 밤 틱 µs/사람과 덩이 넷 · 짝 차
'use strict';
const T = require(process.argv[2] || '/home/user/us2290/run/table.json'); const R = T.runs || T;
const g = (s, re) => { const k = Object.keys(s || {}).find((x) => re.test(x)); return k ? s[k] : null; };
const rows = {}; for (const r of R) { const m = /^(off|on)(\d+)$/.exec(r.tag); if (!m) continue; (rows[m[2]] = rows[m[2]] || {})[m[1] + r.W] = { t: r.segSumUs, st: g(r.segUs, /계단/), k: g(r.segUs, /커널 준비/), d: g(r.segUs, /결정 문/), mv: g(r.segUs, /이동 문/), pop: r.pop }; }
const f = (x) => x == null ? '—' : x.toFixed(3), med = (a) => { a = a.filter((x) => x != null).sort((x, y) => x - y); const n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };
const out = ['| 쌍 | 창 | 끔 틱 | 켬 틱 | 차 | 끔 한 바퀴 | 켬 한 바퀴 | 차 | 끔 커널 준비 | 켬 커널 준비 | 차 |', '|---|---|---|---|---|---|---|---|---|---|---|'];
const D = { day: { t: [], st: [], k: [] }, night: { t: [], st: [], k: [] } };
for (const n of Object.keys(rows).sort()) for (const W of ['day', 'night']) { const a = rows[n]['off' + W], b = rows[n]['on' + W]; if (!a || !b) continue;
  const dt = b.t - a.t, ds = b.st - a.st, dk = b.k - a.k; D[W].t.push(dt); D[W].st.push(ds); D[W].k.push(dk);
  out.push(`| ${n} | ${W === 'day' ? '낮' : '밤'} | ${f(a.t)} | ${f(b.t)} | ${f(dt)} | ${f(a.st)} | ${f(b.st)} | ${f(ds)} | ${f(a.k)} | ${f(b.k)} | ${f(dk)} |`); }
for (const W of ['day', 'night']) out.push(`\n${W === 'day' ? '낮' : '밤'} 짝 차 가운데: 틱 ${f(med(D[W].t))} [${f(Math.min(...D[W].t))} ~ ${f(Math.max(...D[W].t))}] · 한 바퀴 ${f(med(D[W].st))} [${f(Math.min(...D[W].st))} ~ ${f(Math.max(...D[W].st))}] · 커널 준비 ${f(med(D[W].k))} [${f(Math.min(...D[W].k))} ~ ${f(Math.max(...D[W].k))}]`);
console.log(out.join('\n'));
