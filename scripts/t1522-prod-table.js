'use strict';
// === scripts/t1522-prod-table.js — T1522 본판 생산 표: 직업 품목 400날 생산(시드 평균) · 끔 대비 ===
//   읽는 것: $R/runs/funnel-<팔>-<시드>.json 의 prod.sum(scripts/lib-act-funnel.js) · 쓰기: $OUTDIR/prod-table.txt · prod-table.json
//   쓰는 법: R=/home/user/t1522/main OUTDIR=계측/T1522_2026-11-28 node scripts/t1522-prod-table.js
const fs = require('fs'), path = require('path');
const R = process.env.R || '/home/user/t1522/main', OUTDIR = process.env.OUTDIR || '계측/T1522_2026-11-28';
const SEEDS = [1020, 7, 42];
const ARMS = [['off', '끔'], ['farm', '농부'], ['fish', '어부'], ['wood', '나무꾼'], ['forage', '채집'], ['hunt', '사냥꾼'], ['all5', '다섯 다']];
const KEYS = [['wheat', '밀'], ['food', '식량(일반)'], ['fish', '물고기'], ['wood', '나무'], ['meat', '고기']];
const rd = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const avg = {}, J = {};
for (const [a] of ARMS) {
  const s = {}; let n = 0;
  for (const sd of SEEDS) { const r = rd(path.join(R, 'runs', `funnel-${a}-${sd}.json`)); if (!r || !r.prod || !r.prod.sum) continue; n++; for (const [k] of KEYS) s[k] = (s[k] || 0) + (+r.prod.sum[k] || 0); }
  for (const [k] of KEYS) s[k] = n ? s[k] / n : null; avg[a] = s; J[a] = { n, avg: s };
}
const f = (x) => (x == null ? '—' : Math.round(x).toLocaleString('en-US'));
const L = ['# T1522 본판 생산 — 400날 · 시드 1020 · 7 · 42 평균 · 괄호 = 끔 팔 대비', '', `| 팔 | ${KEYS.map((k) => k[1]).join(' | ')} |`, `|---|${KEYS.map(() => '---').join('|')}|`];
for (const [a, ko] of ARMS) L.push(`| ${ko} | ${KEYS.map(([k]) => { const v = avg[a][k], o = avg.off[k]; return `${f(v)}${a !== 'off' && o ? ` (${(v / o * 100).toFixed(0)} %)` : ''}`; }).join(' | ')} |`);
L.push('', '- prod.sum = 마을 econ 이 그 판에서 만든 품목 합(몸 다리 · 일괄 다 포함). 시드 수: ' + ARMS.map(([a, ko]) => `${ko} ${J[a].n}`).join(' · '));
fs.writeFileSync(path.join(OUTDIR, 'prod-table.txt'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTDIR, 'prod-table.json'), JSON.stringify(J));
console.log(L.join('\n'));
