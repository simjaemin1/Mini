// T1732 study hook (T1727 + cut ages + ledger dump) (T1723 + L terms) (글자 자리 쓰임 · 마을-날 장부): yearly append lines. In-memory patches only (wood flows + decay).
const fs=require('fs'), Module=require('module');
const ROOT='/tmp/t63post', OUT=process.env.HK_OUT, ARM=process.env.HK_ARM||'?';
let DEC=0; const FX={}; const fx=(v)=>FX[v.name]||(FX[v.name]={exp:0,imp:0});
global.__T5D=(r,q,v)=>{ if(r==='wood'&&q>0){ DEC+=q; if(v) DU(v).rot+=q; } };
const RX=[]; global.__WXR=(res,v,k,q)=>{ if(res==='wood'&&q>0) fx(v)[k]+=q; if(q>0&&global.__DAY<(+process.env.HK_RXD||0)) RX.push([global.__DAY,v.name,res,k,+q.toFixed(2)]); };
const P={
 'sim/economy-sim.js':[
  [`  v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;
`,`  v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1; v.__fc = [fuelNeed, strawFuel, _lowFuel, fuelFromWood, (v.storage.wood || 0) + fuelFromWood, smelters * SMELT_FUEL_PER];
`],
  ["  const trees = nm + ns + left / T.Em;\n","  const trees = nm + ns + left / T.Em; global.__CV(v, day, ns * Es, nm * T.Em);\n"],
  ["_cons(v, 'wood', fuelFromWood);","_cons(v, 'wood', fuelFromWood); global.__WU(v,'fuel',fuelFromWood);"],
  ["_cons(v, 'wood', built * _HW);","_cons(v, 'wood', built * _HW); global.__WU(v,'house',built * _HW);"],
  ["_cons(v, 'wood', _rep * _HW);","_cons(v, 'wood', _rep * _HW); global.__WU(v,'house',_rep * _HW);"],
  ["if (fromWood > 0) { v.storage.wood = Math.max(0, wd - fromWood); _cons(v, 'wood', fromWood); }","if (fromWood > 0) { v.storage.wood = Math.max(0, wd - fromWood); _cons(v, 'wood', fromWood); global.__WU(v,'smelt',fromWood); }"],
  ["v.storage.wood -= w; _cons(v, 'wood', w);","v.storage.wood -= w; _cons(v, 'wood', w); global.__WU(v,'kiln',w);"],
  ["v.storage.wood -= _bAmt * SELF_BOW_WOOD;","v.storage.wood -= _bAmt * SELF_BOW_WOOD; global.__WU(v,'bow',_bAmt * SELF_BOW_WOOD);"],
  ["if (!deferUse) _cons(v, item, take);","if (!deferUse) _cons(v, item, take); if (item === 'wood') global.__WU(v,'build',take);"],
  ["function actMaterialsPlaced(v,item,n) { if(v && n>0) _cons(v,item,n); }","function actMaterialsPlaced(v,item,n) { if(v && n>0) _cons(v,item,n); if(v && n>0 && item==='wood') global.__WU(v,'build',n); }"],
  ["v.treasury.wood = (v.treasury.wood || 0) + tax;","v.treasury.wood = (v.treasury.wood || 0) + tax; global.__WU(v,'tax',tax);"],
  ["  const _fuelKraw = woodCapFlow / fuelNeedPC;","  const _fuelKraw = woodCapFlow / fuelNeedPC; v.__fk = [_woodCapRaw, woodCapFlow, fuelNeedPC, fuelNeed, slotK, prodK, _fuelKraw];"],
  ["  v._t1642WantY = trees; v._t1642CutCum","  global.__CUT(v, units, trees); v._t1642WantY = trees; v._t1642CutCum"],
  ["      Q.si++; L.stump -= c[1];","      Q.si++; L.stump -= c[1]; global.__RG(v, g, c[1]);"],
  ["      Q.ai++; L.sap -= c[1];","      Q.ai++; L.sap -= c[1]; global.__RG(v, 's2b', c[1]);"],
  ["  const L = t1650Labor(R.need, Sstar, store, R.days, per, free, stand, T1734_CUT_CAP ? ((T1746_SAPLING_VALUE && T1741_CUT_MATURE) ? Math.min(t1710ForestDay(v), t1746SapCap(v, day, store)) : t1710ForestDay(v)) : null);   // ★[T1746] 켬 = 그 상한에 \"다 자란 그루 + 값이 R* 로 내려올 때까지의 어린나무\"를 더 건다(끔 = 종전) · 켬 = 그날 벰 상한이 연료 칸과 같은 숲 하루 양을 읽는다(null = 종전 stand ÷ D)","  const L = t1650Labor(R.need, Sstar, store, R.days, per, free, stand, T1734_CUT_CAP ? ((T1746_SAPLING_VALUE && T1741_CUT_MATURE) ? Math.min(t1710ForestDay(v), t1746SapCap(v, day, store)) : t1710ForestDay(v)) : null);   // ★[T1746] 켬 = 그 상한에 \"다 자란 그루 + 값이 R* 로 내려올 때까지의 어린나무\"를 더 건다(끔 = 종전) · 켬 = 그날 벰 상한이 연료 칸과 같은 숲 하루 양을 읽는다(null = 종전 stand ÷ D)\n  { const _A = v._t1642Ahead || { H: t1149LeanDays(day), cs: 0 }; v.__pl = [R.need, R.days, Sstar, store, stand, per, free, _A.cs || 0, landWoodShare(v), (v.housing === undefined) ? 0 : Math.max(0, N * HOUSE_BUFFER - v.housing) * houseCostPerCap('wood'), lj, L, alt, T1734_CUT_CAP ? t1710ForestDay(v) : null, (T1734_CUT_CAP && T1746_SAPLING_VALUE && T1741_CUT_MATURE) ? t1746SapCap(v, day, store) : null]; }"],
  ["  v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;","  v.__fs = [fuelNeed, strawFuel, _lowFuel, fuelFromWood, v._coldStress || 0]; v._fuelCov = fuelNeed > 0 ? (strawFuel + _lowFuel + fuelFromWood) / fuelNeed : 1;"],
  ["    ? Math.max(0.9, Math.min(1.1, 1 + (v.lastStats.health - 0.5) * HEALTH_PROD_W)) : 1;","    ? Math.max(0.9, Math.min(1.1, 1 + (v.lastStats.health - 0.5) * HEALTH_PROD_W)) : 1; v.__hpm = [_hpm, v.lastStats ? v.lastStats.health : null];"],
  ["    c[1] -= take; L.sap -= take; ns += take; left -= take * Es;","    c[1] -= take; L.sap -= take; ns += take; left -= take * Es; global.__CA(v, day, day - c[0], take);"],
  ["  if (trees > 0) { for (const s of L.keys) L.q[s].st.push([day, trees * L.sh[s]]); L.stump += trees; }","  global.__CM(v, day, nm + left / T.Em); if (trees > 0) { for (const s of L.keys) L.q[s].st.push([day, trees * L.sh[s]]); L.stump += trees; }"],
 ["    v.counts[newJob] = (v.counts[newJob] || 0) + 1;\n    v._dPAccum -= 1;","    v.counts[newJob] = (v.counts[newJob] || 0) + 1; global.__BIRTH(v);\n    v._dPAccum -= 1;"],
  ["    if (T1760_MOD_IN_K || T1769_BIRTH_IN_K) { const _s","    global.__KB(v, _homeN, K); if (T1760_MOD_IN_K || T1769_BIRTH_IN_K) { const _s"],
 ],
'sim/economy-sim-v2.js':[
  ['    const expectedRevenue = deliveredGive * pTo * (1 - TAU);','    const expectedRevenue = deliveredGive * pTo * (1 - TAU); if (global.__ARR) global.__ARR(c, day, deliveredGive, pTo);'],
  ['        c._rerouted = rerouted + 1;','        c._rerouted = rerouted + 1; if (global.__BAIL) global.__BAIL(c, day, 2);'],
  ['      // 2) 대안 없음 → 빈손 귀환 (자원 보존)','      if (global.__BAIL) global.__BAIL(c, day, 1);   // 2) 대안 없음 → 빈손 귀환 (자원 보존)'],
  ['function _homeDepositV2(c, res, received, slot, unsold) {','function _homeDepositV2(c, res, received, slot, unsold) { if (global.__HD) global.__HD(c, res, received, slot, unsold);'],
  ['  return _legProfitPerUnit(buy.cost / buy.qty, T1818_RET_HOME_IMPACT ?','  if (global.__R18) global.__R18(a, b, r, giveRes, buy.qty, loss, a.prices[r] || 0, _t1818HomeP(a.v, r, buy.qty * (1 - loss)));\n  return _legProfitPerUnit(buy.cost / buy.qty, T1818_RET_HOME_IMPACT ?'],
  ['      v1.tickVillage(v, world.day);','      global.__CD(v); v1.tickVillage(v, world.day);'],
  [`    target = _fishTarget(v,r,Math.max(_t1725Subs(v, r, subs), buffer, flowT, derivT) + buildT);
    // ★식량 다양성 수요`,`    target = _fishTarget(v,r,Math.max(_t1725Subs(v, r, subs), buffer, flowT, derivT) + buildT); if (r === 'wood') v.__tw = [_t1725Subs(v, r, subs) / _t1419Sub(v, r, 'ref'), _t1419Sub(v, r, 'ref'), buffer, flowT, derivT, buildT, target];
    // ★식량 다양성 수요`],
  [`  return _t1152Food(v, r, { base, e: elast, target, sEff: stock, physical`,`  if (r === 'wood' && v.__tw) { v.__tw[7] = target; v.__tw[8] = stock; v.__tw[9] = elast; }
  return _t1152Food(v, r, { base, e: elast, target, sEff: stock, physical`],
  ['    v.storage[r] = have - take;\n','    v.storage[r] = have - take; if (r === \'wood\') global.__WU(v,\'subs\',take);\n'],
  ['    v.storage[r] = s * (1 - rate);','    v.storage[r] = s * (1 - rate); global.__T5D(r,s*rate,v);'],
  ['    av.storage[r] -= q;\n','    av.storage[r] -= q; global.__WXR(r,av,\'exp\',q);\n'],
  ['    B.storage[it.res] = (B.storage[it.res] || 0) + qs;','    B.storage[it.res] = (B.storage[it.res] || 0) + qs; global.__WXR(it.res,B,\'imp\',qs);'],
  ['    B.storage[r] = (B.storage[r] || 0) - n;','    B.storage[r] = (B.storage[r] || 0) - n; global.__WXR(r,B,\'exp\',n);'],
  ['      a.v.storage[cand.res] -= N_units;','      a.v.storage[cand.res] -= N_units; global.__WXR(cand.res,a.v,\'exp\',N_units);'],
  ['        a.v.storage[_res2] -= _n2;','        a.v.storage[_res2] -= _n2; global.__WXR(_res2,a.v,\'exp\',_n2);'],
  ['    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive;','    c.to.storage[c.giveRes] = (c.to.storage[c.giveRes] || 0) + deliveredGive; global.__WXR(c.giveRes,c.to,\'imp\',deliveredGive); global.__TAG(c.to,c.giveRes,\'vimp\',deliveredGive);'],
  ['      c.to.storage[c.giveRes2] = (c.to.storage[c.giveRes2] || 0) + _delivered2;','      c.to.storage[c.giveRes2] = (c.to.storage[c.giveRes2] || 0) + _delivered2; global.__WXR(c.giveRes2,c.to,\'imp\',_delivered2); global.__TAG(c.to,c.giveRes2,\'vimp\',_delivered2);'],
  ['      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty;','      c.to.storage[returnRes] = (c.to.storage[returnRes] || 0) - _buy.qty; global.__WXR(returnRes,c.to,\'exp\',_buy.qty); global.__TAG(c.to,returnRes,\'vexp\',_buy.qty);'],
  ['  c.from.storage[res] = (c.from.storage[res] || 0) + received;','  c.from.storage[res] = (c.from.storage[res] || 0) + received; global.__WXR(res,c.from,\'imp\',received); global.__TAG(c.from,res,\'home\',received);'],

  ['    while (caravansLaunched + currentlyTrading < spareCap) {','    global.__CW0(a.v, spareCap, currentlyTrading, day);\n    while (caravansLaunched + currentlyTrading < spareCap) {'],
  ['      if (!lp.npc) break;','      if (!lp.npc) { global.__CWX(a.v,\'nolp\'); break; }'],
  ['      if (!candidates.length) break;','      global.__CWC(a.v, candidates); if (!candidates.length) { global.__CWX(a.v,\'nocand\'); break; }'],
  ['      if (!best) break;','      if (!best) { global.__CWX(a.v,\'nobest\'); break; }'],
  ['      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) break;','      if (best.profit <= lp.mv * tripDays * (1 - 0.5 * slack)) { global.__CWX(a.v,\'opp\',best.profit,lp.mv*tripDays*(1-0.5*slack)); break; }'],
  ['      c._returningAmt = _buy.qty;','      c._returningAmt = _buy.qty; global.__CS(c, netCreditAfterArrival - ((c.giveAmt||0)*(c.pFrom_at_depart||0) + (c.giveAmt2||0)*(c.pFrom2_at_depart||0))*(1+TAU), (tc)=>_legProfitPerUnit(_buy.cost/_buy.qty, pricesFrom[returnRes]||0, tc, outboundLoss)*_buy.qty, returnRes, _buy.qty, day);'],
  ['      c._returningRes = null;\n      c._returningAmt = 0;\n    }\n','      c._returningRes = null;\n      c._returningAmt = 0; global.__CS(c, netCreditAfterArrival - ((c.giveAmt||0)*(c.pFrom_at_depart||0) + (c.giveAmt2||0)*(c.pFrom2_at_depart||0))*(1+TAU), null, null, 0, day);\n    }\n'],
  ['      if (_LOTH) { const _c = world.caravans[world.caravans.length - 1]; if (_lotG)','      global.__CL(world.caravans[world.caravans.length - 1], best, tripDays, day, a.v, lp.mv);\n      if (_LOTH) { const _c = world.caravans[world.caravans.length - 1]; if (_lotG)'],
  ['      if (world.onTradeLeg) {','      global.__CTL(a.v, b.v, cand.res, N_units, bestReturnRes || null, _res2 || null, _n2 || 0, best.profit, lp.mv * tripDays * (1 - 0.5 * slack), day);\n      if (world.onTradeLeg) {'],
 ]};
