#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 6
// === scripts/test-t1519-bridge-share.js — 다리는 쓰는 마을들이 다 같이 고친다(T1519 · ★재민 11-28 판정 88 · 덧붙임 하나) ===================
//
// ★이 하네스가 지키는 계약:
//   ① 식(`server/bridge-share.js`) — 부호: 내구도 ↑ → x ↓ · 기대 통행(V) ↑ → x ↑ · 거리(나르는 품 h) ↑ → x ↓ · 남는 통나무 S ↑ → x ↑ · 통나무 값 ↑ → x ↓ ·
//      튀는 자리 0(입력을 반으로 잘게 나누면 이웃 칸 사이 차이도 반으로 준다 — 계단이면 안 준다) · 값 단위를 바꿔도 같은 답 · c = 0 이면 닫힌 꼴 e^(−kD)·V/δ
//   ② 맞는지 보는 판 셋(작은 판 `simBridge`): 한 마을 = 그 마을 혼자의 머무는 자리 · 똑같은 N 곳 = 한 마을 몫이 준다 · 모두에게 가장 좋은 자리와의 틈 > 0 ·
//      자주 쓰는 하나 + 가끔 쓰는 넷 = 자주 쓰는 마을이 거의 다 보탠다
//   ③ 마을 쪽(아이 세계 — 작은 지도 · 물 띠 · 다리 하나 · 마을 넷): 쓰는 마을 둘(놓은 마을 A · 이웃 B)이 다 보탠다 · 안 쓰는 마을(C · D) 곳간 무변 ·
//      그날 뗀 양 = 풀이 답(한 번에 다 고치지 않는다) · 한 짐이 찬 뒤에만 몸이 떠난다 · 걸음 날 전에는 다리 값이 그대로(순간이동 0) · 닿으면 모자란 만큼만 쓰고 남은 것은
//      들고 돌아온다 · 통나무 합 보존 · 놓은 마을이 망해도 이웃이 고친다 · 아무도 안 쓰면 더미가 곳간으로 돌아간다 · 끊긴 다리는 같은 식으로 다시 선다
//   ④ 끔 = 다리 행 글자 그대로(`t19` 칸 없음) · T1455 놓은 마을 손질 길 그대로
// 실행: node scripts/test-t1519-bridge-share.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const lastJson = (s) => JSON.parse(s.toString().split('\n').filter((l) => l.startsWith('{')).pop());
const PRE = `
const __B = process.env.T1519_BAIT ? JSON.parse(process.env.T1519_BAIT) : null;
if (__B) { const M = require('module'), fs = require('fs'), _l = M._extensions['.js'];
  M._extensions['.js'] = function (m, f) { if (f === __B.file) { let s = fs.readFileSync(f, 'utf8'); const n = s.split(__B.a).length - 1; if (n !== 1) throw new Error('미끼 자리 ' + n + '곳: ' + __B.a.slice(0, 60)); s = s.split(__B.a).join(__B.b); m._compile(s, f); return; } return _l(m, f); }; }
`;
const kid = (env, js, bait) => {
  const e = Object.assign({}, process.env, { ENABLE_VILLAGES: '0', T1438_DECAY: '1', T1455_BRIDGE_DECAY: '1', T1519_BRIDGE_SHARE: '1', T527_BRIDGE_ACT: '1', T627_TRIP_DAY: '1' }, env);
  delete e.T1519_BAIT; if (bait) e.T1519_BAIT = JSON.stringify(bait);
  try { return lastJson(execFileSync(process.execPath, ['-e', PRE + js], { env: e, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26, timeout: 180000 })); }
  catch (er) { return { err: String(er.stderr || er.message).slice(-600) }; }
};
const VF = path.join(ROOT, 'server', 'villages.js'), BF = path.join(ROOT, 'server', 'bridge-share.js');

