#!/usr/bin/env node
// [T2506] run06.sh 산출 → 철마다 끔 → 켬: 첫 집터까지 분 · 먼저 여는 것 · 이른 분 — node tab06.js <out 폴더>   (세계 셋 = 들어온 순간 · 첫 마감 뒤 · 둘째 마감 뒤, 없으면 들어온 순간만)
'use strict';
const T = require('../T2472_2026-12-30/tab.js'), fs = require('fs'), path = require('path'), D = process.argv[2], f1 = (x) => (x === Infinity ? '못 받음' : x.toFixed(1)), MD = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
const now0 = T.C.now; T.C.now = (O) => { const p = O.pick; if (!p || p.kind !== 'barn') return now0(O); const q = O.small.find((r) => r.item === p.barn); return q && q.ok ? { s: q.walk + q.act + 4, kind: 'barn', name: `곳간에 ${T.ko(p.barn)} 1`, z: q } : { bad: `곳간 ${p.barn}: ${q ? q.why : '-'}` }; };
const ore = (k) => /^ore(_|$)|_ore$/.test(k || ''), tot = { n: 0, barn: 0, a: [], b: [] };
for (const [name, F0] of Object.entries(T.SEA)) { const F = F0.filter((n) => fs.existsSync(path.join(D, n + '.json'))); if (!F.length) { console.log(`\n## ${name} — 산출 없음`); continue; }
  const W = F.map((n) => JSON.parse(fs.readFileSync(path.join(D, n + '.json')))), ids = Object.keys(W[0].V), M = {};
  for (const w of W) for (const v of Object.values(w.V)) for (const q of v.trip) if (ore(q.item)) { const a = (q.full.arms || []).find((x) => x.how === '모아서 감'); q.full = a ? { ok: true, walk: a.walk, act: a.act, s: a.s } : { ok: false, why: '제 둘레에서 못 캠', walk: 0, act: 0, s: 0 }; }
  for (const [h, i] of [['끔', 1], ['켬', 0]]) { for (const w of W) for (const v of Object.values(w.V)) { v.pick = v.picks[i].pick; v.err = v.picks[i].err; } M[h] = Object.fromEntries(ids.map((k) => [k, T.run(W.map((w) => w.V[k]), 'now')])); }
  console.log(`\n## ${name} — 마을 ${ids.length} · 세계 ${F.length}\n| | 5분 | 10분 | 20분 | 30분 | 60분 | 못 받음 | 가운데 분 | 가장 긴 분 | 먼저 여는 것 |\n|---|---|---|---|---|---|---|---|---|---|`);
  for (const h of ['끔', '켬']) { const m = M[h], K = {}; for (const k of ids) K[m[k].kind] = (K[m[k].kind] || 0) + 1; console.log(`| ${h} | ${[5, 10, 20, 30, 60].map((x) => ids.filter((k) => m[k].min <= x).length).join(' | ')} | ${ids.filter((k) => m[k].min === Infinity).length} | ${f1(MD(ids.map((k) => m[k].min)))} | ${f1(Math.max(...ids.map((k) => m[k].min).filter(isFinite)))} | ${JSON.stringify(K)} |`); }
  const a = M['끔'], b = M['켬'], d = ids.filter((k) => a[k].min < 1e9 && b[k].min < 1e9).map((k) => a[k].min - b[k].min); console.log(`이른 분: 가운데 ${f1(MD(d))} · 평균 ${f1(d.reduce((s, x) => s + x, 0) / d.length)} · 크게 ${f1(Math.max(...d))} · 늦어진 마을(30초 넘게) ${ids.filter((k) => b[k].min > a[k].min + 0.5).map((k) => `${W[0].V[k].name} ${f1(a[k].min)}→${f1(b[k].min)}`).join(' ') || 0}`);
  const e = W.reduce((s, w) => s + Object.values(w.V).filter((v) => v.picks.some((p) => p.err)).length, 0); console.log(`칸 오류 ${e}`);
  if (process.argv[3] === '-v') for (const k of ids) console.log(`| ${W[0].V[k].name} | ${a[k].name || a[k].why[0]} | ${f1(a[k].min)} | ${b[k].name || b[k].why[0]} | ${f1(b[k].min)} |`);
}
