#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3   ← [T2158] 미끼 셋(땅 칸 대신 원 · 내가 든 마을도 남의 땅 · 넓어진 땅을 옛 줄로 — 미끼 판정 줄 3개 · 바꾼 자리 1 · 1 · 2)
// === scripts/test-t2158-land-cells.js — T2158 화면이 마을 땅을 서버 땅 칸(T1063 테두리 `simVillages[].b`)으로 읽는다 ===
//
// ★재는 것 — 제품 파일 원문(`public/client/70-lobby.js` 통째)을 vm 에 올리고, 땅 테두리는 서버 원문 `territoryBoundary`(server/villages.js 에서 그 함수만 잘라 vm)로 만든다.
//   ① 원(`tr`) 밖 · 땅 칸 안 덤불은 "땅 안"(칸 `onbNearRes` 가 `land` 표) ② 원 안 · 땅 칸 밖(땅에 팬 자리)은 "땅 밖"
//   ③ 구멍 · 들쭉날쭉한 땅 칸 전부 = 테두리에서 만든 줄 묶음(상자 안 모든 칸 맞음)
//   ④ 땅이 넓어진 날(`v.b` 새 배열 = 서버 `bnd`) 새 칸이 "땅 안"으로 따라감
//   ⑤ 줍기 앞 한 줄(`onbLandWarn`) — 48px 안 덤불이 남의 땅이면 "○○ 마을 땅입니다 — ○○ 사람이 보면 당신을 미워합니다." · 내가 든 마을이면 없음 · 안 가 본 칸이면 없음
// 실행: node scripts/test-t2158-land-cells.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// 서버 원문 — 땅 테두리 만드는 함수 하나만
const TB = (() => { const s = rd('server/villages.js'), i0 = s.indexOf('function territoryBoundary('), i1 = s.indexOf('\n}\n', i0); const C = {}; vm.createContext(C); vm.runInContext(s.slice(i0, i1 + 3), C); return C.territoryBoundary; })();
function fakeDom() {
  const byId = new Map();
  const mk = (tag) => { const el = { tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false },
    appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; return el; };
  const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: null };
  doc.body = mk('body');
  return doc;
}
const CELL = 32;
// 마을 가운데 칸 (100,100) · 땅 = 가운데 둘레 반지름 8 칸 원판 − 남쪽 팬 자리(3×3) − 가운데 구멍 하나 + 동쪽으로 뻗은 팔(가로 9 ~ 16 · 세로 −1 ~ 1)
const CX = 100, CY = 100;
function landCells(extra) {
  const out = [];
  for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 16; dx++) {
    const disk = dx * dx + dy * dy <= 64, arm = dx >= 9 && dx <= 16 && dy >= -1 && dy <= 1;
    const notch = dy >= 4 && dy <= 6 && dx >= -1 && dx <= 1, hole = dx === -3 && dy === -3;
    if ((disk || arm) && !notch && !hole) out.push([CX + dx, CY + dy]);
  }
  return out.concat(extra || []);
}
function run(src) {
  const C = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(C);
  vm.runInContext(src, C, { filename: 'public/client/70-lobby.js' });
  C.CL_BUILDING_SIZE = CELL; C.isTerrainBlockedAtAbs = () => false;
  const cells = landCells();
  const V = { id: 1, name: '광산1', cx: CX, cy: CY, tr: 8.5 * CELL, b: TB(cells, CX, CY) };   // 원 = 반지름 8.5 칸(팔 끝은 원 밖)
  const px = (dx, dy) => ({ x: (CX + dx + 0.5) * CELL, y: (CY + dy + 0.5) * CELL });
  const conn = (res) => ({ meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: [V], resources: new Map(res.map((r, i) => [i + 1, Object.assign({ hp: 5, r: 10 }, r)])) });
  const at = (p, skip) => { C.__c = conn([]); C.__p = p; C.__s = skip == null ? null : skip; return vm.runInContext('onbLandAt(__c, __p.x, __p.y, __s)', C); };
  const r = {};
  // ① 원 밖 · 땅 칸 안(팔 끝 dx 14)
  const armP = px(14, 0);
  r.armOutCircle = Math.hypot(armP.x - px(0, 0).x, armP.y - px(0, 0).y) > V.tr;
  C.myAbsPredicted = { x: px(14, 4).x, y: px(14, 4).y };
  C.__c = conn([{ type: 'berry_bush', x: armP.x, y: armP.y }]);
  const n1 = vm.runInContext("onbNearRes(__c, ['berry_bush'])", C);
  r.arm = !!n1 && !!n1.land && n1.land.vid === 1;
  // ② 원 안 · 팬 자리(땅 밖)
  const notchP = px(0, 5);
  r.notchInCircle = Math.hypot(notchP.x - px(0, 0).x, notchP.y - px(0, 0).y) < V.tr;
  r.notch = !at(notchP);
  // ③ 상자 안 모든 칸
  const S = new Set(cells.map((c) => c[0] + ',' + c[1])); let bad = 0, n = 0;
  for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 18; dx++) { n++; if (!!at(px(dx, dy)) !== S.has((CX + dx) + ',' + (CY + dy))) bad++; }
  r.all = bad === 0; r.allTxt = `칸 ${n} · 어긋남 ${bad}`;
  // ④ 땅이 넓어진 날 — 팔 끝 한 칸 더(dx 17)
  const newP = px(17, 0);
  const before = !!at(newP);
  V.b = TB(landCells([[CX + 17, CY]]), CX, CY);   // 서버 `bnd` 가 새 배열을 보낸다(30-n-net `v.b = msg.bnd[v.id]`)
  r.grow = !before && !!at(newP);
  // ⑤ 줍기 앞 한 줄
  C.myAbsPredicted = { x: armP.x + 30, y: armP.y };
  C.__c = conn([{ type: 'berry_bush', x: armP.x, y: armP.y }]);
  const w = vm.runInContext('onbLandWarn(__c)', C);
  r.warn = !!w && w.text === '광산1 마을 땅입니다 — 광산1 사람이 보면 당신을 미워합니다.';
  r.warnTxt = w ? w.text : 'null';
  vm.runInContext('onbJoin = { member: { vid: 1 } }', C);
  r.mine = !vm.runInContext('onbLandWarn(__c)', C);
  vm.runInContext('onbJoin = null', C);
  C.myAbsPredicted = { x: armP.x + 80, y: armP.y };
  r.far = !vm.runInContext('onbLandWarn(__c)', C);   // 48px 밖이면 [E] 가 안 닿는다 — 없음
  C.myAbsPredicted = { x: armP.x + 30, y: armP.y };
  C.window._seenChunks = new Map();   // 아무 칸도 안 가 봄
  r.fog = !vm.runInContext('onbLandWarn(__c)', C);
  const ax = Math.floor(armP.x / CELL), ay = Math.floor(armP.y / CELL);
  C.window._seenChunks.set((ax >> 4) + '_' + (ay >> 4), new Set([ax * 65536 + ay]));
  r.fogSeen = !!vm.runInContext('onbLandWarn(__c)', C);
  C.window._seenChunks = new Map([[((ax + 1) >> 4) + '_' + (ay >> 4), new Set([(ax + 1) * 65536 + ay])]]);   // 덤불 제 칸은 안 보이고(덤불이 가림) 곁 칸만 봄
  r.fogNext = !!vm.runInContext('onbLandWarn(__c)', C);
  delete C.window._seenChunks;
  return r;
}
const LOB = rd('public/client/70-lobby.js');
console.log('\n① ~ ⑤ 화면이 읽는 마을 땅 = 서버 땅 칸 테두리(제품 `onbLandAt` · `onbNearRes` · `onbLandWarn`)');
const R = run(LOB);
ok(R.armOutCircle && R.arm, '★① 원(`tr`) 밖 · 땅 칸 안 덤불은 "땅 안"(칸이 `land` 표)');
ok(R.notchInCircle && R.notch, '② 원 안이어도 땅 칸 밖(팬 자리)이면 "땅 밖"');
ok(R.all, '③ 구멍 · 팔 · 팬 자리까지 땅 칸 전부 = 테두리에서 만든 줄 묶음', R.allTxt);
ok(R.grow, '★④ 땅이 넓어진 날(새 `b` 배열) 새 칸이 "땅 안"으로 따라감');
ok(R.warn, '★⑤ 줍기 앞 한 줄 — 남의 땅 덤불 곁', R.warnTxt);
ok(R.mine, '★⑤ 내가 든 마을의 땅이면 한 줄 없음');
ok(R.far, '⑤ [E] 가 안 닿는 자리(48px 밖)면 한 줄 없음');
ok(R.fog && R.fogSeen, '⑤ 안 가 본 칸이면 땅을 말하지 않는다 · 가 본 칸이면 말한다(영토 띠 그림과 같은 문)');
ok(R.fogNext, '★⑤ 덤불이 제 칸 시야를 가려도 곁 칸을 봤으면 말한다(T2158 판 어촌1)');
{
  const a = '    const R = onbLandRows(v);\n', b = '    const R = null;\n';
  const n = LOB.split(a).length - 1, R1 = run(LOB.split(a).join(b));
  ok(n === 1 && !(R1.arm && R1.all), '★미끼 ① 땅 칸 대신 원으로 읽으면(바꾼 자리 1) 원 밖 땅 칸 덤불을 "땅 밖"으로 봐 빨강', `바꾼 자리 ${n}`);
}
{
  const a = '    if (!v || v.id === skipVid) continue;\n', b = '    if (!v) continue;\n';
  const n = LOB.split(a).length - 1, R2 = run(LOB.split(a).join(b));
  ok(n === 1 && !R2.mine, '★미끼 ② 내가 든 마을을 안 빼면(바꾼 자리 1) 제 마을 땅에서 한 줄이 떠 빨강', `바꾼 자리 ${n}`);
}
{
  const a1 = '  let R = onbLandRuns.get(b);\n', b1 = '  let R = onbLandRuns.get(v);\n', a2 = '  onbLandRuns.set(b, R);\n', b2 = '  onbLandRuns.set(v, R);\n';
  const n = (LOB.split(a1).length - 1) + (LOB.split(a2).length - 1), R3 = run(LOB.split(a1).join(b1).split(a2).join(b2));
  ok(n === 2 && !R3.grow, '★미끼 ③ 줄 묶음을 마을에 묶어 두면(바꾼 자리 2) 넓어진 땅을 옛 줄로 읽어 빨강', `바꾼 자리 ${n}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