// ─── ① 식 · ② 맞는지 보는 판 셋(순수 — 아이에서 돈다: 미끼가 그 파일을 바꿔 싣는다) ─────────────────────────────
const PURE = `
const BS = require(${JSON.stringify(BF)});
const out = {};
const delta = 1 / (15 * 365), r = 1 / 365, rho = 1 / 600;
const Pc = (lam) => (S) => lam * Math.min(50, Math.max(0.2, 100 / Math.max(0.1, S)));   // econ 꼴(목표 ÷ 재고 · 바닥 · 상한)
const base = { D: 0.15, rho, q: { V: 3, c: 0.002, delta, r }, h: 0.05, S: 120, P: Pc(1), pile: 0, transit: 0 };
const X = (o) => BS.solveX(Object.assign({}, base, o, { q: Object.assign({}, base.q, o.q || {}) })).x;
const mono = (vals, f) => { const xs = vals.map(f); let up = 0, dn = 0; for (let i = 1; i < xs.length; i++) { if (xs[i] > xs[i - 1] + 1e-12) up++; if (xs[i] < xs[i - 1] - 1e-12) dn++; } return { up, dn, xs: xs.map((x) => +x.toFixed(5)) }; };
out.sD = mono([0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.6, 0.9], (D) => X({ D }));
out.sV = mono([0.2, 0.5, 1, 2, 3, 5, 8, 13], (V) => X({ q: { V } }));
out.sH = mono([0, 0.01, 0.05, 0.1, 0.3, 0.6, 1, 2], (h) => X({ h }));
out.sS = mono([5, 20, 50, 100, 200, 400, 800], (S) => X({ S }));
out.sP = mono([0.3, 0.6, 1, 1.5, 2.5, 4], (lam) => X({ P: Pc(lam) }));
//   튀는 자리 0 — 입력 하나를 0 ~ 끝까지 n 칸 · 2n 칸으로 훑어 이웃 칸 사이 가장 큰 차이가 반쯤으로 주는가(계단이면 그대로다)
const jump = (n, f) => { let m = 0, prev = f(0); for (let i = 1; i <= n; i++) { const v = f(i / n); const d = Math.abs(v - prev); if (d > m) m = d; prev = v; } return m; };
const ratio = (f) => { const a = jump(1000, f), b = jump(2000, f); return { a, b, q: a > 0 ? b / a : 0 }; };
out.cD = ratio((t) => X({ D: t }));
out.cV = ratio((t) => X({ q: { V: 0.1 + 10 * t } }));
out.cH = ratio((t) => X({ h: 2 * t }));
out.cS = ratio((t) => X({ S: 1 + 600 * t }));
out.cPile = ratio((t) => X({ pile: 30 * t, D: 0.1 }));
//   값 단위를 바꿔도 같은 답(V · c · h · P 를 다 λ 배)
const lam = 7.3, x1 = X({}), x2 = BS.solveX(Object.assign({}, base, { q: Object.assign({}, base.q, { V: base.q.V * lam, c: base.q.c * lam }), h: base.h * lam, P: Pc(lam) })).x;
out.unit = [x1, x2];
//   닫힌 꼴(c = 0)
const q0 = { V: 2, c: 0, delta, r }, k = r / delta;
out.closed = [0, 0.1, 0.3, 0.7].map((D) => Math.abs(BS.mbUnit(D, q0) - Math.exp(-k * D) * 2 / delta) / (Math.exp(-k * D) * 2 / delta + 1e-30));
//   ② 판 셋 — 가운데 빠르기 · 한 짐 8 · 걸음 0.01날 · 곳간 흐름이 쓴 만큼 들어온다(곳간이 머문다)
const mk = (V, h, S, inc) => ({ q: { V, c: 0 }, h, S, P: Pc(1), walkDays: 0.01, load: 8, income: inc || 0 });
const B = { D0: 1, rho, delta, r, days: 365 * 12 };
const tail = (o) => { const a = o.D.slice(-365 * 3); return a.reduce((s, x) => s + x, 0) / a.length; };
{ const u = mk(3, 0.05, 200, 0.2); const o = BS.simBridge([u], B); const dStar = BS.restD({ q: { V: 3, c: 0, delta, r }, mc: 0.05 + Pc(1)(o.st[0].S) }, rho);
  out.one = { tail: tail(o), dStar, band: 8 * rho, given: o.st[0].given, cut: o.cutDay }; }
out.N = [1, 2, 4, 8].map((n) => { const U = []; for (let i = 0; i < n; i++) U.push(mk(3, 0.05, 200, 0.2)); const o = BS.simBridge(U, B);
  const users = U.map((u, i) => ({ q: { V: 3, c: 0, delta, r }, mc: u.h + Pc(1)(o.st[i].S) }));
  const tot = o.st.reduce((s, x) => s + x.given, 0);
  return { n, tail: tail(o), per: tot / n, tot, dPriv: BS.privateD(users, rho), dSoc: BS.socialD(users, rho) }; });
{ const U = [mk(6, 0.05, 200, 0.2)]; for (let i = 0; i < 4; i++) U.push(mk(0.6, 0.05, 200, 0.2)); const o = BS.simBridge(U, B);
  const tot = o.st.reduce((s, x) => s + x.given, 0); out.mix = { share0: o.st[0].given / tot, rest: o.st.slice(1).map((s) => s.given), tot }; }
process.stdout.write(JSON.stringify(out));`;
const checkPure = (r) => ({
  sD: !r.err && r.sD.up === 0 && r.sD.dn > 0,
  sV: !r.err && r.sV.dn === 0 && r.sV.up > 0,
  sH: !r.err && r.sH.up === 0 && r.sH.dn > 0,
  sS: !r.err && r.sS.dn === 0 && r.sS.up > 0,
  sP: !r.err && r.sP.up === 0 && r.sP.dn > 0,
  cont: !r.err && ['cD', 'cV', 'cH', 'cS', 'cPile'].every((k) => r[k].q < 0.75),
  unit: !r.err && Math.abs(r.unit[0] - r.unit[1]) <= 1e-6 * (1 + Math.abs(r.unit[0])),
  closed: !r.err && r.closed.every((e) => e < 1e-9),
  one: !r.err && Math.abs(r.one.tail - r.one.dStar) <= r.one.band + 0.01 && r.one.cut == null,
  N: !r.err && r.N.every((x, i) => i === 0 || (x.per < r.N[i - 1].per && x.tail >= r.N[i - 1].tail - 0.005)) && r.N.every((x) => x.n === 1 ? Math.abs(x.dSoc - x.dPriv) < 1e-9 : x.dSoc > x.dPriv),
  mix: !r.err && r.mix.share0 > 0.8 && r.mix.rest.every((g) => g < r.mix.tot * 0.1),
});
console.log('\n=== 다리는 쓰는 마을들이 다 같이 고친다 (T1519) ===');
console.log('\n① 식 — 부호 · 튀는 자리 0 · 단위 · 닫힌 꼴');
const RP = kid({}, PURE);
if (RP.err) console.log(RP.err);
const CP = checkPure(RP);
ok(CP.sD, '① 내구도 ↑ → x ↓', RP.sD && RP.sD.xs.join(' '));
ok(CP.sV, '① 기대 통행(V) ↑ → x ↑', RP.sV && RP.sV.xs.join(' '));
ok(CP.sH, '① 거리(나르는 품 h) ↑ → x ↓', RP.sH && RP.sH.xs.join(' '));
ok(CP.sS, '① 남는 통나무(곳간 S) ↑ → x ↑', RP.sS && RP.sS.xs.join(' '));
ok(CP.sP, '① 통나무 값 ↑ → x ↓', RP.sP && RP.sP.xs.join(' '));
ok(CP.cont, '① 튀는 자리 0 — 칸을 반으로 나누면 이웃 칸 차이가 반쯤으로(D · V · h · S · 더미 다섯 입력)', RP.cD && ['cD', 'cV', 'cH', 'cS', 'cPile'].map((k) => k + ' ' + RP[k].q.toFixed(3)).join(' · '));
ok(CP.unit, '① 값 단위를 바꿔도 같은 답(V · c · h · P × 7.3)', RP.unit && RP.unit.map((x) => x.toFixed(6)).join(' = '));
ok(CP.closed, '① c = 0 이면 mb = e^(−kD) · V/δ(끊길 날을 미루는 값)', RP.closed && RP.closed.map((e) => e.toExponential(1)).join(' '));
console.log('\n② 맞는지 보는 판 셋(작은 판 · 12해)');
ok(CP.one, '② 한 마을만 쓰는 다리 — 머무는 내구도 = 그 마을 혼자의 가장 좋은 자리(± 한 짐 몫)', RP.one && `머묾 ${RP.one.tail.toFixed(4)} · 혼자 자리 ${RP.one.dStar.toFixed(4)} · 한 짐 ${RP.one.band.toFixed(4)}`);
ok(CP.N, '② 똑같은 마을 N 곳 — 한 마을 몫은 준다 · 다리는 덜 나빠지지 않는다 · 모두에게 가장 좋은 자리 > 각자 자리(틈)', RP.N && RP.N.map((x) => `N${x.n} 머묾 ${x.tail.toFixed(3)} · 한 마을 ${x.per.toFixed(0)} · 틈 ${x.dPriv.toFixed(3)}→${x.dSoc.toFixed(3)}`).join(' | '));
ok(CP.mix, '② 자주 쓰는 하나 + 가끔 쓰는 넷 — 자주 쓰는 마을이 거의 다 보탠다', RP.mix && `자주 ${(RP.mix.share0 * 100).toFixed(1)}% · 가끔 ${RP.mix.rest.map((g) => g.toFixed(0)).join(' ')}`);

