#!/usr/bin/env node
// @regress
// @bait 3
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다
// === scripts/test-t2002-roof-anywhere.js — T2002 마을 집 "지붕 아래"가 플레이어가 곁에 있나와 무관하다(손잡이 `T2002_ROOF_ANYWHERE` · ★[T2009] 켬 기본 · 끔 = `=0` 되돌림) ===
//   뿌리(카드 표 `계측/T2002_2026-12-09/읽는자리_표.md`): 바닥 행 조회가 활성 청크에 두 겹으로 묶임 —
//     ㉠ `findFloorTile` 이 벽 격자 `qtColl`(활성 청크)만 본다 ㉡ 바닥 행 자체가 청크가 켜질 때만 DB → 메모리로 올라오고 꺼질 때 내려간다(T1867 색인도 곁에서만 행을 찾음).
//   판(제품 길 그대로): 마을 움집 바닥 행 6×4(`hut` 태그)를 **DB 에만** 쓴다(라이브의 꺼진 청크 꼴) → [먼] 플레이어 0 → [곁] 플레이어가 집 안에 섬(`updateActiveChunks` 가
//     청크를 켜며 DB 에서 행을 올림) → [떠남] 플레이어가 나감(`deactivateChunk` 가 행을 내림). 세 때에 같은 집 안 자리의 값:
//     불 지붕 몫(`_ffRoofFn` · T1565) · 몸 지붕 몫(`_t1438Roof(몸, true)` · T1438 — 마을 몸 추위 길 그 부름) · 마을 몸 집 안(`_t1867Indoor` · T1518) ·
//     상자 실내 완충(`_t1438PlaceFields(상자, 'chest_in').w` · T1438) · 바닥 걸음 곱(`_t1536WalkMul` · T1536).
//   마을 집 지붕 값은 마을 쪽(`SimVillages.t1438HouseAt`)을 0.4 로 세워 둔다(존 쪽 고침은 "어느 집인가"를 찾는 길 — 마을 쪽 낡음은 안 만진다).
//   ① 켬 — 먼 = 곁 = 떠남(불 1 · 몸 0.4 · 집 안 참 · 상자 w 0.16)
//     ★[T2083] 불 지붕 몫은 낡음(`T1438_DECAY`) 끔 판에서 실내 1 · 밖 0(몸 indoorF 없는 갈래와 같은 값 — 이엉 · 마을 집 지붕 값을 안 읽는다).
//       이 판은 낡음 끔이라 불 0.4 → 1 · 끔 ③ 의 곁 0.4 → 1(먼 · 떠남 0 ↔ 곁 1 — 묶임을 재는 뜻은 그대로) · ⑧ 글자 `_t2083Roof`.
//   ② 켬 — 마당(발자국 밖) 불은 세 때 다 0(밖은 밖)
//   ③ 끔 — 종전처럼 갈린다(먼 · 떠남 불 0 ↔ 곁 1) = 이 하네스가 재는 묶임이 실제로 있다
//   ④ 곁 값은 끔 · 켬 같다(곁에선 `findFloorTile` 이 먼저 같은 행을 찾음)
//   ⑤ 끔 — DB 길 부름 0(`_t2002S.ask`) · 켬은 먼 때에 부름 > 0
//   ⑥ 켬 — 플레이어가 깐 바닥(태그 없음 · 꺼진 청크)은 DB 길이 안 집는다(플레이어 방은 이 카드 밖 · 설계 한 장)
//   ⑦ 바닥 걸음 곱 — 마을 바닥은 낡지 않아 세 때 다 1(끔 · 켬) — 고침 대상 아님(표 · PM 읽음 ① 의 셋째 자리)
//   ⑧ 글자 — `isIndoorAt` 몸통 종전 그대로 · 끔 갈래는 종전 함수(`findFloorTile` · `isIndoorAt`) · [T2009] 미설정 = 켬
//   미끼 둘(제품 한 곳씩 · 바꾼 자리 1곳):
//     db   메모리에 없으면 DB 를 안 봄(T1867 색인 그대로)   → ① 빨강
//     gate 손잡이 문을 뺌(끔에서도 DB 길)                     → 끔 판 ③ · ⑤ 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const ZF = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  db: { from: "(T2002_ROOF_ANYWHERE ? _t2002DbFloor(cx, cy, f) : null);", to: "null;" },
  gate: { from: "(T2002_ROOF_ANYWHERE ? _t2002DbFloor(cx, cy, f) : null);", to: "_t2002DbFloor(cx, cy, f);" },
};
const ISINDOOR = "function isIndoorAt(p) {\n  try {\n    const cx = Math.floor(p.x / 32), cy = Math.floor(p.y / 32);\n    if (T526_VILLAGE_INDOOR) return Rooms.underRoofAt(cx, cy, p.floor || 0);\n    return !!Rooms.roomAt(cx, cy, p.floor || 0);\n  } catch (e) { return false; }\n}";
if (process.argv.includes('--worker')) {
  const bait = process.env.T2002_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== ZF) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      process.stderr.write('T2002_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const TMP = require('./lib-tmp').dir('t2002') + '/w.db';
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38760)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(ZF).__t2002Bind();
  const S = H.BUILDING_SIZE, hx = 2000, hy = 2000, R = [hx - 5, hy - 5, hx, hy - 2];   // 움집 6×4(`_vbFootprint` 그 꼴)
  H.SimVillages.t1438HouseAt = (r) => (Array.isArray(r) && r.join(',') === R.join(',') ? { roof: 0.4, frame: 0.8 } : null);
  const row = (x, y, data, own) => H.db.insertBuilding({ type: 'floor', owner_id: own, owner_name: 'T2002', x: x * S + S / 2, y: y * S + S / 2, data: JSON.stringify(Object.assign({ floor: 0 }, data)) });
  for (let x = R[0]; x <= R[2]; x++) for (let y = R[1]; y <= R[3]; y++) row(x, y, { hut: R.slice() }, 'npc_simvil_1');   // DB 에만(꺼진 청크 꼴)
  const PF = [hx + 30, hy + 30]; row(PF[0], PF[1], {}, 'player_x');   // ⑥ 플레이어가 깐 바닥 하나(태그 없음)
  const at = (cx, cy, o) => Object.assign({ x: cx * S + S / 2, y: cy * S + S / 2, floor: 0 }, o || {});
  const fire = at(hx - 3, hy - 4, { id: 't2002f', type: 'campfire' }), yard = at(hx - 3, hy + 2, { id: 't2002y', type: 'campfire' });
  const npc = at(hx - 3, hy - 4, { pid: 't2002n', isNpc: true, simVillageId: 1 }), chest = at(hx - 2, hy - 3, { id: 't2002c', type: 'chest' });
  const pfl = at(PF[0], PF[1], { id: 't2002p', type: 'campfire' });
  const read = (tag) => ({ tag, act: H.activeN(), fire: H.ffRoof(fire), yard: H.ffRoof(yard), body: H._t1438Roof(npc, true), in1867: H._t1867Indoor(npc),
    chestW: +H._t1438PlaceFields(chest, 'chest_in').w.toFixed(6), walk: H._t1536WalkMul(Object.assign({}, npc)), pfloor: H._t2002Indoor(pfl), ask: H._t2002S.ask });
  const out = { on: H.T2002_ROOF_ANYWHERE };
  H.updateActive(); H.rebuildSpatial(); out.far = read('먼');
  H.players.set('t2002pl', at(hx - 3, hy - 4, { pid: 't2002pl', isNpc: false, hp: 100, inventory: {} }));
  H.updateActive(); H.rebuildSpatial(); out.near = read('곁');
  H.players.delete('t2002pl'); H.updateActive(); H.rebuildSpatial(); out.gone = read('떠남');
  const z = fs.readFileSync(ZF, 'utf8');
  out.text = { isIndoor: z.split(ISINDOOR).length - 1, off1: z.includes('return (f || !T2002_ROOF_ANYWHERE) ? f : _t2002VilFloor(cx, cy, fl);'),
    off2: z.includes('let _ffRoofFn = (b) => _t2083Roof(b, T2002_ROOF_ANYWHERE ? _t2002Indoor(b) : isIndoorAt(b));'), knob: /const T2002_ROOF_ANYWHERE = process\.env\.T2002_ROOF_ANYWHERE !== '0';/.test(z) };
  console.log = _l;
  process.stdout.write('@@T2002@@' + JSON.stringify(out));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env); delete env.T2002_ROOF_ANYWHERE; delete env.T2002_BAIT;
  if (flag != null) env.T2002_ROOF_ANYWHERE = flag; if (bait) env.T2002_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 240000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T2002@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
