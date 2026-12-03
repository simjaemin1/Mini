'use strict';
// === 계측/T1557_2026-12-02/t1557-obs.js — T1557 서버 판 곁 관찰기(읽기만 · 세계 무변 · 제품 코드 손 0 · 문턱 0) ===
//   쓰는 법: T1557_OBS=<폴더> T1557_ARM=<팔> NODE_OPTIONS="--require <이 파일>" node scripts/server-baseline-check.js --make … --vclock
//   존 아이(T577_SEED 가 선 존 프로세스)에서만 선다. env `T1557_OBS` 가 없으면 아무것도 안 건다.
//   마을마다 날마다 곳간(식량등가 FE)의 오르내림을 **쓴 곳별로** 직접 잰다(앞뒤 차 · 새 수 0):
//     body  = 몸이 곳간에 넣은 것(econ `*ToGranary` 앞뒤 FE 차 · 서버 `t1528Src()` 가 비었을 때 = 몸 · 'batch'/'clear' 는 따로)
//     bulk  = 마을 조각(`P.village`) 앞뒤 FE 차 + 먹은 것 + 썩은 것  (= 추상 생산 − 세 + 그 조각의 잡다)
//     eat   = `_foodEaten` 합(그날 끼니)            rot = econ `tickDecay` 앞뒤 FE 차(손실)
//     trI/trO = 장(`P.tradeSteps`) 조각 앞뒤 마을별 FE 차의 양 · 음 몫     cvI/cvO = 대상(`P.caravans`) 조각의 양 · 음 몫
//     tail  = `P.tail` 앞뒤 차 · oth = 하루 FE 변화 − (body+village조각+trade+caravan+tail) = 위에 안 잡힌 나머지(몸 개간 · 건설 등)
//   그 밖: 사람 수 · 직업별 사람 수(`counts`) · 곳간 품목별 생산(`dailyProductionBuf` 를 FE 로) · 굶어 죽음 누계 · 이웃에서 들어온 누계.
//   쓰기: <폴더>/t1557-<팔>-<시드>.json(50날마다 · 끝에).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1557_OBS && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1557_OBS;
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1557_ARM || 'x', SEED = process.env.T577_SEED;
const OUT = path.join(DIR, `t1557-${ARM}-${SEED}.json`);
const H = global.__T1557 = { err: (e) => { rec.errN++; if (!rec.err) rec.err = String(e && e.stack || e).slice(0, 500); } };
const Module = require('module');
const SNIP_V = `
;(function(){ var H = global.__T1557; if (!H) return; try { H.state = state; H.src = function(){ try { return _t1528Src; } catch (e) { return null; } }; } catch (e) { H.err(e); } })();
`;
const SNIP_D = `
;(function(){ var H = global.__T1557; if (!H) return; try { var f = tickDecay; tickDecay = function(v){ return H.decay(f, this, arguments, v); }; } catch (e) { H.err(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (/server[\/\\]villages\.js$/.test(filename)) arguments[0] = content + '\n' + SNIP_V;
    else if (/sim[\/\\]economy-sim-v2\.js$/.test(filename)) arguments[0] = content + '\n' + SNIP_D;
  }
  return _compile.apply(this, arguments);
};
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const V2 = require(path.join(ROOT, 'sim', 'economy-sim-v2'));
const rec = { arm: ARM, seed: SEED, errN: 0, err: null, lastDay: 0, vil: {}, day: {} };
const r2 = (x) => Math.round(x * 100) / 100;
const feOf = (e) => { try { return +V1.totalFoodEquivalent(e) || 0; } catch (x) { return 0; } };
const KEYS = ['pop', 'fe', 'feA', 'eat', 'rot', 'body', 'bodyB', 'bulk', 'trI', 'trO', 'cvI', 'cvO', 'tail', 'oth', 'fd', 'imp', 'pF', 'pFish', 'pMeat', 'pFor'];
function rowOf(e) {
  const vil = H.state && H.state.byEcon && H.state.byEcon.get(e);
  const id = vil && vil.dbId != null ? String(vil.dbId) : null; if (id == null) return null;
  let r = rec.day[id];
  if (!r) { r = rec.day[id] = { name: vil.name, cnt: {} }; for (const k of KEYS) r[k] = []; rec.vil[id] = { name: vil.name }; }
  return r;
}
let DAY = 0, inW = 0, IN = 0;
const add = (r, k, d, x) => { r[k][d] = r2((r[k][d] || 0) + x); };
// ---- 몸 곳간 입구(econ *ToGranary) ----
for (const fn of ['harvestToGranary', 'forageToGranary', 'woodToGranary', 'fishToGranary', 'huntToGranary', 'mineToGranary', 'actToGranary']) {
  const f = V1[fn]; if (typeof f !== 'function') continue;
  V1[fn] = function (e) {
    if (inW) return f.apply(this, arguments);
    inW++; let fe0 = 0; try { fe0 = feOf(e); } catch (x) {}
    let r; try { r = f.apply(this, arguments); } finally { inW--; }
    try { const row = rowOf(e); if (row && DAY > 0) { const s = H.src && H.src(); const dd = feOf(e) - fe0; add(row, s ? 'bodyB' : 'body', DAY, dd); if (IN) { row._bin = row._bin || []; row._bin[DAY] = (row._bin[DAY] || 0) + dd; } } } catch (x) { H.err(x); }
    return r;
  };
}
// ---- 썩음 ----
H.decay = function (f, self, args, v) {
  const fe0 = feOf(v); let r;
  try { r = f.apply(self, args); } finally { try { const row = rowOf(v); if (row && DAY > 0) add(row, 'rot', DAY, fe0 - feOf(v)); } catch (x) { H.err(x); } }
  return r;
};
// ---- 마을 틱: 끼니 · 생산 ----
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  DAY = day; if (day !== rec.lastDay) { if (rec.lastDay > 0 && rec.lastDay % 50 === 0) save(); rec.lastDay = day; }
  const r = _t.apply(this, arguments);
  try {
    const row = rowOf(v);
    if (row) {
      let eat = 0; const fe = v._foodEaten; if (fe) for (const k in fe) eat += +fe[k] || 0;
      row.eat[day] = r2(eat); row.pop[day] = (v.npcs || []).length; row.fd[day] = v._fdDeadTot || 0;
      row.imp[day] = r2((v.tradeStats && v.tradeStats.foodImported) || 0);
      const pb = v.dailyProductionBuf || {}, F = (o) => { try { return +V1.totalFoodProductionEquivalent(o, v) || 0; } catch (x) { return 0; } };
      row.pF[day] = r2(F({ food: pb.food || 0 })); row.pFish[day] = r2(F({ fish: pb.fish || 0 })); row.pMeat[day] = r2(F({ meat: pb.meat || 0 }));
      const o = Object.assign({}, pb); delete o.food; delete o.fish; delete o.meat; row.pFor[day] = r2(F(o));
      if (day % 5 === 0 || (day >= 170 && day <= 280)) row.cnt[day] = Object.assign({}, v.counts || {});
    }
  } catch (e) { H.err(e); }
  return r;
};
// ---- 조각(마을 · 장 · 대상 · 꼬리) 앞뒤 마을별 FE ----
const worldVs = (w) => (w && w.villages) || [];
const snap = (w) => { const m = new Map(); for (const v of worldVs(w)) m.set(v, feOf(v)); return m; };
function diffInto(w, s0, kPos, kNeg) {
  for (const v of worldVs(w)) { const a = s0.get(v); if (a == null) continue; const d = feOf(v) - a; if (!d) continue; const row = rowOf(v); if (!row || DAY <= 0) continue; if (kNeg) add(row, d > 0 ? kPos : kNeg, DAY, d > 0 ? d : -d); else add(row, kPos, DAY, d); }
}
const lastFeA = new Map();
const _P = V2.tickWorldV2Parts;
V2.tickWorldV2Parts = function (world) {
  const P = _P.apply(this, arguments);
  const vil = P.village, trs = P.tradeSteps, trd = P.trade, car = P.caravans, tail = P.tail;
  P.village = function (v) {
    const row = rowOf(v), fe0 = feOf(v), d0 = world.day;
    // 어제 이 마을 조각 앞 FE(feA)에서 오늘 조각 앞 FE 까지 = 하루 변화 · oth 는 아래서 닫는다
    const prev = lastFeA.get(v);
    if (row && prev != null && d0 > 1) { row._chg = row._chg || []; row._chg[d0 - 1] = fe0 - prev; }
    if (row) row.feA[d0] = r2(fe0);
    lastFeA.set(v, fe0);
    let r; IN++; try { r = vil.apply(this, arguments); } finally { IN--;
      try { const row2 = rowOf(v); if (row2) { row2.fe[d0] = r2(feOf(v)); const e = row2.eat[d0] || 0, ro = row2.rot[d0] || 0; const bi = (row2._bin && row2._bin[d0]) || 0; row2.bulk[d0] = r2(feOf(v) - fe0 + e + ro - bi); row2._bi = row2._bi || []; row2._bi[d0] = bi; row2._vil = row2._vil || []; row2._vil[d0] = feOf(v) - fe0; } } catch (x) { H.err(x); }
    }
    return r;
  };
  if (typeof trs === 'function') P.tradeSteps = function () {
    const g = trs.apply(this, arguments); let s0 = null; const nx = g.next.bind(g);
    g.next = function () { if (!s0) s0 = snap(world); const r = nx.apply(null, arguments); if (r && r.done) { try { diffInto(world, s0, 'trI', 'trO'); } catch (x) { H.err(x); } } return r; };
    return g;
  };
  if (typeof trd === 'function') P.trade = function () { const s0 = snap(world); const r = trd.apply(this, arguments); diffInto(world, s0, 'trI', 'trO'); return r; };
  P.caravans = function () { const s0 = snap(world); const r = car.apply(this, arguments); try { diffInto(world, s0, 'cvI', 'cvO'); } catch (x) { H.err(x); } return r; };
  P.tail = function () { const s0 = snap(world); const r = tail.apply(this, arguments); try { diffInto(world, s0, 'tail'); } catch (x) { H.err(x); } return r; };
  return P;
};
function save() {
  try {
    // oth = 하루 변화(조각 앞 → 다음 날 조각 앞) − (몸 + 마을조각 + 장 + 대상 + 꼬리)
    for (const id in rec.day) { const r = rec.day[id]; if (!r._chg) continue; for (let d = 1; d < r._chg.length; d++) { if (r._chg[d] == null) continue; const g = (k) => r[k][d] || 0; r.oth[d] = r2(r._chg[d] - (g('body') + g('bodyB') - ((r._bi && r._bi[d]) || 0) + (r._vil[d] || 0) + g('trI') - g('trO') + g('cvI') - g('cvO') + g('tail'))); } }
    const o = JSON.parse(JSON.stringify(rec, (k, v) => (k === '_chg' || k === '_vil' || k === '_bin' || k === '_bi') ? undefined : v));
    fs.writeFileSync(OUT, JSON.stringify(o));
  } catch (e) {}
}
process.on('exit', () => { save(); });
