'use strict';
// T1851 관찰기(T1847 꼴 + 도적 stats 칸)(T1844 꼴 + 닿는 틱 물음 midCalls · midHits)(읽기만 · 값 무변): 날별 길 위 만남 · 약탈(품목) · 행상 죽음 · 장 손님 도착(하루 한가운데) · 세계 줄 → T1844_OUT(jsonl)
//   존 아이에서만(argv zone.js). world.banditMeet · world.onBanditLoot · econ t1789ArriveOne 을 감싼다(같은 인자 · 같은 반환).
const fs = require('fs');
const OUT = (process.env.T1847_OUT || process.env.T1844_OUT);
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
let V = null, E = null, W = null, wrapped = false, dPrev = null, acc = null, pendHits = [];
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let inArr = false;
const fresh = () => ({ midCalls: 0, midHits: 0, calls: 0, hitO: 0, hitI: 0, hitOArr: 0, loot: 0, lootAmt: 0, lootRes: {}, midArr: 0, midArrRaided: 0 });
const sum = (o) => { let s = 0; for (const k in (o || {})) { const x = o[k]; if (typeof x === 'number' && Number.isFinite(x)) s += x; } return s; };
function wrap() {
  const m0 = W.banditMeet, l0 = W.onBanditLoot;
  if (typeof m0 !== 'function' || typeof l0 !== 'function') return false;
  W.banditMeet = function (c, day) { const g = m0.apply(this, arguments); acc.calls++; if (inArr) { acc.midCalls++; if (g) acc.midHits++; } if (g) { if (c.state === 'outbound') { acc.hitO++; pendHits.push(c); } else acc.hitI++; } return g; };
  W.onBanditLoot = function (victim, other, res, amt) { if (amt > 0) { acc.loot++; acc.lootAmt += amt; acc.lootRes[res] = (acc.lootRes[res] || 0) + amt; } return l0.apply(this, arguments); };
  if (E && typeof E.t1789ArriveOne === 'function') { const a0 = E.t1789ArriveOne; E.t1789ArriveOne = function (world, c) { const raided = !!(c._raidLoss && c._raidLoss.outbound); inArr = true; let r; try { r = a0.apply(this, arguments); } finally { inArr = false; } if (r) { acc.midArr++; if (raided) acc.midArrRaided++; } return r; }; }
  return true;
}
let cpu0 = process.cpuUsage();
const t = setInterval(() => {
  if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim-v2\.js$/);
  if (!V || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  W = st.world; if (!acc) acc = fresh();
  if (!wrapped) { wrapped = wrap(); if (!wrapped) return; }
  //   이번 날 머리 길 위 만남 가운데 같은 걸음에 도착한 것(바깥길 만남 뒤 곧장 도착 — 켬이 하루 한가운데 도착으로 거를 수 있는 꼴)
  if (pendHits.length) { for (const c of pendHits) if (c.state !== 'outbound') acc.hitOArr++; pendHits = []; }
  const d = W.day | 0; if (dPrev == null) { dPrev = d; return; }
  if (d === dPrev) return;
  const B = find(/[\\/]server[\\/]bandits\.js$/), S = B && B.stats ? B.stats() : {};
  let tk = 0, raided = 0, pop = 0, fd = 0, gran = 0;
  for (const v of W.villages) { const ts = v.tradeStats || {}; tk += +ts.tradersKilled || 0; raided += +ts.caravansRaided || 0; pop += (v.npcs || []).length; fd += v._fdDeadTot || 0; gran += sum(v.storage); }
  const T9 = V.__t1789 && V.__t1789.stat ? V.__t1789.stat() : {}, c1 = process.cpuUsage();
  const row = Object.assign({ d: dPrev, cpu: +(((c1.user - cpu0.user) + (c1.system - cpu0.system)) / 1e6).toFixed(1), bLoot: S.loot | 0, bSt: { starve: S.starve | 0, disband: S.disband | 0, denForm: S.denForm | 0, exo: S.exo | 0, conv: S.conv | 0 }, t1104: S.t1104 ? { out: S.t1104.out, met: S.t1104.met, miss: S.t1104.miss, food: +(S.t1104.food || 0).toFixed(1), arms: +(S.t1104.arms || 0).toFixed(2) } : null, bLootAmt: +(S.lootAmt || 0).toFixed(1), gangs: S.gangs | 0, members: S.members | 0,
    tk, raided, pop, fd, gran: +gran.toFixed(0), tl: (W.tradeLog || []).length, car: W._caravanIdCounter | 0, t1789: { arr: T9.arr, set: T9.set } }, acc);
  cpu0 = c1; fs.appendFileSync(OUT, JSON.stringify(row) + '\n'); acc = fresh(); dPrev = d;
}, 15);
t.unref && t.unref();