const orig=Module._extensions['.js'];
Module._extensions['.js']=function(m,fn){
  for(const k in P){ if(fn===ROOT+'/'+k){ let s=fs.readFileSync(fn,'utf8');
    for(const [a,b] of P[k]){ const i=s.indexOf(a); if(i<0||s.indexOf(a,i+1)>=0) throw new Error('patch miss/dup '+k+': '+a.slice(0,50)); s=s.replace(a,()=>b); }
    return m._compile(s,fn); } }
  return orig(m,fn); };


const YX={}; const YXv=(v,day)=>{ const yr=Math.floor(day/365)+1; const a=YX[v.name]||(YX[v.name]={}); return a[yr]||(a[yr]={vd:0,pd:0,shNC:0,nc:0,shC:0,c:0,L:0,stump:0,sap:0,S0d:0,sapCut:0,matCut:0,fd0:null,fd1:null}); };
const CA={}; const CAH=(v)=>CA[v.name]||(CA[v.name]={sap:0,sapAge:0,mat:0,hist:{}});
global.__CA=(v,day,age,n,s)=>{ if(n>0){ YXv(v,day).sapCut+=n; } if(Math.floor(day/365)+1!==10||!(n>0)) return; const h=CAH(v); h.sap+=n; h.sapAge+=age*n; const b=Math.floor(age/30); h.hist[b]=(h.hist[b]||0)+n; };
global.__CM=(v,day,n)=>{ if(n>0){ YXv(v,day).matCut+=n; } if(Math.floor(day/365)+1!==10||!(n>0)) return; CAH(v).mat+=n; };
const LED={};
const Es=6.9, Em=19.5, U=3;
const DAYU={}; const DU=(v)=>DAYU[v.name]||(DAYU[v.name]={fuel:0,house:0,subs:0,build:0,smelt:0,kiln:0,bow:0,tax:0,rot:0,cutKg:0,cutT:0,rgKg:0,rgT:0});
global.__WU=(v,k,a)=>{ if(a>0) DU(v)[k]+=a; };
global.__CUT=(v,units,trees)=>{ const g=DU(v); g.cutKg+=Math.max(0,units||0)*U; g.cutT+=trees||0; };
global.__RG=(v,k,n)=>{ if(!(n>0)) return; const g=DU(v); if(k==='sapling'){g.rgKg+=n*Es; g.rgT+=n;} else if(k==='mature'){g.rgKg+=n*Em; g.rgT+=n;} else if(k==='s2b'){g.rgKg+=n*(Em-Es);} };
const YS={}; // per village per year sums
const DAILY=[]; // year-10 per village per day
const FX0={};
const FOREST=require(ROOT+'/sim/t1650-forest.json').villages;
const typ=(n)=>n.replace(/\d+$/,'');
const ratio=(v)=>{ const e=FOREST[v.name]; if(!e||!(e.S0>0)) return null;
  if(v._t1672) return Math.max(0,e.S0-v._t1672.stump)/e.S0;
  const gone=Math.max(0,Math.min(e.S0,(v._t1642CutCum||0)-(v._t1665Back||0))); return (e.S0-gone)/e.S0; };
