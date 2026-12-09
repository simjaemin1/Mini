#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 6
// === scripts/test-t1527-route-keep.js — 울타리 · 벽 · 다리가 바뀐 날 바뀐 길만 다시 판다 · 답은 끔과 같다 (T1527) =============
//
// ★이 하네스가 지키는 계약(카드 지시_T1527 "정해진 것" · 손잡이 `T1527_ROUTE_KEEP` 끔 기본):
//   ① 답이 안 바뀐다 — 마구잡이 울타리 · 벽 · 다리 놓기/헐기 · 길 값 바뀜(날마다 답압) 60걸음: 켬의 길 캐시 = 끔의 길 캐시(걸음마다 쌍 전부 글자째)
//      · 무효화가 있던 걸음마다 켬 캐시 = 새 A*(상자 안 거침) 쌍 전부(다른 칸 0) — 낡은 짧은 길 · 막힌 길 0
//   ② 바뀐 길만 버린다 — 상자가 같다고 준 쌍(same > 0) · 다르다고 버린 쌍(diff > 0) 둘 다 있다 · 막힌 칸을 지나던 쌍은 버린다 · 열린 칸이 지름길이 되면 버린다
//   ③ 재개형 문 — 확인을 틱 몫으로 나눈다(기다림 > 0 · 한 조각 칸 수 ≤ 256 묶음) · 확인 도중 세계가 바뀌면(무효화) 처음부터 다시 확인한다
//   ④ 끔 = 상자 0 · 셈 0 · 길은 위 켬과 같다(끔 판 자체가 기준)
//   판 없이(서버 · DB 0) 96×96 칸 지도(세로 물 띠 · 다리 둘 · 마을 여덟)를 아이 프로세스에 세운다 — 손잡이는 모듈을 읽을 때 정해져 팔마다 아이 하나.
// 실행: node scripts/test-t1527-route-keep.js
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
const __B = process.env.T1527_BAIT ? JSON.parse(process.env.T1527_BAIT) : null;
if (__B) { const M = require('module'), fs = require('fs'), _l = M._extensions['.js'];
  M._extensions['.js'] = function (m, f) { if (f === __B.file) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of (__B.ab || [[__B.a, __B.b]])) { const n = s.split(a).length - 1; if (n !== 1) { process.stdout.write(JSON.stringify({ baitN: n }) + '\\n'); process.exit(0); } s = s.replace(a, b); } m._compile(s, f); return; } return _l(m, f); }; }
`;
const kid = (env, js, bait) => {
  const e = Object.assign({}, process.env, { ENABLE_VILLAGES: '0', T1527_ROUTE_KEEP: '', T1503_DIST_KEEP: '', T1503_CLOSE_SLICE: '', T1440_ROAD_RULE: '0', T598_ROUTE_COST: '', T619_LOCAL_H: '' }, env);
  if (bait) e.T1527_BAIT = JSON.stringify(Object.assign({ file: VF }, bait));
  try { return lastJson(execFileSync(process.execPath, ['-e', PRE + js], { env: e, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26, timeout: 180000 })); }
  catch (er) { return { err: String(er.stderr || er.message).slice(-800) }; }
};
const ON = { T1527_ROUTE_KEEP: '1' };

// ── 아이 세계 — 96×96 칸(코스 칸 4 → 24×24) · 세로 물 띠 x 44..51 · 다리 N y 20..21 · 다리 S y 72..73 · 마을 여덟 · 길 값(답압) = 코스 칸마다 등급
const WORLD = `
const V=require(${JSON.stringify(VF)}), Q=V.__t1503, K=V.__t1527; console.log=()=>{}; console.warn=()=>{};
const W=96, H=96, G=24, FB=new Set(), BRN=new Set(), BRS=new Set(); let openN=true, openS=true;
for(let x=42;x<=53;x++){ for(const y of [20,21]) BRN.add(x+'_'+y); for(const y of [72,73]) BRS.add(x+'_'+y); }
const wat=(x,y)=>x>=44&&x<=51;
const ta={isWater:(x,y)=>wat(x,y), isBlocked:(x,y)=>x<0||y<0||x>=W||y>=H||(wat(x,y)&&!(openN&&BRN.has(x+'_'+y))&&!(openS&&BRS.has(x+'_'+y)))||FB.has(x+'_'+y),
  isBridgeCell:(x,y)=>(openN&&BRN.has(x+'_'+y))||(openS&&BRS.has(x+'_'+y))};
