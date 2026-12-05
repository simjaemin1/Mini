#!/usr/bin/env node
// === scripts/t1642-body-day.js — T1642 1′: 몸 하루 판(마을 하나 · 나무꾼 몸 하나 · 낮 1,008 게임분) · 숲 끝 거리 d 를 바꿔 가며 ===========
//   사라진 T1616 `body-day.js` 를 하네스로 다시 짓는다. 판 = `test-wood-act.js` ⑫ 의 몸 판(정본 `npcLifeTick` 을 1초씩 · 걸음 = 존 걸음 × 배회 0.6)
//   그대로 — 달라진 것: ⓐ 숲 = 곳간 사다리에서 d m(32 px = 1 m = 1셀) 동쪽에서 시작하는 띠(폭 120셀 × 높이 21셀 × 1그루 · 한 그루 6단 = 18 kg · 하루에 안 바닥남)
//   ⓑ 도끼 = 석기(곳간 `tool` 1) · 숙련 0 → 한 타 8 cm²(`fell-work.js` 정본 함수 그대로) ⓒ 몸은 집(마을 중심)에서 출근 ⓓ 사다리 = 마을 중심 남쪽 4셀.
//   출력: 표(d 별 · 3일 평균) → /tmp/t1642_body_day.txt · 화면에는 요약 몇 줄. 측정 하네스다 — 판정은 합리 검사(곳간 ≤ 벤 kg · d 가 크면 곳간이 줄지 않는다)만.
//   실행: node scripts/t1642-body-day.js [일수=3]
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게 닿는다
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.T1642_OUT || '/tmp/t1642_body_day.txt';
const DAYS = +(process.argv[2] || 3);
const DIST = (process.env.T1642_DIST || '8,50,200,500,1000').split(',').map(Number);
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const MOVE = +((ZSRC.match(/const MOVE_SPEED = (\d+);/) || [])[1]);
const EP = JSON.stringify(path.join(ROOT, 'sim', 'economy-sim.js')), VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js')), FP = JSON.stringify(path.join(ROOT, 'server', 'fell-work.js'));

