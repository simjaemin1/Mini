'use strict';
// T2157 표 ㉯: node twov.js <H 켬> <obs 켬> <H 끔> <obs 끔> 마을 — 60날 마디(끝 날 머리 + 마디 안 합)
const [, , hA, oA, hB, oB, VN] = process.argv; const L = (f) => require(require('path').resolve(f));
const A = { H: L(hA), O: L(oA) }, B = { H: L(hB), O: L(oB) };
function blk(X, a, b) {
  let fmN = 0, food = 0, bare = 0, dep = 0, head = null;
  for (let d = a; d <= b; d++) { const r = (X.H.days[d] || {})[VN]; if (!r) continue; fmN += r.fmN; food += r.outByRes.food || 0; if (r.head) { head = r.head; bare += r.head.mix[3]; dep += r.head.deps; } }
  const C = X.O.cols, ob = (X.O.days[b] || {})[VN] || (X.O.days[b - 1] || {})[VN]; const N = ob ? ob[C.indexOf('N')] : null, fe = ob ? ob[C.indexOf('food')] : null, fd = ob ? ob[C.indexOf('fdTot')] : null;
  const h = head || {}; const c = h.counts || {};
  return `${N} · ${c.farmer} · ${c.mason} · ${((h.toolStock || {}).tool || 0).toFixed(0)} · ${h.deps} · ${dep ? (100 * bare / dep).toFixed(0) : '-'} % · ${fmN ? (food / fmN).toFixed(2) : '-'} · ${N ? (fe / N).toFixed(1) : '-'} · ${fd}`;
}
console.log(`### ${VN} (사람 · 농부 · 석공 · 곳간 도구 · 도구 쓰는 이 · 맨손 몫 · 농부 한 사람-날 food · 곳간 날치 · 굶어 죽음 누계)\n| 날 | 켬 | 끔 |\n|---|---|---|`);
for (let a = 1; a <= 400; a += 60) { const b = Math.min(399, a + 59); console.log(`| ${a} ~ ${b} | ${blk(A, a, b)} | ${blk(B, a, b)} |`); }
