'use strict';
// 덧 저울 켬 팔 ↔ 켬 (death-hook 줄) — node econ.js <d 켬> <d 저울 켬>
const L = (f) => JSON.parse(require('fs').readFileSync(f, 'utf8'));
const A = { on: L(process.argv[2]), ec: L(process.argv[3]) }, ix = (k) => A.on.cols.indexOf(k);
const TEN = ['어촌11', '어촌8', '광산6', '농촌22', '농촌4', '어촌13', '광산4', '농촌19', '어촌6', '농촌7'];
const last = (X) => Math.max(...Object.keys(X.days).filter((k) => /^\d+$/.test(k)).map(Number));
function S(X) { const d1 = last(X), r = X.days[d1]; let N = 0, fd = 0, nat = 0, dead = 0, war = 0; for (const v in r) { N += r[v][ix('N')]; fd += r[v][ix('fd')]; nat += r[v][ix('nat')]; dead += r[v][ix('dead')]; war += r[v][ix('war')]; }
  let low = 0, lj = 0, ljn = 0, empty = 0; for (let d = 300; d <= Math.min(399, d1); d++) { const q = X.days[d] || {}; for (const v in q) if (q[v][ix('fuelCov')] < 1) low++; }
  for (const v in r) if (r[v][ix('N')] === 0) empty++;
  for (let d = 300; d <= Math.min(399, d1); d++) { const q = X.days[d] || {}; for (const v of TEN) if (q[v]) { lj += q[v][ix('lumberjack')]; ljn++; } }
  return { d1, N, fd, nat, pop: dead - fd - nat, dead, war, low, empty, lj: lj / (ljn / TEN.length) }; }
const a = S(A.on), b = S(A.ec);
console.log('| | 켬(T2164) | 켬 + econ 나무꾼 저울 |\n|---|---|---|');
for (const [k, n] of [['d1', '관찰기 끝 날'], ['N', '사람'], ['fd', '굶어 죽음'], ['empty', '빈 마을'], ['nat', '늙어'], ['pop', '인구식 죽음'], ['dead', '모든 죽음(싸움 밖)'], ['war', '싸움 죽음'], ['low', '화덕 1 밑 마을-날(날 300 ~ 399)'], ['lj', '열 마을 나무꾼 합(날 300 ~ 399 평균)']]) console.log(`| ${n} | ${typeof a[k] === 'number' ? Math.round(a[k] * 10) / 10 : a[k]} | ${Math.round(b[k] * 10) / 10} |`);
