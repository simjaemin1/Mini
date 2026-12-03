#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 6
// === scripts/test-t1534-beast-sparse.js — 아무도 안 보는 곳의 짐승은 "닿기까지 걸릴 시간"에 맞춰 걷는다(T1534 · ★재민 판정 95 · T1495 회부 1 · 판정 32) ======
//
// ★이 하네스가 지키는 계약(가짜 존 · 몸 표 · 서버 0 · 날짜 · 벽시계 0):
//   ① 손잡이 `T1534_BEAST_SPARSE` — 끔 기본 · '1' 만 · T1495_LEAN(= T1461 켬) 위에서만 뜻 · 새 굴림 0 · 끌어온 수가 블록 글자와 같다
//      (사람 인지 상한 `_r2>3600` = 60 m · 적분 상한 `dt=Math.min(8,step||1)` · 가장 빠른 걸음 배수 `spr?2.6:1.4` · `isTig?3.2:2.75`) · 존이 `SPRINT_MULT` 를 넘긴다
//   ② 간격 식 — 닿기까지 시간 = (곧은 거리 − 60) ÷ (짐승 가장 빠른 빠르기 + 사람 가장 빠른 빠르기): 60 m 안이면 ≤ 0(판 분마다) · 거리가 늘면 는다 · 사람이 하나 더 가까이 오면 준다 ·
//      입력을 조금 바꾸면 출력이 조금만 바뀐다(연속 — 문턱 · 계단 0) · 싸움 · 노림 · 달아남이면 0 · 사람 없으면 끝없음 · 단위(분)를 바꿔도 같은 답
//   ③ 작은 세계(멧돼지 무리터를 가로지르는 산줄기 · 마을 밖 몸 셋 · 사냥꾼 0 · 보는 사람 0 · 세 게임날) — 성긴 걸음이 실제로 서고(몸-걸음이 준다) ·
//      성긴 걸음마다: 시작 때 60 m 안 짐승 0 · 끝날 때 60 m 안 짐승 0(놓치는 만남 0) · 자리 옮김 ≤ 가장 빠른 빠르기 × 걸음 분 · 산줄기 칸을 지나지 않는다 ·
//      무리는 한 부름에 다 같이(한 마리가 촘촘해지면 무리가 같이) · 마을 밖 몸이 여전히 맞는다(만남이 난다) · 같은 시드 같은 답
//   ④ 보는 사람(켜진 청크)이 있으면 판 분마다 그대로 — 켬 = LEAN(끔) 지문 같음 · 성길 수 있는 판 0
//   ⑤ 플레이어가 성긴 판 안으로 걸어 들어옴(둘째 날부터 켜진 청크) — 그 뒤 성긴 걸음 0 · 밀린 무리를 따라잡는 걸음도 자리 옮김 ≤ 빠르기 × 분(튀지 않는다)
//   ⑥ 늑대 무리(맹수 든 판 = 판 하나가 한 무리) — 성긴 걸음의 배고픔이 건너뛴 분만큼 흐른다(블록 식 그대로 · 칸마다) · 무리가 한 부름에
//   ⑦ 끔 = 종전 고리(T1534 앞 판 걸음 줄 그대로의 신탁 사본)와 지문 같음
//   ⑧ 미끼(이 파일 안 · 여섯 — 원문 한 곳씩 메모리에서만 바꾼다 · 제품 손 0):
//      ㉠ 간격을 수로 박은 사본(늘 8분) → ③ 빨강   ㉡ 닿기 직전에도 성긴 사본(인지 반경을 빼지 않는다 — 만남을 놓친다) → ② · ③ 빨강
//      ㉢ 성긴 걸음이 산을 넘는 사본(지난 칸 문을 안 켠다) → ③ 빨강   ㉣ 건너뛴 시간의 배고픔이 안 흐르는 사본(블록에 1분만 준다) → ⑥ 빨강
//      ㉤ 플레이어가 보는 곳도 성긴 사본 → ④ 빨강   ㉥ 끔에서 한 칸이라도 다른 사본(종전 걸음의 몸 표 자리가 한 칸 다르다) → ⑦ 빨강
// 실행: node scripts/test-t1534-beast-sparse.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); return !!c; };
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const KN = ['T1331_BEAST_BODY', 'T1393_HUNT_CHASE', 'T1195_HUNT_REAL', 'T1432_NPC_DEATH', 'T1461_BEAST_UNSEEN', 'T1495_BEAST_LEAN', 'T1534_BEAST_SPARSE', 'T1416_BEAST_WALL', 'T1416_FIELD_UNIT',
  'NODE_OPTIONS', 'ENABLE_VILLAGES', 'DB_PATH', 'ZONE_ID', 'T1359_HUNT_BODY', 'T1243_FARM_ON', 'T1331_BEAST_SCALE', 'FX_SP', 'FX_VIEW', 'FX_DAYS', 'FX_ORACLE'];
