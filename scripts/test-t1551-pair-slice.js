#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1551-pair-slice.js — 도적 길목 표는 있는 길만 읽는다(T1551 · 손잡이 `T1551_PAIR_SLICE`) ===================================
//
// ★왜 [지시 T1551 · T1543 · T1541 회부 2 · ★재민 10-05 "하루에 몰아서 처리하는 일이 있으면 안 된다"]
//   종전 `pairSync` 는 단 줄이 바뀌는 날 마을 쌍 전부의 길을 `host.getRoute`(동기 · 예산 없는 A*)로 한꺼번에 달라 했다 — 울타리 낀 세계에서 마감 115 ~ 149초.
//   켬: `host.peekRoute`(캐시만)로 읽고 · 없는 쌍은 `host.wantRoutes`(데우기 줄 — 틱 몫)에 넣고 · 길이 설 때까지 어제 값(살아 있는 단만 · 없으면 건너뜀) ·
//       길이 서면 다음 `pairSync`(같은 단 줄)가 지금 단으로 다시 센다. `_t1104Choke` 도 같은 문.  끔 = 종전 글자 그대로.
// 판(운영 함수 그대로 · 사본은 "종전 알고리즘 사본"(결과 맞대기용) 하나뿐): 실제 villages.js 의 작은 세계(T1541 하네스 틀 — 96×96 칸 · 마을 여덟 · 물 띠 · 다리) +
//   실제 bandits.js `pairSync` · `_t1104Choke`(하네스 문 `_t1551Probe`) · 실제 `peekRoute` · `wantRoutes` · 데우기 한 걸음(`__t1551.warm`) · 가짜 단(은거지 칸만).
//   ① 켬 · 캐시 빈 세계에서 단 줄이 바뀐 날: 길 파기 0(`routeCold` 안 오름) · 없는 쌍 전부 데우기 줄에 듦 · 두 번 불러도 줄 중복 0
//   ② 길 없는 쌍 = 어제 값(살아 있는 단만 · 어제 없던 쌍은 건너뜀)
//   ③ 데우기 줄을 끝까지 돌린 뒤 다음 `pairSync`(같은 단 줄)가 지금 단으로 다시 센다 = 길이 꽉 찬 종전 표(키 · 단 목록) · 데운 길 = 한 번에 판 길
//   ④ 켬 `_t1104Choke`: 길이 없으면 null · 줄에 듦 · 안 팜 · 메모 0 / 길이 서면 끔과 같은 길목
//   ⑤ 끔 = 종전 글자 그대로(종전 알고리즘 사본과 표 같음 · `S.pairPend` 안 생김 · 새 문 안 부름)
//   ⑥ T1541 켬 PM 결정: 다시 판 길의 품이 지금 걷는 길의 지금 품보다 크면 안 바꿈(`digDear` +1) · 안 크면 바꿈(대조) · 막힌 길은 바꿈
//   ⑦ `VILLAGE_ROUTE_WARM=0`(데우기 줄 안 도는 판)이면 켬이어도 종전 문
//   미끼(이 파일 안 · 자리 꼭 한 번 · 빨강 줄 단언 · 사본이 문법 오류로 죽은 빨강은 거른다): (가) 켬 `pairSync` 가 getRoute 로 한 틱에 판다 (나) 끔 글자가 새 문(peekRoute)을 읽는다
// 실행: node scripts/test-t1551-pair-slice.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존 모듈을 싣는다
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const VF = path.join(ROOT, 'server', 'villages.js'), BF = path.join(ROOT, 'server', 'bandits.js');
const fs = require('fs');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (c) { pass++; console.log('  ✓ ' + name + (extra ? ' — ' + extra : '')); } else { fail++; console.log('  ✗ ' + name + (extra ? ' — ' + extra : '')); } };
const J = (x) => JSON.stringify(x);

