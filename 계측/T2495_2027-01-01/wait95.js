#!/usr/bin/env node
// [T2495] run78.sh 산출 → 들어온 순간 이웃 길을 권받은 손님: 바로 떠남 ↔ 첫 마감(14분)까지 기다려 새 게시판을 듣고 고름(집터를 잡을 수 있을 때까지 분 · 돌아오는 걸음까지)
//   node wait95.js <out 폴더> [기다리는 동안 한 일 가운데 어차피 할 몫(분) = 0]
//   화면이 아는 것 = 지금 권하는 길의 총 분 A 와 마감까지 분 W 뿐 — 마감 뒤 무엇이 걸릴지는 모른다. 그래서 규칙은 "A > 문턱이면 기다린다" 하나만 세울 수 있다. 문턱마다 빨라진 · 늦어진 마을을 센다.
'use strict';
const T = require('../T2472_2026-12-30/tab.js'), fs = require('fs'), path = require('path'), [D, CR = '0'] = process.argv.slice(2), ore = (k) => /^ore(_|$)|_ore$/.test(k || ''), f1 = (x) => (x === Infinity ? '못 받음' : x.toFixed(1));
const back = (m) => (m.kind === 'trip' && m.q ? (m.q.full.len || 0) / 120 : 0), TH = [0, 8, 10, 12, 14, 16, 18, 20, 24], tot = TH.map(() => [0, 0, 0]);
for (const [name, F] of Object.entries(T.SEA)) { if (F.some((n) => !fs.existsSync(path.join(D, n + '.json')))) continue;
  const W = F.map((n) => JSON.parse(fs.readFileSync(path.join(D, n + '.json')))), L = [];
  for (const w of W) for (const v of Object.values(w.V)) { v.pick = v.picks[0].pick; v.err = v.picks[0].err; for (const q of v.trip) if (ore(q.item)) { const a = (q.full.arms || []).find((x) => x.how === '모아서 감'); q.full = a ? { ok: true, walk: a.walk, act: a.act, s: a.s, st: q.full.st, len: q.full.len } : { ok: false, why: '못 캠', walk: 0, act: 0, s: 0 }; } }
  for (const k of Object.keys(W[0].V)) { const c = T.C.now(W[0].V[k]); if (c.bad || c.kind !== 'trip') continue;
    const a = T.T(W[0].V[k].arr) / 60 + c.s / 60 + back(c), m = T.run([Object.assign({}, W[0].V[k], { pick: null })].concat(W.slice(1).map((w) => w.V[k])), 'now'), b = m.min + back(m) - +CR; L.push([W[0].V[k].name, c.name, a, m.name || '없음', b]); }
  L.sort((x, y) => x[4] - x[2] - (y[4] - y[2])); console.log(`\n## ${name} — 들어온 순간 이웃 길을 권받은 마을 ${L.length}\n| 마을 | 바로 떠남 | 분 | 기다림 | 분 | 차이 |\n|---|---|---|---|---|---|`); for (const r of L) console.log(`| ${r[0]} | ${r[1]} | ${f1(r[2])} | ${r[3]} | ${f1(r[4])} | ${(r[4] - r[2]).toFixed(1)} |`);
  TH.forEach((h, i) => { for (const r of L) if (r[2] > h) { const d = r[4] - r[2]; tot[i][0]++; if (d < -0.5) tot[i][1]++; if (d > 0.5) tot[i][2]++; } }); }
console.log('\n## 네 철 — "총 분이 문턱을 넘으면 기다린다"\n| 문턱(분) | 기다린 마을 | 빨라짐 | 늦어짐 |\n|---|---|---|---|'); TH.forEach((h, i) => console.log(`| ${h} | ${tot[i].join(' | ')} |`));