const price=(world,v)=>{ try{ const f=world.t1650PriceFn(v,'wood'); return f.at((v.storage&&v.storage.wood)||0); }catch(e){ return null; } };
const Y={}; let prod=0, snap={}, ycold=0,ycold2=0,yvd=0; const VC={};   // per-village cold days this year
const med=(a)=>{ a=a.filter(x=>x!=null&&isFinite(x)).sort((x,y)=>x-y); return a.length?a[a.length>>1]:null; };
module.exports={
 day(world,d){
  for(const v of world.villages){ const n=(v.npcs||[]).length; if(!(n>0)) continue; yvd++;
    const c=VC[v.name]||(VC[v.name]={c:0,c2:0,n:0}); c.n++;
    if(d>0) prod+=(v.dailyProductionBuf&&v.dailyProductionBuf.wood)||0;
    if(v._fuelCov!==undefined && v._fuelCov<1){ ycold++; c.c++; }
    if(v._fuelCov!==undefined && v._fuelCov<0.9995){ ycold2++; c.c2++; } }
  { const yr=Math.floor(d/365)+1;
    for(const v of world.villages){ const n=(v.npcs||[]).length; const g=DU(v); const f=FX[v.name]||{exp:0,imp:0}, f0=FX0[v.name]||{exp:0,imp:0};
      const imp=f.imp-f0.imp, exp=f.exp-f0.exp; FX0[v.name]={exp:f.exp,imp:f.imp};
      const fk=v.__fk||[]; const cold=(n>0&&v._fuelCov!==undefined&&v._fuelCov<0.9995)?1:0;
      const rec={n,need:fk[3]||0,fpc:fk[2]||0,capRaw:fk[0]||0,capFlow:fk[1]||0,fkRaw:fk[6]||0,fkEma:v._fuelKema||0,slotK:fk[4]||0,prodK:fk[5]||0,st:(v.storage&&v.storage.wood)||0,lj:+v._t1642L||0,H:+v._t1642Per||0,cs:+v._coldStress||0,cold,imp,exp,...g};
      const y=(YS[v.name]||(YS[v.name]={}))[yr]||(YS[v.name][yr]={days:0,pd:0,cold:0,need:0,fuel:0,house:0,subs:0,build:0,smelt:0,kiln:0,bow:0,tax:0,rot:0,cutKg:0,cutT:0,rgKg:0,rgT:0,imp:0,exp:0,capRaw:0});
      if(n>0){ y.days++; y.pd+=n; y.cold+=cold; } y.need+=rec.need; y.capRaw+=rec.capRaw; y.imp+=imp; y.exp+=exp; for(const k of ['fuel','house','subs','build','smelt','kiln','bow','tax','rot','cutKg','cutT','rgKg','rgT']) y[k]+=g[k];
      if(yr>=(+process.env.HK_Y0||(+process.env.HK_YR||10))&&yr<=(+process.env.HK_YR||10)&&(!global.__VS||global.__VS.has(v.name))) DAILY.push([d,v.name,n,+rec.need.toFixed(3),+rec.fpc.toFixed(4),+rec.capRaw.toFixed(3),+rec.capFlow.toFixed(3),+rec.fkRaw.toFixed(2),+rec.fkEma.toFixed(2),+rec.slotK.toFixed(1),+rec.prodK.toFixed(1),+rec.st.toFixed(2),+rec.lj.toFixed(4),+rec.H.toFixed(3),+rec.cs.toFixed(3),cold,+g.fuel.toFixed(3),+g.cutKg.toFixed(2),+g.rot.toFixed(3),+g.subs.toFixed(3),+g.house.toFixed(3),+g.rgKg.toFixed(2),+imp.toFixed(3),+exp.toFixed(3), v.__pl||null, v.__fs||null, v.counts?{...v.counts}:null, v.__hpm||null, v._dpDebug?v._dpDebug.health:null, v._t1672?[+v._t1672.stump.toFixed(2),+v._t1672.sap.toFixed(2)]:null, v._fuelCov==null?null:+v._fuelCov.toFixed(4), v.__fc||null, v.__tw||null, global.__PR(world,v), global.__CVN(world,v)]); v.__fc=null; v.__tw=null; v.__pl=null; v.__fs=null;
    }
    for(const k in DAYU) delete DAYU[k]; }
  if(d%100===99){ const pop=world.villages.reduce((a,v)=>a+(v.npcs||[]).length,0); fs.appendFileSync(OUT+'.prog',JSON.stringify({arm:ARM,day:d+1,pop,cold:ycold})+'\n'); }
  if(d===3649){ for(const v of world.villages){ const L=v._t1672; if(!L) continue; const q={}; for(const k of L.keys){ const Q=L.q[k]; q[k]={st:Q.st.slice(Q.si).filter(c=>c[1]>1e-9),sa:Q.sa.slice(Q.ai).filter(c=>c[1]>1e-9)}; } LED[v.name]={S0:L.S0,stump:L.stump,sap:L.sap,sh:L.sh,q,ca:CA[v.name]||null}; } fs.writeFileSync(OUT+'.ledger.json',JSON.stringify(LED)); }
  if(d%365===364){ const year=(d+1)/365, days=365;
    const vil=[], bt={}; let pop=0, sS=0,sS0=0, buy=0, sell=0, bare=0, dS=0,dN=0;
    for(const v of world.villages){ const n=(v.npcs||[]).length; pop+=n; const e=FOREST[v.name]; const r=ratio(v);
      const f=FX[v.name]||{exp:0,imp:0}, s0=snap[v.name]||{exp:0,imp:0}; const imp=f.imp-s0.imp, exp=f.exp-s0.exp; const net=(imp-exp)/days;
      if(n>0){ if(net>1) buy++; else if(net<-1) sell++; if(v._t1650Stand!=null&&v._t1650Stand<=0.5) bare++; if(v._t1642D!=null){dS+=v._t1642D;dN++;} }
      if(e&&r!=null){ sS+=r*e.S0; sS0+=e.S0; const t=typ(v.name); const q=bt[t]||(bt[t]=[0,0]); q[0]+=r*e.S0; q[1]+=e.S0; }
      const c=VC[v.name]||{c:0,c2:0,n:0};
      vil.push([v.name,n,c.c,c.c2,c.n,+imp.toFixed(1),+exp.toFixed(1),r==null?null:+r.toFixed(4),v._t1642D==null?null:+v._t1642D.toFixed(1),n>0?price(world,v):null,(v.storage&&v.storage.wood)?+v.storage.wood.toFixed(1):0]); }
    const pr=world.villages.filter(v=>(v.npcs||[]).length>0).map(v=>price(world,v));
    const line={arm:ARM,seed:world.__seed,year,day:d+1,vd:yvd,cold:ycold,cold2:ycold2,bare,standRatio:sS/sS0,byType:Object.fromEntries(Object.entries(bt).map(([k,q])=>[k,q[0]/q[1]])),dMean:dN?dS/dN:null,buyers:buy,sellers:sell,medPrice:med(pr),pop,dec:+DEC.toFixed(1),prod:+prod.toFixed(1),vil};
    fs.appendFileSync(OUT,JSON.stringify(line)+'\n');
    DEC=0; prod=0; ycold=0; ycold2=0; yvd=0; for(const k in VC) VC[k]={c:0,c2:0,n:0}; snap={}; for(const k in FX) snap[k]={exp:FX[k].exp,imp:FX[k].imp}; }
 },
 end(world,seed,days){ fs.writeFileSync(OUT+'.ys.json',JSON.stringify(YS)); fs.writeFileSync(OUT+'.daily.json',JSON.stringify(DAILY)); fs.appendFileSync(OUT+'.prog',JSON.stringify({arm:ARM,end:1,days})+'\n'); }};
