// @harness-only  T1874 표: off/on jsonl → 날 D 마다 slack 분포 · 바람 합 · 주거 · 침상 · 집 칸 · 사람 · 굶어 죽음 · 통나무
const fs = require('fs');
const L = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((x) => x.r);
const arms = { 끔: L(process.argv[2]), 켬: L(process.argv[3]) };
const days = (process.argv[4] || '20,40,60').split(',').map(Number);
const C = { n: 0, feN: 1, slack: 2, want: 3, housing: 4, beds: 5, cells: 6, fd: 7, wood: 8 };
console.log('| 날 | 팔 | 마을 | 사람 | slack 0.15 / 사이 / 0.5 / 1.0(마을 수) | slack 가운데 | 바람 합 | 주거 합 | 침상 합 | 집 칸 | 굶어 죽음 누계 | 통나무 곳간 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const d of days) for (const [a, rows] of Object.entries(arms)) {
  const x = rows.find((q) => q.d === d); if (!x) { console.log(`| ${d} | ${a} | (판이 못 닿음) |`); continue; }
  const R = Object.values(x.r); const S = (k) => R.reduce((s, r) => s + (+r[C[k]] || 0), 0);
  const sl = R.map((r) => r[C.slack]).filter((s) => s != null).sort((p, q) => p - q);
  const b = [sl.filter((s) => s === 0.15).length, sl.filter((s) => s > 0.15 && s < 1 && s !== 0.5).length, sl.filter((s) => s === 0.5).length, sl.filter((s) => s === 1).length];
  console.log(`| ${d} | ${a} | ${R.length} | ${S('n')} | ${b.join(' / ')} | ${sl.length ? sl[sl.length >> 1] : '-'} | ${S('want').toFixed(1)} | ${S('housing').toFixed(0)} | ${S('beds')} | ${S('cells')} | ${S('fd')} | ${S('wood').toFixed(0)} |`);
}
