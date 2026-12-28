'use strict';
// T2441 — 새로 구운 정본을 앞 정본과 견줌: node canon.js <앞.json> <뒤.json…>  날 지문 · 마을 칸 지문 · 여덟 수(다른 것만)
const J = (f) => JSON.parse(require('fs').readFileSync(f, 'utf8')), A = J(process.argv[2]).byseed, S = JSON.stringify;
for (const f of process.argv.slice(3)) for (const [s, b] of Object.entries(J(f).byseed)) { const a = A[s], sd = (x) => x.side.days || x.side.d || [], same = (x, y) => x.filter((r, i) => S(r) === S(y[i])).length;
  const d = Object.keys(a.eight).filter((k) => a.eight[k] !== b.eight[k]); const rest = Object.keys(a).filter((k) => !['eight', 'days', 'side', 'runHash', 'sec', 'wall'].includes(k) && S(a[k]) !== S(b[k]));
  console.log(`시드 ${s}: 날 지문 ${same(a.days, b.days)}/${a.days.length} · 마을 칸 지문 ${same(sd(a), sd(b))}/${sd(a).length} · 사람 ${b.eight.pop} · 다른 수 ${d.map((k) => `${k} ${a.eight[k]} → ${b.eight[k]}`).join(' · ') || '없음'} · 그 밖 다른 칸 ${rest.join(',') || '없음'} · 판 지문 ${a.runHash === b.runHash ? '같음' : '다름'}`); }
