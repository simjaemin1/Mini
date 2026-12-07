// ===== T1845 관찰기(읽기만 · 메모리 안 덧붙임): 닿는 틱마다 세 길 값 =====
//   ㉠ 여기서 팔고(적분 × 신선도 · 세 뒤) 그 돈 ÷ (1 + 세)로 받아 올 짐을 사서(정산 고르기 · 적분) 집으로 — 집 값 = 떠날 때 받아 올 다리 읽기(_legProfitPerUnit(0, 집 적분 값, 운반비, 길 잃음) × 양)
//   ㉡ 다른 곳 중 같은 셈(그곳 적분 판 값 → 그곳 받아 올 짐 → 집) − 더 걷는 값(문의 extraTransport 식)이 가장 큰 곳 · ㉢ 실은 짐 그대로 집으로(같은 집 값 읽기)
P['sim/economy-sim-v2.js'].push(['    const rerouted = c._rerouted || 0;\n', `    const rerouted = c._rerouted || 0;
    if (global.__T45) { try {
      const _home = (v, r, q, tc, loss) => q > 0 ? _legProfitPerUnit(0, _t1818HomeP(c.from, r, q * (1 - loss)), tc, loss) * q : 0;
      const _chain = (bv, bp, q, dAt) => { const g = _impactSellV2(bv, c.giveRes, q) * (T784_CARGO_AGE ? _t784Arrive(c, c.giveRes, dAt) : 1); const net = g * (1 - TAU);
        const rr = _settleRetResV2(world, { from: c.from, to: bv, giveRes: c.giveRes, returnRes: c.returnRes }, day, pricesFrom, bp, true);
        const dh = v1.villageDist(bv, c.from); const R = _legRiskV2(world, { v: bv }, { v: c.from }, dh);
        if (!rr) return [0, null, 0, net];
        const buy = _impactBuyV2(bv, rr, net / (1 + TAU), v1.seedReserveHeld(bv, rr));
        return [_home(bv, rr, buy.qty, R.transportCostPerUnit, R.expectedLossRatio), rr, buy.qty, net]; };
      const A = _chain(c.to, pricesTo, deliveredGive, day);
      const Rh = _legRiskV2(world, { v: c.to }, { v: c.from }, v1.villageDist(c.to, c.from));
      const C = _home(c.to, c.giveRes, deliveredGive, Rh.transportCostPerUnit, Rh.expectedLossRatio);
      let Bb = null, gateAlt = null;
      for (const b of world.villages) {
        if (b === c.to || b === c.from) continue;
        if (b.isolated && day < b.isolatedUntilDay) continue;
        if ((c.from && c.from._grudgeBlock && c.from._grudgeBlock[b.name]) || (b._grudgeBlock && c.from && b._grudgeBlock[c.from.name])) continue;
        const dH = v1.villageDist(c.to, b); if (dH > (world.infoRange || 400)) continue;
        const ap = computeShadowPrices(b); const altRev = deliveredGive * (ap[c.giveRes] || 0) * (1 - TAU);
        const xT = T1152_TC ? _t1152Tc(c._t1152Mv || 0, dH, c.giveRes) * deliveredGive : (TRANSPORT_COST_PER_1000 * dH / 1000) * deliveredGive;
        const altNet = altRev - xT;
        if (!gateAlt || altNet > gateAlt[1]) gateAlt = [b.name, altNet];
        if (!(altNet > 0)) continue;
        const L2 = _legRiskV2(world, { v: c.to }, { v: b }, dH).expectedLossRatio;
        const ch = _chain(b, ap, deliveredGive * (1 - L2), day + travelDaysForDistance(dH));
        const val = ch[0] - xT;
        if (!Bb || val > Bb[1]) Bb = [b.name, val, ch[1], altNet];
      }
      global.__T45(c, day, [c.giveRes, expectedRevenue, sunkCost, rerouted, A[0], A[1], A[3], Bb ? Bb[1] : null, Bb ? Bb[0] : null, Bb ? Bb[3] : null, gateAlt ? gateAlt[1] : null, C, deliveredGive]);
    } catch (e) { if (!global.__T45E) { global.__T45E = 1; console.error('T45', e && e.stack); } } }
`]);
const R45=[];
global.__T45=(c,day,x)=>{ const m=CLM.get(c); R45.push([day,c.from.name,c.to.name].concat(x.map(z=>typeof z==='number'?+z.toFixed(3):z)).concat([m?[m.r[6],+(m.r[5]-m.r[6]).toFixed(2)]:null,null])); c.__t45=R45.length-1; };
const _b45=global.__BAIL; global.__BAIL=function(c,day,k){ if(_b45) _b45.apply(this,arguments); if(c.__t45!=null&&R45[c.__t45][17]==null) R45[c.__t45][17]=k; };
const _e45=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.t45.json',JSON.stringify(R45)); return _e45.call(this,world,seed,days); };