const _day=module.exports.day, _end=module.exports.end;
module.exports.day=function(world,d){ d+=(+process.env.HK_D0||0);
  for(const v of world.villages){ const n=(v.npcs||[]).length; const x=YXv(v,d); if(x.fd0==null) x.fd0=v._fdDeadTot||0; x.fd1=v._fdDeadTot||0;
    if(!(n>0)) continue; x.vd++; x.pd+=n; const cs=+v._coldStress||0, sh=v._fuelCov!==undefined&&v._fuelCov<0.9995;
    if(cs>0){ x.c++; if(sh) x.shC++; } else { x.nc++; if(sh) x.shNC++; }
    x.L+=(+v._t1642L||0); const L=v._t1672; if(L){ x.stump+=L.stump; x.sap+=L.sap; x.S0d+=L.S0; } }
  return _day.call(this,world,d); };
module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.yx.json',JSON.stringify(YX)); return _end.call(this,world,seed,days); };

const CV=[]; const YR=+(process.env.HK_YR||10);
global.__CV=(v,day,sKg,mKg)=>{ if(Math.floor(day/365)+1!==YR) return; if(!(sKg>1e-9)&&!(mKg>1e-9)) return;
  let ra=null, rb=null; try{ const PF=v._world&&v._world.t1650PriceFn&&v._world.t1650PriceFn(v,'wood'); if(PF&&PF.base>0){ const S=(v.storage&&v.storage.wood)||0, u=(sKg+mKg+0)/3; ra=PF.at(S)/PF.base; rb=PF.at(Math.max(0,S-u))/PF.base; } }catch(e){}
  CV.push([day,v.name,+sKg.toFixed(3),+mKg.toFixed(3),rb==null?null:+rb.toFixed(4),ra==null?null:+ra.toFixed(4),v._fuelCov==null?null:+v._fuelCov.toFixed(4)]); };
