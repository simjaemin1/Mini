#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1594-beast-kill.js — [T1594 · ★재민 판정 110 "가" · T1570 회부 3] 짐승은 마을 사람을 죽일 수 있다(손잡이 `T1594_BEAST_KILL` · 끔 기본) ===
//
// 지키는 것(가짜 존 · 사냥판 실물 `wildlife.js` · 멧돼지 열넷 · 사냥꾼 하나 · 영토는 마을 모듈 실물 `t1594Out` · 서버 0 · 몇 초 · 씨 고정):
//   ① 켬 · 다친 몸은 판에 남는다 — 영토 밖에서 한 대 맞고 요양(`rest`)이 돼도 몸이 판에 남아(`_t1594Hurt`) 다음 짐승 돌진에 또 맞는다(끔 = 그 틱에 놓아 한 대에서 끝)
//   ② 켬 · 치사타가 몸에 닿는다 — 대리 HP 가 0 이 된 돌진은 `damagePlayer(몸, 피해)` 로 몸에 건네져 몸 HP 0(= 존의 T1432 죽음 길 문 · 명부 −1 · 주검 · 짐 낙하)
//        ★2026-12-03 발견: 랩 `reapDead` 가 죽은 대리를 `s.agents` 에서 이미 빼서, 판의 정산 줄(`for (const a of ags)`)이 치사타를 못 보고 → 몸 HP 가 30 이하에서 멈췄다(HP 10 의 진짜 바닥)
//   ③ 켬 · 영토 안에 들면 표시를 지우고(`_t1594Hurt` 0 · 센 `cleared`) 판이 안 쥔다 — 달아나 살아남는 판(더는 안 맞는다)
//   ④ 끔 = 종전 — `t1594Stat` 없음 · 다친 몸을 그 틱에 놓는다(한 대 · 표시 0) · `'yes'` 같은 값은 끔
//   ⑤ 연속 — 시작 HP 를 1 씩 올려도 끝 HP 가 `max(0, 시작 − 60)` 줄 위에서 1 씩만 움직인다(계단 0 — 문턱에서 딱 멈추지 않는다)
// ★미끼 둘(이 파일 안 · 바꾼 자리 1곳씩 · 자식이 원문을 메모리에서 비틀어 같은 경로로 싣는다):
//   ⓐ 정산 줄의 T1594 갈래를 지워 종전처럼 놓는 wildlife 사본 → ① 빨강   ⓑ 마을 `t1594Out` 이 늘 거짓인 villages 사본 → ① 빨강(영토 밖인데 판이 놓는다)
// ★날짜 · 벽시계 0(게임분 · 틱 수만).
// 실행: node scripts/test-t1594-beast-kill.js
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); return !!c; };
const sec = (t) => console.log('\n' + t);
const KN = ['T1331_BEAST_BODY', 'T1393_HUNT_CHASE', 'T1195_HUNT_REAL', 'T1331_BEAST_SCALE', 'NODE_OPTIONS', 'ENABLE_VILLAGES', 'T1243_FARM_ON', 'T1432_NPC_DEATH', 'T1594_BEAST_KILL', 'T1461_BEAST_UNSEEN'];
const kid = (env, code) => { const e = Object.assign({}, process.env); for (const k of KN) delete e[k]; Object.assign(e, env);
  const out = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 64 << 20 });
  return JSON.parse(out.trim().split('\n').filter((l) => l.startsWith('{')).pop()); };
//   글자 사본 하나 — 그 파일을 읽을 때 메모리에서만 needle 을 바꾼다(바꾼 자리 수를 `__baitN` 에) · 제품 파일 손 0
const BAIT = (file, needle, rep) => `const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(file)});globalThis.__baitN=-1;
__M.prototype._compile=function(c,f){if(f===__F){globalThis.__baitN=c.split(${JSON.stringify(needle)}).length-1;if(globalThis.__baitN===1)c=c.replace(${JSON.stringify(needle)},${JSON.stringify(rep)});}return __c.call(this,c,f);};`;
// 미끼 글자(바꾼 자리 1곳씩)
const NA = "if (T1594 && a.rest && !a._dead";
const NA_REP = "if (false && a.rest && !a._dead";
const NB = "p._t1594Cx = cx; p._t1594Cy = cy; p._t1594O = o;\n  return o;";
const NB_REP = "p._t1594Cx = cx; p._t1594Cy = cy; p._t1594O = false;\n  return false;";
const BASE = { T1331_BEAST_BODY: '1', T1393_HUNT_CHASE: '1', T1195_HUNT_REAL: '1', T1432_NPC_DEATH: '1' };
const ON = Object.assign({}, BASE, { T1594_BEAST_KILL: '1' });

