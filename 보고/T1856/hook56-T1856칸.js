// ===== T1856 관찰기 덧붙임(읽기만): 받는 곳 값 하루 떨어짐 — 목표 항 · 곳간 까닭 =====
V2T.push(['function _t1831OutF(bv, r, q) {', `global.__T56 = function (v, r) { try {
  const P = _priceParamsV2(v, r), N = v.npcs.length || 1, cnt = v.counts || {};
  const util = (T1188_ORE_SPLIT&&OreGoods.isOre(r))||FishGoods.isItem(r)?(UTILITY_WEIGHT[r]??0):(UTILITY_WEIGHT[r]||0.1);
  let k = 'x', t = {};
  if (r === 'tool' || r === 'bronze_tool' || r === 'iron_tool' || r === 'weapon' || r === 'armor' || r === 'clothes') k = 'cap';
  else {
    const subs = (SUBSISTENCE_PER_NPC[r] || 0) * N * _t1419Sub(v, r, 'ref');
    const flowT = subsGuard(r, 'price') ? 0 : ((v._consEMA || {})[r] || 0) * 30;
    const buffer = ORNAMENTAL[r] ? N * LUX_TARGET_PC : N * (util * 1.2);
    const derivT = v1.derivedInputTarget ? v1.derivedInputTarget(v, r) : 0;
    const buildT = v1.buildInputTarget ? v1.buildInputTarget(v, r) : 0;
    const pre = Math.max(subs, buffer, flowT, derivT) + buildT, fishT = _fishTarget(v, r, pre);
    const vf = !!(VARIETY_FOOD[r] && (v.dailyProductionBuf ? (v.dailyProductionBuf[r] || 0) / N : 0) < 0.05 && ((v1.T1243_FARM_ON || v1.T1260_FOOD_READS) ? v1.totalFoodEquivalent(v) : (v.storage.food || 0)) / N > 25);
    t = { subs, buffer, flowT, derivT, buildT, fishT, vt: vf ? N * VARIETY_TARGET_PC : 0 };
  }
  return [k, N, +P.target.toFixed(4), +P.sEff.toFixed(4), +(v.storage[r] || 0).toFixed(4), P.e, +P.maxAdj.toFixed(3), +P.base.toFixed(4), t];
} catch (e) { if (!global.__E56) { global.__E56 = 1; console.error('T56', e && e.stack); } return null; } };
function _t1831OutF(bv, r, q) {`]);
P['sim/economy-sim.js'].push(['function _cons(v, r, amt) { if (!(amt > 0)) return;', 'function _cons(v, r, amt) { if (!(amt > 0)) return; if (global.__C56) global.__C56(v, r, amt);']);
const K56={}; const k56=(n,r)=>K56[n+'|'+r]||(K56[n+'|'+r]={pr:0,co:0,hd:0,sl:0});
global.__C56=(v,r,a)=>{ k56(v.name,r).co+=a; };
const _hd56=global.__HD; global.__HD=function(c,res,received,slot,unsold){ if(_hd56) _hd56.apply(this,arguments); if(received>0) k56(c.from.name,res).hd+=received; };
const _d56b=global.__D54; global.__D54=(c,q)=>{ _d56b(c,q); if(q>0) k56(c.to.name,c.giveRes).sl+=q; };
const _dy56=module.exports.day; module.exports.day=function(world,d){ const r=_dy56.call(this,world,d); for(const v of world.villages){ const b=v.dailyProductionBuf; if(!b) continue; for(const x in b){ const q=b[x]; if(q>0) k56(v.name,x).pr+=q; } } return r; };
const snap56=(v,r)=>{ const k=k56(v.name,r); return [k.pr,k.co,k.hd,k.sl].map(z=>+z.toFixed(3)); };
const _cl56=global.__CL54; global.__CL54=(c,s,t)=>{ _cl56(c,s,t); const x=c.__x52; if(!x||!global.__T56) return; x.t0=global.__T56(c.to,c.giveRes); x.k0=snap56(c.to,c.giveRes); };
const _a56=global.__A52; global.__A52=(c,day,out)=>{ const x=c.__x52; if(x&&x.t0&&global.__T56){ x.t1=global.__T56(c.to,x.res); x.k1=snap56(c.to,x.res); } return _a56(c,day,out); };
