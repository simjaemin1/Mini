#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 5
// === scripts/test-t1541-route-age.js — 길은 날마다 조금씩 낡는다: 낡은 길을 걷는 손해가 큰 길부터 틱에 나눠 다시 판다 (T1541) ==========
//
// ★이 하네스가 지키는 계약(카드 지시_T1541 "정해진 것" · 손잡이 `T1541_ROUTE_AGE` 끔 기본):
//   ① 끔 = 종전 — 칸을 준 무효화가 캐시 · 파던 일을 비운다 · 낡음 기록 · 셈 0 / 바뀐 것 없는 세계에서 길(동기 · 재개형 1ms 몫)은 끔 = 켬(쌍 전부 글자째)
//   ② 켬 · 칸을 준 무효화 — A* 가 읽는 값이 같으면 캐시 · 파던 일 그대로(같은 답) · 세웠다 헐었다 되풀이도 할 일 0 / 값이 바뀌면(벽 칸이 막혔다) 그 곁 길만 막힘
//   ③ 막힌 길이 맨 앞 — 낡음 × 횟수가 더 큰 길이 있어도 · 다시 판 길은 막힌 칸을 안 지나고 새 A* 와 같다(캐러밴이 벽에 박지 않는다)
//   ④ 낡음은 품으로 잰다 — 같은 길로 가는 지름길(손해 큼) > 아주 조금 싸진 칸 여럿(손해 0) · 위 끝 ≥ 참 손해(새 A* 로 맞댐 · 다닌 길 전부) · 판 길은 품이 줄었다
//   ⑤ 한 날에 몰지 않는다 — 한 번 부름에 한 쌍(쌍 사이 쉼) · 칸 없는 무효화(다리 끊김)도 캐시를 안 비운다(그 다리를 지나던 길 = 막힘 → 맨 앞)
//      · 떠나는 다리 — 캐러밴 문이 낡았을 수 있는 길을 물으면 그 자리에서 새로 판다(그 쌍 그날 한 번)
//   ⑥ 통짜 조각 — 재개형 문 끝 줄이 몫에서 끊기고 이어진다 · 다 이은 길 = 한 번에 판 길(끔 · 켬 동기 문)
//   ⑦ 다시 뜬 판 — 노드열 모르는 길(DB 에서 물려받음)은 '모름' · 다닌 수는 길 닳음 빠르기(0.995/날)로 잊는다 · 다시 판 길(같은 길)은 노드열이 선다
//   판 없이(서버 · DB 0) 96×96 칸 지도(세로 물 띠 · 다리 둘 · 마을 여덟 — T1527 하네스 그 세계)를 아이 프로세스에 세운다 — 손잡이는 모듈을 읽을 때 정해져 팔마다 아이 하나.
// 실행: node scripts/test-t1541-route-age.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const VF = path.join(ROOT, 'server', 'villages.js');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const lastJson = (s) => JSON.parse(s.toString().split('\n').filter((l) => l.startsWith('{')).pop());
//   미끼 — 아이가 villages.js 를 바꾼 글자로 싣는다(같은 파일 이름 · 바꾼 자리가 꼭 하나인지 센다 · 제품 파일 손 0)
const PRE = `
const __B = process.env.T1541_BAIT ? JSON.parse(process.env.T1541_BAIT) : null;
if (__B) { const M = require('module'), fs = require('fs'), _l = M._extensions['.js'];
  M._extensions['.js'] = function (m, f) { if (f === __B.file) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of (__B.ab || [[__B.a, __B.b]])) { const n = s.split(a).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ baitN: n }) + '\\n'); process.exit(0); } s = s.replace(a, b); } m._compile(s, f); return; } return _l(m, f); }; }
`;
const kid = (env, js, bait) => {
  const e = Object.assign({}, process.env, { ENABLE_VILLAGES: '0', T1541_ROUTE_AGE: '', T1527_ROUTE_KEEP: '', T1503_DIST_KEEP: '', T1503_CLOSE_SLICE: '', T1440_ROAD_RULE: '0', T598_ROUTE_COST: '', T619_LOCAL_H: '' }, env);
  if (bait) e.T1541_BAIT = JSON.stringify(Object.assign({ file: VF }, bait));
  try { return lastJson(execFileSync(process.execPath, ['-e', PRE + js], { env: e, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26, timeout: 180000 })); }
  catch (er) { return { err: String(er.stderr || er.message).slice(-800) }; }
};
const ON = { T1541_ROUTE_AGE: '1' };

