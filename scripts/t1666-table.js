// (@regress 없음 — 표 스크립트 · 제품 무접촉 · T1666 할 일 1) 다시 셈 탐침(`t1666-recount.cjs`) 원자료에서 "먼저 · 표"를 낸다
// 쓰는 법: node scripts/t1666-table.js <판 폴더(recount66.json.gz 가 있는 곳)> <내보낼 JSON>
//   ① 다시 떠난 사람(닿은 뒤 30날 안) · 떠남 전부 — 변형마다 득 ≤ 0(L = T1656 장부 · 가 · 가+나 · 가+나′(모든 손) · 가+나+다 · +라)
//   ② 큰 쌍 여덟 — 날마다 c(N) 차의 부호 뒤집힘(지금 식 · L · 가+나 · 가+나+다)
//   ③ 농촌4 277날 — 변형마다 q*(떠날 사람 = 정수 몫)
//   ④ 가+나+다 로도 득 > 0 인 다시 떠남 — 넘침 / 넘침 아님 · 걷는 날 · 들은 소식의 나이
//   ⑤ 농촌8 · 어촌4 · 농촌4 장부 뜻밖의 차 x · pN
'use strict';
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const [DIR, OUTF] = process.argv.slice(2);
const J = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'recount66.json.gz'))));
if (J.err) console.log('탐침 오류:', J.err.split('\n')[0]);
const ci = Object.fromEntries(J.cols.map((c, i) => [c, i])), qi = Object.fromEntries(J.qcols.map((c, i) => [c, i])), xi = Object.fromEntries(J.xcols.map((c, i) => [c, i]));
const VAR = ['L', 'ga', 'gana', 'ganaAll', 'ganada', 'ganadara'];
const deps = J.deps;
const pct = (a, b) => b ? Math.round(1000 * a / b) / 10 : null;
const avg = (a) => { const x = a.filter((v) => v != null && isFinite(v)); return x.length ? Math.round(1000 * x.reduce((s, v) => s + v, 0) / x.length) / 1000 : null; };
const re = deps.filter((x) => x.arr != null && x.d - x.arr <= 30);
const cut = (L) => { const o = { n: L.length }; for (const v of VAR) { const ok = L.filter((x) => x.g[v] != null); o[v] = { le0: ok.filter((x) => x.g[v] <= 0).length, of: ok.length }; o[v].pct = pct(o[v].le0, o[v].of); } return o; };
const T1 = { all: cut(deps), re30: cut(re), re30over: cut(re.filter((x) => x.over)), re30notOver: cut(re.filter((x) => !x.over)), re30winter: cut(re.filter((x) => x.H > 30)), re30notWinter: cut(re.filter((x) => !(x.H > 30))) };
// ② 쌍
const flow = new Map(); for (const x of deps) { const k = x.from + '>' + x.to; flow.set(k, (flow.get(k) || 0) + 1); }
const pairs = []; const seen = new Set();
for (const [k, n] of flow) { const [a, b] = k.split('>'); const kk = [a, b].sort().join('|'); if (seen.has(kk)) continue; const m = flow.get(b + '>' + a) || 0; if (m > 0) { seen.add(kk); pairs.push({ a, b, ab: n, ba: m, min: Math.min(n, m) }); } }
pairs.sort((x, y) => y.min - x.min);
const byV = new Map(); for (const r of J.days) { const v = r[ci.v]; if (!byV.has(v)) byV.set(v, new Map()); byV.get(v).set(r[ci.d], r); }
function flips(a, b, col) {
  const A = byV.get(a), B = byV.get(b); if (!A || !B) return null;
  let prev = 0, f = 0, nz = 0, days = 0;
  const ds = [...A.keys()].filter((d) => B.has(d)).sort((x, y) => x - y);
  for (const d of ds) { const x = A.get(d)[ci[col]], y = B.get(d)[ci[col]]; if (x == null || y == null) continue; days++; const s = Math.abs(x - y) < 1e-3 ? 0 : Math.sign(x - y); if (s) { nz++; if (prev && s !== prev) f++; prev = s; } }
  return { days, nz, flips: f };
}
const T2 = pairs.slice(0, 8).map((p) => Object.assign({}, p, { c: flips(p.a, p.b, 'c'), cL: flips(p.a, p.b, 'cL'), cNa: flips(p.a, p.b, 'cNa'), cNaDa: flips(p.a, p.b, 'cNaDa') }));
const T2sum = { pairs: pairs.length, mutualPeople: pairs.reduce((s, p) => s + p.ab + p.ba, 0), allDeps: deps.length };
T2sum.mutualPct = pct(T2sum.mutualPeople, deps.length);
// ③ 농촌4
const q4 = J.qs.filter((r) => r[qi.v] === '농촌4' && r[qi.d] >= 270 && r[qi.d] <= 282).map((r) => Object.fromEntries(J.qcols.map((c, i) => [c, r[i]])));
const out277 = deps.filter((x) => x.from === '농촌4' && x.d === 277).length;
const T3 = { out277, q: q4, days: [...(byV.get('농촌4') || new Map()).values()].filter((r) => r[ci.d] >= 272 && r[ci.d] <= 280).map((r) => Object.fromEntries(J.cols.map((c, i) => [c, r[i]]))) };
// 세계 떠남 — q* 정수 몫 합(변형마다 · 같은 세계 위 그날 셈 · 판을 안 돌린 어림)
const T3w = { actual: J.qs.reduce((s, r) => s + Math.floor((r[qi.q] || 0) + 1e-9), 0) }; for (const v of VAR) T3w[v] = J.qs.reduce((s, r) => s + Math.floor((r[qi[v]] || 0) + 1e-9), 0);
// ④ 가+나+다 로도 득 > 0 인 다시 떠남을 가른다
const rest = re.filter((x) => x.g.ganada != null && x.g.ganada > 0);
const bin = (L, f, edges) => { const o = {}; for (const x of L) { const v = f(x); let k = 'null'; if (v != null) { k = '≥' + edges[edges.length - 1]; for (let i = 0; i < edges.length - 1; i++) if (v >= edges[i] && v < edges[i + 1]) { k = edges[i] + '–' + edges[i + 1]; break; } } o[k] = (o[k] || 0) + 1; } return o; };
const T4 = { n: rest.length, over: rest.filter((x) => x.over).length, notOver: rest.filter((x) => !x.over).length,
  walk: bin(rest, (x) => x.t, [0, 1, 2, 3, 5, 8]), walkAllRe: bin(re, (x) => x.t, [0, 1, 2, 3, 5, 8]),
  age: bin(rest, (x) => x.rd != null ? x.d - x.rd : null, [0, 2, 4, 7, 14, 30]), ageAllRe: bin(re, (x) => x.rd != null ? x.d - x.rd : null, [0, 2, 4, 7, 14, 30]),
  gMean: avg(rest.map((x) => x.g.ganada)), gMeanRa: avg(rest.map((x) => x.g.ganadara)) };
