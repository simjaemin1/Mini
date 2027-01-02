#!/usr/bin/env node
// T2493 — node stop93.js <이름>=<판 폴더> … : 되돌아선 자리와 오간 자리(큰 것부터) — 손님마다 · 움집 앞/뒤를 나눠 분
//   ① 굽는 사이 나섰다 돌아섬 = 「불에 … 걸어 두었습니다」 칸이 20걸음 넘게 보냈는데 못 닿고 바로 「받으러 가기」로 바뀜(나선 초 + 돌아온 초)
//   ② 길 끊김 = 먼 걸음(100걸음 넘음) 칸이 끼니 · 물 · 추위 칸으로 바뀜 — 그때 남은 걸음 · 다시 그 길로 돌아올 때까지 초
//   ③ 쉬어 가기 오감 = 쉼터 칸이 "바로 앞" ↔ "n걸음 옮기십시오"로 오간 번 · 초
//   ④ 끼니 하나의 꼴 = 구운 것을 받은 번 · 한 번에 오른 허기 가운데
'use strict';
const fs = require('fs'), M = (s) => (s / 60).toFixed(1), st = (g) => { const m = /모두 ([\d,]+)걸음/.exec(g) || /([\d,]+)걸음/.exec(g); return m ? +m[1].replace(',', '') : /바로 앞/.test(g) ? 1 : 0; };
console.log('| 판 | 마을 | ① 굽는 사이 나섰다 돌아섬: 번 · 분(움집 앞) | ② 먼 길이 끊긴 번 · 다시 잇기까지 분(움집 앞) | ③ 쉼터 앞 오감 번 · 분 | ④ 받기 번 · 한 번에 오른 허기 |\n|---|---|---|---|---|---|'); const cut = [];
for (const a of process.argv.slice(2)) { const [n, d] = a.split('='), G = JSON.parse(fs.readFileSync(d + '/run.json')).guests; for (const r of G) {
  const O = []; for (const s of r.segs.filter((x) => x.dur > 0)) { const l = O[O.length - 1]; if (l && l.item === s.item) { l.b = s.start + s.dur; l.to = st(s.guide) || l.to; l.n++; if (/바로 앞/.test(s.guide)) l.at++; if (/옮기십시오/.test(s.guide)) l.mv++; } else O.push({ item: s.item, a: s.start, b: s.start + s.dur, from: st(s.guide), to: st(s.guide), g: s.guide, n: 1, at: 0, mv: 0 }); }
  const hut = r.ms['움집'] == null ? 1e9 : r.ms['움집'], hu = (t) => { const k = r.sick.filter((x) => x[0] <= t && x[1]).pop(); return k ? k[1].hu : NaN; }; let c1 = 0, t1 = 0, h1 = 0, c2 = 0, t2 = 0, h2 = 0, c3 = 0, t3 = 0, rec = 0; const up = [];
  O.forEach((o, i) => { const p = O[i + 1]; if (/걸어 두었습니다/.test(o.g) && o.from > 20 && o.to > 8 && p && /받으러 가기/.test(p.item)) { const t = p.b - o.a; c1++; t1 += t; if (o.a < hut) h1 += t; }
    if (!/걸어 두었습니다|구울|배가 고픕|목이 마릅|드십시오/.test(o.g) && o.to > 60 && o.from > 100 && p && /배가 고픕|목이 마릅|몸이 춥|배를 더/.test(p.g)) { const q = O.slice(i + 1).find((x) => x.item === o.item), t = (q ? q.a : r._ps) - o.b; c2++; t2 += t; if (o.a < hut) h2 += t; cut.push([t, `${n} ${r.vname} ${M(o.b)}분 「${o.item}」 남은 ${o.to}걸음 · 허기 ${hu(o.b) | 0} → 「${p.item}」(${p.g.slice(0, 14)}) · ${q ? M(t) + '분 뒤 이음' : '끝까지 ' + M(t) + '분'}`]); }
    if (o.item === '쉬어 가기' && o.n > 6) { c3 += Math.min(o.at || o.n - o.mv, o.mv); t3 += o.b - o.a; }
    if (/ 받기$/.test(o.item)) rec++; if (o.item === '먹을 것 먹기') up.push(hu(o.b + 6) - hu(o.a)); });
  up.sort((x, y) => x - y); console.log(`| ${n} | ${r.vname} | ${c1} · ${M(t1)}(${M(h1)}) | ${c2} · ${M(t2)}(${M(h2)}) | ${c3} · ${M(t3)} | ${rec} · ${up.length ? up[up.length >> 1].toFixed(0) : '—'} |`); } }
console.log('\n먼 길이 끊긴 자리(긴 것부터)\n' + cut.sort((a, b) => b[0] - a[0]).slice(0, 20).map((x) => '- ' + x[1]).join('\n'));