// ── 아이 세계 · 판 ────────────────────────────────────────────────────────────────────────────────────────────────────────────
const WORLD = `
const V=require(${J(VF)}), Q=V.__t1503, K=V.__t1541, Z=V.__t1551; console.log=()=>{}; console.warn=()=>{};
const W=96, H=96, G=24, FB=new Set(), BRN=new Set(), BRS=new Set(); let openN=true, openS=true;
for(let x=42;x<=53;x++){ for(const y of [20,21]) BRN.add(x+'_'+y); for(const y of [72,73]) BRS.add(x+'_'+y); }
const wat=(x,y)=>x>=44&&x<=51;
const ta={isWater:(x,y)=>wat(x,y), isBlocked:(x,y)=>x<0||y<0||x>=W||y>=H||(wat(x,y)&&!(openN&&BRN.has(x+'_'+y))&&!(openS&&BRS.has(x+'_'+y)))||FB.has(x+'_'+y),
  isBridgeCell:(x,y)=>(openN&&BRN.has(x+'_'+y))||(openS&&BRS.has(x+'_'+y))};
const grade=new Float64Array(G*G).fill(1), coarse=new Map();
const setG=(x,y,m)=>{ grade[y*G+x]=m; if(m===1) coarse.delete(y*G+x); else coarse.set(y*G+x,1); };
const RD={courseCostMul:(x,y)=>grade[y*G+x], courseCostMin:()=>{ let m=1; for(const v of grade) if(v<m) m=v; return m; }, isReady:()=>true, coarseGen:()=>1, DK:0.995, costFloor:()=>0.87, _S:{coarse, gw:G}};
const ev=(name,cx,cy)=>({name,coord:{x:cx*2.5,y:cy*2.5},npcs:[],storage:{},land:{},counts:{}});
const SPOT=[['A',10,6],['B',34,6],['C',12,40],['D',30,88],['E',62,10],['F',86,30],['G',66,60],['H',88,88]];
const EV=SPOT.map(([n,x,y])=>ev(n,x,y));
const world={day:10,villages:EV,tradeLog:[],caravans:[]};
const vil=(dbId,e)=>({dbId,name:e.name,econ:e,ccx:e.coord.x/2.5,ccy:e.coord.y/2.5,_ditch:[],npcPids:[],_lonMid:0});
const VS=EV.map((e,i)=>vil(i+1,e));
const byDbId=new Map(VS.map(v=>[v.dbId,v])), byEcon=new Map(VS.map(v=>[v.econ,v]));
const DBW=[]; const db={upsertTradeRoute:(z,k,s,p)=>DBW.push(k), clearTradeRoutes:()=>DBW.push('CLEAR')};
Q.setup({zoneId:'t1551z',villages:VS,byDbId,byEcon,world,_distCtx:{ta,ZONE:{zoneWidth:W*32,zoneHeight:H*32}},roads:RD,db,
  _distBlk:null,routeCache:new Map(),walkCache:new Map(),ready:true,epoch:0,dayMs:1e15,lastGameDay:0,deps:{},_routeBootAt:0,routeWarmQ:[]});
const PAIRS=[]; for(let i=0;i<VS.length;i++) for(let j=i+1;j<VS.length;j++) PAIRS.push([VS[i],VS[j]]);
const SZ=32, cxy=(v)=>[v.ccx*SZ+SZ/2, v.ccy*SZ+SZ/2];
const st=()=>Q.setup({}), rc=()=>st().routeCache;
let T=1e12; const RDN=Date.now; const tickOn=()=>{ Date.now=()=>(T+=1); }, tickOff=()=>{ Date.now=RDN; };
let cid=0; const trip=(a,b,n)=>{ for(let q=0;q<n;q++) world.caravans.push({id:++cid, from:a.econ, to:b.econ}); };
const cell=(gx,gy,on)=>{ for(let dy=0;dy<4;dy++) for(let dx=0;dx<4;dx++){ const k=(gx*4+dx)+'_'+(gy*4+dy); if(on) FB.add(k); else FB.delete(k); } };
const out={};
`;
// 판 1 — 도적 길목 표(① ② ③ ④ ⑤ ⑦ · 팔은 env 로: T1551_PAIR_SLICE=0|1 · VILLAGE_ROUTE_WARM)
const P_MAIN = () => WORLD + `
const B=require(${J(BF)}), PR=B._t1551Probe, TP=B._t1039Probe, SP=B._t765Probe;
for(const [a,b] of PAIRS) K.get(a,b);
const FULL=new Map(rc());   // 길 꽉 찬 세계(한 번에 판 길 — 종전 getRoute)
const FULLJ=J0(FULL); function J0(m){ return JSON.stringify([...m].sort((x,y)=>x[0]<y[0]?-1:1)); }
const host={villages:VS, world:{day:10}, getRoute:(a,b)=>K.get(a,b), peekRoute:V.peekRoute, wantRoutes:V.wantRoutes};
SP.setHost(host);
const nameKey=(A,B)=>A.econ.name<B.econ.name?A.econ.name+'|'+B.econ.name:B.econ.name+'|'+A.econ.name;
//   종전 알고리즘 사본(결과 맞대기용 — 길은 꽉 찬 캐시 FULL 에서 읽는다 · 캐시를 안 건드린다)
const legacy=(gangs)=>{ const m={}; for(let i=0;i<VS.length;i++) for(let j=i+1;j<VS.length;j++){ const A=VS[i], Bv=VS[j]; const p=FULL.get(A.dbId+'_'+Bv.dbId); if(!p) continue;
  const gs=[]; for(const b of gangs){ let hit=false; for(let k=0;k<p.length;k++){ const dx=p[k].x/SZ-b.camp.cx, dy=p[k].y/SZ-b.camp.cy; if(dx*dx+dy*dy<=450*450){ hit=true; break; } } if(hit) gs.push(b.id); }
  if(gs.length) m[nameKey(A,Bv)]=gs; } return m; };
const tab=()=>{ const m={}; for(const [k,gs] of [...TP.pairs()].sort((x,y)=>x[0]<y[0]?-1:1)) m[k]=gs.map(g=>g.id); return m; };
const mk=(id,cx,cy)=>({id,camp:{cx,cy},n:3});
const g1=mk('g1',520,48), g2=mk('g2',500,48), g3=mk('g3',470,48);   // 약탈 사정거리 450칸 — 은거지가 멀수록 동쪽 길만 든다(단마다 든 쌍이 다르다)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const L1=legacy([g1,g2]), L2=legacy([g1,g3]);
const cnt=(L,id)=>Object.values(L).filter(g=>g.includes(id)).length;
out.arm={ on:B.T1551_PAIR_SLICE, warm:V.wantRoutes([]) };
out.world={ n1:Object.keys(L1).length, n2:Object.keys(L2).length, c1:[cnt(L1,'g1'),cnt(L1,'g2')], c2:[cnt(L2,'g1'),cnt(L2,'g3')], newOnly:Object.keys(L2).filter(k=>!L1[k]).length, lost:Object.keys(L1).filter(k=>!L1[k].includes('g1')).length };
//   아침 1 — 길 꽉 찬 세계 · 단 [g1 g2]
TP.reset(); TP.gangs().push(g1,g2); PR.pairSync();
out.day1={ eq:same(tab(),L1), warmLeft:V.t1551Stat().warmLeft, pend:PR.pend()?PR.pend().size:-1 };
//   아침 2 — 울타리로 캐시가 빔 · 단 줄이 바뀜([g1 g3] — g2 가 해산 · g3 가 섬)
Q.setup({routeCache:new Map(), routeWarmQ:[]});
const cold0=K.probe().routeCold, s0=V.t1551Stat(), t1=tab();
TP.gangs().length=0; TP.gangs().push(g1,g3);
PR.pairSync();
const s1=V.t1551Stat(), t2=tab();
const yday={}; for(const k of Object.keys(t1)){ const gs=t1[k].filter(id=>id==='g1'||id==='g3'); if(gs.length) yday[k]=gs; }
out.day2={ cold:K.probe().routeCold-cold0, warmLeft:s1.warmLeft, want:s1.want-s0.want, peeks:(s1.hit+s1.miss)-(s0.hit+s0.miss), wantCalls:s1.wantCalls-s0.wantCalls, pendType:typeof PR.pend(), pend:PR.pend()?PR.pend().size:-1,
  cache:rc().size, eqLegacy:same(t2,L2), eqYday:same(t2,yday), nYday:Object.keys(yday).length, nT2:Object.keys(t2).length, sigSame:true };
PR.pairSync();   // 두 번째 부름(단 줄 같음 · 기다리는 쌍 있음) — 줄에 또 넣지 않는다
const s2=V.t1551Stat();
out.dup={ warmLeft:s2.warmLeft, want:s2.want-s1.want, cold:K.probe().routeCold-cold0, eqYday:same(tab(),yday) };
//   데우기 줄을 끝까지 돈다(틱 몫 · 쌍 사이 쉼 — 가짜 시계가 1ms 씩 간다)
let steps=0; tickOn(); try { while(V.t1551Stat().warmLeft>0 && steps<3000000){ Z.warm(); steps++; } } finally { tickOff(); }
out.drain={ left:V.t1551Stat().warmLeft, cache:rc().size, same:J0(rc())===FULLJ, steps:steps>0 };
const pBefore=PR.pend()?PR.pend().size:-1; PR.pairSync();
out.day3={ pendBefore:pBefore, pend:PR.pend()?PR.pend().size:-1, eqLegacy:same(tab(),L2), eqFull:same(tab(),L2) };
//   ④ 길목 — 길 없음 → 있음(같은 문)
const gk=mk('gk',500,48);
Q.setup({routeCache:new Map(), routeWarmQ:[]});
const c0=K.probe().routeCold, w0=V.t1551Stat();
const Ca=PR.choke(gk,VS[0],VS[7]), w1=V.t1551Stat();
out.chokeA={ nul:Ca===null, warmLeft:w1.warmLeft, cold:K.probe().routeCold-c0, memo:gk._t1104C?gk._t1104C.size:-1, cache:rc().size };
for(const [a,b] of PAIRS) K.get(a,b);
const Cb=PR.choke(gk,VS[0],VS[7]);
out.chokeB={ C:Cb, memo:gk._t1104C.size };
process.stdout.write(JSON.stringify(out));`;
// 판 2 — T1541 켬 · 다시 판 길의 품(⑥) — `flip` 1 = 다시 판 길만 비싸게 되는 세계(품은 다 판 뒤 지금 값으로 잰다) · 0 = 대조
const P_DEAR = (flip) => WORLD + `
for(const [a,b] of PAIRS) K.get(a,b);
const A=VS[0], B=VS[1], Gv=VS[6], Hv=VS[7];
trip(Gv,Hv,1); K.trips();
const rGH=K.rec('7_8'), onGH=new Set(); for(let i=0;i<rGH.n.length;i+=2) onGH.add(rGH.n[i]+','+rGH.n[i+1]);
const sx=rGH.n[0], sy=rGH.n[1], tx=rGH.n[rGH.n.length-2], ty=rGH.n[rGH.n.length-1];
const alt=(diagFirst)=>{ const p=[]; let x=sx,y=sy; const sgx=Math.sign(tx-sx), sgy=Math.sign(ty-sy);
  if(!diagFirst){ let k=Math.abs(Math.abs(tx-sx)-Math.abs(ty-sy)); while(k-->0){ if(Math.abs(tx-x)>Math.abs(ty-y)) x+=sgx; else y+=sgy; p.push(x+','+y); } }
  while(x!==tx||y!==ty){ if(x!==tx&&y!==ty){ x+=sgx; y+=sgy; } else if(x!==tx) x+=sgx; else y+=sgy; p.push(x+','+y); }
  return p; };
const cand=[alt(true),alt(false)].map(p=>({p, ov:p.filter(c=>onGH.has(c)).length})).sort((a,b)=>a.ov-b.ov)[0];
const altSet=new Set(); for(const c of cand.p){ if(onGH.has(c)) continue; const [x,y]=c.split(',').map(Number); setG(x,y,0.87); altSet.add(c); }
const old0=JSON.stringify(rc().get('7_8'));
K.upd(); out.q=K.q().indexOf('7_8'); out.u=K.rec('7_8').u;
//   다시 파는 동안(dig 가 오르기 전)은 위 값 · 판 뒤(dig 가 오른 뒤 품을 잴 때)는 ${flip ? '다시 판 길이 지나는 칸이 비싸다(4)' : '그대로'}
const DIG0=K.S().dig; let flipped=false;
if (${flip ? 'true' : 'false'}) RD.courseCostMul=(x,y)=>{ if(!flipped && K.S().dig>DIG0) flipped=true; return flipped ? (altSet.has(x+','+y)?4:1) : grade[y*G+x]; };
let k=0; tickOn(); try { for(;k<4000 && K.S().dig===DIG0;k++) K.step(); } finally { tickOff(); }
const S=K.S(); out.dig=S.dig-DIG0; out.chg=S.digChg|0; out.dear=S.digDear|0; out.same=S.digSame|0; out.changed=JSON.stringify(rc().get('7_8'))!==old0; out.flipped=flipped;
process.stdout.write(JSON.stringify(out));`;
// 판 3 — 막힌 길은 비싸도 바꾼다(⑥) — 벽에 막힌 A↔B(T1541 판 2 ③ 그 꼴)
const P_BAD = () => WORLD + `
for(const [a,b] of PAIRS) K.get(a,b);
const A=VS[0], B=VS[1]; trip(A,B,1); K.trips();
for(let y=0;y<=4;y++){ cell(5,y,true); Q.inval(20,y*4+1); }
K.upd(); out.bad=K.rec('1_2').bad; out.q0=K.q()[0];
const DIG0=K.S().dig; tickOn(); try { for(let k=0;k<4000 && K.q().length && K.S().dig===DIG0;k++) K.step(); } finally { tickOff(); }
const S=K.S(); out.dig=S.dig-DIG0; out.chg=S.digChg|0; out.dear=S.digDear|0; out.digBad=S.digBad|0;
out.thru=(()=>{ const p=rc().get('1_2')||[]; return p.some(q=>{ const gx=Math.floor(q.x/SZ/4), gy=Math.floor(q.y/SZ/4); return gx===5&&gy<=4; }); })();
process.stdout.write(JSON.stringify(out));`;

