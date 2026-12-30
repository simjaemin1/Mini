#!/usr/bin/env node
// [T2478] run78.sh 산출 → 철마다 앞 → 뒤 · 바뀐 마을 · 물음 수 · 뒤집힘 — node tab78.js <out 폴더>   (분 셈 = T2472 tab.js · 이웃 광석은 "제 둘레에서 캐서 들고 감" 팔만 센다)
'use strict'; const CAP = +process.env.CAP;
const T = require('../T2472_2026-12-30/tab.js'), D = process.argv[2], fs = require('fs'), path = require('path'), f1 = (x) => (x === Infinity ? '못 받음' : x.toFixed(1)), MD = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], ore = (k) => /^ore(_|$)|_ore$/.test(k || '');
for (const [name, F] of Object.entries(T.SEA)) { if (F.some((n) => !fs.existsSync(path.join(D, n + '.json')))) { console.log(`\n## ${name} — 산출 모자람`); continue; }
  const W = F.map((n) => JSON.parse(fs.readFileSync(path.join(D, n + '.json')))), ids = Object.keys(W[0].V), M = {}, nm = (k) => W[0].V[k].name;
  for (const w of W) for (const v of Object.values(w.V)) for (const q of v.trip) if (ore(q.item)) { const a = (q.full.arms || []).find((x) => x.how === '모아서 감'); q.full = a ? { ok: true, walk: a.walk, act: a.act, s: a.s } : { ok: false, why: '제 둘레에서 못 캠', walk: 0, act: 0, s: 0 }; }
  if (process.env.CAP) for (const w of W) for (const v of Object.values(w.V)) { const p = v.picks[0].pick, q = p && p.kind === 'trip' && ore(p.q.item) && v.trip.find((r) => r.vid === p.q.vid && r.item === p.q.item); if (q && !(q.full.ok && q.full.s <= CAP * 60)) v.picks[0] = v.picks[1]; }   // 이웃 광석이 CAP 분을 넘으면 안 권함 = 앞의 권함 그대로(가장 빠른 것이 넘으면 나머지도 넘으므로)
  for (const [h, i] of [['앞', 1], ['뒤', 0]]) { for (const w of W) for (const v of Object.values(w.V)) { v.pick = v.picks[i].pick; v.err = v.picks[i].err; } M[h] = Object.fromEntries(ids.map((k) => [k, T.run(W.map((w) => w.V[k]), 'now')])); }
  console.log(`\n## ${name} — 마을 ${ids.length}\n| | 10분 | 20분 | 30분 | 60분 | 못 받음 | 가운데 분 |\n|---|---|---|---|---|---|---|`);
  for (const [h, m] of Object.entries(M)) console.log(`| ${h} | ${[10, 20, 30, 60].map((x) => ids.filter((k) => m[k].min <= x).length).join(' | ')} | ${ids.filter((k) => m[k].min === Infinity).length} | ${f1(MD(ids.map((k) => m[k].min)))} |`);
  const a = M['앞'], b = M['뒤'], ch = ids.filter((k) => a[k].name !== b[k].name || Math.abs(a[k].min - b[k].min) > 0.05);
  console.log(`바뀐 마을 ${ch.length} · 늦어짐(30초 넘게) ${ch.filter((k) => b[k].min > a[k].min + 0.5).map(nm).join(' ') || 0}`); for (const k of ch) console.log(`| ${nm(k)} | ${a[k].name || a[k].why[0]} | ${f1(a[k].min)} | ${b[k].name || b[k].why[0]} | ${f1(b[k].min)} |`);
  const A = W.map((w) => ids.map((k) => w.V[k].asks)), c = (f) => A.map((x) => x.reduce((s, q) => s + f(q), 0)).join(' · ');
  console.log(`물음(세계 셋): 제 마을 광석 앞 ${c((q) => q[1].own)} → 뒤 ${c((q) => q[0].own)} · 이웃 광석 물은 마을 ${c((q) => q[0].nbr ? 1 : 0)} · 들어온 순간은 안 묻고 90초 걷는 동안 새로 ${c((q) => (!q[0].nbr && q[0].walk ? 1 : 0))} · 100걸음 밖 네 쪽 가운데 하나라도 새로 ${c((q) => (!q[0].nbr && q[0].out ? 1 : 0))}`);
  const first = ids.filter((k) => W[0].V[k].asks[0].nbr), late = ids.filter((k) => !W[0].V[k].asks[0].nbr && b[k].min > T.CLOSE[0] / 60 && W[1].V[k].asks[0].nbr), mid = ids.filter((k) => !first.includes(k) && !late.includes(k) && (W[0].V[k].asks[0].walk || W[0].V[k].asks[0].out));
  console.log(`첫 30분에 묻는 마을: 들어온 순간 ${first.length} + 첫 마감 뒤에도 아직 못 끝내 새로 ${late.length}(${late.map(nm).join(' ')}) + 멀리 나갔을 때만(위 끝) ${mid.length}(${mid.map(nm).join(' ')})`);
  let fl = 0, f0 = 0, fo = 0, er = 0; for (const w of W) for (const v of Object.values(w.V)) { const q = v.picks[0]; if (q.err) er++; if (q.walk && q.walk.length > 1) { fl++; if (process.env.V) console.log('  뒤집힘', v.name, JSON.stringify(q.walk)); } if (q.walk0 && q.walk0.length > 1) f0++; if (v.picks[1].walk && v.picks[1].walk.length > 1) fo++; }
  console.log(`90초 걷는 동안 권하는 것이 바뀐 손님: 앞 ${fo} → 뒤 ${fl} (붙들기를 빼면 ${f0}) · 칸 오류 ${er}`); }
