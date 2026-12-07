// T1842 읽기 표 — 날 1,825 저장본 재봉사 수 ↔ 식 목표(끔 · 켬) ↔ 닳는 것만 메울 수 ↔ 곳간 ÷ 목표 ↔ 옷 값 ÷ 기준
//   node 보고/T1842/snap42.js <저장본.gz>  (env 는 run31 과 같은 숲 손잡이)
const path = process.argv[2];
const v2 = require('../../sim/economy-sim-v2.js'), v1 = require('../../sim/economy-sim.js');
const W = require('../../scripts/lib-eq-lab').load(path, v2, { allowStale: true }).world;
const MATS = v1.CLOTH_MATS, WEAR = 0.004, TGT = 1.2, OUT = 0.5;   // economy-sim.js:4820 · 4821 · tailor base 0.5(:305)
const clt = (stock, users, out, o) => {   // economy-sim.js:7600 craftLaborTarget 손 셈(도구 안 사본 — 제품은 안 부름)
  const desired = Math.max(o.minStock || 0, users * o.buffer), deficit = Math.max(0, desired - stock);
  const need = deficit / (out * o.catchup) + (o.wearDay != null ? o.wearDay : stock * o.decay) / out;
  return stock < desired ? Math.max(1, Math.round(need)) : Math.round(need);
};
let S = { n: 0, tailor: 0, off: 0, on: 0, wearOnly: 0, stock: 0, target: 0, wear: 0, over: 0, under: 0, eq: 0, noMat: 0, armor: 0, armorT: 0, warrior: 0 }, rows = [], pr = [];
for (const v of W.villages) {
  const N = v.npcs.length; if (!N) continue;
  const c = {}; for (const p of v.npcs) c[p.currentJob] = (c[p.currentJob] || 0) + 1;
  let haveW = 0; for (const m in MATS) haveW += (v.storage[m] || 0) * MATS[m];
  const cold = v._coldStress || 0, st = v.storage.clothes || 0, wear = N * WEAR * (1 + 2 * cold);
  const o = { buffer: TGT, catchup: 60, decay: WEAR * (1 + 2 * cold) };
  const off = haveW < 1 ? 0 : clt(st, N, OUT, o), on = haveW < 1 ? 0 : clt(st, N, OUT, Object.assign({}, o, { wearDay: wear }));
  const t = c.tailor || 0;
  S.n += N; S.tailor += t; S.off += off; S.on += on; S.wearOnly += wear / OUT; S.stock += st; S.target += N * TGT; S.wear += wear;
  if (haveW < 1) S.noMat++; if (t > off) S.over++; else if (t < off) S.under++; else S.eq++;
  S.armor += v.storage.armor || 0; S.warrior += c.warrior || 0;
  S.armorT += clt(v.storage.armor || 0, c.warrior || 0, 0.3, { buffer: 1, catchup: 60, decay: 0.0004 });
  const p0 = v2.BASE_VALUE_V2 ? v2.BASE_VALUE_V2.clothes : null;
  if (v.prices && p0) pr.push(v.prices.clothes / p0);
  rows.push([v.name, N, t, off, on, +(wear / OUT).toFixed(1), Math.round(st), +(st / (N * TGT)).toFixed(2), +cold.toFixed(2), Math.round(haveW)]);
}
pr.sort((a, b) => a - b);
rows.sort((a, b) => b[2] - a[2]);
console.log(JSON.stringify({ day: W.day, sum: Object.fromEntries(Object.entries(S).map(([k, x]) => [k, Math.round(x * 10) / 10])), stockOverTarget: +(S.stock / S.target).toFixed(2), priceMed: pr.length ? +pr[pr.length >> 1].toFixed(3) : null }));
console.log('[마을 · 사람 · 재봉사 · 끔 목표 · 켬 목표 · 닳음만 ÷ 0.5 · 옷 곳간 · 곳간 ÷ 목표 · 추위 · 옷감 보온]');
for (const r of rows.slice(0, 8)) console.log(JSON.stringify(r));
