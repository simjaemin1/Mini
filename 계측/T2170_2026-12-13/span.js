'use strict';
// 여덟 마을 나무꾼 수 · 들어옴 · 나감 · 그 밖 순 빠짐 — 40날 마디 날 1 ~ 399 (끔 ↔ 켬) · node span.js <끔> <켬>
const L = (f) => JSON.parse(require('fs').readFileSync(f, 'utf8'));
const A = { off: L(process.argv[2]), on: L(process.argv[3]) }, ix = (k) => A.off.cols.indexOf(k);
const EIGHT = ['어촌11', '광산6', '농촌22', '어촌13', '광산4', '농촌19', '어촌6', '농촌7'];
function seg(X, a, b) { let i = 0, o = 0, lost = 0, ljEnd = 0, ljStart = 0, N = 0, Ndead = 0; const dest = {};
  for (const v of EIGHT) { let prev = null; for (let d = a - 1; d <= b; d++) { const r = (X.days[d] || {})[v]; if (!r) continue; const lj = r[ix('lumberjack')]; if (prev == null) { prev = lj; ljStart += lj; continue; }
      let ii = 0, oo = 0; for (const s of X.sw) if (s[1] === v && s[0] === d) { if (s[3] === 'lumberjack') ii++; if (s[2] === 'lumberjack') { oo++; dest[s[3]] = (dest[s[3]] || 0) + 1; } }
      i += ii; o += oo; lost += prev + ii - oo - lj; prev = lj; }
    ljEnd += prev; N += ((X.days[b] || {})[v] || [0])[0]; }
  return { ljStart, ljEnd, i, o, lost, N, dest }; }
console.log('| 날 | 나무꾼 처음 → 끝 | 들어옴 | 나감 | 그 밖 순 빠짐 | 여덟 마을 사람 끝 | 나간 곳 |\n|---|---|---|---|---|---|---|');
for (let a = 1; a < 400; a += 40) { const b = Math.min(399, a + 39); const x = seg(A.off, a, b), y = seg(A.on, a, b); const j = (o) => Object.entries(o).map(([k, n]) => k + ' ' + n).join(', ') || '-';
  console.log(`| ${a} ~ ${b} | ${x.ljStart} → ${x.ljEnd} ↔ ${y.ljStart} → ${y.ljEnd} | ${x.i} ↔ ${y.i} | ${x.o} ↔ ${y.o} | ${x.lost} ↔ ${y.lost} | ${x.N} ↔ ${y.N} | ${j(x.dest)} ↔ ${j(y.dest)} |`); }
