// (@regress 없음 — 계측 훅 · 러너 밖 · T1703 · 판정 0 · 제품 무접촉)
// === scripts/t1703-observe.cjs — 끔 세계에서 "믿은 값 → 닿은 값" 차를 가르는 랩 관찰기(T1695 계측기에 칸을 더한 것) ===
//   `T1703_OBS_OUT=<파일> node -r ./scripts/t1703-observe.cjs scripts/t17-metrics.js 400 1020`
//   세계에 쓰지 않는다. 값은 제품 함수(`_priceNowV2` · `_impactSellV2`)를 받는 마을의 **겉**(곳간 한 칸만 바꾼 `Object.create(v)`)에 불러 잰다.
//   캐러밴 한 대 = 한 줄(아래 COLS). 끝에 JSON { meta, cols, car, use }.
'use strict';
const OUT = process.env.T1703_OBS_OUT;
if (OUT && /t17-metrics\.js$/.test(process.argv[1] || '')) {
  const path = require('path'), fs = require('fs'), Module = require('module');
  const ROOT = process.cwd(), V2F = path.join(ROOT, 'sim', 'economy-sim-v2.js');
  const R6 = (x) => +((+x || 0).toPrecision(6));
  const COLS = ['id', 'dd', 'res', 'amt', 'from', 'to', 'dist', 'tr', 'bel', 'S0', 'st0', 'pOwn', 'pOwnEnd', 'rOwnN', 'rOwnAmt', 'rAllN', 'rAllAmt', 'pROwn', 'pRAll', 'sameDayOwn',
    'kind', 'ad', 'pArr', 'stArr', 'pA0', 'pA1', 'pA2', 'inSame', 'inOther', 'nInSame', 'nInOther', 'pSale', 'pAfter', 'nSameDay', 'use30', 'inToday', 'tabLag'];
  if (process.env.T1707_X === '1') COLS.push('toFEd', 'toDebt', 'offD', 'offDS', 'offA', 'offAS', 'ret', 'retAmt', 'retBase', 'retHome', 'credit');
  if (process.env.T1714B_X === '1') COLS.push('e5x', 'e5y', 'e5own', 'mbN', 'mbVal', 'mbTop', 'mbTopVal');
  if (process.env.T1714_X === '1') COLS.push('toCold', 'd4', 'd4res', 'd4qty');
  if (process.env.T1711_X === '1') COLS.push('fAdj', 'fT', 'fS', 'fWin', 'fWs', 'bel1', 'pf1', 'own1');
  const C = Object.fromEntries(COLS.map((k, i) => [k, i]));
  const car = [], pend = new Map(), meta = {}, P707 = new Map();
  const inflow = new Map();   // 마을|품목 → [[날, 양, 떠난 마을]]
  const arrN = new Map();     // 마을|품목|날 → 닿은 수
  const useH = new Map();     // 마을|품목 → { prev, hist[] } 하루 쓰는 양(곳간 어제 + 생산 + 들어온 것 − 오늘)
  const dayIn = new Map();    // 마을|품목 → 오늘 들어온 양
  let E = null, last = -1;
  // ★[T1705] `T1705_DIST=1` — 날마다 인구 · 굶어 죽음 합 · 짐으로 오간 품목의 마을-날 값 ÷ 기준값(`_targetV2` 의 base) 분포 · 바닥 재고(sEff ≤ 0.1) 몫(끔 = 이 칸 안 섬)
  const DIST = process.env.T1705_DIST === '1', seenRes = new Set(), daily = [], H = new Map();   // H: 갈래 → { bins: log10(adj) 0.02 칸, n, floor, max }
  const grpOf = (r) => (/rice|barley|millet|wheat|bean|grain|sorghum|buckwheat|foxtail/.test(r) ? '곡식' : /wood|timber|log|plank|charcoal|bark/.test(r) ? '나무' : /stone|flint|granite|slate|clay|salt/.test(r) ? '돌' : '그 밖');
  const hAdd = (g, adj, fl) => { for (const k of [g, '모두']) { let h = H.get(k); if (!h) H.set(k, h = { bins: {}, n: 0, floor: 0, max: 0 }); const b = Math.round(Math.log10(Math.max(1e-6, adj)) / 0.02); h.bins[b] = (h.bins[b] || 0) + 1; h.n++; if (fl) h.floor++; if (adj > h.max) h.max = adj; } };
  // ★[T1707] `T1707_X=1` — 바닥 재고 마을-날을 쓰임 · 뒤 30날 해로 가름 + 짐마다 받은 것 · 받는 마을이 내놓을 수 있던 것(끔 = 이 칸 안 섬 · 출력 같음)
  const X7 = process.env.T1707_X === '1', V1F = path.join(ROOT, 'sim', 'economy-sim.js');
  let V1 = null, TR = null; const BASE = new Map(), OFF = new Map(), VS = new Map(), H7 = {}, F7 = { days: 0 };
  const h7 = (k, adj) => { const h = H7[k] || (H7[k] = { bins: {}, n: 0 }); const b = Math.round(Math.log10(Math.max(1e-6, adj)) / 0.02); h.bins[b] = (h.bins[b] || 0) + 1; h.n++; };
  const clsOf = (v, r) => { try { if (V1.t1113IsFood(v, r)) return 'food'; } catch (e) { } if (/^(wood|charcoal|straw|firewood)$/.test(r)) return 'fuel'; if (r === 'clothes' || (V1.CLOTH_MATS || {})[r] != null) return 'cloth'; if (/^(tool|bronze_tool|iron_tool)$/.test(r)) return 'tool'; return 'other'; };
  const add7 = (cat, cl, adj, tr) => { h7(cat + '|' + cl, adj); h7(cat + '|모두', adj); if (tr) { h7('T' + cat + '|' + cl, adj); h7('T' + cat + '|모두', adj); } };
  // ★[T1711] `T1711_X=1`(T1707_X 위에) — 바닥 칸 목표의 이긴 항 · 생존 몫 ÷ 실제 쓴 양 · 보내는 쪽 값 까닭 · 셈 ㉠㉡㉢ 값(목표 · 값 곡선은 `_targetV2` 의 e · maxAdj · sEff 그대로 · 목표만 갈아 끼움)
  const X11 = process.env.T1711_X === '1', ORN = { gold: 1, silver: 1, gem: 1, pearl: 1, amber: 1, jade: 1, ivory: 1, tigerhide: 1, iron_relic: 1 }, VARF = { fish: 1, meat: 1, fruit: 1, vegetable: 1, mushroom: 1 };
  const W11 = {};   // 이긴 항 셈: 'T'+갈래|항 → n
  const w11 = (k) => { W11[k] = (W11[k] || 0) + 1; };
  const winOf = (v, r, T, ctx, N, cons) => { if (ctx && ctx.CAP_TARGET && ctx.CAP_TARGET[r] !== undefined) return ['자본재', 0];
    const SU = E.SUBSISTENCE_PER_NPC || {}, subsT = (SU[r] || 0) * N * 30, buf = ORN[r] ? N * 0.08 : 0, flowT = E.subsGuard(r, 'price') ? 0 : (cons[r] || 0) * 30;
    let dT = 0, bT = 0; try { dT = V1.derivedInputTarget(v, r) || 0; } catch (e) { } try { bT = V1.buildInputTarget(v, r) || 0; } catch (e) { }
    const m = Math.max(subsT, buf, flowT, dT), t0 = m + bT; let nm = m <= 0 ? (bT > 0 ? '짓기' : '목표 0') : bT > m ? '짓기' : m === subsT ? '생존 몫 × 30' : m === flowT ? '흐름 × 30' : m === dT ? '파생' : '장식 덧';
    let ws = 0; if (VARF[r] && Math.abs(T.target - N * 0.6) < 1e-9 && N * 0.6 > t0) nm = '다양성 덧'; else if (T.target < t0 - 1e-9) ws = 1; else if (T.target > t0 + 1e-9) nm = '그 밖(겨울 · 물고기 · 열량)';
    return [nm, ws]; };
  const foodNeed = (v, N) => ((E.SUBSISTENCE_PER_NPC || {}).food || 0) * N * 30;
  // 셈 ㉠ 목표: 먹지 않는 생존 몫 품목 = 지난 30날 쓴 양 × 30 · 먹을 것 = 마을 먹을 것 전부(식량 환산)로 모자람을 읽어 품목 값은 기준값 × 그 비 · 그 밖 = 그대로
  const p11 = (v, r, stor, eat) => { const w = Object.create(v); w.storage = stor; let ctx, T; try { ctx = E._targetCtxV2(w); T = E._targetV2(w, r, ctx); } catch (e) { return [NaN, NaN]; } if (!T || !(T.base > 0)) return [NaN, NaN];
    const N = Math.max(1, (v.npcs || []).length), SU = (E.SUBSISTENCE_PER_NPC || {})[r] || 0; let isF = false; try { isF = V1.t1113IsFood(v, r); } catch (e) { }
    const cur = E._priceFromV2(T); let tg = T.target, se = T.sEff;
    if (isF) { tg = foodNeed(v, N); se = Math.max(0.1, V1.totalFoodEquivalent(w)); }
    else if (SU > 0 && !(ctx.CAP_TARGET && ctx.CAP_TARGET[r] !== undefined)) { const c = (v._consEMA || {})[r] || 0; tg = c * 30; }
    const nw = T.base * Math.max(0.01, Math.min(T.maxAdj, tg > 0 ? Math.pow(tg / se, T.e) : 0));
    return [cur, nw]; };
  const X14 = process.env.T1714_X === '1', rr0ok = (to, x, r) => x !== r && (to.storage[x] || 0) > 1;
  // ★[T1714 덧붙임] `T1714B_X=1` — ㉤ = 정산 함수 꼴(팔기 적분 → 되사기 적분 · 값 비 큰 품목부터 대금이 다할 때까지)을 T1711 ㉠ 목표 곡선 위에서 · 맞바꿀 것(보내는 마을 값 > 기준값인 받는 곳간 품목)
  const X14B = process.env.T1714B_X === '1', PRM = new Map();
  const prmOf = (v, d) => { const key = v.name + '|' + d; let M = PRM.get(key); if (M) return M; M = new Map(); let ctx; try { ctx = E._targetCtxV2(v); } catch (e) { return M; }
    const N = Math.max(1, (v.npcs || []).length), FE = Math.max(0.1, V1.totalFoodEquivalent(v)), FN = foodNeed(v, N);
    for (const r of TR || []) { let T; try { T = E._targetV2(v, r, ctx); } catch (e) { continue; } if (!T || !(T.base > 0)) continue; let isF = false; try { isF = V1.t1113IsFood(v, r); } catch (e) { }
      const SU = (E.SUBSISTENCE_PER_NPC || {})[r] || 0, s0 = (v.storage && v.storage[r]) || 0; let tg = T.target, phi = 0;
      if (isF) { tg = FN; const w = Object.create(v); w.storage = Object.assign({}, v.storage, { [r]: s0 + 1 }); phi = Math.max(0, V1.totalFoodEquivalent(w) - V1.totalFoodEquivalent(v)); }
      else if (SU > 0 && !(ctx.CAP_TARGET && ctx.CAP_TARGET[r] !== undefined)) tg = ((v._consEMA || {})[r] || 0) * 30;
      M.set(r, { base: T.base, e: T.e, mx: T.maxAdj, tg, isF, phi, s0, se0: isF ? FE : T.sEff }); }
    PRM.set(key, M); if (PRM.size > 400) PRM.delete(PRM.keys().next().value); return M; };
  const pAtE = (P, s) => { if (!P) return 0; const se = Math.max(0.1, P.isF ? P.se0 + (s - P.s0) * P.phi : P.se0 + (s - P.s0)); return P.base * Math.max(0.01, Math.min(P.mx, P.tg > 0 ? Math.pow(P.tg / se, P.e) : 0)); };
  const LINK = { food: 3, fuel: 4, cloth: 8, tool: 16, other: 0 };
  const baseOf = (v, r) => { let b = BASE.get(r); if (b == null) { try { b = E._targetV2(v, r, E._targetCtxV2(v)).base || 0; } catch (e) { b = 0; } BASE.set(r, b); } return b; };
  const offerOf = (v, stor, key) => { let o = OFF.get(key); if (o) return o; const w = Object.create(v); w.storage = stor; let ctx; try { ctx = E._targetCtxV2(w); } catch (e) { ctx = undefined; } let all = 0, sur = 0;
    for (const r of TR) { const q = (stor[r] || 0) - ((V1.seedReserveHeld && V1.seedReserveHeld(w, r)) || 0); if (!(q > 1)) continue; const b = baseOf(v, r); all += q * b; let T = null; try { T = E._targetV2(w, r, ctx); } catch (e) { } if (T && T.target >= 0) sur += Math.max(0, q - T.target) * b; }
    o = [all, sur]; OFF.set(key, o); if (OFF.size > 5000) OFF.delete(OFF.keys().next().value); return o; };
  const view = (v, r, s) => { const o = Object.create(v); o.storage = Object.assign({}, v.storage, { [r]: s }); return o; };
  const pAt = (v, r, s) => { try { return E._priceNowV2(view(v, r, s), r); } catch (e) { return NaN; } };
  const sellAvg = (v, r, s, q) => { try { return q > 0 ? E._impactSellV2(view(v, r, s), r, q) / q : NaN; } catch (e) { return NaN; } };
  const enroute = (w, to, r, fromName, selfId) => { let oN = 0, oA = 0, aN = 0, aA = 0;
    for (const c of w.caravans || []) { if (!c || c.id === selfId || c.to !== to || c.giveRes !== r) continue; const going = c.state === 'outbound' || c._t707; if (!going) continue; const q = c._t707 ? c._t707.give : c.giveAmt; aN++; aA += q; if (c.from && c.from.name === fromName) { oN++; oA += q; } }
    return [oN, oA, aN, aA]; };
  const seen = (w) => {
    const d = w.day | 0;
    for (const c of (w.caravans || [])) {
      if (!c || c.state !== 'outbound' || !c.to || c.to._xz || !c.from || c.from._xz || c.basket || pend.has(c.id) || (c.departDay | 0) < d - 1) continue;
      const r = c.giveRes, to = c.to, st0 = (to.storage && to.storage[r]) || 0, amt = c.giveAmt;
      const S0 = pAt(to, r, st0), [oN, oA, aN, aA] = enroute(w, to, r, c.from.name, c.id);
      let sameDayOwn = 0; for (const x of w.caravans) if (x && x !== c && x.from === c.from && (x.departDay | 0) === d && x.giveRes === r) sameDayOwn++;
      const row = new Array(COLS.length).fill(null);
      Object.assign(row, { [C.id]: c.id, [C.dd]: d, [C.res]: r, [C.amt]: R6(amt), [C.from]: c.from.name, [C.to]: to.name, [C.dist]: Math.round(c.distance || 0), [C.tr]: R6(c.travelDays),
        [C.bel]: R6(c.pTo_at_depart / 0.95), [C.S0]: R6(S0), [C.st0]: R6(st0), [C.pOwn]: R6(sellAvg(to, r, st0, amt)), [C.pOwnEnd]: R6(pAt(to, r, st0 + amt)),
        [C.rOwnN]: oN, [C.rOwnAmt]: R6(oA), [C.rAllN]: aN, [C.rAllAmt]: R6(aA), [C.pROwn]: R6(sellAvg(to, r, st0 + oA, amt)), [C.pRAll]: R6(sellAvg(to, r, st0 + aA, amt)), [C.sameDayOwn]: sameDayOwn, [C.kind]: -1,
        [C.inToday]: R6((inflow.get(to.name + '|' + r) || []).filter((e) => e[0] === d).reduce((a, e) => a + e[1], 0)), [C.tabLag]: (to._priceCacheDay != null ? d - to._priceCacheDay : null) });
      row.__pFd = c.pFrom_at_depart; row.__toObj = to;
      if (X7) { const N = Math.max(1, (to.npcs || []).length); row[C.toFEd] = R6(V1.totalFoodEquivalent(to) / N); try { const fd = V1.foodDebtOf(to); row[C.toDebt] = R6(fd ? fd.mean : 0); } catch (e) { }
        const o = offerOf(to, to.storage, 'd|' + to.name + '|' + d); row[C.offD] = R6(o[0]); row[C.offDS] = R6(o[1]); }
      if (X14) { row[C.toCold] = (to._fuelCov !== undefined && to._fuelCov < 1) ? R6(to._fuelCov) : 1;
        try { const fP = c.from._priceCache || E.computeShadowPrices(c.from), tP = to._priceCache || E.computeShadowPrices(to);
          const gross = E._impactSellV2(view(to, r, st0), r, amt), budget = gross * (1 - 0.03) / (1 + 0.03);
          let rr = c.returnRes && rr0ok(to, c.returnRes, r) ? c.returnRes : null;
          if (!rr) { let br = 0; for (const x in tP) { if (x === r || !((to.storage[x] || 0) > 1)) continue; const ra = (fP[x] || 0) / (tP[x] || Infinity); if (ra > br) { br = ra; rr = x; } } }
          let qty = 0; if (rr) { const w2 = Object.create(to); w2.storage = Object.assign({}, to.storage, { [r]: st0 + amt }); qty = E._impactBuyV2(w2, rr, budget, 0).qty; }
          row[C.d4] = R6(rr ? qty * (fP[rr] || 0) / amt : 0); row[C.d4res] = rr; row[C.d4qty] = R6(qty); } catch (e) { meta.e14 = String(e).slice(0, 200); } }
      if (X14B) { try { const fv = c.from, MT = prmOf(to, d), MF = prmOf(fv, d), fP = fv._priceCache || E.computeShadowPrices(fv), K = 8;
          const PR = MT.get(r); let gross = 0; for (let k = 0; k < K; k++) gross += pAtE(PR, st0 + amt * (k + 0.5) / K) * amt / K;
          const own = pAtE(MF.get(r), (fv.storage[r] || 0)); row[C.e5own] = R6(own);
          const nef = (fv._world && typeof fv._world.netExportFn === 'function') ? fv._world.netExportFn : null;
          for (const [col, useY] of [[C.e5x, false], [C.e5y, true]]) { let budget = gross * 0.97 / 1.03, val = 0; const cand = [];
            for (const [x, P] of MT) { if (x === r || !(P.s0 > 1)) continue; let vf = pAtE(MF.get(x), (fv.storage[x] || 0)); if (useY && nef) { try { vf = Math.max(vf, nef(fv, x) || 0); } catch (e) { } } const pt = pAtE(P, P.s0); if (!(vf > 0) || !(pt > 0)) continue; cand.push([vf / pt, x, P, vf]); }
            cand.sort((a, b) => b[0] - a[0]);
            for (const [, x, P, vf] of cand) { if (!(budget > 1e-9)) break; const av = P.s0 - 1, ch = av / K; for (let k = 0; k < K && budget > 1e-9; k++) { const pr = pAtE(P, P.s0 - ch * (k + 0.5)); const cost = pr * ch * 1.03; if (cost <= budget) { budget -= cost; val += ch * vf; } else { val += (budget / (pr * 1.03)) * vf; budget = 0; } } }
            row[col] = R6(val / amt); }
          let mbN = 0, mbVal = 0, top = null, tv = 0; for (const x in to.storage) { const q = to.storage[x] || 0; if (x === r || !(q > 1)) continue; const b = baseOf(to, x); if (!(b > 0) || !((fP[x] || 0) > b)) continue; mbN++; const vv = q * fP[x]; mbVal += vv; if (vv > tv) { tv = vv; top = x; } }
          row[C.mbN] = mbN; row[C.mbVal] = R6(mbVal); row[C.mbTop] = top; row[C.mbTopVal] = R6(tv); } catch (e) { meta.e14b = String(e && e.stack || e).slice(0, 300); } }
      if (X11) { const fv = c.from; try { const ctx = E._targetCtxV2(fv), T = E._targetV2(fv, r, ctx); if (T && T.base > 0) { const N = Math.max(1, fv.npcs.length); row[C.fAdj] = R6(E._priceFromV2(T) / T.base); row[C.fT] = R6(T.target); row[C.fS] = R6(T.sEff); const [wn, ws] = winOf(fv, r, T, ctx, N, fv._consEMA || {}); row[C.fWin] = wn; row[C.fWs] = ws; } } catch (e) { }
        const pb = p11(to, r, to.storage); row[C.bel1] = R6(pb[0] > 0 ? row[C.bel] * pb[1] / pb[0] : NaN); const pf = p11(fv, r, fv.storage); row[C.pf1] = R6(pf[0] > 0 ? (c.pFrom_at_depart || 0) * pf[1] / pf[0] : NaN);
        let sm = 0; const K = 8; for (let k = 0; k < K; k++) { const st = Object.assign({}, to.storage, { [r]: st0 + amt * (k + 0.5) / K }); sm += p11(to, r, st)[1]; } row[C.own1] = R6(pb[0] > 0 ? row[C.bel] * (sm / K) / pb[0] : NaN); }
      pend.set(c.id, row);
      { const k = to.name + '|' + r; if (!useH.has(k)) useH.set(k, { prev: st0, hist: [] }); } seenRes.add(r);
    }
  };
  const inSum = (k, d0, d1) => { let s = 0, o = 0, ns = 0, no = 0; return (fromName) => { s = 0; o = 0; ns = 0; no = 0; for (const [d, q, f] of (inflow.get(k) || [])) if (d > d0 && d <= d1) { if (f === fromName) { s += q; ns++; } else { o += q; no++; } } return [s, o, ns, no]; }; };
  const post = (w) => {
    const d = w.day | 0, V = (w.villages || []).filter((v) => v && !v._xz);
    // ① 어제 찍힌 장이 오늘 머리에 정산됐나 → 들어온 짐
    for (const [id, x] of P707) { const c = x.c; if (c._t707 === x.P) continue; P707.delete(id);
      if (X7 && x.row) { const rr = c._returningRes, ra = c._returningAmt || 0; x.row[C.ret] = rr || null; x.row[C.retAmt] = R6(ra); x.row[C.retBase] = R6(rr ? ra * baseOf(c.to, rr) : 0); x.row[C.retHome] = R6(rr ? ra * ((x.P.pricesFrom && x.P.pricesFrom[rr]) || 0) : 0); } const k = c.to.name + '|' + c.giveRes; let L = inflow.get(k); if (!L) inflow.set(k, L = []); L.push([d, x.P.give, c.from.name]); dayIn.set(k, (dayIn.get(k) || 0) + x.P.give);
      if (c.giveRes2 && c.giveAmt2 > 0) { const k2 = c.to.name + '|' + c.giveRes2; let L2 = inflow.get(k2); if (!L2) inflow.set(k2, L2 = []); const q2 = c.giveAmt2 * (1 - (x.P.loss || 0)); L2.push([d, q2, c.from.name]); dayIn.set(k2, (dayIn.get(k2) || 0) + q2); } }
    // ② 오늘 닿은 짐
    for (const c of (w.caravans || [])) { if (!c || !pend.has(c.id)) continue; const row = pend.get(c.id);
      const P = c._t707 && c._t707.d === d ? c._t707 : null;
      let kind = -1; if (P) kind = 0; else if (c.to && c.to.name !== row[C.to]) kind = 2; else if (c.state === 'inbound') kind = 1;
      if (kind < 0) continue;
      pend.delete(c.id);
      const to = row.__toObj, r = row[C.res];
      const stArr = P ? (P.stockTo[r] || 0) : ((to.storage[r] || 0));
      const pArr = P ? P.pTo : pAt(to, r, stArr);
      if (P) P707.set(c.id, { c, P, row });
      if (X7) { const o = offerOf(to, P ? P.stockTo : to.storage, 'a|' + to.name + '|' + d); row[C.offA] = R6(o[0]); row[C.offAS] = R6(o[1]); }
      const k = to.name + '|' + r; const [s, o, ns, no] = inSum(k, row[C.dd], d)(row[C.from]);
      const st0 = row[C.st0], give = P ? P.give : row[C.amt];
      Object.assign(row, { [C.kind]: kind, [C.ad]: d, [C.pArr]: R6(pArr), [C.stArr]: R6(stArr), [C.pA0]: R6(pAt(to, r, st0)), [C.pA1]: R6(pAt(to, r, st0 + s)), [C.pA2]: R6(pAt(to, r, st0 + s + o)),
        [C.inSame]: R6(s), [C.inOther]: R6(o), [C.nInSame]: ns, [C.nInOther]: no, [C.pSale]: R6(sellAvg(to, r, stArr, give)), [C.pAfter]: R6(pAt(to, r, stArr + give)) });
      if (X7) row[C.credit] = R6(row[C.pSale] * give);
      const ak = k + '|' + d; arrN.set(ak, (arrN.get(ak) || 0) + 1); row.__ak = ak;
      const u = useH.get(k); row[C.use30] = u && u.hist.length ? R6(u.hist.reduce((a, b) => a + b, 0) / u.hist.length) : null;
      row.push(R6(row.__pFd)); car.push(row);
    }
    // ③ 하루 쓰는 양(짐이 닿는 마을 · 품목만)
    if (d !== last && DIST) { let pop = 0, fd = 0, cold = 0, emptyV = 0; for (const v of V) { const n = (v.npcs || []).length; pop += n; fd += v._fdDeadTot || 0; if (n && v._fuelCov !== undefined && v._fuelCov < 1) cold++; if (!n) emptyV++; } daily.push([d, pop, fd, cold, emptyV]);
      for (const v of V) { if (!(v.npcs && v.npcs.length)) continue; let ctx; try { ctx = E._targetCtxV2(v); } catch (e) { continue; }
        for (const r of seenRes) { let T; try { T = E._targetV2(v, r, ctx); } catch (e) { continue; } if (!T || !(T.base > 0)) continue; const p = E._priceNowV2(v, r); hAdd(grpOf(r), p / T.base, T.sEff <= 0.1 + 1e-9); } } }
    if (d !== last && X7) { if (!TR) { const v0 = V.find((v) => v.npcs && v.npcs.length); if (v0) TR = Object.keys(E.computeShadowPrices(v0)); }
      if (TR) { F7.days++; for (const v of V) { if (!(v.npcs && v.npcs.length)) continue; let S = VS.get(v.name); if (!S) VS.set(v.name, S = { harm: [], dead0: v._fdDeadTot || 0, fl: [] });
        const dead = v._fdDeadTot || 0; let hb = 0; if (dead > S.dead0) hb |= 1; S.dead0 = dead; try { const fd = V1.foodDebtOf(v); if (fd && fd.mean > 0) hb |= 2; } catch (e) { }
        if (v._fuelCov !== undefined && v._fuelCov < 1) hb |= 4; if ((v._coldStress || 0) > 0 && Math.min(1, v._clothCov || 0) < 1) hb |= 8; try { if (V1.t1363ToolCrit(v)) hb |= 16; } catch (e) { }
        S.harm[d] = hb; let ctx; try { ctx = E._targetCtxV2(v); } catch (e) { continue; } const cons = v._consEMA || {}, fl = [], EA = S.eat || (S.eat = {}); for (const r in (v._foodEaten || {})) if (v._foodEaten[r] > 0) EA[r] = d;   // 먹음은 끔 판에서 `_consEMA` 에 안 적힌다(`T263_FOOD_CONS` 끔) → 지난 30날에 먹은 품목도 씀
        const EE = S.ee || (S.ee = {}); if (X11) { for (const r in EE) EE[r] *= 29 / 30; for (const r in (v._foodEaten || {})) EE[r] = (EE[r] || 0) + (v._foodEaten[r] || 0) / 30; }
        const NN = v.npcs.length, FE = X11 ? Math.max(0.1, V1.totalFoodEquivalent(v)) : 0, FN = X11 ? foodNeed(v, NN) : 0;
        for (const r of TR) { let T; try { T = E._targetV2(v, r, ctx); } catch (e) { continue; } if (!T || !(T.base > 0)) continue; const tr = seenRes.has(r);
          if (X11) { const SU = (E.SUBSISTENCE_PER_NPC || {})[r] || 0; let isF = false; try { isF = V1.t1113IsFood(v, r); } catch (e) { }
            if (SU > 0) { const u30 = ((cons[r] || 0) + (EE[r] || 0)) * 30; const k = 'R|' + r; if (u30 > 1e-9) h7(k, SU * NN * 30 / u30); else h7(k + '|0', 1); }
            if (tr) { const a0 = E._priceFromV2(T) / T.base; let tg = T.target, se = T.sEff; if (isF) { tg = FN; se = FE; } else if (SU > 0 && !(ctx.CAP_TARGET && ctx.CAP_TARGET[r] !== undefined)) tg = (cons[r] || 0) * 30;
              const a1 = Math.max(0.01, Math.min(T.maxAdj, tg > 0 ? Math.pow(tg / se, T.e) : 0)); w11('top0|' + (a0 >= 10 ? 1 : 0)); w11('top1|' + (a1 >= 10 ? 1 : 0)); if (a0 >= 10) w11('top01|' + (a1 >= 10 ? 1 : 0)); } }
          F7.vd = (F7.vd || 0) + 1; if (tr) F7.tvd = (F7.tvd || 0) + 1; if (!(T.sEff <= 0.1 + 1e-9)) continue; F7.fl = (F7.fl || 0) + 1; if (tr) F7.tfl = (F7.tfl || 0) + 1;
          const adj = E._priceFromV2(T) / T.base, cl = clsOf(v, r); if (!((cons[r] || 0) > 1e-6) && !(EA[r] != null && d - EA[r] < 30)) { add7('a', cl, adj, tr); if (X11 && tr) { const [wn, ws] = winOf(v, r, T, ctx, NN, cons); w11('a|' + cl + '|' + wn); w11('a|모두|' + wn); if (ws) w11('a|모두|ws'); } continue; } fl.push([r, cl, adj, tr, X11 && tr ? winOf(v, r, T, ctx, NN, cons) : null]); }
        if (fl.length) S.fl.push([d, fl]);
        while (S.fl.length && S.fl[0][0] <= d - 30) { const [d0, L] = S.fl.shift(); let any = 0; for (let k = d0 + 1; k <= d0 + 30; k++) any |= (S.harm[k] || 0);
          for (const [r, cl, adj, tr, wn] of L) { const lk = LINK[cl]; const cat = !lk ? 'u' : (any & lk) ? 'c' : 'b'; add7(cat, cl, adj, tr); if (wn) { w11(cat + '|' + cl + '|' + wn[0]); w11(cat + '|모두|' + wn[0]); if (wn[1]) w11(cat + '|모두|ws'); } if (cat === 'c') for (const [bit, nm] of [[1, '굶어 죽음'], [2, '먹을 것 빚'], [4, '땔감 모자람'], [8, '옷 없이 추움'], [16, '도구 바닥']]) if (any & lk & bit) h7('k|' + nm, adj); if (cat !== 'c' && any) h7('x|' + cat, adj); } } } } }
    if (d !== last) { last = d;
      for (const [k, u] of useH) { const [vn, r] = k.split('|'); const v = V.find((x) => x.name === vn); if (!v) continue; const st = (v.storage && v.storage[r]) || 0; const prod = (v.dailyProductionBuf && v.dailyProductionBuf[r]) || 0; const use = Math.max(0, u.prev + prod + (dayIn.get(k) || 0) - st); u.hist.push(use); if (u.hist.length > 30) u.hist.shift(); u.prev = st; }
      dayIn.clear();
      if (d % 30 === 0) for (const [k, L] of inflow) { while (L.length && L[0][0] < d - 60) L.shift(); }
    }
  };
  const _p = Module._extensions['.js'];
  Module._extensions['.js'] = function (m, filename) {
    const r = _p(m, filename);
    if (filename === V1F && !V1) V1 = m.exports;
    if (filename === V2F && typeof m.exports.tickWorldV2 === 'function' && !m.exports.__t1703obs) {
      E = m.exports; const t0 = E.tickWorldV2; E.__t1703obs = 1;
      E.tickWorldV2 = function (w) { const x = t0.apply(this, arguments); try { post(w); seen(w); } catch (e) { meta.err = String(e && e.stack || e).slice(0, 400); } return x; };
    }
    return r;
  };
  process.on('exit', () => { try { meta.useS = [...useH].slice(0, 5).map(([k, u]) => [k, u.prev, u.hist.slice(-5)]); for (const row of car) { row[C.nSameDay] = arrN.get(row.__ak) || 0; } meta.pend = pend.size; meta.cols = [...COLS, 'pFd']; const o = DIST ? { meta, car, daily, hist: Object.fromEntries(H) } : { meta, car }; if (X7) { o.h7 = H7; o.f7 = F7; } if (X11) o.w11 = W11; fs.writeFileSync(OUT, JSON.stringify(o)); } catch (e) { fs.writeFileSync(OUT + '.err', String(e && e.stack || e)); } });
}
