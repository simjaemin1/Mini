'use strict';
// T1678 탐침(읽기만 · 세계 무변 — 고리에서 값을 읽고 세계 상태를 안 바꾼다) — 시드 1020 × 200날, 끔 · 켬 한 판씩.
//   ① 첫째 화물 고리(T1136 바구니 끔 = 기본)의 문마다 곡식 후보가 남는가: 고리 앞(여유 일손) · 내보낼 몫 · 닿는 이웃 · 남는 값 > 0 · 최고 · 기회비용 문
//   ② 마을-날: 인구 · 곳간 식량 환산 · 굶어 죽음 · 받은 먹을 것(식량 환산) · 제 산출(식량 환산)
//   ③ 이긴 다리(품목 · 값 차 · 그때 나무 값이 바닥 · 상한 · 재고 바닥 0.1 에 있었나) · 그 자리 곡식 다리 가장 좋은 것
//   ④ 나무 · 소금 · 연장 — 지금 값 ↔ 같은 꼴(같은 T · 쓸 양 ÷ (T 뒤 곳간 + T 동안 듦) · 바닥 0.1 걷음)
//   ⑤ 그 꼴로 같은 다리 목록을 다시 골랐을 때 이기는 품목(원자료 위 · 판 아님)
//   ⑥ T1637 저울의 먹는 값 × 식단 몫 m_g 를 곱했을 때 직업 저울(실현 배분)의 1등이 갈리는 마을-날
const path = require('path'), fs = require('fs'), Module = require('module');
const OUT = process.env.PR_OUT || '/tmp/t1678_raw.json';
const GRAIN = new Set(['food', 'wheat', 'rice', 'barley', 'millet', 'cooked_food']);
const NF = ['wood', 'salt', 'tool'];
const SIM2 = path.join('sim', 'economy-sim-v2.js'), SIM1 = path.join('sim', 'economy-sim.js');
const _c = Module.prototype._compile;
function rep(c, a, b, tag) { const n = c.split(a).length - 1; if (n !== 1) { console.error('PROBE 자리 ' + n + '개: ' + tag); process.exit(3); } return c.replace(a, () => b); }
const G = 'globalThis.';
Module.prototype._compile = function (c, f) {
  if (f.endsWith(SIM2)) {
    c = rep(c, 'function tickDecay(v) {\n', 'function tickDecay(v) {\n  ' + G + '__td && ' + G + '__td(v);\n', 'td');
    c = rep(c, 'while (caravansLaunched + currentlyTrading < spareCap) {', G + '__tw && ' + G + '__tw(a, day, spareCap, currentlyTrading);\n    while (caravansLaunched + currentlyTrading < spareCap) { ' + G + '__ti && ' + G + '__ti(a, day);', 'tw');
    c = rep(c, 'const candidates = _exportCandidatesV2(a, N);', 'const candidates = _exportCandidatesV2(a, N); ' + G + '__tc && ' + G + '__tc(a, candidates, _crisisA0(a));', 'tc');
    c = rep(c, '          const totalProfit = profitPerUnit * N_units;', '          const totalProfit = profitPerUnit * N_units; ' + G + '__tl && ' + G + '__tl(cand.res, b, pFrom, transportCostPerUnit, expectedLossRatio, profitPerUnit, N_units, (a.v.surplusEMA && a.v.surplusEMA.food < 0) ? _destHasFood(b) : false);', 'tl');
    c = rep(c, '      if (!best) break;', '      if (!best) { ' + G + '__tb && ' + G + '__tb(null, 0); break; }', 'tn');
    c = rep(c, '      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', '      ' + G + '__tb && ' + G + '__tb(best, lp.mv * tripDays * (1 - 0.5 * slack));\n      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;', 'tb');
    c = rep(c, 'function _t1637Sold(c, r, q, day) {', 'function _t1637Sold(c, r, q, day) { ' + G + '__rcv && ' + G + '__rcv(c.to, r, q);', 'rcv');
    c = rep(c, '  c.from.storage[res] = (c.from.storage[res] || 0) + received;', '  c.from.storage[res] = (c.from.storage[res] || 0) + received; ' + G + '__rcv && ' + G + '__rcv(c.from, res, received);', 'rcvB');
    c = rep(c, '        c.from.storage[c._returningRes2] = (c.from.storage[c._returningRes2] || 0) + received2;', '        c.from.storage[c._returningRes2] = (c.from.storage[c._returningRes2] || 0) + received2; ' + G + '__rcv && ' + G + '__rcv(c.from, c._returningRes2, received2);', 'rcvB2');
    c += '\nfunction _crisisA0(a) { return !!(a.v.surplusEMA && a.v.surplusEMA.food < 0); }\nglobalThis.__V2={exp:_exportCandidatesV2,ctx:_targetCtxV2,target:_targetV2,price:_priceFromV2,K:_t1649K,phi:_t825FoodPer,lp:_legProfitPerUnit,TOL:FOOD_PULL_TOL,TAU:TAU,DEC:DECAY_V2,MIN:PRICE_ADJ_MIN,T1152_CAL:T1152_CAL,cal:(typeof _t1152Cal==="function"?_t1152Cal:null)};\n';
  }
  if (f.endsWith(SIM1)) {
    c = rep(c, 'function allocRealCandidates(v, world, cands, ctx) {', 'function allocRealCandidates(v, world, cands, ctx) { return ' + G + '__arc ? ' + G + '__arc(__arcO, v, world, cands, ctx) : __arcO(v, world, cands, ctx); }\nfunction __arcO(v, world, cands, ctx) {', 'arc');
    c = rep(c, "const eat = storageFoodPer(v, r) * W('food');", "const eat = storageFoodPer(v, r) * W('food') * (" + G + "__mmOn ? " + G + "__mm(v, r) : 1);", 'mm');
  }
  return _c.call(this, c, f);
};
// ── 상태 ──
const VI = new Map(); const vName = []; function vi(v) { let i = VI.get(v.name); if (i === undefined) { i = vName.length; VI.set(v.name, i); vName.push(v.name); } return i; }
let DAY = 0;
const vd = [];                // [d, vi, N, foodEq, deadDelta, rcvFood, ownFood]
const lastDead = new Map(), rcvToday = new Map();
const nf = [];                // [d, vi, item, oldP, oldClamp(0/−1/+1), sFloor(0/1), newP_ema, clamp_ema, newP_decl, clamp_decl, U_ema, U_decl, stock, Y]
const nfRatio = new Map();    // `${vi}|${r}` → { d, U, Ud, Y }
const iters = [];             // per iteration summary
const pairs = new Map();      // `${d}|${a}|${b}` → max grain stage (1 cand · 2 닿음 · 3 남는 값 · 4 최고 · 5 떠남)
const aday = new Map();       // `${d}|${a}` → { w: spare-trading, it: n, cand: grain in cands (any iter) }
const funnel = {};            // grain item → stage counts (per a-iteration-item)
let cur = null;
function tdays(day) { const X = globalThis.__V2; return X.T1152_CAL && X.cal ? X.cal(day).H : 30; }
function phiSum(v, m) { const X = globalThis.__V2; let s = 0; for (const r in m) { const p = X.phi(v, r); if (p > 0 && m[r] > 0) s += p * m[r]; } return s; }
function nfNew(v, r, T, Tdays, U) {
  const X = globalThis.__V2;
  const st = r === 'tool' ? ['tool', 'bronze_tool', 'iron_tool'].reduce((s, k) => s + Math.max(0, v.storage[k] || 0), 0) : Math.max(0, v.storage[r] || 0);
  const Y = (v.dailyProductionBuf && v.dailyProductionBuf[r]) || 0;
  const S = st * Math.pow(1 - (X.DEC[r] || 0), Tdays) + Y * Tdays;
  const P = { base: T.base, e: T.e, target: U * Tdays, sEff: Math.max(S, 1e-9), maxAdj: T.maxAdj };
  const adj = Math.pow(P.target / P.sEff, P.e);
  return [X.price(P), adj <= X.MIN ? -1 : adj >= P.maxAdj ? 1 : 0, st, Y];
}
function declU(v, r) {
  const N = v.npcs.length || 1;
  if (r === 'wood') return 0.05 * N;    // v2 SUBSISTENCE_PER_NPC.wood(주거) — 땔감은 v1 _cons 로만 잡힌다(정본 수 없음)
  if (r === 'salt') return 0.01 * N;    // v1 SALT_DAILY_PC
  if (r === 'tool') { const f = (v.counts && v.counts.farmer) || 0; return f * 0.02 + Math.max(0, N - f) * 0.01; }   // v1 DAILY_TOOL_WEAR_PER_FARMER · OTHER
  return 0;
}
globalThis.__td = function (v) {
  const w = v._world; const d = Math.floor((w && w.day) || 0); DAY = d;
  const X = globalThis.__V2; if (!X) return;
  const i = vi(v), N = v.npcs.length;
  const dead = v._fdDeadTot || 0, dd = dead - (lastDead.get(i) || 0); lastDead.set(i, dead);
  let fe = 0; try { fe = require(path.resolve('sim/economy-sim.js')).totalFoodEquivalent(v); } catch (e) { fe = -1; }
  const own = phiSum(v, v.dailyProductionBuf || {});
  vd.push([d, i, N, +fe.toFixed(2), dd, +(rcvToday.get(i) || 0).toFixed(2), +own.toFixed(2)]); rcvToday.set(i, 0);
  try {
    const c2 = X.ctx(v), Td = tdays(d);
    for (const r of NF) {
      const T = X.target(v, r, c2); if (!T) continue;
      const adj = Math.pow(T.target / T.sEff, T.e);
      const U = ((v._consEMA || {})[r] || 0), Ud = declU(v, r);
      const a = nfNew(v, r, T, Td, U), b = nfNew(v, r, T, Td, Ud);
      nf.push([d, i, NF.indexOf(r), +X.price(T).toPrecision(5), adj <= X.MIN ? -1 : adj >= T.maxAdj ? 1 : 0, T.sEff <= 0.1 + 1e-12 ? 1 : 0, +a[0].toPrecision(5), a[1], +b[0].toPrecision(5), b[1], +U.toPrecision(4), +Ud.toPrecision(4), +a[2].toPrecision(5), +a[3].toPrecision(4)]);
      nfRatio.set(i + '|' + r, { d, U, Ud });
    }
  } catch (e) { console.error('td', e && e.message); }
};
globalThis.__rcv = function (v, r, q) { const X = globalThis.__V2; const p = X.phi(v, r); if (p > 0 && q > 0) { const i = vi(v); rcvToday.set(i, (rcvToday.get(i) || 0) + p * q); } };
globalThis.__tw = function (a, day, spare, trading) { const k = day + '|' + vi(a.v); let g0 = 0; if (spare - trading <= 0) { try { const cs = globalThis.__V2.exp(a, a.v.npcs.length); g0 = cs.some((c) => GRAIN.has(c.res)) ? 1 : 0; if (g0) for (const nb of (a.v._near20 || [])) bump(day, vi(a.v), vi(nb), 0.5); } catch (e) { g0 = -1; } } aday.set(k, { w: spare - trading, it: 0, cand: 0, g0 }); };
globalThis.__ti = function (a, day) { const k = day + '|' + vi(a.v); const o = aday.get(k); if (o) o.it++; cur = { a, ai: vi(a.v), day, cands: null, legs: [], crisis: false }; };
globalThis.__tc = function (a, cands, crisis) { if (!cur) return; cur.cands = cands; cur.crisis = crisis; const o = aday.get(cur.day + '|' + cur.ai); if (o && cands.some((c) => GRAIN.has(c.res))) o.cand = 1; for (const c of cands) if (GRAIN.has(c.res)) { const b = funnel[c.res] || (funnel[c.res] = [0, 0, 0, 0, 0]); b[0]++; } for (const nb of (a.v._near20 || [])) for (const c of cands) if (GRAIN.has(c.res)) bump(cur.day, cur.ai, vi(nb), 1); };
function bump(d, a, b, s) { const k = d + '|' + a + '|' + b; if ((pairs.get(k) || 0) < s) pairs.set(k, s); }
globalThis.__tl = function (r, b, pFrom, tc, loss, ppu, n, food) { if (!cur) return; const X = globalThis.__V2; const pte = (ppu + pFrom * (1 + X.TAU) + tc) / ((1 - X.TAU) * (1 - loss)); cur.legs.push({ r, b: b.v, bi: vi(b.v), pFrom, pte, tc, loss, ppu, n, prof: ppu * n, food }); if (GRAIN.has(r)) bump(cur.day, cur.ai, vi(b.v), ppu * n > 0 ? 3 : 2); };
function ratio(v, r) {
  if (!NF.includes(r)) return 1;
  const X = globalThis.__V2; const i = vi(v); const o = nfRatio.get(i + '|' + r); if (!o) return 1;
  const T = X.target(v, r, X.ctx(v)); const p0 = X.price(T); const p1 = nfNew(v, r, T, tdays(DAY), o.U)[0];
  return p0 > 0 ? p1 / p0 : 1;
}
function pickBest(legs, crisis, profOf) {
  const X = globalThis.__V2; let best = null, bestF = null;
  for (const L of legs) { const p = profOf(L); if (!(p > 0)) continue; if (!best || p > best.p) best = { L, p }; if (crisis && L.food && (!bestF || p > bestF.p)) bestF = { L, p }; }
  if (best && crisis && bestF && bestF !== best && bestF.p >= best.p * X.TOL) best = bestF;
  return best;
}
globalThis.__tb = function (best, thr) {
  if (!cur) return; const X = globalThis.__V2; const c = cur; cur = null;
  const launched = !!(best && best.profit > thr);
  // ① 문 깔때기 — 곡식 품목마다(이 고리 차례 하나)
  if (c.cands) for (const cd of c.cands) if (GRAIN.has(cd.res)) {
    const b = funnel[cd.res]; const ls = c.legs.filter((L) => L.r === cd.res);
    if (ls.length) b[1]++; if (ls.some((L) => L.prof > 0)) b[2]++;
    if (best && best.cand.res === cd.res) { b[3]++; if (launched) b[4]++; }
  }
  if (best && GRAIN.has(best.cand.res)) bump(c.day, c.ai, vi(best.b.v), launched ? 5 : 4);
  // ③ 이긴 다리와 그 자리 곡식 다리
  let gBest = null; for (const L of c.legs) if (GRAIN.has(L.r) && (!gBest || L.prof > gBest.prof)) gBest = L;
  const wr = best ? best.cand.res : null;
  let wInfo = null;
  if (best && (wr === 'wood' || wr === 'salt' || wr === 'tool')) {
    const T = X.target(c.a.v, wr, X.ctx(c.a.v)), Tb = X.target(best.b.v, wr, X.ctx(best.b.v));
    const cl = (T) => { const adj = Math.pow(T.target / T.sEff, T.e); return [adj <= X.MIN ? -1 : adj >= T.maxAdj ? 1 : 0, T.sEff <= 0.1 + 1e-12 ? 1 : 0]; };
    wInfo = [cl(T), cl(Tb)];
  }
  // ⑤ 같은 다리 목록 · 먹지 않는 셋만 새 꼴 값으로 다시 고름
  const rc = new Map(); const rOf = (v, r) => { const k = vi(v) + '|' + r; if (!rc.has(k)) rc.set(k, ratio(v, r)); return rc.get(k); };
  const cf = pickBest(c.legs, c.crisis, (L) => NF.includes(L.r) ? X.lp(L.pFrom * rOf(c.a.v, L.r), L.pte * rOf(L.b, L.r), L.tc, L.loss) * L.n : L.prof);
  const cfL = !!(cf && cf.p > thr);
  iters.push([c.day, c.ai, wr, best ? +best.profit.toPrecision(5) : 0, +thr.toPrecision(5), launched ? 1 : 0, best ? +best.N_units.toPrecision(4) : 0,
    best ? +(best.pTo - best.pFrom).toPrecision(5) : 0, best ? +best.pFrom.toPrecision(5) : 0, best ? +best.pTo.toPrecision(5) : 0,
    gBest ? +gBest.prof.toPrecision(5) : null, gBest ? gBest.r : null, wInfo, cf ? cf.L.r : null, cfL ? 1 : 0, cf ? +cf.L.n.toPrecision(4) : 0, c.cands ? c.cands.length : -1, c.legs.length]);
};
// ⑥ 직업 저울 두 벌
const T86 = () => require(path.resolve('sim/economy-sim.js')).T86_GROUP;
globalThis.__mmOn = false;
globalThis.__mm = function (v, r) { const g = T86()[r]; if (!g) return 1; const K = globalThis.__V2.K(v); return K.m[g] != null ? K.m[g] : 1; };
const jobs6 = { n: 0, diff: 0, seen: new Set(), rows: [] };
function top(arr) { let b = null; if (!Array.isArray(arr)) return null; for (const x of arr) if (Array.isArray(x) && (!b || x[1] > b[1])) b = x; return b ? b[0] : null; }
globalThis.__arc = function (O, v, world, cands, ctx) {
  const res = O(v, world, cands, ctx);
  if (ctx && !ctx.noFold) {
    const d = (world && world.day) || 0, k = d + '|' + v.name;
    if (!jobs6.seen.has(k)) {
      jobs6.seen.add(k);
      try {
        const c0 = Object.assign({}, ctx, { noFold: true });
        const a = O(v, world, cands, c0); globalThis.__mmOn = true; let b; try { b = O(v, world, cands, Object.assign({}, ctx, { noFold: true })); } finally { globalThis.__mmOn = false; }
        const ta = top(a), tb = top(b); jobs6.n++; if (ta !== tb) { jobs6.diff++; if (jobs6.rows.length < 400) jobs6.rows.push([d, v.name, ta, tb]); }
      } catch (e) { globalThis.__mmOn = false; }
    }
  }
  return res;
};
process.on('exit', () => {
  const pr = []; for (const [k, s] of pairs) { const [d, a, b] = k.split('|').map(Number); pr.push([d, a, b, s]); }
  const ad = []; for (const [k, o] of aday) { const [d, a] = k.split('|').map(Number); ad.push([d, a, o.w, o.it, o.cand, o.g0]); }
  const near = {}; // 마을 → 이웃 top-20 이름(끝 날)
  fs.writeFileSync(OUT, JSON.stringify({ vName, vd, nf, iters, pairs: pr, aday: ad, funnel, jobs6: { n: jobs6.n, diff: jobs6.diff, rows: jobs6.rows }, near }));
});
