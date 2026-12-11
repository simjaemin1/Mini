#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2031) 팔 폴더들의 dcrows/dc.json → 한 줄씩: PRAGMA · WAL · 일꾼 · 구간 ms
// 쓰는 법: node 계측/T2031_2026-12-09/arms-table.js <판 폴더…>
'use strict';
const fs = require('fs'), path = require('path');
const ms = (x) => (x / 1000).toFixed(0);
for (const dir of process.argv.slice(2)) {
  let D = null; try { D = JSON.parse(fs.readFileSync(path.join(dir, 'dcrows', 'dc.json'), 'utf8')); } catch (e) { console.log(`${path.basename(dir)}: dc.json 없음`); continue; }
  const M = D.marks, at = (t, from) => { for (let i = from || 0; i < M.length; i++) if (M[i][0] === t) return i; return -1; };
  const c = at('c'), d = c < 0 ? -1 : at('d', c), e = d < 0 ? -1 : at('e', d), f = e < 0 ? -1 : at('f', e);
  if (f < 0) { console.log(`${path.basename(dir)}: 저장 표지 없음`); continue; }
  const S = D.saves.find((s) => s.at >= M[e][1] && s.end <= M[f][1]);
  const up = S.row.reduce((s, r) => s + r[2], 0), mb = S.row.reduce((s, r) => s + r[1], 0) / 1e6;
  const P = S.pr || {};
  console.log(`${path.basename(dir).padEnd(7)} 행 직렬화 ${ms(M[d][1] - M[c][1])} · 메타 직렬화 ${ms(M[e][1] - M[d][1])} · DB 쓰기 ${ms(S.end - S.at)} (행 UPDATE ${ms(up)} = MB당 ${(up / 1000 / mb).toFixed(1)} · 메타 ${ms(S.meta)} · COMMIT ${ms(S.commit)}) · 합 ${ms(M[f][1] - M[c][1])} ms`);
  if (S.rep) console.log(`        저장 바로 뒤 같은 바이트 다시 쓰기(ROLLBACK · 행/메타 ms): ${S.rep.map((r) => `${r.tag} ${ms(r.rows)}/${ms(r.meta)}${r.copy != null ? ` (복사 ${ms(r.copy)})` : ''}`).join(' · ')}`);
  if (S.repErr) console.log(`        다시 쓰기 오류 ${S.repErr}`);
  console.log(`        PRAGMA ${JSON.stringify(P)} · WAL ${(S.wal0 / 1e6).toFixed(1)} → ${(S.wal1 / 1e6).toFixed(1)} MB · 일꾼 ${JSON.stringify(S.ck0)} → ${JSON.stringify(S.ck1 && { busy: S.ck1.busy, req: S.ck1.req, done: S.ck1.done, head: S.ck1.head })}`);
}
