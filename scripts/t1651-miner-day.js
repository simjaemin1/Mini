#!/usr/bin/env node
// === scripts/t1651-miner-day.js — T1651 항목 2 · 광부 몸 하루 판(나무꾼 판 scripts/t1651-wood-day.js 꼴 · 광맥 셀 하나가 곳간 사다리에서 d m · 몸 광부 1 · 곳간 사다리 마을 중심 남쪽 4셀 · 일터 셀 `_t724Site` 를 미리 꽂는다 · 석기 숙련 5). T1642 하네스(scripts/t1651-body-day-base.js)의 몸 판을 그대로 쓰되 넷을 바꿨다:
//   (main 에는 fell-work.js · t1616HitsOf 가 없다 — 한 그루 = 한 타 페이싱 6~10초 그대로) ⓐ 걸음 배율 T1651_WALK(기본 1 = 존 `NPC_WALK_MULT` T888 켬 기본 · 0.6 = T1642 가 쓴 옛 배율) ⓑ T1651_LIVE=1 이면 `T720_LON_DAY` · `T717_WOOD_HAND` 켬(저장소 기본 · 해 질 녘 곳간 정산이 걷는다) — 0 이면 T1642 와 같은 끔
//   ⓒ 하루 끝(T1651_ENDS=1440 초)까지 돌리고 ⓓ 곳간 도착을 시각으로 가른다: 낮(~1008) 걸어서 · 낮 뒤 몸이 걸어서(해 질 녘 정산) · 하루 경계 순간(`_lifeHandsIn`).
//   실행: [T1651_WALK=1 T1651_LIVE=1] node scripts/t1651-miner-day.js   → JSON 줄 + /tmp/t1651_miner_day.txt
'use strict';
if (require.main === module) require('./lib-port').noCentral();
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.T1651_OUT || '/tmp/t1651_miner_day.txt';
const WALK = +(process.env.T1651_WALK || 1), LIVE = process.env.T1651_LIVE === '1', ENDS = +(process.env.T1651_ENDS || 1440);
const DIST = (process.env.T1651_DIST || '50,500').split(',').map(Number);
const ZSRC = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8');
const MOVE = +((ZSRC.match(/const MOVE_SPEED = (\d+);/) || [])[1]);
const EP = JSON.stringify(path.join(ROOT, 'sim', 'economy-sim.js')), VP = JSON.stringify(path.join(ROOT, 'server', 'villages.js'));
const child = (d, day) => JSON.parse(execFileSync(process.execPath, ['-e',
 `const E=require(${EP}); const V=require(${VP}); const P=V.__labProbe; const W=require(${JSON.stringify(path.join(ROOT,'server','weights.js'))});
  const SZ=32, ccx=400, ccy=400, DAY=1440000, D=${day}, T0=D*DAY, LY=ccy+4; const players=new Map();
  const KGO=W.kgOf('ore_chunk')||W.kgOf('ore')||1; let stock=1000, cuts=0, swings=0;
  const deps={players,broadcast(){},moveSpeed:${MOVE},dayPhaseRatio:0.7,worldPhase:()=>(tNow<1008?0.4:tNow/1440),anyViewerNear:()=>true,
    oreStockAt:()=>stock, oreConsumeAt:(_x,_y,n)=>{cuts++; const q=Math.min(n,stock); stock-=q; return q;}, oreMineralAt:()=>'tin', oreMixAt:()=>({tin:1})};
  let tNow=0;
  P._t400Probe.setup({deps,db:{insertVillageBuilding:()=>1},dayMs:DAY,epoch:0,zoneId:'t561',tickCtx:{now:T0}});
  const ev=E.createVillage({initialPop:0,name:'x',fertility:1}); ev.counts=ev.counts||{}; ev.counts.miner=1; ev.land=ev.land||{}; ev.land.ore=1; ev.land.oreMix={tin:1}; ev._oreOutLast=1e6;
  const cell={cx:ccx+${d},cy:LY,p:.5,x:(ccx+${d})*SZ+SZ/2,y:LY*SZ+SZ/2};
  const vil={dbId:7,name:'x',ccx,ccy,econ:ev,npcPids:[1],_terrSet:new Set([ccx+','+ccy]),_farmSet:new Set(),_drySet:new Set(),_potSet:new Set(),_crop:new Map(),_cropClaim:new Set(),_claim:new Set(),
    _site:null,_houseCells:[],_granList:[{cx:ccx,cy:LY}],_oreCells:[cell],_mineLvl:5,_maxRPx:200,_clearCrew:0,_buildCrew:0,
    _jobSites:{day:D,tmul:1,lumberjack:[],miner:[{x:cell.x,y:cell.y}],forager:[],hunter:[],fisher:[],t325Trees:[]}};
  P._memberProbe.setup({},[vil]);
  const npc={pid:1,isNpc:true,simJob:'miner',simVillageId:7,x:ccx*SZ+SZ/2,y:ccy*SZ+SZ/2,hp:100,maxHp:100,npcHomeX:ccx*SZ,npcHomeY:ccy*SZ,inventory:{},simLonOff:0,_t724Site:{cx:cell.cx,cy:cell.cy,x:cell.x,y:cell.y,day:D}};
  players.set(1,npc);
  const SP=${MOVE}*${WALK}; let t=T0, lad=0, path=0, labs={}, handMax=0; const cum=[]; const ore=()=>((ev.storage.ore_chunk||0)+(ev.storage.ore||0)+((ev.treasury&&ev.treasury.ore_chunk)||0));
  const keys=()=>Object.keys(ev.storage).filter(k=>/ore/.test(k)).reduce((a,k)=>a+(ev.storage[k]||0),0);
  const w0=keys(); let inGr=0;
  for (let s=0; s<${ENDS}; s++) { t+=1000; tNow=s;
    const had=npc._granTask?1:0; const r=V.npcLifeTick(npc,t); if(had && !npc._granTask) lad++;
    if (r===true && npc.targetX!=null) { const dx=npc.targetX-npc.x, dy=npc.targetY-npc.y, dd=Math.hypot(dx,dy); if (dd>0) { const mv=Math.min(SP,dd); npc.x+=dx/dd*mv; npc.y+=dy/dd*mv; path+=mv; } }
    const lb=npc._lifeAct||'-'; labs[lb]=(labs[lb]||0)+1; handMax=Math.max(handMax, npc.inventory.ore_chunk||0); cum.push(keys()-w0); }
  const handEnd=npc.inventory.ore_chunk||0; const g0=keys()-w0;
  P._t449Probe.daily(vil); const g1=keys()-w0;
  const Sp=require(${JSON.stringify(path.join(ROOT,'server','specialty.js'))}); const need=Sp.mineSwingsNeeded(1000/Sp.ORE_K), ck=Sp.mineChunkKg(5), SW=Sp.MINE_SWING_MS; const loadMs=25/(ck/need)*SW, walkMs=2*(${d}*SZ)/${MOVE}*1000; const ledgerKg=25*(1008000)/(loadMs+walkMs);
  console.log(JSON.stringify({d:${d},day:D,cuts,ledgerKg:+ledgerKg.toFixed(2),need,ck,SW,lad,handMaxKg:+handMax.toFixed(2),handEndKg:+handEnd.toFixed(2),granTotalU:+g0.toFixed(4),dayWalkU:+(cum[1007]||0).toFixed(4),afterU:+((cum[cum.length-1]||0)-(cum[1007]||0)).toFixed(4),duskU:+(g1-g0).toFixed(4),labs,pathM:+(path/SZ).toFixed(1),kgPerU:W.kgOf('ore')}))`],
  { env: Object.assign({}, process.env, { T724_MINE_ACT: '1', T1188_ORE_SPLIT: '0', T427_WORK_REACH: '0', T1266_ORE_BODY: '0', T1271_ORE_CAP: '0', T561_ROSTER_BODY: '1', T374_DEMAND_STOP: '0', T449_BODY_DAY: '0', T627_TRIP_DAY: '0', T1197_MEAL_BODY: '0', T720_LON_DAY: LIVE ? '1' : '0', T717_WOOD_HAND: LIVE ? '1' : '0' }), stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString().trim().split('\n').pop());

const rows = DIST.map((d) => child(d, 60));
let out = `# T1651 광부 몸 하루 — 걸음 ×${WALK} · ${LIVE ? '켬(T720 켬 · 해 질 녘 정산이 걷는다)' : '끔(T720 끔)'} · ${ENDS} 초\n`;
out += 'd(m) | 곳간 왕복 | 손 최대 kg | 손에 남은 kg | 낮에 걸어 곳간 kg | 낮 뒤 걸어 kg | 경계 순간 kg | 곳간 합 kg | 순간 몫 | 장부 kg(T1271 식) | 몸 ÷ 장부\n';
for (const r of rows) { const k = r.kgPerU, tot = r.granTotalU + r.duskU; out += [r.d, r.lad, r.handMaxKg, r.handEndKg, +(r.dayWalkU * k).toFixed(1), +(r.afterU * k).toFixed(1), +(r.duskU * k).toFixed(1), +(tot * k).toFixed(1), tot > 0 ? (r.duskU / tot).toFixed(3) : '—', r.ledgerKg, (tot * k / r.ledgerKg).toFixed(3)].join(' | ') + '\n'; }
out += '\n원자료\n'; for (const r of rows) out += JSON.stringify(r) + '\n';
fs.writeFileSync(OUT, out);
console.log(out.split('\n').slice(0, 2 + rows.length).join('\n'));
