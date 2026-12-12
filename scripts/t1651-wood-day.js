#!/usr/bin/env node
// === scripts/t1651-wood-day.js — T1651 항목 2 · 나무꾼 몸 하루 판. T1642 하네스(scripts/t1651-body-day-base.js)의 몸 판을 그대로 쓰되 넷을 바꿨다:
//   (main 에는 fell-work.js · t1616HitsOf 가 없다 — 한 그루 = 한 타 페이싱 6~10초 그대로) ⓐ 걸음 배율 T1651_WALK(기본 1 = 존 `NPC_WALK_MULT` T888 켬 기본 · 0.6 = T1642 가 쓴 옛 배율) ⓑ T1651_LIVE=1 이면 `T720_LON_DAY` · `T717_WOOD_HAND` 켬(저장소 기본 · 해 질 녘 곳간 정산이 걷는다) — 0 이면 T1642 와 같은 끔
//   ⓒ 하루 끝(T1651_ENDS=1440 초)까지 돌리고 ⓓ 곳간 도착을 시각으로 가른다: 낮(~1008) 걸어서 · 낮 뒤 몸이 걸어서(해 질 녘 정산) · 하루 경계 순간(`_lifeHandsIn`).
//   실행: [T1651_WALK=1 T1651_LIVE=1] node scripts/t1651-wood-day.js   → JSON 줄 + /tmp/t1651_wood_day.txt
'use strict';
if (require.main === module) require('./lib-port').noCentral();
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.T1651_OUT || '/tmp/t1651_wood_day.txt';
const WALK = +(process.env.T1651_WALK || 1), LIVE = process.env.T1651_LIVE === '1', ENDS = +(process.env.T1651_ENDS || 1440);
const DIST = (process.env.T1651_DIST || '50,500').split(',').map(Number);
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const MOVE = +((ZSRC.match(/const MOVE_SPEED = (\d+);/) || [])[1]);
const EP = JSON.stringify(path.join(ROOT, 'sim', 'economy-sim.js')), VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js'));
const child = (d, day) => JSON.parse(execFileSync(process.execPath, ['-e',
 `const E=require(${EP}); const V=require(${VP}); const P=V.__labProbe;
  const SZ=32, ccx=400, ccy=400, DAY=1440000, D=${day}, T0=D*DAY, LY=ccy+4, UKG=3, LOOT=6; const players=new Map();
  const trees=new Map(), list=[]; let cut=0, hitsN=0;
  for (let i=0;i<120;i++) for (let j=-10;j<=10;j++) { const cx=ccx+${d}+i, cy=LY+j; trees.set(cx+','+cy,1); list.push({cx,cy,x:cx*SZ+SZ/2,y:cy*SZ+SZ/2,n:1}); }
  const cutAt=[]; let tNow=0;
  const deps={players,broadcast(){},moveSpeed:${MOVE},dayPhaseRatio:0.7,worldPhase:()=>(tNow<1008?0.4:tNow/1440),anyViewerNear:()=>true,
    t325TreesAtCell:(cx,cy)=>{const n=trees.get(cx+','+cy)||0; return n>0?[{id:cx+'_'+cy,seedKey:'s'+cx+'_'+cy,r:10.5}]:[];},
    t325CutTreeAt:(cx,cy)=>{const k=cx+','+cy; const n=trees.get(k)||0; if(!n) return null; trees.set(k,n-1); cut++; cutAt.push([tNow,cx,cy]); return {wood:LOOT};},
    t325LootOf:()=>({wood:LOOT}), t341Unharvest:()=>0};
  P._t400Probe.setup({deps,db:{insertVillageBuilding:()=>1},dayMs:DAY,epoch:0,zoneId:'t561',tickCtx:{now:T0}});
  const ev=E.createVillage({initialPop:0,name:'x',fertility:1}); ev._t325Cells=8; ev.counts=ev.counts||{}; ev.counts.lumberjack=1; ev.storage.tool=1;   // 석기 · 숙련 0
  const w0=(ev.storage.wood||0);
  const vil={dbId:7,name:'x',ccx,ccy,econ:ev,npcPids:[1],_terrSet:new Set([ccx+','+ccy]),_farmSet:new Set(),_drySet:new Set(),_potSet:new Set(),_crop:new Map(),_cropClaim:new Set(),_claim:new Set(),
    _site:null,_houseCells:[],_granList:[{cx:ccx,cy:LY}],_maxRPx:200,_clearCrew:0,_buildCrew:0,
    _t325Trees:{day:D,list,N:list.length,K:8,wBar:LOOT},_jobSites:{day:D,tmul:1,lumberjack:[],miner:[],forager:[],hunter:[],fisher:[],t325Trees:list}};
  P._memberProbe.setup({},[vil]);
  const npc={pid:1,isNpc:true,simJob:'lumberjack',simVillageId:7,x:ccx*SZ+SZ/2,y:ccy*SZ+SZ/2,hp:100,maxHp:100,npcHomeX:ccx*SZ,npcHomeY:ccy*SZ,inventory:{},simLonOff:0};
  players.set(1,npc);
  const SP=${MOVE}*${WALK}, LX=ccx*SZ+SZ/2, LYP=LY*SZ+SZ/2; let t=T0, lad=0, path=0, moveSec=0, labs={}, handMax=0, ladAt=[], firstCut=null;
  let wasMoving=false, legs=0; const cum=[];
  for (let s=0; s<${ENDS}; s++) { t+=1000; tNow=s;
    const had=npc._granTask?1:0; const r=V.npcLifeTick(npc,t); if(had && !npc._granTask) { lad++; ladAt.push(s); }
    if (r===true && npc.targetX!=null) { const dx=npc.targetX-npc.x, dy=npc.targetY-npc.y, dd=Math.hypot(dx,dy); if (dd>0) { const k=Math.min(1,SP/dd); const mv=Math.min(SP,dd); npc.x+=dx*k; npc.y+=dy*k; path+=mv; moveSec+=mv/SP; } }
    const lb=npc._lifeAct||'-'; labs[lb]=(labs[lb]||0)+1; handMax=Math.max(handMax, npc.inventory.wood||0); cum.push(((ev.storage.wood||0)+((ev.treasury&&ev.treasury.wood)||0)-w0)*UKG); }
  const handEnd=npc.inventory.wood||0; const g0=(ev.storage.wood||0)+((ev.treasury&&ev.treasury.wood)||0)-w0;
  P._t449Probe.daily(vil); const g1=(ev.storage.wood||0)+((ev.treasury&&ev.treasury.wood)||0)-w0;
  const dist=cutAt.length?cutAt.reduce((a,c)=>a+Math.hypot(c[1]*SZ+SZ/2-LX,c[2]*SZ+SZ/2-LYP),0)/cutAt.length/SZ:0;
  const dmin=cutAt.length?Math.min(...cutAt.map(c=>Math.hypot(c[1]*SZ+SZ/2-LX,c[2]*SZ+SZ/2-LYP)))/SZ:0, dmax=cutAt.length?Math.max(...cutAt.map(c=>Math.hypot(c[1]*SZ+SZ/2-LX,c[2]*SZ+SZ/2-LYP)))/SZ:0;
  console.log(JSON.stringify({d:${d},day:D,cut,felledKg:cut*LOOT*UKG,hitsN,lad,handMaxKg:handMax*UKG,handEndKg:handEnd*UKG,dayInKg:+(g0*UKG).toFixed(3),duskKg:+((g1-g0)*UKG).toFixed(3),dayWalkKg:+(cum[1007]||0).toFixed(3),afterKg:+((cum[cum.length-1]||0)-(cum[1007]||0)).toFixed(3),
    pathM:+(path/SZ).toFixed(1),moveMin:+moveSec.toFixed(1),labs,avgDist:+dist.toFixed(1),dmin:+dmin.toFixed(1),dmax:+dmax.toFixed(1),firstCut:cutAt.length?cutAt[0][0]:null,lastCut:cutAt.length?cutAt[cutAt.length-1][0]:null,ladAt,
    t1616:!!(deps.t1616HitsOf)}))`],
  { env: Object.assign({}, process.env, { T325_WOOD_ACT: '1', T347_FORAGE_ACT: '0', T561_ROSTER_BODY: '1', T374_DEMAND_STOP: '0', T449_BODY_DAY: '0', T491_BATCH_FROM_BODY: '0', T627_TRIP_DAY: '0', T1197_MEAL_BODY: '0', T720_LON_DAY: LIVE ? '1' : '0', T717_WOOD_HAND: LIVE ? '1' : '0' }), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString().trim().split('\n').pop());


const rows = DIST.map((d) => child(d, 60));
// 장부 식(main · 서버 `_t491BodyDay`): 왕복 수 floor(낮 초 ÷ (2d ÷ 걸음)) × 한 짐 ⌊25 ÷ 3⌋ = 8 단 = 24 kg. 걸음 = 존 64 px/s = 2 m/초 · 낮 1,008 초 · 벌목 시간은 안 센다.
const ledger = (d) => Math.floor(1008 / (2 * d / (MOVE / 32))) * 8 * 3;
let out = `# T1651 나무꾼 몸 하루 — 걸음 ×${WALK} · ${LIVE ? '켬(T720 · T717 켬 · 해 질 녘 정산이 걷는다)' : '끔(T1642 판 · T720 · T717 끔)'} · ${ENDS} 초\n`;
out += 'd(m) | 벤 kg | 낮에 걸어 곳간 kg | 낮 뒤 걸어 곳간 kg | 경계 순간 kg | 손에 남은 kg | 손 최대 kg | 곳간 합 kg | 순간 몫 | 장부 kg(d) | 몸 ÷ 장부\n';
for (const r of rows) { const tot = r.dayWalkKg + r.afterKg + r.duskKg, L = ledger(r.d); out += [r.d, r.felledKg, r.dayWalkKg, r.afterKg, r.duskKg, r.handEndKg, r.handMaxKg, +tot.toFixed(1), tot > 0 ? (r.duskKg / tot).toFixed(3) : '—', L, (tot / L).toFixed(3)].join(' | ') + '\n'; }
out += '\n원자료\n'; for (const r of rows) out += JSON.stringify(r) + '\n';
fs.writeFileSync(OUT, out);
console.log(out.split('\n').slice(0, 2 + rows.length).join('\n'));