const grade=new Float64Array(G*G).fill(1); let cg=1;
const RD={courseCostMul:(x,y)=>grade[y*G+x], courseCostMin:()=>{ let m=1; for(const v of grade) if(v<m) m=v; return m; }, isReady:()=>true, coarseGen:()=>cg};
const ev=(name,cx,cy)=>({name,coord:{x:cx*2.5,y:cy*2.5},npcs:[],storage:{},land:{},counts:{}});
const SPOT=[['A',10,6],['B',34,6],['C',12,40],['D',30,88],['E',62,10],['F',86,30],['G',66,60],['H',88,88]];
const EV=SPOT.map(([n,x,y])=>ev(n,x,y));
const world={day:10,villages:EV,tradeLog:[]};
const vil=(dbId,e)=>({dbId,name:e.name,econ:e,ccx:e.coord.x/2.5,ccy:e.coord.y/2.5,_ditch:[],npcPids:[],_lonMid:0});
const VS=EV.map((e,i)=>vil(i+1,e));
const byDbId=new Map(VS.map(v=>[v.dbId,v]));
Q.setup({zoneId:'t1527z',villages:VS,byDbId,world,_distCtx:{ta,ZONE:{zoneWidth:W*32,zoneHeight:H*32}},roads:RD,
  _distBlk:null,routeCache:new Map(),walkCache:new Map(),ready:true,epoch:Date.now(),dayMs:1000,lastGameDay:0,deps:{}});
