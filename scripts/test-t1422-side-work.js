#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// @bait 11   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1422-side-work.js — 남는 시간에 하는 일: 쉬러 가기 전 문 하나(T1422) =====================================
//
// 지키는 것(서버 0 · 몇 초 · 운영 문 그대로 부른다):
//   ① 손잡이 `T1422_SIDE_WORK` — 끔 기본 · `1` = 넷(build · terr · food · wood) · 쉼표 목록 = 그 일만 · 엉뚱한 값 = 끔 · econ 도 같은 env 한 칸
//   ② 할 일이 없으면 종전처럼 쉰다(문이 거짓 · 몸 손 0) · 짓다 만 집터가 있으면 그 집 짓기(반일 징발과 같은 일감) · 그 일을 끈 목록이면 집터가 있어도 쉰다 · 끔 = 늘 거짓
//   ③ "필요시" — (그 일의 현장 — 나무 · 채집 종이 생활권에 있을 때) 곳간 식량이 사람 × 다음 거둠까지 날(`t1374NeedDays`)보다 넉넉하면 채집에 안 나선다 · 모자라면 채집 · 나무 잉여 ≤ 0 이면 나무(값이 큰 쪽)
//   ④ 장부 — 남는 시간 몫(econ `_t1422Side`)은 곳간에 그 품목으로 든다 · 직업 수 · 여유노동(`_idleFrac`) · 부양력 잠재(`_prodKema`)는 그대로 · 몫 0.5 = 몫 1 의 절반 · 그날 남는 시간 산출(`_t1422SP`)을 실현 배분 접기가 뺀다(글자)
//   ⑤ 몸-ms → 사람-날 — 낮 하나(하루 ms × 낮 몫)를 일한 몸 = 1 사람-날 · econ 틱 앞에 한 번 넘기고 비운다
//   ⑥ 밤 · 요양 · 끼니 문이 먼저다 — `npcLifeTick` 안 문을 부르는 첫 자리가 취침 · 요양 · 아침 끼니 줄보다 뒤(잠 안 자고 일하는 몸 0)
//   ⑦ 미끼(이 파일 안 · 넷) — ⓐ 식량 필요 문 → 늘 참 → ③ 빨강 · ⓑ 잠재 가드 → 늘 참 → ④ 빨강(여유노동이 바뀐다) · ⓒ 몫 곱 뺌 → ④ 빨강 · ⓓ 사람-날 나눗셈 뺌 → ⑤ 빨강
//   날짜 · 벽시계를 쓰지 않는다.
'use strict';
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); return !!c; };
console.log('\n=== T1422 — 남는 시간에 하는 일(쉬러 가기 전 문 하나) ===');
const KN = ['NORES', 'T2154_SIDE_SITES', 'T1226_JOB_FLEX', 'T1422_SIDE_WORK', 'NODE_OPTIONS', 'ENABLE_VILLAGES', 'T400_BUILD_ACT', 'T1243_FARM_ON'];
const kid = (env, code) => { const e = Object.assign({}, process.env); for (const k of KN) delete e[k]; Object.assign(e, { ENABLE_VILLAGES: '0', T2216_RING_FAR: '16', T2154_SIDE_SITES: '0' }, env);   // ★[T2226] 숲 고리 폭 · 곁일 현장은 종전(16 · 끔)으로 못 박음 — 켜는 팔은 '1' 을 적어 둠(켬 기본 80 · ⑨ N4 '고리 ±16 밖' 픽스처)
  const out = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 16 << 20 });
  return JSON.parse(out.trim().split('\n').filter((l) => l.startsWith('{')).pop()); };
const BAIT = (file, needle, rep) => `const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(file)});globalThis.__baitN=-1;
__M.prototype._compile=function(c,f){if(f===__F){globalThis.__baitN=c.split(${JSON.stringify(needle)}).length-1;if(globalThis.__baitN===1)c=c.replace(${JSON.stringify(needle)},${JSON.stringify(rep)});}return __c.call(this,c,f);};`;
// ── ① 손잡이 ──
const KC = `const V=require('./server/villages'),E=require('./sim/economy-sim');console.log(JSON.stringify({v:V.T1422_SIDE_WORK,k:V._t1422Probe.kinds(),e:E.T1422_SIDE_WORK}));`;
let K0 = {}, K1 = {}, K2 = {}, K3 = {}, KU = {};
try { KU = kid({}, KC); K0 = kid({ T1422_SIDE_WORK: '0' }, KC);   // ★[T2119] 켬 기본 — 끔 팔은 `0` · 미설정 팔(KU) = 켬
  K1 = kid({ T1422_SIDE_WORK: '1' }, KC); K2 = kid({ T1422_SIDE_WORK: 'build,wood' }, KC); K3 = kid({ T1422_SIDE_WORK: 'yes' }, KC); } catch (e) { K0 = { err: String(e).slice(0, 200) }; }
