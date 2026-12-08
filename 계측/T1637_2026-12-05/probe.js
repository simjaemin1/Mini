'use strict';
// T1637 할 일 1 — 직업이 하루 가져온 것이 어디로 갔나 + 저울이 읽은 값 (require-hook · 디스크 무변 · 읽기만).
// sim/economy-sim.js · sim/economy-sim-v2.js 원문을 로드 때 고쳐 쓴다(자리 수가 1 이 아니면 경고).
// 환경: PR_FROM(기본 150) ~ PR_TO(기본 200, 이 날 앞까지) · PR_OUT(기본 /tmp/t1637.json)
// 쓰는 법: T1545_JOB_SCALE=2 NODE_OPTIONS="--require $PWD/계측/T1637_2026-12-05/probe.js" T17_JSON=/tmp/x.json node scripts/t17-metrics.js 200 1020
const path = require('path'), fs = require('fs'), Module = require('module');
const OUT = process.env.PR_OUT || '/tmp/t1637.json', FROM = +(process.env.PR_FROM || 150), TO = +(process.env.PR_TO || 200), B = +(process.env.PR_B || 50);   // FROM~TO 를 B 날씩 칸으로 쪼개 따로 쌓는다
const L = {};
const SN = new WeakMap();
const JS = {};   // 마지막 날(TO-1) 머리의 직업 수(v.counts) — 읽기만
const dayOf = (v) => Math.floor((v && v._world && v._world.day) || 0);
const inW = (d) => d >= FROM && d < TO;
const clampW = (x) => Math.max(0.05, Math.min(200, x || 0));
function led(v, d) {
  if (!v || !v.name) return null;
  if (d === undefined) d = dayOf(v);
  if (!inW(d)) return null;
  const b = Math.floor((d - FROM) / B), key = v.name + '@' + b;
  return L[key] || (L[key] = { name: v.name, bucket: b, from: FROM + b * B, days: 0, Nsum: 0, feSum: 0, wfSum: 0, wfN: 0,
    prod: {}, tax: {}, wk: {}, eat: {}, eatFood: {}, eatVal: {}, rot: {}, out: {}, out2: {}, dlv: {}, gc: {}, ret: {}, retVal: {}, sale: {}, cook: {}, bounce: {}, imp: {}, bb: {}, bbVal: {}, bbGc: {}, saleGc: {}, dS: {}, alloc: {}, iv: {}, tgt: [], caravansOut: 0, caravansBack: 0 });
}
const add1 = (o, k, x) => { o[k] = (o[k] || 0) + x; };
const add2 = (o, k1, k2, x) => { const a = o[k1] || (o[k1] = {}); a[k2] = (a[k2] || 0) + x; };
const copyNum = (st) => { const o = {}; for (const k in st) { const x = st[k]; if (typeof x === 'number') o[k] = x; } return o; };

// ── 하루 머리(생산 직전) — 곳간 차 · 인구 · 식량 값
globalThis.__pb = function (v) {
  const d = dayOf(v); if (!v || !v.name) return;
  const prev = SN.get(v); const lp = prev ? led(v, prev.d) : null;
  if (lp) { const l = lp; const cur = v.storage; const keys = new Set([...Object.keys(cur), ...Object.keys(prev.s)]); for (const r of keys) { const x = (cur[r] || 0) - (prev.s[r] || 0); if (x) add1(l.dS, r, x); } }
  if (d >= TO - 1 && d <= TO) { const c = {}; for (const k in (v.counts || {})) if (v.counts[k]) c[k] = v.counts[k]; JS[v.name] = { d, N: v.npcs.length, c }; }
  SN.set(v, { d, s: copyNum(v.storage) });
  const wf = clampW(v._priceCache && v._priceCache.food); v.__wf1637 = wf;
  const l = led(v, d); if (l) { l.days++; l.Nsum += v.npcs.length; l.feSum += (globalThis.__fe ? globalThis.__fe(v) : 0); if (v._priceCache && v._priceCache.food > 0) { l.wfSum += wf; l.wfN++; } }
};
globalThis.__pw = function (v, job) { const l = led(v); if (!l) return; add1(l.wk, job, 1); };
globalThis.__pr = function (v, job, r, gross, tax) { const l = led(v); if (!l) return; add2(l.prod, job, r, gross - tax); if (tax) add2(l.tax, job, r, tax); };
// ── 먹음(consumeFood 앞뒤 곳간 차) · 썩음(tickDecay 앞뒤 곳간 차)
globalThis.__cfb = function (v) { const l = led(v); if (!l) return null; return { l, s: copyNum(v.storage) }; };
globalThis.__cfe = function (v, S) { if (!S) return; const l = S.l, s = S.s; const wf = v.__wf1637 || 1; const sfp = globalThis.__sfp;
  for (const r in s) { const x = s[r] - (v.storage[r] || 0); if (x > 1e-12) { add1(l.eat, r, x); const f = sfp ? sfp(v, r) : 0; if (f > 0) { add1(l.eatFood, r, x * f); add1(l.eatVal, r, x * f * wf); } } } };
