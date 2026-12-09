// ===== T1854 관찰기 덧붙임(읽기만): 몰림 — 떠난 뒤 닿기 전 같은 곳에 먼저 부려진 같은 품목(제 마을 · 남의 마을) =====
// 닿은 곳 다시 셈에 T1831 곱을 넣는다(켬 판에서 떠날 때 식과 같게 · 끔 판이면 곱 1)
{ let i=-1; V2T.forEach((z,j)=>{ if(z[0].startsWith('    const rerouted = c._rerouted || 0;')) i=j; }); if(!V2T[i][1].includes('FORWARD_PRICE_MARGIN_NEV;')) throw new Error('T54 patch');
  V2T[i][1]=V2T[i][1].replace("const pTo0 = (bp[X.res] || 0) * FORWARD_PRICE_MARGIN_NEV;","const pTo0 = (bp[X.res] || 0) * FORWARD_PRICE_MARGIN_NEV * ((T1831_OUT_IMPACT && T1794_RETURN_VALUE) ? _t1831OutF(bv, X.res, X.amt * (1 - R.expectedLossRatio)) : 1);")
    .replace("      global.__A52(c, day, out);","      { const _P = _priceParamsV2(c.to, X.res); out.push(['__s', +_P.sEff.toFixed(3), +_P.target.toFixed(3), +(pricesFrom[X.res] || 0).toFixed(4), +(pricesTo[X.res] || 0).toFixed(4), +(c.pFrom_at_depart || 0).toFixed(4), +(c.pTo_at_depart || 0).toFixed(4)]); }\n      global.__A52(c, day, out);"); }
// 떠날 때 받는 곳 곳간
V2T.push(['      global.__CL(world.caravans[world.caravans.length - 1], best, tripDays, day, a.v, lp.mv);','      global.__CL(world.caravans[world.caravans.length - 1], best, tripDays, day, a.v, lp.mv); if (global.__CL54) { const _c = world.caravans[world.caravans.length - 1]; const _P = _priceParamsV2(_c.to, _c.giveRes); global.__CL54(_c, _P.sEff, _P.target); }']);
// 부려진 양 = 정산 때 닿은 짐(deliveredGive)
{ const i=V2T.findIndex(z=>z[0].startsWith('      c._returningAmt = _buy.qty; global.__CS('));
  V2T[i][1]=V2T[i][1].replace('global.__S52(c, day, returnRes, _buy.qty, _buy.cost, netCreditAfterArrival);','global.__S52(c, day, returnRes, _buy.qty, _buy.cost, netCreditAfterArrival); if (global.__D54) global.__D54(c, deliveredGive);'); }
const CUM={}; const cumK=(to,res)=>CUM[to+'|'+res]||(CUM[to+'|'+res]={t:0,by:{}});
global.__CL54=(c,s,t)=>{ const x=c.__x52; if(!x) return; const k=cumK(x.to,x.res); x.c0=[k.t,k.by[x.from]||0,+s.toFixed(3),+t.toFixed(3)]; };
global.__D54=(c,q)=>{ const x=c.__x52; if(!x||!(q>0)) return; const k=cumK(c.to.name,c.giveRes); k.t+=q; k.by[c.from.name]=(k.by[c.from.name]||0)+q; };
const _a54=global.__A52; global.__A52=(c,day,out)=>{ const x=c.__x52; if(x&&x.c0){ const k=cumK(x.to,x.res); x.c1=[k.t,k.by[x.from]||0]; } return _a54(c,day,out); };
