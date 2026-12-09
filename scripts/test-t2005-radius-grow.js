#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
// === scripts/test-t2005-radius-grow.js — T2005 마을 반경이 자란다(`T2005_RADIUS_GROW` 켬 기본 · 되돌림 `=0` · T2026 · S16 T1991 회부 1) ===
//   정본 함수를 그대로 부른다(`__labProbe._t2005Probe.wrap` · `_t740Probe.setup/serialize/restore`) — 반경 식을 하네스가 다시 적지 않고 값만 본다.
//   ① 끔 기본(env 없는 자식) · 끔 = 행이 서도 반경 그대로 · 다시 뜨면 저장 값 그대로(종전)
//   ② 켬 — 집 행이 서면 반경 ≥ 그 집 + 3칸 · 가까운 행은 안 바꿈(줄지 않음) · 영토 묶음 행(더함 · 증거)도 · 뺌은 안 셈
//   ③ 켬 — 끊지 않은 판 ↔ 저장 → 다시 뜬 판의 `_maxRPx` 같음(다시 뜬 부팅 값이 더 작아도 저장 값)
//   ④ 켬 — 끔으로 돈 세계(저장 값 < 지금 행으로 잰 부팅 값)를 이으면 큰 쪽
//   미끼 둘(제품 한 곳씩):
//     nogrow  행이 서도 안 키우는 사본          → ② 빨강
//     noboot  다시 뜰 때 큰 쪽을 안 고르는 사본  → ④ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const BAITS = {
  nogrow: { file: 'server/villages.js', from: "if (r > (vil._maxRPx || 0)) { vil._maxRPx = r; _t2005Stat.grow++; }", to: "if (false) { vil._maxRPx = r; _t2005Stat.grow++; }" },
  noboot: { file: 'server/villages.js', from: "!(vil._maxRPx >= _r2005)) { vil._maxRPx = _r2005;", to: "false) { vil._maxRPx = _r2005;" },
};
const SZ = 32;
if (process.argv.includes('--worker')) {
  const bait = process.env.T2005_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      const src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      process.stderr.write('T2005_BAIT_SITES=1\n');
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  const V = require('../server/villages');
  const P = V.__labProbe._t2005Probe, T = V.__labProbe._t740Probe;
  const fv = (id, r) => ({ dbId: id, name: 'v' + id, ccx: 100, ccy: 200, econ: { name: 'v' + id, npcs: [], storage: { food: 1 } }, npcPids: [], _maxRPx: r });
  const mkdb = () => ({ insertVillageBuilding: () => 1, insertTerrSeq: () => 1 });
  const out = { on: P.ON };
  // ② 행이 설 때
  const a = fv(1, 2000); T.setup({ villages: [a], byEcon: new Map([[a.econ, a]]), byDbId: new Map([[1, a]]), zoneId: 't' });
  const db = mkdb(); P.wrap(db);
  db.insertVillageBuilding({ village_id: 1, type: 'house', cx: 170, cy: 200 });   // 70칸 → (73) × 32
  out.afterHouse = a._maxRPx;
  db.insertVillageBuilding({ village_id: 1, type: 'yard', cx: 110, cy: 200 });    // 10칸 — 안 줄어듦
  out.afterNear = a._maxRPx;
  db.insertTerrSeq(1, 100, 200, [[1, 100, 280], [-1, 100, 300]]);                 // 더함 80칸 · 뺌 100칸(안 셈) — ADD=1 · DEL=-1(terr-rows)
  out.afterSeq = a._maxRPx;
  // ③ 저장 → 다시 뜸(다시 뜬 부팅 값 = 지금 행으로 잰 값 · 여기선 더 작게 줌)
  const row = T.serialize(a.econ);
  const b = fv(2, 1500); b.econ = JSON.parse(row);
  T.setup({ villages: [b], byEcon: new Map([[b.econ, b]]), byDbId: new Map([[2, b]]), zoneId: 't' }); T.restore();
  out.resumed = b._maxRPx; out.uninterrupted = a._maxRPx;
  // ④ 끔으로 돈 세계(저장 1991) 를 지금 행 부팅 값 2336 으로 이음
  const c0 = fv(3, 1991); T.setup({ villages: [c0], byEcon: new Map([[c0.econ, c0]]), byDbId: new Map([[3, c0]]), zoneId: 't' });
  const row2 = T.serialize(c0.econ);
  const c = fv(3, 2336); c.econ = JSON.parse(row2);
  T.setup({ villages: [c], byEcon: new Map([[c.econ, c]]), byDbId: new Map([[3, c]]), zoneId: 't' }); T.restore();
  out.offWorld = c._maxRPx;
  out.stat = P.stat();
  process.stdout.write('\n@@T2005@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(env0, bait) {
  const env = Object.assign({}, process.env);
  for (const k of ['T2005_RADIUS_GROW', 'T2005_BAIT', 'T740_SIDE_KEEP']) delete env[k];
  Object.assign(env, env0); if (bait) env.T2005_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8' });
  const m = /@@T2005@@(.*)$/.exec(r.stdout || '');
  if (!m) throw new Error('worker 실패: ' + (r.stderr || '').slice(-400));
  return { o: JSON.parse(m[1]), stderr: r.stderr || '' };
}
console.log('\n=== T2005 마을 반경이 자란다 ===');
const R0 = run({ T2005_RADIUS_GROW: '0' }), R1 = run({});   // ★[T2026] 켬 기본 — env 없는 자식 = 켬 · 되돌림 `=0`
const A = {
  off: (o) => { assert.strictEqual(o.on, false); assert.strictEqual(o.afterHouse, 2000); assert.strictEqual(o.afterSeq, 2000); assert.strictEqual(o.offWorld, 1991, '끔 = 저장 값'); },
  grow: (o) => { assert.strictEqual(o.afterHouse, 73 * SZ, '집 70칸 + 3'); assert.strictEqual(o.afterNear, 73 * SZ, '가까운 행은 그대로'); assert.strictEqual(o.afterSeq, 83 * SZ, '영토 더함 80칸 + 3 · 뺌 100칸 안 셈'); },
  same: (o) => { assert.strictEqual(o.resumed, o.uninterrupted); },
  boot: (o) => { assert.strictEqual(o.offWorld, 2336, '끔 세계를 켬으로 이으면 큰 쪽'); },
};
check('① 되돌림 `=0` · 행이 서도 · 다시 떠도 종전 값', () => A.off(R0.o));
check('①b 켬 기본(env 없는 자식 = 켬)', () => assert.strictEqual(R1.o.on, true));
check('② 켬 — 집 + 3칸 · 가까운 행 그대로 · 영토 묶음 행', () => A.grow(R1.o));
check('③ 켬 — 끊지 않은 판 = 다시 뜬 판', () => A.same(R1.o));
check('④ 켬 — 끔으로 돈 세계를 이으면 지금 행 값', () => A.boot(R1.o));
function baitRed(fn) { let red = false; try { fn(); } catch (e) { red = true; } assert(red, '그 단언이 빨강이어야 한다'); }
check('미끼 nogrow — 바꾼 자리 1곳(행이 서도 안 키움): ② 빨강', () => {
  const r = run({}, 'nogrow'); assert(r.stderr.includes('T2005_BAIT_SITES=1')); baitRed(() => A.grow(r.o)); });
check('미끼 noboot — 바꾼 자리 1곳(다시 뜰 때 큰 쪽 안 고름): ④ 빨강', () => {
  const r = run({}, 'noboot'); assert(r.stderr.includes('T2005_BAIT_SITES=1')); baitRed(() => A.boot(r.o)); });
console.log(`=== 결과: ${pass} PASS / ${fail} FAIL ===`);
process.exit(fail ? 1 : 0);