const T3 = (o) => [o.far, o.near, o.gone];
const show = (o, k) => T3(o).map((x) => `${x.tag} ${x[k]}`).join(' · ');
const A = {
  '① 켬 — 먼 = 곁 = 떠남(불 지붕 몫 · 몸 지붕 몫 · 마을 몸 집 안 · 상자 실내 완충)': (on) => {
    for (const k of ['fire', 'body', 'in1867', 'chestW']) { const v = T3(on).map((x) => x[k]); assert(v.every((x) => x === v[0]), `${k}: ${show(on, k)}`); }
    assert(on.far.fire === 1 && on.far.body === 0.4 && on.far.in1867 === true && Math.abs(on.far.chestW - 0.16) < 1e-9, '값 ' + JSON.stringify(on.far));
    assert(on.far.act === 0 && on.near.act > 0 && on.gone.act === 0, `활성 청크 ${show(on, 'act')}`); },
  '② 켬 — 마당(발자국 밖) 불은 세 때 다 0': (on) => { assert(T3(on).every((x) => x.yard === 0), show(on, 'yard')); },
  '③ 끔 — 종전처럼 갈린다(먼 · 떠남 불 0 ↔ 곁 1) = 묶임이 실제로 있다': (on, off) => {
    assert(off.far.fire === 0 && off.gone.fire === 0 && off.near.fire === 1, show(off, 'fire')); assert(off.gone.in1867 === false && off.near.in1867 === true, show(off, 'in1867')); },
  '④ 곁 값은 끔 · 켬 같다': (on, off) => { for (const k of ['fire', 'yard', 'body', 'in1867', 'chestW', 'walk']) assert.strictEqual(on.near[k], off.near[k], k); },
  '⑤ 끔 — DB 길 부름 0 · 켬은 먼 때 부름 > 0': (on, off) => { assert.strictEqual(off.gone.ask, 0, `끔 ${off.gone.ask}`); assert(on.far.ask > 0, `켬 ${on.far.ask}`); },
  '⑥ 켬 — 플레이어가 깐 바닥(태그 없음 · 꺼진 청크)은 DB 길이 안 집는다': (on) => { assert(T3(on).every((x) => x.pfloor === false), show(on, 'pfloor')); },
  '⑦ 바닥 걸음 곱 — 마을 바닥은 낡지 않아 세 때 다 1(끔 · 켬 · 고침 대상 아님)': (on, off) => { assert(T3(on).concat(T3(off)).every((x) => x.walk === 1), show(on, 'walk') + ' / ' + show(off, 'walk')); },
  '⑧ 글자 — isIndoorAt 몸통 종전 그대로 · 끔 갈래는 종전 함수 · [T2009] 미설정 = 켬': (on, off, unset) => { const t = on.text; assert(t.isIndoor === 1 && t.off1 && t.off2 && t.knob, JSON.stringify(t)); assert(unset && unset.on === true, '미설정 손잡이 ' + (unset && unset.on)); },
};
const ON = run('1'), OFF = run('0'), UNSET = run(null);
check('일꾼 둘 rc 0 · 손잡이 켬 · 끔', () => { assert(ON.o && OFF.o, '일꾼 출력: ' + (ON.stderr + OFF.stderr).slice(-600)); assert.strictEqual(ON.o.on, true); assert.strictEqual(OFF.o.on, false); });
if (ON.o && OFF.o) for (const k of Object.keys(A)) check(k, () => A[k](ON.o, OFF.o, UNSET.o));
if (ON.o) console.log(`     켬: 불 ${show(ON.o, 'fire')} · 몸 ${show(ON.o, 'body')} · 상자 w ${show(ON.o, 'chestW')}`);
if (OFF.o) console.log(`     끔: 불 ${show(OFF.o, 'fire')} · 몸 ${show(OFF.o, 'body')} · 상자 w ${show(OFF.o, 'chestW')} · 집 안 ${show(OFF.o, 'in1867')}`);
function baitRed(bait, key, flag) {
  const B = run(flag === undefined ? '1' : flag, bait); assert(/T2002_BAIT_SITES=1/.test(B.stderr), '미끼 자리 1곳 ' + B.stderr.slice(-300)); assert(B.o, '미끼 일꾼 출력');
  let red = false; try { const f = A[Object.keys(A).find((k) => k.startsWith(key))]; if (flag === '0') f(ON.o, B.o); else f(B.o, OFF.o); } catch (e) { red = true; } assert(red, key + ' 이 초록');
}
check('미끼 db — 바꾼 자리 1곳(메모리에 없으면 DB 를 안 봄 · T1867 색인 그대로): ① 빨강', () => baitRed('db', '①'));
check('미끼 gate — 바꾼 자리 1곳(손잡이 문을 뺌 · 끔에서도 DB 길): 끔 판 ③ 빨강', () => baitRed('gate', '③', '0'));
check('미끼 gate — 바꾼 자리 1곳(같은 사본): 끔 판 ⑤ 빨강(DB 길 부름 > 0)', () => baitRed('gate', '⑤', '0'));
console.log(`\n${pass} / ${fail}`);
process.exit(fail ? 1 : 0);
