// T2421 — 손님 60분 판 표(판 기록만 읽음): 터 재료를 버린 횟수 · 가입 · 집터 · 움집 · 최대 짐 · 느린 걸음 분 · 가장 낮은 허기 · 쓰러짐 · 「터에 쓸 … 모으기」에 쓴 분
//   node guesttab.js 이름=<run.json> …      (--loop 를 붙이면 버린 때마다 한 줄: 분 · 칸 글 · 허기 · 짐 앞 → 뒤)
'use strict';
const fs = require('fs'), args = process.argv.slice(2).filter((a) => a !== '--loop'), LOOP = process.argv.includes('--loop'), m1 = (s) => (s == null ? '없음' : (s / 60).toFixed(1));
const rows = args.map((a) => {
  const i = a.indexOf('='), g = JSON.parse(fs.readFileSync(a.slice(i + 1))).guests[0], S = g.sick.filter((r) => r[1] && r[1].kg != null), segs = g.segs.slice().sort((x, y) => x.start - y.start);
  let max = 0, half = 0, slow = 0, hu = 101; S.forEach(([t, s], k) => { const d = Math.min(30, (k + 1 < S.length ? S[k + 1][0] : 3600) - t); max = Math.max(max, s.kg); if (s.mv < 0.5) half += d; if (s.mv < 0.8) slow += d; if (s.hu != null) hu = Math.min(hu, s.hu); });
  const drops = []; for (const x of g.acts) for (const y of x.acts) { const q = /^단추 (나무|돌) (\d+)개 내려놓기/.exec(y); if (q) { const sg = segs.filter((z) => z.start <= x.sec + 2).pop() || {}, b = S.filter((r) => r[0] <= x.sec).pop(), af = S.find((r) => r[0] > x.sec + 5); drops.push({ sec: x.sec, it: q[1], n: +q[2], hu: b && Math.round(b[1].hu), kg0: b && b[1].kg, kg1: af && af[1].kg, seg: sg.item }); } }
  let gather = 0; segs.forEach((z, k) => { if (/^터에 쓸/.test(z.item)) gather += (k + 1 < segs.length ? segs[k + 1].start : 3600) - z.start; });
  // 버림 한 번 = 나무를 내려놓은 뒤 처음 나온 터 재료 칸이 "지금 나무 k개"(k < 12)라고 말함 — 터 값 밑으로 버렸다
  let n = 0; for (const d of drops) { if (d.it !== '나무') continue; const z = segs.find((q) => q.start > d.sec && /지금 나무 \d+개/.test(q.guide || '')); if (!z ? d.n >= 12 : +/지금 나무 (\d+)개/.exec(z.guide)[1] < 12) { n++; d.bad = true; } }
  if (LOOP) { console.log(`\n### ${a.slice(0, i)}\n\n| 분 | 내려놓은 것 | 허기 | 짐 앞 → 뒤 kg | 그때 칸 |\n|---|---|---|---|---|`); drops.forEach((d) => console.log(`| ${m1(d.sec)} | ${d.it} ${d.n}${d.bad ? ' ★' : ''} | ${d.hu} | ${d.kg0} → ${d.kg1} | ${d.seg} |`)); }
  return [a.slice(0, i), n, m1(g.ms['부탁 채움']), m1(g.ms['가입']), m1(g.ms['집터']), m1(g.ms['움집']), max, m1(half), m1(slow), m1(gather), Math.round(hu), g.downs];
});
console.log(`\n| 판 | 터 재료를 버린 횟수 | 첫 부탁 | 가입 | 집터 | 움집 | 최대 짐 | 0.5배 밑 분 | 0.8배 밑 분 | 터 재료 모으기 분 | 가장 낮은 허기 | 쓰러짐 |\n|${'---|'.repeat(12)}`);
rows.forEach((r) => console.log(`| ${r.join(' | ')} |`));
