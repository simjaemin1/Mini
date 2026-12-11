// 떠날 때 나무를 막는 문 — node an2.js <obs2 json>
const o = require(process.argv[2]);
const T12 = ['광산3','광산6','광산7','농촌3','농촌9','농촌10','농촌14','농촌15','농촌18','농촌20','농촌21','농촌7'];
const pc = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '-';
for (const [g, f] of [['T1999 덫 열둘', (r) => T12.includes(r[1])], ['그때 덫인 마을', (r) => r[8] === 1], ['세계', () => true]]) {
  const R = o.RET.filter((r) => r[0] >= 36 && f(r) && Array.isArray(r[10]) && r[10][0] !== 'err');
  let A = 0, B = 0, low = 0, giv = 0, won = 0; const bs = [], bt = [], gap = [], bw = []; let b0 = 0, bres = 0;
  for (const r of R) { const [qa, qb, bS, bT, bW, ratio, win, wr] = r[10];
    if (r[6] === 'wood' || r[5] === 'wood') { won++; continue; }
    if (qa === null) { A++; continue; }
    if (qb === null) { B++; bs.push(bS); bt.push(bT); bw.push(bW); if (bW === 0) b0++; else if (bS <= 1) bres++; continue; }
    if (r[4] === 'wood') { giv++; continue; }
    low++; gap.push(wr / ratio); }
  const md = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
  console.log(`[${g}] 떠난 원정 ${R.length} · 나무를 받아 옴(고름) ${won}(${pc(won, R.length)}) · 받는 쪽 문(나무 넘침) ${A}(${pc(A, R.length)}) · 파는 쪽 문(곳간 − 비축 ≤ 사람 × 0.05 × 날) ${B}(${pc(B, R.length)}) · 나무를 내는 원정 ${giv} · 문은 지났으나 값 비가 다른 짐보다 낮음 ${low}(${pc(low, R.length)})`);
  if (bs.length) console.log(`    파는 쪽 문에 걸린 때: 곳간 나무 0 ${b0} · 곳간은 있으나 비축이 다 쥠(≤ 1) ${bres} · 나머지(문 밑) ${B - b0 - bres} · 곳간 가운데 ${md(bw)} · 곳간 − 비축 가운데 ${md(bs)} · 문 높이 가운데 ${md(bt)}`);
  if (gap.length) console.log(`    값 비에서 진 때: 이긴 짐 ÷ 나무 값 비 가운데 ${md(gap) && md(gap).toFixed(2)}`);
}
