// (@regress 없음 — 계측 · T1652 할 일 1 · 제품 무접촉 · 새 판 없이 T1641 켬 판 원자료 위에서 식만 대 본다)
// === scripts/t1652-table.js — 마을 × 날 줄(`t1641-probe.cjs`)을 다시 읽어 떠날 수를 네 식으로 셈 ===
//   지금(첫 판 고침 머리 · 쌓기 · 흐름 = EMA × 일손 비 · 받는 곳 = 들은 줄 + 모든 걸음) ↔ 가(안 쌓음) ↔ 가 + 나(일 배정 P(n)) ↔ 가 + 나 + 다(내가 보낸 사람만)
//   열린 고리 — 세계는 원자료 그대로 흐르고 식만 그날 줄에 댄다(셈 떠남이 세계를 안 바꾼다). 빚 0 · 늦음 = 걸음 날(원자료에 빚 · 소문 장부가 없다) · 침상 오름 bR 0.
//   쓰는 법: node scripts/t1652-table.js <이름=probe.json.gz> … > 표.json
'use strict';
const fs = require('fs'), zlib = require('zlib');
const E = require('../sim/economy-sim.js');
const U = E.DAILY_FOOD_CONSUMPTION || 1, D = typeof E.t1197DieDays === 'function' ? E.t1197DieDays() : 14, PACK = 25 / 0.7, EMA = 0.05;
function run(file) {
  const J = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));
  const ci = {}; J.cols.forEach((c, i) => { ci[c] = i; });
  const g = (r, c) => r[ci[c]];
  const byV = new Map(), days = new Map();
  for (const r of J.rows) { const v = g(r, 'v'), d = g(r, 'd'); if (!byV.has(v)) byV.set(v, []); byV.get(v).push(r); if (!days.has(d)) days.set(d, []); days.get(d).push(r); }
  const heard = (v, td) => { const L = byV.get(v); if (!L) return null; let lo = 0, hi = L.length - 1, ans = null; while (lo <= hi) { const m = (lo + hi) >> 1; if (g(L[m], 'd') <= td) { ans = L[m]; lo = m + 1; } else hi = m - 1; } return ans; };
  const mats = J.mats.map((m) => ({ d: m.d, idx: new Map(m.names.map((n, i) => [n, i])), t: m.t }));
  const matAt = (d) => { let b = mats[0]; for (const m of mats) if (m.d <= d) b = m; return b; };
  const V = ['cur', 'A', 'AB', 'ABC'];
  const st = {}; for (const k of V) st[k] = { acc: new Map(), inL: new Map(), sent: new Map(), out: new Map() };
  const ema = new Map();   // 지금 식의 P · W EMA
  const z = () => ({ out: 0, outNF: 0, outH30: 0, outFree: 0, big: 0, bigNF: 0, bigNFbed: 0, bornOut: 0 }); const res = { raw: z() }; for (const k of V) res[k] = z();
  const perV = new Map();
  const dayList = [...days.keys()].sort((a, b) => a - b);
  const rowOf = (r) => ({ N: g(r, 'N'), F: g(r, 'fe'), Imp: Math.max(0, g(r, 'imp') || 0), cntF: g(r, 'cntF') || 0, capF: g(r, 'capF') || 0, beds: g(r, 'mapBeds') != null ? g(r, 'mapBeds') : g(r, 'housing'), bR: 0 });
  for (const d of dayList) {
    const today = days.get(d);
    // 지금 식의 흐름(EMA × 일손 비) — 그날 줄
    const Pcur = new Map();
    for (const r of today) { const v = g(r, 'v'), p = Math.max(0, g(r, 'prod') || 0), c = g(r, 'cntF') || 0; const e = ema.get(v) || { P: p, W: c }; if (ema.has(v)) { e.P = (1 - EMA) * e.P + EMA * p; e.W = (1 - EMA) * e.W + EMA * c; } ema.set(v, e); Pcur.set(v, e.W > 1e-9 ? e.P * c / e.W : e.P); }
    const mat = matAt(d);
    for (const r of today) {
      const v = g(r, 'v'), N = g(r, 'N'); if (!(N > 1)) continue;
      const H = Math.max(1, g(r, 'nd') || 1), F = g(r, 'fe') || 0, prod = Math.max(0, g(r, 'prod') || 0), born = g(r, 'born') || 0, rawOut = g(r, 'out') || 0;
      const famine = (F / H + prod + Math.max(0, g(r, 'imp') || 0)) / (N * U) < 1;
      const pv = perV.get(v) || (perV.set(v, { raw: 0, cur: 0, A: 0, AB: 0, ABC: 0, big: { raw: 0, cur: 0, A: 0, AB: 0, ABC: 0 }, bigNF: { raw: 0, cur: 0, A: 0, AB: 0, ABC: 0 } }), perV.get(v));
      const bedShort = rowOf(r).beds != null && rowOf(r).beds < N;
      const tally = (k, o, b) => { res[k].out += o; if (!famine) res[k].outNF += o; pv[k] += o; if (o > N / 10) { res[k].big++; pv.big[k]++; if (!famine) { res[k].bigNF++; pv.bigNF[k]++; if (bedShort) res[k].bigNFbed++; } } if (o > 0 && (b == null ? born : b) > 0) res[k].bornOut++; };
      tally('raw', rawOut);
      const me = mat.idx.get(J.names[v]); if (me == null) continue;
      const pack = Math.min(F / N / U, PACK);
      for (const k of V) {
        const S = st[k], neu = k === 'AB' || k === 'ABC';
        const cands = [];
        for (const [nm, j] of mat.idx) {
          if (j === me) continue; const t = mat.t[me] && mat.t[me][j]; if (t == null) continue;
          const u = J.names.indexOf(nm); if (u < 0) continue;
          const hr = heard(u, d - Math.max(1, Math.ceil(t))); if (!hr || !(g(hr, 'N') > 0)) continue;
          const base = rowOf(hr);
          if (!neu) {
            const L = S.inL.get(u) || []; let inb = 0; for (const a of L) if (a > g(hr, 'd')) inb++;
            const P0 = Math.max(0, g(hr, 'prod') || 0);   // 들은 줄의 흐름(지금 식: 그날 EMA × 일손 비 — 원자료엔 그날 값만 · 아래 근사)
            cands.push({ key: u, t, inb, M: E.t1641Model(Object.assign({ H }, base, { P: P0, N: base.N + inb })) });
          } else {
            let add = 0;
            if (k === 'ABC') { const L = (S.sent.get(v) || new Map()).get(u) || []; for (const a of L) if (a > g(hr, 'd')) add++; }
            else { const L = S.inL.get(u) || []; for (const a of L) if (a > g(hr, 'd')) add++; }
            cands.push({ key: u, t, add, M: E.t1652Model(Object.assign({ H, P: Math.max(0, g(hr, 'prod') || 0) }, base)) });
          }
        }
        if (!cands.length) { tally(k, 0, null); continue; }
        let q, order, bth;
        if (!neu) { const M = E.t1641Model(Object.assign({ H }, rowOf(r), { P: Pcur.get(v) })); const Q = E.t1641Q(M, cands, { d: 0, D, pack }); q = Q.q; order = Q.order; bth = E.t1641Birth(1, M); }
        else { const M = E.t1652Model(Object.assign({ H, P: prod }, rowOf(r))); const Q = E.t1652Q(M, cands, new Array(N).fill(0), { D, pack }); q = Q.q; order = Q.order; bth = E.t1641Birth(1, M); }
        let o;
        if (k === 'cur') { const a = (S.acc.get(v) || 0) + q; o = Math.floor(a); S.acc.set(v, a - o); } else o = Math.floor(q + 1e-9);
        o = Math.min(o, order.length);
        if (H > 30) res[k].outH30 += o;
        for (let i = 0; i < o; i++) { const c = cands.find((x) => x.key === order[i]); if (c && c.M && (c.M.capF - c.M.cntF) > 0.5 && (c.M.free == null || c.M.free > 0.5)) res[k].outFree++; }
        for (let i = 0; i < o; i++) {
          const u = order[i], t = mat.t[me][mat.idx.get(J.names[u])] || 0;
          if (!S.inL.has(u)) S.inL.set(u, []); S.inL.get(u).push(d + Math.ceil(t));
          if (!S.sent.has(v)) S.sent.set(v, new Map()); const m = S.sent.get(v); if (!m.has(u)) m.set(u, []); m.get(u).push(d);
        }
        tally(k, o, bth);
      }
    }
  }
  const top = [...perV.entries()].sort((a, b) => b[1].raw - a[1].raw).slice(0, 10).map(([v, p]) => Object.assign({ name: J.names[v] }, p));
  const topSum = { raw: 0, cur: 0, A: 0, AB: 0, ABC: 0 }, topBig = { raw: 0, cur: 0, A: 0, AB: 0, ABC: 0 }, topBigNF = { raw: 0, cur: 0, A: 0, AB: 0, ABC: 0 };
  for (const p of top) for (const k of Object.keys(topSum)) { topSum[k] += p[k]; topBig[k] += p.big[k]; topBigNF[k] += p.bigNF[k]; }
  return { world: res, top10: { out: topSum, big: topBig, bigNF: topBigNF, villages: top } };
}
const out = {};
for (const a of process.argv.slice(2)) { const [nm, f] = a.split('='); out[nm] = run(f); process.stderr.write(nm + ' ' + JSON.stringify(out[nm].world) + '\n'); }
process.stdout.write(JSON.stringify(out, null, 1));