const child = (d, day) => JSON.parse(execFileSync(process.execPath, ['-e',
 `const E=require(${EP}); const V=require(${VP}); const P=V.__labProbe; const FW=require(${FP});
  const SZ=32, ccx=400, ccy=400, DAY=1440000, D=${day}, T0=D*DAY, LY=ccy+4, UKG=3, LOOT=6; const players=new Map();
  const trees=new Map(), list=[]; let cut=0, hitsN=0;
  for (let i=0;i<120;i++) for (let j=-10;j<=10;j++) { const cx=ccx+${d}+i, cy=LY+j; trees.set(cx+','+cy,1); list.push({cx,cy,x:cx*SZ+SZ/2,y:cy*SZ+SZ/2,n:1}); }
  const S=FW.sectionCm2(10.5,'tree','oak',1,UKG);   // r 10.5 → 18 kg = 6단
  const cutAt=[]; let tNow=0;
  const deps={players,broadcast(){},moveSpeed:${MOVE},dayPhaseRatio:0.7,worldPhase:()=>0.4,anyViewerNear:()=>true,
    t325TreesAtCell:(cx,cy)=>{const n=trees.get(cx+','+cy)||0; return n>0?[{id:cx+'_'+cy,seedKey:'s'+cx+'_'+cy,r:10.5}]:[];},
    t325CutTreeAt:(cx,cy)=>{const k=cx+','+cy; const n=trees.get(k)||0; if(!n) return null; trees.set(k,n-1); cut++; cutAt.push([tNow,cx,cy]); return {wood:LOOT};},
    t325LootOf:()=>({wood:LOOT}), t341Unharvest:()=>0,
    t1616HitsOf:(tr,band,sk)=>{ hitsN=FW.hitsToFell(S,FW.perHit(band,sk),0); return hitsN; }};
  P._t400Probe.setup({deps,db:{insertVillageBuilding:()=>1},dayMs:DAY,epoch:0,zoneId:'t561',tickCtx:{now:T0}});
  const ev=E.createVillage({initialPop:0,name:'x',fertility:1}); ev._t325Cells=8; ev.counts=ev.counts||{}; ev.counts.lumberjack=1; ev.storage.tool=1;   // 석기 · 숙련 0
  const w0=(ev.storage.wood||0);
  const vil={dbId:7,name:'x',ccx,ccy,econ:ev,npcPids:[1],_terrSet:new Set([ccx+','+ccy]),_farmSet:new Set(),_drySet:new Set(),_potSet:new Set(),_crop:new Map(),_cropClaim:new Set(),_claim:new Set(),
    _site:null,_houseCells:[],_granList:[{cx:ccx,cy:LY}],_maxRPx:200,_clearCrew:0,_buildCrew:0,
    _t325Trees:{day:D,list,N:list.length,K:8,wBar:LOOT},_jobSites:{day:D,tmul:1,lumberjack:[],miner:[],forager:[],hunter:[],fisher:[],t325Trees:list}};
  P._memberProbe.setup({},[vil]);
  const npc={pid:1,isNpc:true,simJob:'lumberjack',simVillageId:7,x:ccx*SZ+SZ/2,y:ccy*SZ+SZ/2,hp:100,maxHp:100,npcHomeX:ccx*SZ,npcHomeY:ccy*SZ,inventory:{},simLonOff:0};
  players.set(1,npc);
  const SP=${MOVE}*0.6, LX=ccx*SZ+SZ/2, LYP=LY*SZ+SZ/2; let t=T0, lad=0, path=0, moveSec=0, labs={}, handMax=0, ladAt=[], firstCut=null;
  let wasMoving=false, legs=0;
  for (let s=0; s<1008; s++) { t+=1000; tNow=s;
    const had=npc._granTask?1:0; const r=V.npcLifeTick(npc,t); if(had && !npc._granTask) { lad++; ladAt.push(s); }
    if (r===true && npc.targetX!=null) { const dx=npc.targetX-npc.x, dy=npc.targetY-npc.y, dd=Math.hypot(dx,dy); if (dd>0) { const k=Math.min(1,SP/dd); const mv=Math.min(SP,dd); npc.x+=dx*k; npc.y+=dy*k; path+=mv; moveSec+=mv/SP; } }
    const lb=npc._lifeAct||'-'; labs[lb]=(labs[lb]||0)+1; handMax=Math.max(handMax, npc.inventory.wood||0); }
  const handEnd=npc.inventory.wood||0; const g0=(ev.storage.wood||0)+((ev.treasury&&ev.treasury.wood)||0)-w0;
  P._t449Probe.daily(vil); const g1=(ev.storage.wood||0)+((ev.treasury&&ev.treasury.wood)||0)-w0;
  const dist=cutAt.length?cutAt.reduce((a,c)=>a+Math.hypot(c[1]*SZ+SZ/2-LX,c[2]*SZ+SZ/2-LYP),0)/cutAt.length/SZ:0;
  const dmin=cutAt.length?Math.min(...cutAt.map(c=>Math.hypot(c[1]*SZ+SZ/2-LX,c[2]*SZ+SZ/2-LYP)))/SZ:0, dmax=cutAt.length?Math.max(...cutAt.map(c=>Math.hypot(c[1]*SZ+SZ/2-LX,c[2]*SZ+SZ/2-LYP)))/SZ:0;
  console.log(JSON.stringify({d:${d},day:D,cut,felledKg:cut*LOOT*UKG,hitsN,lad,handMaxKg:handMax*UKG,handEndKg:handEnd*UKG,dayInKg:+(g0*UKG).toFixed(3),duskKg:+((g1-g0)*UKG).toFixed(3),
    pathM:+(path/SZ).toFixed(1),moveMin:+moveSec.toFixed(1),labs,avgDist:+dist.toFixed(1),dmin:+dmin.toFixed(1),dmax:+dmax.toFixed(1),firstCut:cutAt.length?cutAt[0][0]:null,lastCut:cutAt.length?cutAt[cutAt.length-1][0]:null,ladAt,
    t1616:!!(deps.t1616HitsOf)}))`],
  { env: Object.assign({}, process.env, { T325_WOOD_ACT: '1', T347_FORAGE_ACT: '0', T561_ROSTER_BODY: '1', T374_DEMAND_STOP: '0', T449_BODY_DAY: '0', T491_BATCH_FROM_BODY: '0', T627_TRIP_DAY: '0', T1197_MEAL_BODY: '0', T720_LON_DAY: '0', T717_WOOD_HAND: '0' }), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString().trim().split('\n').pop());

const avg = (a, f) => a.reduce((s, x) => s + f(x), 0) / a.length;
const rows = [];
for (const d of DIST) {
  const runs = []; for (let k = 0; k < DAYS; k++) runs.push(child(d, 60 + k));
  const f = (g) => avg(runs, g);
  const felledKg = f((r) => r.felledKg), dayIn = f((r) => r.dayInKg), dusk = f((r) => r.duskKg), handEnd = f((r) => r.handEndKg);
  const hitMin = f((r) => r.cut * r.hitsN), pathM = f((r) => r.pathM), moveMin = f((r) => r.moveMin);
  const lab = (k) => f((r) => r.labs[k] || 0), rt = f((r) => r.lad);
  // ±15 % 창 평균(7점 · 하루씩) — 한 하루는 왕복 수가 정수라 계단이다 · 장부 식은 마을들의 평균이라 d 둘레를 평균해 이어진 식과 맞대 본다
  const win = []; for (let i = -3; i <= 3; i++) win.push(child(Math.max(2, Math.round(d * (1 + 0.05 * i))), 60));
  rows.push({ d, runs, trees: f((r) => r.cut), felledKg, carriedKg: dayIn + handEnd, rt, dayIn, dusk, handEnd, lying: felledKg - dayIn - handEnd,
    handMax: Math.max(...runs.map((r) => r.handMaxKg)), c: felledKg > 0 ? hitMin / felledKg : NaN, v: moveMin > 0 ? pathM / moveMin : NaN, avgDist: f((r) => r.avgDist), moveMin, hitMin,
    perTrip: rt >= 3 ? { chop: lab('벌목') / rt, dwell: lab('저장') / rt, walk: moveMin / rt, wait: (lab('출근') + lab('운반') - moveMin) / rt, trip: runs.reduce((s, r) => s + (r.ladAt.length > 1 ? (r.ladAt[r.ladAt.length - 1] - r.ladAt[0]) / (r.ladAt.length - 1) : 0), 0) / runs.length } : null,
    winDayIn: avg(win, (r) => r.dayInKg), winH: avg(win, (r) => r.dayInKg + r.duskKg) });
}
const n1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : '—');
const V = avg(rows, (r) => r.v), C = avg(rows, (r) => r.c), Q = Math.max(...rows.map((r) => r.handMax));
const tr = rows.filter((r) => r.perTrip), W = tr.length ? avg(tr, (r) => r.perTrip.chop + r.perTrip.dwell + r.perTrip.wait) : NaN;   // 왕복 한 번의 걷기 밖 시간
let out = `# T1642 1′ 몸 하루 판 — 마을 1 · 나무꾼 몸 1 · 석기 숙련 0 · 낮 1,008 게임분 · ${DAYS}일 평균(몸은 결정론이라 날마다 같다) · 걸음 ${MOVE}×0.6 px/s = ${(MOVE * 0.6 / 32).toFixed(2)} m/게임분\n`;
out += '숲 끝 d(m) | 벤 그루 | 벤 kg | 진 kg(곳간+손) | 왕복(사다리) | 곳간 dayIn kg | 해 질 녘 kg | 손에 남은 kg | 숲에 남긴 kg | 손 최대 kg | c 분/kg | v m/분 | 벤 그루 평균거리 m\n';
for (const r of rows) out += [r.d, n1(r.trees), n1(r.felledKg), n1(r.carriedKg), n1(r.rt), n1(r.dayIn), n1(r.dusk), n1(r.handEnd), n1(r.lying), n1(r.handMax), r.c.toFixed(3), n1(r.v), n1(r.avgDist)].join(' | ') + '\n';
out += `\n측정값: v = ${V.toFixed(3)} m/분 · c = ${C.toFixed(3)} 분/kg · 한 짐 q(손 최대) = ${Q} kg · 왕복 한 번의 걷기 밖 시간 w = ${n1(W)} 분 (벌목 + 곳간 머묾 + 길목 대기)\n`;
out += '\n식 ㉮ D = 1008 ÷ (c + R/25) · R = 2d/v (d = 숲 끝 · 25 kg 짐)\n';
for (const r of rows) { const R = 2 * r.d / V, D = 1008 / (C + R / 25); r.D = D; out += `d ${r.d}: R ${n1(R)} 분 · 식 ${D.toFixed(1)} kg · 곳간 dayIn ${n1(r.dayIn)} (몸/식 ${(r.dayIn / D).toFixed(3)}) · dayIn+해질녘 ${n1(r.dayIn + r.dusk)} (${((r.dayIn + r.dusk) / D).toFixed(3)}) · ±15 % 창 평균 dayIn ${n1(r.winDayIn)} (${(r.winDayIn / D).toFixed(3)})\n`; }
out += `\n식 ㉯(고친 이어진 식 · 계단 0) H = q·1008 ÷ (2·d_eff/v + w) · w 안에 벌목 c·q 가 들어 있다 · d_eff = 그날 벤 그루까지 평균 거리 · q = ${Q} kg · w = ${n1(W)} 분\n`;
for (const r of rows) { const T = 2 * r.avgDist / V + W, H = Q * 1008 / T; out += `d ${r.d}: d_eff ${n1(r.avgDist)} · 왕복 ${n1(T)} 분 · 식 ${H.toFixed(1)} kg · 몸 dayIn+해질녘 ${n1(r.dayIn + r.dusk)} (몸/식 ${((r.dayIn + r.dusk) / H).toFixed(3)}) · ±15 % 창 ${n1(r.winH)} (${(r.winH / H).toFixed(3)})\n`; }
out += '\n왕복 한 번의 시간 나눔(분 · 사다리 3번 이상 든 d 만)\n';
for (const r of tr) out += `d ${r.d}: 한 왕복 ${n1(r.perTrip.trip)} = 걷기 ${n1(r.perTrip.walk)} + 벌목 ${n1(r.perTrip.chop)} + 곳간 머묾 ${n1(r.perTrip.dwell)} + 길목 대기 ${n1(r.perTrip.wait)}\n`;
out += '\n날별 원자료\n'; for (const r of rows) for (const x of r.runs) out += JSON.stringify(x) + '\n';
fs.writeFileSync(OUT, out);
let bad = 0; const ck = (c, m) => { if (!c) { bad++; console.log('✗ ' + m); } };
for (const r of rows) ck(r.dayIn + r.dusk <= r.felledKg + 1e-6, `d=${r.d}: 곳간 ≤ 벤 kg`);
for (let i = 1; i < rows.length; i++) ck(rows[i].dayIn <= rows[i - 1].dayIn + 1e-6, `d ${rows[i].d} dayIn ≤ d ${rows[i - 1].d} dayIn`);
console.log(out.split('\n').slice(0, 2 + rows.length).join('\n'));
console.log('결과 파일: ' + OUT + (bad ? ` · 합리 검사 실패 ${bad}` : ' · 합리 검사 통과'));