ok(K0.v === false && K0.e === false && K0.k.length === 0 && KU.v === true && KU.e === true && KU.k.join() === 'build,terr,food,wood' && K1.v === true && K1.k.join() === 'build,terr,food,wood' && K1.e === true && K2.k.join() === 'build,wood' && K3.v === false,
  '① 손잡이 — 켬 기본(T2119 · 미설정 = 넷) · `0` = 끔 · `1` = 넷 · 쉼표 목록 · 엉뚱한 값 = 끔 · econ 같은 env', JSON.stringify({ KU, K0, K1, K2, K3 }));
// ── ② ③ 문 ──
//   마을 = econ 정본 마을(`createVillage`) + 생활층 칸 최소(집터 · 개간 크루 · 밭 셋) · 몸 = 집 앞 좌표 · 오늘 생활 날 `_hd`
const SIDE = (pre, setup) => `${pre || ''}const V=require('./server/villages'),E=require('./sim/economy-sim');const FK=require('./server/chunk').forageKinds();const RES=process.env.NORES?[]:[{type:'tree',x:120,y:120,id:'r1'}].concat(FK.map((t,i)=>({type:t,x:130+i,y:130,id:'f'+i})));
const P=V.__p3Bind({dayMs:250,epoch:0,deps:{dayPhaseRatio:0.7,qtResources:()=>({queryCircle:()=>RES})}});
const e=E.createVillage({initialPop:8,name:'s',wood:0.6});for(let d=1;d<=3;d++)E.tickVillage(e,d);
const vil={econ:e,ccx:3,ccy:3,_terrSet:new Set(),_farmSet:new Set(),_claim:new Set(),_clearCrew:0,_buildCrew:0,_site:null,_psite:null};const npc={pid:'p1',x:100,y:100,npcHomeX:100,npcHomeY:100,_hd:7};
${setup}
const r=V._t1422Probe.side(vil,npc,1000,'quota');console.log(JSON.stringify({r,task:npc._lifeTask?npc._lifeTask.k:null,j:npc._t1422J?npc._t1422J.j:null,tfe:E.totalFoodEquivalent(e),need:e.npcs.length*E.t1374NeedDays(e,3),spare:E.woodSpare(e),baitN:globalThis.__baitN}));`;
const PLENTY = `e.storage.food=1e5;e.storage.wood=1e5;`, HUNGRY = `for(const r in e.storage)if(E.totalFoodEquivalent(e)>0)e.storage[r]=0;e.storage.wood=1e5;`, NOWOOD = `e.storage.food=1e5;e.storage.wood=0;`;
let S0 = {}, S1 = {}, S2 = {}, S3 = {}, F1 = {}, F2 = {}, F3 = {}, W1 = {};
try {
  S0 = kid({ T400_BUILD_ACT: '0', T1422_SIDE_WORK: '1' }, SIDE('', PLENTY));
  S1 = kid({ T400_BUILD_ACT: '0', T1422_SIDE_WORK: '1' }, SIDE('', PLENTY + 'vil._site={cx:5,cy:5};'));
  S2 = kid({ T400_BUILD_ACT: '0', T1422_SIDE_WORK: 'wood' }, SIDE('', PLENTY + 'vil._site={cx:5,cy:5};'));
  S3 = kid({ T400_BUILD_ACT: '0', T1422_SIDE_WORK: '0' }, SIDE('', HUNGRY + 'vil._site={cx:5,cy:5};'));
  F1 = kid({ T1422_SIDE_WORK: 'food' }, SIDE('', PLENTY));
  F2 = kid({ T1422_SIDE_WORK: 'food' }, SIDE('', HUNGRY));
  F3 = kid({ T1422_SIDE_WORK: 'food', NORES: '1' }, SIDE('', HUNGRY));
  W1 = kid({ T1422_SIDE_WORK: 'wood' }, SIDE('', NOWOOD));
} catch (e) { S0 = { err: String(e).slice(0, 300) }; }
ok(S0.r === false && S0.task === null && S0.j === null && S1.r === true && S1.task === 'build' && S2.r === false && S3.r === false,
  '② 할 일 없으면 쉰다 · 집터가 있으면 집 짓기 · 그 일을 끈 목록이면 쉰다 · 끔 = 늘 거짓', JSON.stringify({ S0: [S0.r, S0.task], S1: [S1.r, S1.task], S2: S2.r, S3: S3.r, err: S0.err }));
