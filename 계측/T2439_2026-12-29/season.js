'use strict';
// T2439 표 — 저장 세계에서 부탁 없는 마을을 까닭으로 가름. node season.js 여름=<saved.json>,<scan.json>,<세계.db> …
const fs = require('fs'), D = require('better-sqlite3'), ORE = (r) => /^ore/.test(r), J = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), V = process.env.EACH;
const rows = [];
for (const a of process.argv.slice(2)) { const [n, fsx] = a.split('='), [f1, f2, f3] = fsx.split(','), o = J(f1), sc = J(f2), del = new Set(J2(f1)), db = new D(f3, { readonly: true });
  const E = {}; for (const w of db.prepare('select id,econ_state from villages').all()) E[w.id] = JSON.parse(w.econ_state);
  const c = { 없음: 0, 넉넉: 0, 모자란데_못섬: 0, d10: 0, d20: 0, d30: 0, 하루뒤: 0, 못내는것만모자람: 0, 맨손10: 0, 맨손20: 0 }, und = {}, lines = [];
  for (const v of o.v) { if (v.q.length) continue; c.없음++;
    const it = Object.entries(v.i).filter((x) => x[1][0] > 0).map(([k, x]) => [k, x[1] / x[0]]).sort((p, q) => p[1] - q[1]), sh = it.filter((x) => x[1] < 5), easy = it.filter((x) => !ORE(x[0]));
    if (sh.length) c.모자란데_못섬++; else c.넉넉++;
    const m = it[0] ? it[0][1] : Infinity; if (m < 10) c.d10++; if (m < 20) c.d20++; if (m < 30) c.d30++; if (easy[0] && easy[0][1] < 10) c.맨손10++; if (easy[0] && easy[0][1] < 20) c.맨손20++;
    if ((sc.after[v.id] || []).length) c.하루뒤++;
    const e = E[v.id]._consEMA || {}, s = E[v.id].storage || {}, bad = Object.keys(e).filter((k) => !del.has(k) && e[k] > 1e-4 && (s[k] || 0) < 5 * e[k]); if (!sh.length && bad.length) c.못내는것만모자람++; for (const k of bad) und[k] = (und[k] || 0) + 1;
    lines.push(`  ${v.n}(${v.p}명) 가장 얇은 것 ${it.slice(0, 3).map((x) => `${x[0]} ${x[1].toFixed(1)}날치`).join(' · ')} · 못 내는데 모자란 것 ${bad.join(' ') || '없음'} · 하루 더 넘기면 ${(sc.after[v.id] || []).map((q) => q[0]).join(' ') || '그대로 없음'}`); }
  rows.push([n, o.d, c, und]); if (V) console.log(`== ${n}\n` + lines.join('\n'));
  const all = {}; for (const v of o.v) for (const q of v.q) all[q[0]] = (all[q[0]] || 0) + 1; console.log(`${n} 걸린 부탁 품목: ${Object.entries(all).sort((x, y) => y[1] - x[1]).map((x) => x.join(' ')).join(' · ')}`);
  const wy = {}; for (const w of sc.why) { const k = `${ORE(w.item) ? w.item : w.item}: ${!(w.price > 0) ? '값 0' : (w.best[0] && w.best[0].max >= 1 ? '삯이 가방 1개가 되려면 10배 넘게 구해야' : '한 개 값도 못 갚음')}`; wy[k] = (wy[k] || 0) + 1; } console.log(`  지금 코드로 하루 넘긴 뒤 모자란데 안 선 것(온 마을): ${JSON.stringify(wy)}`); }
function J2() { return JSON.parse(fs.readFileSync(process.env.DEL, 'utf8').split('\n')[0]).del; }
for (const [n, d, c, u] of rows) console.log(`${n}(날 ${d}) ${JSON.stringify(c)} 못 내는데 모자란 품목 ${JSON.stringify(u)}`);