// ─── ③ 마을 쪽 — 아이 세계 ───────────────────────────────────────────────────────────────────────────────
const VWORLD = `
const V=require(${JSON.stringify(VF)}), E=require(${JSON.stringify(path.join(ROOT, 'sim', 'economy-sim.js'))}), V2=require(${JSON.stringify(path.join(ROOT, 'sim', 'economy-sim-v2.js'))});
const P=V.__labProbe._t400Probe, Q=V.__t1455, Q9=V.__t1519;
const W=64, H=64, CELLS=[]; for(let x=26;x<=37;x++) for(const y of [30,31]) CELLS.push(x,y);
const BR=new Set(); for(let i=0;i<CELLS.length;i+=2) BR.add(CELLS[i]+'_'+CELLS[i+1]);
const FAR=new Set(); for(let x=26;x<=37;x++) for(const y of [60,61]) FAR.add(x+'_'+y);
const wat=(x,y)=>x>=28&&x<=35;
const ta={isWater:(x,y)=>wat(x,y), isBlocked:(x,y)=>wat(x,y)&&!BR.has(x+'_'+y)&&!FAR.has(x+'_'+y), isBridgeCell:(x,y)=>BR.has(x+'_'+y)||FAR.has(x+'_'+y)};
let day=100; const cuts=[], rows=[];
const deps={players:new Map(),moveSpeed:120,dayPhaseRatio:0.6,broadcast(){},anyViewerNear:()=>false,t1438Now:()=>day,t1438EpochDay:()=>0,t1455Apply:()=>{},
  t1455Cut:(i,c,cut)=>{cuts.push(cut); for(let k=0;k<c.length;k+=2){ if(cut) BR.delete(c[k]+'_'+c[k+1]); else BR.add(c[k]+'_'+c[k+1]); } return true;},t1455Cross:()=>0,t1519Cross:()=>0,isBridgeLocal:(x,y)=>BR.has(x+'_'+y)||FAR.has(x+'_'+y)};
P.setup({deps,db:{upsertVillageBridge:(z,i,sig,json)=>rows.push(json)},dayMs:1000,epoch:0,zoneId:'t1519z',tickCtx:{now:1},ta});
const ev=(name,cx,cy,wood)=>({name,coord:{x:cx*2.5,y:cy*2.5},npcs:[1,2,3].map(k=>({id:name+k,currentJob:k===2?'lumberjack':'farmer',skills:{}})),storage:{wood},land:{fertility:1,wood:1},counts:{}});
const EA=ev('A',20,30,300), EB=ev('B',44,30,300), EC=ev('C',20,4,300), ED=ev('D',44,56,300);
const world={day:200,villages:[EA,EB,EC,ED],tradeLog:[]};
const roll=()=>{ world.tradeLog=world.tradeLog.filter(r=>r.day>world.day-30); for(let d=0;d<3;d++){ world.tradeLog.push({day:world.day-d,from:'A',to:'B'}); world.tradeLog.push({day:world.day-d,from:'B',to:'A'}); } };
const vil=(dbId,e)=>({dbId,name:e.name,econ:e,ccx:e.coord.x/2.5,ccy:e.coord.y/2.5,_granList:[],npcPids:[]});
const VA=vil(1,EA), VB=vil(2,EB), VC=vil(3,EC), VD=vil(4,ED), VS=[VA,VB,VC,VD];
const site={i:0,v:['A'],span:8,cells:CELLS.slice(),stage:2,mat:{},done:true,day:10,adv:[],sum:null,added:CELLS.slice(),dk:{t:100,v:1}};
const PX={A:{food:1,stone:4,wood:1},B:{food:4,stone:1,wood:1},C:{food:2,stone:2,wood:1},D:{food:2,stone:2,wood:1}};
const V2s={t1217PricesOf:(e)=>PX[e.name],computeShadowPrices:(e)=>PX[e.name],TRANSPORT_COST_PER_1000:V2.TRANSPORT_COST_PER_1000,haulMul:()=>1,_legProfitPerUnit:V2._legProfitPerUnit,travelDaysForDistance:V2.travelDaysForDistance,
  _targetCtxV2:()=>({}),_targetV2:(e)=>({base:1,e:1,target:100,sEff:Math.max(0.1,e.storage.wood),maxAdj:50}),_priceFromV2:V2._priceFromV2};
Q.setup({econ:Object.assign({},E,{setDistMatrix:(w,m)=>{w._distMatrix=m;}}),econV2:V2s,villages:VS,routeCache:new Map(),walkCache:new Map(),world,_distCtx:{ta,ZONE:{zoneWidth:W*32,zoneHeight:H*32}},_distBlk:null,ready:true,_t527Sites:[site]});
Q.dist('처음');
const wsum=()=>VS.reduce((s,v)=>s+v.econ.storage.wood,0);
const box=()=>site.t19||{p:{},c:[],g:{}};
const pileSum=()=>{ const b=box(); let s=0; for(const k in b.p) s+=b.p[k]; for(const c of b.c) s+=c.n; return s; };
const usedSum=()=>{ const b=box(); let s=0; for(const k in b.g) s+=b.g[k]; return s; };
console.log=()=>{};
`;
const WJS = VWORLD + `
const out={};
const W0=wsum();
//   ⓐ 다리 값이 낮은 날(끊길 날이 가깝다) — 쓰는 마을 A · B 가 다 뗀다 · C · D 는 무변
site.dk={t:day,v:0.12}; roll();
const R=Q9.rows(site); out.vals=VS.map(v=>+Q9.value(v,site,R).V.toFixed(4));
const s0=VS.map(v=>v.econ.storage.wood);
Q9.vilDay(VA); Q9.vilDay(VB); Q9.vilDay(VC); Q9.vilDay(VD);
out.took=VS.map((v,i)=>+(s0[i]-v.econ.storage.wood).toFixed(6));
out.solveA=site._t19u&&site._t19u['1']?site._t19u['1'].x:null;
const DK=require(${JSON.stringify(path.join(ROOT, 'server', 'decay.js'))}); out.need=(1-0.12)/DK.shareOf(DK.bridgeKind(site.span,site.cells.length/2).parts[0],'wood',1);
out.load=Q9.haul(VA,site).load; out.pileLeft=Object.values(box().p); out.tripsN=box().c.map(c=>c.n);
//   ⓑ 걸음 날 전에는 다리 값이 그대로(같은 시각에 두 번 불러도) · 지나면 오른다
const xa=+Q.x(site).toFixed(6); for(const v of VS) Q9.vilDay(v); out.sameT=[xa,+Q.x(site).toFixed(6)];
day+=1; world.day+=1; roll(); for(const v of VS) Q9.vilDay(v); out.after=+Q.x(site).toFixed(6); out.arrive=Q9.V.arrive;
//   ⓒ 열 해 — 보탠 마을 · 머묾 · 통나무 합 보존(곳간 + 더미 + 지고 가는 중 + 다리에 쓴 것 = 처음)
const inv={days:0,bad:0,trips:new Set(),load:Q9.haul(VA,site).load};
const chk=()=>{ const b=box(); for(const v of VS){ const id=String(v.dbId), p=b.p[id]||0, busy=b.c.filter(c=>c.v===id).length; inv.days++; if(p>=inv.load-1e-9 && busy<v.econ.npcs.length) inv.bad++; } for(const c of b.c) if(!c.back) inv.trips.add(c.n); };
for(let k=0;k<3650;k+=2){ day+=2; world.day+=2; roll(); for(const v of VS) Q9.vilDay(v); chk(); }
out.inv={days:inv.days,bad:inv.bad,sizes:[...inv.trips]};
out.given=JSON.stringify(box().g); out.x10=+Q.x(site).toFixed(4); out.cut10=!!site.cut;
out.cons=[+W0.toFixed(6), +(wsum()+pileSum()+usedSum()).toFixed(6)];
out.CD=[EC.storage.wood, ED.storage.wood];
//   ⓓ 남은 것은 들고 돌아온다 — 짐이 닿기 전에 플레이어가 다 채움 → 닿은 짐은 안 쓰이고 돌아온다(사라지는 통나무 0)
const cb0=Q9.V.carryBack; let guard=0; while(!box().c.some(c=>!c.back) && guard<2000){ day+=1; world.day+=1; roll(); for(const v of VS) Q9.vilDay(v); guard++; }
V.t1455Donate(0,'wood',100000); const u0=usedSum(); day+=1; world.day+=1; roll(); for(const v of VS) Q9.vilDay(v);
out.carry=[Q9.V.carryBack-cb0, usedSum()-u0]; out.cons2=[+W0.toFixed(6), +(wsum()+pileSum()+usedSum()).toFixed(6)];
//   ⓔ 놓은 마을이 망함(A 사람 0) — 이웃 B 가 고친다
EA.npcs=[]; const gB0=box().g['2']||0; site.dk={t:day,v:0.08}; for(let k=0;k<200;k++){ day+=1; world.day+=1; roll(); for(const v of VS) Q9.vilDay(v); }
out.ownerGone=[gB0, box().g['2']||0, +Q.x(site).toFixed(4)];
//   ⓕ 아무도 안 쓴다(교역 0) — 더미가 곳간으로 돌아가고 낡아 끊긴다
EA.npcs=[1,2,3].map(k=>({id:'A'+k,currentJob:'farmer',skills:{}}));
const roll0=()=>{ world.tradeLog=[]; };
const pl0=pileSum(); for(let k=0;k<6000;k+=5){ day+=5; world.day+=5; roll0(); Q.worldDay(); for(const v of VS) Q9.vilDay(v); }
const jb=Q.take(); if(jb) Q.dist('다리 몫',{t1455:jb});   // 끊김 뒤 그 다리 몫 거리행렬(서버는 조각으로 돈다)
out.unused={pile0:+pl0.toFixed(3), pile1:+JSON.stringify(Object.values(box().p).reduce((a,b)=>a+b,0)).slice(0,8), cut:!!site.cut, x:+Q.x(site).toFixed(4), back:+Q9.V.back.toFixed(3)};
//   ⓖ 끊긴 다리 — 다시 쓰면 같은 식으로 다시 선다(0 에서)
const rv0=Q9.V.revives; for(let k=0;k<400;k++){ day+=1; world.day+=1; roll(); Q.worldDay(); for(const v of VS) Q9.vilDay(v); if(!site.cut) break; }
out.revive=[Q9.V.revives-rv0, !!site.cut, +Q.x(site).toFixed(4)];
out.json=rows.length?rows[rows.length-1]:'';
process.stdout.write(JSON.stringify(out));`;
const checkWorld = (r) => ({
  users: !r.err && r.vals && r.vals[0] > 0 && r.vals[1] > 0 && r.vals[2] === 0 && r.vals[3] === 0,
  both: !r.err && r.took && r.took[0] > 0 && r.took[1] > 0,
  nonUser: !r.err && r.took && r.took[2] === 0 && r.took[3] === 0 && r.CD && r.CD[0] === 300 && r.CD[1] === 300,
  notAll: !r.err && r.took && r.solveA != null && Math.abs(r.took[0] - r.solveA) < 1e-6 && r.took[0] < r.need * 0.5,
  body: !r.err && r.tripsN && r.tripsN.length > 0 && r.tripsN.every((n) => n === r.load) && r.inv && r.inv.bad === 0 && r.inv.sizes.length === 1 && r.inv.sizes[0] === r.load,
  noTeleport: !r.err && r.sameT && r.sameT[0] === r.sameT[1] && r.after > r.sameT[1],
  given2: !r.err && r.given && Object.values(JSON.parse(r.given)).filter((g) => g > 0).length >= 2,
  cons: !r.err && r.cons && Math.abs(r.cons[0] - r.cons[1]) < 1e-6 && r.cons2 && Math.abs(r.cons2[0] - r.cons2[1]) < 1e-6,
  carry: !r.err && r.carry && r.carry[0] > 0 && r.carry[1] < 1,
  ownerGone: !r.err && r.ownerGone && r.ownerGone[1] > r.ownerGone[0],
  unused: !r.err && r.unused && r.unused.cut === true && r.unused.pile1 === 0,
  revive: !r.err && r.revive && r.revive[0] >= 1 && r.revive[1] === false,
  jsonOn: !r.err && typeof r.json === 'string' && r.json.indexOf('"t19"') >= 0,
});
console.log('\n③ 마을 쪽 — 아이 세계(쓰는 마을 A · B · 안 쓰는 마을 C · D)');
const RW = kid({}, WJS);
if (RW.err) console.log(RW.err);
const CW = checkWorld(RW);
ok(CW.users, '③ 쓰는 마을 = 그 다리가 아껴 주는 길이 있는 마을(A · B) · C · D 는 값 0', RW.vals && RW.vals.join(' · '));
ok(CW.both, '③ 쓰는 마을이 다 뗀다 — 놓은 마을 A 와 이웃 B 둘 다', RW.took && RW.took.join(' · '));
ok(CW.nonUser, '③ 안 쓰는 마을(C · D) 곳간 무변(열 해 뒤까지)', RW.CD && RW.CD.join(' · '));
ok(CW.notAll, '③ 그날 뗀 양 = 풀이 답 · 모자란 몫을 한 번에 다 떼지 않는다', RW.took && `A ${RW.took[0]} = 풀이 ${RW.solveA} · 모자란 몫 ${RW.need && RW.need.toFixed(1)}`);
ok(CW.body, '③ 몸은 한 짐씩만 떠난다(떠난 짐 = 한 짐 · 열 해 날마다: 더미가 한 짐 넘게 남은 날은 그 마을 사람이 다 짐을 진 날뿐)', RW.inv && `짐 ${RW.tripsN.join(',')}/${RW.load} · 어긋난 마을-날 ${RW.inv.bad}/${RW.inv.days} · 짐 크기 ${RW.inv.sizes.join(',')}`);
ok(CW.noTeleport, '③ 걸음 날 전에는 다리 값 그대로(같은 시각 두 번 불러도) · 지나면 오른다 — 순간이동 0', RW.sameT && `${RW.sameT.join(' = ')} → ${RW.after}`);
ok(CW.given2, '③ 열 해 — 보탠 마을 둘 이상', RW.given);
ok(CW.cons, '③ 통나무 합 보존(곳간 + 더미 + 지고 가는 중 + 다리에 쓴 것 = 처음)', RW.cons && `${RW.cons.join(' = ')} · ${RW.cons2 && RW.cons2.join(' = ')}`);
ok(CW.carry, '③ 닿았더니 다 차 있으면 안 쓰고 들고 돌아온다', RW.carry && RW.carry.join(' · '));
ok(CW.ownerGone, '③ 놓은 마을이 망해도(사람 0) 이웃이 고친다', RW.ownerGone && RW.ownerGone.join(' → '));
ok(CW.unused, '③ 아무도 안 쓰면 더미가 곳간으로 돌아가고 낡아 끊긴다', RW.unused && JSON.stringify(RW.unused));
ok(CW.revive, '③ 끊긴 다리 — 다시 쓰면 같은 식으로 0 에서 다시 선다', RW.revive && RW.revive.join(' · '));
ok(CW.jsonOn, '③ 켬 = 다리 행 JSON 에 t19(더미 · 짐 · 보탠 누계) — 재기동을 넘는다', RW.json && RW.json.slice(0, 0));