const PAIRS=[]; for(let i=0;i<VS.length;i++) for(let j=i+1;j<VS.length;j++) PAIRS.push([VS[i],VS[j]]);
const J=(p)=>p?JSON.stringify(p):'null';
const SZ=32, cxy=(v)=>[v.ccx*SZ+SZ/2, v.ccy*SZ+SZ/2];
//   틱 흉내 — Date.now 가 부를 때마다 1ms 씩 간다(재개형 몫 · 상자 확인 몫이 실제로 끊긴다)
let T=1e12; const RDN=Date.now; const tickOn=()=>{ Date.now=()=>(T+=1); }, tickOff=()=>{ Date.now=RDN; };
const resum=(a,b,ms)=>{ let r, n=0; tickOn(); try { do { r=K.getR(a,b,ms); n++; } while(r && r.done===false && n<200000); } finally { tickOff(); } return { pts: r && r.done ? (r.pts===undefined? null : r.pts) : 'stuck', n }; };
const snap=()=>{ const o=[]; for(const [a,b] of PAIRS){ const k=a.dbId+'_'+b.dbId; o.push(k+'='+J(Q.setup({}).routeCache.get(k))); } return o.join(';'); };
const freshBad=()=>{ let bad=0, cells=0; const rc=Q.setup({}).routeCache; for(const [a,b] of PAIRS){ const k=a.dbId+'_'+b.dbId; if(!rc.has(k)) continue; const f=J(K.fresh(...cxy(a),...cxy(b))); if(f!==J(rc.get(k))){ bad++; } } return bad; };
`;
// 손짓 — 코스 칸(4×4 칸)을 통째로 막는다/연다 · 칸 하나(코스 칸을 안 막는 울타리 — 끝 줄만 바뀔 수 있다)
const OPS = `
const cell=(gx,gy,on)=>{ for(let dy=0;dy<4;dy++) for(let dx=0;dx<4;dx++){ const k=(gx*4+dx)+'_'+(gy*4+dy); if(on) FB.add(k); else FB.delete(k); } };
const placed=[];
`;
// 마구잡이 판 — 걸음마다 한 손짓 → 쌍 전부 다시 묻기(짝수 걸음 동기 · 홀수 걸음 재개형 1ms 몫) · 무효화가 있던 걸음은 새 A* 와 맞댄다(켬만)
const RJS = (seed, steps) => WORLD + OPS + `
let s=${seed}>>>0; const rnd=()=>{ s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
const ri=(n)=>Math.floor(rnd()*n);
const out={snaps:[], ops:{}, fb:0, stuck:0, waits:0};
for(const [a,b] of PAIRS) K.get(a,b);
out.snaps.push(snap());
for(let st=0; st<${steps}; st++){
  const r=rnd(); let op, inv=true;
  if(r<0.25){ op='fence'; const gx=ri(G), gy=ri(G); cell(gx,gy,true); placed.push([[gx,gy]]); Q.inval(gx*4,gy*4); }
  else if(r<0.40){ op='wall'; const gx=ri(G-4), gy=ri(G), vert=rnd()<0.5, w=[]; for(let q=0;q<4;q++){ const x=vert?gx:gx+q, y=vert?Math.min(G-1,gy+q):gy; cell(x,y,true); w.push([x,y]); } placed.push(w); Q.inval(w[0][0]*4,w[0][1]*4); }
  else if(r<0.60){ op='unbuild'; if(placed.length){ const w=placed.splice(ri(placed.length),1)[0]; for(const [x,y] of w) cell(x,y,false); for(const ws of placed) for(const [x,y] of ws) cell(x,y,true); Q.inval(w[0][0]*4,w[0][1]*4); } else Q.inval(0,0); }
  else if(r<0.70){ op='bridge'; if(rnd()<0.5) openN=!openN; else openS=!openS; Q.inval(); }
  else if(r<0.80){ op='fine'; const x=ri(W), y=ri(H), k=x+'_'+y; if(FB.has(k)) FB.delete(k); else FB.add(k); Q.inval(x,y); }
  else if(r<0.92){ op='road'; inv=false; for(let q=0;q<3;q++){ grade[ri(G*G)]=0.5+Math.round(rnd()*10)/20; } cg++; }
  else { op='lost'; Q.inval(); }
  out.ops[op]=(out.ops[op]|0)+1;
  for(const [a,b] of PAIRS){ if(st%2===0) K.get(a,b); else { const q=resum(a,b,1); if(q.pts==='stuck') out.stuck++; out.waits+=q.n-1; } }
  out.snaps.push(snap());
  if(K.T1527_ROUTE_KEEP && inv) out.fb+=freshBad();
}
out.S=K.S(); out.box=K.box();
process.stdout.write(JSON.stringify(out));`;
// 정해 둔 판 — A↔B(윗줄) 사이에 벽(코스 x=5 · y 0..4) → 헒 · 확인 도중 벽(재개형 1ms 몫 · 첫 조각 뒤 무효화)
const DJS = () => WORLD + OPS + `
const A=VS[0], B=VS[1], k='1_2', rc=()=>Q.setup({}).routeCache, out={};
for(const [a,b] of PAIRS) K.get(a,b);
out.ab0=J(rc().get(k)); const S0=K.S();
const wall=(on)=>{ for(let y=0;y<=4;y++) cell(5,y,on); Q.inval(20,8); };
wall(true); for(const [a,b] of PAIRS) K.get(a,b); const S1=K.S();
out.ab1=J(rc().get(k)); out.ab1f=J(K.fresh(...cxy(A),...cxy(B))); out.blkSame=S1.same-S0.same; out.blkDiff=S1.diff-S0.diff;
out.thru=(()=>{ const p=rc().get(k)||[]; return p.some(q=>{ const gx=Math.floor(q.x/SZ/4), gy=Math.floor(q.y/SZ/4); return gx===5&&gy<=4; }); })();
wall(false); for(const [a,b] of PAIRS) K.get(a,b); const S2=K.S();
out.ab2=J(rc().get(k)); out.ab2f=J(K.fresh(...cxy(A),...cxy(B))); out.openDiff=S2.diff-S1.diff; out.openSame=S2.same-S1.same;
//   확인 도중 — 먼 쌍 A↔H(발자국 256 칸 넘음) · 비우고(세계 무변) 재개형 한 조각(1ms 몫 · 첫 256 칸) → A 둘레 2칸 고리를 막고 무효화(앞 조각이 이미 읽은 칸) → 끝까지
const HV=VS[7]; wall(false); for(const [a,b] of PAIRS) K.get(a,b); out.ah0=J(K.get(A,HV));
Q.inval(0,0); tickOn(); const r0=K.getR(A,HV,1); tickOff(); out.midWait=!!(r0&&r0.done===false); const Sm=K.S();
const [ax,ay]=[Math.floor(cxy(A)[0]/SZ/4), Math.floor(cxy(A)[1]/SZ/4)];
for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) if(Math.max(Math.abs(dx),Math.abs(dy))===2){ const x=ax+dx,y=ay+dy; if(x>=0&&y>=0&&x<G&&y<G) cell(x,y,true); }
Q.inval(ax*4,ay*4);
const q=resum(A,HV,1); out.mid=J(q.pts); out.midF=J(K.fresh(...cxy(A),...cxy(HV))); out.midAsk=K.S().ask-Sm.ask;
out.S=K.S(); out.box=K.box();
process.stdout.write(JSON.stringify(out));`;

console.log('■ T1527 길 기억 상자 — 바뀐 길만 버린다 · 답은 끔과 같다');
//   ① ④ 마구잡이 두 판 — 끔 ↔ 켬
const runR = (seed, steps, bait) => ({ off: kid({}, RJS(seed, steps), bait), on: kid(ON, RJS(seed, steps), bait) });
const checkR = (R, tag) => {
  const { off, on } = R; if (off.err || on.err) { ok(false, `${tag} 아이가 섰다`, (off.err || on.err).slice(-300)); return false; }
  let same = 0, n = Math.min(off.snaps.length, on.snaps.length); for (let i = 0; i < n; i++) if (off.snaps[i] === on.snaps[i]) same++;
  const a = ok(same === n && n === off.snaps.length && n > 1, `${tag} ① 걸음마다 길 캐시 끔 = 켬(쌍 전부 글자째)`, `${same}/${off.snaps.length} 걸음 · 손짓 ${JSON.stringify(off.ops)}`);
  ok(on.fb === 0, `${tag} ① 무효화 걸음마다 켬 캐시 = 새 A*(다른 쌍 0)`, `다른 ${on.fb}`);
  ok(on.S.same > 0 && on.S.diff > 0, `${tag} ② 상자가 같다고 준 쌍 · 다르다고 버린 쌍 둘 다`, `same ${on.S.same} · diff ${on.S.diff} · 재개형 ${JSON.stringify(on.S.byCaller)}`);
  ok(on.waits > 0 && on.stuck === 0 && on.S.vSliceMaxR <= 2, `${tag} ③ 재개형 — 확인이 틱 몫에서 끊겼다 · 다 끝났다`, `기다림 ${on.waits} · 끝 못 냄 ${on.stuck} · 재개형 한 조각 최장 ${on.S.vSliceMaxR}ms(가짜 시계)`);
  ok(off.box === 0 && off.S.put === 0 && off.S.ask === 0, `${tag} ④ 끔 = 상자 0 · 셈 0`, `box ${off.box} · put ${off.S.put}`);
  return a;
};
const R1 = runR(1527, 60), R2 = runR(20261129, 60);
checkR(R1, '[판 1527]'); checkR(R2, '[판 1129]');
//   ② ③ 정해 둔 판
const D = kid(ON, DJS()), Doff = kid({}, DJS());
if (D.err || Doff.err) ok(false, '정해 둔 판 아이', (D.err || Doff.err).slice(-300));
else {
  ok(D.ab1 !== D.ab0 && D.ab1 === D.ab1f && !D.thru && D.blkDiff >= 1, '② 막힌 칸을 지나던 A↔B 는 버리고 돌아가는 새 길(= 새 A* · 벽 칸 안 지남)', `버림 ${D.blkDiff} · 같음 ${D.blkSame}`);
  ok(D.blkSame >= 14 && D.blkSame + D.blkDiff === 28, '② 벽과 먼 쌍은 상자가 그대로 준다(절반 넘게)', `같음 ${D.blkSame}/28`);
  ok(D.ab2 === D.ab0 && D.ab2 === D.ab2f && D.openDiff >= 1, '② 벽을 헐면 돌아가던 A↔B 를 버리고 곧은 길로(= 처음 길 = 새 A*)', `버림 ${D.openDiff}`);
  ok(D.midWait && D.mid === D.midF && D.mid !== D.ah0, '③ 확인 도중 벽이 서면 처음부터 다시 확인 — 낡은 곧은 길을 안 준다', `기다림 ${D.midWait} · 다시 물음 ${D.midAsk}`);
  ok(D.ab0 === Doff.ab0 && D.ab1 === Doff.ab1 && D.ab2 === Doff.ab2 && D.mid === Doff.mid && D.ah0 === Doff.ah0, '④ 정해 둔 판 길 넷 끔 = 켬');
}

//   미끼 — 제품 글자를 하나씩 틀리게 싣고 위 판을 다시 돈다 · 하나라도 빨강이어야 한다
const BAITS = [
  ['지문이 읽은 값을 안 섞는다(자리만)', { ab: [['_t1527Fx(k ^ _t1527Fx(a + 0x9e3779b9) ^ Math.imul(_t1527Fx(b), 3))', '_t1527Fx(k)'], ['Math.imul(k + 0x27d4eb2f, 0x165667b1) ^ b))', 'Math.imul(k + 0x27d4eb2f, 0x165667b1)))']] }, 'R'],
  ['칸 값(답압) 읽기를 지문에 안 넣는다', { a: '_t1527Note(rec, y * gw + x, 1, u[0], u[1])', b: '_t1527Note(rec, y * gw + x, 1, 0, 0)' }, 'R'],
  ['확인 없이 상자 길을 준다', { a: 'const ok = acc.h1 === e.h1 && acc.h2 === e.h2 &&', b: 'const ok = true || acc.h1 === e.h1 && acc.h2 === e.h2 &&' }, 'R'],
  ['확인 도중 세계가 바뀌어도 이어 확인한다', { a: 'if (e.v && (e.v.ver !== _t1527Ver || e.v.cg !== _t1527Cg())) e.v = null;', b: '' }, 'D'],
  ['h 배율(최저 길 값)을 안 맞댄다', { a: ' && _t1527HS(RD, e.si, e.ti, gw) === e.hs', b: '' }, 'R'],
  ['상자를 비우는 날(새 격자 · 메모 지움)에 버전을 안 올린다', { a: 'function _t1527Bump() { _t1527Ver++; }', b: 'function _t1527Bump() { }' }, 'D'],
];
let red = 0;
const VJS = require('fs').readFileSync(path.join(__dirname, '..', 'server', 'villages.js'), 'utf8');
//   바꾼 자리 — 미끼마다 갈아 끼우는 글자가 제품 파일에 꼭 한 번씩 있는지(아니면 미끼가 엉뚱한 곳을 건드린다)
const sites = (bait) => { const ab = bait.ab || [[bait.a, bait.b]]; const ns = ab.map(([a]) => VJS.split(a).length - 1); return ns.every((x) => x === 1) ? 1 : Math.max(...ns.map((x) => (x === 1 ? 0 : x || -1))); };
function bite(i) {
  const [, bait, kind] = BAITS[i]; const n = sites(bait);
  const p0 = pass, f0 = fail; let caught = false;
  const sink = console.log; console.log = () => {};
  try {
    if (kind === 'R') { const R = runR(1527, 60, bait); if (R.off.baitN === undefined && R.on.baitN === undefined) { const f1 = fail; checkR(R, ''); caught = fail > f1; } }
    else { const Db = kid(ON, DJS(), bait); if (Db.baitN === undefined) caught = !!Db.err || Db.mid !== Db.midF; }
  } finally { console.log = sink; pass = p0; fail = f0; }
  if (caught) red++;
  return { n, caught };
}
{ const r = bite(0); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[0][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(1); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[1][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(2); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[2][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(3); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[3][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(4); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[4][0]}`, `바꾼 자리 ${r.n}`); }
{ const r = bite(5); ok(r.n === 1 && r.caught, `미끼 빨강 — ${BAITS[5][0]}`, `바꾼 자리 ${r.n}`); }
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} · 미끼 ${red}/${BAITS.length} ===`);
process.exit(fail ? 1 : 0);