const kid = (env, code) => {
  const e = Object.assign({}, process.env); for (const k of KN) delete e[k]; Object.assign(e, env);
  try { const out = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000 });
    return JSON.parse(out.trim().split('\n').filter((l) => l.startsWith('{')).pop()); }
  catch (er) { return { err: String(er.stderr || er.message).slice(-500) }; }
};
//   글자 사본 — 그 파일을 읽을 때 메모리에서만 needle 을 바꾼다(바꾼 자리 수를 `__baitN` 에) · 제품 파일 손 0
const BAIT = (file, needle, rep) => `{const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(file)});globalThis.__baitN=-1;
__M.prototype._compile=function(c,f){if(f===__F){globalThis.__baitN=c.split(${JSON.stringify(needle)}).length-1;if(globalThis.__baitN===1)c=c.replace(${JSON.stringify(needle)},()=>${JSON.stringify(rep)});}return __c.call(this,c,f);};}`;
const WF = 'server/wildlife.js', ZF = 'server/zone.js';
const BAITS = {
  a: [WF, 'h.g = Math.min(_T1534_DT, _t1534Gap(ms, s.agents));', 'h.g = _T1534_DT;'],
  b: [WF, 'r = (Math.sqrt(dx * dx + dy * dy) - R) / v;', 'r = (Math.sqrt(dx * dx + dy * dy)) / v;'],   // ★[T1564] 닿음 셈이 대리마다 반경을 고르게 바뀌어 자리를 옮겼다(뜻 같음)
  c: [WF, '_t1416Path = _t1416PathW; _t1416Bld = _t1534Hit;', '_t1416Bld = _t1534Hit;'],
  d: [WF, '  _t1393MobStep(B, F, s, dt, dt > 1 + 1e-9);', '  _t1393MobStep(B, F, s, Math.min(dt, 1), dt > 1 + 1e-9);'],
  e: [WF, '  return !_t1416Obs(s, act, on);\n}', '  return true;\n}'],
  f: [WF, "else if (lm.st !== 'hide') { lm._bx = lm.px; lm._by = lm.py; } }\n}", "else if (lm.st !== 'hide') { lm._bx = lm.px + (sp ? 0 : 1); lm._by = lm.py; } }\n}"],
};
//   계측 갈고리(메모리 사본 — 제품 손 0): 무리 한 걸음(`_t1534Run`) · 판 걸음 한 번의 짐승 몫(`_t1393MobStep`) 앞뒤
const HOOK = `{const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(WF)});globalThis.__hookN=0;
const P=[['function _t1534Run(B, F, s, all, ms, dt, te, gap) {','function _t1534Run(B, F, s, all, ms, dt, te, gap) { globalThis.__h34&&globalThis.__h34.run(all, ms, dt, gap, s.agents);'],
['function _t1393MobStep(B, F, s, st, sp) {\\n','function _t1393MobStep(B, F, s, st, sp) {\\n  globalThis.__h34&&globalThis.__h34.pre(s, st, sp);\\n'],
['  if (sp) { _t1416Path = _t1534P0;','  globalThis.__h34&&globalThis.__h34.post(s, st, sp);\\n  if (sp) { _t1416Path = _t1534P0;']];
__M.prototype._compile=function(c,f){if(f===__F){for(const [a,b] of P){if(c.split(a).length===2){c=c.replace(a,()=>b);globalThis.__hookN++;}}}return __c.call(this,c,f);};}`;
//   신탁 — T1534 앞 판 걸음 고리 안 줄(그 뒤 `_t1393MobStep` 으로 묶인 줄 · main d5637022 글자 그대로)로 되돌린 사본
const ORACLE_OLD = `      _t1393Vf(s);
      const _w16 = !!_t1416Path; if (_w16) for (const lm of s.mobs) { lm._t16x = lm.px; lm._t16y = lm.py; }   // ★[T1416 ③] 걸음 앞 자리
      updateMobs(s, st);
      if (_w16) for (const lm of s.mobs) if (lm._t16x !== undefined && lm.st !== 'dead' && lm.st !== 'hide' && lm.px > -50 && lm._t16x > -50 && _t1416Cross(lm._t16x, lm._t16y, lm.px, lm.py)) {   // ★[T1416 ③] 집채를 지난 걸음 — 벽 앞 마지막 빈 칸까지만(시작 칸이면 제자리)
        const lx = _t1416LX + 0.5, ly = _t1416LY + 0.5;
        if ((_t1416LX === Math.floor(lm._t16x) && _t1416LY === Math.floor(lm._t16y)) || _t1416Cross(lm._t16x, lm._t16y, lx, ly)) { lm.px = lm._t16x; lm.py = lm._t16y; } else { lm.px = lx; lm.py = ly; }   // 그 칸 가운데로 가는 길도 모서리를 스치면 제자리
        lm._vx = 0; lm._vy = 0; _t1416St.cross++; }
      for (const lm of s.mobs) if (lm._b != null) { if (lm.st === 'dead') _t1393Dead(B, F, lm); else if (lm.st !== 'hide') { lm._bx = lm.px; lm._by = lm.py; } }
`;
const ORACLE = `{const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(WF)});globalThis.__oracleN=-1;
__M.prototype._compile=function(c,f){if(f===__F){const ls=c.split('\\n');const i=ls.findIndex((l)=>l.startsWith('      if (sp34) _t1534Herds(B, F, s, st,'));globalThis.__oracleN=i<0?0:1;if(i>=0){ls.splice(i,1,${JSON.stringify(ORACLE_OLD.replace(/\n$/, ''))});c=ls.join('\\n');}}return __c.call(this,c,f);};}`;
const ON = { T1331_BEAST_BODY: '1', T1393_HUNT_CHASE: '1', T1195_HUNT_REAL: '1', T1432_NPC_DEATH: '1', T1461_BEAST_UNSEEN: '1', T1495_BEAST_LEAN: '1' };
const SP = Object.assign({}, ON, { T1534_BEAST_SPARSE: '1' });