globalThis.__tdb = function (v) { const l = led(v); if (!l) return null; return { l, s: copyNum(v.storage) }; };
globalThis.__tde = function (v, S) { if (!S) return; const l = S.l, s = S.s; for (const r in s) { const x = s[r] - (v.storage[r] || 0); if (x > 1e-12) add1(l.rot, r, x); } };
// ── 캐러밴: 실려 나감 · 장에 닿은 몫과 값 · 받아 온 것
globalThis.__co = function (v, r, q, slot) { const l = led(v); if (!l) return; add1(slot === 2 ? l.out2 : l.out, r, q); if (slot !== 2) l.caravansOut++; };
globalThis.__ct = function (c, gc1, gc2, d1, d2) {
  const d = dayOf(c.from); const l = led(c.from, d), t = led(c.to, d);
  c.__gc = {}; if (gc1 > 0) c.__gc[c.giveRes] = (c.__gc[c.giveRes] || 0) + gc1; if (gc2 > 0 && c.giveRes2) c.__gc[c.giveRes2] = (c.__gc[c.giveRes2] || 0) + gc2;
  if (!inW(d)) return;
  if (l) { add1(l.dlv, c.giveRes, d1); add1(l.gc, c.giveRes, gc1); if (c.giveRes2 && d2 > 0) { add1(l.dlv, c.giveRes2, d2); add1(l.gc, c.giveRes2, gc2); } }
  if (t) { add1(t.imp, c.giveRes, d1); if (c.giveRes2 && d2 > 0) add1(t.imp, c.giveRes2, d2);
    const P = c.to._priceCache || {}; c.__impVal = d1 * clampW(P[c.giveRes]) + (c.giveRes2 && d2 > 0 ? d2 * clampW(P[c.giveRes2]) : 0); c.__impGc = gc1 + gc2; }
};
globalThis.__cb = function (c, res, q) { const t = led(c.to); if (!t) return; add1(t.bb, res, q); add1(t.bbVal, res, c.__impVal || 0); add1(t.bbGc, res, c.__impGc || 0); };
globalThis.__cr = function (c, res, received, unsold) {
  const l = led(c.from); if (!l) return;
  if (unsold || c._abandoned) { add1(l.bounce, res, received); return; }
  const P = c.from._priceCache || {}; const val = received * clampW(P[res]);
  add1(l.ret, res, received); add1(l.retVal, res, val); l.caravansBack++;
  const g = c.__gc || {}; let s = 0; for (const k in g) s += g[k];
  if (s > 0) for (const k in g) { add1(l.sale, k, val * g[k] / s); add1(l.saleGc, k, g[k]); } else add1(l.sale, '(미상)', val);
};
// ── 저울: allocRealCandidates 가 직업마다 매긴 g · 품목마다 먹는 값 · 시장 값
globalThis.__ab = function (v, world, cands, ctx) { const d = dayOf(v); const l = led(v, d); if (!l) return null; return { v, l, d, ctx, job: null, noFold: !!ctx.noFold }; };
globalThis.__aj = null;
globalThis.__abs = function (a) { globalThis.__aj = a; };
globalThis.__ae = function (a, res) {
  globalThis.__aj = null; if (!a || !res) return;
  const { v, l, d, ctx } = a; const per = ctx.period || 100; const wf = clampW(ctx.w('food'));
  for (const [job, g] of res) { const A = l.alloc[job] || (l.alloc[job] = { calls: 0, sumG: 0, sumGf: 0, sumN: 0, nfold: 0 }); A.calls++; A.sumG += g / per; A.sumGf += g / per / wf; A.sumN += (ctx.counts && ctx.counts[job]) || 0; if (!a.noFold) A.nfold++; }
  // 값표 분해 — 10날에 한 번(priceFn 은 이 부름 안에서 이미 불렸다 · 같은 순간이라 캐시를 안 건드린다)
  const X = globalThis.__V2; const last = l.tgt.length ? l.tgt[l.tgt.length - 1].day : -99;
  if (X && d - last >= 10 && !a.noFold) { try { const c2 = X.ctx(v); const row = { day: d, N: v.npcs.length, surplusFood: v.surplusEMA && v.surplusEMA.food, fe: globalThis.__fe(v), items: {} };
    for (const r of ['food', 'fish', 'meat', 'vegetable', 'herb']) { const T = X.target(v, r, c2); row.items[r] = { base: T.base, e: T.e, target: T.target, sEff: T.sEff, physical: T.physical, maxAdj: T.maxAdj, price: X.price(T), W: ctx.w(r) }; }
    l.tgt.push(row); } catch (e) { l.tgtErr = String(e); } }
};
globalThis.__cs = function (v, r, q) { const l = led(v); if (!l) return; add1(l.cook, r, q); };
globalThis.__iv = function (v, W, r, eat, sell) {
  const a = globalThis.__aj; if (!a || !a.job || a.v !== v) return;
  const o = a.l.iv[a.job] || (a.l.iv[a.job] = {}); const it = o[r] || (o[r] = { calls: 0, eat: 0, sell: 0, wr: 0, wf: 0, pickEat: 0 });
  it.calls++; it.eat += eat; it.sell += sell; let wr = 0; try { wr = W(r); } catch (e) { /* */ } it.wr += wr; it.wf += W('food'); if (eat > sell) it.pickEat++;
};