const fOk = (a, b) => a.r === false && a.tfe >= a.need && b.r === true && b.j === 'forager' && b.tfe < b.need;
ok(fOk(F1, F2) && F3.r === false && W1.r === true && W1.j === 'lumberjack' && W1.spare <= 0,
  '③ 필요시 — 곳간 식량 ≥ 사람 × 다음 거둠까지 날이면 채집에 안 나선다 · 모자라면 채집 · 현장이 없으면 안 나선다 · 나무 잉여 ≤ 0 이면 나무', JSON.stringify({ F1: [F1.r, F1.tfe, F1.need], F2: [F2.r, F2.j, F2.tfe], F3: F3.r, W1: [W1.r, W1.j, W1.spare] }));
// ── ④ 장부 ──
const LEDGER = (pre) => `${pre || ''}const E=require('./sim/economy-sim');
const run=(side)=>{const v=E.createVillage({initialPop:12,name:'s',wood:0.6});for(let d=1;d<=5;d++)E.tickVillage(v,d);if(side)v._t1422Side=side;E.tickVillage(v,6);return {w:v.storage.wood,fr:v.storage.fruit||0,idle:v._idleFrac,pk:v._prodKema,pot:JSON.stringify(v._t1226Pot||null),c:JSON.stringify(v.counts),sp:v._t1422SP||null};};
const a=run(null),b=run({lumberjack:1}),h=run({lumberjack:0.5}),f=run({forager:1});console.log(JSON.stringify({a,b,h,f,baitN:globalThis.__baitN}));`;
const ES = fs.readFileSync(path.join(ROOT, 'sim', 'economy-sim.js'), 'utf8');
const ledOk = (L) => L.a && L.b && (L.b.w - L.a.w) > 0 && L.b.c === L.a.c && L.b.idle === L.a.idle && L.f.idle === L.a.idle && L.f.pk === L.a.pk && L.b.pk === L.a.pk && L.a.pot !== 'null' && L.f.pot === L.a.pot && L.b.pot === L.a.pot && (L.f.fr - L.a.fr) > 0
  && Math.abs((L.h.w - L.a.w) / (L.b.w - L.a.w) - 0.5) < 1e-6 && L.b.sp && L.b.sp.wood > 0;
let L0 = {}; try { L0 = kid({ T1422_SIDE_WORK: '1', T1226_JOB_FLEX: '1' }, LEDGER()); } catch (e) { L0 = { err: String(e).slice(0, 300) }; }
ok(ledOk(L0) && /const x = _sp && _sp\[r\] \? Math\.max\(0, \(dp\[r\] \|\| 0\) - _sp\[r\]\) : \(dp\[r\] \|\| 0\);/.test(ES),
  '④ 장부 — 남는 시간 몫은 그 품목으로 곳간에(나무 · 열매) · 직업 수 · 여유노동 · 잠재 산출(`dailyProductionPotential` — prodK · 직업 값 밑변) 그대로 · 몫 0.5 = 절반 · 실현 배분 접기는 뺀다(글자)',
  JSON.stringify({ dw: L0.b && +(L0.b.w - L0.a.w).toFixed(4), half: L0.h && +((L0.h.w - L0.a.w) / (L0.b.w - L0.a.w)).toFixed(4), idle: L0.a && [L0.a.idle, L0.b.idle, L0.f.idle], pk: L0.a && [L0.a.pk, L0.f.pk], err: L0.err }));
// ── ⑤ 몸-ms → 사람-날 ──
const HANDS = (pre) => `${pre || ''}const V=require('./server/villages'),E=require('./sim/economy-sim');V.__p3Bind({dayMs:250,epoch:0,deps:{dayPhaseRatio:0.7}});
const e={npcs:[]};const vil={econ:e,_t1422Ms:{forager:250*0.7*2,lumberjack:250*0.7*0.5}};V._t1422Probe.handsIn(vil);const a=JSON.stringify(e._t1422Side||null);V._t1422Probe.handsIn(vil);
console.log(JSON.stringify({a:JSON.parse(a),left:vil._t1422Ms,baitN:globalThis.__baitN}));`;
let H0 = {}; try { H0 = kid({ T1422_SIDE_WORK: '1' }, HANDS()); } catch (e) { H0 = { err: String(e).slice(0, 300) }; }
const hOk = (r) => r.a && Math.abs(r.a.forager - 2) < 1e-9 && Math.abs(r.a.lumberjack - 0.5) < 1e-9 && r.left === null;
ok(hOk(H0), '⑤ 몸-ms → 사람-날 — 낮 둘 = 2 · 낮 반 = 0.5 · 넘기고 비운다', JSON.stringify(H0));
// ── ⑥ 밤 · 요양 · 끼니 문이 먼저 ──
const VS = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
const body = VS.slice(VS.indexOf('function npcLifeTick(npc, now) {'), VS.indexOf('function npcLifeTick(npc, now) {') + 60000);
const iSide = body.indexOf('_t1422Side(vil'), iNight = body.indexOf("_lifeGoHome(npc, '취침'); return true;"), iRest = body.indexOf("_lifeGoHome(npc, '요양'); return true;"), iMeal = body.indexOf('_t1197BodyMeal(vil, npc, 0, now)');
ok(iSide > 0 && iNight > 0 && iRest > 0 && iMeal > 0 && iSide > iNight && iSide > iRest && iSide > iMeal,
  '⑥ 밤 · 요양 · 아침 끼니 문이 먼저 — 남는 시간 문은 그 뒤(잠 안 자고 일하는 몸 0)', JSON.stringify({ iSide, iNight, iRest, iMeal }));