console.log('\n=== T1534 — 아무도 안 보는 곳의 짐승은 닿기까지 걸릴 시간에 맞춰 걷는다 ===');
// ── ① 손잡이 · 글자 ──
console.log('\n① 손잡이 · 글자');
{
  const w = rd(WF), z = rd(ZF);
  ok(/const T1534 = T1495_LEAN && process\.env\.T1534_BEAST_SPARSE === '1';/.test(w), '① 손잡이 글자 — T1495_LEAN(= T1461 켬) 위 · `1` 만');
  const K = (env) => kid(Object.assign({}, env), `const W=require('./server/wildlife');console.log(JSON.stringify({on:W.T1534,lean:W.T1495_LEAN,s:W.t1534Stat()}));`);
  const k0 = K(ON), k1 = K(SP), k2 = K(Object.assign({}, ON, { T1495_BEAST_LEAN: '', T1534_BEAST_SPARSE: '1' })), k3 = K(Object.assign({}, ON, { T1534_BEAST_SPARSE: 'yes' }));
  ok(k0.on === false && k1.on === true && k2.on === false && k3.on === false && k1.s.on === true && k0.s.on === false,
    '① 끔 기본 · `1` 만 · LEAN 끔이면 켜도 뜻 없음', JSON.stringify({ k0: k0.on, k1: k1.on, k2: k2.on, k3: k3.on, err: k0.err || k1.err }));
  const blk = w.slice(w.indexOf('function updateMobs(s,step){'), w.indexOf('function _hunterBrain('));
  const pin = { r: /if\(_r2>3600\)return;/.test(blk) && /const _T1534_R = 60;/.test(w), dt: /dt=Math\.min\(8,step\|\|1\)/.test(blk) && /const _T1534_DT = 8;/.test(w),
    vm: /D\.spd\*\(spr\?2\.6:1\.4\)/.test(blk) && /\(isTig\?3\.2:2\.75\)/.test(blk) && /const _T1534_VM = \[2\.6, 2\.75, 3\.2\];/.test(w), sep: /MOB_SEP_F=0\.45/.test(w) && /\+ MOB_SEP_F/.test(w),
    zone: /\n  SPRINT_MULT,   \/\/ ★\[T1534\]/.test(z) && /L_WALK \* H\.SPRINT_MULT/.test(w) };
  ok(Object.values(pin).every(Boolean), '① 끌어온 수 = 블록 글자(60 m · 8분 · 2.6 · 2.75 · 3.2 · 분리 0.45) · 사람 = L_WALK × 존 SPRINT_MULT(존이 넘긴다)', JSON.stringify(pin));
  const seg = w.slice(w.indexOf('const T1534 = '), w.indexOf('function _t1534Ok(')) + w.slice(w.indexOf('function _t1534Ok('), w.indexOf('const _t1461St'));
  ok(seg.length > 2000 && !/Math\.random|_rw\(|rng\(/.test(seg), '① 새 굴림 0 — 간격 · 무리 시계 · 한 걸음 도움 함수에 굴림 없음');
  const src = { [WF]: w };
  ok(Object.keys(BAITS).every((k) => src[BAITS[k][0]].split(BAITS[k][1]).length - 1 === 1), '① 미끼 자리 — 원문에 정확히 한 곳씩(여섯)', Object.keys(BAITS).map((k) => k + ':' + (src[BAITS[k][0]].split(BAITS[k][1]).length - 1)).join(' '));
}

// ── ② 간격 식 ──
const REACH = (pre) => `${pre || ''}
const W=require('./server/wildlife');W.init({ZONE_ID:'t',ZONE:{zoneWidth:6400,zoneHeight:6400},TICK_HZ:30,chunkManager:{chunkSize:1024,keyOf:(a,b)=>a+'_'+b},mobs:new Map(),players:new Map(),isTerrainBlockedLocal:()=>false,isRockTileLocal:()=>false,terrainMod:{getForestMultiplier:()=>1},getActiveChunkKeys:()=>new Set(),isPositionActive:()=>false,spawnCorpse:()=>null,damagePlayer:()=>{},broadcast:()=>{},WORLD:{dayLengthMs:1440000,dayPhaseRatio:0.7,worldEpoch:0},setMobHp:()=>{},simVillages:()=>[],legacyVillages:[],rng:Math.random,SPRINT_MULT:2.5});
const ag=(x,y)=>({px:x,py:y,state:'idle'}),mb=(t,x,y,st)=>({type:t,px:x,py:y,st:st||'graze',fcd:0,tgt:null,gid:1});
const R=(t,d,extra)=>W.t1534Reach(mb(t,100+d,100),[ag(100,100)].concat(extra||[]));
const ds=[];for(let d=0;d<=300;d+=0.25)ds.push(d);
const boar=ds.map((d)=>R('🐗',d)),tig=ds.map((d)=>R('🐯',d));
let mono=true,jump=0;for(let i=1;i<ds.length;i++){if(!(boar[i]>boar[i-1]))mono=false;jump=Math.max(jump,Math.abs(boar[i]-boar[i-1]));}
const out={in60:Math.max(R('🐗',0),R('🐗',30),R('🐗',59.99),R('🦌',60)),at60:R('🐗',60),mono,jump,v:W.t1534V('🐗'),
  closer:R('🐗',150,[ag(100+150,140)])<R('🐗',150),fast:tig[600]<boar[600],
  none:W.t1534Reach(mb('🐗',100,100),[])===Infinity,fightG:[W.t1534Gap([mb('🐗',500,500,'charge')],[ag(100,100)]),W.t1534Gap([Object.assign(mb('🦌',500,500),{fcd:3})],[ag(100,100)]),W.t1534Gap([Object.assign(mb('🐺',500,500,'prowl'),{tgt:{}})],[ag(100,100)])],
  calmG:W.t1534Gap([mb('🐗',300,100)],[ag(100,100)]),hide:W.t1534Reach(Object.assign(mb('🐇',-99,-99,'hide'),{_den:{x:130,y:100}}),[ag(100,100)]),
  sec:(W.t1534Reach(mb('🐗',250,100),[ag(100,100)])*60)};
console.log(JSON.stringify(Object.assign(out,{baitN:globalThis.__baitN})));`;
console.log('\n② 간격 식 — 닿기까지 걸릴 시간');
const reachOk = (r) => !!(r && !r.err && r.in60 <= 0 && Math.abs(r.at60) < 1e-12 && r.mono && r.jump <= 0.25 / r.v + 1e-9 && r.closer && r.fast && r.none === true && r.fightG.every((g) => g === 0) && r.calmG > 0);
const RQ = kid({}, REACH());
ok(reachOk(RQ), '★② 60 m 안 ≤ 0(판 분마다) · 60 m 에서 0 · 거리 따라 늘고(단조) 0.25 m 바꾸면 0.25 ÷ 빠르기만 바뀐다(계단 0) · 사람이 더 가까이 오면 준다 · 빠른 종은 짧다 · 사람 0 = 끝없음 · 싸움 · 달아남 · 노림 = 0',
  JSON.stringify({ in60: RQ.in60, at60: RQ.at60, mono: RQ.mono, jump: RQ.jump, v: RQ.v, closer: RQ.closer, fast: RQ.fast, none: RQ.none, fightG: RQ.fightG, calmG: RQ.calmG, err: RQ.err }));
ok(RQ && RQ.hide < 0, '② 굴속 토끼(자리 −99)는 굴 자리(다시 나올 자리 — 사람에게서 30 m)에서 잰다 → 60 m 안 = 판 분마다', JSON.stringify({ hide: RQ.hide }));
ok(RQ && Math.abs(RQ.sec / 60 - (90 / (RQ.v + 5))) < 1e-9, '② 단위 — 분으로 셈한 답 × 60 = 초 · 식 = (150 − 60) ÷ (빠르기 + 사람 5 m/분)', JSON.stringify({ sec: RQ.sec, v: RQ.v }));

// ── ③ ~ ⑦ 작은 세계 ──
//   무리터 V(가운데 500,500) 를 가르는 산줄기(칸 x 499 · 500 — 위아래 다 막힘) · 마을 밖 몸 셋(동쪽에서 오가는 몸 · 남쪽 · 서쪽에 선 몸) · 사냥꾼 0
const FIELD = (pre) => `${pre || ''}
const BB=require('./server/beast-body'),Wl=require('./server/wildlife');
let seed=11;const rng=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
let rolls=0;const rngC=()=>{rolls++;return rng();};
const WOLF=process.env.FX_SP==='wolf';
const B=BB.create({L_GAMEMAX:100,L_GAMER:0.002,huntTake:()=>0,species:WOLF?['wolf']:['wild_boar'],scale:5000});
const disk=(v,cx,cy,area,n)=>{const led=new Map();const R=Math.sqrt(area/Math.PI);for(let x=-40;x<=40;x++)for(let y=-40;y<=40;y++)if(x*x+y*y<=R*R)led.set((cx+x)+','+(cy+y),0);const ks=[...led.keys()];for(const k of ks)led.set(k,n*5000/ks.length);B.migrate(v,led,1);};
disk('V',500,500,2923,58);
const ridge=(cx)=>cx===499||cx===500;
const mobs=new Map(),players=new Map(),cm={chunkSize:1024,keyOf:(cx,cy)=>cx+'_'+cy,insertMob:()=>{},removeMob:()=>{},updateMobChunk:()=>{}};
const VIEWM=process.env.FX_VIEW||'0';let view=VIEWM==='1';const hits=[];
const ACT=new Set();for(let x=8;x<=24;x++)for(let y=8;y<=24;y++)ACT.add(x+'_'+y);
Wl.init({ZONE_ID:'hanbando',ZONE:{zoneWidth:40000,zoneHeight:40000},TICK_HZ:30,chunkManager:cm,mobs,players,isTerrainBlockedLocal:(x,y)=>ridge(Math.floor(x/32)),isRockTileLocal:()=>false,
 terrainMod:{getForestMultiplier:()=>2},getActiveChunkKeys:()=>view?ACT:new Set(),isPositionActive:()=>view,spawnCorpse:()=>null,damagePlayer:(p,d,src)=>{p.hp-=d;hits.push(p.pid+':'+d+':'+src);},broadcast:()=>{},
 WORLD:{dayLengthMs:1440000,dayPhaseRatio:0.7,worldEpoch:0},setMobHp:(m,v)=>{m.hp=v;},simVillages:()=>[],legacyVillages:[],rng:rngC,huntBudgetOf:()=>Infinity,t1393Put:(p,x,y)=>{p.x=x;p.y=y;},
 t1461Out:(p)=>p._out===1,SPRINT_MULT:2.5});
const o1={pid:'o1',isNpc:true,simJob:'gatherer',hp:100,x:540*32,y:500*32,vx:0,vy:0,_out:1,simVillageId:1};players.set('o1',o1);
const o2={pid:'o2',isNpc:true,simJob:'woodcutter',hp:100,x:(WOLF?610:500)*32,y:(WOLF?500:640)*32,vx:0,vy:0,_out:1,simVillageId:1};players.set('o2',o2);
const o3={pid:'o3',isNpc:true,simJob:'gatherer',hp:100,x:380*32,y:500*32,vx:0,vy:0,_out:1,simVillageId:1};players.set('o3',o3);
if(WOLF){o1.x=640*32;o3.x=360*32;}
//   계측(갈고리가 실렸을 때만)
const R60=60,MD={};const H={spN:0,startIn:0,startInC:0,endIn:0,over:0,ratio:0,cross:0,hunN:0,hunBad:0,herdBad:0,runs:0,catchMax:0,spAfterView:0,afterView:0,sumDt:0,maxDt:0};let viewOnAt=-1,mins=0;
const minD=(s,x,y)=>{let d=Infinity;for(const a of (curAg||s.agents))if(a.state!=='home')d=Math.min(d,Math.hypot(a.px-x,a.py-y));return d;};   // 그 판의 사람 대리(판 밖 몸은 짐승이 못 본다 — 촘촘한 판도 같다)
const crosses=(x0,y0,x1,y1)=>{const n=Math.ceil(Math.hypot(x1-x0,y1-y0)*8)+1;const c0=Math.floor(x0),r0=Math.floor(y0);for(let i=1;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;const cx=Math.floor(x),cy=Math.floor(y);if((cx!==c0||cy!==r0)&&ridge(cx))return true;}return false;};
let rec=null,curDt=null,curAg=null,curGap=0;
globalThis.__h34={
 run(all,ms,dt,gap,ag){H.runs++;curDt=dt;curGap=gap;curAg=ag;if(dt>H.maxDt)H.maxDt=dt;const pred=ms.some((m)=>m.st!=='dead'&&(m.type==='🐺'||m.type==='🐯'));const g=new Set(ms.map((m)=>m.gid));for(const m of all)if(m.st!=='dead'&&m.rot!==-1&&!ms.includes(m)&&(pred||g.has(m.gid))&&ms.some((q)=>q.st!=='dead'))H.herdBad++;if(viewOnAt>=0&&dt>H.catchMax)H.catchMax=dt;},
 pre(s,st,sp){if(viewOnAt>=0&&mins>viewOnAt){H.afterView++;if(sp)H.spAfterView++;}rec=[];for(const m of s.mobs){if(m.st==='dead'||m.st==='hide'||m.px<-50)continue;rec.push([m,m.px,m.py,m.hun,m.st]);if(sp&&minD(s,m.px,m.py)<R60){if(curGap===2)H.startInC++;else H.startIn++;}}if(sp){H.spN++;H.sumDt+=st;}},
 post(s,st,sp){if(!rec)return;const T=curDt!=null?curDt:st;for(const [m,x0,y0,h0,s0] of rec){if(m.st==='hide'||m.px<-50)continue;const v=Wl.t1534V(m.type),dsp=Math.hypot(m.px-x0,m.py-y0),r=dsp/(v*Math.max(st,1e-9));
   if(st>=1-1e-9&&r>H.ratio)H.ratio=r;if(st>=1-1e-9&&r>1+1e-9)H.over++;
   if(sp){if(m.st!=='dead'&&curGap!==2&&minD(s,m.px,m.py)<R60)H.endIn++;if(crosses(x0,y0,m.px,m.py))H.cross++;
     if(m.type==='🐺'&&s0!=='feed'&&h0!==undefined){const e=Math.min(1,h0+(s0==='sleep'?0.0008:0.002)*T);H.hunN++;if(Math.abs(m.hun-e)>1e-9)H.hunBad++;}}}rec=null;curDt=null;curAg=null;}};
let now=7*3600*1000;
const sig=()=>{const a=[];for(const b of B.W.bodies.values())a.push(b.id,b.cx,b.cy,b.hp|0,b.mat);for(const p of players.values())a.push(p.pid,Math.round(p.x),Math.round(p.y),p.hp);a.push(rolls);return require('crypto').createHash('sha1').update(a.join(',')).digest('hex').slice(0,16);};
const days=[],DAYS=+(process.env.FX_DAYS||3);
for(let m=0;m<DAYS*1440;m+=6){now+=6000;mins=m;
  if(VIEWM==='late'&&m>=1440&&!view){view=true;viewOnAt=m;}
  const ph=(m/6)%60;o1.x=(WOLF?640:470+ph*2)*32;   // 동쪽 몸이 무리터를 가로질러 오간다(470 ~ 590 칸 — 산줄기 넘어 · 멧돼지 곁)
  for(const o of [o1,o2,o3])if(o.hp<60)o.hp=100;   // 요양 귀가 뒤 다시 나온 몸(같은 몸)
  Wl.tick(now);if(m%240===0)days.push(sig());}
const st=Wl.t1393Stat(),s61=Wl.t1461Stat(),s34=Wl.t1534Stat();
console.log(JSON.stringify({sig:sig(),days,hits:hits.length,hitO:hits.filter(x=>x[0]==='o').length,wake:st.wake,sleep:st.sleep,steps:st.steps,s34,H,hookN:globalThis.__hookN,oracleN:globalThis.__oracleN,baitN:globalThis.__baitN}));`;
console.log('\n③ 작은 세계 — 산줄기가 가르는 멧돼지 무리터 · 마을 밖 몸 셋 · 세 게임날(LEAN ↔ 켬)');
const L0 = kid(ON, FIELD()), S1 = kid(SP, FIELD(HOOK)), S2 = kid(SP, FIELD(HOOK));
const sparseOk = (r) => !!(r && !r.err && r.hookN === 3 && r.s34 && r.s34.on && r.s34.sparse > 50 && r.H.spN > 50 && r.s34.ms < 0.8 * r.s34.ms0 && r.H.startIn === 0 && r.H.endIn === 0 && r.H.over === 0 && r.H.cross === 0 && r.H.herdBad === 0 && r.H.maxDt <= 8 + 1e-9);
ok(!L0.err && L0.hitO > 0 && L0.s34 && L0.s34.on === false && L0.s34.sparse === 0, '③ 끔(LEAN) — 판이 선다 · 마을 밖 몸이 맞는다 · 성긴 걸음 0', JSON.stringify({ hitO: L0.hitO, wake: L0.wake, s34: L0.s34, err: L0.err }));
ok(sparseOk(S1), '★③ 켬 — 성긴 걸음이 선다(몸-걸음 준다) · 성긴 걸음마다 시작 · 끝 60 m 안 짐승 0(놓치는 만남 0) · 자리 옮김 ≤ 빠르기 × 분 · 산줄기 칸 0 · 무리는 한 부름에 · 걸음 ≤ 8분',
  JSON.stringify({ s34: S1.s34, H: S1.H, hookN: S1.hookN, err: S1.err }));
ok(S1 && !S1.err && S1.hitO > 0, '③ 켬 — 마을 밖 몸이 여전히 맞는다(싸움 · 죽음은 그대로 일어난다)', JSON.stringify({ hitO: S1.hitO, L0: L0.hitO }));
ok(S1 && S2 && !S1.err && S1.sig === S2.sig && JSON.stringify(S1.days) === JSON.stringify(S2.days), '③ 결정론 — 같은 시드 같은 답(켬 두 판 지문 같음)', `${S1.sig} · ${S2.sig}`);
console.log('\n④ 보는 사람(켜진 청크)이 있으면 판 분마다');
const LV = kid(Object.assign({ FX_VIEW: '1' }, ON), FIELD()), SV = kid(Object.assign({ FX_VIEW: '1' }, SP), FIELD(HOOK));
const viewOk = (a, b) => !!(a && b && !a.err && !b.err && a.sig === b.sig && JSON.stringify(a.days) === JSON.stringify(b.days) && b.s34.fields === 0 && b.s34.sparse === 0 && b.H.spN === 0);
ok(viewOk(LV, SV), '★④ 켬 + 보는 사람 = LEAN + 보는 사람(지문 같음) · 성길 수 있는 판 0 · 성긴 걸음 0', JSON.stringify({ sig: [LV.sig, SV.sig], s34: SV.s34, err: LV.err || SV.err }));
console.log('\n⑤ 플레이어가 성긴 판 안으로 걸어 들어옴(둘째 날부터 켜진 청크)');
const SL = kid(Object.assign({ FX_VIEW: 'late' }, SP), FIELD(HOOK));
ok(SL && !SL.err && SL.H.afterView > 0 && SL.H.spAfterView === 0 && SL.s34.catch > 0 && SL.H.catchMax <= 8 + 1e-9 && SL.H.over === 0 && SL.H.startIn === 0 && SL.H.endIn === 0,
  '★⑤ 그 순간부터 판 분마다(그 뒤 성긴 걸음 0) · 밀린 무리를 따라잡는 걸음 ≤ 8분 · 자리 옮김 ≤ 빠르기 × 분(튀지 않는다)', JSON.stringify({ H: SL.H, s34: SL.s34, err: SL.err }));
console.log('\n⑥ 늑대 무리 — 맹수 든 판 = 판 하나가 한 무리 · 배고픔이 건너뛴 분만큼 흐른다');
const SW = kid(Object.assign({ FX_SP: 'wolf', FX_DAYS: '2' }, SP), FIELD(HOOK));
const wolfOk = (r) => !!(r && !r.err && r.H.spN > 10 && r.H.hunN > 20 && r.H.hunBad === 0 && r.H.herdBad === 0 && r.H.startIn === 0 && r.H.endIn === 0);
ok(wolfOk(SW), '★⑥ 늑대 성긴 걸음마다 배고픔 = 블록 식(깬 동안 0.002 · 잘 때 0.0008 × 걸음 분) · 무리가 한 부름에 · 60 m 안 0', JSON.stringify({ H: SW.H, s34: SW.s34, err: SW.err }));
console.log('\n⑦ 끔 = 종전 고리(신탁 사본)');
const LO = kid(ON, FIELD(ORACLE));
const offSame = (a, b) => !!(a && b && !a.err && !b.err && b.oracleN === 1 && a.sig === b.sig && JSON.stringify(a.days) === JSON.stringify(b.days) && a.hits === b.hits);
ok(offSame(L0, LO), '★⑦ 끔(LEAN) 지문 = T1534 앞 판 걸음 줄 그대로의 신탁 사본 지문(세 날 · 넉 시간마다 몸 표 · 굴림 수 · 타)', JSON.stringify({ sig: [L0.sig, LO.sig], oracleN: LO.oracleN }));

// ── ⑧ 미끼 ──
console.log('\n⑧ 미끼 — 원문 한 곳씩 바꾼 사본(메모리에서만)');
const BA = kid(SP, FIELD(HOOK + BAIT(...BAITS.a)));
ok(BA.baitN === 1 && !sparseOk(BA), '★미끼 ㉠ 바꾼 자리 1곳(간격을 수로 박은 사본 — 늘 8분) → ③ 빨강', JSON.stringify({ baitN: BA.baitN, H: BA.H, err: BA.err }));
const BBq = kid({}, REACH(BAIT(...BAITS.b))), BBw = kid(SP, FIELD(HOOK + BAIT(...BAITS.b)));
ok(BBq.baitN === 1 && BBw.baitN === 1 && !reachOk(BBq) && !sparseOk(BBw), '★미끼 ㉡ 바꾼 자리 1곳(닿기 직전에도 성긴 사본 — 인지 반경을 안 뺀다) → ② · ③ 빨강', JSON.stringify({ baitN: [BBq.baitN, BBw.baitN], in60: BBq.in60, H: BBw.H, err: BBq.err || BBw.err }));
const BC = kid(SP, FIELD(HOOK + BAIT(...BAITS.c)));
ok(BC.baitN === 1 && !sparseOk(BC) && BC.H && BC.H.cross > 0, '★미끼 ㉢ 바꾼 자리 1곳(성긴 걸음이 산을 넘는 사본) → ③ 산줄기 줄 빨강', JSON.stringify({ baitN: BC.baitN, cross: BC.H && BC.H.cross, err: BC.err }));
const BD = kid(Object.assign({ FX_SP: 'wolf', FX_DAYS: '2' }, SP), FIELD(HOOK + BAIT(...BAITS.d)));
ok(BD.baitN === 1 && !wolfOk(BD) && BD.H && BD.H.hunBad > 0, '★미끼 ㉣ 바꾼 자리 1곳(건너뛴 시간의 배고픔이 안 흐르는 사본) → ⑥ 빨강', JSON.stringify({ baitN: BD.baitN, hunBad: BD.H && BD.H.hunBad, err: BD.err }));
const BE = kid(Object.assign({ FX_VIEW: '1' }, SP), FIELD(HOOK + BAIT(...BAITS.e)));
ok(BE.baitN === 1 && !viewOk(LV, BE), '★미끼 ㉤ 바꾼 자리 1곳(플레이어가 보는 곳도 성긴 사본) → ④ 빨강', JSON.stringify({ baitN: BE.baitN, s34: BE.s34, err: BE.err }));
const BF = kid(ON, FIELD(BAIT(...BAITS.f)));
ok(BF.baitN === 1 && !offSame(BF, LO), '★미끼 ㉥ 바꾼 자리 1곳(끔에서 한 칸이라도 다른 사본 — 종전 걸음의 몸 표 자리 한 칸) → ⑦ 빨강', JSON.stringify({ baitN: BF.baitN, sig: [BF.sig, LO.sig], err: BF.err }));

console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
