#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2256-fuel-first.js — 땔감 먼저 `T2256_FUEL_FIRST`(T2256 · 끔 기본 · `'1'` 만 켬) =====================================
//
// 지키는 것(서버 0 · 1초 · 운영 함수 `houseCrewDay` 그대로):
//   ① 끔 = 집 크루가 곳간 통나무를 종전대로 꺼낸다(남김 0)
//   ② 켬 = 집 크루가 어제 땔감 바람(`_t2154Want`)만큼은 곳간에 남긴다 — 곳간 5 · 바람 3 → 꺼냄 ≤ 2 · 곳간 ≥ 3
//   ③ 켬 · 곳간 ≤ 바람 = 통나무를 안 꺼내고 "곳간이 비었다" 갈래(stall)로 기다린다
//   ④ 켬 · 바람 칸 없음(`_t2154Want` 미정) = 끔과 같다
//   ⑤ 미끼 — 바꾼 자리 1곳(남김 몫을 안 읽음)인 economy-sim 사본은 ② 빨강
//   ⑥ 끔 = 제련 연료(`smeltFuelTake`)가 곳간 통나무를 종전대로 태운다 — 통나무 6 · 원석 5 → 녹임 2 · 통나무 0
//   ⑦ 켬 = 제련 연료도 어제 땔감 바람만큼 남긴다 — 바람 3 → 녹임 1 · 통나무 3
//   ⑧ 미끼 — 바꾼 자리 1곳(제련이 남김을 안 읽음)인 economy-sim 사본은 ⑦ 빨강
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); return !!c; };
console.log('\n=== T2256 — 땔감 먼저(집 크루는 그날 땔감 몫을 남김 · 끔 기본) ===');
const KN = ['T2256_FUEL_FIRST', 'NODE_OPTIONS'];
const kid = (env, code) => { const e = Object.assign({}, process.env); for (const k of KN) delete e[k]; Object.assign(e, env);
  const out = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 16 << 20 });
  return JSON.parse(out.trim().split('\n').filter((l) => l.startsWith('{')).pop()); };
const BAIT = (file, needle, rep) => `const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(file)});globalThis.__baitN=-1;
__M.prototype._compile=function(c,f){if(f===__F){globalThis.__baitN=c.split(${JSON.stringify(needle)}).length-1;if(globalThis.__baitN===1)c=c.replace(${JSON.stringify(needle)},${JSON.stringify(rep)});}return __c.call(this,c,f);};`;
//   픽스처: 통나무가 드는 첫 단계(1 · 통나무 6 · 돌 10.6)의 집터 · 크루 둘 · 짐 8
const HC = (pre, wood, want) => `${pre || ''}const E=require('./sim/economy-sim');
const v={storage:{wood:${wood},stone:50},npcs:[]${want == null ? '' : ',_t2154Want:' + want}};const s2={stage:1,mat:{}};const dbg={trips:0,took:0,placed:0,adv:0,stall:0,walkS:0};
E.houseCrewDay(v,s2,[{inventory:{}},{inventory:{}}],4,10,()=>8,0,dbg,()=>true);
console.log(JSON.stringify({wood:+v.storage.wood.toFixed(6),matWood:s2.mat.wood||0,matStone:+(s2.mat.stone||0).toFixed(4),stall:dbg.stall,on:E.T2256_FUEL_FIRST,baitN:globalThis.__baitN}));`;
const SM = (pre, want) => `${pre || ''}const E=require('./sim/economy-sim');
const v={storage:{wood:6,charcoal:0}${want == null ? '' : ',_t2154Want:' + want}};const n=E.smeltFuelTake(v,5);
console.log(JSON.stringify({n:+n.toFixed(6),wood:+v.storage.wood.toFixed(6),on:E.T2256_FUEL_FIRST,baitN:globalThis.__baitN}));`;
let A = {}, B = {}, C = {}, D = {}, X = {}, F = {}, G = {}, Y = {};
try {
  A = kid({}, HC('', 5, 3));
  B = kid({ T2256_FUEL_FIRST: '1' }, HC('', 5, 3));
  C = kid({ T2256_FUEL_FIRST: '1' }, HC('', 2, 3));
  D = kid({ T2256_FUEL_FIRST: '1' }, HC('', 5, null));
  X = kid({ T2256_FUEL_FIRST: '1' }, HC(BAIT('sim/economy-sim.js', 'const kp = _t2256Keep(v, k);', 'const kp = 0;'), 5, 3));
  F = kid({}, SM('', 3));
  G = kid({ T2256_FUEL_FIRST: '1' }, SM('', 3));
  Y = kid({ T2256_FUEL_FIRST: '1' }, SM(BAIT('sim/economy-sim.js', "wd = Math.max(0, wd0 - _t2256Keep(v, 'wood'))", 'wd = wd0'), 3));
} catch (e) { A = { err: String(e.stderr || e).split('\n').slice(0, 6).join(' | ').slice(0, 500) }; }
ok(!A.err && A.on === false && A.matWood === 5 && A.wood === 0, '① 끔 — 집 크루가 곳간 통나무 5 를 다 꺼낸다(종전)', JSON.stringify(A));
ok(!B.err && B.on === true && B.matWood === 2 && B.wood === 3, '② 켬 — 어제 땔감 바람 3 은 곳간에 남기고 2 만 꺼낸다', JSON.stringify(B));
ok(!C.err && C.matWood === 0 && C.wood === 2 && C.stall === 1, '③ 켬 · 곳간 ≤ 바람 — 통나무를 안 꺼내고 "곳간이 비었다" 갈래로 기다린다(종전 갈래 그대로)', JSON.stringify(C));
ok(!D.err && D.matWood === 5 && D.wood === 0, '④ 켬 · 바람 칸 없음 — 끔과 같다', JSON.stringify(D));
ok(X.baitN === 1 && !X.err && X.matWood === 5, '⑤ 미끼 — 바꾼 자리 1곳(남김 몫 0)인 economy-sim 사본은 ② 빨강(5 를 다 꺼낸다)', JSON.stringify({ matWood: X.matWood, baitN: X.baitN }));
ok(!F.err && F.on === false && F.n === 2 && F.wood === 0, '⑥ 끔 — 제련 연료가 통나무 6 을 다 태워 원석 2 를 녹인다(종전)', JSON.stringify(F));
ok(!G.err && G.on === true && G.n === 1 && G.wood === 3, '⑦ 켬 — 제련 연료도 어제 땔감 바람 3 을 남기고 원석 1 만 녹인다', JSON.stringify(G));
ok(Y.baitN === 1 && !Y.err && Y.n === 2 && Y.wood === 0, '⑧ 미끼 — 바꾼 자리 1곳(제련이 남김을 안 읽음)인 economy-sim 사본은 ⑦ 빨강', JSON.stringify(Y));
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
