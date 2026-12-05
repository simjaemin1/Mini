'use strict';
// (@regress 없음 — 러너 밖 · T1659 표 · 제품 무변)
// node 계측/T1659_2026-12-05/t1659-eat-table.js <runs 폴더> <표 .md> [팔,팔,…]
//   eat-<팔>-1020.json(lib-t1659-eat) → 마을마다 먹은 것(군별 열량 단위 누계) · 어부 수(끝 20날 평균 · 처음 20날 평균) · 인구 끝
//   마을 묶음: 어촌* · 그 밖 · 전체. 팔끼리 군별 차를 낸다(물고기가 준 만큼 무엇이 늘었나).
const fs = require('fs'), path = require('path');
const [DIR, OUT, ARMS0] = process.argv.slice(2);
const ARMS = (ARMS0 || 'off,e,r').split(',');
const J = {}; for (const a of ARMS) J[a] = JSON.parse(fs.readFileSync(path.join(DIR, `eat-${a}-1020.json`), 'utf8'));
const mean = (xs) => { const v = xs.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0; };
const groups = new Set(); for (const a of ARMS) for (const k in J[a].vil) for (const g in J[a].vil[k].eat) groups.add(g);
const G = [...groups].sort();
function agg(a, pick) {
  const o = { eat: {}, f0: 0, f1: 0, pop: 0, n: 0 };
  for (const [name, V] of Object.entries(J[a].vil)) {
    if (!pick(name)) continue; o.n++;
    for (const g in V.eat) o.eat[g] = (o.eat[g] || 0) + V.eat[g];
    const d = V.fisher.length; o.f0 += mean(V.fisher.slice(1, 21)); o.f1 += mean(V.fisher.slice(Math.max(0, d - 20)));
    o.pop += V.pop[V.pop.length - 1] || 0;
  }
  return o;
}
const L = ['# T1659 표 ② — 먹은 것(군별 · 열량 단위 누계 200날) · 어부 수', '', `판 ${ARMS.join(' · ')} · 시드 1020 · 원자료 eat-<팔>-1020.json(lib-t1659-eat)`, ''];
for (const [title, pick] of [['어촌(이름 어촌*)', (n) => n.startsWith('어촌')], ['그 밖 마을', (n) => !n.startsWith('어촌')], ['전체', () => true]]) {
  const A = {}; for (const a of ARMS) A[a] = agg(a, pick);
  L.push(`## ${title} — 마을 ${A[ARMS[0]].n}`, '', `| 군 | ${ARMS.join(' | ')} | ${ARMS.slice(1).map((a) => a + ' − ' + ARMS[0]).join(' | ')} |`, `|---|${ARMS.map(() => '---:').join('|')}|${ARMS.slice(1).map(() => '---:').join('|')}|`);
  for (const g of G) L.push(`| ${g} | ${ARMS.map((a) => (A[a].eat[g] || 0).toFixed(0)).join(' | ')} | ${ARMS.slice(1).map((a) => ((A[a].eat[g] || 0) - (A[ARMS[0]].eat[g] || 0)).toFixed(0)).join(' | ')} |`);
  const tot = (a) => Object.values(A[a].eat).reduce((s, x) => s + x, 0);
  L.push(`| **합** | ${ARMS.map((a) => tot(a).toFixed(0)).join(' | ')} | ${ARMS.slice(1).map((a) => (tot(a) - tot(ARMS[0])).toFixed(0)).join(' | ')} |`);
  L.push(`| 어부 수(처음 20날 평균 → 끝 20날 평균) | ${ARMS.map((a) => A[a].f0.toFixed(1) + ' → ' + A[a].f1.toFixed(1)).join(' | ')} | |`);
  L.push(`| 인구 끝 | ${ARMS.map((a) => A[a].pop).join(' | ')} | |`, '');
}
// 어촌별 한 줄: 물고기 · 곡물류 · 어부 끝 · 인구 끝
L.push('## 어촌별 — 물고기 먹은 양 · 어부 수 끝 20날 · 인구 끝', '', `| 마을 | ${ARMS.map((a) => a + ' 물고기 · 어부 · 인구').join(' | ')} |`, `|---|${ARMS.map(() => '---').join('|')}|`);
const names = Object.keys(J[ARMS[0]].vil).filter((n) => n.startsWith('어촌')).sort((x, y) => (+x.slice(2)) - (+y.slice(2)));
for (const n of names) L.push(`| ${n} | ${ARMS.map((a) => { const V = J[a].vil[n]; if (!V) return '—'; const d = V.fisher.length; return `${(V.eat.fish || 0).toFixed(0)} · ${mean(V.fisher.slice(Math.max(0, d - 20))).toFixed(1)} · ${V.pop[V.pop.length - 1] || 0}`; }).join(' | ')} |`);
fs.writeFileSync(OUT, L.join('\n') + '\n');
console.log('wrote ' + OUT);