// 사냥판 가짜 존 — 멧돼지 열넷(한 칸 둘레 · 몸 표) · 사냥꾼 하나(마을 7 · 영토는 (900..960, 900..960) 칸 — 일터와 멀다) · 호스트 `damagePlayer` 가 몸 HP 를 깎고 0 이면 몸을 뺀다
//   o.hp = 시작 HP · o.home = 첫 피해 뒤 몇 틱에 영토로 들어가나(-1 = 안 든다) · o.ticks = 틱(1틱 = 1게임분)
const FIELD = (pre, o) => `${pre || ''}
const BB=require('./server/beast-body'),Wl=require('./server/wildlife'),V=require('./server/villages'),S=V.__p3Bind({}).state;
let seed=1;const rng=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const B=BB.create({L_GAMEMAX:100,L_GAMER:0.002,huntTake:()=>0,species:['wild_boar'],scale:5000});
const led=new Map();for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)led.set((500+x)+','+(500+y),14*5000/9);B.migrate('V',led,1);
const terr=new Set();for(let x=900;x<=960;x++)for(let y=900;y<=960;y++)terr.add(x+','+y);S.byDbId=new Map([[7,{_terrSet:terr}]]);
const mobs=new Map(),players=new Map(),cm={chunkSize:1024,keyOf:(cx,cy)=>cx+'_'+cy,insertMob:()=>{},removeMob:()=>{},updateMobChunk:()=>{}};
const log={hits:[],died:0};let now=7*3600*1000;
Wl.init({ZONE_ID:'hanbando',ZONE:{zoneWidth:40000,zoneHeight:40000},TICK_HZ:30,chunkManager:cm,mobs,players,isTerrainBlockedLocal:()=>false,isRockTileLocal:()=>false,
 terrainMod:{getForestMultiplier:()=>2},getActiveChunkKeys:()=>new Set(),isPositionActive:()=>true,spawnCorpse:()=>null,
 damagePlayer:(p,d,src)=>{log.hits.push([Math.round(p.hp),Math.round(d)]);p.hp-=d;if(p.hp<=0){p.hp=0;log.died=1;players.delete(p.pid);}},
 broadcast:()=>{},WORLD:{dayLengthMs:1440000,dayPhaseRatio:0.7,worldEpoch:0},setMobHp:(m,v)=>{m.hp=v;},simVillages:()=>[],legacyVillages:[],rng,huntBudgetOf:()=>Infinity,t1393Put:(p,x,y)=>{p.x=x;p.y=y;},
 t1594Out:(p)=>V.t1594Out(p)});
let b0=null;for(const b of B.W.bodies.values()){b0=b;break;}
const h={pid:'h1',isNpc:true,simJob:'hunter',simVillageId:7,_huntOn:1,hp:${o.hp},x:(b0.cx+3)*32,y:b0.cy*32,_workSite:{x:b0.cx*32,y:b0.cy*32},_huntWk:{cx:b0.cx,cy:b0.cy},vx:0,vy:0};players.set('h1',h);
let hurtAt=-1;
for(let i=0;i<${o.ticks};i++){now+=1000;Wl.tick(now);
  if(hurtAt<0&&log.hits.length>0){hurtAt=i;h._huntOn=${o.noRest ? 1 : 0};}   // 생활층 흉내 — 맞으면 요양(일 0)
  if(${o.home}>=0&&hurtAt>=0&&i===hurtAt+${o.home}){h.x=930*32;h.y=930*32;}   // 영토 안으로(귀가 끝)
  if(log.died)break;}
const st=Wl.t1594Stat?Wl.t1594Stat():null;
console.log(JSON.stringify({hits:log.hits,died:log.died,hp:Math.round(h.hp),hurt:h._t1594Hurt||0,st,hasStat:typeof Wl.t1594Stat,baitN:globalThis.__baitN}));`;
const run = (env, o, pre) => { try { return kid(env, FIELD(pre, Object.assign({ ticks: 600, home: -1 }, o))); } catch (e) { return { err: String(e).slice(0, 300) }; } };

sec('A 원문 — 손잡이 · 미끼 자리');
{
  const w = fs.readFileSync(path.join(ROOT, 'server', 'wildlife.js'), 'utf8'), v = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
  ok(/const T1594 = T1393 && process\.env\.T1432_NPC_DEATH === '1' && process\.env\.T1594_BEAST_KILL === '1';/.test(w), '손잡이 `T1594_BEAST_KILL` — `1` 만 켬 · 사냥판(T1393) + `T1432_NPC_DEATH` 안');
  ok(!/Math\.random|0\.\d+\s*\*\s*dt/.test(w.slice(w.indexOf('const T1594 ='), w.indexOf('const _t1594St'))), '새 확률 식 0 — 멈춤 하나를 걷을 뿐');
  ok(w.split(NA).length - 1 === 1, '미끼 ⓐ 자리 — 원문에 정확히 한 곳', 'wildlife.js');
  ok(v.split(NB).length - 1 === 1, '미끼 ⓑ 자리 — 원문에 정확히 한 곳', 'villages.js');
}

