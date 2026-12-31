// [T2480] node tab80.js <판 폴더…> — 50 ms 넘은 틈(틱 머리 → 다음 틱 머리)마다 그 틈의 프로필 표본을 갈래로. V=1 이면 긴 틈 스물을 하나씩
'use strict';
const fs = require('fs'), path = require('path'), V = process.env.V === '1', LIM = +(process.env.LIM || 50);
for (const d of process.argv.slice(2)) {
  const K = JSON.parse(fs.readFileSync(d + '/tick80.json')), T = K.T, G = K.G, gaps = [];
  for (let i = 0; i + 1 < T.length; i++) gaps.push({ a: T[i][0], b: T[i + 1][0], e: T[i][1], ms: (T[i + 1][0] - T[i][0]) / 1e3, body: T[i][1] ? (T[i][1] - T[i][0]) / 1e3 : 0 });
  const q = (L, p) => { const s = L.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(1) : '-'; };
  console.log(`\n## ${path.basename(d)} — 틱 ${T.length} · CPU 초마다 ${(K.cpu / ((K.t1 - K.t0) / 1e6)).toFixed(0)} ms`);
  for (const [nm, lo, hi] of [['처음 30초', 0, 30e6], ['그 뒤', 30e6, 1e12]]) { const L = gaps.filter((g) => g.a - K.t0 >= lo && g.a - K.t0 < hi), min = (Math.min(hi, K.t1 - K.t0) - lo) / 6e7, n = L.filter((g) => g.ms > LIM).length, nb = L.filter((g) => g.body > LIM).length;
    console.log(`${nm}: 틈 99% ${q(L.map((g) => g.ms), .99)} · 최대 ${q(L.map((g) => g.ms), 1)} · ${LIM} 넘은 틈 ${n}(분마다 ${(n / min).toFixed(1)}) · 본문이 ${LIM} 넘은 틱 ${nb}(분마다 ${(nb / min).toFixed(1)}) · 본문 최대 ${q(L.map((g) => g.body), 1)}`); }
  if (!fs.existsSync(d + '/prof.json')) continue;
  const P = JSON.parse(fs.readFileSync(d + '/prof.json')), N = new Map(P.nodes.map((n) => [n.id, n])); for (const n of P.nodes) for (const c of n.children || []) N.get(c).up = n;
  const nm = (n) => { const c = n.callFrame, f = c.url.split('/').pop(); return (c.functionName || '(이름 없음)') + (f ? ` ${f}:${c.lineNumber + 1}` : ''); };
  for (const n of P.nodes) { const S = []; for (let m = n; m && m.callFrame.functionName !== '(root)'; m = m.up) S.push(nm(m)); n.S = S.reverse(); }
  let t = P.startTime; const B = P.samples.map((id, i) => { t += P.timeDeltas[i]; return t; });
  // 표본 i 는 앞 표본부터 제 때까지의 몫으로 셈
  let j = 0; const big = gaps.filter((g) => g.ms > LIM), sum = { a: {}, b: {} }; console.log(`표본 ${B.length} · 평균 간격 ${((t - P.startTime) / B.length / 1e3).toFixed(2)} ms`);
  for (const g of big) { while (j < B.length && B[j] < g.a) j++; g.by = {}; let k = j, p = g.a; for (; k < B.length && B[k] < g.b; k++) { const S = N.get(P.samples[k]).S, dt = (B[k] - p) / 1e3; p = B[k]; g.by[S.join(' > ')] = (g.by[S.join(' > ')] || 0) + dt; }
    const W = g.a - K.t0 < 30e6 ? sum.a : sum.b; for (const s in g.by) W[s] = (W[s] || 0) + g.by[s]; }
  const cut = (o, dep) => { const R = {}; for (const s in o) { const k = s.split(' > ').filter((x) => !/node:|timers:|events:|:\d+$/.test(x) || /\.js:\d+$/.test(x)).slice(0, dep).join(' > '); R[k] = (R[k] || 0) + o[s]; } return Object.entries(R).sort((a, b) => b[1] - a[1]); };
  for (const [w, o] of [['처음 30초', sum.a], ['그 뒤', sum.b]]) { const tot = Object.values(o).reduce((a, b) => a + b, 0); console.log(`\n### ${w} — 긴 틈 모두 ${tot.toFixed(0)} ms`); for (const [k, v] of cut(o, +(process.env.DEP || 2)).slice(0, +(process.env.TOP || 40))) console.log(`${(v / tot * 100).toFixed(1).padStart(5)}% ${v.toFixed(0).padStart(6)}  ${k.slice(0, 260)}`); }
  if (V) for (const g of big.filter((g) => g.a - K.t0 > 30e6).sort((a, b) => b.ms - a.ms).slice(0, 25)) { const gc = G.filter((x) => x[0] >= g.a && x[0] < g.b).reduce((a, x) => a + x[1], 0); console.log(`\n${((g.a - K.t0) / 1e6).toFixed(1)}초 틈 ${g.ms.toFixed(0)} 본문 ${g.body.toFixed(0)} 정리 ${gc.toFixed(0)}`); for (const [k, v] of cut(g.by, 4).slice(0, 5)) console.log(`   ${v.toFixed(0)} ${k.slice(0, 300)}`); }
}