// ─── ④ 끔 = 바이트 같음 — 다리 행 글자 · 놓은 마을 손질 길 ─────────────────────────────────────────────────
const OJS = VWORLD + `
const out={}; site.dk={t:day,v:0.3}; roll(); Q.vilDay(VA); Q.complete(site); out.json=rows.length?rows[rows.length-1]:''; out.on=V.T1519_BRIDGE_SHARE; out.stat=V.t1519Stat(); out.t19=site.t19===undefined;
process.stdout.write(JSON.stringify(out));`;
const checkOff = (r) => ({ off: !r.err && r.on === false && r.stat === null && r.t19 === true && typeof r.json === 'string' && r.json.length > 0 && r.json.indexOf('t19') < 0 });
console.log('\n④ 끔 — 다리 행 글자 그대로 · 놓은 마을 손질 길');
const RO = kid({ T1519_BRIDGE_SHARE: '' }, OJS);
if (RO.err) console.log(RO.err);
const CO = checkOff(RO);
ok(CO.off, '④ 끔 = t19 칸 없음 · 통계 null · T1455 길(행 JSON 은 적힌다)', RO.json && RO.json.slice(0, 80));

// ─── 미끼 — 바꾼 자리 하나씩 · 어느 검사가 빨강이 되는지 단언(아이가 그 파일을 바꾼 글자로 싣는다 · 자리가 정확히 1곳인지 부모가 센다 · 아이가 죽은 빨강은 안 센다) ───
console.log('\n미끼(바꾼 자리 하나씩 · 그 검사가 빨강이어야)');
const fsx = require('fs');
const places = (B) => fsx.readFileSync(B.file, 'utf8').split(B.a).length - 1;
const baitRun = (B, js, env, check) => { const r = kid(env || {}, js, B); const c = check(r); return { places: places(B), err: r.err || null, reds: Object.keys(c).filter((k) => !c[k]) }; };
const B1 = { file: BF, a: '  const F = (x) => rho * mbUnit(', b: '  if (a.D > 0.12) return { x: lo, mb: 0, mc: 0, why: \'미끼\' };\n  const F = (x) => rho * mbUnit(' };
const B2 = { file: VF, a: "const took = E.actFromGranary(e, 'wood', r.x, true);", b: "const took = E.actFromGranary(e, 'wood', Math.max(r.x, (1 - x0) / rho), true);" };
const B3 = { file: VF, a: '    if (!(Vv.V > 0) && !(Vv.c > 0) && !(pile > 0)) continue;', b: '    Vv.V += 5;' };
const B4 = { file: VF, a: 'b.c.push({ v: id, npc: pid, n: hv.load, t: tNow + hv.oneWay,', b: 'b.c.push({ v: id, npc: pid, n: hv.load, t: tNow - 1e9,' };
const B5 = { file: VF, a: '    const R = _t1519Rows(site); if (!R) continue;', b: '    const R = _t1519Rows(site); if (!R || site.v.indexOf(vil.name) < 0) continue;' };
const B6 = { file: VF, a: 't19: T1519_BRIDGE_SHARE ? site.t19 : undefined', b: 't19: T1519_BRIDGE_SHARE ? site.t19 : null' };
const M1 = baitRun(B1, PURE, {}, checkPure), M2 = baitRun(B2, WJS, {}, checkWorld), M3 = baitRun(B3, WJS, {}, checkWorld);
const M4 = baitRun(B4, WJS, {}, checkWorld), M5 = baitRun(B5, WJS, {}, checkWorld), M6 = baitRun(B6, OJS, { T1519_BRIDGE_SHARE: '' }, checkOff);
const show = (M) => `바꾼 자리 ${M.places} · 빨강 ${M.reds.join(',') || '없음'}${M.err ? ' · 아이 오류' : ''}`;
ok(M1.places === 1 && !M1.err && M1.reds.indexOf('cont') >= 0, '미끼 ㉠ 내구도가 어떤 값(0.12) 아래에서만 고치는 사본 — 바꾼 자리 1곳 → 튀는 자리 검사(cont) 빨강', show(M1));
ok(M2.places === 1 && !M2.err && M2.reds.indexOf('notAll') >= 0, '미끼 ㉡ 한 번에 다 고치는 사본 — 바꾼 자리 1곳 → 그날 뗀 양 = 풀이 답 검사(notAll) 빨강', show(M2));
ok(M3.places === 1 && !M3.err && M3.reds.indexOf('nonUser') >= 0, '미끼 ㉢ 안 쓰는 마을이 보태는 사본 — 바꾼 자리 1곳 → 안 쓰는 마을 곳간 무변 검사(nonUser) 빨강', show(M3));
ok(M4.places === 1 && !M4.err && M4.reds.indexOf('noTeleport') >= 0, '미끼 ㉣ 통나무가 다리 앞으로 순간 이동하는 사본 — 바꾼 자리 1곳 → 걸음 날 전 그대로 검사(noTeleport) 빨강', show(M4));
ok(M5.places === 1 && !M5.err && M5.reds.indexOf('both') >= 0, '미끼 ㉤ 쓰는 마을이 여럿인데 놓은 마을 하나만 보태는 사본 — 바꾼 자리 1곳 → 둘 다 뗀다 검사(both) 빨강', show(M5));
ok(M6.places === 1 && !M6.err && M6.reds.indexOf('off') >= 0, '미끼 ㉥ 끔에서 한 칸이라도 다른 사본(행 JSON 에 t19: null) — 바꾼 자리 1곳 → 끔 바이트 검사(off) 빨강', show(M6));
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
