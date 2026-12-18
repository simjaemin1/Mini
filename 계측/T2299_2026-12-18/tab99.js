// T2299 표 — node tab99.js <keep 폴더> [끝날=339] > 표.md
//   사 온 나무 = dep 줄 가운데 res wood · 안 판 짐(unsold) · 빈손(abandoned) 아님 = `_homeDepositV2` 의 woodImported 셈과 같은 줄.
//   큰 짐 = 한 번에 100 넘게. "한두 번 큰 짐으로 갈림" = 끔 − 켬 누계 틈 가운데 두 판 큰 짐 둘씩의 차가 60 % 넘게 메움.
const L = require('./ld.js'), path = require('path'), fs = require('fs');
const K = process.argv[2], END = +(process.argv[3] || 339);
const SEEDS = ['1020', '7', '42'];
const LOST = '1020 농촌22 · 1020 광산4 · 7 농촌22 · 7 어촌8 · 1020 농촌17 · 1020 어촌11 · 42 광산7 · 7 어촌6 · 1020 어촌13 · 42 어촌16 · 42 농촌3 · 7 광산7 · 1020 농촌19 · 42 농촌5 · 1020 농촌14 · 42 농촌22 · 42 광산2 · 1020 어촌6 · 42 농촌1 · 7 농촌17 · 1020 임업3 · 1020 광산7 · 42 어촌8 · 1020 임업1 · 7 농촌2 · 7 광산2 · 7 어촌4'.split(' · ').map((x) => x.split(' '));
const W = {};
for (const s of SEEDS) for (const a of ['off', 'on']) {
  const d = path.join(K, a + '-' + s); if (!fs.existsSync(d)) continue;
  const R = L.dep(d), O = L.obs(d); const ci = O.cols.indexOf('N');
  const by = {};
  for (const x of R.dep) { if (x[4] !== 'wood' || x[7] || x[8] || x[0] > END) continue; (by[x[2]] = by[x[2]] || []).push([x[0], x[5], x[3]]); }
  const N = (vn, d0, d1) => { let m = Infinity; for (let d = d0; d <= d1; d++) { const r = O.days[d]; if (r && r[vn]) m = Math.min(m, r[vn][ci]); } return m === Infinity ? null : m; };
  W[s + a] = { by, N, O, ci, R };
}
const r0 = (x) => Math.round(x);
const sum = (l) => (l || []).reduce((t, x) => t + x[1], 0);
const top = (l, k) => (l || []).map((x) => x[1]).sort((p, q) => q - p).slice(0, k).reduce((t, x) => t + x, 0);
const big = (l) => (l || []).filter((x) => x[1] >= 100);
const out = [];
out.push(`# T2299 표 — 사 온 나무(날 ${END} 까지) · 큰 짐(한 번 100 넘게)\n`);
out.push('## 세계 합(시드 · 끔 ↔ 켬)\n| 시드 | 사 온 나무 합 | 큰 짐 수 | 큰 짐 합 | 큰 짐 밖 합 |\n|---|---|---|---|---|');
for (const s of SEEDS) { const o = W[s + 'off'], n = W[s + 'on']; if (!o || !n) continue;
  const f = (w) => { let t = 0, b = 0, bs = 0; for (const l of Object.values(w.by)) { t += sum(l); for (const x of big(l)) { b++; bs += x[1]; } } return [t, b, bs]; };
  const A = f(o), B = f(n); out.push(`| ${s} | ${r0(A[0])} ↔ ${r0(B[0])} | ${A[1]} ↔ ${B[1]} | ${r0(A[2])} ↔ ${r0(B[2])} | ${r0(A[0] - A[2])} ↔ ${r0(B[0] - B[2])} |`); }
out.push('\n## 켬에서 5 % 넘게 준 27 마을 — 누계 틈은 큰 짐 한두 번인가\n| 마을 | 누계 끔 ↔ 켬 | 틈 | 큰 짐 둘씩(끔 ↔ 켬) | 둘씩 차 ÷ 틈 | 큰 짐(끔: 날 양 · 판 곳) | 큰 짐(켬) | 가름 | 겨울 사람 최저(날 300 ~ ' + END + ') 끔 ↔ 켬 |\n|---|---|---|---|---|---|---|---|---|');
const cls = { one: 0, even: 0, none: 0 };
for (const [s, vn] of LOST) { const o = W[s + 'off'], n = W[s + 'on']; if (!o || !n) continue;
  const A = sum(o.by[vn]), B = sum(n.by[vn]), G = A - B, T2 = top(o.by[vn], 2) - top(n.by[vn], 2);
  const fr = G > 0 ? T2 / G : null; let c;
  if (G <= 0) { c = '틈 없음(켬이 더)'; cls.none++; } else if (fr >= 0.6) { c = '한두 번 큰 짐'; cls.one++; } else { c = '고르게 덜'; cls.even++; }
  const bl = (l) => big(l).map((x) => `${x[0]} ${r0(x[1])} ${x[2]}`).join(' · ') || '—';
  out.push(`| ${s} ${vn} | ${r0(A)} ↔ ${r0(B)} | ${r0(G)} | ${r0(top(o.by[vn], 2))} ↔ ${r0(top(n.by[vn], 2))} | ${fr == null ? '—' : Math.round(fr * 100) + ' %'} | ${bl(o.by[vn])} | ${bl(n.by[vn])} | ${c} | ${o.N(vn, 300, END)} ↔ ${n.N(vn, 300, END)} |`); }
out.push(`\n가름 셈: 한두 번 큰 짐 ${cls.one} · 고르게 덜 ${cls.even} · 틈 없음 ${cls.none}\n`);
out.push('## 끔 세 시드 — 같은 마을이 시드만 바꿔도 얼마나 흔들리나(27 마을 이름 · 끔만)\n| 마을 | 사 온 나무 누계 1020 · 7 · 42 | 큰 짐 수 1020 · 7 · 42 | 겨울 사람 최저 1020 · 7 · 42 | 켬 누계 1020 · 7 · 42 | 켬 겨울 사람 1020 · 7 · 42 |\n|---|---|---|---|---|---|');
const names = [...new Set(LOST.map((x) => x[1]))].sort();
for (const vn of names) { const g = (a, f) => SEEDS.map((s) => W[s + a] ? f(W[s + a]) : '?').join(' · ');
  out.push(`| ${vn} | ${g('off', (w) => r0(sum(w.by[vn])))} | ${g('off', (w) => big(w.by[vn]).length)} | ${g('off', (w) => w.N(vn, 300, END))} | ${g('on', (w) => r0(sum(w.by[vn])))} | ${g('on', (w) => w.N(vn, 300, END))} |`); }
console.log(out.join('\n'));
