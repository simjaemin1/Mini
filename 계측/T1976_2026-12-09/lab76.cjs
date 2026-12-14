// T1976: lab46 + ARR 7번째 칸 = 제 원정 짐의 연장(tool · bronze_tool · iron_tool) 양
// T1946 랩 · 서버 훅(제품 0 · 메모리 안 글자 덧붙임) — economy-sim-v2.js 의 되사 감 두 길(낱 캐러밴 `_caravanTrade` · 바구니)을 적는다.
//   LAB46_OUT=<json>(랩) · 서버는 SBC_HOOK=1 && T577_OUT 일 때 LAB46_OUT.<pid>
//   T1946_KEEP=1 = 팔 ㉵: 자본재(도구 셋 · 옷)는 남이 되사 갈 때도 사람 × 1.2 를 남긴다(떠날 때 문 · 정산 문 둘 · `_impactBuyV2` held 두 자리)
'use strict';
const OUT0 = process.env.LAB46_OUT;
const isLab = /t17-metrics\.js$/.test(process.argv[1] || '');
const isSrv = process.env.SBC_HOOK === '1' && !!process.env.T577_OUT;
if (OUT0 && (isLab || isSrv)) {
  const fs = require('fs'), Module = require('module');
  const OUT = isSrv ? OUT0 + '.' + process.pid : OUT0;
  const KEEP = process.env.T1946_KEEP === '1';
  const CAP = { tool: 1, bronze_tool: 1, iron_tool: 1, clothes: 1 };
  if (KEEP) globalThis.__t46k = (v, r) => CAP[r] ? ((v && v.npcs && v.npcs.length) || 0) * 1.2 : 0;
  const R = [
    ['if (bStock <= bTarget * 1.0) return null;', 'if (bStock <= (globalThis.__t46k ? Math.max(bTarget, globalThis.__t46k(b.v, r)) : bTarget) * 1.0) return null;', 1],
    ['if (bStock <= 1) return null;', 'if (bStock <= (globalThis.__t46k ? Math.max(1, globalThis.__t46k(to, r)) : 1)) return null;', 1],
    ['!(v1.seedReserveAvail(c.to, returnRes) > 1)', '!(v1.seedReserveAvail(c.to, returnRes) > (globalThis.__t46k ? Math.max(1, globalThis.__t46k(c.to, returnRes)) : 1))', 1],
    ['v1.seedReserveHeld(c.to, returnRes))', 'v1.seedReserveHeld(c.to, returnRes) + (globalThis.__t46k ? globalThis.__t46k(c.to, returnRes) : 0))', 1],
    ['_impactBuyV2(b.v, r, budget, v1.seedReserveHeld(b.v, r))', '_impactBuyV2(b.v, r, budget, v1.seedReserveHeld(b.v, r) + (globalThis.__t46k ? globalThis.__t46k(b.v, r) : 0))', 1],
    // 관찰(값 무변): 정산 받아 올 짐을 고른 바로 뒤 · 산 뒤 · 바구니 받아 올 짐 뒤
    ['const returnRes = _settleRetResV2(world, c, day, pricesFrom, pricesTo, false);', 'const returnRes = _settleRetResV2(world, c, day, pricesFrom, pricesTo, false); if (globalThis.__t46a) globalThis.__t46a(world, c, day, pricesFrom, pricesTo, returnRes, deliveredGive, _delivered2, { fb: () => _settleFbArrV2(c.from, c.to, pricesFrom, pricesTo), T: TRADABLE, FC: FOOD_CLASSES, S: SUBSISTENCE_PER_NPC, tfe: (v) => v1.totalFoodEquivalent(v), fp: (v, r) => _t825FoodPer(v, r) });', 0],
    ['c._returningAmt = _buy.qty;', 'c._returningAmt = _buy.qty; if (globalThis.__t46b) globalThis.__t46b(c, _buy);', 0],
    ['c._retBasket = ret.concat(back);', 'c._retBasket = ret.concat(back); if (globalThis.__t46c) globalThis.__t46c(world, c, t, A, B, sold, ret, spent, { S: SUBSISTENCE_PER_NPC, tfe: (v) => v1.totalFoodEquivalent(v), fp: (v, r) => _t825FoodPer(v, r), FC: FOOD_CLASSES });', 0],
  ];
  const hit = R.map(() => 0); const files = [];
  const _c = Module.prototype._compile;
  Module.prototype._compile = function (src, filename) {
    if (/[\\/]sim[\\/]economy-sim-v2\.js$/.test(filename)) { files.push(filename);
      R.forEach(([a, b, k], i) => { if (k && !KEEP) return; if (src.indexOf(a) >= 0) { hit[i]++; src = src.replace(a, b); } }); }
    return _c.call(this, src, filename); };
  const NM = (v) => v && v.name;
  const fdays = (C, v) => { const n = (v.npcs || []).length || 1; return C.tfe(v) / (n * ((C.S && C.S.food) || 1)); };
  const isFood = (C, v, r) => !!(r && (C.FC[r] || r === 'wheat' || r === 'rice' || r === 'barley' || (C.fp && C.fp(v, r) > 0)));
  const EV = [];   // 되사 감 줄: [날, 길, 산 마을, 판 마을, 품목, 양, 값(곡선 적분), 고른 길, 값 비, 둘째 품목, 둘째 값 비, 문에 걸린 수(판 마을 >1 인데), 판 마을 사람, 판 마을 품목 앞, 먹을 것 날치, 실려 온 짐 [[품목, 양, 먹을 것?]...], 산 마을 굶음?, 판 마을 값(그 품목 · 먹을 것), 판 마을 지력 · 석기 품질]
  const ARR = [];  // 닿음 줄(모든 캐러밴): [날, 길, 보낸 마을, 받은 마을, 먹을 것 FE 어림(양 합), 돌 양]
  let pend = null;
  globalThis.__t46a = (world, c, day, pF, pT, rr, dg, d2, C) => {
    try { const cargo = [[c.giveRes, dg, isFood(C, c.to, c.giveRes)]]; if (c.giveRes2 && d2 > 0) cargo.push([c.giveRes2, d2, isFood(C, c.to, c.giveRes2)]);
      ARR.push([day, 's', NM(c.from), NM(c.to), +cargo.filter((x) => x[2]).reduce((s, x) => s + x[1], 0).toFixed(2), +cargo.filter((x) => x[0] === 'stone').reduce((s, x) => s + x[1], 0).toFixed(2), +cargo.filter((x) => x[0] === 'tool' || x[0] === 'bronze_tool' || x[0] === 'iron_tool').reduce((s, x) => s + x[1], 0).toFixed(2)]);
      pend = null; if (!rr) return;
      const how = rr === c.returnRes ? (c.from.surplusEMA && c.from.surplusEMA.food < 0 ? 'dep-crisis' : 'dep') : (c.from.surplusEMA && c.from.surplusEMA.food < 0 && C.FC[rr] ? 'crisis-food' : 'settle');
      const arr = C.fb(); let r1 = null, q1 = 0, r2 = null, q2 = 0, blocked = 0;
      for (let i = 0; i < C.T.length; i++) { const r = C.T[i], q = arr[i]; if (r === c.giveRes) continue; if (q === null) { if ((c.to.storage[r] || 0) > 1) blocked++; continue; } if (q > q1) { r2 = r1; q2 = q1; r1 = r; q1 = q; } else if (q > q2) { r2 = r; q2 = q; } }
      const n = (c.to.npcs || []).length; const ratio = (pF[rr] > 0 && pT[rr] > 0) ? pF[rr] / pT[rr] : null; const sec = rr === r1 ? r2 : r1; const secQ = rr === r1 ? q2 : q1;
      pend = [day, 'one', NM(c.from), NM(c.to), rr, 0, 0, how, ratio != null ? +ratio.toFixed(3) : null, sec, sec ? +secQ.toFixed(3) : null, blocked, n, +(c.to.storage[rr] || 0).toFixed(2), +fdays(C, c.to).toFixed(1), cargo.map((x) => [x[0], +x[1].toFixed(2), x[2] ? 1 : 0]), c.from.surplusEMA && c.from.surplusEMA.food < 0 ? 1 : 0, [+(pT[rr] || 0).toFixed(3), +(pT.food || 0).toFixed(3)], [c.to.land ? +(c.to.land.fertility || 0).toFixed(3) : null, c.to._toolQ != null ? +(+c.to._toolQ).toFixed(3) : null]];
    } catch (e) { if (!globalThis.__e46) { globalThis.__e46 = 1; try { fs.writeFileSync(OUT + '.err', String(e.stack)); } catch (e2) {} } } };
  globalThis.__t46b = (c, b) => { if (!pend) return; if (b.qty > 0) { pend[5] = +b.qty.toFixed(3); pend[6] = +b.cost.toFixed(3); if (CAP[pend[4]]) EV.push(pend); } pend = null; };
  globalThis.__t46c = (world, c, day, A, B, sold, ret, spent, C) => {
    try { ARR.push([day, 'b', NM(A), NM(B), +sold.filter((x) => isFood(C, B, x.res)).reduce((s, x) => s + x.amt, 0).toFixed(2), +sold.filter((x) => x.res === 'stone').reduce((s, x) => s + x.amt, 0).toFixed(2), +sold.filter((x) => x.res === 'tool' || x.res === 'bronze_tool' || x.res === 'iron_tool').reduce((s, x) => s + x.amt, 0).toFixed(2)]);
      const n = (B.npcs || []).length;
      for (const it of ret) { if (!CAP[it.res]) continue; const pb = (B._priceCache || {});
        EV.push([day, 'bask', NM(A), NM(B), it.res, +it.amt.toFixed(3), null, 'basket', null, null, null, null, n, +((B.storage[it.res] || 0) + it.amt).toFixed(2), +fdays(C, B).toFixed(1), sold.map((x) => [x.res, +x.amt.toFixed(2), isFood(C, B, x.res) ? 1 : 0]), A.surplusEMA && A.surplusEMA.food < 0 ? 1 : 0, [+(pb[it.res] || 0).toFixed(3), +(pb.food || 0).toFixed(3)], [B.land ? +(B.land.fertility || 0).toFixed(3) : null, B._toolQ != null ? +(+B._toolQ).toFixed(3) : null]]); }
    } catch (e) { if (!globalThis.__e46) { globalThis.__e46 = 1; try { fs.writeFileSync(OUT + '.err', String(e.stack)); } catch (e2) {} } } };
  const dump = () => { try { fs.writeFileSync(OUT, JSON.stringify({ hit, KEEP, files, cols: ['day', 'path', 'buyer', 'seller', 'res', 'qty', 'cost', 'how', 'ratio', 'sec', 'secRatio', 'blocked', 'sellerN', 'sellerStockBefore', 'sellerFoodDays', 'cargo', 'buyerCrisis', 'sellerPrice[res,food]', 'sellerFert,toolQ'], EV, ARR })); } catch (e) {} };
  if (isSrv) { let k = 0; setInterval(() => { if (++k % 10 === 0) dump(); }, 30000).unref(); }
  process.on('exit', () => { if (files.length) dump(); });
}
