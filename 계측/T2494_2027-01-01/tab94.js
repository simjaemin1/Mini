#!/usr/bin/env node
// [T2494] run78.sh 산출(WALK=1) → 철마다: 첫 부탁 + 처음 마을로 돌아오는 걸음(집터를 잡을 수 있을 때)까지의 분 앞 → 뒤 · 바뀐 마을 · 첫 부탁이 600걸음보다 먼 마을 · 걷는 동안 뒤집힘 — node tab94.js <out 폴더>
//   분 셈 = T2472 tab.js(몸 깎임 없음 · 1초 2걸음) · 이웃 광석은 "제 둘레에서 캐서 들고 감"만(T2478) · 돌아오는 걸음 = 이웃 길 걸음 ÷ 2
'use strict';
const T = require('../T2472_2026-12-30/tab.js'), fs = require('fs'), path = require('path'), D = process.argv[2], ore = (k) => /^ore(_|$)|_ore$/.test(k || ''), f1 = (x) => (x === Infinity ? '못 받음' : x.toFixed(1)), MD = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];
const back = (m) => (m.kind === 'trip' && m.q ? (m.q.full.len || m.q.len || 0) / 120 : 0);
for (const [name, F] of Object.entries(T.SEA)) { if (F.some((n) => !fs.existsSync(path.join(D, n + '.json')))) continue;
  const W = F.map((n) => JSON.parse(fs.readFileSync(path.join(D, n + '.json')))), ids = Object.keys(W[0].V), M = {};
  for (const w of W) for (const v of Object.values(w.V)) for (const q of v.trip) if (ore(q.item)) { const a = (q.full.arms || []).find((x) => x.how === '모아서 감'); q.full = a ? { ok: true, walk: a.walk, act: a.act, s: a.s, st: q.full.st, len: q.full.len } : { ok: false, why: '제 둘레에서 못 캠', walk: 0, act: 0, s: 0 }; }
  for (const [h, i] of [['앞', 1], ['뒤', 0]]) { for (const w of W) for (const v of Object.values(w.V)) { v.pick = v.picks[i].pick; v.err = v.picks[i].err; } M[h] = Object.fromEntries(ids.map((k) => { const m = T.run(W.map((w) => w.V[k]), 'now'); m.lot = m.min + back(m); m.way = m.kind === 'trip' && m.q ? m.q.full.len || 0 : 0; return [k, m]; })); }
  console.log(`\n## ${name} — 마을 ${ids.length}\n| | 30분 안에 집터 | 45분 | 60분 | 못 받음 | 가운데 분 | 가장 늦은 분 | 첫 부탁 이웃 길 600걸음 넘음 | 900 넘음 |\n|---|---|---|---|---|---|---|---|---|`);
  for (const [h, m] of Object.entries(M)) { const L = ids.map((k) => m[k].lot); console.log(`| ${h} | ${[30, 45, 60].map((x) => L.filter((q) => q <= x).length).join(' | ')} | ${L.filter((q) => q === Infinity).length} | ${f1(MD(L))} | ${f1(Math.max(...L))} | ${ids.filter((k) => m[k].way > 600).length} | ${ids.filter((k) => m[k].way > 900).length} |`); }
  const a = M['앞'], b = M['뒤'], ch = ids.filter((k) => a[k].name !== b[k].name || Math.abs(a[k].lot - b[k].lot) > 0.05).sort((x, y) => (a[y].lot - b[y].lot) - (a[x].lot - b[x].lot));
  console.log(`바뀐 마을 ${ch.length} · 30초 넘게 늦어짐 ${ch.filter((k) => b[k].lot > a[k].lot + 0.5).length}`); for (const k of ch) console.log(`| ${W[0].V[k].name} | ${a[k].name || a[k].why[0]} | ${f1(a[k].min)} | ${f1(a[k].lot)} | ${b[k].name || b[k].why[0]} | ${f1(b[k].min)} | ${f1(b[k].lot)} |`);
  const rq = (w) => (w || []).map((q) => q[1]).filter((k) => /^[ot]:/.test(k)).filter((k, i, L) => k !== L[i - 1]), N = (i) => W.map((w) => Object.values(w.V).filter((v) => rq(v.picks[i].walk).length > 1).map((v) => v.name + ' ' + rq(v.picks[i].walk).join('→'))).flat();
  console.log(`90초 걷는 동안 권하는 부탁이 바뀐 손님: 앞 ${N(1).length} · 뒤 ${N(0).length} ${N(0).join(' , ')} · 칸 오류 ${W.reduce((s, w) => s + Object.values(w.V).filter((v) => v.picks[0].err).length, 0)}`);
}
