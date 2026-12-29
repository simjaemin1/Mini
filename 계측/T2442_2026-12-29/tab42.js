#!/usr/bin/env node
// T2442 — 첫 한 시간 안에 빈터 문이 열리는 길이 있는 마을(51 가운데) · 앞 ↔ 뒤
//   node tab42.js [-v] 철=<doors 시작 json>[,<한 시간 뒤 json>] … [봄문=<T2441 door.jsonl.gz>]
//   채울 수 있음 = 손이나 거친 도구로 얻는 것(제품 `_t1120Cfg` 의 bare · via)과 물고기. 광석 · 소금 · 가죽 · 고기는 안 셈(광석은 따로 한 칸). 삯 1 아래는 안 셈
//   이웃 줄 = 제품 마을 판이 싣는 그대로(가까운 다섯 마을 · 15분 안) 가운데 길이 난 것
//   앞(부탁 셋) = 제 마을 부탁 하나 이상, 또는 이웃 부탁 줄이 셋 이상(위쪽 셈 — 셋을 한 시간에 다 채우는지는 안 봄)
//   뒤(하나) = 제 마을 부탁 하나, 이웃 줄 하나, 또는 짓는 집터에 모자란 재료
'use strict';
const fs = require('fs'), path = require('path'), z = require('zlib'), V = process.argv.includes('-v'), row = (a) => console.log('| ' + a.join(' | ') + ' |'), T2 = [];
const rd = (f) => JSON.parse(fs.readFileSync(f));
const kinds = (cfg) => { const via = new Set(Object.keys(cfg.via).filter((k) => k === 'wood' || k === 'stone')), bare = new Set(Object.keys(cfg.bare)); return (r) => { const g = r.give || [r.item]; return g.some((k) => via.has(k)) ? 'mat' : g.some((k) => bare.has(k)) ? 'bare' : g.includes('fish') ? 'fish' : g.some((k) => /^ore/.test(k)) ? 'ore' : null; }; };
const pay = (r) => r.take && +r.rewQty >= 1, ok = (k) => k && k !== 'ore';
row(['철', '마을', '제 마을 부탁', '이웃 부탁 하나 이상', '이웃 부탁 셋 이상', '집터 재료 모자람', '앞', '뒤', '뒤에도 없음', '광석까지 치면 뒤']); row(Array(10).fill('---'));
let last = null;
for (const a of process.argv.slice(2).filter((x) => x !== '-v')) {
  const [s, fs_] = a.split('='); if (s === '봄문') { spring(fs_); continue; }
  const D = fs_.split(',').map(rd), k = kinds(D[0].cfg), ids = Object.keys(D[0].V), g = {}; last = D[0]; last.routes = D[D.length - 1].routes;
  for (const id of ids) { const o = { own: false, n: 0, site: false, ore: false };
    D.forEach((d, i) => { const v = d.V[id]; o.own = o.own || v.rows.some((r) => pay(r) && ok(k(r))); const nb = v.nbr.filter((r) => r.way && r.min <= 15 && pay(r)); o.n = Math.max(o.n, nb.filter((r) => ok(k(r))).length); o.ore = o.ore || [...v.rows.filter(pay), ...nb].some((r) => k(r) === 'ore'); o.site = o.site || !!(v.site && !(i && v.site.pend) && Object.values(v.site.lack).some((l) => l.ids.length)); }); g[id] = o; }
  put(s, ids, g, D[0].V);
}
function put(s, ids, g, names) {
  const c = (q) => ids.filter((i) => q(g[i])).length, be = (o) => o.own || o.n >= 3, af = (o) => o.own || o.n >= 1 || o.site;
  row([s, ids.length, c((o) => o.own), c((o) => o.n >= 1), c((o) => o.n >= 3), c((o) => o.site), c(be), c(af), ids.length - c(af), c((o) => af(o) || o.ore)]);
  T2.push(`${s} 뒤에도 없음: ${ids.filter((i) => !af(g[i])).map((i) => names[i].name).join(' ') || '없음'}`, `${s} 새로 열림: ${ids.filter((i) => af(g[i]) && !be(g[i])).map((i) => names[i].name).join(' ') || '없음'}`);
  for (const n of ['임업1', '광산4']) { const i = ids.find((x) => names[x].name === n); if (i) T2.push(`${s} ${n}: ${JSON.stringify(g[i])}`); }
}
function spring(f) {   // T2441 켬 판의 마감 기록(카드 T2441 판 원본) — 첫 마감 약 15분 · 둘째 약 39분 · 이웃 줄은 소문 닿는 날(`travelDaysOf` · 거리 = 걸음 × 32 ÷ `PX_PER_ECON`)이 지난 것만 · 길은 한 시간 뒤 세계의 것(그 전에 났는지는 안 봄 = 위쪽 셈)
  const R = last.routes, TD = require(path.join(__dirname, '..', '..', 'server', 'rumor.js')).travelDaysOf, PE = 32 / 2.5;
  const L = z.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n').map((x) => JSON.parse(x)).filter((r) => r.v && r.k === 'day'), k = kinds(last.cfg), ids = Object.keys(last.V);
  const at = (d) => { const r = L.find((x) => x.d === d); return Object.fromEntries(((r || {}).v || []).map((v) => [v.id, (v.q || []).filter((q) => +q[3] >= 1 && ok(k({ item: q[0] }))).length])); };
  for (const d of [1, 2]) { const g = {}, A = at(d);
    for (const id of ids) { const near = ids.filter((j) => j !== id).map((j) => [j, R[Math.min(id, j) + '_' + Math.max(id, j)]]).filter((x) => x[1] && x[1] / 120 <= 15).map(([j, st]) => { const dl = Math.max(0, Math.round(TD(st * 32 / PE))); return [st, d - dl >= 1 ? Math.min(at(d - dl)[j] || 0, A[j] || 0) : 0]; }).filter((x) => x[1]).sort((p, q) => p[0] - q[0]).slice(0, 5); g[id] = { own: A[id] > 0, n: near.reduce((t, x) => t + x[1], 0), site: false, ore: false }; }
    put(`봄 + T2441 · ${d === 1 ? '첫 마감(15분)' : '둘째 마감(39분)'}(읽은 셈)`, ids, g, last.V); }
}
console.log('\n' + T2.join('\n'));
