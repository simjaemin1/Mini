'use strict';
// [T2447] `ear-run.js` 가 뜬 표 → 부탁이 선 마을마다 쉴 자리(쉼터)가 마을 목소리(260px) 밖인가 · 쉼터 → 한복판 걷는 길 — node tab47.js <json>
const j = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')), V = 260 / 32, A = j.out.filter((v) => v.ask), far = (p) => p && p.line > V;
console.log('| 마을 | 걸린 부탁 | 쉼터 선 초 | 쉼터 ↔ 한복판 곧게 · 걸어서 | 도착 자리 ↔ 한복판 곧게 · 걸어서 |\n|---|---|---|---|---|');
const f = (p) => (p ? `${p.line} · ${p.steps == null ? '없음' : p.steps}` : '없음');
for (const v of A) console.log(`| ${v.name} | ${v.ask.join(', ')} | ${v.shelterAt == null ? '-' : v.shelterAt} | ${f(v.shelter)} | ${f(v.arr)} |`);
const n = (g) => `마을 ${g.length} · 쉼터가 목소리 밖 ${g.filter((v) => far(v.shelter)).length} · 쉼터 없음 ${g.filter((v) => !v.shelter).length} · 쉼터에서 마을까지 걷는 길 있음 ${g.filter((v) => v.shelter && v.shelter.steps != null).length} · 도착에서 걷는 길 있음 ${g.filter((v) => v.arr && v.arr.steps != null).length}`;
console.log('\n' + n(A) + '\n온 마을: ' + n(j.out)); console.log('초 : 부탁 선 마을 : 쉼터 선 마을 — ' + j.tl.filter((t, i) => !i || t[1] !== j.tl[i - 1][1] || t[2] !== j.tl[i - 1][2]).map((t) => t.join(':')).join(' '));