// ── ⑦ 미끼 ──
let Ba = {}, Ba2 = {}; try { const pre = BAIT('server/villages.js', "E.totalFoodEquivalent(e) < N * E.t1374NeedDays(e, (e._world && e._world.day) | 0)", 'true'); Ba = kid({ T1422_SIDE_WORK: 'food' }, SIDE(pre, PLENTY)); Ba2 = kid({ T1422_SIDE_WORK: 'food' }, SIDE(pre, HUNGRY)); } catch (e) { Ba = { err: String(e).slice(0, 200) }; }
ok(Ba.baitN === 1 && !Ba.err && !fOk(Ba, Ba2), '⑦ 미끼 ⓐ — 바꾼 자리 1곳(식량 필요 문 → 늘 참)인 villages 사본은 ③ 빨강', JSON.stringify({ r: Ba.r, j: Ba.j, baitN: Ba.baitN }));
let Bb = {}; try { Bb = kid({ T1422_SIDE_WORK: '1', T1226_JOB_FLEX: '1' }, LEDGER(BAIT('sim/economy-sim.js', '      if (!npc._t1422F) {   // ★[T1422]', '      if (true) {   // ★[T1422]'))); } catch (e) { Bb = { err: String(e).slice(0, 200) }; }
ok(Bb.baitN === 1 && !Bb.err && !ledOk(Bb), '⑦ 미끼 ⓑ — 바꾼 자리 1곳(잠재 · 여유노동 가드 → 늘 참)인 econ 사본은 ④ 빨강', JSON.stringify({ baitN: Bb.baitN, pot: Bb.a && [Bb.a.pot === Bb.f.pot] }));
let Bc = {}; try { Bc = kid({ T1422_SIDE_WORK: '1', T1226_JOB_FLEX: '1' }, LEDGER(BAIT('sim/economy-sim.js', '    if (npc._t1422F) baseAmt *= npc._t1422F;', ''))); } catch (e) { Bc = { err: String(e).slice(0, 200) }; }
ok(Bc.baitN === 1 && !Bc.err && !ledOk(Bc), '⑦ 미끼 ⓒ — 바꾼 자리 1곳(남는 시간 몫 곱 뺌)인 econ 사본은 ④ 빨강', JSON.stringify({ baitN: Bc.baitN, half: Bc.h && Bc.b && +((Bc.h.w - Bc.a.w) / (Bc.b.w - Bc.a.w)).toFixed(4) }));
let Bd = {}; try { Bd = kid({ T1422_SIDE_WORK: '1' }, HANDS(BAIT('server/villages.js', 'const pd = M[j] / dl;', 'const pd = M[j];'))); } catch (e) { Bd = { err: String(e).slice(0, 200) }; }
ok(Bd.baitN === 1 && !Bd.err && !hOk(Bd), '⑦ 미끼 ⓓ — 바꾼 자리 1곳(사람-날 나눗셈 뺌)인 villages 사본은 ⑤ 빨강', JSON.stringify(Bd));
// ── ⑧ ★[T2130] 곁일 개간은 묵은 밭 칸(`_farmSet` 안 · `_crop` 없음)이 있으면 안 고른다 ──
//   픽스처(바꾼 자리 둘 · 세계 대신): 개간 수요 문 → 참 · 개간 자리(`_lifeFrontier`) → 칸 하나. 미끼는 그 위에 한 자리 더(묵은 칸 문 → 늘 거짓).
const FIX = (extra) => { const R = [["(T1294_LIFE_MEMO ? _t1294NeedClear(vil, now) : _lifeNeedClear(vil)) && !_t2130Fallow(vil, now)", 'true && !_t2130Fallow(vil, now)'], ['// ⓑ 개간(농부 개간 줄과 같은 일감)\n    const fr = _lifeFrontier(vil);', "// ⓑ 개간(농부 개간 줄과 같은 일감)\n    const fr = [{ cx: 9, cy: 9, f: '밭' }];"]].concat(extra || []);
  return `const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),'server/villages.js');globalThis.__baitN=[];
__M.prototype._compile=function(c,f){if(f===__F){for(const [n,r] of ${JSON.stringify(R)}){const k=c.split(n).length-1;globalThis.__baitN.push(k);if(k===1)c=c.replace(n,r);}}return __c.call(this,c,f);};`; };
const PLANTED = HUNGRY + "vil._farmSet.add('1,1');vil._farmSet.add('1,2');vil._crop=new Map([['1,1',{c:'rice',p:1}],['1,2',{c:'rice',p:1}]]);";
const FALLOW = HUNGRY + "vil._farmSet.add('1,1');vil._farmSet.add('1,2');vil._crop=new Map([['1,1',{c:'rice',p:1}]]);";
let G1 = {}, G2 = {}, G3 = {};
try { G1 = kid({ T1422_SIDE_WORK: 'terr' }, SIDE(FIX(), PLANTED)); G2 = kid({ T1422_SIDE_WORK: 'terr' }, SIDE(FIX(), FALLOW)); G3 = kid({ T1422_SIDE_WORK: 'terr' }, SIDE(FIX([['!_t2130Fallow(vil, now)', 'true']]), FALLOW)); } catch (e) { G1 = { err: String(e.stderr || e).split("\n").slice(0,8).join(" | ").slice(0,600) }; }
const gOk = (a, b) => a.r === true && a.task === 'clear' && b.r === false && b.task === null;
ok(!G1.err && String(G1.baitN) === '1,1' && gOk(G1, G2), '⑧ ★[T2130] 묵은 밭 칸 0 + 먹을 것 모자람 = 곁일 개간을 고른다 · 묵은 칸 하나라도 있으면 안 고른다(쉼)', JSON.stringify({ G1: [G1.r, G1.task], G2: [G2.r, G2.task], fix: G1.baitN, err: G1.err }));
ok(String(G3.baitN) === '1,1,1' && !G3.err && !gOk(G1, G3), '⑧ 미끼 — 바꾼 자리 1곳(묵은 칸 문 → 늘 참)인 villages 사본은 ⑧ 빨강', JSON.stringify({ G3: [G3.r, G3.task], baitN: G3.baitN }));
// ── ⑨ ★[T2154] 손잡이 `T2154_SIDE_SITES`(끔 기본) — 존 사분나무(활성 청크)가 빈 마을에서도 영토 안 색인 개체(나무 `t325TreesAtCell` · 군락 `t347GrovesAtCell`)를 곁일 현장으로 ──
//   픽스처: 사분나무 빈(NORES) 마을 · 색인 개체는 칸 4,4 에만 · 영토 = 4,4(안) 또는 5,5(빈 칸 · 4,4 는 밖).
const SIDE9 = (pre, setup, terr) => SIDE(pre, setup + `vil._terrSet=new Set(${JSON.stringify(terr)});`).replace("deps:{dayPhaseRatio:0.7,qtResources:()=>({queryCircle:()=>RES})}", "deps:{dayPhaseRatio:0.7,qtResources:()=>({queryCircle:()=>RES}),t325TreesAtCell:(x,y)=>(x===4&&y===4?[{type:'tree',id:'t9'}]:[]),t347GrovesAtCell:(x,y)=>(x===4&&y===4?[{type:FK[0],id:'g9'}]:[])}");
let N1 = {}, N2 = {}, N3 = {}, N4 = {}, N5 = {};
try {
  N1 = kid({ T1422_SIDE_WORK: 'wood', NORES: '1' }, SIDE9('', NOWOOD, ['4,4']));
  N2 = kid({ T1422_SIDE_WORK: 'wood', NORES: '1', T2154_SIDE_SITES: '1' }, SIDE9('', NOWOOD, ['4,4']));
  N3 = kid({ T1422_SIDE_WORK: 'food', NORES: '1', T2154_SIDE_SITES: '1' }, SIDE9('', HUNGRY, ['4,4']));
  N4 = kid({ T1422_SIDE_WORK: 'wood', NORES: '1', T2154_SIDE_SITES: '1' }, SIDE9('', NOWOOD, ['40,40']));   // ★[T2165] 영토 · 숲 고리(±16) 둘 다 밖
  N5 = kid({ T1422_SIDE_WORK: 'wood', NORES: '1', T2154_SIDE_SITES: '1' }, SIDE9(BAIT('server/villages.js', '    if (a && a.length) list.push({ cx, cy,', '    list.push({ cx, cy,'), NOWOOD, ['5,5']));
} catch (e) { N1 = { err: String(e.stderr || e).split('\n').slice(0, 6).join(' | ').slice(0, 500) }; }
ok(!N1.err && N1.r === false && N2.r === true && N2.j === 'lumberjack' && N3.r === true && N3.j === 'forager' && N4.r === false,
  '⑨ ★[T2154] 사분나무가 빈 마을 — 끔 = 종전(현장 없음 · 쉼) · 켬 = 영토 안 색인 나무 · 군락이 현장(나무 · 채집 곁일) · 영토 밖 개체는 현장 아님', JSON.stringify({ N1: N1.r, N2: [N2.r, N2.j], N3: [N3.r, N3.j], N4: N4.r, err: N1.err }));