// ── 아이 띄우기 · 미끼(제품 글자를 바꿔 싣는다 — 바꾼 자리가 꼭 하나인지 센다) ──────────────────────────────────────────────────────
const PRE = `
const __B = process.env.T1551_BAIT ? JSON.parse(process.env.T1551_BAIT) : null;
if (__B) { const M = require('module'), fs = require('fs'), _l = M._extensions['.js'];
  M._extensions['.js'] = function (m, f) { if (f === __B.file) { let s = fs.readFileSync(f, 'utf8'); const n = s.split(__B.a).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ baitN: n }) + '\\n'); process.exit(0); } s = s.replace(__B.a, __B.b); m._compile(s, f); return; } return _l(m, f); }; }
`;
const kid = (env, js, bait) => {
  const e = Object.assign({}, process.env, { ENABLE_VILLAGES: '0', T1541_ROUTE_AGE: '', T1527_ROUTE_KEEP: '', T1503_DIST_KEEP: '', T1503_CLOSE_SLICE: '', T1440_ROAD_RULE: '0', T598_ROUTE_COST: '', T619_LOCAL_H: '', T1551_PAIR_SLICE: '', VILLAGE_ROUTE_WARM: '' }, env);
  if (bait) e.T1551_BAIT = JSON.stringify(Object.assign({ file: BF }, bait));
  try { const s = execFileSync(process.execPath, ['-e', PRE + js], { env: e, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26, timeout: 240000 }).toString(); return JSON.parse(s.split('\n').filter((l) => l.startsWith('{')).pop()); }
  catch (er) { return { err: String(er.stderr || er.message).slice(process.env.T1551_DBG ? -4000 : -800) }; }
};
const ON = { T1551_PAIR_SLICE: '1' }, OFF = { T1551_PAIR_SLICE: '0' }, WARM0 = { T1551_PAIR_SLICE: '1', VILLAGE_ROUTE_WARM: '0' };
const run = (bait) => ({ on: kid(ON, P_MAIN(), bait), off: kid(OFF, P_MAIN(), bait), w0: kid(WARM0, P_MAIN(), bait) });

