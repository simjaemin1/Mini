#!/usr/bin/env node
// T2464 — 손님 판에서 찌를 보며 기다린 분: 던짐(casts 의 초) ↔ 입질(fish.bites 의 때). 두 시계의 차는 짝이 가장 많이 맞는 값으로 맞춘다(±2초).  node waits.js <이름>=<판 폴더> …
const fs = require('fs'); console.log('| 판 | 던짐 · 입질 | 기다린 분 | 가운데 초 | 가장 긴 초 | 1분 넘는 기다림 | 가장 찬 할(쪽지) | 큰 물고기(1 kg 위)에 기다린 분(묾) |\n|---|---|---|---|---|---|---|---|');
for (const a of process.argv.slice(2)) { const [n, d] = a.split('='), r = JSON.parse(fs.readFileSync(d + '/run.json')).guests[0], C = r.casts.filter((c) => !/일찍/.test(c[1])), B = r.fish.bites;
  // 판틀은 찌를 45초씩 끊어 본다('idle' = 같은 찌를 더 봄) ⇒ 앞 입질 뒤 첫 줄이 그 찌의 던짐이다
  let t0 = 0; const G = (t) => B.map((b, i) => { const at = b.at / 1000 - t, pr = i ? B[i - 1].at / 1000 - t : -1, c = C.find((q) => q[0] > pr - 0.6 && q[0] <= at); return c ? at - c[0] : null; });
  const D = []; for (const b of B) for (const c of C) D.push(b.at / 1000 - c[0]); D.sort((x, y) => x - y); let best = -1; for (const d of D) for (const w of [1.2, 3]) { const g = G(d - w), k = g.filter((x) => x != null && x >= 1).length - g.filter((x) => x == null || x < 1).length - g.reduce((x, y) => x + (y || 0), 0) / 1e5; if (k > best) { best = k; t0 = d - w; } }
  const W0 = G(t0), W = W0.filter((x) => x != null), s = W.slice().sort((x, y) => x - y);
  const S = r.notices.map((x) => +(/하루치의 (\d)할쯤/.exec(x[1]) || [0, 0])[1]); console.log(`| ${n} | ${r.fish.casts} · ${W.length} | ${(W.reduce((x, y) => x + y, 0) / 60).toFixed(1)} | ${s[s.length >> 1].toFixed(0)} | ${s[s.length - 1].toFixed(0)} | ${W.filter((w) => w > 60).length} | ${Math.max(...S)} | ${(W0.reduce((x, y, i) => x + (B[i].win < 400 ? y || 0 : 0), 0) / 60).toFixed(1)}(${B.filter((b) => b.win < 400).length}) |`); }