const SIMS = path.join('sim', 'economy-sim.js'), SIM2 = path.join('sim', 'economy-sim-v2.js'); const _c = Module.prototype._compile;
function rep(c, a, b, tag) { const n = c.split(a).length - 1; if (n !== 1) { console.error('PROBE 자리 ' + n + '개: ' + tag); return c; } return c.replace(a, () => b); }
Module.prototype._compile = function (c, f) {
  if (f.endsWith(SIMS)) {
    c = rep(c, '  // 봉쇄 = 교역만 차단. 산출 자체는 영향 없음', '  globalThis.__pb&&globalThis.__pb(v);\n  // 봉쇄 = 교역만 차단. 산출 자체는 영향 없음', 'pb');
    c = rep(c, '    const jdef = JOBS[npc.currentJob];\n    const f = jdef.field;', '    globalThis.__pw&&globalThis.__pw(v,npc.currentJob);\n    const jdef = JOBS[npc.currentJob];\n    const f = jdef.field;', 'pw');
    c = rep(c, '      const tax = amt * TAX_RATE;\n      if (T1179_CROP_SEASON', '      globalThis.__pr&&globalThis.__pr(v,npc.currentJob,r,amt,amt*TAX_RATE);\n      const tax = amt * TAX_RATE;\n      if (T1179_CROP_SEASON', 'pr');
    c = rep(c, 'if(T1192_FISH_SPECIES&&exactPreserve){if(!(amt>0))return;v.storage[r]=', 'if(T1192_FISH_SPECIES&&exactPreserve){if(!(amt>0))return;globalThis.__pr&&globalThis.__pr(v,npc.currentJob,r,amt,0);v.storage[r]=', 'pr2');
    c = rep(c, 'function consumeFood(v, need) {\n', 'function consumeFood(v, need) { const __s=globalThis.__cfb&&globalThis.__cfb(v); try { return __consumeFood0(v, need); } finally { globalThis.__cfe&&globalThis.__cfe(v,__s); } }\nfunction __consumeFood0(v, need) {\n', 'cf');
    c = rep(c, 'function allocRealCandidates(v, world, cands, ctx) {\n', 'function allocRealCandidates(v, world, cands, ctx) { const __a=globalThis.__ab&&globalThis.__ab(v,world,cands,ctx); if(__a) globalThis.__abs(__a); let __r; try { __r=__allocRealCandidates0(v, world, cands, ctx); } finally { globalThis.__ae&&globalThis.__ae(__a,__r); } return __r; }\nfunction __allocRealCandidates0(v, world, cands, ctx) {\n', 'alloc');
    c = rep(c, '    const job = cands[i][0], gain = cands[i][1];\n', '    const job = cands[i][0], gain = cands[i][1]; if(globalThis.__aj) globalThis.__aj.job = job;\n', 'job');
    // ★HEAD(7794e08e2) 꼴: max 줄이 없다 — 새 함수를 감싸 반환값(= 'sell' 칸)과 먹는 값을 잡는다
    c = rep(c, 'function _t1602ItemVal(v, W, r, oldFn) {', 'function _t1602ItemVal(v, W, r, oldFn) { const __val=__t1602ItemVal0(v,W,r,oldFn); if(globalThis.__iv){ try{ globalThis.__iv(v,W,r,storageFoodPer(v,r)*W("food"),__val); }catch(e){} } return __val; }\nfunction __t1602ItemVal0(v, W, r, oldFn) {', 'iv');
    c = rep(c, '        for (const r of usedSides) v.storage[r] -= 0.5;\n', '        for (const r of usedSides) { v.storage[r] -= 0.5; globalThis.__cs&&globalThis.__cs(v,r,0.5); }\n', 'cook');
    c += '\nglobalThis.__fe=totalFoodEquivalent; globalThis.__sfp=storageFoodPer;\n';
  } else if (f.endsWith(SIM2)) {
    c = rep(c, 'a.v.storage[cand.res] -= N_units;', 'a.v.storage[cand.res] -= N_units; globalThis.__co&&globalThis.__co(a.v,cand.res,N_units,1);', 'co1');
    c = rep(c, 'a.v.storage[_res2] -= _n2;', 'a.v.storage[_res2] -= _n2; globalThis.__co&&globalThis.__co(a.v,_res2,_n2,2);', 'co2');
    c = rep(c, 'const netCreditAfterArrival = (grossCredit + _gross2) - taxTo;', 'const netCreditAfterArrival = (grossCredit + _gross2) - taxTo;\n    globalThis.__ct&&globalThis.__ct(c,grossCredit,_gross2,deliveredGive,_delivered2);', 'ct');
    c = rep(c, 'c._returningAmt = _buy.qty;', 'c._returningAmt = _buy.qty; globalThis.__cb&&globalThis.__cb(c,returnRes,_buy.qty);', 'cb');
    c = rep(c, 'function _homeDepositV2(c, res, received, slot, unsold) {', 'function _homeDepositV2(c, res, received, slot, unsold) {\n  globalThis.__cr&&globalThis.__cr(c,res,received,unsold);', 'cr');
    c = rep(c, 'function tickDecay(v) {\n', 'function tickDecay(v) { const __s=globalThis.__tdb&&globalThis.__tdb(v); try { return __tickDecay0(v); } finally { globalThis.__tde&&globalThis.__tde(v,__s); } }\nfunction __tickDecay0(v) {\n', 'td');
    c += '\nglobalThis.__V2={ctx:_targetCtxV2,target:_targetV2,price:_priceFromV2};\n';
  }
  return _c.call(this, c, f);
};
process.on('exit', () => { fs.writeFileSync(OUT, JSON.stringify({ from: FROM, to: TO, env: { T1545_JOB_SCALE: process.env.T1545_JOB_SCALE }, jobs: JS, villages: Object.values(L) })); });
