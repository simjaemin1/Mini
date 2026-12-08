// ===== T1852 관찰기(읽기만 · 메모리 안 덧붙임): 떠날 때 본 원정 값 ↔ 닿아서 다시 본 값 ↔ 실제 번 값 =====
const V2T=P['sim/economy-sim-v2.js'];
// 닿을 때: 고른 곳 · 둘째 · 셋째를 떠날 때 식 그대로(나가는 다리 _legProfitPerUnit × 양 + _t1794RetValue) 다시 셈
V2T.push(['    const rerouted = c._rerouted || 0;\n', `    const rerouted = c._rerouted || 0;
    if (global.__A52 && c.__x52 && !c.__x52.arr) { try {
      const X = c.__x52, a = { v: c.from, prices: pricesFrom }, out = [];
      for (const nm of [X.to].concat(X.alts.map(z => z[0]))) {
        const bv = world.villages.find(v => v.name === nm); if (!bv) { out.push(null); continue; }
        const bp = bv === c.to ? pricesTo : computeShadowPrices(bv), b = { v: bv, prices: bp };
        const dist = v1.villageDist(c.from, bv); const R = _legRiskV2(world, a, b, dist);
        const pTo0 = (bp[X.res] || 0) * FORWARD_PRICE_MARGIN_NEV;
        const ppu = _legProfitPerUnit(a.prices[X.res] || 0, T784_CARGO_AGE ? pTo0 * _t784F(X.res, travelDaysForDistance(dist), day, _elevKmOf(bv)) : pTo0, R.transportCostPerUnit, R.expectedLossRatio);
        global.__R52 = null;
        const ret = _t1794RetValue(world, a, b, X.N, X.res, X.amt, R.expectedLossRatio, R.transportCostPerUnit, X.mv, dist, !!(c.from.surplusEMA && c.from.surplusEMA.food < 0), day, null);
        out.push([nm, +(ppu * X.amt).toFixed(3), +ret.toFixed(3), global.__R52]);
      }
      global.__A52(c, day, out);
    } catch (e) { if (!global.__E52) { global.__E52 = 1; console.error('T52', e && e.stack); } } }
`]);
V2T.push(['  if (global.__R18) global.__R18(a, b, r, giveRes, buy.qty, loss, a.prices[r] || 0, _t1818HomeP(a.v, r, buy.qty * (1 - loss)));', '  if (global.__R18) global.__R18(a, b, r, giveRes, buy.qty, loss, a.prices[r] || 0, _t1818HomeP(a.v, r, buy.qty * (1 - loss))); global.__R52 = [r, +buy.qty.toFixed(3), +(buy.cost / buy.qty).toFixed(4), +(a.prices[r] || 0).toFixed(4), +_t1818HomeP(a.v, r, buy.qty * (1 - loss)).toFixed(4)];']);
V2T.push(['      c._returningAmt = _buy.qty; global.__CS(', '      c._returningAmt = _buy.qty; if (global.__S52) global.__S52(c, day, returnRes, _buy.qty, _buy.cost, netCreditAfterArrival); global.__CS(']);
V2T.push(['function _homeDepositV2(c, res, received, slot, unsold) { if (global.__HD) global.__HD(c, res, received, slot, unsold);', 'function _homeDepositV2(c, res, received, slot, unsold) { if (global.__HD) global.__HD(c, res, received, slot, unsold); if (global.__H52 && c.__x52 && slot === \'ret\' && !unsold) global.__H52(c, res, received, _t1818HomeP(c.from, res, received), computeShadowPrices(c.from)[res] || 0, _priceParamsV2(c.from, res));']);
const X52=[]; const CAND={}; let D52=-1;
const _d52=module.exports.day; module.exports.day=function(world,d){ if(d!==D52){ D52=d; for(const k in CAND) delete CAND[k]; }
  if(world.onT1794 && !world.onT1794.__52){ const prev=world.onT1794; const f=function(day,a,b,res,give,ret,tot,N,Nu,loss,tc,mv,dist){ try{ prev.apply(this,arguments); }catch(e){} const k=a.v.name+'|'+res; (CAND[k]||(CAND[k]=[])).push([b.v.name,+tot.toFixed(3),+give.toFixed(3),+ret.toFixed(3),N,Nu,mv,global.__R52]); }; f.__52=1; world.onT1794=f; }
  return _d52.call(this,world,d); };
const _cl52=global.__CL; global.__CL=function(c,best,tripDays,day,av,mv){ _cl52.apply(this,arguments);
  const L=(CAND[av.name+'|'+c.giveRes]||[]).filter(z=>z[0]!==c.to.name).sort((p,q)=>q[1]-p[1]);
  const me=(CAND[av.name+'|'+c.giveRes]||[]).filter(z=>z[0]===c.to.name).pop();
  const m=CLM.get(c);
  c.__x52={ d:day, from:av.name, to:c.to.name, res:c.giveRes, amt:best.N_units, N:me?me[4]:av.npcs.length, mv:me?me[6]:mv, tc:m?m.tc:null,
    dep:[+best.profit.toFixed(3),+(best.profitPerUnit*best.N_units).toFixed(3),+(best.profit-best.profitPerUnit*best.N_units).toFixed(3),me?me[7]:null], alts:L.slice(0,2).map(z=>[z[0],z[1]]), arr:null, set:null, home:null, g2:!!c.giveRes2 };
  X52.push(c.__x52); };
global.__A52=(c,day,out)=>{ c.__x52.arr=[day,c.to.name].concat([out]); };
global.__S52=(c,day,r,q,cost,net)=>{ if(c.__x52) c.__x52.set=[day,r,+q.toFixed(3),+cost.toFixed(3),+net.toFixed(3)]; };
global.__H52=(c,res,rec,pInt,pFlat,PP)=>{ const x=c.__x52; x.home=[(W31&&W31.day)||D52,res,+rec.toFixed(3),+pInt.toFixed(4),+pFlat.toFixed(4),PP?+(PP.sEff/Math.max(1e-9,PP.target)).toFixed(4):null]; const m=CLM.get(c); if(m){ x.r8=m.r[8]; } };
const _e52=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.x52.json',JSON.stringify(X52)); return _e52.call(this,world,seed,days); };
