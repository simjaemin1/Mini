'use strict';
// T1725 탐침 = T1720 탐침 그대로 + 나무 목표 생존 몫 항을 정본 `_t1725Subs` 로 읽음(켬 = 그날 바란 땔감 × 날 수) · 판 머리에 `T1725_WOOD_NEED`.
// T1720 탐침 = T1717 탐침 + 나무 장부(벰 · 땔감 · 집 · 그 밖 지음 · 생존 몫 당김 · 썩음 · 보냄 · 곳간) · 출생 · 떠남 마을-날 · 나무꾼 고름 길 번호(문 다섯 · 저울 맨 끝 · 배분 끝) · 그날 땔감 충당 · 잠자리 모자람 · 나무 값 · 나무 목표 항. 읽기만(세계 무변).
// T1692 탐침(= T1689 탐침 + 마을-날 출생 항(`_dpDebug` · `_kDbg` · `_natExp` · T1306 몫 · 문 표지) · 달력 곡선 H · 탄력(T1152 ①)) — 아래는 T1689 머리말 (= T1688 탐침 + 차례 번호 · 이긴 다리 남는 값 · 짐 수 · 그 받는 값의 뿌리(받는 곳 재고 바닥 0.1 · 상한) · 마을-날 출생 저울 h(T1555 가 읽는 값) · 직업 저울 하루 몫 · 남은 삶 날) — 아래는 T1688 머리말 (= T1687 탐침 + 곡식 다리의 상인 하루 몫 · 다리 날 · 낱개 kg ÷ 몸 짐 칸 · 판 머리에 손잡이 값) — 아래는 T1687 머리말(읽기만 · 세계 무변) — T1678 탐침(`계측/T1678_2026-12-06/probe.js`)의 칸 + 곡식 다리 항 · 받는 곳 식 안 값 · 후보 넷 · 광산6 직업.
//   판: `T1452_SHADOW=1`(앞날 장부만 곁에서 꾸림 — 읽는 자리 0 · 세계 같음은 판 수로 확인) — 후보 ㉮ 가 장부의 들어올 것을 읽는다.
const path = require('path'), fs = require('fs'), Module = require('module');
const OUT = process.env.PR_OUT || '/tmp/t1687_raw.json';
const GRAIN = new Set(['food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food']);
const SIM2 = path.join('sim', 'economy-sim-v2.js'), SIM1 = path.join('sim', 'economy-sim.js');
const _c = Module.prototype._compile;
function rep(c, a, b, tag) { const n = c.split(a).length - 1; if (n !== 1) { console.error('PROBE 자리 ' + n + '개: ' + tag); process.exit(3); } return c.replace(a, () => b); }
const G = 'globalThis.';
Module.prototype._compile = function (c, f) {
  if (f.endsWith(SIM2)) {
    // 덧붙임 ① 가르기(계측만 · 제품 무변): PR_REVERT=keep|post|ret — 남은 세 줄 가운데 고른 줄을 종전 글자로 되돌려 싣는다
    for (const k of (process.env.PR_REVERT || '').split(',').filter(Boolean)) {
      const M = { keep: ["const target = Math.max(_t1725Subs(a.v, r, subs), buffer);", "const target = Math.max(subs * _t1419Sub(a.v, r, 'ref'), buffer);", 1], post: ["tg = Math.max(_t1725Subs(a.v, r, subs), buf)", "tg = Math.max(subs * _t1419Sub(a.v, r, 'ref'), buf)", 2], ret: ["_t1725Subs(from, r, subs)", "subs * _t1419Sub(from, r, 'ref')", 1] }[k];
      const n = c.split(M[0]).length - 1; if (n !== M[2]) { console.error('PR_REVERT 자리 ' + n + ': ' + k); process.exit(3); }
      c = c.split(M[0]).join(M[1]); console.error('[PR_REVERT] ' + k + ' ×' + n);
    }
    c = rep(c, 'function tickDecay(v) {\n', 'function tickDecay(v) { const __w0 = (v.storage && v.storage.wood) || 0; ' + G + '__td && ' + G + '__td(v); __tdO(v); ' + G + '__tde && ' + G + '__tde(v, __w0); }\nfunction __tdO(v) {\n', 'td');
    c = rep(c, 'function tickSubsistence(v, day) {\n', 'function tickSubsistence(v, day) { const __w0 = (v.storage && v.storage.wood) || 0; __tsO(v, day); ' + G + '__tsb && ' + G + '__tsb(v, __w0 - ((v.storage && v.storage.wood) || 0)); }\nfunction __tsO(v, day) {\n', 'ts');
    c = rep(c, 'while (caravansLaunched + currentlyTrading < spareCap) {', 'while (caravansLaunched + currentlyTrading < spareCap) { ' + G + '__ti && ' + G + '__ti(a, day);', 'tw');
    c = rep(c, 'const candidates = _exportCandidatesV2(a, N);', 'const candidates = _exportCandidatesV2(a, N); ' + G + '__tc && ' + G + '__tc(a, candidates, !!(a.v.surplusEMA && a.v.surplusEMA.food < 0));', 'tc');
    c = rep(c, '          const totalProfit = profitPerUnit * N_units;', '          const totalProfit = profitPerUnit * N_units; ' + G + '__tl && ' + G + '__tl(cand.res, b, pFrom, transportCostPerUnit, expectedLossRatio, profitPerUnit, N_units, (a.v.surplusEMA && a.v.surplusEMA.food < 0) ? _destHasFood(b) : false, dist, b.prices[cand.res], lp.mv);', 'tl');
    c = rep(c, '      if (!best) break;', '      if (!best) { ' + G + '__tb && ' + G + '__tb(null, 0); break; }', 'tn');
    c = rep(c, '      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', '      ' + G + '__tb && ' + G + '__tb(best, lp.mv * tripDays * (1 - 0.5 * slack));\n      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', 'tb');
    c += '\nglobalThis.__V2={ctx:_targetCtxV2,target:_targetV2,price:_priceFromV2,K:_t1649K,phi:_t825FoodPer,lp:_legProfitPerUnit,TOL:FOOD_PULL_TOL,TAU:TAU,DEC:DECAY_V2,MIN:PRICE_ADJ_MIN,MAX:PRICE_ADJ_MAX,BASE:BASE_VALUE_V2,SUB:SUBSISTENCE_PER_NPC,UT:UTILITY_WEIGHT,EL:ELASTICITY,trip:travelDaysForDistance,on:()=>v1.T1649_PRICE_FLOW,TC:T1152_TC,t1725:_t1725Subs,sub1419:_t1419Sub,sg:subsGuard,CAL:T1152_CAL,cal1152:(typeof _t1152Cal==="function"?_t1152Cal:null),POOL:T1152_POOL,kg:(r)=>_t1136Kg(r)/_t1136CapKg()*haulMul(),CDS:CARAVAN_DAY_SPEED};\nconsole.error(\'[T1725 손잡이] \'+\' T1725_WOOD_NEED=\'+(v1.T1725_WOOD_NEED)+\' T1545_JOB_SCALE=\'+(process.env.T1545_JOB_SCALE||\'(없음)\')+\' T1555_BIRTH_SCALE=\'+v1.T1555_BIRTH_SCALE+\' T1306_BIRTH_GRADE=\'+v1.T1306_BIRTH_GRADE+\' \'+\' T1152_TC=\'+T1152_TC+\' T1152_CAL=\'+T1152_CAL+\' T1152_POOL=\'+T1152_POOL+\' T1649_PRICE_FLOW=\'+v1.T1649_PRICE_FLOW+\' T1297_BIRTH_FOOD=\'+v1.T1297_BIRTH_FOOD);\n';
  }
  if (f.endsWith(SIM1)) {
    c = rep(c, 'function allocRealCandidates(v, world, cands, ctx) {', 'function allocRealCandidates(v, world, cands, ctx) { return ' + G + '__arc ? ' + G + '__arc(__arcO, v, world, cands, ctx) : __arcO(v, world, cands, ctx); }\nfunction __arcO(v, world, cands, ctx) {', 'arc');
    c = rep(c, '  if (T1452_LEDGER) t1452Eat(v, _t52e - totalFoodEquivalent(v), foodGap);', '  ' + G + '__eat && ' + G + '__eat(v, foodNeed, foodGap);\n  if (T1452_LEDGER) t1452Eat(v, _t52e - totalFoodEquivalent(v), foodGap);', 'eat');
    c = rep(c, '  v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;\n', '  v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;\n  ' + G + '__fu && ' + G + '__fu(v, fuelNeed, strawFuel, _lowFuel, fuelFromWood);\n', 'fu');
    c = rep(c, '    let built = Math.min(houseDayBuild(v, _homeN, _fe),', '    let built = Math.min((' + G + '__hb ? ' + G + '__hb(v, houseDayBuild(v, _homeN, _fe), _HW, _HS, _live) : houseDayBuild(v, _homeN, _fe)),', 'hb');
    c = rep(c, '  v.storage.tool = Math.max(0, v.storage.tool - toolWear);\n', '  v.storage.tool = Math.max(0, v.storage.tool - toolWear);\n  ' + G + '__tw && ' + G + '__tw(v, toolWear);\n', 'tw2');
    c = rep(c, '  const _wear = N * CLOTH_WEAR_PC * (1 + 2 * (v._coldStress || 0));\n', '  const _wear = N * CLOTH_WEAR_PC * (1 + 2 * (v._coldStress || 0));\n  ' + G + '__cw && ' + G + '__cw(v, _wear, CLOTH_MAT_WARMTH_PER);\n', 'cw');
    c = rep(c, '  const _maintS = Math.min(v.storage.stone || 0, N * STONE_MAINT_PC);\n', '  const _maintS = Math.min(v.storage.stone || 0, N * STONE_MAINT_PC);\n  ' + G + '__sm && ' + G + '__sm(v, N * STONE_MAINT_PC, N * SALT_DAILY_PC);\n', 'sm');
    c = rep(c, 'function _cons(v, r, amt) { if (!(amt > 0)) return;', 'function _cons(v, r, amt) { if (!(amt > 0)) return; if (r === \'wood\' && ' + G + '__cn) ' + G + '__cn(v, amt);', 'cn');
    c = rep(c, '        _cons(v, \'wood\', built * _HW);   // ★flow-EMA(주거 목재)', '        _cons(v, \'wood\', built * _HW);   // ★flow-EMA(주거 목재)\n        ' + G + '__hw && ' + G + '__hw(v, built * _HW);', 'hw');
    c = rep(c, '    v.npcs.push(npc);\n    v.counts[newJob] = (v.counts[newJob] || 0) + 1;\n    v._dPAccum -= 1;', '    v.npcs.push(npc);\n    v.counts[newJob] = (v.counts[newJob] || 0) + 1;\n    ' + G + '__bn && ' + G + '__bn(v, newJob);\n    v._dPAccum -= 1;', 'bn');
    c = rep(c, '    let newJob; _t663Birth = true;', '    let newJob; _t663Birth = true; v.__bp = 1;', 'bp');
    c = rep(c, "      if (_w.lj === 0) return 'lumberjack';", "      if (_w.lj === 0) { v.__path = 'LJ1283a'; return 'lumberjack'; }", 'lj1');
    c = rep(c, "      if (_w.need > 0 && _w.perLJ / _w.need >= _food) return 'lumberjack';", "      if (_w.need > 0 && _w.perLJ / _w.need >= _food) { v.__path = 'LJ1283b'; return 'lumberjack'; }", 'lj2');
    c = rep(c, "_c.fuelDays < foodEquiv / N + t1197DieDays()) return 'lumberjack';", "_c.fuelDays < foodEquiv / N + t1197DieDays()) { v.__path = 'LJ1148'; return 'lumberjack'; }", 'lj3');
    c = rep(c, "        && hasSlot(v, 'lumberjack', cap, counts)) return 'lumberjack';\n    const foodOpts", "        && hasSlot(v, 'lumberjack', cap, counts)) { v.__path = 'LJ717'; return 'lumberjack'; }\n    const foodOpts", 'lj4');
    c = rep(c, "      && hasSlot(v, 'lumberjack', cap, counts)) return 'lumberjack';\n  // ★S1 석재", "      && hasSlot(v, 'lumberjack', cap, counts)) { v.__path = 'LJhouse'; return 'lumberjack'; }\n  // ★S1 석재", 'lj5');
    c = rep(c, "    if (_r.length > 0 && _r[0][0] === 'mason') { _t1580Stat.masonTop++; return 'mason'; }", "    if (_r.length > 0 && _r[0][0] === 'mason') { _t1580Stat.masonTop++; v.__path = 'scaleMason'; return 'mason'; }", 'sm2');
    c = rep(c, '  if (_cands.length > 0) return _cands[0][0];', '  if (_cands.length > 0) { v.__path = \'allocEnd\'; return _cands[0][0]; }', 'ae');
    c = rep(c, 'function actFromGranary(v, item, units, deferUse = false) {\n', 'function actFromGranary(v, item, units, deferUse = false) { const __r = __afgO(v, item, units, deferUse); if (item === \'wood\' && ' + G + '__afg) ' + G + '__afg(v, __r); return __r; }\nfunction __afgO(v, item, units, deferUse = false) {\n', 'afg');
    c = rep(c, 'function pickDeficitJob_rational(v, world) {', 'function pickDeficitJob_rational(v, world) { const __r = __pdjrO(v, world); ' + G + '__pk && ' + G + '__pk(v, __r); return __r; }\nfunction __pdjrO(v, world) {', 'pk');
    c = rep(c, '  if (npc._warDraft) return;\n  const oldJob = npc.currentJob;', '  if (npc._warDraft) return;\n  ' + G + '__sw && ' + G + '__sw(npc, newJob, day, v);\n  const oldJob = npc.currentJob;', 'sw');
    c = rep(c, '    if (foodOpts.length > 0) return foodOpts[0][0];\n', '    if (foodOpts.length > 0) { v.__path = \'famine\'; return foodOpts[0][0]; }\n', 'fam');
    c = rep(c, '    if (_r.length > 0 && _T1085_FOOD[_r[0][0]]) { _t1545Stat.foodPicks++; return _r[0][0]; }', '    if (_r.length > 0 && _T1085_FOOD[_r[0][0]]) { _t1545Stat.foodPicks++; v.__path = \'scale\'; v.__h = h1545; return _r[0][0]; }', 's1');
    c = rep(c, '    const _r = _t1545R = _t1545Ranked(v, world, counts, forageLandMean, cap, t1545Hunger(v, foodEquiv));', '    const h1545 = t1545Hunger(v, foodEquiv); const _r = _t1545R = _t1545Ranked(v, world, counts, forageLandMean, cap, h1545); v.__h = h1545;', 's0');
    c = rep(c, '  if (_t1545R && _t1545R.length > 0) return _t1545R[0][0];', '  if (_t1545R && _t1545R.length > 0) { v.__path = \'scaleEnd\'; return _t1545R[0][0]; }', 's2');
    c += '\nglobalThis.__V1={dIT:derivedInputTarget,bIT:buildInputTarget,opp:opportunityCost,fb:JOBS.fisher.base,fab:JOBS.farmer.base,hunger:t1545Hunger,dayP:t1206DayP,In:_t1452In,Cv:_t1452Cv,Year:_t1437Year,Parts:_t1419Parts,Cal:_t1149C,tfe:totalFoodEquivalent,T86:T86_GROUP,W:T86_W};\n';
  }
  return _c.call(this, c, f);
};
const VI = new Map(); const vName = []; function vi(v) { let i = VI.get(v.name); if (i === undefined) { i = vName.length; VI.set(v.name, i); vName.push(v.name); } return i; }
let DAY = 0;
const vd = [];      // [d, vi, N, foodEq, deadDelta, deadAllDelta, ...food 식 칸]
const lastDead = new Map(), lastAll = new Map();
const eatY = new Map();   // vi → [need, gap] 어제(끼니 줄)
const eatT = new Map();
globalThis.__eat = function (v, need, gap) { const i = vi(v); const o = eatT.get(i) || [0, 0]; o[0] += need || 0; o[1] += Math.max(0, gap || 0); eatT.set(i, o); };
// ── 먹을 것 식 안 값(켬 꼴 · T · 듦 바꿔 끼울 수 있게 — _t1649K 를 그대로 옮김) ──
function Kx(v, T, inflowTot, shortMul) {
  const X = globalThis.__V2, V1 = globalThis.__V1; const N = v.npcs.length || 1;
  const Y = v._t1649Y || {}, Gp = V1.T86, W = V1.W, sg = {}; let S = 0, Ss = 0, Sf = 0;
  for (const r in Gp) {
    const phi = X.phi(v, r); if (!(phi > 0)) continue;
    const xs = phi * Math.max(0, v.storage[r] || 0) * Math.pow(1 - (X.DEC[r] || 0), T), xf = phi * (Y[r] || 0) * T;
    Ss += xs; Sf += xf; const x = xs + xf; if (x > 0) { sg[Gp[r]] = (sg[Gp[r]] || 0) + x; S += x; }
  }
  const m = {}; let nm = 0;
  for (const g in W) { const s = S > 0 ? (sg[g] || 0) / S : 0; m[g] = W[g] / (W[g] + s); nm += s * m[g]; }
  if (nm > 0) for (const g in m) m[g] /= nm;
  let S2 = S; if (inflowTot != null) S2 = Ss + inflowTot;
  const Tc = (X.SUB.food || 0) * N * T * (shortMul || 1);
  const util = X.UT.food || 0.1, maxAdj = Math.min(X.MAX, 10 * Math.pow(10, util * 2)), e = X.EL.food || 1.0;
  const adj = Math.pow(Tc / Math.max(S2, 1e-9), e);
  return { T, Tc, S: S2, Ss, Sf, m: m.grain, e, maxAdj, adj, cl: adj <= X.MIN ? -1 : adj >= maxAdj ? 1 : 0, pg: (X.BASE.food || 1) * m.grain * Math.max(X.MIN, Math.min(maxAdj, adj)) };   // pg = 식량 1 단위(φ = 1)의 곡식 값
}
function ledgerIn(v, T) {   // 앞날 장부(T1452)가 내다본 오늘 뒤 T 날의 들어올 것(식량 환산 · ⓐ 밭 + ⓑ 지난 해 같은 날 흐름 + ⓒ 길 위)
  const V1 = globalThis.__V1; const R = v._t1452; if (!R) return null;
  const d0 = R.d; const Y = V1.Year(d0), F = R.hL < Y ? V1.Parts(v, d0) : null, Cal = V1.Cal();
  const cv = V1.Cv(v, d0); let s = 0, sc = 0;
  for (let k = 1; k <= T; k++) { const d = d0 + k; const ss = Cal && typeof Cal.seasonOf === 'function' ? Cal.seasonOf(d) : 'spring'; s += V1.In(v, R, d, d0, Y, F, ss, cv); sc += (cv[d] || 0); }
  return [s, sc];
}
const vdK = new Map();   // `${d}|${vi}` → 식 칸(받는 곳 · 파는 곳이 같이 읽음)
function rtrip(v) { if (v.__rt != null) return v.__rt; const X = globalThis.__V2; const w = v._world; const L = (v._near20 || []).map((b) => { const dd = require(path.resolve('sim/economy-sim.js')).villageDist(v, b); return X.trip(dd) * 2; }).filter((x) => isFinite(x)).sort((a, b) => a - b); if (!L.length) return 30; v.__rt = L[Math.floor(L.length / 2)]; return v.__rt; }

