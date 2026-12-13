#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(표 없으면 안 돈다)
// @bait 1   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2216-ring-far.js — 숲 고리 폭 시안 `T2216_RING_FAR`(끔 기본 · T2216) =====================================
//
// 지키는 것(서버 0 · 몇 초 · 운영 함수 `_t398Cells` 그대로):
//   ① 미설정 = 고리 칸 집합이 종전(폭 `T325_R` 16)과 같다 — 칸 수 · 차례 · 캐시 열쇠 꼴('r' + 영토 칸 수 …)
//   ② `T2216_RING_FAR=80` = 고리가 영토에서 체비쇼프 80 칸까지 넓어진다 — 칸이 늘고 · 모두 영토 밖 · 모두 거리 ≤ 80 · 남의 영토 0
//   ③ 엉뚱한 값(문자 · 0 · 400 넘음) = 끔
//   ④ 읽기만 길(`_t2216Probe.cells(v, r)`)은 마을 캐시를 안 바꾼다
//   ⑤ 미끼 — 바꾼 자리 1곳(폭이 손잡이를 안 읽음)인 villages 사본은 ② 빨강
//   ⚠고리는 지금 규칙 그대로(물 · 길 막힘을 안 뺀다 — 걸어서 닿는지는 몸 걸음이 정한다 · 새 규칙 0).
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (d !== undefined && d !== '' ? `  ${d}` : '')); return !!c; };
console.log('\n=== T2216 — 숲 고리 폭 시안(끔 기본) ===');
const KN = ['T2216_RING_FAR', 'NODE_OPTIONS', 'ENABLE_VILLAGES'];
const kid = (env, code) => { const e = Object.assign({}, process.env); for (const k of KN) delete e[k]; Object.assign(e, { ENABLE_VILLAGES: '0' }, env);
  const out = execFileSync(process.execPath, ['-e', code], { cwd: ROOT, env: e, encoding: 'utf8', maxBuffer: 16 << 20 });
  return JSON.parse(out.trim().split('\n').filter((l) => l.startsWith('{')).pop()); };
const BAIT = (file, needle, rep) => `const __M=require('module'),__c=__M.prototype._compile,__F=require('path').join(process.cwd(),${JSON.stringify(file)});globalThis.__baitN=-1;
__M.prototype._compile=function(c,f){if(f===__F){globalThis.__baitN=c.split(${JSON.stringify(needle)}).length-1;if(globalThis.__baitN===1)c=c.replace(${JSON.stringify(needle)},${JSON.stringify(rep)});}return __c.call(this,c,f);};`;
//   픽스처: 마을 A 영토 3×3(100..102, 100..102) · 마을 B 영토 한 칸(150,101) — A 의 80 m 고리 안 · 16 m 고리 밖
const RC = (pre) => `${pre || ''}const V=require('./server/villages');
const T=(x0,y0,w,h)=>{const s=new Set();for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)s.add(x+','+y);return s;};
const A={name:'A',dbId:1,ccx:101,ccy:101,_terrSet:T(100,100,3,3)},B={name:'B',dbId:2,ccx:150,ccy:101,_terrSet:T(150,101,1,1)};
V.__p3Bind({dayMs:250,epoch:0,villages:[A,B],deps:{}});
const xy=V._t2216Probe.ring(A);const key=A._t398C&&A._t398C.key;const n=xy.length/2;let inTerr=0,far=0,other=0,maxD=0;
for(let i=0;i<xy.length;i+=2){const x=xy[i],y=xy[i+1];if(A._terrSet.has(x+','+y))inTerr++;if(B._terrSet.has(x+','+y))other++;const d=Math.max(Math.max(100-x,x-102,0),Math.max(100-y,y-102,0));if(d>maxD)maxD=d;}
const p16=V._t2216Probe.cells(A,16).length/2,p80=V._t2216Probe.cells(A,80).length/2;const keyAfter=A._t398C&&A._t398C.key;
console.log(JSON.stringify({R:V.T2216_RING_FAR,n,key,inTerr,other,maxD,p16,p80,keyAfter,first:[xy[0],xy[1]],baitN:globalThis.__baitN}));`;
let U = {}, F = {}, X = [], BT = {};
try {
  U = kid({}, RC(''));
  F = kid({ T2216_RING_FAR: '80' }, RC(''));
  X = ['abc', '0', '401'].map((v) => kid({ T2216_RING_FAR: v }, RC('')));
  BT = kid({ T2216_RING_FAR: '80' }, RC(BAIT('server/villages.js', 'return _t398CellsR(vil, villages, T2216_RING_FAR || T325_R);', 'return _t398CellsR(vil, villages, T325_R);')));
} catch (e) { U = { err: String(e.stderr || e).slice(0, 400) }; }
// 16 m 고리 = (3 + 32)² − 9 = 1,216 칸(B 는 49 칸 떨어져 고리 밖) · 80 m = (3 + 160)² − 9 − B 1 칸 = 26,559 칸
ok(!U.err && U.R === 0 && U.n === 1216 && U.key === 'r9' && U.inTerr === 0 && U.maxD === 16 && U.first[0] === 84 && U.first[1] === 84,
  '① 미설정 = 종전 폭 16(칸 1,216 · 열쇠 r9 · 차례 첫 칸 84,84)', JSON.stringify(U));
ok(!F.err && F.R === 80 && F.n === 26559 && F.inTerr === 0 && F.other === 0 && F.maxD === 80 && F.key === 'r9R80,2:1',
  '② 80 = 칸이 늘고(26,559) · 영토 밖 · 거리 ≤ 80 · 남의 영토 0(B 한 칸 뺌)', JSON.stringify(F));
ok(X.length === 3 && X.every((x) => x.R === 0 && x.n === 1216), '③ 엉뚱한 값(abc · 0 · 401) = 끔', JSON.stringify(X.map((x) => [x.R, x.n])));
ok(!U.err && U.p16 === 1216 && U.p80 === 26559 && U.keyAfter === U.key && F.p16 === 1216, '④ 읽기만 길은 폭을 받아 세고 마을 캐시는 그대로', JSON.stringify({ p16: U.p16, p80: U.p80, k: [U.key, U.keyAfter] }));
ok(BT.baitN === 1 && BT.n === 1216, '⑤ 미끼 — 바꾼 자리 1곳(폭이 손잡이를 안 읽음)인 villages 사본은 ② 빨강(칸 그대로)', JSON.stringify({ n: BT.n, baitN: BT.baitN }));
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
