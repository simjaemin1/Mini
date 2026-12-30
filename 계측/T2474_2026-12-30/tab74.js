#!/usr/bin/env node
// [T2474] run74.sh 산출 → 철마다 앞 → 뒤 · 고른 부탁이 바뀐 마을 — node tab74.js <out 폴더> [-v]   (분 셈은 T2472 tab.js 그대로)
'use strict';
const T = require('../T2472_2026-12-30/tab.js'), D = process.argv[2], VB = process.argv.includes('-v'), MD = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], f1 = (x) => x === Infinity ? '못 받음' : x.toFixed(1);
const fs = require('fs'), path = require('path');
for (const [name, F] of Object.entries(T.SEA)) { if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
  if (F.some((n) => !fs.existsSync(path.join(D, n + '.json')))) { console.log(`\n## ${name} — 산출 모자람`); continue; }
  const W = F.map((n) => JSON.parse(fs.readFileSync(path.join(D, n + '.json')))), ids = Object.keys(W[0].V), M = {};
  for (const [h, i] of [['앞', 1], ['뒤', 0]]) { for (const w of W) for (const v of Object.values(w.V)) { v.pick = v.picks[i].pick; v.err = v.picks[i].err; } M[h] = Object.fromEntries(ids.map((k) => [k, T.run(W.map((w) => w.V[k]), 'now')])); }
  M['㉠ 가장 빠른 것'] = Object.fromEntries(ids.map((k) => [k, T.run(W.map((w) => w.V[k]), 'fast')])); M['㉠ + 이웃 광석'] = Object.fromEntries(ids.map((k) => [k, T.run(W.map((w) => w.V[k]), 'fastOre')]));
  console.log(`\n## ${name} — 마을 ${ids.length}\n| | 10분 | 20분 | 30분 | 45분 | 60분 | 못 받음 | 가운데 분 |\n|---|---|---|---|---|---|---|---|`);
  for (const [h, m] of Object.entries(M)) console.log(`| ${h} | ${[10, 20, 30, 45, 60].map((x) => ids.filter((k) => m[k].min <= x).length).join(' | ')} | ${ids.filter((k) => m[k].min === Infinity).length} | ${f1(MD(ids.map((k) => m[k].min)))} |`);
  const a = M['앞'], b = M['뒤'], ch = ids.filter((k) => a[k].name !== b[k].name || a[k].ph !== b[k].ph), up = ch.filter((k) => b[k].min < a[k].min - 0.5), dn = ch.filter((k) => b[k].min > a[k].min + 0.5);
  console.log(`첫 부탁이 바뀐 마을 ${ch.length} · 빨라짐 ${up.length} · 늦어짐 ${dn.length}`); for (const k of ch.sort((x, y) => (a[y].min - b[y].min) - (a[x].min - b[x].min))) console.log(`| ${W[0].V[k].name} | ${a[k].name || a[k].why[0]} | ${f1(a[k].min)} | ${b[k].name || b[k].why[0]} | ${f1(b[k].min)} | ${dn.includes(k) ? '★' : ''}${VB && dn.includes(k) ? ' ' + JSON.stringify([a[k].z, b[k].z]).slice(0, 700) : ''}`);
  {   // 집 선 사람에게 권하는 이웃 부탁(T2394) — 세계 셋 합
    const c = { n: 0, 바뀜: 0, 빨라짐: 0, 늦어짐: 0, 새로: 0, 없어짐: 0, 앞초: 0, 뒤초: 0, 모름: 0 }, bad = []; for (const w of W) for (const v of Object.values(w.V)) { if (!v.home) continue; const [n, o] = v.home, q = (p) => { if (!p) return null; const r = v.trip.find((x) => x.vid === p.vid && x.item === p.item); return r && r.full.ok ? T.T(r.full) : NaN; }; if (!n && !o) continue; c.n++; if (n && !o) { c.새로++; continue; } if (o && !n) { c.없어짐++; bad.push(`${v.name} ${JSON.stringify(o)} → 없음`); continue; } if (n.vid === o.vid && n.item === o.item) continue; const a = q(o), b = q(n); c.바뀜++; if (!(a >= 0 && b >= 0)) { c.모름++; bad.push(`${v.name} ${o.vid}|${o.item} ${a} → ${n.vid}|${n.item} ${b}`); continue; } c.앞초 += a; c.뒤초 += b; if (b < a - 30) c.빨라짐++; else if (b > a + 30) { c.늦어짐++; bad.push(`${v.name} ${o.vid}|${o.item} ${Math.round(a)}초 → ${n.vid}|${n.item} ${n.side || ''} ${Math.round(b)}초`); } }
    console.log('집 선 사람의 이웃 부탁', JSON.stringify(c)); if (VB) for (const b of bad) console.log('   ' + b); }
  const miss = ids.filter((k) => b[k].min - M['㉠ 가장 빠른 것'][k].min > 1); console.log(`가장 빠른 것보다 1분 넘게 늦은 마을 ${miss.length}`); if (VB) for (const k of miss) { const q = M['㉠ 가장 빠른 것'][k]; console.log(`  ${W[0].V[k].name}: ${b[k].name || b[k].why.join('/')} ${f1(b[k].min)} ↔ ${q.name} ${f1(q.min)} (${q.kind}) ${(q.z.log || '').slice(0, 160)}`); }
}
