#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다
// === scripts/test-t2249-floor-memo.js — T2002 바닥 메모를 DB 쓰기가 닿은 칸만 지운다(T2249 · 값 무변 · 손잡이 없음) ===
//   까닭(S3 T2246 실제 시계): 메모가 `buildings.ver`(메모리 건물 표의 아무 쓰기 — 청크 켜고 끔 포함)로 통째로 비워져 추위 쓸기에서 몸마다 DB 를 다시 읽었다.
//   판(존 하나 · 마을 끔 · `__t2002Bind`): 칸 6×6 둘레(두 마을 집터 — 하나는 플레이어가 와서 청크가 켜지고 꺼지는 곳, 하나는 늘 꺼진 곳)에서
//     씨 고정 난수로 바닥 넣기(태그 있음 · 없음 · 층 0 · 1) · 데이터 바꾸기(태그 · 층) · 헐기 · 청크 켬 · 끔(플레이어 옴 · 감) · 날 바뀜 · 다른 칸 벽 넣기를 섞고,
//     쓰기마다 칸 셋을 물어 ㉠ 메모 답(`_t2002DbFloor`) ↔ 메모 없이 DB 를 바로 읽은 답(같은 거름 — 하네스가 다시 씀)을 견준다.
//   ① ㉠ 그림자 견줌 — 물음 천 넘게 · 다름 0 · 쓰기 갈래마다 한 번 넘게 섞임(자명 통과 금지)
//   ② ㉡ 청크 켬 · 끔 뒤 DB 조회 — 꺼진 칸 몸 N 을 물은 뒤 청크를 켜고 끄고 다시 물음: DB 조회 0(옛 코드 = N)
//   ③ ㉢ 날이 바뀌면 통째로(종전 그대로) — 다시 물음이 N 번 DB
//   ④ 글자 — 문 셋 감쌈 · 날 SQL 지움 일곱 자리 `_t2002Drop()` · 메모 비움이 `buildings.ver` 를 안 읽음
//   미끼 둘(제품 한 곳씩 · 바꾼 자리 1곳):
//     ver    메모를 종전처럼 `buildings.ver` 로 통째 비움        → ② 빨강
//     nodrop 데이터 바꾸기 문이 칸을 안 지움                     → ① 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const ZF = path.join(ROOT, 'server', 'zone.js');
const BAITS = {
  ver: { from: "  if (_t2002Memo.day !== day) { _t2002Memo.m.clear(); _t2002Memo.day = day; }", to: "  if (_t2002Memo.day !== day || _t2002Memo.ver !== buildings.ver) { _t2002Memo.m.clear(); _t2002Memo.day = day; _t2002Memo.ver = buildings.ver; }" },
  nodrop: { from: "  db.updateBuildingData = function (id) { const r = _upd.apply(this, arguments); const o = _xyOf(id); _t2002Drop(o && o.x, o && o.y); return r; };", to: "  db.updateBuildingData = function (id) { return _upd.apply(this, arguments); };" },
};
if (process.argv.includes('--worker')) {
  const bait = process.env.T2249_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== ZF) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      process.stderr.write('T2249_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const TMP = require('./lib-tmp').dir('t2249') + '/w.db';
  Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38790)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
  delete process.env.T2002_ROOF_ANYWHERE;
  const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const H = require(ZF).__t2002Bind();
  const S = H.BUILDING_SIZE; let DAY = 100; H.SimVillages.econDay = () => DAY;
  //   씨 고정 난수(mulberry32)
  let sd = 2249; const rnd = () => { sd |= 0; sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const HOMES = [[2000, 2000], [2600, 2400]];   // 앞 = 플레이어가 와서 청크가 켜지는 집터 · 뒤 = 늘 꺼진 집터
  const CELLS = []; for (const [hx, hy] of HOMES) for (let dx = 0; dx < 6; dx++) for (let dy = 0; dy < 6; dy++) CELLS.push([hx + dx, hy + dy]);
  //   메모 없이 바로 읽은 답 — 제품 `_t2002DbFloor` 거름 그대로(DB 칸 렉트 · floor · 층 · 칸 · 마을 태그 `isVillageTaggedBuilding`)
  const tagged = (b) => !!(b && (b.sim || (b.data && (b.data.hut || b.data.bld || b.data.gran))));
  const direct = (cx, cy, f) => {
    for (const row of H.db.getBuildingsInRect(cx * S, cy * S, (cx + 1) * S, (cy + 1) * S) || []) {
      if (row.type !== 'floor') continue; let d = null; try { d = row.data ? JSON.parse(row.data) : null; } catch (e) { d = null; }
      const fl = (d && typeof d.floor === 'number') ? d.floor : 0;
      if (fl !== f || Math.floor(row.x / S) !== cx || Math.floor(row.y / S) !== cy) continue;
      const b = { id: `b${row.id}`, type: 'floor', x: row.x, y: row.y, floor: fl, data: d }; if (!tagged(b)) continue; return b;
    }
    return null;
  };
  const J = (b) => b ? JSON.stringify([b.id, b.x, b.y, b.floor, b.data]) : 'null';
  const ids = [];   // DB id 들
  const ops = { ins: 0, upd: 0, del: 0, on: 0, off: 0, day: 0, wall: 0 };
  let asks = 0, diff = 0, ex = null;
  const ask = (n) => { for (let i = 0; i < n; i++) { const [cx, cy] = pick(CELLS), f = rnd() < 0.8 ? 0 : 1; const a = J(H._t2002DbFloor(cx, cy, f)), b = J(direct(cx, cy, f)); asks++; if (a !== b) { diff++; if (!ex) ex = { cx, cy, f, memo: a, db: b, ops: Object.assign({}, ops) }; } } };
  const dataOf = () => { const r = rnd(), d = { floor: rnd() < 0.8 ? 0 : 1 }; if (r < 0.4) d.hut = [1, 2, 3, 4]; else if (r < 0.6) d.bld = [5, 6, 7, 8]; else if (r < 0.7) d.gran = [9]; return d; };
  let near = false;
  for (let step = 0; step < 900; step++) {
    const r = rnd();
    if (r < 0.30) { const [cx, cy] = pick(CELLS); ids.push(H.db.insertBuilding({ type: 'floor', owner_id: rnd() < 0.8 ? 'npc_simvil_1' : 'player_x', owner_name: 'T2249', x: cx * S + S / 2, y: cy * S + S / 2, data: JSON.stringify(dataOf()) })); ops.ins++; }
    else if (r < 0.50 && ids.length) { const id = pick(ids); H.db.updateBuildingData(id, JSON.stringify(dataOf())); ops.upd++; }
    else if (r < 0.62 && ids.length) { const i = Math.floor(rnd() * ids.length); H.db.deleteBuilding(ids[i]); ids.splice(i, 1); ops.del++; }
    else if (r < 0.74) { const [hx, hy] = HOMES[0];
      if (!near) { H.players.set('t2249pl', { pid: 't2249pl', isNpc: false, hp: 100, inventory: {}, x: (hx + 2) * S, y: (hy + 2) * S, floor: 0 }); ops.on++; }
      else { H.players.delete('t2249pl'); ops.off++; }
      near = !near; H.updateActive(); H.rebuildSpatial(); }
    else if (r < 0.80) { DAY++; ops.day++; }
    else if (r < 0.90) { H.db.insertBuilding({ type: 'wall', owner_id: 'player_x', owner_name: 'T2249', x: (1500 + Math.floor(rnd() * 50)) * S, y: 1500 * S, data: JSON.stringify({ side: 'n' }) }); ops.wall++; }
    ask(3);
  }
  //   ② 청크 켬 · 끔 뒤 DB 조회(꺼진 집터 칸 N 을 먼저 물어 메모에 둠)
  if (near) { H.players.delete('t2249pl'); near = false; H.updateActive(); H.rebuildSpatial(); }
  const far = CELLS.slice(36); for (const [cx, cy] of far) H._t2002DbFloor(cx, cy, 0);
  const v0 = H.buildings.ver, d0 = H._t2002S.db;
  const [hx, hy] = HOMES[0]; H.players.set('t2249pl', { pid: 't2249pl', isNpc: false, hp: 100, inventory: {}, x: (hx + 2) * S, y: (hy + 2) * S, floor: 0 }); H.updateActive(); H.rebuildSpatial();
  H.players.delete('t2249pl'); H.updateActive(); H.rebuildSpatial();
  for (const [cx, cy] of far) H._t2002DbFloor(cx, cy, 0);
  const chunk = { n: far.length, db: H._t2002S.db - d0, verMoved: H.buildings.ver - v0 };
  //   ③ 날 바뀜 = 통째로
  DAY++; const d1 = H._t2002S.db; for (const [cx, cy] of far) H._t2002DbFloor(cx, cy, 0); const dayN = H._t2002S.db - d1;
  const z = fs.readFileSync(ZF, 'utf8');
  const text = { drop7: z.split('.run();  _t2002Drop();').length - 1, raw: (z.match(/db\.db\.prepare\("DELETE FROM buildings/g) || []).length,
    wrap3: /db\.insertBuilding = function \(b\) \{ const r = _ins\.apply\(this, arguments\); _t2002Drop\(b && b\.x, b && b\.y\); return r; \};/.test(z) && /db\.deleteBuilding = function \(id\) \{ const o = _xyOf\(id\); const r = _del\.apply\(this, arguments\); _t2002Drop\(o && o\.x, o && o\.y\); return r; \};/.test(z),
    noVer: !/_t2002Memo\.ver/.test(z) };
  console.log = _l;
  process.stdout.write('@@T2249@@' + JSON.stringify({ asks, diff, ex, ops, chunk, dayN, S: H._t2002S, text }));
  process.exit(0);
}
let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(bait) {
  const env = Object.assign({}, process.env); delete env.T2249_BAIT; if (bait) env.T2249_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 240000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T2249@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
console.log('\n=== T2249 바닥 메모 칸별 지움 ===');
const A = {
  '① 그림자 견줌 — 메모 답 = DB 바로 읽은 답(물음 천 넘게 · 다름 0 · 쓰기 갈래 일곱 다 섞임)': (o) => {
    assert(o.asks >= 1000, '물음 ' + o.asks); for (const k of Object.keys(o.ops)) assert(o.ops[k] >= 1, '갈래 ' + JSON.stringify(o.ops));
    assert(o.S.hit > 0 && o.S.drop > 0, '[상황] 메모 맞음 · 칸 지움이 있었다 ' + JSON.stringify(o.S));
    assert.strictEqual(o.diff, 0, '다름 ' + o.diff + ' · ' + JSON.stringify(o.ex)); },
  '② 청크 켬 · 끔 뒤 꺼진 칸 다시 물음 = DB 조회 0(종전 = N)': (o) => { assert(o.chunk.verMoved > 0, '[상황] 쓰기 판이 움직였다 ' + JSON.stringify(o.chunk)); assert.strictEqual(o.chunk.db, 0, JSON.stringify(o.chunk)); },
  '③ 날 바뀜 = 통째로(다시 물음 N 번 DB)': (o) => { assert.strictEqual(o.dayN, o.chunk.n, `날 ${o.dayN} · N ${o.chunk.n}`); },
  '④ 글자 — 문 셋 감쌈 · 날 SQL 지움 자리마다 `_t2002Drop()` · 메모가 `buildings.ver` 를 안 읽음': (o) => { const t = o.text; assert(t.wrap3 && t.noVer && t.drop7 === t.raw && t.raw >= 7, JSON.stringify(t)); },
};
const R = run();
check('일꾼 rc 0', () => assert(R.o, '출력: ' + R.stderr.slice(-800)));
if (R.o) { for (const k of Object.keys(A)) check(k, () => A[k](R.o)); console.log(`     물음 ${R.o.asks} · 쓰기 ${JSON.stringify(R.o.ops)} · 메모 ${JSON.stringify(R.o.S)} · 청크 ${JSON.stringify(R.o.chunk)}`); }
function baitRed(bait, key) {
  const B = run(bait); assert(/T2249_BAIT_SITES=1/.test(B.stderr), '미끼 자리 1곳 ' + B.stderr.slice(-300)); assert(B.o, '미끼 일꾼 출력');
  let red = false; try { A[Object.keys(A).find((k) => k.startsWith(key))](B.o); } catch (e) { red = true; } assert(red, key + ' 이 초록');
}
check('미끼 ver — 바꾼 자리 1곳(메모를 종전처럼 buildings.ver 로 통째 비움): ② 빨강', () => baitRed('ver', '②'));
check('미끼 nodrop — 바꾼 자리 1곳(데이터 바꾸기 문이 칸을 안 지움): ① 빨강', () => baitRed('nodrop', '①'));
console.log(`\n${pass} / ${fail}`);
process.exit(fail ? 1 : 0);