const _end2=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.cv.json',JSON.stringify(CV)); return _end2.call(this,world,seed,days); };

global.__VS = process.env.HK_VILS ? new Set(process.env.HK_VILS.split(',')) : null;
global.__PR=(world,v)=>{ try{ const PF=world.t1650PriceFn&&world.t1650PriceFn(v,'wood'); if(!PF||!(PF.base>0)) return null; return +(PF.at((v.storage&&v.storage.wood)||0)/PF.base).toFixed(4);}catch(e){return null;} };
global.__CVN=(world,v)=>{ let a=0,b=0; for(const c of world.caravans||[]){ const w=(c.giveRes==='wood'||c.giveRes2==='wood'||c.returnRes==='wood'); if(!w) continue; if(c.to===v) a++; if(c.from===v) b++; } return [a,b]; };

// T1771: births · K-bound · food-worker share (per village per year)
const YB={}; const YBv=(v)=>{ const yr=Math.floor(global.__DAY/365)+1; const a=YB[v.name]||(YB[v.name]={}); return a[yr]||(a[yr]={b:0,kb:0,kd:0,food:0,lj:0,pd:0}); };
global.__DAY=0;
global.__BIRTH=(v)=>{ YBv(v).b++; };
global.__KB=(v,n,K)=>{ const x=YBv(v); x.kd++; if(n>=K) x.kb++; };
const FOODJ=['farmer','fisher','hunter','forager'];
const _day3=module.exports.day; module.exports.day=function(world,d){ global.__DAY=d+(+process.env.HK_D0||0);
  for(const v of world.villages){ const n=(v.npcs||[]).length; if(!(n>0)) continue; const x=YBv(v), c=v.counts||{}; x.pd+=n; for(const j of FOODJ) x.food+=c[j]||0; x.lj+=c.lumberjack||0; }
  return _day3.call(this,world,d); };
const _end3=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.yb.json',JSON.stringify(YB)); return _end3.call(this,world,seed,days); };
// T1784: per village per day rows (boot)
const DV=[]; const BT={}, KT={};
const _b0=global.__BIRTH, _k0=global.__KB;
global.__BIRTH=(v)=>{ BT[v.name]=(BT[v.name]||0)+1; _b0(v); };
global.__KB=(v,n,K)=>{ KT[v.name]=[n>=K?1:0,+K.toFixed(1)]; _k0(v,n,K); };
let EC=null;
const _day4=module.exports.day; module.exports.day=function(world,d){ const r=_day4.call(this,world,d); const D=d+(+process.env.HK_D0||0);
  if(D<(+process.env.HK_DVD||730)){ if(!EC) EC=require(ROOT+'/sim/economy-sim.js');
    for(const v of world.villages){ const n=(v.npcs||[]).length; const c=v.counts||{}; let fw=0; for(const j of FOODJ) fw+=c[j]||0;
      const fd=n>0?EC.foodDebtOf(v):{starving:0}; const tf=n>0?EC.totalFoodEquivalent(v):0; const fn=v._t1135Need||0; const ws=(v.storage&&v.storage.wood)||0;
      DV.push([D,v.name,n,BT[v.name]||0,fd.starving,v._fdDeadTot||0,n>0?+(tf/n).toFixed(2):null,fw,+(+v._t1642L||0).toFixed(2),+ws.toFixed(1),fn>0?+(ws/fn).toFixed(2):null,KT[v.name]||null,v._fuelCov==null?null:+v._fuelCov.toFixed(4), global.__PR(world,v), (()=>{ try{ const pc=v._priceCache; const PF=world.t1650PriceFn(v,'food'); return pc&&PF&&PF.base>0?+(pc.food/PF.base).toFixed(4):null; }catch(e){ return null; } })(), (()=>{ try{ const pc=v._priceCache; const PF=world.t1650PriceFn(v,'wood'); return pc&&PF&&PF.base>0?+(pc.wood/PF.base).toFixed(4):null; }catch(e){ return null; } })()]); } }
  for(const k in BT) delete BT[k]; for(const k in KT) delete KT[k]; return r; };
const _end4=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.dv.json',JSON.stringify(DV)); return _end4.call(this,world,seed,days); };

const _end5=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.rx.json',JSON.stringify(RX)); return _end5.call(this,world,seed,days); };

// T1788: caravan decision observer
const CW={}; const CWv=(v)=>CW[v.name]||(CW[v.name]={cap:0,tr:0,exit:null,launch:[],wc:null,nc:0,opp:null,tag:{}});
global.__CW0=(v,cap,tr,day)=>{ const x=CWv(v); x.cap=cap; x.tr=tr; };
global.__CWX=(v,why,p,o)=>{ const x=CWv(v); x.exit=why; if(why==='opp') x.opp=[+p.toFixed(1),+o.toFixed(1)]; };
global.__CWC=(v,c)=>{ const x=CWv(v); x.nc=c.length; const w=c.find(q=>q.res==='wood'); if(x.wc==null) x.wc=w?+w.surplus.toFixed(1):0; };
global.__CTL=(a,b,res,n,ret,res2,n2,profit,opp,day)=>{ const x=CWv(a); let wb=null,fb=null; try{ const pc=b._priceCache; const W=b._world&&b._world.t1650PriceFn; }catch(e){}
  try{ const PFw=a._world.t1650PriceFn(b,'wood'), PFf=a._world.t1650PriceFn(b,'food'); const pc=b._priceCache||{}; wb=PFw.base>0?+(pc.wood/PFw.base).toFixed(3):null; fb=PFf.base>0?+(pc.food/PFf.base).toFixed(3):null; }catch(e){}
  x.launch.push([res,+n.toFixed(1),b.name,ret,res2,+(+n2).toFixed(1),+profit.toFixed(1),+opp.toFixed(1),wb,fb]); };
