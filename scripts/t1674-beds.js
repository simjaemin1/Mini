// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1674 할 일 3) 세 판의 출생이 막힌 줄(식량 · 지은 침상)과 가 판 갈래별 침상 · 사람 궤적
// 쓰는 법: node scripts/t1674-beds.js <recon JSON(t1674-recon.js)> off=<폴더> t1652=<폴더> ga=<폴더> > 표.txt
//   막힘: 그날 R(N+1) = 곳간/H + 거둠 + 들여옴 과 침상 가운데 먼저 N+1 에 닿은 쪽(켬 출생 = clip(min(R, 침상) − (N + 1)) · 끔도 같은 자로 본다)
'use strict';
const z = require('zlib'), fs = require('fs');
const [RF, ...specs] = process.argv.slice(2);
const R = JSON.parse(fs.readFileSync(RF, 'utf8'));
const runs = specs.map((s) => s.split('='));
const W = [0, 100, 200, 300, 401];
const load = (D) => { const J = JSON.parse(z.gunzipSync(fs.readFileSync(D + '/probe.json.gz'))); J.ci = Object.fromEntries(J.cols.map((c, i) => [c, i])); return J; };
const Js = runs.map(([t, D]) => [t, load(D)]);
console.log('## 출생을 막은 줄(마을-날 수) · 창마다');
for (const [t, J] of Js) {
  const ci = J.ci, S = W.slice(0, 4).map(() => ({ born: 0, vd: 0, food: 0, bed: 0, open: 0, N: 0, beds: 0 }));
  for (const r of J.rows) {
    const g = (k) => r[ci[k]], d = g('d'), w = W.findIndex((x, i) => d >= x && d < W[i + 1]), s = S[w];
    const N = g('N') || 0, H = Math.max(1, g('nd') || 1), Rf = (g('fe') || 0) / H + Math.max(0, g('prod') || 0) + Math.max(0, g('imp') || 0);
    const beds = g('mapBeds') != null ? g('mapBeds') : (g('housing') || Infinity);
    s.born += g('born') || 0; s.vd++; s.N += N; s.beds += beds;
    const fh = Rf - (N + 1), bh = beds - (N + 1);
    if (fh <= 0 && fh <= bh) s.food++; else if (bh <= 0) s.bed++; else s.open++;
  }
  console.log(t + ' ' + S.map((s, i) => `${W[i]}~${W[i + 1] - 1}날: 출생 ${s.born} · 식량 막힘 ${s.food} · 침상 막힘 ${s.bed} · 열림 ${s.open} · 평균 사람 ${(s.N / s.vd).toFixed(1)} · 평균 침상 ${(s.beds / s.vd).toFixed(1)}`).join('\n   '));
}
console.log('\n## 가 판 갈래(t1674-recon) 마을의 지은 침상 / 사람 — 20날마다 140 ~ 340날');
for (const [c, o] of Object.entries(R.cls.ga)) {
  const S = new Set(o.names);
  for (const [t, J] of Js) {
    const ci = J.ci, A = {};
    for (const r of J.rows) { if (!S.has(J.names[r[ci.v]])) continue; const d = r[ci.d]; if (d % 20 || d < 140 || d > 340) continue; A[d] = A[d] || [0, 0]; A[d][0] += r[ci.mapBeds] || 0; A[d][1] += r[ci.N] || 0; }
    console.log(`${c}(${o.n}) ${t}: ` + Object.entries(A).map(([d, a]) => `${d} ${Math.round(a[0])}/${a[1]}`).join(' · '));
  }
}
