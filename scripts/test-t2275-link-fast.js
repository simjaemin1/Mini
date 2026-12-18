#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다
// @bait 1
// === scripts/test-t2275-link-fast.js — 몸 길 마디 잇기(`_t1320Link`)의 칸 A* 가 지은 문 표 비트를 읽어도 길이 같다 (T2275 · 값 무변 · `T2275_LINK_FAST=0` = 종전) ==========
//
// ★왜: 캐러밴 귀로 출발 한 대 몫의 68 % 가 막힌 한 칸 마디의 칸 A*(못 찾으면 상한까지 넓힘 · 칸마다 벽 술어)였다(보고/T2275).
//   존은 같은 술어 값을 담은 문 표(`chunk-gates.fastView` · T734)를 이미 짓는다 — 마을 주민 A* 는 읽고 몸 길 잇기는 안 읽었다.
// ★이 하네스가 지키는 계약(`server/villages.js` `_t2275Fast` · `_t1320Link` 의 `findPath` 부름):
//   ㉠ 그림자 견줌 — 같은 세계(벽 변 · 물 칸 · 길 규칙 칸 걸음 막힘 · 표는 청크 반만 앎)에서 칸 쌍 전부(이웃 쌍 + 먼 쌍)의 길(꼭짓점 줄)이
//      표 비트를 준 부름 ↔ 안 준 부름에서 바이트 같다 · 표가 실제로 답했다(자명 통과 금지)
//   ㉡ 길 규칙(T1440)이 표에 없음 → 표가 "열림"일 때만 길 규칙을 더 묻는다 · 길 규칙 끔이면 표 그대로
//   ㉢ `T2275_LINK_FAST=0` 이면 표를 안 준다(종전 글자) · 부름 자리는 `_t1320Link` 한 곳
//   ㉣ 미끼 — 표가 열림이라 할 때 길 규칙을 안 물으면(바꾼 자리 1) ㉠ 이 빨강
// 실제 판 견줌: 로컬 꼴 20분 판 `T2275_LINK_FAST=verify`(`findPath` 의 `fastVerify` — 술어 A* 도 돌려 견줌) = 378 묻기 다름 0(보고/T2275 §3).
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PF = require(path.join(ROOT, 'server', 'pathfind.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const VS = fs.readFileSync(path.join(ROOT, 'server', 'villages.js'), 'utf8');
const FN = (VS.match(/\nfunction _t2275Fast\(\) \{[\s\S]*?\n\}\n/) || [''])[0];
const BAIT_LINE = 'if (v !== 1) return v;';

// ── 꾸민 세계 — 64×64 칸 · 청크 16칸 · 벽 변 · 물 칸 · 길 규칙 칸 걸음 막힘(따로) ──
const SZ = 32, N = 64, CH = 16;
let _s = 2275; const rnd = () => ((_s = (_s * 1103515245 + 12345) >>> 0) / 4294967296);
const water = new Uint8Array(N * N), wallE = new Uint8Array(N * N * 4), roadE = new Uint8Array(N * N * 4);
for (let i = 0; i < N * N; i++) water[i] = rnd() < 0.12 ? 1 : 0;
for (let i = 0; i < N * N * 4; i++) { wallE[i] = rnd() < 0.10 ? 1 : 0; roadE[i] = rnd() < 0.08 ? 1 : 0; }
const dirOf = (fx, fy, tx, ty) => (tx - fx === 1 ? 0 : ty - fy === 1 ? 1 : tx - fx === -1 ? 2 : 3);
const cellOf = (px) => Math.floor(px / SZ);
const inW = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
const isWater = (X, Y) => { const x = cellOf(X), y = cellOf(Y); return !inW(x, y) || water[y * N + x] === 1; };
const wall = (fX, fY, tX, tY) => { const fx = cellOf(fX), fy = cellOf(fY), tx = cellOf(tX), ty = cellOf(tY); if (!inW(fx, fy)) return true; return wallE[(fy * N + fx) * 4 + dirOf(fx, fy, tx, ty)] === 1; };
const road = (fX, fY, tX, tY) => { const fx = cellOf(fX), fy = cellOf(fY), tx = cellOf(tX), ty = cellOf(tY); if (!inW(fx, fy)) return false; return roadE[(fy * N + fx) * 4 + dirOf(fx, fy, tx, ty)] === 1; };
// 표 = 짓기 때 벽 · 물 술어 값(fastView 와 같은 꼴: pass · step 1/0/-1) · 청크 반만 앎
const known = (cx, cy) => ((Math.floor(cx / CH) + Math.floor(cy / CH)) % 2) === 0;
let fastAns = 0;
const F = {
  pass: (x, y) => { if (!inW(x, y) || !known(x, y)) return -1; fastAns++; return water[y * N + x] ? 0 : 1; },
  step: (fx, fy, tx, ty) => {
    if (!inW(fx, fy) || !known(fx, fy) || water[fy * N + fx]) return -1;
    if (!inW(tx, ty)) return -1;
    const open = !wallE[(fy * N + fx) * 4 + dirOf(fx, fy, tx, ty)];
    if (!open) { fastAns++; return 0; }
    if (!known(tx, ty)) return -1;
    fastAns++; return water[ty * N + tx] ? 0 : 1;
  },
};
function mk(src, envVal, roadOn) {
  const f = new Function('deps', 'road', `const state = { deps }; const SZ = ${SZ}, T1440_ROAD_RULE = ${roadOn ? 'true' : 'false'}, T2275_LINK_FAST = ${JSON.stringify(envVal)};
    const _t1440StepPx = road;
    ${src}
    return _t2275Fast;`);
  return f({ t2275Fast: () => F }, road);
}
function compare(src, roadOn) {
  const fast = mk(src, '', roadOn);
  const isBlocked = roadOn ? ((a, b, c, d) => wall(a, b, c, d) || road(a, b, c, d)) : wall;
  let same = 0, n = 0, found = 0; const ex = [];
  const pairs = [];
  for (let y = 0; y < N; y += 3) for (let x = 0; x < N; x += 3) { pairs.push([x, y, x + 1, y]); pairs.push([x, y, x, y + 1]); }
  for (let i = 0; i < 300; i++) pairs.push([(rnd() * N) | 0, (rnd() * N) | 0, (rnd() * N) | 0, (rnd() * N) | 0]);
  for (const [ax, ay, bx, by] of pairs) {
    if (!inW(bx, by)) continue;
    const A = { x: ax * SZ + 16, y: ay * SZ + 16 }, B = { x: bx * SZ + 16, y: by * SZ + 16 };
    const md = Math.ceil((Math.abs(B.x - A.x) + Math.abs(B.y - A.y)) / SZ);
    const o = { floor: 0, isBlockedFn: isBlocked, isWaterFn: isWater, maxCells: Math.max(900, (md + 16) * (md + 16)), searchRadiusCells: Math.max(48, md + 16) };
    const r0 = PF.findPath(A.x, A.y, B.x, B.y, o), r1 = PF.findPath(A.x, A.y, B.x, B.y, Object.assign({}, o, { fast: fast() }));
    n++; if (r0) found++;
    if (JSON.stringify(r0) === JSON.stringify(r1)) same++; else if (ex.length < 3) ex.push([ax, ay, bx, by]);
  }
  return { same, n, found, ex };
}

console.log('\n① 글자 — 부름 자리 · 손잡이');
ok(FN.length > 0 && FN.includes(BAIT_LINE), '① `_t2275Fast` 가 있고 "표가 열림일 때만 길 규칙을 더 묻는" 줄이 한 번', BAIT_LINE);
ok((VS.match(/fast: _t2275Fast\(\)/g) || []).length === 1 && /function _t1320Link\(a, b\) \{[\s\S]{0,900}fast: _t2275Fast\(\)/.test(VS), '① 부름 자리 = `_t1320Link` 의 `findPath` 한 곳');
ok((VS.match(/process\.env\.T2275_LINK_FAST/g) || []).length === 1, '① 손잡이 `T2275_LINK_FAST` 는 한 자리에서 읽힌다(=0 끔 · =verify 견줌)');

console.log('\n② 그림자 견줌 — 표를 준 부름 ↔ 안 준 부름 · 꼭짓점 줄 바이트 같음');
fastAns = 0;
const R = compare(FN, true);
ok(R.same === R.n && R.n > 500, '② ★길 규칙 켬 — 칸 쌍 전부 길이 같다', `${R.same}/${R.n} · 길 찾음 ${R.found} · 다름 ${JSON.stringify(R.ex)}`);
ok(fastAns > 1000 && R.found > 100 && R.found < R.n, '② [자명 통과 금지] 표가 실제로 답했고(답 수) · 길 찾음 · 못 찾음이 둘 다 있다', `표 답 ${fastAns} · 찾음 ${R.found}/${R.n}`);
const R2 = compare(FN, false);
ok(R2.same === R2.n, '② 길 규칙 끔 — 표 그대로 주어도 길이 같다', `${R2.same}/${R2.n}`);

console.log('\n③ 끔 = 종전');
ok(mk(FN, '0', true)() === undefined, '③ `T2275_LINK_FAST=0` 이면 표를 안 준다(종전 부름 글자 그대로)');
ok(typeof mk(FN, 'verify', true)() === 'object', '③ `=verify` 는 표를 주고 `findPath` 의 `fastVerify` 가 술어 A* 도 돌린다(값은 표 답 · 셈만)');

console.log('\n④ 미끼 — 표가 열림일 때 길 규칙을 안 물으면');
const BAIT = FN.replace(BAIT_LINE, 'return v;');
const RB = compare(BAIT, true);
ok(BAIT !== FN && RB.same < RB.n, '④ 미끼(바꾼 자리 1) — 길이 갈린다 = ② 가 빨강이 될 수 있다', `${RB.same}/${RB.n}`);

console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
