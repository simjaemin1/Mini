// T2017 표 — node an.js <obs json> [t04 json]
const o = require(process.argv[2]);
const T12 = ['광산3','광산6','광산7','농촌3','농촌9','농촌10','농촌14','농촌15','농촌18','농촌20','농촌21','농촌7'];
const pc = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '-';
const groups = { 'T1999 덫 열둘': (r, i) => T12.includes(r[1]), '그때 덫인 마을': null, '세계 전체': () => true };
// SET 행: [day, from, to, crisis, give, depRet, ret, alt, altDep, toWood, trap, days, fwd]
for (const [g, f] of Object.entries(groups)) {
  const S = o.SET.filter((r) => r[0] >= 36 && (f ? f(r) : r[10] === 1));
  const fl = S.filter((r) => r[3]); const fpos = fl.filter((r) => r[12] > 0); const d30 = fl.filter((r) => r[11] > 30);
  const p1b = fl.filter((r) => r[6] !== r[7]); const woodAlt = fl.filter((r) => r[8] === 'wood'); const woodAlt2 = fl.filter((r) => r[7] === 'wood');
  const woodNow = S.filter((r) => r[6] === 'wood'); const foodNow = fl.filter((r) => /^(food|rice|wheat|barley|millet|meat|fish|walnut|acorn)/.test(r[6] || ''));
  const altTop = {}; for (const r of fl) altTop[r[8]] = (altTop[r[8]] || 0) + 1; const retTop = {}; for (const r of fl) retTop[r[6]] = (retTop[r[6]] || 0) + 1;
  const top = (X) => Object.entries(X).sort((a, b) => b[1] - a[1]).slice(0, 5).map((e) => e.join(':')).join(' ');
  console.log(`[${g}] 정산 원정 ${S.length} · 깃발 ${fl.length}(${pc(fl.length, S.length)}) · 그중 앞날 곳간 > 0 ${fpos.length}(${pc(fpos.length, fl.length)}) · 곳간 30날 위 ${d30.length}(${pc(d30.length, fl.length)}) · P1b 가 짐을 바꿈 ${p1b.length}(${pc(p1b.length, fl.length)}) · 깃발 없었으면 나무(떠날 때부터) ${woodAlt.length}(${pc(woodAlt.length, fl.length)}) · (정산만) ${woodAlt2.length} · 실제 나무 ${woodNow.length}`);
  console.log(`    깃발 선 원정 실제 짐: ${top(retTop)}  |  깃발 없었으면: ${top(altTop)}`);
  const days = fl.map((r) => r[11]).filter((x) => x != null).sort((a, b) => a - b); if (days.length) console.log(`    깃발 선 원정의 곳간 날치 가운데 ${days[days.length >> 1].toFixed(1)} · 사분 ${days[days.length >> 2].toFixed(1)} ~ ${days[(3 * days.length) >> 2].toFixed(1)}`);
  const woodAltDest = fl.filter((r) => r[8] === 'wood').map((r) => r[9]).sort((a, b) => a - b); if (woodAltDest.length) console.log(`    나무였을 원정의 목적지 곳간 나무 가운데 ${woodAltDest[woodAltDest.length >> 1]}`);
}
// 떠날 때(DEP): [day, v, crisis, days, fwd, ema, H, trap, best, bestF, switched, give]
for (const [g, f] of [['T1999 덫 열둘', (r) => T12.includes(r[1])], ['그때 덫인 마을', (r) => r[7] === 1]]) {
  const D = o.DEP.filter((r) => r[0] >= 36 && f(r)); const fl = D.filter((r) => r[2]); const sw = fl.filter((r) => r[10]); const fpos = fl.filter((r) => r[4] > 0);
  console.log(`[떠날 때 · ${g}] 원정 고르기 ${D.length} · 깃발 ${fl.length}(${pc(fl.length, D.length)}) · 앞날 곳간 > 0 ${fpos.length}(${pc(fpos.length, fl.length)}) · 끌기가 목적지를 바꿈 ${sw.length}(${pc(sw.length, fl.length)})`);
}
// 덧
const tot = [0, 0, 0, 0]; for (const [t, X] of Object.entries(o.DAY)) { X.forEach((x, i) => tot[i] += x); console.log(`[덧] ${t} 마을-날 ${X[0]} · 깃발 ${pc(X[1], X[0])} · 그중 곳간 30날 위 ${pc(X[2], X[1])} · 앞날 곳간 > 0 ${pc(X[3], X[1])}`); }
console.log(`[덧] 세계 마을-날 ${tot[0]} · 깃발 ${pc(tot[1], tot[0])} · 그중 곳간 30날 위 ${pc(tot[2], tot[1])} · 앞날 곳간 > 0 ${pc(tot[3], tot[1])}`);