// ⑤ x · pN
const T5 = {};
for (const v of ['농촌8', '어촌4', '농촌4']) {
  const L = J.xlog.filter((r) => r[xi.v] === v && r[xi.x] != null);
  const xs = L.map((r) => r[xi.x]), ps = L.map((r) => r[xi.pN]), pc = L.map((r) => r[xi.pC]);
  const dx = []; for (let i = 1; i < L.length; i++) if (L[i][xi.d] === L[i - 1][xi.d] + 1) dx.push(L[i][xi.x] - L[i - 1][xi.x]);
  T5[v] = { days: L.length, xLast: L.length ? L[L.length - 1][xi.x] : null, xMean: avg(xs), dxMean: avg(dx), pNMean: avg(ps), pCMean: avg(pc), pNperC: avg(L.map((r) => r[xi.pC] > 0 ? r[xi.pN] / r[xi.pC] : null)),
    byQ: [0, 100, 200, 300].map((d0) => { const S = L.filter((r) => r[xi.d] >= d0 && r[xi.d] < d0 + 100); return { d0, x: avg(S.map((r) => r[xi.x])), pN: avg(S.map((r) => r[xi.pN])), pC: avg(S.map((r) => r[xi.pC])) }; }) };
}
const R = { deps: deps.length, re30: re.length, T1, T2sum, T2, T3, T3w, T4, T5, err: J.err ? J.err.split('\n')[0] : null };
fs.writeFileSync(OUTF, JSON.stringify(R, null, 1));
console.log(`떠남 ${deps.length} · 30날 안 다시 떠남 ${re.length} — 득 ≤ 0 %: ` + VAR.map((v) => `${v} ${T1.re30[v].le0}/${T1.re30[v].of}(${T1.re30[v].pct})`).join(' · '));
console.log('떠남 전부 득 ≤ 0 %: ' + VAR.map((v) => `${v} ${T1.all[v].pct}`).join(' · ') + ` · 농촌4 277날 실제 ${out277} · q ${JSON.stringify((q4.find((r) => r.d === 277) || {}))}`);
