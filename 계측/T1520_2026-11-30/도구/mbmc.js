'use strict';
// T1520 그림 셈 — 편익 선(MB) · 비용 선(MC) 이 만나는 자리(제품 셈 `server/grudge.js` 를 그대로 부른다 · 사본 0)
//   node mbmc.js <바탕 JSON> <나갈 JSON>
//   바탕 = 판(SEED · ND)의 한 결단 줄(계측기 `prel` 표본): { gL, gH, vd, dk, H, W, w, r, nMax, N, s: [[x, pRel(r x)]…] }
//   그림 셋: ① 막힌 값(g_L) ② 거리(걸음 w) ③ 상대의 힘(벽 = 할 일 W · 주인이 곁 π) — 갈래마다 MB · 엇갈리는 x(자르기 전) · 한 번 치 T · 그날 x(자른 뒤)
process.env.T1447_PERSON_GRUDGE = '1'; process.env.T1520_PUNISH_FLOW = '1';
const path = require('path'), fs = require('fs');
const G = require(path.resolve(__dirname, '..', '..', '..', 'server', 'grudge.js'));
const B = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), OUT = process.argv[3];
const S = (B.s || [[0, 1]]).slice().sort((a, b) => a[0] - b[0]);
const pRel = (q) => {   // q = r · x(먹을 것 양) → 표본(x 축)을 r 로 옮겨 이은 꺾은 줄 · 밖은 끝값
  const x = B.r > 0 ? q / B.r : 0;
  if (x <= S[0][0]) return S[0][1];
  for (let i = 1; i < S.length; i++) if (x <= S[i][0]) { const [x0, y0] = S[i - 1], [x1, y1] = S[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
  return S[S.length - 1][1];
};
const base = { gL: B.gL, gH: B.gH || 0, vd: B.vd, dk: B.dk, H: B.H, W: B.W, w: B.w, r: B.r, pi: 0, nMax: B.nMax || 1, N: B.N, pRel, fund: 0 };
function one(o) {
  const X = G.t1520X(o), P = G.raidPlan({ F: X.F, W: o.W, w: o.w, r: o.r, pi: o.pi, H: o.H, nMax: o.nMax });
  const cross = X.MB > G.mcOf(0, o) ? G.solveX(X.MB, { r: o.r, N: o.N, pRel: o.pRel }, 0, o.N * (1 - 1e-9)) : 0;
  return { MB: X.MB, eps: X.eps, F: X.F, n: X.n, T: X.T, x: X.x, cross, go: X.go, food: X.food, mc0: G.mcOf(0, o), den: P.den };
}
const N = base.N, xs = [];
for (let i = 0; i <= 400; i++) xs.push(N * 0.995 * i / 400);
const mc = xs.map((x) => [x, G.mcOf(x, base)]);
const L0 = base.w;   // 바탕 걸음(사람-날)
const figs = {
  gL: [0.4499, 0.4505, 0.451, 0.452, 0.455, 0.46, 0.5].map((g) => Object.assign({ k: g, label: `g_L ${g}` }, one(Object.assign({}, base, { gL: g })))),
  dist: [0.25, 1, 4, 16, 64].map((m) => Object.assign({ k: m, label: B.cellsPerPD ? `걸음 ${Math.round(L0 * m * B.cellsPerPD)}칸` : `걸음 × ${m}`, w: L0 * m }, one(Object.assign({}, base, { w: L0 * m })))),
  opp: [['맨땅', 1, 0], ['벽(할 일 × 3)', 3, 0], ['벽(할 일 × 10)', 10, 0], ['주인이 곁(π = 1)', 1, 1]].map(([lab, wm, pi]) => Object.assign({ k: lab, label: lab, W: base.W * wm, pi }, one(Object.assign({}, base, { W: base.W * wm, pi })))),
};
//   선 앞뒤 — g_L 를 선 아래 0.0005 부터 위 0.0035 까지 촘촘히(400 걸음): 그날 x(자른 뒤) · 엇갈리는 x · MB
const fine = [];
for (let i = 0; i <= 400; i++) { const g = G.TH - 0.0005 + 0.004 * i / 400, f = one(Object.assign({}, base, { gL: g })); fine.push([+g.toFixed(6), f.x, f.cross, f.MB, f.T]); }
fs.writeFileSync(OUT, JSON.stringify({ base: Object.assign({}, base, { pRel: undefined, s: S }), mc, figs, fine, TH: G.TH }, null, 1));
console.log('ok', OUT, Object.fromEntries(Object.entries(figs).map(([k, a]) => [k, a.map((f) => [f.k, +f.MB.toFixed(3), +f.cross.toFixed(3), +f.T.toFixed(3), +f.x.toFixed(3)])])));