global.__TAG=(v,res,k,q)=>{ if(!(q>0)) return; const x=CWv(v); const t=x.tag[k]||(x.tag[k]={}); t[res]=+(((t[res]||0)+q).toFixed(2)); };
const CWD=[];
const _day6=module.exports.day; module.exports.day=function(world,d){ const D=d+(+process.env.HK_D0||0);
  if(D<(+process.env.HK_CWD||0)){ for(const v of world.villages){ const x=CW[v.name]; if(x) CWD.push([D,v.name,x.cap,x.tr,x.exit,x.wc,x.nc,x.launch,x.opp,x.tag]); } }
  for(const k in CW) delete CW[k]; return _day6.call(this,world,d); };
const _end6=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.cw.json',JSON.stringify(CWD)); return _end6.call(this,world,seed,days); };

// ★[T1791] 원정 한 건: 떠날 때 원정 값(나감 + 받아 올 짐) · 정산 뒤 실제(같은 식) · 나간 날 · 굶는 사람 빚
const CLM=new WeakMap(), CL=[];
global.__CL=(c,best,tripDays,day,av,mv)=>{ if(day>=(+process.env.HK_CWD||0)) return; const r=[day,av.name,c.to.name,c.giveRes,+best.N_units.toFixed(2),+best.profit.toFixed(2),+(best.profitPerUnit*best.N_units).toFixed(2),tripDays,null,null,null,0,null,c.giveRes2||null,+(mv*tripDays).toFixed(2)]; CLM.set(c,{r,tc:best.transportCostPerUnit}); CL.push(r); };
global.__CS=(c,outAdj,retFn,res,q,day)=>{ const m=CLM.get(c); if(!m) return; const u=(c.giveAmt||0)+(c.giveAmt2||0); m.r[8]=+(outAdj-m.tc*u).toFixed(2); m.r[9]=retFn?+retFn(m.tc).toFixed(2):0; m.r[10]=res; m.r[11]=+(q||0).toFixed(2); m.r[12]=day; };
const FDR=[];
const _day91=module.exports.day; module.exports.day=function(world,d){ const D=d+(+process.env.HK_D0||0);
  if(d<(+process.env.HK_DVD||0)) for(const v of world.villages){ const a=v.npcs||[]; if(!a.length) continue; let n=0,mn=Infinity,sm=0,mx=0,fs=0,all=0; for(const p of a){ const f=p._fd||0; all+=f; if(f>14){ n++; sm+=f; if(f<mn) mn=f; if(f>mx) mx=f; fs+=(p._fdS||0); } }
    if(n>0) FDR.push([D,v.name,a.length,n,+mn.toFixed(2),+(sm/n).toFixed(2),+mx.toFixed(2),+(fs/n).toFixed(3),+(all/a.length).toFixed(2)]); }
  return _day91.call(this,world,d); };
const _end91=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.cl.json',JSON.stringify(CL)); fs.writeFileSync(OUT+'.fd.json',JSON.stringify(FDR)); return _end91.call(this,world,seed,days); };

// ===== T1809 덧붙임 관찰기(값 무변 · 읽기만) =====
const TV=new Set(['광산4','어촌1','어촌3','어촌6','어촌4','농촌5','어촌11','어촌13','농촌11','농촌17']);
const TR=['tool','bronze_tool','iron_tool','clothes'];
const CD={};   // 마을 → 그해 쓰인 양(도구 셋 · 옷)
global.__CD=(v)=>{ const d=v._consDay; if(!d) return; const o=CD[v.name]||(CD[v.name]={tool:0,bronze_tool:0,iron_tool:0,clothes:0}); for(const r of TR) if(d[r]>0) o[r]+=d[r]; };
const TY=[]; const CV9=[]; const M94=new Map();
global.__ON94=(day,a,b,res,give,ret)=>{ if(TV.has(a.v.name)) M94.set(a.v.name+'|'+b.v.name+'|'+res,[give,ret]); };
const _cl9=global.__CL; global.__CL=function(c,best,tripDays,day,av,mv){ _cl9.apply(this,arguments); if(!TV.has(av.name)) return;
  const k=M94.get(av.name+'|'+c.to.name+'|'+c.giveRes); let pw=null; try{ const PF=av._world.t1650PriceFn(av,'wood'); pw=PF.base>0?(av._priceCache&&av._priceCache.wood!=null?av._priceCache.wood:PF.at((av.storage&&av.storage.wood)||0))/PF.base:null; }catch(e){}
  CV9.push([day,av.name,c.to.name,c.giveRes,+best.N_units.toFixed(2),+best.profit.toFixed(2),+(best.profitPerUnit*best.N_units).toFixed(2),k?+k[1].toFixed(2):null,pw==null?null:+pw.toFixed(4),+(((av.storage&&av.storage.wood)||0)).toFixed(1),av.__tw?av.__tw.map(x=>x==null?null:+(+x).toFixed(3)):null,av.__pl?[+(+av.__pl[2]).toFixed(1),+(+av.__pl[4]).toFixed(1),av.__pl[14]==null?null:+(+av.__pl[14]).toFixed(2),av.__pl[13]==null?null:+(+av.__pl[13]).toFixed(2)]:null,CL.length-1]); };
const _day9=module.exports.day; module.exports.day=function(world,d){ const r=_day9.call(this,world,d);
  if(!world.onT1794) world.onT1794=global.__ON94;
  if(d%365===364){ const y=(d+1)/365; for(const v of world.villages){ const n=(v.npcs||[]).length; const s=v.storage||{}; const pr={}; for(const q of ['tool','clothes']){ try{ const PF=world.t1650PriceFn(v,q); pr[q]=PF.base>0?+(PF.at(s[q]||0)/PF.base).toFixed(4):null; }catch(e){ pr[q]=null; } }
     const c=CD[v.name]||{}; TY.push([y,v.name,n,+(s.tool||0).toFixed(2),+(s.bronze_tool||0).toFixed(2),+(s.iron_tool||0).toFixed(2),+(s.clothes||0).toFixed(2),+(c.tool||0).toFixed(2),+(c.bronze_tool||0).toFixed(2),+(c.iron_tool||0).toFixed(2),+(c.clothes||0).toFixed(2),pr.tool,pr.clothes]); }
     for(const k in CD) delete CD[k]; }
  return r; };