// ── 검사 — 번호별 [참 · 말 · 덧말] 줄을 모은다(미끼는 이 줄들 가운데 어느 번호가 빨강인지 센다) ─────────────────────────────────────────────
function checks(R) {
  const rows = []; const add = (id, c, name, extra) => rows.push({ id, c: !!c, name, extra });
  const { on, off, w0 } = R;
  for (const [tag, k] of [['켬', on], ['끔', off], ['데우기 끔', w0]]) if (k.err) { rows.push({ id: '아이', c: false, name: `${tag} 아이가 섰다`, extra: k.err.slice(-300), dead: true }); }
  if (rows.length) return rows;
  const W = on.world;
  add('틀', W.n1 >= 6 && W.n2 >= 6 && W.c1[0] > 0 && W.c1[1] > 0 && W.c1[0] !== W.c1[1] && W.c2[1] > 0 && W.newOnly >= 1 && W.lost >= 1 && on.arm.on === true && on.arm.warm === true && off.arm.on === false && w0.arm.warm === false,
    '[전제] 세계가 자명하지 않다 — 단마다 든 쌍이 다르고 · 오늘 새로 드는 쌍(어제 없던)과 어제만 든 쌍이 있다 · 팔이 서 있다', `표1 ${W.n1}쌍 g1 ${W.c1[0]} g2 ${W.c1[1]} · 표2 ${W.n2}쌍 g3 ${W.c2[1]} · 새로 ${W.newOnly} · 어제만 ${W.lost}`);
  add('틀', on.day1.eq && off.day1.eq && on.day1.warmLeft === 0 && on.day1.pend === 0, '[전제] 길 꽉 찬 세계에서 켬 · 끔 모두 종전 표(켬은 줄 0 · 기다림 0)', `켬 줄 ${on.day1.warmLeft}`);
  const d = on.day2;
  add('①', d.cold === 0 && d.cache === 0 && d.warmLeft === 28 && d.want === 28 && d.pend === 28, '① 켬 · 캐시 빈 세계에서 단 줄이 바뀐 날 — 길 파기 0(A* 안 불림 · 캐시 0) · 없는 쌍 28 전부 데우기 줄에', `판 ${d.cold}건 · 줄 ${d.warmLeft} · 기다림 ${d.pend}`);
  add('①', on.dup.warmLeft === 28 && on.dup.want === 0 && on.dup.cold === 0, '① 두 번 불러도 줄 중복 0 · 그래도 안 판다', `줄 ${on.dup.warmLeft} · 더 넣음 ${on.dup.want}`);
  add('②', d.eqYday && d.nYday >= 1 && !d.eqLegacy, '② 길 없는 쌍 = 어제 값 — 살아 있는 단만(해산한 g2 빠짐) · 어제 없던 쌍은 건너뜀(오늘 새 단 g3 의 쌍이 안 듦)', `어제 값 ${d.nYday}쌍 · 오늘 표 ${d.nT2}쌍`);
  add('③', on.drain.left === 0 && on.drain.cache === 28 && on.drain.same, '③ 데우기 줄을 끝까지 돌리면 길 28 = 한 번에 판 길(바이트 같음)', `걸음 ${on.drain.steps ? '있음' : '0'}`);
  add('③', on.day3.pendBefore === 28 && on.day3.pend === 0 && on.day3.eqLegacy, '③ 다음 `pairSync`(같은 단 줄)가 그 쌍을 지금 단으로 다시 센다 = 종전 pairSync 가 꽉 찬 캐시에서 내는 표(키 · 단 목록)', `기다림 ${on.day3.pendBefore} → ${on.day3.pend}`);
  add('④', on.chokeA.nul && on.chokeA.warmLeft === 1 && on.chokeA.cold === 0 && on.chokeA.memo === 0 && on.chokeA.cache === 0, '④ 켬 길목: 길이 없으면 null · 줄에 듦(1) · 안 팜 · 메모 0', `줄 ${on.chokeA.warmLeft} · 판 ${on.chokeA.cold}`);
  add('④', on.chokeB.C && J(on.chokeB.C) === J(off.chokeB.C) && on.chokeB.memo === 1 && off.chokeA.nul === false, '④ 켬 길목: 길이 서면 끔과 같은 길목(같은 정점 · 길이)', J(on.chokeB.C));
  add('⑤', off.day2.eqLegacy && off.day2.pendType === 'undefined' && off.day2.wantCalls === 0 && off.day2.peeks === 0 && off.day2.cold > 0 && off.day3.eqLegacy, '⑤ 끔 = 종전 글자 그대로 — 종전 알고리즘 사본과 표 같음 · `S.pairPend` 안 생김 · 새 문(peek · want) 안 부름 · 그 틱에 길을 판다(종전)', `판 ${off.day2.cold}건 · pend ${off.day2.pendType}`);
  add('⑦', w0.arm.warm === false && w0.day2.eqLegacy && w0.day2.pendType === 'undefined' && w0.day2.wantCalls === 0 && w0.day2.cold > 0 && w0.chokeA.nul === false, '⑦ `VILLAGE_ROUTE_WARM=0` 이면 켬이어도 종전 문(표 같음 · pend 없음 · want 0 · 길목은 그 자리에서 판다)', `판 ${w0.day2.cold}건`);
  return rows;
}
const show = (rows) => { for (const r of rows) ok(r.c, r.name, r.extra); };

