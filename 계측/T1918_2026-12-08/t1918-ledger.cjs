'use strict';
// (@regress 없음 — T1918 계측 · 읽기만 · 제품 무변) 랩 t17 판 한 마을(기본 어촌9)의 곳간 길 장부.
//   켜기: node -r <이 파일> scripts/t17-metrics.js … · T1918_LED=<jsonl>(없으면 아무것도 안 함) · T1918_VIL=어촌9 · T1918_D0/D1 = 적을 날(기본 100 ~ 400)
//   econ-sim-v2 의 tickWorldV2 몸통에 메모리 안 글자로 훅 줄만 넣는다(파일 무변 · 훅은 곳간 식량 환산을 읽기만).
//   하루 한 줄 {d, N, jobs:{farmer,fisher,forager,hunter,other}, st:[S0..S8 식량 환산], prod:{grain,fish,meat,forage,other}, eat:{…}, trade:[…], pF, pMed, fdays}
//     S0 날 머리 앞 · S1 마을 틱 앞(머리 = 장 정산 · 닿은 바구니 · 사건) · S2 econ 틱 뒤(생산 − 먹음 − 그 밖) · S3 생계 당김 뒤
//     S4 썩음 뒤 · S5 교역 앞 · S6 교역 뒤(떠나는 짐 · 바로 사고팖) · S7 캐러밴 뒤(닿음 · 귀환) · S8 꼬리 뒤
const path = require('path'), fs = require('fs'), Module = require('module');
const OUT = process.env.T1918_LED;
if (!OUT) return;
const VIL = process.env.T1918_VIL || '어촌9';
const FAKE = process.env.T1918_FAKE || '', FAKE_D = +(process.env.T1918_FAKE_D || 6);
const D0 = +(process.env.T1918_D0 || 100), D1 = +(process.env.T1918_D1 || 400);
const ROOT = path.resolve(__dirname, '..', '..');
const V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
const _c = Module.prototype._compile;
let hooked = 0;
Module.prototype._compile = function (src, file) {
  if (file === V2F) {
    const rep = (a, b) => { if (src.indexOf(a) < 0) throw new Error('T1918 훅 자리 없음: ' + a); src = src.replace(a, b); hooked++; };
    rep('      tickSubsistence(v, world.day);', '      tickSubsistence(v, world.day); if (globalThis.__t1918) globalThis.__t1918(3, v);');
    rep('      if (world._dbg?.decay !== false) tickDecay(v);\n  }', '      if (world._dbg?.decay !== false) tickDecay(v); if (globalThis.__t1918) globalThis.__t1918(4, v);\n  }');
    rep('  P.head();\n  for (const v of world.villages) P.village(v);\n  P.trade();\n  P.caravans();\n  P.tail();',
        '  if (globalThis.__t1918) globalThis.__t1918(0, null, world); P.head(); if (globalThis.__t1918) globalThis.__t1918(1, null, world);\n  for (const v of world.villages) P.village(v);\n  if (globalThis.__t1918) globalThis.__t1918(5, null, world); P.trade(); if (globalThis.__t1918) globalThis.__t1918(6, null, world);\n  P.caravans(); if (globalThis.__t1918) globalThis.__t1918(7, null, world);\n  P.tail(); if (globalThis.__t1918) globalThis.__t1918(8, null, world);');
  }
  return _c.call(this, src, file);
};
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const FORAGE = new Set(Object.keys(V1.FORAGE_FOOD_FACTOR || {}));
const fac = new Map();
function factor(v, r) {
  if (fac.has(r)) return fac.get(r);
  let f = 0;
  try { const z = Object.create(v); const s = {}; for (const k in v.storage) s[k] = 0; s[r] = 1; z.storage = s; f = V1.totalFoodEquivalent(z) || 0; } catch (e) { f = 0; }
  fac.set(r, f); return f;
}
function grp(r) {
  if (r === 'meat' || /meat/.test(r)) return 'meat';
  if (FORAGE.has(r)) return 'forage';
  if (r === 'fish' || /fish|oyster|seaweed|clam|shell|abalone|mackerel|anchov|squid|octopus|crab|shrimp|eel|cod|pollock|herring|sardine|sea/.test(r)) return 'fish';
  return 'grain';
}
function eqOf(v, obj) { const g = { grain: 0, fish: 0, meat: 0, forage: 0 }; for (const r in obj) { const q = +obj[r] || 0; if (!q) continue; const f = factor(v, r); if (f > 0) g[grp(r)] += q * f; } return g; }
const r2 = (x) => Math.round(x * 100) / 100;
let V = null, W = null, row = null, tl0 = 0, wv = null;
const _tv = V1.tickVillage;
V1.tickVillage = function (v, d) {
  if (row && v === V) row.st[1] = row.st[1] == null ? V1.totalFoodEquivalent(v) : row.st[1];
  const r = _tv.apply(this, arguments);
  if (row && v === V) {
    row.st[2] = V1.totalFoodEquivalent(v);
    const p = eqOf(v, v.dailyProductionBuf || {}), e = eqOf(v, v._foodEaten || {});
    for (const k in p) p[k] = r2(p[k]); for (const k in e) e[k] = r2(e[k]);
    row.prod = p; row.eat = e;
  }
  return r;
};
globalThis.__t1918 = function (s, v, world) {
  if (s === 0) {
    W = world; const d = world.day + 1;
    if (FAKE && d === FAKE_D) {   // 가짜 일 한 번(S2 꼴 · 날 6 머리 앞) — rice: 쌀 가장 많은 마을 곳간 쌀 −40 · old: 사람 가장 많은 마을의 가장 늙은 한 사람을 뺌
      const Vs = world.villages.filter((x) => x.npcs && x.npcs.length);
      if (FAKE === 'rice') { let b = null; for (const x of Vs) if (!b || ((x.storage || {}).rice || 0) > ((b.storage || {}).rice || 0)) b = x; const had = b.storage.rice || 0; b.storage.rice = Math.max(0, had - 40); fs.appendFileSync(OUT, JSON.stringify({ fake: 'rice', d, vil: b.name, had }) + '\n'); }
      if (FAKE === 'old') { let b = null; for (const x of Vs) if (!b || x.npcs.length > b.npcs.length) b = x; let oi = 0; for (let i = 1; i < b.npcs.length; i++) if (b.npcs[i].age > b.npcs[oi].age) oi = i; const p = b.npcs.splice(oi, 1)[0]; b.counts[p.currentJob] = Math.max(0, (b.counts[p.currentJob] || 0) - 1); fs.appendFileSync(OUT, JSON.stringify({ fake: 'old', d, vil: b.name, age: p.age, job: p.currentJob }) + '\n'); }
    }
    V = world.villages.find((x) => x.name === VIL) || null;
    if (!V) { row = null; return; }
    if (d < D0 || d > D1) { row = null; wv = V; return; }
    row = { d, st: new Array(9).fill(null) }; row.st[0] = V1.totalFoodEquivalent(V); tl0 = world.tradeLog.length; return;
  }
  if (!row) { if (s === 8 && wv) { fs.appendFileSync(OUT, JSON.stringify({ d: world.day, N: (wv.npcs || []).length, g: r2(V1.totalFoodEquivalent(wv)), slim: 1 }) + '\n'); wv = null; } return; }
  if (v) { if (v === V) row.st[s] = V1.totalFoodEquivalent(v); return; }
  if (s === 1) { row.st[1] = V1.totalFoodEquivalent(V); }
  else row.st[s] = V1.totalFoodEquivalent(V);
  if (s === 8) {
    const c = V.counts || {}, N = (V.npcs || []).length;
    const fw = { farmer: c.farmer || 0, fisher: c.fisher || 0, forager: c.forager || 0, hunter: c.hunter || 0 };
    row.N = N; row.jobs = fw; row.jobsAll = {}; for (const k in c) if (c[k]) row.jobsAll[k] = c[k];
    row.st = row.st.map((x) => x == null ? null : r2(x));
    row.fdays = N ? r2(row.st[8] / N) : null;
    // 교역 줄(이 마을이 낀 것 · 식량만)
    const T = []; const L = world.tradeLog; const from = Math.max(0, Math.min(tl0, L.length));
    for (let i = (L.length < tl0 ? 0 : from); i < L.length; i++) {
      const t = L[i]; if (!t || (t.from !== VIL && t.to !== VIL)) continue;
      const fz = (o) => o && o.res && factor(V, o.res) > 0 ? [o.res, o.amt, r2((o.amt || 0) * factor(V, o.res))] : null;
      const S = fz(t.sent), B = fz(t.bought);
      const bk = (t.basket || []).map(fz).filter(Boolean), rb = (t.retBasket || []).map(fz).filter(Boolean);
      if (S || B || bk.length || rb.length) T.push({ from: t.from, to: t.to, sent: S, bought: B, basket: bk.length ? bk : undefined, ret: rb.length ? rb : undefined, note: t.note, ab: t.abandoned || undefined });
    }
    row.trade = T;
    if (process.env.T1918_X) {   // 더 적기(창 안): 곳간 비식량 칸 · 땅 · 도구 · 건강 · 생산 전부
      const nz = (o) => { const x = {}; for (const k in o || {}) { const q = +o[k] || 0; if (Math.abs(q) > 0.01) x[k] = r2(q); } return x; };
      const sto = {}; for (const k in V.storage) { const q = +V.storage[k] || 0; if (q > 0.01 && !(factor(V, k) > 0)) sto[k] = r2(q); }
      row.x = { sto, food: (() => { const x = {}; for (const k in V.storage) { const q = +V.storage[k] || 0; if (q > 0.01 && factor(V, k) > 0) x[k] = r2(q); } return x; })(), prodAll: nz(V.dailyProductionBuf), land: nz(V.land), toolQ: V._toolQ, toolDeps: V._toolDeps, health: V.lastStats && V.lastStats.health, happy: V.lastStats && V.lastStats.happiness, K: V._dpDebug && V._dpDebug.K };
    }
    // 값: 이 마을 곡식 · 물고기 그림자 값 ÷ 세계 중앙값(사람 있는 마을)
    try {
      const pf = world.priceFn;
      if (typeof pf === 'function') {
        const xs = { food: [], fish: [] }; let mine = null;
        for (const b of world.villages) { if (!b.npcs || b.npcs.length < 2) continue; const P = pf(b); xs.food.push(P.food || 0); xs.fish.push(P.fish || 0); if (b === V) mine = P; }
        const med = (a) => { a.sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
        row.pF = mine ? r2(mine.food || 0) : null; row.pFish = mine ? r2(mine.fish || 0) : null; row.pMed = r2(med(xs.food) || 0); row.pMedFish = r2(med(xs.fish) || 0);
      }
    } catch (e) { row.pErr = String(e); }
    fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
    row = null;
  }
};
process.on('exit', () => { try { fs.appendFileSync(OUT, JSON.stringify({ hooked }) + '\n'); } catch (e) {} });
