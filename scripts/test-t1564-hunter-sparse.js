#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 2
// === scripts/test-t1564-hunter-sparse.js — 사냥꾼 판 안에서도 사람에게서 먼 짐승 무리는 성기게 걷는다(T1564 · T1534 회부 1 (가) · ★재민 판정 95 · 연속 원칙) ======
//
// ★이 하네스가 지키는 계약(가짜 존 · 몸 표 · 서버 0 · 날짜 · 벽시계 0 — 사냥꾼 둘이 판 걸음이 `_hunterBrain` 으로 모는 `state 'work'` 몸 · 마을 밖 몸 셋 · 보는 사람 0 · 플레이어 0 · 두 게임날):
//   ① 글자 — 닿음 셈의 사냥꾼 포착 반경 `_T1564_RH`(216) = 블록 `_hunterBrain` 반경 게이트의 가장 큰 글자 `calm3 ? 216`(나머지 게이트 글자 · 22 × 1.8 · 50 · 130 은 그 아래)
//   ② 닿음 식 — 사냥꾼(`state 'work'`)에게 닿기까지 = (곧은 거리 − 216) ÷ (짐승 빠르기 + 사람 빠르기) · 사냥꾼이 쥔 몸(`_cm · _bm · _tgt · _bm2 · _dvM · _carc`)은 거리와 무관하게 0 ·
//      사냥꾼 아닌 대리는 종전 60 m · 사냥꾼이 쥔 건 그 몸 하나뿐(다른 몸은 식 그대로) · 거리에 단조 · 연속(0.25 m 바꾸면 0.25 ÷ 빠르기만 바뀐다 — 문턱 · 계단 0)
//   ③ 작은 세계(사냥꾼이 든 판) — 성긴 걸음이 사냥꾼 판에서 실제로 서고(몸-걸음 < 판 분마다였다면) · **놓친 만남 0**: 간격 걸음(성긴 걸음 · 기다렸다 걷기)마다 시작 · 끝에
//      사람 대리(집 아닌 몸) 60 m 안 짐승 0 · 일하는 사냥꾼 216 m 안 짐승 0 · 그 걸음의 무리가 사냥꾼이 쥔 몸을 안 든다 · 사냥은 여전히 난다(잡는다) · 같은 시드 같은 답
//   ④ 사냥꾼 셈(블록 사냥꾼 고리 — 겨눔 · 쿨다운 · 붙듦 풀기 · 물러남)이 판 분마다 돈다 — 사냥꾼과 깬 몸이 든 판 분마다 이 분 촘촘한 산 몸이 든 부름이 있다(안 도는 분 0)
//   ⑤ 끔(`T1534_BEAST_SPARSE` 없음) = 이 카드 앞 코드(`origin/main` 의 `server/wildlife.js` — 메모리 사본)와 지문 같음(사냥꾼 판에서)
//   ⑥ 미끼(이 파일 안 · 둘 — 원문 한 곳씩 메모리에서만 바꾼다 · 제품 손 0):
//      ㉠ 사냥꾼을 "사람"으로 안 세는 사본(`state 'work'` 줄을 건너뛴다 — 포착 반경 60 그대로 · 쥔 몸 0 없음) → ③ 빨강(놓친 만남 > 0)
//      ㉡ 끔에서 한 칸이라도 다른 사본(종전 걸음의 몸 표 자리가 한 칸 다르다) → ⑤ 빨강
// 실행: node scripts/test-t1564-hunter-sparse.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); return !!c; };
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const KN = ['T1331_BEAST_BODY', 'T1393_HUNT_CHASE', 'T1195_HUNT_REAL', 'T1432_NPC_DEATH', 'T1461_BEAST_UNSEEN', 'T1495_BEAST_LEAN', 'T1534_BEAST_SPARSE', 'T1416_BEAST_WALL', 'T1416_FIELD_UNIT', 'T1416_WAKE_PRE', 'T1416_CARRY_HOME',
  'NODE_OPTIONS', 'ENABLE_VILLAGES', 'DB_PATH', 'ZONE_ID', 'T1359_HUNT_BODY', 'T1243_FARM_ON', 'T1331_BEAST_SCALE', 'FX_DAYS', 'FX_ORACLE', 'FX_SEED', 'FX_HUNT'];