console.log('■ T1551 도적 길목 표는 있는 길만 읽는다 — 켬 · 끔 · 데우기 끔');
const R0 = run(); const rows0 = checks(R0); show(rows0);

{
  const dflt = kid({}, `const B=require(${J(BF)}); process.stdout.write(JSON.stringify({ on: B.T1551_PAIR_SLICE }));`), zero = kid({ T1551_PAIR_SLICE: '0' }, `const B=require(${J(BF)}); process.stdout.write(JSON.stringify({ on: B.T1551_PAIR_SLICE }));`);
  ok(dflt.on === true && zero.on === false, '손잡이 — 켬 기본(env 없음 = 켬) · `T1551_PAIR_SLICE=0` 이면 끔', `기본 ${dflt.on} · 0 ${zero.on}`);
}

console.log('\n  ── ⑥ T1541 켬 — 다시 판 길이 더 비싸면 안 바꾼다(PM 결정 T1541 회부 2)');
{
  const T = { T1541_ROUTE_AGE: '1' };
  const f1 = kid(T, P_DEAR(true)), f0 = kid(T, P_DEAR(false)), bd = kid(T, P_BAD());
  if (f1.err || f0.err || bd.err) ok(false, '⑥ 아이가 섰다', (f1.err || f0.err || bd.err).slice(-1500));
  else {
    ok(f1.q >= 0 && f1.u > 0 && f1.dig === 1 && f1.flipped && f1.dear === 1 && f1.chg === 0 && !f1.changed, '⑥ 다시 판 길이 더 비싸다(지금 품) → 안 바꾼다 · `digDear` +1 · 캐시 길 그대로', `판 ${f1.dig} · 비쌈 ${f1.dear} · 바꿈 ${f1.chg}`);
    ok(f0.dig === 1 && f0.chg === 1 && f0.dear === 0 && f0.changed, '⑥ 대조 — 다시 판 길이 더 싸면 바꾼다(`digChg` +1 · `digDear` 0)', `바꿈 ${f0.chg} · 비쌈 ${f0.dear}`);
    ok(bd.bad === true && bd.q0 === '1_2' && bd.dig === 1 && bd.chg === 1 && bd.dear === 0 && bd.digBad === 1 && !bd.thru, '⑥ 막힌 길(벽 · `rec.bad`)은 바꾼다 — 캐러밴이 벽에 안 박는다', `막힘 ${bd.digBad} · 비쌈 ${bd.dear}`);
  }
}