ok(N5.baitN === 1 && !N5.err && N5.r === true, '⑨ 미끼 — 바꾼 자리 1곳(칸에 개체가 있나 문 뺌)인 villages 사본은 ⑨ 빨강(빈 영토 칸이 현장이 된다)', JSON.stringify({ r: N5.r, baitN: N5.baitN }));
// ── ⑩ ★[T2165] 나무 갈래는 본업 나무꾼의 숲 고리(`_t398Cells` = 제 영토 ± `T325_R` − 모든 마을 영토)까지 — 남의 영토 안 나무는 현장 아님 ──
const OTHER = `P.state.villages=[vil,{name:'o',_terrSet:new Set(['4,4'])}];`;
let R1 = {}, R2 = {}, R3 = {}, R4 = {};
try {
  R1 = kid({ T1422_SIDE_WORK: 'wood', NORES: '1', T2154_SIDE_SITES: '1' }, SIDE9('', NOWOOD, ['10,10']));
  R2 = kid({ T1422_SIDE_WORK: 'wood', NORES: '1', T2154_SIDE_SITES: '1' }, SIDE9('', NOWOOD + OTHER, ['10,10']));
  R3 = kid({ T1422_SIDE_WORK: 'wood', NORES: '1' }, SIDE9('', NOWOOD, ['10,10']));
  R4 = kid({ T1422_SIDE_WORK: 'wood', NORES: '1', T2154_SIDE_SITES: '1' }, SIDE9(BAIT('server/side-sites.js', 'g[y * W + x] = 2;', ';'), NOWOOD + OTHER, ['10,10']));
} catch (e) { R1 = { err: String(e.stderr || e).split('\n').slice(0, 6).join(' | ').slice(0, 500) }; }
ok(!R1.err && R1.r === true && R1.j === 'lumberjack' && R2.r === false && R3.r === false,
  '⑩ ★[T2165] 숲 고리에만 나무 → 나무 현장 참 · 그 칸이 남의 영토면 거짓 · 끔이면 거짓', JSON.stringify({ R1: [R1.r, R1.j], R2: R2.r, R3: R3.r, err: R1.err }));