// ── 아이 세계 — 96×96 칸(코스 칸 4 → 24×24) · 세로 물 띠 x 44..51 · 다리 N y 20..21 · 다리 S y 72..73 · 마을 여덟 · 길 값(답압) = 코스 칸마다 배수(`_S.coarse` = 1 이 아닌 칸)
const WORLD = `
const V=require(${JSON.stringify(VF)}), Q=V.__t1503, K=V.__t1541, K27=V.__t1527; console.log=()=>{}; console.warn=()=>{};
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
Q.setup({zoneId:'t1541z',villages:VS,byDbId,byEcon,world,_distCtx:{ta,ZONE:{zoneWidth:W*32,zoneHeight:H*32}},roads:RD,db,
  _distBlk:null,routeCache:new Map(),walkCache:new Map(),ready:true,epoch:0,dayMs:1e15,lastGameDay:0,deps:{},_routeBootAt:0,routeWarmQ:[]});
const PAIRS=[]; for(let i=0;i<VS.length;i++) for(let j=i+1;j<VS.length;j++) PAIRS.push([VS[i],VS[j]]);
const J=(p)=>p?JSON.stringify(p):'null';
const SZ=32, cxy=(v)=>[v.ccx*SZ+SZ/2, v.ccy*SZ+SZ/2];
const st=()=>Q.setup({}), rc=()=>st().routeCache;
//   틱 흉내 — Date.now 가 부를 때마다 1ms 씩 간다(재개형 몫 · 셈 몫 · 쌍 사이 쉼이 실제로 선다)
let T=1e12; const RDN=Date.now; const tickOn=()=>{ Date.now=()=>(T+=1); }, tickOff=()=>{ Date.now=RDN; };
const resum=(a,b,ms)=>{ let r, n=0; tickOn(); try { do { r=K.getR(a,b,ms); n++; } while(r && r.done===false && n<200000); } finally { tickOff(); } return { pts: r && r.done ? (r.pts===undefined? null : r.pts) : 'stuck', n }; };
const snap=()=>{ const o=[]; for(const [a,b] of PAIRS){ const k=a.dbId+'_'+b.dbId; o.push(k+'='+J(rc().get(k))); } return o.join(';'); };
const cell=(gx,gy,on)=>{ for(let dy=0;dy<4;dy++) for(let dx=0;dx<4;dx++){ const k=(gx*4+dx)+'_'+(gy*4+dy); if(on) FB.add(k); else FB.delete(k); } };
const fresh=(a,b)=>K27.fresh(...cxy(a),...cxy(b));
let cid=0; const trip=(a,b,n)=>{ for(let q=0;q<n;q++) world.caravans.push({id:++cid, from:a.econ, to:b.econ}); };
const steps=(n)=>{ let k=0; tickOn(); try { for(;k<n;k++) K.step(); } finally { tickOff(); } };
`;
// 판 1 — 끔 ↔ 켬 같음(바뀐 것 없는 세계) · 칸을 준 무효화(지형 무변 — 구조물은 A* 가 안 본다)
const P1 = () => WORLD + `
const out={};
for(const [a,b] of PAIRS) K.get(a,b);
out.sync=snap();
Q.setup({routeCache:new Map(), walkCache:new Map()});
let stuck=0; for(const [a,b] of PAIRS){ const q=resum(a,b,1); if(q.pts==='stuck') stuck++; }
out.res=snap(); out.stuck=stuck; out.recs=K.S().put; out.fin=K.S().finSlices;
rc().delete('1_8'); tickOn(); K.getR(VS[0],VS[7],1); tickOff(); out.jobBefore=!!K.job();   // A↔H 를 비우고 1ms 몫 한 조각 — 파던 일이 선다
out.n0=rc().size;
for(let q=0;q<5;q++) Q.inval(40,40);   // 세웠다 헐었다 되풀이(지형 무변)
out.n1=rc().size; out.jobAfter=!!K.job(); out.dbClear=DBW.filter(x=>x==='CLEAR').length; out.S=K.S();
process.stdout.write(JSON.stringify(out));`;
// 판 2 — 막힌 길이 맨 앞 · 낡음은 품으로 · 한 날에 몰지 않는다 · 위 끝 ≥ 참 손해
const P2 = () => WORLD + `
const out={};
for(const [a,b] of PAIRS) K.get(a,b);
const A=VS[0], B=VS[1], Gv=VS[6], Hv=VS[7], C=VS[2];
//   다닌 수 — A↔B · A↔C · G↔H 하나씩(같은 수)
trip(A,B,1); trip(A,C,1); trip(Gv,Hv,1); K.trips();
const rAC=K.rec('1_3'), rGH=K.rec('7_8');
const onAC=new Set(), onGH=new Set(); for(let i=0;i<rAC.n.length;i+=2) onAC.add(rAC.n[i]+','+rAC.n[i+1]); for(let i=0;i<rGH.n.length;i+=2) onGH.add(rGH.n[i]+','+rGH.n[i+1]);
//   G↔H — 같은 걸음 수(팔방)인 다른 길의 칸만 1 → 0.87(지름길 · 손해 큼) / A↔C — 타원 안 · 길 밖 칸 스물까지 아주 조금 싸진다(1 → 0.999 · 손해 0 · 칸 수는 더 많다)
const sx=rGH.n[0], sy=rGH.n[1], tx=rGH.n[rGH.n.length-2], ty=rGH.n[rGH.n.length-1];
const alt=(diagFirst)=>{ const p=[]; let x=sx,y=sy; const sgx=Math.sign(tx-sx), sgy=Math.sign(ty-sy);
  if(!diagFirst){ let k=Math.abs(Math.abs(tx-sx)-Math.abs(ty-sy)); while(k-->0){ if(Math.abs(tx-x)>Math.abs(ty-y)) x+=sgx; else y+=sgy; p.push(x+','+y); } }
  while(x!==tx||y!==ty){ if(x!==tx&&y!==ty){ x+=sgx; y+=sgy; } else if(x!==tx) x+=sgx; else y+=sgy; p.push(x+','+y); }
  return p; };
const cand=[alt(true),alt(false)].map(p=>({p, ov:p.filter(c=>onGH.has(c)).length})).sort((a,b)=>a.ov-b.ov)[0];
let nCut=0; for(const c of cand.p){ if(onGH.has(c)) continue; const [x,y]=c.split(',').map(Number); setG(x,y,0.87); nCut++; }
const bAC=rAC.bx; let nTiny=0; for(let y=Math.max(0,bAC[1]);y<=Math.min(G-1,bAC[3])&&nTiny<20;y++) for(let x=Math.max(0,bAC[0]);x<=Math.min(G-1,bAC[2])&&nTiny<20;x++){ if(onAC.has(x+','+y)||!K.inE('1_3',x,y)) continue; if(x>=4&&x<=6&&y<=4) continue; setG(x,y,0.999); nTiny++; }
out.nTiny=nTiny; out.nCut=nCut; out.ov=cand.ov;
//   벽 — A↔B 사이 코스 x=5 · y 0..4 를 막는다(칸을 준 무효화 조각마다 · A* 가 읽는 값이 바뀜)
for(let y=0;y<=4;y++){ cell(5,y,true); Q.inval(20,y*4+1); }   // 벽 조각마다 한 번(존이 조각마다 부르는 그 꼴)
out.n2=rc().size;
K.upd(); out.q=K.q(); out.S1=K.S();
out.u={}; for(const k of ['1_2','7_8','1_3']){ const r=K.rec(k); out.u[k]={u:r.u, bad:r.bad, sus:r.sus, dn:r.dn}; }
//   위 끝 ≥ 참 손해 — 다닌 길 셋(새 A* 와 맞댐 · 막힌 A↔B 는 뺀다)
out.loss={}; for(const [k,a,b] of [['7_8',Gv,Hv],['1_3',A,C]]){ const r=K.rec(k), f=fresh(a,b), fn=K.nodes(f); out.loss[k]={u:r.u, cNow:K.cost(r.n), cFresh:fn?K.cost(fn):null}; }
//   걸음 — 한 부름에 한 쌍까지 · 차례대로
const order=[], perCall=[]; let d0=K.S().dig; tickOn(); try { for(let k=0;k<4000 && K.q().length;k++){ const q0=K.q()[0]; K.step(); const d1=K.S().dig; if(d1>d0){ perCall.push(d1-d0); order.push(q0); d0=d1; } } } finally { tickOff(); }
out.order=order; out.perCallMax=Math.max(0,...perCall); out.S2=K.S();
out.ab=J(rc().get('1_2')); out.abF=J(fresh(A,B));
out.thru=(()=>{ const p=rc().get('1_2')||[]; return p.some(q=>{ const gx=Math.floor(q.x/SZ/4), gy=Math.floor(q.y/SZ/4); return gx===5&&gy<=4; }); })();
out.gh=J(rc().get('7_8')); out.ghF=J(fresh(Gv,Hv)); out.ghCost0=out.loss['7_8'].cNow; out.ghCost1=K.cost(K.rec('7_8').n);
//   칸 없는 무효화 — 다리 N 이 끊긴다(그 다리를 지나던 길 = 막힘 → 맨 앞) · 캐시는 그대로
trip(VS[4],VS[5],1); K.trips();   // E↔F(물 띠 동쪽 · 다리 안 지남)를 한 번 다닌다 — 모름이 되면 막힘 다음 차례
const nB=rc().size; openN=false; Q.inval(); out.nBridge=[nB, rc().size]; K.upd(); out.qB=K.q(); out.SB=K.S();
out.badB=[...K.recs()].filter(([k,r])=>r.bad).map(([k])=>k).sort(); out.susB=[...K.recs()].filter(([k,r])=>r.sus).length;
process.stdout.write(JSON.stringify(out));`;
// 판 3 — 통짜 조각(끝 줄 몫) · 다시 뜬 판(노드열 모름) · 잊기
const P3 = () => WORLD + `
const out={};
const A=VS[0], Hv=VS[7];
out.sync=J(K.get(A,Hv)); rc().delete('1_8');
const f0=K.S().finSlices; const q=resum(A,Hv,1); out.res=J(q.pts); out.calls=q.n; out.fin=K.S().finSlices-f0;
//   다시 뜬 판 — 캐시 길을 새 객체로(노드열 모름) · 기록을 비우고 셈
for(const [a,b] of PAIRS) K.get(a,b);
const copy=new Map(); for(const [k,p] of rc()) copy.set(k, p?JSON.parse(JSON.stringify(p)):p);
Q.setup({routeCache:copy}); K.reset(); K.upd(); const S=K.S(); out.guess=S.putGuess; out.recs=S.put; out.sus=[...K.recs()].filter(([k,r])=>r.sus).length;
out.q0=K.q().length;
trip(VS[2],VS[3],1); K.trips(); K.dirty(); tickOn(); try { for(let k=0;k<200 && !K.q().length;k++) K.step(); } finally { tickOff(); } out.q1=K.q();
const d0=K.S().dig; tickOn(); try { for(let k=0;k<4000 && K.S().dig===d0;k++) K.step(); } finally { tickOff(); }
const r=K.rec('3_4'); out.after={sus:r.sus, known:!r.n.ne, same:K.S().digSame, chg:K.S().digChg};
//   다시 판 뒤 — 다닌 수 0(안 판다) · 다시 다녀도 위 끝 0 이면 안 판다 · 타원 안 칸이 싸지면 차례
out.w0=K.wt('3_4'); K.upd(); out.qA=K.q().indexOf('3_4');
trip(VS[2],VS[3],1); K.trips(); out.w1=K.wt('3_4'); K.upd(); out.qB=K.q().indexOf('3_4'); out.uB=K.rec('3_4').u;
const rn=K.rec('3_4').n, on=new Set(); for(let i=0;i<rn.length;i+=2) on.add(rn[i]+','+rn[i+1]);
let cut=null; for(let i=2;i<rn.length-2&&!cut;i+=2) for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const x=rn[i]+dx, y=rn[i+1]+dy; if(x<0||y<0||x>=G||y>=G||on.has(x+','+y)||!K.inE('3_4',x,y)) continue; cut=[x,y]; break; }
let far=null; for(let y=0;y<G&&!far;y++) for(let x=0;x<G;x++){ if(!K.inE('3_4',x,y)&&!on.has(x+','+y)){ far=[x,y]; break; } }
setG(far[0],far[1],0.87); K.upd(); out.qF=K.q().indexOf('3_4'); out.uF=K.rec('3_4').u;
setG(cut[0],cut[1],0.87); K.upd(); out.qC=K.q().indexOf('3_4'); out.uC=K.rec('3_4').u;
//   떠나는 다리 — 캐러밴 문(마감 동기)이 낡았을 수 있는 C↔D 를 물으면 그 자리에서 새로 판다 · 데우기 문은 캐시 그대로
const l0=K.S().legDig; const q2=resum(VS[2],VS[3],1); out.leg={dig:K.S().legDig-l0, fresh:J(q2.pts)===J(K27.fresh(...cxy(VS[2]),...cxy(VS[3]))), u:K.rec('3_4').u, n:q2.n};
const l1=K.S().legDig; const q3=resum(VS[2],VS[3],1); out.leg2=K.S().legDig-l1;
process.stdout.write(JSON.stringify(out));`;

