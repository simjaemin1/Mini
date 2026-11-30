'use strict';
// === scripts/t1522-season-table.js — T1522 귀 표: 겨울 · 먼 물 마을(농촌18 · 10 · 21) ===
//   읽는 것: $R/runs/sea-<팔>-<시드>.json(계측/T1522_2026-11-28/t1522-season.js) · $R/done.txt
//   쓰기: $OUTDIR/season-table.txt · season-table.json
//   쓰는 법: R=/home/user/t1522/season OUTDIR=계측/T1522_2026-11-28 node scripts/t1522-season-table.js
const fs = require('fs'), path = require('path');
const R = process.env.R || '/home/user/t1522/season', OUTDIR = process.env.OUTDIR || '계측/T1522_2026-11-28';
const SEED = +(process.env.SEED || 1020);
const ARMS = [['off', '끔'], ['fish', '어부'], ['wood', '나무꾼'], ['hunt', '사냥꾼']];
const FAR = ['농촌18', '농촌10', '농촌21'];
const rd = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
const f0 = (x) => (x == null ? '—' : Math.round(x).toLocaleString('en-US'));
const L = [], J = { seed: SEED, arms: {} };
L.push(`# T1522 귀 표 — 겨울 · 먼 물 마을 · 시드 ${SEED} · 400날 · 가상 시계 · 판 자 걸음(토막 4) · 틱 · 몸 먼저 켬`, '');
L.push('철(server/calendar seasonOf): 봄 0–91 · 여름 92–183 · 가을 184–274 · 겨울 275–364 · 봄 365–', '');
const sum = (a) => a.reduce((s, x) => s + (x || 0), 0);
const runs = {};
for (const [a] of ARMS) runs[a] = rd(path.join(R, 'runs', `sea-${a}-${SEED}.json`));
// ① 철마다
L.push('## ① 철마다 — 인구(철 끝날) · 그 철 굶어 죽음 · 마을 식량 하루치 가장 낮은 값(철 안) · 빈 마을(철 끝날)', '');
L.push('| 팔 | 철 | 끝날 | 인구 | 굶어 죽음(그 철) | 가장 낮은 마을 식량(하루치) · 그 마을 | 식량 하루치 중앙(철 끝날) | 빈 마을 |', '|---|---|---|---|---|---|---|---|');
const SEAS = [['봄', 1, 91], ['여름', 92, 183], ['가을', 184, 274], ['겨울', 275, 364], ['봄2', 365, 400]];
for (const [a, ko] of ARMS) {
  const r = runs[a]; J.arms[a] = { seasons: [], far: {} };
  if (!r || !r.days || !r.days.length) { L.push(`| ${ko} | — | — | — | — | — | — | — |`); continue; }
  const by = new Map(r.days.map((d) => [d.day, d]));
  const fdAt = (d) => { const x = by.get(d); return x ? sum(x.fd) : null; };
  for (const [sk, d0, d1] of SEAS) {
    const days = r.days.filter((d) => d.day >= d0 && d.day <= d1); if (!days.length) continue;
    const end = days[days.length - 1], prev = by.get(d0 - 1);
    const fd = sum(end.fd) - (prev ? sum(prev.fd) : 0);
    let lo = Infinity, loN = '—';
    for (const d of days) d.food.forEach((f, i) => { if (d.pop[i] > 0 && f != null && f < lo) { lo = f; loN = r.names[i]; } });
    const fs2 = end.food.filter((f, i) => end.pop[i] > 0).sort((x, y) => x - y), med = fs2.length ? fs2[fs2.length >> 1] : null;
    const empty = end.pop.filter((p) => p === 0).length;
    J.arms[a].seasons.push({ season: sk, endDay: end.day, pop: sum(end.pop), fd, lo: lo === Infinity ? null : lo, loName: loN, med, empty });
    L.push(`| ${ko} | ${sk} | ${end.day} | ${f0(sum(end.pop))} | ${f0(fd)} | ${lo === Infinity ? '—' : lo.toFixed(1)} · ${loN} | ${med == null ? '—' : med.toFixed(1)} | ${empty} |`);
  }
}
L.push('');
// ② 먼 물 마을
L.push(`## ② 먼 물 마을 — ${FAR.join(' · ')} · 사람(100 · 200 · 274 · 364 · 400날) · 식량 하루치(274 · 364) · 굶어 죽음 누계(400)`, '');
L.push('| 팔 | 마을 | 100 | 200 | 274(겨울 앞) | 364(겨울 끝) | 400 | 식량 274 | 식량 364 | 굶어 죽음 |', '|---|---|---|---|---|---|---|---|---|---|');
for (const [a, ko] of ARMS) {
  const r = runs[a]; if (!r || !r.days) continue;
  const by = new Map(r.days.map((d) => [d.day, d])), at = (d) => by.get(d) || r.days[r.days.length - 1];
  for (const n of FAR) {
    const i = r.names.indexOf(n); if (i < 0) { L.push(`| ${ko} | ${n} | (이름 없음) |||||||||`); continue; }
    const row = [100, 200, 274, 364, 400].map((d) => at(d).pop[i]);
    const fdv = at(400).fd[i];
    J.arms[a].far[n] = { pop: row, food274: at(274).food[i], food364: at(364).food[i], fd: fdv };
    L.push(`| ${ko} | ${n} | ${row.join(' | ')} | ${at(274).food[i]} | ${at(364).food[i]} | ${fdv} |`);
  }
}
L.push('');
// ③ 빈 마을 이름
L.push('## ③ 400날 빈 마을 이름', '');
for (const [a, ko] of ARMS) { const r = runs[a]; if (!r || !r.days) continue; const e = r.days[r.days.length - 1]; const nm = r.names.filter((n, i) => e.pop[i] === 0); J.arms[a].emptyNames = nm; L.push(`- ${ko}: ${nm.length ? nm.join(' · ') : '없음'}${r.err ? ` · 관찰기 오류 ${r.err.slice(0, 120)}` : ''}`); }
fs.writeFileSync(path.join(OUTDIR, 'season-table.txt'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTDIR, 'season-table.json'), JSON.stringify(J));
console.log(L.join('\n'));