ok(R4.baitN === 1 && !R4.err && R4.r === true, '⑩ 미끼 — 바꾼 자리 1곳(고리에서 남의 영토 거름 뺌 · T2490 뒤로 고리는 side-sites 가 셈)인 사본은 ⑩ 빨강(남의 땅 나무가 현장이 된다)', JSON.stringify({ r: R4.r, baitN: R4.baitN }));
// ── ⑪ ★[T2183] 나무 곁일 = 그날 모자란 만큼만 · 벤 그루 무게가 곧 곳간 나무 · 몸-ms 몫 0 · `T1616_FELL_WORK` 켬이면 타 수 ──
//   픽스처: 영토 4,4 · 그 칸에 나무 둘(r 8 · 한 그루 15.5 kg = 5.17단) · 그날 모자람 = 바람 1단(곳간 0) → 한 그루 베면 채워져 쉰다.
const W11 = (pre, hits) => `${pre || ''}const V=require('./server/villages'),E=require('./sim/economy-sim'),FW=require('./server/fell-work');
let T=[{type:'tree',r:8,id:'a1',seedKey:'a1'},{type:'tree',r:8,id:'a2',seedKey:'a2'}];let cut=0;
const P=V.__p3Bind({dayMs:250,epoch:0,deps:{dayPhaseRatio:0.7,qtResources:()=>({queryCircle:()=>[]}),t325TreesAtCell:(x,y)=>(x===4&&y===4?T.slice():[]),t347GrovesAtCell:()=>[],t325CutTreeAt:(x,y)=>{if(x===4&&y===4&&T.length){T.shift();cut++;return{wood:5};}return null;},t1616HitsOf:${hits ? '()=>' + hits : 'null'}}});
const e=E.createVillage({initialPop:8,name:'s',wood:0.6});for(let d=1;d<=3;d++)E.tickVillage(e,d);
e.storage.wood=0;e._t2154Want=1;e._t2154Oth=0;const w0=(e.storage.wood||0)+((e.treasury&&e.treasury.wood)||0);
const vil={econ:e,ccx:3,ccy:3,_terrSet:new Set(['4,4']),_farmSet:new Set(),_claim:new Set(),_clearCrew:0,_buildCrew:0,_site:null,_psite:null};
const npc={pid:'p1',x:144,y:144,npcHomeX:100,npcHomeY:100,_hd:3,_t1422J:{j:'lumberjack',day:3}};
const st=[];let now=1000;for(let k=0;k<6;k++){V._t2154Probe.step(vil,npc,now,3,'lumberjack');st.push(npc._lifeAct||npc.label||'');now+=20000;}
const w1=(e.storage.wood||0)+((e.treasury&&e.treasury.wood)||0);const B=V._t2154Probe.budget(vil,3);const S=V.t2154Stat();
console.log(JSON.stringify({cut,inU:+(w1-w0).toFixed(6),kgU:+(FW.massKg(8,'tree',1)/3).toFixed(6),ms:(vil._t1422Ms&&vil._t1422Ms.lumberjack)||0,full:S.wood.full,hits:S.wood.hits,def:B.def,got:+B.got.toFixed(6),rel:npc._t1422J===null,want:typeof E.createVillage({initialPop:2,name:'q'})._t2154Want,baitN:globalThis.__baitN}));`;
let X1 = {}, X2 = {}, X3 = {}, X4 = {}, X5 = {}, X6 = {};
try {
  X1 = kid({ T1422_SIDE_WORK: 'wood', T2154_SIDE_SITES: '1' }, W11('', 0));
  X2 = kid({ T1422_SIDE_WORK: 'wood', T2154_SIDE_SITES: '1' }, W11('', 4));
  X3 = kid({ T1422_SIDE_WORK: 'wood' }, `const E=require('./sim/economy-sim');const e=E.createVillage({initialPop:8,name:'s',wood:0.6});for(let d=1;d<=3;d++)E.tickVillage(e,d);console.log(JSON.stringify({w:'_t2154Want' in e,o:'_t2154Oth' in e,f:'_t2154FW' in e}));`);
  X4 = kid({ T1422_SIDE_WORK: 'wood', T2154_SIDE_SITES: '1' }, W11(BAIT('server/villages.js', "if (job === 'lumberjack' && !_t2154WoodOpen(vil, day)) {", 'if (false) {'), 0));
  X5 = kid({ T1422_SIDE_WORK: 'wood', T2154_SIDE_SITES: '1' }, W11(BAIT('server/villages.js', "if (job === 'lumberjack') { _t2154St.wood.ms += el; } else {", '{'), 0));
  X6 = kid({ T1422_SIDE_WORK: 'wood', T2154_SIDE_SITES: '1' }, W11(BAIT('server/villages.js', "S.site = null; npc._t1422J = null; _lifeGoHome", 'S.site = null; _lifeGoHome'), 0));
} catch (e) { X1 = { err: String(e.stderr || e).split('\n').slice(0, 6).join(' | ').slice(0, 500) }; }
ok(!X1.err && X1.cut === 1 && X1.full >= 1 && X1.got >= X1.def && X1.def > 0,
  '⑪ ★[T2183 ①] 그날 모자람(바람 − 곳간)을 벤 단이 채우면 나무 곁일이 멈춘다(나무 둘 중 하나만 벰)', JSON.stringify({ cut: X1.cut, full: X1.full, def: X1.def, got: X1.got, err: X1.err }));