console.log('■ T1541 길 낡음 — 손해가 큰 길부터 틱에 나눠 다시 판다');
const run1 = (bait) => ({ off: kid({}, P1(), bait), on: kid(ON, P1(), bait) });
const chk1 = (R, tag) => {
  const { off, on } = R; if (off.err || on.err) { ok(false, `${tag} ① 아이가 섰다`, (off.err || on.err).slice(-300)); return; }
  ok(off.sync === on.sync && off.res === on.res && off.sync === off.res && on.stuck === 0 && off.stuck === 0, `${tag} ① 바뀐 것 없는 세계 — 길 쌍 28 끔 = 켬(동기 · 재개형 1ms 몫 · 둘이 같다)`, `끝 줄 조각 켬 ${on.fin}`);
  ok(off.n1 === 0 && off.jobBefore && !off.jobAfter && off.dbClear === 5 && off.recs === 0 && off.S.inv === 0, `${tag} ① 끔 = 칸을 준 무효화가 캐시 · 파던 일 · 영속을 비운다 · 낡음 기록 0`, `캐시 ${off.n0} → ${off.n1} · 영속 비움 ${off.dbClear}`);
  ok(on.n1 === on.n0 && on.jobBefore && on.jobAfter && on.dbClear === 0 && on.S.invKeep === 5 && on.S.invChg === 0, `${tag} ② 켬 = A* 가 읽는 값이 같으면 캐시 · 파던 일 그대로(세웠다 헐었다 다섯 번 = 할 일 0)`, `캐시 ${on.n0} → ${on.n1} · 같음 ${on.S.invKeep}`);
};
const run2 = (bait) => kid(ON, P2(), bait);
const chk2 = (D, tag) => {
  if (D.err) { ok(false, `${tag} 판 2 아이`, D.err.slice(-300)); return; }
  ok(D.n2 === 28 && D.S1.invChg >= 1 && D.u['1_2'].bad && D.q[0] === '1_2', `${tag} ③ 벽에 막힌 A↔B 가 맨 앞(다른 길 위 끝 × 횟수가 더 커도) · 캐시는 그대로`, `차례 ${D.q.slice(0, 4).join(' ')} · 위 끝 G↔H ${D.u['7_8'].u} · A↔C ${D.u['1_3'].u}`);
  ok(D.order[0] === '1_2' && D.ab === D.abF && !D.thru, `${tag} ③ 다시 판 A↔B = 새 A*(벽 칸 안 지남 — 캐러밴이 벽에 안 박는다)`);
  ok(D.u['7_8'].u > 0 && D.loss['7_8'].cNow > D.loss['7_8'].cFresh && D.u['7_8'].u >= D.loss['7_8'].cNow - D.loss['7_8'].cFresh, `${tag} ④ 지름길이 선 G↔H — 위 끝 ≥ 참 손해 > 0`, `위 끝 ${D.u['7_8'].u} · 참 ${D.loss['7_8'].cNow - D.loss['7_8'].cFresh}(지름 칸 ${D.nCut} · 겹침 ${D.ov})`);
  ok(D.loss['1_3'].cNow - D.loss['1_3'].cFresh <= D.u['1_3'].u, `${tag} ④ 위 끝 ≥ 참 손해(조금 싸진 칸 곁 A↔C)`, `위 끝 ${D.u['1_3'].u} · 참 ${D.loss['1_3'].cNow - D.loss['1_3'].cFresh}`);
  const i78 = D.q.indexOf('7_8'), i13 = D.q.indexOf('1_3');
  ok(i78 >= 0 && (i13 < 0 || i78 < i13) && D.order.indexOf('7_8') >= 0 && D.gh === D.ghF && D.ghCost1 < D.ghCost0, `${tag} ④ 낡음은 품으로 — 지름길 G↔H(칸 ${D.nCut})가 조금 싸진 칸 ${D.nTiny} 곁 A↔C 보다 먼저 · 다시 판 길 = 새 A* · 품 ${D.ghCost0} → ${D.ghCost1}`, `차례 ${D.q.slice(0, 5).join(' ')} · 판 ${D.order.join(' ')}`);
  ok(D.perCallMax === 1 && D.S2.dig === D.order.length && D.order.length >= 3, `${tag} ⑤ 한 부름에 한 쌍(쌍 사이 쉼) — 몰아 파지 않는다`, `판 ${D.order.length} · 한 부름 최대 ${D.perCallMax}`);
  ok(D.nBridge[0] === D.nBridge[1] && D.badB.length >= 1 && D.qB.slice(0, D.badB.length).sort().join() === D.badB.join() && D.qB[D.badB.length] === '5_6' && D.SB.invAll === 1 && D.susB >= 1, `${tag} ⑤ 다리 끊김(칸 없는 무효화) — 캐시 그대로 · 그 다리 길 = 막힘이 맨 앞 · 나머지 모름`, `막힘 ${D.badB.join(' ')} · 모름 ${D.susB} · 그다음 ${D.qB[D.badB.length]}`);
};
const run3 = (bait) => ({ on: kid(ON, P3(), bait), off: kid({}, P3(), bait) });
const chk3 = (R, tag) => {
  const { on, off } = R; if (on.err || off.err) { ok(false, `${tag} 판 3 아이`, (on.err || off.err).slice(-300)); return; }
  ok(on.fin > 0 && on.res === on.sync && on.res === off.sync && off.res === off.sync, `${tag} ⑥ 끝 줄이 몫에서 끊기고 잇는다 — 다 이은 길 = 한 번에 판 길(끔 · 켬)`, `끝 줄 조각 ${on.fin} · 부름 ${on.calls}(끔 ${off.calls})`);
  ok(on.guess === 28 && on.sus === 28 && on.q0 === 0 && on.q1[0] === '3_4' && on.after.known && !on.after.sus, `${tag} ⑦ 다시 뜬 판 — 노드열 모르는 길 28 = 모름 · 다닌 C↔D 만 차례 → 다시 판 뒤 노드열이 선다`, `같음 ${on.after.same} · 바뀜 ${on.after.chg}`);
  ok(on.leg && on.leg.dig === 1 && on.leg.fresh && on.leg.u === 0 && on.leg2 === 0, `${tag} ⑤ 떠나는 다리 — 낡았을 수 있는 길은 캐러밴 문이 그 자리에서 새로 판다(= 새 A* · 그 쌍 그날 한 번)`, `부름 ${on.leg && on.leg.n}`);
  ok(on.w0 === 0 && on.qA < 0 && on.w1 === 2 && on.qB < 0 && on.uB === 0 && on.qF < 0 && on.uF === 0 && on.qC >= 0 && on.uC > 0, `${tag} ⑦ 다시 판 뒤 — 다닌 수 0 · 다시 다녀도 위 끝 0 이면 안 판다 · 타원 밖 칸이 싸져도 0 · 타원 안 칸이 싸지면 차례`, `위 끝 ${on.uB} → 밖 ${on.uF} → 안 ${on.uC}`);
};
const R1 = run1(); chk1(R1, '');
const D2 = run2(); chk2(D2, '');
const R3 = run3(); chk3(R3, '');