const kid = (env, code) => {
  const e = Object.assign({}, process.env); for (const k of KN) delete e[k]; Object.assign(e, env);
  try { const out = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000 });
    return JSON.parse(out.trim().split('\n').filter((l) => l.startsWith('{')).pop()); }
  catch (er) { return { err: String(er.stderr || er.message).slice(-500) }; }
};
//   글자 사본 — 그 파일을 읽을 때 메모리에서만 needle 을 바꾼다(바꾼 자리 수를 `__baitN` 에) · 제품 파일 손 0
const BAIT = (file, needle, rep) => `{const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(file)});globalThis.__baitN=-1;
__M.prototype._compile=function(c,f){if(f===__F){globalThis.__baitN=c.split(${JSON.stringify(needle)}).length-1;if(globalThis.__baitN===1)c=c.replace(${JSON.stringify(needle)},()=>${JSON.stringify(rep)});}return __c.call(this,c,f);};}`;
const WF = 'server/wildlife.js';
const BAITS = {
  a: [WF, "if (a.state === 'work') { if (a._cm === m ||", "if (false) { if (a._cm === m ||"],   // 사냥꾼을 사람으로 안 센다(포착 216 · 쥔 몸 0 둘 다 빠진다)
  b: [WF, "else if (lm.st !== 'hide') { lm._bx = lm.px; lm._by = lm.py; } }\n}", "else if (lm.st !== 'hide') { lm._bx = lm.px + (sp ? 0 : 1); lm._by = lm.py; } }\n}"],   // 끔 길(종전 걸음)의 몸 표 자리 한 칸
};
//   계측 갈고리(메모리 사본 — 제품 손 0): 무리 한 걸음(`_t1534Run`) · 판 걸음 한 번의 짐승 몫(`_t1393MobStep`) 앞뒤 · 판 분 한 부름(`_t1534Herds`) 머리
const HOOK = `{const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(WF)});globalThis.__hookN=0;
const P=[['function _t1534Run(B, F, s, all, ms, dt, te, gap) {','function _t1534Run(B, F, s, all, ms, dt, te, gap) { globalThis.__h64&&__h64.run(all, ms, dt, gap, s.agents);'],
['function _t1393MobStep(B, F, s, st, sp) {\\n','function _t1393MobStep(B, F, s, st, sp) {\\n  globalThis.__h64&&__h64.pre(s, st);\\n'],
['  if (sp) { _t1416Path = _t1534P0;','  globalThis.__h64&&__h64.post(s, st);\\n  if (sp) { _t1416Path = _t1534P0;'],
['function _t1534Herds(B, F, s, st, last) {\\n','function _t1534Herds(B, F, s, st, last) {\\n  globalThis.__h64&&__h64.herds(s);\\n']];
__M.prototype._compile=function(c,f){if(f===__F){for(const [a,b] of P){if(c.split(a).length===2){c=c.replace(a,()=>b);globalThis.__hookN++;}}}return __c.call(this,c,f);};}`;
//   신탁 — 이 카드 앞 코드(`origin/main` 의 wildlife.js)를 읽을 때 통째로 바꿔 끼운 사본(없으면 `oracleN` -1 → ⑤ 빨강)
//   (원문이 커서 `-e` 인자에 못 싣는다 — 임시 파일에 적고 끝나면 지운다 · 자식이 그 길을 읽는다)
const ORACLE_F = path.join(require('os').tmpdir(), `t1564-oracle-${process.pid}.js`);
const ORACLE = (() => { let ok0 = false; try { fs.writeFileSync(ORACLE_F, execFileSync('git', ['show', 'origin/main:' + WF], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] })); ok0 = true; } catch (e) { ok0 = false; }
  process.on('exit', () => { try { fs.unlinkSync(ORACLE_F); } catch (e) {} });
  return `{const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(WF)});globalThis.__oracleN=${ok0 ? 0 : -1};
const __S=${ok0 ? `require('fs').readFileSync(${JSON.stringify(ORACLE_F)},'utf8')` : 'null'};__M.prototype._compile=function(c,f){if(f===__F&&__S){globalThis.__oracleN=1;c=__S;}return __c.call(this,c,f);};}`; })();
const ON = { T1331_BEAST_BODY: '1', T1393_HUNT_CHASE: '1', T1195_HUNT_REAL: '1', T1432_NPC_DEATH: '1', T1461_BEAST_UNSEEN: '1', T1495_BEAST_LEAN: '1' };
const SP = Object.assign({}, ON, { T1534_BEAST_SPARSE: '1' });