ok(!X1.err && Math.abs(X1.inU - X1.kgU) < 1e-6 && X1.ms === 0,
  '⑪ ★[T2183 ②] 곳간 + 국고에 든 단 = 벤 그루 무게 ÷ 3 kg(`fell-work.massKg`) · 그 길의 몸-ms 몫(`_t1422Ms.lumberjack`) 0', JSON.stringify({ inU: X1.inU, kgU: X1.kgU, ms: X1.ms }));
ok(!X2.err && X2.hits === 4 && X2.cut === 1,
  '⑪ ★[T2183 ③] `t1616HitsOf` 가 있으면(T1616 켬) 한 그루에 그 타 수를 친 뒤 쓰러진다', JSON.stringify({ hits: X2.hits, cut: X2.cut, err: X2.err }));
ok(!X3.err && X3.w === false && X3.o === false && X3.f === false,
  '⑪ 끔 — econ 마을에 어제 바람 칸이 안 생긴다(무동작)', JSON.stringify(X3));
ok(X4.baitN === 1 && !X4.err && X4.cut === 2, '⑪ 미끼 ① — 바꾼 자리 1곳(모자람 채움 문 뺌)인 villages 사본은 ⑪① 빨강(둘 다 벤다)', JSON.stringify({ cut: X4.cut, baitN: X4.baitN }));
ok(X5.baitN === 1 && !X5.err && X5.ms > 0, '⑪ 미끼 ② — 바꾼 자리 1곳(나무 길 몸-ms 를 직업 식 몫에 다시 넣음)인 villages 사본은 ⑪② 빨강(두 번 든다)', JSON.stringify({ ms: X5.ms, baitN: X5.baitN }));
ok(!X1.err && X1.rel === true, '⑪ ★[T2183 ①] 모자람을 채운 몸은 그날 나무 곁일을 놓는다(`_t1422J` 비움 — 현장 ↔ 집을 오가지 않음)', JSON.stringify({ rel: X1.rel }));
ok(X6.baitN === 1 && !X6.err && X6.rel === false, '⑪ 미끼 ③ — 바꾼 자리 1곳(놓는 줄 뺌)인 villages 사본은 위 줄 빨강(몸이 나무 곁일을 쥔 채)', JSON.stringify({ rel: X6.rel, baitN: X6.baitN }));
// ── ⑫ ★[T2245] 나무 곁일 현장 = 걸어서 닿는 칸만 — 가까운 칸이 집에서 못 닿으면(닿음 집합 · T427/T562) 그날 건너뛰고 다음 칸 ──
//   픽스처: 영토 4,4(가깝다 · 못 닿음) · 6,6(멀다 · 닿음) · 두 칸 다 나무. 첫 걸음의 목표가 6,6 이어야 한다.
const W12 = (pre, reach) => `${pre || ''}const V=require('./server/villages'),E=require('./sim/economy-sim');
const T=[{type:'tree',r:8,id:'a1',seedKey:'a1'}];
const P=V.__p3Bind({dayMs:250,epoch:0,deps:{dayPhaseRatio:0.7,qtResources:()=>({queryCircle:()=>[]}),t325TreesAtCell:(x,y)=>((x===4&&y===4)||(x===6&&y===6)?T.slice():[]),t347GrovesAtCell:()=>[],t325CutTreeAt:()=>null,
npcCanReach:()=>true,collGenAround:()=>1,npcReachBegin:(x,y)=>({ax:x,ay:y,done:${reach === 'wait' ? 'false' : 'true'}}),npcReachStep:()=>false,npcReachHas:(S,x,y)=>x>=192}});
const e=E.createVillage({initialPop:8,name:'s',wood:0.6});for(let d=1;d<=3;d++)E.tickVillage(e,d);
e.storage.wood=0;e._t2154Want=1;e._t2154Oth=0;
const vil={econ:e,ccx:3,ccy:3,_terrSet:new Set(['4,4','6,6']),_farmSet:new Set(),_claim:new Set(),_clearCrew:0,_buildCrew:0,_site:null,_psite:null};
const npc={pid:'p1',x:100,y:100,npcHomeX:100,npcHomeY:100,_hd:3,_t1422J:{j:'lumberjack',day:3}};
const r=V._t2154Probe.step(vil,npc,1000,3,'lumberjack');const S=V.t2154Stat();
console.log(JSON.stringify({r,tx:npc.targetX==null?null:Math.round(npc.targetX),site:npc._t2154&&npc._t2154.site?[npc._t2154.site.cx,npc._t2154.site.cy]:null,unreach:S.unreach,wait:S.reachWait,baitN:globalThis.__baitN}));`;
let Y1 = {}, Y2 = {}, Y3 = {};
try {
  Y1 = kid({ T1422_SIDE_WORK: 'wood', T2154_SIDE_SITES: '1' }, W12('', 'done'));
  Y2 = kid({ T1422_SIDE_WORK: 'wood', T2154_SIDE_SITES: '1' }, W12('', 'wait'));
  Y3 = kid({ T1422_SIDE_WORK: 'wood', T2154_SIDE_SITES: '1' }, W12(BAIT('server/villages.js', 'while (best && _t427On()) {', 'while (false) {'), 'done'));
} catch (e) { Y1 = { err: String(e.stderr || e).split('\n').slice(0, 6).join(' | ').slice(0, 500) }; }
ok(!Y1.err && Y1.r === true && Y1.site && Y1.site[0] === 6 && Y1.site[1] === 6 && Y1.unreach === 1,
  '⑫ ★[T2245] 가까운 칸(4,4)이 집에서 못 닿으면 그날 건너뛰고 닿는 칸(6,6)으로 간다', JSON.stringify(Y1));
ok(!Y2.err && Y2.r === true && Y2.site === null && Y2.wait === 1,
  '⑫ ★[T2245] 닿음 집합이 아직(예산)이면 이 틱은 칸을 안 고르고 선다(다음 틱에 다시)', JSON.stringify(Y2));
ok(Y3.baitN === 1 && !Y3.err && Y3.site && Y3.site[0] === 4, '⑫ 미끼 — 바꾼 자리 1곳(닿음 물음 뺌)인 villages 사본은 ⑫ 빨강(못 닿는 4,4 를 고른다)', JSON.stringify(Y3));
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