// ── T1713 바란 양(먹지 않는 생존 몫 품목) — 그날 쓰임 자리가 셈한 양(못 채운 것까지) ──
const NEEDI = ['wood', 'stone', 'tool', 'salt', 'hide', 'leather', 'fur', 'cotton', 'flax', 'hemp'];
const ndCur = new Map(); const nd = [];
function ndOf(v) { const i = vi(v); let o = ndCur.get(i); if (!o) { o = { fu: null, hb: null, tw: null, cw: null, sm: null }; ndCur.set(i, o); } return o; }
globalThis.__fu = function (v, need, straw, low, wood) { if (!v || !v.name) return; ndOf(v).fu = [need, straw, low, wood]; };
globalThis.__hb = function (v, h, HW, HS, live) { if (v && v.name) ndOf(v).hb = [h, HW, HS, live ? 1 : 0]; return h; };
globalThis.__tw = function (v, w) { if (v && v.name) ndOf(v).tw = w; };
globalThis.__cw = function (v, w, per) { if (v && v.name) ndOf(v).cw = [w, per]; };
globalThis.__sm = function (v, st, sa) { if (v && v.name) ndOf(v).sm = [st, sa]; };
function ndFlush(v, d) {
  const i = vi(v); const o = ndCur.get(i) || {}; ndCur.delete(i);
  const E = v._consEMA || {}, S = v.storage || {};
  const r4 = (x) => x == null ? null : +(+x).toPrecision(4);
  nd.push([d, i, v.npcs.length, r4(v._coldStress || 0), r4(v._fuelCov), o.fu ? o.fu.map(r4) : null, o.hb ? o.hb.map(r4) : null, r4(o.tw), o.cw ? o.cw.map(r4) : null, o.sm ? o.sm.map(r4) : null, NEEDI.map((r) => r4(E[r] || 0)), NEEDI.map((r) => r4(S[r] || 0)), r4(v.housing), (v.counts && v.counts.tailor) || 0]);
}
const vx = []; let EREM = null;
function erem(V1) { if (EREM) return EREM; EREM = []; for (let a = 0; a <= 120; a++) { let s = 1, e = 0; for (let t = 0; t < 365 * 130 && s > 1e-4; t++) { s *= 1 - V1.dayP(a + t / 365); e += s; } EREM.push(e); } return EREM; }
globalThis.__td = function (v) {
  if (!v || !v.name || !v._world) return;
  try { ndFlush(v, Math.floor(v._world.day || 0)); } catch (e) { }   // T1152 ① 의 가짜 마을(`_t1152Rho` 가 정본 tickDecay 를 부름)은 안 센다
  try { const V1 = globalThis.__V1; if (V1) { const E = erem(V1); const ages = v.npcs.map((p) => E[Math.max(0, Math.min(120, Math.floor(+p.age || 0)))]).sort((x, y) => x - y); const dbg = v._dpDebug || {}, kd = v._kDbg || {}; const X2 = globalThis.__V2; let HC = null; try { if (X2 && X2.CAL && X2.cal1152) { const cc = X2.cal1152(Math.floor((v._world && v._world.day) || 0)); HC = [+(+cc.H).toPrecision(4), +(+cc.e).toPrecision(4)]; } } catch (e) { }
    vx.push([Math.floor((v._world && v._world.day) || 0), vi(v), +V1.hunger(v).toPrecision(4), v.__jv != null ? +v.__jv.toPrecision(4) : null, ages.length ? Math.round(ages[ages.length >> 1]) : null, [dbg.K, dbg.logi, dbg.hunger, dbg.health, dbg.happy, dbg.prestige, dbg.gated ? 1 : 0, dbg.dP, v._natExp != null ? +(+v._natExp).toPrecision(4) : null, v._t1306R != null ? +(+v._t1306R).toPrecision(4) : null, v._t1297Gate ? 1 : 0, kd.slot, kd.prod, kd.fuel, v.housing != null ? +(+v.housing).toPrecision(4) : null], HC, v._fuelCov != null ? +(+v._fuelCov).toPrecision(4) : null]); } } catch (e) { }
  const w = v._world; const d = Math.floor((w && w.day) || 0); DAY = d;
  const X = globalThis.__V2, V1 = globalThis.__V1; if (!X || !V1) return;
  const i = vi(v), N = v.npcs.length;
  const dead = v._fdDeadTot || 0, dd = dead - (lastDead.get(i) || 0); lastDead.set(i, dead);
  const all = v._deadTot || 0, da = all - (lastAll.get(i) || 0); lastAll.set(i, all);
  const fe = V1.tfe(v);
  const et = eatT.get(i) || [0, 0]; eatT.set(i, [0, 0]); eatY.set(i, et);
  // 식 안 값 — 지금(켬 꼴 T = 30) · ㉮ 듦 = 장부 · ㉯ 모자람 · ㉰ T = 왕복(가운데 이웃) · ㉱ 옛 꼴(끔 식)
  let row = null;
  try {
    const T = 30, k0 = Kx(v, T); const L = ledgerIn(v, T);
    const ka = L ? Kx(v, T, L[0]) : null;
    const sh = et[0] > 0 ? 1 + et[1] / et[0] : 1; const kb = Kx(v, T, null, sh);
    const rt = rtrip(v); const kc = Kx(v, rt);
    const c0 = X.ctx(v); c0._t1649NoFlow = true; const To = X.target(v, 'food', c0); const po = X.price(To);
    const adjo = Math.pow(To.target / To.sEff, To.e);
    row = [k0.Tc, k0.Ss, k0.Sf, k0.m, k0.e, k0.adj, k0.cl, k0.pg, ka ? ka.pg : null, ka ? ka.cl : null, L ? L[0] : null, L ? L[1] : null, kb.pg, kb.cl, sh, kc.pg, kc.cl, rt, po, adjo <= X.MIN ? -1 : adjo >= To.maxAdj ? 1 : 0, To.target, To.sEff, To.base];
    vdK.set(d + '|' + i, row);
  } catch (e) { console.error('td', e && e.message); }
  const cn = v.counts || {}; const P = v.dailyProductionBuf || {};
  const pg = { grain: 0, fish: 0, meat: 0, other: 0 };
  for (const r in P) { const p = X.phi(v, r); if (!(p > 0) || !(P[r] > 0)) continue; const g = V1.T86[r]; const k = g === 'grain' ? 'grain' : g === 'fish' ? 'fish' : g === 'meat' ? 'meat' : 'other'; pg[k] += p * P[r]; }
  vd.push([d, i, N, +fe.toFixed(2), dd, da, +et[0].toFixed(2), +et[1].toFixed(2), cn.farmer || 0, cn.fisher || 0, cn.hunter || 0, cn.forager || 0, cn.lumberjack || 0, cn.miner || 0, +pg.grain.toFixed(2), +pg.fish.toFixed(2), +pg.meat.toFixed(2), +pg.other.toFixed(2), row]);
};
// ── T1720 나무 장부 · 출생 · 떠남(마을-날) ──
const wcur = new Map(); const wl = [];
function wOf(v) { const i = vi(v); let o = wcur.get(i); if (!o) { o = { cn: 0, hw: 0, crew: 0, sub: 0, ship: 0, bn: 0, bnLJ: 0, fu: null }; wcur.set(i, o); } return o; }
globalThis.__cn = function (v, a) { if (v && v.name && v._world) wOf(v).cn += a; };
globalThis.__afg = function (v, a) { if (v && v.name && v._world && a > 0) wOf(v).crew += a; };
globalThis.__hw = function (v, a) { if (v && v.name && v._world) wOf(v).hw += a; };
globalThis.__tsb = function (v, a) { if (v && v.name && v._world) wOf(v).sub += a; };
globalThis.__bn = function (v, j) { if (v && v.name && v._world) { const o = wOf(v); o.bn++; if (j === 'lumberjack') o.bnLJ++; } };
const __fu0 = globalThis.__fu;
globalThis.__fu = function (v, need, straw, low, wood) { __fu0(v, need, straw, low, wood); if (v && v.name && v._world) wOf(v).fu = [need, straw, low, wood]; };
globalThis.__tde = function (v, w0) {
  if (!v || !v.name || !v._world) return;
  const i = vi(v), o = wOf(v); wcur.delete(i);
  const r4 = (x) => x == null ? null : +(+x).toPrecision(5);
  const P = v.dailyProductionBuf || {}; const w1 = (v.storage && v.storage.wood) || 0;
  const dg = v._dpDebug || {};
  wl.push([Math.floor(v._world.day || 0), i, v.npcs.length, r4(P.wood || 0), o.fu ? r4(o.fu[3]) : null, r4(o.hw), r4(o.cn), r4(o.sub), r4(w0 - w1), r4(o.ship), r4(w1), o.bn, o.bnLJ, v._emigTot || 0, v._deadTot || 0, v._fdDeadTot || 0, r4(v.housing), r4(v._coldStress || 0), r4(v._fuelCov), dg.gated ? 1 : 0, v._t1306R != null ? r4(v._t1306R) : null, (v.counts && v.counts.lumberjack) || 0, o.fu ? r4(o.fu[0]) : null, v._natDeadTot || 0, r4(dg.dP), v._t1297Gate ? 1 : 0, r4(o.crew), (() => { try { return woodTerms(v); } catch (e) { return null; } })()]);
};
function woodTerms(v) {   // 나무 목표 항(생존 몫 × 날 · 지난 쓰임(가드 표지) · 파생 · 지음) · 값 ÷ 바탕
  const X = globalThis.__V2, V1 = globalThis.__V1; const N = v.npcs.length || 1; const r4 = (x) => (x == null || !isFinite(x)) ? null : +(+x).toPrecision(4);
  const subsT = X.t1725(v, 'wood', (X.SUB.wood || 0) * N);
  const flowRaw = ((v._consEMA || {}).wood || 0) * 30; const guard = X.sg('wood', 'price') ? 1 : 0;
  const dT = V1.dIT(v, 'wood'), bT = V1.bIT(v, 'wood');
  const T = X.target(v, 'wood', X.ctx(v)); const pr = X.price(T);
  return [r4(subsT), r4(flowRaw), guard, r4(dT), r4(bT), r4(T.target), r4(T.sEff), r4(pr / (X.BASE.wood || 1.67))];
}
// ── 고리 ──
let cur = null; const legs = []; const it = []; const it2 = []; const it3 = [];
const kOf = new Map();
globalThis.__ti = function (a, day) { const kk = day + '|' + vi(a.v); const k = kOf.get(kk) || 0; kOf.set(kk, k + 1); cur = { a, ai: vi(a.v), day, k, cands: null, L: [], crisis: false }; };
globalThis.__tc = function (a, cands, crisis) { if (cur) { cur.cands = cands; cur.crisis = crisis; } };
globalThis.__tl = function (r, b, pFrom, tc, loss, ppu, n, food, dist, pToRaw, mv) {
  if (!cur) return; const X = globalThis.__V2; const pte = (ppu + pFrom * (1 + X.TAU) + tc) / ((1 - X.TAU) * (1 - loss));
  const L = { r, b: b.v, bi: vi(b.v), pFrom, pte, pToRaw, tc, loss, n, prof: ppu * n, food, dist };
  cur.L.push(L);
  if (GRAIN.has(r) && !process.env.PR_NOLEGS) legs.push([cur.day, cur.ai, L.bi, r, +dist.toFixed(1), +X.phi(cur.a.v, r).toPrecision(4), +pFrom.toPrecision(5), +pToRaw.toPrecision(5), +pte.toPrecision(5), +tc.toPrecision(5), +loss.toPrecision(4), +n.toPrecision(4), +(ppu * n).toPrecision(5), +(+mv || 0).toPrecision(5), +(dist / X.CDS).toPrecision(4), +X.kg(r).toPrecision(4), cur.k]);
};
function pickBest(Ls, crisis, profOf) {
  const X = globalThis.__V2; let best = null, bestF = null;
  for (const L of Ls) { const p = profOf(L); if (!(p > 0)) continue; if (!best || p > best.p) best = { L, p }; if (crisis && L.food && (!bestF || p > bestF.p)) bestF = { L, p }; }
  if (best && crisis && bestF && bestF !== best && bestF.p >= best.p * X.TOL) best = bestF;
  return best;
}
// 후보 값(받는 곳 · 그날) ÷ 지금 받는 곳 값 — 받는 값만 바꾼다. 켬 판에서만 뜻(곡식 품목 · φ 는 상쇄).
function candRatio(b, ci) {
  const row = vdK.get((DAY) + '|' + vi(b)) || vdK.get((DAY - 1) + '|' + vi(b)); if (!row) return null;
  const now = row[7]; if (!(now > 0)) return null;
  const v = [row[8], row[12], row[15], row[18]][ci]; if (v == null) return null;
  return (ci === 3 ? v / (row[22] || 1) : v) / now;   // ㉱ 옛 꼴은 'food' 값(φ 1) 그대로 · 나머지는 식량 1 단위 곡식 값
}
globalThis.__tb = function (best, thr) {
  if (!cur) return; const X = globalThis.__V2; const c = cur; cur = null;
  try { const gc = (c.cands || []).filter((x) => GRAIN.has(x.res)); const gl = c.L.filter((L) => GRAIN.has(L.r)); const gp = gl.filter((L) => L.prof > 0);
    fc.push([c.day, c.ai, gc.length, +gc.reduce((s, x) => s + (x.surplus || 0), 0).toPrecision(4), (c.cands || []).length, gl.length, gp.length, best && GRAIN.has(best.cand.res) ? 1 : 0, best && GRAIN.has(best.cand.res) && best.profit > thr ? 1 : 0, gp.length ? +Math.max(...gp.map((L) => L.prof)).toPrecision(4) : 0, best ? +best.profit.toPrecision(4) : 0, +thr.toPrecision(4)]); } catch (e) { }
  const launched = !!(best && best.profit > thr);
  if (launched && best.cand.res === 'wood') { try { wOf(c.a.v).ship += best.N_units; } catch (e) { } }
  const row = [c.day, c.ai, best ? best.cand.res : null, launched ? 1 : 0, best ? vi(best.b.v) : -1, +thr.toPrecision(5)];
  it2.push(best && launched ? +best.N_units.toPrecision(4) : 0);
  let root = null;
  if (best) { try { const fl = (v, r) => { const T = X.target(v, r, X.ctx(v)); const adj = Math.pow(T.target / T.sEff, T.e); return [T.sEff <= 0.1 + 1e-12 ? 1 : 0, adj >= T.maxAdj ? 1 : adj <= X.MIN ? -1 : 0]; }; root = [fl(best.b.v, best.cand.res), fl(c.a.v, best.cand.res)]; } catch (e) { } }
  it3.push([c.k, best ? +best.profit.toPrecision(5) : 0, best ? +best.N_units.toPrecision(4) : 0, best ? +best.pFrom.toPrecision(5) : 0, best ? +best.pTo.toPrecision(5) : 0, root, best ? +X.phi(c.a.v, best.cand.res).toPrecision(4) : 0]);
  for (let ci = 0; ci < 4; ci++) {
    const cache = new Map();
    const cf = pickBest(c.L, c.crisis, (L) => { if (!GRAIN.has(L.r)) return L.prof; let q = cache.get(L.bi); if (q === undefined) { q = candRatio(L.b, ci); cache.set(L.bi, q); } if (q == null) return L.prof; return X.lp(L.pFrom, L.pte * q, L.tc, L.loss) * L.n; });
    row.push(cf ? cf.L.r : null, cf && cf.p > thr ? 1 : 0, cf ? cf.L.bi : -1, cf ? +cf.L.n.toPrecision(4) : 0);
  }
  it.push(row);
};
// ── 광산6 직업 저울(실현 배분이 읽은 값) ──
const fc = []; const jobs = []; const pt = []; const pk = []; const swl = [];
globalThis.__pk = function (v, r) { if (v && v.name) { const L = v.land || {}, c = v.counts || {}, r4 = (x) => (x == null || !isFinite(x)) ? null : +(+x).toPrecision(4); let fe = null; try { fe = globalThis.__V1.tfe(v) / Math.max(1, v.npcs.length); } catch (e) { } pk.push([(v._world && v._world.day) || 0, vi(v), r || null, r4(v._fishRawLast), r4(L.fishSustain), c.fisher || 0, c.farmer || 0, r4(L.water), r4(L.fertility), r4(fe), v.__arcSeen === v.__pkN ? 0 : 1, v.__path || null, v.__h != null ? +(+v.__h).toPrecision(4) : null, r4(v._fuelCov), r4(v.npcs.length - (v.housing || 0)), r4(v._coldStress || 0), v.__bp ? 1 : 0, (r === 'lumberjack') ? (() => { try { return woodTerms(v); } catch (e) { return String(e && e.message); } })() : null]); v.__path = null; v.__h = null; v.__bp = 0; v.__pkN = (v.__pkN || 0) + 1; v.__arcSeen = v.__pkN; } };
globalThis.__sw = function (npc, nj, day, v) { if (v && v.name) { let oc = null; try { oc = +globalThis.__V1.opp(npc, v, null).toPrecision(4); } catch (e) { } swl.push([day, vi(v), String(npc.id), npc.currentJob, nj, (v._dbgSwitch && v._dbgSwitch.day === day) ? v._dbgSwitch.need : null]); } };
globalThis.__arc = function (O, v, world, cands, ctx) {
  const res = O(v, world, cands, ctx);
  if (ctx && !ctx.noFold) { try { let t = 0; for (const x of (res || [])) if (Array.isArray(x) && +x[1] > t) t = +x[1]; v.__jv = ctx.period > 0 ? t / ctx.period : null; } catch (e) { } }
  if (ctx && !ctx.noFold && v && v.name) v.__arcSeen = -1;
  if (ctx && !ctx.noFold && v && v.name) { try {
    const JB = ['farmer', 'fisher', 'hunter', 'forager'], g = {}, o = {};
    for (const x of (cands || [])) g[x[0]] = +x[1]; for (const x of (res || [])) o[x[0]] = +x[1];
    const e = v._allocEma || {}, L = v.land || {}, cc = ctx.counts || {}, r4 = (x) => (x == null || !isFinite(x)) ? null : +(+x).toPrecision(4);
    pt.push([(world && world.day) || 0, vi(v), JB.map((j) => cc[j] || 0), JB.map((j) => r4(g[j])), JB.map((j) => r4(o[j])), [r4(ctx.w('food')), r4(ctx.w('fish')), r4(ctx.w('meat'))], [r4(e.food), r4(e.fish), r4(e.meat)], [r4(v._fishRawLast), r4(L.fishSustain), r4(L.water), r4(L.fertility), r4(L.game)], ctx.period, Object.keys(e).filter((k) => (e[k] || 0) > 0 && /fish|pollock|salmon|cod|herring|sardine|anchovy|trout|carp|shrimp|crab|oyster|octopus|squid|seaweed/.test(k)).length]);
  } catch (er) { } }
  if (ctx && !ctx.noFold && /^광산6$|^농촌11$|^광산1$/.test(v.name)) { try { jobs.push([(world && world.day) || 0, v.name, (res || []).map((x) => [x[0], +(+x[1]).toPrecision(4)])]); } catch (e) { } }
  return res;
};
process.on('exit', () => { fs.writeFileSync(OUT, JSON.stringify({ vName, wl, wlCols: 'd vi N felled fuelWood houseWood consWood subsDraw decay ship stock births birthsLJ emigTot deadTot fdDeadTot housing cold fuelCov gated t1306R lj fuelNeed natDeadTot dP t1297Gate crewWood(전날 크루 — 랩 집터 `actFromGranary`) woodTerms[subsT flowRaw guard derivT buildT target sEff price/base](그날 썩음 뒤)', pkCols: 'd vi pick fishRaw S nFisher nFarmer water fert fe/N viaAlloc path h fuelCov N-housing cold birth woodTerms[subsT flowRaw guard derivT buildT target sEff price/base]', vd, legs, it, it2, it3, vx, jobs, nd, NEEDI, pt, pk, swl, fc, cols: { vd: 'd vi N fe dead deadAll need gap farmer fisher hunter forager lumberjack miner pGrain pFish pMeat pOther row', row: 'Tc Ss Sf m e adj cl pg pgA clA ledIn ledCv pgB clB sh pgC clC rt pOld clOld tOld sOld bOld', legs: 'd a b r dist phi pFrom pToRaw pte tc loss n prof mv days kgcap', it: 'd a res launched b thr [cfRes cfL cfB cfN]×4(㉮㉯㉰㉱)' } })); });