console.log('\n=== T1564 — 사냥꾼 판 안에서도 사람에게서 먼 짐승 무리는 성기게 걷는다 ===');
// ── ① 글자 ──
console.log('\n① 글자');
{
  const w = rd(WF), hb = w.slice(w.indexOf('function _hunterBrain('), w.indexOf('function _hunterBrain(') + 9000);
  const k = /const _T1564_RH = (\d+);/.exec(w), g = /\(calm3 \? (\d+) : \(\(mo\.st === 'flee'/.exec(hb), hr = /MOB_HUNT_R=(\d+)/.exec(w);
  ok(!!k && !!g && +k[1] === +g[1] && +k[1] === 216, '① 사냥꾼 포착 반경 상수 `_T1564_RH` = 블록 반경 게이트의 `calm3 ? 216` 글자(같은 수)', JSON.stringify({ RH: k && k[1], block: g && g[1] }));
  ok(!!hr && +hr[1] * 1.8 <= 216 && /\? 50 : 130\)/.test(hb) && 130 <= 216, '① 216 이 반경 게이트의 가장 큰 글자다 — 부상 가까운 몫 22 × 1.8 · 달아남 50 · 그 밖 130 이 아래', JSON.stringify({ huntR: hr && hr[1] }));
  ok(/if \(a\.state === 'work'\) \{ if \(a\._cm === m \|\| a\._bm === m \|\| a\._tgt === m \|\| a\._bm2 === m \|\| a\._dvM === m \|\| a\._carc === m\) return 0; R = _T1564_RH; \}/.test(w), '① 쥔 몸 여섯 칸(전담 · 노림 · 표적 · 물러설 상대 · 돌진 피할 상대 · 사체) 글자 — 하네스가 같은 칸을 시험한다');
  ok(Object.keys(BAITS).every((x) => w.split(BAITS[x][1]).length - 1 === 1), '① 미끼 자리 — 원문에 정확히 한 곳씩(둘)', Object.keys(BAITS).map((x) => x + ':' + (w.split(BAITS[x][1]).length - 1)).join(' '));
}

// ── ② 닿음 식 ──
const REACH = (pre) => `${pre || ''}
const W=require('./server/wildlife');W.init({ZONE_ID:'t',ZONE:{zoneWidth:6400,zoneHeight:6400},TICK_HZ:30,chunkManager:{chunkSize:1024,keyOf:(a,b)=>a+'_'+b},mobs:new Map(),players:new Map(),isTerrainBlockedLocal:()=>false,isRockTileLocal:()=>false,terrainMod:{getForestMultiplier:()=>1},getActiveChunkKeys:()=>new Set(),isPositionActive:()=>false,spawnCorpse:()=>null,damagePlayer:()=>{},broadcast:()=>{},WORLD:{dayLengthMs:1440000,dayPhaseRatio:0.7,worldEpoch:0},setMobHp:()=>{},simVillages:()=>[],legacyVillages:[],rng:Math.random,SPRINT_MULT:2.5});
const mb=(t,x,y,st)=>({type:t,px:x,py:y,st:st||'graze',fcd:0,tgt:null,gid:1});
const A=(x,y,state,extra)=>Object.assign({px:x,py:y,state:state||'idle'},extra||{});
const RH=(t,d,extra)=>W.t1534Reach(mb(t,100+d,100),[A(100,100,'work',extra)]);   // 사냥꾼 하나 · 짐승이 d 만큼 떨어짐
const RI=(t,d)=>W.t1534Reach(mb(t,100+d,100),[A(100,100,'idle')]);
const v=W.t1534V('🐗')+5;   // 짐승 빠르기 + 사람 5 m/분(L_WALK 2 × 존 SPRINT_MULT 2.5)
const ds=[];for(let d=0;d<=600;d+=0.25)ds.push(d);
const rs=ds.map((d)=>RH('🐗',d));
let mono=true,jump=0;for(let i=1;i<ds.length;i++){if(!(rs[i]>rs[i-1]))mono=false;jump=Math.max(jump,Math.abs(rs[i]-rs[i-1]));}
let ferr=0;for(const d of [217,230,300,450,600])ferr=Math.max(ferr,Math.abs(RH('🐗',d)-(d-216)/v));
const mm=mb('🐗',600,100);const held={};for(const k of ['_cm','_bm','_tgt','_bm2','_dvM','_carc']){held[k]=[W.t1534Reach(mm,[A(100,100,'work',{[k]:mm})]),W.t1534Reach(mm,[A(100,100,'idle',{[k]:mm})]),W.t1534Reach(mm,[A(100,100,'work',{[k]:mb('🐗',9,9)})])];}
const out={at216:RH('🐗',216),in216:Math.max(RH('🐗',0),RH('🐗',100),RH('🐗',215.99)),mono,jump,v,ferr,held,
  idle150:RI('🐗',150),idleErr:Math.abs(RI('🐗',150)-(150-60)/v),
  mixHunterFar:W.t1534Reach(mb('🐗',600,100),[A(100,100,'work'),A(500,100,'idle')]),
  mixHunterNear:W.t1534Reach(mb('🐗',350,100),[A(100,100,'work'),A(100,340,'idle')]),
  homeOnly:W.t1534Reach(mb('🐗',300,100),[A(100,100,'home')])===Infinity,
  gapHeld:W.t1534Gap([mm],[A(100,100,'work',{_tgt:mm})]),gapFree:W.t1534Gap([mm],[A(100,100,'work')]),gapIdle:W.t1534Gap([mm],[A(100,100,'idle',{_tgt:mm})]),
  fast:RH('🐯',400)<RH('🐗',400),baitN:globalThis.__baitN};
console.log(JSON.stringify(out));`;
console.log('\n② 닿음 식 — 사냥꾼 포착 216 · 쥔 몸 0 · 다른 대리 60');
const reachOk = (r) => !!(r && !r.err && Math.abs(r.at216) < 1e-12 && r.in216 <= 0 && r.mono && r.jump <= 0.25 / r.v + 1e-9 && r.ferr < 1e-9 &&
  Object.values(r.held).every((h) => h[0] === 0 && Math.abs(h[1] - (500 - 60) / r.v) < 1e-9 && Math.abs(h[2] - (500 - 216) / r.v) < 1e-9) &&
  r.idleErr < 1e-9 && r.fast && r.homeOnly === true && r.gapHeld === 0 && r.gapFree > 0 && r.gapIdle > 0);
const RQ = kid({}, REACH());
ok(reachOk(RQ), '★② 사냥꾼 216 m 에서 0 · 안 = 판 분마다 · 밖 = (거리 − 216) ÷ (짐승 + 사람 빠르기) · 단조 · 0.25 m 바꾸면 0.25 ÷ 빠르기만 바뀐다(계단 0) · 쥔 몸 여섯 칸은 0 · 사냥꾼 아닌 대리가 쥐어도 소용 없다 · 쥔 건 그 몸 하나뿐 · 집 몸은 안 센다 · 간격(`_t1534Gap`)도 쥔 몸이면 0',
  JSON.stringify({ at216: RQ.at216, in216: RQ.in216, mono: RQ.mono, jump: RQ.jump, v: RQ.v, ferr: RQ.ferr, held: RQ.held, idleErr: RQ.idleErr, fast: RQ.fast, home: RQ.homeOnly, gap: [RQ.gapHeld, RQ.gapFree, RQ.gapIdle], err: RQ.err }));
//   사냥꾼 하나 · 마을 사람 하나가 함께 있을 때 = 둘 가운데 가장 이른 닿음(각자 제 반경으로)
{
  const v = RQ.v;
  ok(RQ && !RQ.err && Math.abs(RQ.mixHunterFar - Math.min((500 - 216) / v, (100 - 60) / v)) < 1e-9 && Math.abs(RQ.mixHunterNear - Math.min((250 - 216) / v, (Math.hypot(250, 240) - 60) / v)) < 1e-9 && RQ.mixHunterFar !== (500 - 216) / v,
    '② 사냥꾼 · 마을 사람이 함께 — 닿음 = 둘 가운데 가장 이른 것(사냥꾼은 216 · 마을 사람은 60 으로 따로 잰다)', JSON.stringify({ far: RQ.mixHunterFar, near: RQ.mixHunterNear }));
}

// ── ③ ~ ⑤ 작은 세계 ──
//   서식 하나(가운데 700,700 · 반지름 400칸 — 사냥꾼 인지 216 보다 훨씬 넓다 · 사슴 · 멧돼지 섞어 몸 120) · 사냥꾼 둘(가운데 · 서남쪽 — `simJob hunter` · `_huntOn` · 일터 · 판 걸음이 `_hunterBrain` 으로 몬다) ·
//   마을 밖 몸 셋(동쪽에서 오가는 몸 · 남쪽 · 서쪽에 선 몸 — 사냥꾼에게서 250 칸 넘게 떨어져 멧돼지를 깨운다) · 보는 사람 0 · 플레이어 0
const FIELD = (pre) => `${pre || ''}
let __clk=0;Date.now=()=>(__clk+=1);   // 셈 시계 — 벽시계 0
const BB=require('./server/beast-body'),Wl=require('./server/wildlife');
let seed=+(process.env.FX_SEED||11);const rng=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const B=BB.create({L_GAMEMAX:100,L_GAMER:0.002,huntTake:()=>0,species:['deer','wild_boar'],scale:5000});
const disk=(v,cx,cy,R,n)=>{const led=new Map();for(let x=-R;x<=R;x++)for(let y=-R;y<=R;y++)if(x*x+y*y<=R*R)led.set((cx+x)+','+(cy+y),0);const ks=[...led.keys()];for(const k of ks)led.set(k,n*5000/ks.length);B.migrate(v,led,1);};
disk('V',700,700,400,120);
const mobs=new Map(),players=new Map(),cm={chunkSize:1024,keyOf:(cx,cy)=>cx+'_'+cy,insertMob:()=>{},removeMob:()=>{},updateMobChunk:()=>{}};
const hits={h:0,o:0};
Wl.init({ZONE_ID:'hanbando',ZONE:{zoneWidth:60000,zoneHeight:60000},TICK_HZ:30,chunkManager:cm,mobs,players,isTerrainBlockedLocal:()=>false,isRockTileLocal:()=>false,
 terrainMod:{getForestMultiplier:(z,x,y)=>((((x/64)|0)+((y/64)|0))&1)?2:1},getActiveChunkKeys:()=>new Set(),isPositionActive:()=>false,spawnCorpse:()=>null,damagePlayer:(p,d)=>{p.hp=Math.max(1,p.hp-d);if(p.simJob==='hunter')hits.h++;else hits.o++;},broadcast:()=>{},
 WORLD:{dayLengthMs:1440000,dayPhaseRatio:0.7,worldEpoch:0},setMobHp:(m,v)=>{m.hp=v;},simVillages:()=>[],legacyVillages:[],rng,huntBudgetOf:()=>Infinity,t1393Put:(p,x,y)=>{p.x=x;p.y=y;},
 t1461Out:(p)=>p._out===1,SPRINT_MULT:2.5});
const hun=(id,cx,cy)=>{const p={pid:id,isNpc:true,simJob:'hunter',_huntOn:1,hp:100,x:cx*32,y:cy*32,_workSite:{x:cx*32,y:cy*32},_huntWk:{cx,cy},vx:0,vy:0};players.set(id,p);return p;};
if(process.env.FX_HUNT==='far')hun('h3',1400,700);else{hun('h1',700,700);hun('h2',640,760);}   // 가까이 = 서식 안 사냥꾼 둘 · 멀리 = 서식 밖 사냥꾼 하나(둘레 216 칸 안 짐승 0 — 마을 밖 몸이 깨운 멧돼지만 판에 남는다)
const out=(id,cx,cy,job)=>{const p={pid:id,isNpc:true,simJob:job,hp:100,x:cx*32,y:cy*32,vx:0,vy:0,_out:1,simVillageId:1};players.set(id,p);return p;};
const o1=out('o1',1000,700,'gatherer'),o2=out('o2',700,1050,'woodcutter'),o3=out('o3',350,700,'gatherer');
//   계측(갈고리가 실렸을 때만)
const H={gapN:0,hGap:0,startInP:0,startInH:0,endInP:0,endInH:0,held:0,minMarg:1e9,catchN:0,hSteps:0,hMiss:0,maxDt:0,badDt:0};
let curGap=null,curAg=null,pend=null,rec=null;
const HELD=(a)=>[a._cm,a._bm,a._tgt,a._bm2,a._dvM,a._carc];
const chk=(s,end)=>{for(const m of s.mobs){if(m.st==='dead'||m.st==='hide'||m.px<-50)continue;for(const a of curAg){if(a.state==='home')continue;const d=Math.hypot(a.px-m.px,a.py-m.py),w=a.state==='work',R=w?216:60;if(d-R<H.minMarg)H.minMarg=d-R;
  if(d<R-1e-9){if(end){w?H.endInH++:H.endInP++;}else{w?H.startInH++:H.startInP++;}}
  if(!end&&w&&HELD(a).includes(m))H.held++;}}};
globalThis.__h64={
 run(all,ms,dt,gap,ag){curGap=gap;curAg=ag;if(gap===2)H.catchN++;if(dt>H.maxDt)H.maxDt=dt;if(dt>8+1e-9)H.badDt++;if(gap===0&&pend&&ms.some((m)=>m.st!=='dead'&&m.st!=='hide'))pend.dense=true;},
 herds(s){if(pend&&pend.hunter&&pend.live){H.hSteps++;if(!pend.dense)H.hMiss++;}pend={hunter:s.agents.some((a)=>a.state==='work'),live:s.mobs.some((m)=>m.st!=='dead'&&m.st!=='hide'),dense:false};},
 pre(s,st){if(curGap===1){H.gapN++;if(curAg.some((a)=>a.state==='work'))H.hGap++;chk(s,false);}},
 post(s,st){if(curGap===1)chk(s,true);curGap=null;curAg=null;},
 fin(){if(pend&&pend.hunter&&pend.live){H.hSteps++;if(!pend.dense)H.hMiss++;}pend=null;}};
let now=7*3600*1000;
const sig=()=>{const a=[];for(const b of B.W.bodies.values())a.push(b.id,b.cx,b.cy,b.hp|0,b.mat);for(const p of players.values())a.push(p.pid,Math.round(p.x),Math.round(p.y),p.hp);return require('crypto').createHash('sha1').update(a.join(',')).digest('hex').slice(0,16);};
const days=[],DAYS=+(process.env.FX_DAYS||2),N=DAYS*1440*30;
for(let i=0;i<N;i++){now+=1000/30;
  if(i%30===0){const mn=i/30;o1.x=(950+((mn/6)%60)*2)*32;   // 동쪽 몸이 서식 동쪽 가장자리를 오간다(950 ~ 1068 칸)
    for(const p of players.values())if(p.hp<60)p.hp=100;   // 요양 귀가 뒤 다시 나온 몸(같은 몸)
    if(mn%240===0)days.push(sig());}
  Wl.tick(now);}
if(globalThis.__h64)__h64.fin();
const st=Wl.t1393Stat(),s34=Wl.t1534Stat();
console.log(JSON.stringify({sig:sig(),days,hitsH:hits.h,hitsO:hits.o,kills:B.W.st.died.hunt,butch:st.butch,wake:st.wake,steps:st.steps,own:st.ownPeak,s34,H,hookN:globalThis.__hookN,oracleN:globalThis.__oracleN,baitN:globalThis.__baitN}));`;
console.log('\n③ 작은 세계 — 사냥꾼 둘 · 마을 밖 몸 셋 · 두 게임날(끔 ↔ 켬)');
const L0 = kid(ON, FIELD()), S1 = kid(SP, FIELD(HOOK)), S2 = kid(SP, FIELD(HOOK));
const sparseOk = (r) => !!(r && !r.err && r.hookN === 4 && r.s34 && r.s34.on && r.s34.hfields > 0 && r.s34.hms0 > 0 && r.s34.hms < r.s34.hms0 && r.H.hGap > 20 && r.H.gapN >= r.H.hGap &&
  r.H.startInP === 0 && r.H.startInH === 0 && r.H.endInP === 0 && r.H.endInH === 0 && r.H.held === 0 && r.H.badDt === 0);
ok(!L0.err && L0.s34 && L0.s34.on === false && L0.s34.sparse === 0 && L0.own > 0 && L0.wake > 0, '③ 끔 — 사냥꾼이 판을 쥔다(몸 표 자리 · 깨움) · 성긴 걸음 0', JSON.stringify({ own: L0.own, wake: L0.wake, kills: L0.kills, hitsH: L0.hitsH, s34: L0.s34, err: L0.err }));
ok(sparseOk(S1), '★③ 켬 — 사냥꾼 판에서 성긴 걸음이 선다(몸-걸음 < 판 분마다였다면) · 간격 걸음마다 시작 · 끝 사람 60 m 안 0 · 사냥꾼 216 m 안 0(놓친 만남 0) · 쥔 몸이 든 걸음 0 · 걸음 ≤ 8분',
  JSON.stringify({ s34: S1.s34, H: S1.H, hookN: S1.hookN, err: S1.err }));
ok(S1 && !S1.err && S1.kills + S1.butch > 0 && S1.own > 0, '③ 켬 — 사냥은 여전히 난다(잡는다 · 수확한다 · 사냥꾼이 판을 쥔다)', JSON.stringify({ kills: [L0.kills, S1.kills], butch: [L0.butch, S1.butch], hitsH: [L0.hitsH, S1.hitsH], own: S1.own }));
ok(S1 && S2 && !S1.err && S1.sig === S2.sig && JSON.stringify(S1.days) === JSON.stringify(S2.days) && JSON.stringify(S1.s34) === JSON.stringify(S2.s34), '③ 결정론 — 같은 시드 같은 답(켬 두 판 지문 · 셈 같음)', `${S1.sig} · ${S2.sig}`);
console.log('\n④ 사냥꾼 셈이 판 분마다 돈다');
const loopOk = (r) => !!(r && !r.err && r.H.hSteps > 1000 && r.H.hMiss === 0);
const SF = kid(Object.assign({ FX_HUNT: 'far' }, SP), FIELD(HOOK));
ok(loopOk(S1) && loopOk(SF), '★④ 사냥꾼과 깬 몸이 든 판 분마다 이 분 촘촘한 산 몸이 든 부름이 있다(블록 사냥꾼 고리가 안 도는 분 0) — 사냥꾼 가까이(깬 몸이 늘 곁에)도 멀리(곁에 0)도', JSON.stringify({ near: { hSteps: S1.H && S1.H.hSteps, hMiss: S1.H && S1.H.hMiss, hforce: S1.s34 && S1.s34.hforce }, far: { hSteps: SF.H && SF.H.hSteps, hMiss: SF.H && SF.H.hMiss, hforce: SF.s34 && SF.s34.hforce }, err: S1.err || SF.err }));
ok(sparseOk(SF) && SF.s34.hforce > 0 && SF.s34.hms < 0.5 * SF.s34.hms0, '★④ 사냥꾼이 먼 판 — 곁에 깬 몸이 0 이라 무리 하나를 당겨 걷는다(`hforce` > 0) · 그래도 놓친 만남 0 · 몸-걸음은 절반 아래', JSON.stringify({ s34: SF.s34, H: SF.H, err: SF.err }));
console.log('\n⑤ 끔 = 이 카드 앞 코드(origin/main 메모리 사본)');
const LO = kid(ON, FIELD(ORACLE));
const offSame = (a, b) => !!(a && b && !a.err && !b.err && b.oracleN === 1 && a.sig === b.sig && JSON.stringify(a.days) === JSON.stringify(b.days) && a.hitsH === b.hitsH && a.hitsO === b.hitsO && a.kills === b.kills && a.butch === b.butch && a.steps === b.steps);
ok(offSame(L0, LO), '★⑤ 끔 지문 = 앞 코드 지문(사냥꾼 판 · 이틀 · 여섯 시간마다 몸 표 · 맞은 수 · 잡은 수 · 걸음 수)', JSON.stringify({ sig: [L0.sig, LO.sig], oracleN: LO.oracleN, kills: [L0.kills, LO.kills], err: LO.err }));

// ── ⑥ 미끼 ──
console.log('\n⑥ 미끼 — 원문 한 곳씩 바꾼 사본(메모리에서만)');
const BA = kid(SP, FIELD(HOOK + BAIT(...BAITS.a)));
ok(BA.baitN === 1 && !BA.err && !sparseOk(BA) && BA.H && BA.H.startInH + BA.H.endInH > 0, '★미끼 ㉠ 바꾼 자리 1곳(사냥꾼을 사람으로 안 세는 사본 — 포착 60 · 쥔 몸 0 없음) → ③ 빨강', JSON.stringify({ baitN: BA.baitN, H: BA.H, err: BA.err }));
const BB2 = kid(ON, FIELD(BAIT(...BAITS.b)));
ok(BB2.baitN === 1 && !BB2.err && !LO.err && LO.oracleN === 1 && !offSame(BB2, LO), '★미끼 ㉡ 바꾼 자리 1곳(끔에서 한 칸이라도 다른 사본 — 종전 걸음의 몸 표 자리 한 칸) → ⑤ 빨강', JSON.stringify({ baitN: BB2.baitN, sig: [BB2.sig, LO.sig], err: BB2.err }));

console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