const _end9=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.ty.json',JSON.stringify(TY));
  fs.writeFileSync(OUT+'.cv9.json',JSON.stringify(CV9.map(x=>{ const r=CL[x[12]]||[]; return x.slice(0,12).concat([r[10]==null?null:r[10],r[11]==null?null:r[11],r[12]==null?null:r[12]]); })));
  return _end9.call(this,world,seed,days); };

// ===== T1818 관찰기(읽기만): 옷 · 도구 받아 올 짐 — 결정 때 읽은 집 값(그날 값) ↔ 같은 순간 적분 값 =====
const M18=new Map(), C18=[];
global.__R18=(a,b,r,g,q,loss,pf,pi)=>{ M18.set(a.v.name+'|'+b.v.name+'|'+g,[r,q,pf,pi]); };
const _cl18=global.__CL; global.__CL=function(c,best,tripDays,day,av,mv){ _cl18.apply(this,arguments); const k=M18.get(av.name+'|'+c.to.name+'|'+c.giveRes); if(!k) return;
  if(k[0]==='clothes'||k[0]==='tool') C18.push([day,av.name,c.to.name,c.giveRes,+best.N_units.toFixed(2),k[0],+k[1].toFixed(2),+k[2].toFixed(4),+k[3].toFixed(4),CL.length-1]); };
const _day18=module.exports.day; module.exports.day=function(world,d){ M18.clear(); return _day18.call(this,world,d); };
const _end18=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.c18.json',JSON.stringify(C18.map(x=>{ const r=CL[x[9]]||[]; return x.slice(0,9).concat([r[10]==null?null:r[10],r[11]==null?null:r[11]]); }))); return _end18.call(this,world,seed,days); };

// T1828 덧붙임: 집 들임 길(_homeDepositV2 의 slot · 안 판 짐 · 바구니 원정) 해별 양
const HD={}; let HDday=0;
global.__HD=(c,res,rec,slot,unsold)=>{ if(!(rec>0)) return; const D=HDday; const k=[res,String(slot).replace(/^b:.*/,'b:*'),unsold?1:0,c.basket?1:0,c._abandoned?1:0,c._t1794Ret?1:0].join('|'); const y=Math.min(10,Math.max(1,Math.floor(D/365)+1)); const a=HD[y]||(HD[y]={}); a[k]=(a[k]||0)+rec; };
const _end28=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.hd.json',JSON.stringify(HD)); return _end28.call(this,world,seed,days); };
const _day28=module.exports.day; module.exports.day=function(world,d){ HDday=d; return _day28.call(this,world,d); };

// T1831: 원정마다 몰려감 · 도착 · 되돌아옴(CL 줄 15칸 뒤에 붙임)
//   r[15] 떠날 때 같은 받는 곳 · 같은 품목 길 위(outbound) 원정 — 제 마을 것 · r[16] 다른 마을 것 · r[17] 떠날 때 받는 곳간 ÷ 목표 · r[18] 닿을 때 ÷ 목표 · r[19] 되돌아옴(0 판 · 1 집으로 · 2 다른 마을로) · r[20] 닿은 날
let W31=null; const _d31=module.exports.day; module.exports.day=function(world,d){ W31=world; return _d31.call(this,world,d); };
let E31=null; const ratio31=(v,r)=>{ try{ if(!E31) E31=require(ROOT+'/sim/economy-sim-v2.js'); const P=E31._priceParamsV2(v,r); return P.target>0?+(P.sEff/P.target).toFixed(3):null; }catch(e){ return null; } };
const _cl31=global.__CL; global.__CL=function(c,best,tripDays,day,av,mv){ _cl31.apply(this,arguments); const m=CLM.get(c); if(!m) return; let own=0,oth=0;
  for(const x of (W31&&W31.caravans)||[]){ if(x===c||x._done||x.state!=='outbound'||x.to!==c.to||x.giveRes!==c.giveRes) continue; if(x.from===c.from) own++; else oth++; }
  m.r[15]=own; m.r[16]=oth; m.r[17]=ratio31(c.to.v||c.to,c.giveRes); m.r[18]=null; m.r[19]=0; m.r[20]=null; };
global.__ARR=(c,day,q,pTo)=>{ const m=CLM.get(c); if(!m||m.r[18]!=null) return; m.r[18]=ratio31(c.to,c.giveRes); m.r[20]=day; };
global.__BAIL=(c,day,k)=>{ const m=CLM.get(c); if(!m) return; if(!m.r[19]) m.r[19]=k; if(k===2) m.r[21]=(m.r[21]||0)+1; };

// ===== T1842 관찰기(읽기만): 직업 셈 · 옷 만듦 · 옷 덮임(_clothCov) · 곳간 식량 일 =====
const J42=[], Y42={}; let E42=null;
const _d42=module.exports.day; module.exports.day=function(world,d){ const r=_d42.call(this,world,d);
  if(!E42) E42=require(ROOT+'/sim/economy-sim.js');
  let tl=0; for(const v of world.villages){ const n=(v.npcs||[]).length; if(!n) continue; const a=Y42[v.name]||(Y42[v.name]={made:0,cov:0,days:0,tl:0});
    a.made+=((v.dailyProductionBuf||{}).clothes)||0; a.cov+=Math.min(1,v._clothCov!=null?v._clothCov:0); a.days++;
    let t=0; for(const p of v.npcs) if(p.currentJob==='tailor') t++; a.tl+=t; tl+=t; }
  if(d%365===364){ const y=(d+1)/365; for(const v of world.villages){ const n=(v.npcs||[]).length; const c={}; for(const p of v.npcs||[]) c[p.currentJob]=(c[p.currentJob]||0)+1; const a=Y42[v.name]||{made:0,cov:0,days:1,tl:0};
      let fe=null; try{ fe=n?+(E42.totalFoodEquivalent(v)/n).toFixed(1):null; }catch(e){}
      J42.push([y,v.name,n,c,+(a.made).toFixed(1),+(a.cov/Math.max(1,a.days)).toFixed(4),+(a.tl/Math.max(1,a.days)).toFixed(2),fe,+((v.storage||{}).clothes||0).toFixed(1),+(v._coldStress||0).toFixed(3)]); }
    for(const k in Y42) delete Y42[k]; }
  return r; };
