// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1656 할 일 1 · 2) 다시 셈 탐침(`t1656-recount.cjs`) 원자료에서 표를 낸다
// 쓰는 법: node scripts/t1656-table.js <판 폴더(recount.json.gz 가 있는 곳)> <내보낼 JSON>
//   ① 닿은 뒤 30날 안 다시 떠난 사람 — 들은 몫 ↔ 닿은 날 몫 ↔ 앞날 장부로 다시 센 몫(집 · 받는 곳) · 장부로 세면 득 ≤ 0(안 떠났을 사람)
//   ② 서로 주고받은 마을 쌍 — 날마다 몫 차(c_A − c_B)의 부호 뒤집힘: 지금 식(T1652 줄) ↔ 장부 몫
//   ③ 농촌4 — 떠난 날 · 받는 곳 · 그 사람들이 그 뒤 다시 떠났나
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTF] = process.argv.slice(2);
const J = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'recount.json.gz'))));
if (J.err) console.log('탐침 오류:', J.err.split('\n')[0]);
const ci = Object.fromEntries(J.cols.map((c, i) => [c, i]));
const deps = J.deps, arrs = J.arrs;
const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : null;
const avg = (a) => { const x = a.filter((v) => v != null && isFinite(v)); return x.length ? Math.round(1000 * x.reduce((s, v) => s + v, 0) / x.length) / 1000 : null; };
// 닿음: (id, 닿은 날) → 줄
const arrBy = new Map(); for (const a of arrs) arrBy.set(a.id + ':' + a.d, a);
const re = deps.filter((x) => x.arr != null && x.d - x.arr <= 30);
const reAny = deps.filter((x) => x.arr != null);
const cut = (L, f) => ({ n: L.length, gL0: L.filter((x) => x.gL != null && x.gL <= 0).length, gL20: L.filter((x) => x.gL2 != null && x.gL2 <= 0).length, g0: L.filter((x) => x.g != null && x.g <= 0).length, noL: L.filter((x) => x.gL == null).length });
const T1 = {
  all: cut(deps), re30: cut(re), reAny: cut(reAny),
  re30over: cut(re.filter((x) => x.over)), re30notOver: cut(re.filter((x) => !x.over)),
  re30winter: cut(re.filter((x) => x.H > 30)), re30notWinter: cut(re.filter((x) => !(x.H > 30))),
};
for (const k of Object.keys(T1)) { const o = T1[k]; o.gL0pct = pct(o.gL0, o.n - o.noL); o.gL20pct = pct(o.gL20, o.n - o.noL); }
// 몫 세 줄(다시 떠난 사람 — 그 사람이 앞서 닿은 줄과 이번 떠난 줄)
const shares = { exp: [], cA: [], cAL: [], cH: [], cHL: [], cUL: [] };
for (const x of re) {
  const a = arrBy.get(x.id + ':' + x.arr);
  if (a) { shares.exp.push(a.exp); shares.cA.push(a.cA); shares.cAL.push(a.cAL); }
  shares.cH.push(x.cH); shares.cHL.push(x.cHL); shares.cUL.push(x.cUL);
}
const T1s = Object.fromEntries(Object.entries(shares).map(([k, v]) => [k, avg(v)]));
// ② 쌍
const flow = new Map(); for (const x of deps) { const k = x.from + '>' + x.to; flow.set(k, (flow.get(k) || 0) + 1); }
const pairs = []; const seen = new Set();
for (const [k, n] of flow) { const [a, b] = k.split('>'); const kk = [a, b].sort().join('|'); if (seen.has(kk)) continue; const m = flow.get(b + '>' + a) || 0; if (m > 0) { seen.add(kk); pairs.push({ a, b, ab: n, ba: m, min: Math.min(n, m) }); } }
pairs.sort((x, y) => y.min - x.min);
const byV = new Map(); for (const r of J.days) { const v = r[ci.v]; if (!byV.has(v)) byV.set(v, new Map()); byV.get(v).set(r[ci.d], r); }
function flips(a, b, col, d0) {
  const A = byV.get(a), B = byV.get(b); if (!A || !B) return null;
  let prev = 0, f = 0, nz = 0, days = 0;
  const ds = [...A.keys()].filter((d) => B.has(d) && d >= (d0 || 0)).sort((x, y) => x - y);
  for (const d of ds) { const x = A.get(d)[ci[col]], y = B.get(d)[ci[col]]; if (x == null || y == null) continue; days++; const s = Math.abs(x - y) < 1e-3 ? 0 : Math.sign(x - y); if (s) { nz++; if (prev && s !== prev) f++; prev = s; } }
  return { days, nz, flips: f };
}
const T2 = pairs.slice(0, 8).map((p) => Object.assign({}, p, { c: flips(p.a, p.b, 'c'), cL: flips(p.a, p.b, 'cL'), c250: flips(p.a, p.b, 'c', 250), cL250: flips(p.a, p.b, 'cL', 250) }));
const T2sum = { pairs: pairs.length, mutualPeople: pairs.reduce((s, p) => s + p.ab + p.ba, 0) };
// ③ 농촌4
const V4 = '농촌4';
const out4 = deps.filter((x) => x.from === V4);
const byDay4 = {}; for (const x of out4) byDay4[x.d] = (byDay4[x.d] || 0) + 1;
const to4 = {}; for (const x of out4) to4[x.to] = (to4[x.to] || 0) + 1;
const ids4 = new Set(out4.map((x) => x.id));
const later = deps.filter((x) => ids4.has(x.id) && x.from !== V4);
const laterIds = new Set(later.map((x) => x.id));
const in4 = arrs.filter((a) => a.to === V4).length;
const days4 = [...(byV.get(V4) || new Map()).values()].sort((x, y) => x[ci.d] - y[ci.d]);
const last4 = days4.length ? days4[days4.length - 1] : null;
const big4 = out4.filter((x) => byDay4[x.d] >= 10);
const T3 = { out: out4.length, in: in4, byDay: byDay4, to: to4, reLeftLater: laterIds.size, lastDay: last4 && last4[ci.d], lastN: last4 && last4[ci.N],
  bigDay: big4.length ? { d: big4[0].d, n: big4.length, H: big4[0].H, cH: avg(big4.map((x) => x.cH)), cHL: avg(big4.map((x) => x.cHL)), g: avg(big4.map((x) => x.g)), gL: avg(big4.map((x) => x.gL)), gL0: big4.filter((x) => x.gL != null && x.gL <= 0).length } : null,
  around: days4.filter((r) => r[ci.d] >= 270 && r[ci.d] <= 280).map((r) => ({ d: r[ci.d], N: r[ci.N], H: r[ci.H], F: r[ci.F], P: r[ci.P], c: r[ci.c], hv: r[ci.hv], fx: r[ci.fx], rot: r[ci.rot], cL: r[ci.cL] })) };
const R = { deps: deps.length, arrs: arrs.length, T1, T1s, T2sum, T2, T3 };
fs.writeFileSync(OUTF, JSON.stringify(R, null, 1));
console.log(`떠남 ${deps.length} · 닿음 ${arrs.length} · 30날 안 다시 떠남 ${re.length} — 장부로 득 ≤ 0: ${T1.re30.gL0}(${T1.re30.gL0pct} %) · 오늘 장부 ${T1.re30.gL20}(${T1.re30.gL20pct} %) · 지금 식 득 ≤ 0 ${T1.re30.g0}`);