//   미끼 — 제품 글자를 하나씩 틀리게 싣고 위 판을 다시 돈다 · 하나라도 빨강이어야 한다
const BAITS = [
  ['막힌 길을 뒤로 미룬다(캐러밴이 벽에 박는다)', { a: 'if (rec.bad) cand.push([key, 3, w]);', b: 'if (rec.bad) cand.push([key, 0, w]);' }, 2],
  ['낡음을 칸 수로 잰다', { ab: [['rec.dn += dec[j + 2];', 'rec.dn += 1;'], ['rec.u = Math.max(0, F(rec.n) - rec.c0 + rec.dn);', 'rec.u = rec.dn;']] }, 2],
  ['칸을 준 무효화에 캐시를 비운다(한 날에 몬다)', { a: 'if (state.routeCache && !_a41) { _probe.routeClear++; state.routeCache.clear(); }', b: 'if (state.routeCache) { _probe.routeClear++; state.routeCache.clear(); }' }, 1],
  ['끝 줄을 한 번에 잇는다(통짜 조각이 몫을 넘는다)', { a: 'if (T1541_ROUTE_AGE && r.path && T1327_ROUTE_FIX && J.ta && !auditNodes && budgetMs > 0) {', b: 'if (false) {' }, 3],
  ['끔에서도 캐시를 안 비운다(손잡이 문이 샌다)', { a: 'const _a41 = T1541_ROUTE_AGE ? _t1541Pre(cx, cy) : null;', b: 'const _a41 = _t1541Pre(cx, cy);' }, 1],
];
let red = 0;
const VJS = require('fs').readFileSync(VF, 'utf8');
//   바꾼 자리 — 미끼마다 갈아 끼우는 글자가 제품 파일에 꼭 한 번씩 있는지(아니면 미끼가 엉뚱한 곳을 건드린다)
const sites = (bait) => { const ab = bait.ab || [[bait.a, bait.b]]; const ns = ab.map(([a]) => VJS.split(a).length - 1); return ns.every((x) => x === 1) ? 1 : Math.max(...ns.map((x) => (x === 1 ? 0 : x || -1))); };
function bite(i) {
  const [, bait, which] = BAITS[i]; const n = sites(bait);
  const p0 = pass, f0 = fail; let caught = false;
  const sink = console.log; console.log = () => {};
  try {
    const f1 = fail;
    if (which === 1) { const R = run1(bait); if (R.off.baitN === undefined && R.on.baitN === undefined) { chk1(R, ''); caught = fail > f1; } }
    else if (which === 2) { const D = run2(bait); if (D.baitN === undefined) { chk2(D, ''); caught = fail > f1; } }
    else { const R = run3(bait); if (R.on.baitN === undefined && R.off.baitN === undefined) { chk3(R, ''); caught = fail > f1; } }
  } finally { console.log = sink; pass = p0; fail = f0; }
  if (caught) red++;
  return { n, caught };
}
{ const r = bite(0); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[0][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(1); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[1][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(2); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[2][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(3); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[3][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(4); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[4][0]}`, `바꾼 자리 ${r.n}`); }
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} · 미끼 ${red}/${BAITS.length} ===`);
process.exit(fail ? 1 : 0);