const _e42=module.exports.end; module.exports.end=function(world,seed,days){ fs.writeFileSync(OUT+'.j42.json',JSON.stringify(J42)); return _e42.call(this,world,seed,days); };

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
// ===== T1854 관찰기 덧붙임(읽기만): 몰림 — 떠난 뒤 닿기 전 같은 곳에 먼저 부려진 같은 품목(제 마을 · 남의 마을) =====
// 닿은 곳 다시 셈에 T1831 곱을 넣는다(켬 판에서 떠날 때 식과 같게 · 끔 판이면 곱 1)
{ let i=-1; V2T.forEach((z,j)=>{ if(z[0].startsWith('    const rerouted = c._rerouted || 0;')) i=j; }); if(!V2T[i][1].includes('FORWARD_PRICE_MARGIN_NEV;')) throw new Error('T54 patch');
  V2T[i][1]=V2T[i][1].replace("const pTo0 = (bp[X.res] || 0) * FORWARD_PRICE_MARGIN_NEV;","const pTo0 = (bp[X.res] || 0) * FORWARD_PRICE_MARGIN_NEV * ((T1831_OUT_IMPACT && T1794_RETURN_VALUE) ? _t1831OutF(bv, X.res, X.amt * (1 - R.expectedLossRatio)) : 1);")
    .replace("      global.__A52(c, day, out);","      { const _P = _priceParamsV2(c.to, X.res); out.push(['__s', +_P.sEff.toFixed(3), +_P.target.toFixed(3), +(pricesFrom[X.res] || 0).toFixed(4), +(pricesTo[X.res] || 0).toFixed(4), +(c.pFrom_at_depart || 0).toFixed(4), +(c.pTo_at_depart || 0).toFixed(4)]); }\n      global.__A52(c, day, out);"); }
// 떠날 때 받는 곳 곳간
V2T.push(['      global.__CL(world.caravans[world.caravans.length - 1], best, tripDays, day, a.v, lp.mv);','      global.__CL(world.caravans[world.caravans.length - 1], best, tripDays, day, a.v, lp.mv); if (global.__CL54) { const _c = world.caravans[world.caravans.length - 1]; const _P = _priceParamsV2(_c.to, _c.giveRes); _c.__q63 = _t1136Rv(_t1863Resv(world), _c.to, _c.giveRes, _c.arriveDay); global.__CL54(_c, _P.sEff, _P.target); }']);
// 부려진 양 = 정산 때 닿은 짐(deliveredGive)
{ const i=V2T.findIndex(z=>z[0].startsWith('      c._returningAmt = _buy.qty; global.__CS('));
  V2T[i][1]=V2T[i][1].replace('global.__S52(c, day, returnRes, _buy.qty, _buy.cost, netCreditAfterArrival);','global.__S52(c, day, returnRes, _buy.qty, _buy.cost, netCreditAfterArrival); if (global.__D54) global.__D54(c, deliveredGive);'); }
const CUM={}; const cumK=(to,res)=>CUM[to+'|'+res]||(CUM[to+'|'+res]={t:0,by:{}});
global.__CL54=(c,s,t)=>{ const x=c.__x52; if(!x) return; const k=cumK(x.to,x.res); x.c0=[k.t,k.by[x.from]||0,+s.toFixed(3),+t.toFixed(3)]; };
global.__D54=(c,q)=>{ const x=c.__x52; if(!x||!(q>0)) return; const k=cumK(c.to.name,c.giveRes); k.t+=q; k.by[c.from.name]=(k.by[c.from.name]||0)+q; };
const _a54=global.__A52; global.__A52=(c,day,out)=>{ const x=c.__x52; if(x&&x.c0){ const k=cumK(x.to,x.res); x.c1=[k.t,k.by[x.from]||0]; } return _a54(c,day,out); };
// ===== T1856 관찰기 덧붙임(읽기만): 받는 곳 값 하루 떨어짐 — 목표 항 · 곳간 까닭 =====
V2T.push(['function _t1831OutF(bv, r, q, q0) {', `global.__T56 = function (v, r) { try {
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
function _t1831OutF(bv, r, q, q0) {`]);
P['sim/economy-sim.js'].push(['function _cons(v, r, amt) { if (!(amt > 0)) return;', 'function _cons(v, r, amt) { if (!(amt > 0)) return; if (global.__C56) global.__C56(v, r, amt);']);
const K56={}; const k56=(n,r)=>K56[n+'|'+r]||(K56[n+'|'+r]={pr:0,co:0,hd:0,sl:0});
global.__C56=(v,r,a)=>{ k56(v.name,r).co+=a; };
const _hd56=global.__HD; global.__HD=function(c,res,received,slot,unsold){ if(_hd56) _hd56.apply(this,arguments); if(received>0) k56(c.from.name,res).hd+=received; };
const _d56b=global.__D54; global.__D54=(c,q)=>{ _d56b(c,q); if(q>0) k56(c.to.name,c.giveRes).sl+=q; };
const _dy56=module.exports.day; module.exports.day=function(world,d){ const r=_dy56.call(this,world,d); for(const v of world.villages){ const b=v.dailyProductionBuf; if(!b) continue; for(const x in b){ const q=b[x]; if(q>0) k56(v.name,x).pr+=q; } } return r; };
const snap56=(v,r)=>{ const k=k56(v.name,r); return [k.pr,k.co,k.hd,k.sl].map(z=>+z.toFixed(3)); };
const _cl56=global.__CL54; global.__CL54=(c,s,t)=>{ _cl56(c,s,t); const x=c.__x52; if(!x||!global.__T56) return; x.t0=global.__T56(c.to,c.giveRes); x.k0=snap56(c.to,c.giveRes); x.q63=+(c.__q63||0).toFixed(3); };
const _a56=global.__A52; global.__A52=(c,day,out)=>{ const x=c.__x52; if(x&&x.t0&&global.__T56){ x.t1=global.__T56(c.to,x.res); x.k1=snap56(c.to,x.res); } return _a56(c,day,out); };
// ===== T1863 가짜 일(관찰기 · 제품 0): HK_FAKE=1 이면 날 200(0부터 199 끝)에 사람 가장 많은 마을 곳간 rice 40(모자라면 있는 만큼) 한 번 덜어냄 =====
if (process.env.HK_FAKE === '1') { const _dyF=module.exports.day; module.exports.day=function(world,d){ const r=_dyF.call(this,world,d);
  if (d === 199) { let best=null; for (const v of world.villages) if (!best || (v.npcs||[]).length > (best.npcs||[]).length) best=v;
    const have=(best.storage.rice||0), take=Math.min(40, have); best.storage.rice=have-take;
    fs.writeFileSync(OUT+'.fake.json', JSON.stringify({ d, v: best.name, pop: best.npcs.length, have, take })); }
  return r; }; }
