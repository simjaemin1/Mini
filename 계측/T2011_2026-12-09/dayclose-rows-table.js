#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2011 덧) dayclose-rows.cjs 의 dc.json → 날 마감 원자 저장 한 번의 구간 표(직렬화 ↔ SQLite 쓰기 ↔ 양보)
// 쓰는 법: node 계측/T2011_2026-12-09/dayclose-rows-table.js <판 폴더>/dcrows/dc.json
'use strict';
const D = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const M = D.marks, at = (t, from) => { for (let i = from || 0; i < M.length; i++) if (M[i][0] === t) return i; return -1; };
let i = 0, n = 0;
while ((i = at('c', i)) >= 0) {
  const d = at('d', i), e = at('e', i), f = at('f', i); if (f < 0) break;
  const c0 = M[i][1], d0 = M[d][1], e0 = M[e][1], f0 = M[f][1], mb = (M[f + 1] && String(M[f + 1][0]).startsWith('mb:')) ? M[f + 1][0].split(':') : null;
  const S = D.saves.find((s) => s.at >= e0 && s.end <= f0) || null;
  const gapIn = (a, b) => D.gaps.filter(([x, y]) => y > a && x < b).map(([x, y]) => (Math.min(y, b) - Math.max(x, a)) / 1000);
  const ms = (x) => (x / 1000).toFixed(1);
  console.log(`== 저장 ${++n} · 행 ${S ? S.n : '?'} · 행 ${mb ? (+mb[2] / 1e6).toFixed(1) : '?'} MB · 메타 ${mb ? (+mb[1] / 1e6).toFixed(1) : '?'} MB`);
  console.log(`  ① 행 직렬화(c→d)   ${ms(d0 - c0)} ms`);
  console.log(`  ② 메타 직렬화(d→e) ${ms(e0 - d0)} ms`);
  console.log(`  ③ DB 쓰기(e→f)     ${ms(f0 - e0)} ms`);
  if (S) {
    const up = S.row.reduce((s, r) => s + r[2], 0), del = S.row.reduce((s, r) => s + r[3], 0);
    const top = S.row.slice().sort((a, b) => b[2] - a[2]).slice(0, 5).map((r) => `#${r[0]} ${(r[1] / 1e6).toFixed(2)} MB ${ms(r[2])} ms`).join(' · ');
    const perMB = S.row.map((r) => r[2] / 1000 / (r[1] / 1e6)).sort((a, b) => a - b);
    console.log(`     BEGIN ${ms(S.begin)} · 행 UPDATE 합 ${ms(up)}(${S.row.length}행 · MB당 가운데 ${perMB[perMB.length >> 1].toFixed(1)} ms) · 일지 지움 합 ${ms(del)} · 메타 upsert ${ms(S.meta)} · COMMIT ${ms(S.commit)} · 함수 밖(e→f − 안) ${ms((f0 - e0) - (S.end - S.at))}`);
    console.log(`     큰 행 다섯: ${top}`);
  }
  const g = gapIn(c0, f0);
  console.log(`  ④ 그동안 고리 시계 틈(60 ms 넘음) ${g.length}개 · 합 ${g.reduce((s, x) => s + x, 0).toFixed(0)} ms — 저장은 동기라 c→f 전체가 한 덩이 멈춤(양보 0)`);
  console.log(`  합(c→f) ${ms(f0 - c0)} ms`);
  i = f + 1;
}
if (!n) console.log('저장 표지 없음');