sec('B 켬 — 다친 몸이 판에 남아 또 맞는다 · 치사타가 몸에 닿는다 · 영토 안은 산다');
const A = run(ON, { hp: 61 }), O = run(BASE, { hp: 61 });
const stayOk = (r) => !r.err && r.hits.length === 2 && r.hp === 1 && r.hurt === 1 && r.st && r.st.kept === 1;
ok(stayOk(A), '★① 켬 — 영토 밖에서 한 대(61 → 31) 맞아 요양이 돼도 몸이 판에 남아 둘째 대(31 → 1)를 또 맞는다 · `_t1594Hurt` 1 · 센 `kept` 1', JSON.stringify({ hits: A.hits, hp: A.hp, hurt: A.hurt, st: A.st, err: A.err }));
const L = run(ON, { hp: 30, noRest: 1 }), L2 = run(ON, { hp: 59 });
const lethalOk = (r) => !r.err && r.died === 1 && r.hp === 0 && r.hits.length >= 1 && r.hits[r.hits.length - 1][0] <= r.hits[r.hits.length - 1][1];
ok(lethalOk(L), '★② 켬 · 치사타 — 몸 HP 30 에 돌진 30 이 닿으면 `damagePlayer` 가 불려 몸 HP 0 · 몸이 존 표에서 빠진다(= T1432 죽음 길의 문)', JSON.stringify({ hits: L.hits, hp: L.hp, died: L.died, err: L.err }));
ok(lethalOk(L2), '★② 켬 · 두 대째 죽음 — 시작 59: 한 대(→ 29) 뒤 요양에서도 판에 남아 둘째 대에 쓰러진다', JSON.stringify({ hits: L2.hits, hp: L2.hp, died: L2.died, err: L2.err }));
const H = run(ON, { hp: 61, home: 0, ticks: 600 });
ok(!H.err && H.hits.length === 1 && H.hp === 31 && H.hurt === 0 && H.st && H.st.cleared >= 1 && H.died === 0, '★③ 켬 · 첫 대 뒤 영토 안에 들면 표시를 지우고(`_t1594Hurt` 0 · `cleared` ≥ 1) 600게임분 더는 안 맞는다(살아남는 판)', JSON.stringify({ hits: H.hits, hp: H.hp, hurt: H.hurt, st: H.st, err: H.err }));

sec('C 끔 = 종전');
ok(!O.err && O.hits.length === 1 && O.hp === 31 && O.hurt === 0 && O.hasStat === 'undefined', '★④ 끔 — 다친 몸을 그 틱에 놓는다(한 대에서 끝 · 표시 0 · `t1594Stat` 없음)', JSON.stringify({ hits: O.hits, hp: O.hp, hurt: O.hurt, hasStat: O.hasStat, err: O.err }));
const Y = run(Object.assign({}, BASE, { T1594_BEAST_KILL: 'yes' }), { hp: 61 });
ok(!Y.err && Y.hasStat === 'undefined' && Y.hits.length === 1, '④ `T1594_BEAST_KILL=yes` 는 끔(`1` 만 켬)', JSON.stringify({ hits: Y.hits, hasStat: Y.hasStat, err: Y.err }));

sec('D 연속 — 시작 HP 를 1 씩 올리면 끝 HP 도 1 씩');
{
  const hs = [57, 58, 59, 60, 61, 62, 63, 64], ends = hs.map((x) => { const r = run(ON, { hp: x }); return r.err ? NaN : r.hp; });
  const want = hs.map((x) => Math.max(0, x - 60));
  const steps = ends.slice(1).map((e, i) => e - ends[i]);
  ok(ends.every((e, i) => e === want[i]) && steps.every((s) => s >= 0 && s <= 1), '★⑤ 끝 HP = max(0, 시작 − 60) — 문턱(30 · 60)에서 계단 0 · 한 걸음 0 또는 1', JSON.stringify({ hs, ends, steps }));
}

sec('E 미끼 둘 — 바꾼 자리 1곳씩(파일 안)');
{
  const BA = run(ON, { hp: 61 }, BAIT('server/wildlife.js', NA, NA_REP));
  ok(BA.baitN === 1 && !BA.err && !stayOk(BA), '⑥ 미끼 ⓐ — 바꾼 자리 1곳(정산 줄의 T1594 갈래를 지움)인 wildlife 사본은 ① 줄이 빨강(몸을 그 틱에 놓는다)', JSON.stringify({ baitN: BA.baitN, hits: BA.hits, hp: BA.hp, err: BA.err }));
  const BB2 = run(ON, { hp: 61 }, BAIT('server/villages.js', NB, NB_REP));
  ok(BB2.baitN === 1 && !BB2.err && !stayOk(BB2), '⑥ 미끼 ⓑ — 바꾼 자리 1곳(`t1594Out` 이 늘 거짓)인 villages 사본은 ① 줄이 빨강(영토 밖인데 표시를 지운다)', JSON.stringify({ baitN: BB2.baitN, hits: BB2.hits, hp: BB2.hp, st: BB2.st, err: BB2.err }));
}
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);