console.log('\n  ── 미끼(이 파일 안 · 자리 꼭 한 번 · 어느 번호가 빨강인지 단언 · 사본이 죽은 빨강은 거른다)');
const VJS = fs.readFileSync(BF, 'utf8');
const BAITS = [
  { name: '한 틱에 다 파는 사본(켬 pairSync 가 getRoute 로 판다)', a: '        const p = host.peekRoute(A, B);\n', b: '        const p = host.getRoute(A, B);\n', want: ['①', '②', '③'] },
  { name: '끔에서 다른 사본(끔 글자가 새 문 peekRoute 를 읽는다)', a: '      const p = host.getRoute(A, B); // 캐시 히트(routePts가 이미 계산) — px 정점\n', b: '      const p = host.peekRoute(A, B); // 미끼\n', want: ['⑤', '⑦'] },
];
function bite(bt) {
  const n = VJS.split(bt.a).length - 1;
  const R = n === 1 ? run({ a: bt.a, b: bt.b }) : null;
  const dead = !R || R.on.baitN !== undefined || R.on.err || R.off.err || R.w0.err;   // 사본이 죽은(문법 오류 · 자리 어긋남) 빨강은 거른다
  const rows = dead ? [] : checks(R);
  const red = [...new Set(rows.filter((r) => !r.c).map((r) => r.id))].sort();
  return { n, dead: !!dead, red, good: n === 1 && !dead && J(red) === J(bt.want.slice().sort()) };
}
{ const r = bite(BAITS[0]); ok(r.good, `미끼 — ${BAITS[0].name} → 빨강이 꼭 {${BAITS[0].want.join(', ')}}`, `바꾼 자리 ${r.n} · 빨강 {${r.red.join(', ')}}${r.dead ? ' · 사본이 죽음' : ''}`); }
{ const r = bite(BAITS[1]); ok(r.good, `미끼 — ${BAITS[1].name} → 빨강이 꼭 {${BAITS[1].want.join(', ')}}`, `바꾼 자리 ${r.n} · 빨강 {${r.red.join(', ')}}${r.dead ? ' · 사본이 죽음' : ''}`); }
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} · 미끼 ${BAITS.length} ===`);
process.exit(fail ? 1 : 0);
