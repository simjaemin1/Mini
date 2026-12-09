#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2023-room-stay.js — 플레이어가 자리를 떠도 제 집은 "방"으로 남는다(T2023 · 손잡이 `T2023_ROOM_STAY` 끔 기본) ==========
//
// ★왜 [지시 T2023 · S3 T2002 설계 한 장 ⓐ ⓒ ⓔ · PM 결정(족보 1424)] 청크가 꺼지면 `roomsDropChunk` 가 그 청크 바닥의 방을 지우고,
//   방 판정의 바닥 입력(`findFloorTile`)은 메모리만 봐서 제 집 답(`roomAt` · `isIndoorAt` · 지붕 몫)이 곁 = 방 · 멀리 = 밖으로 갈렸다.
//   켬 = 플레이어 바닥 방은 안 지움(ⓐ) · 플레이어 바닥 표(ⓒ · 닫힘은 T1989 표) · 부팅 때 DB 바닥 시드로 첫 틱에 판정(ⓔ).
// 판(운영 함수 그대로 · 사본 0 — 존 아이 · 한반도 존을 임시 DB 로 · 마을 층 끔 · 짓기는 운영 짓기 문 `_tryBuildAt` · 방 재판정은 운영 `roomsFlush`):
//   판 a(첫 부팅):
//     ① 5 × 5 집(바닥 25 · 벽 19 · 문 1) = 곁: roomAt · isIndoorAt · 지붕 몫(`_t1438Roof`)
//     ② 그 청크 끔(`deactivateChunk`) = 멀리 → 켬 ① 과 같음 · 끔 밖
//     ③ 다시 켬(`activateChunk`) → 같은 방 id(두 번 안 섬)
//     ④ 두 청크에 걸친 5 × 5 집 — 한쪽 청크만 끔 → 켬 같음 · 끔 밖
//     ⑤ 2층 방(계단 → 자동 바닥 `_parentStairId` · 층 1 벽 넷) — 끔 → 켬 같음
//     ⑥ 꺼진 사이 ④ 집 벽 하나를 DB 문(`db.deleteBuilding`)으로 지움 → 다음 판정에서 방 풀림(켬 · 끔 둘 다 밖 — 틀리게 남지 않는다)
//   판 b(같은 DB 로 다시 뜸 · 청크 안 켬): ⑦ 첫 `roomsFlush`(첫 틱) 뒤 ① 집 · ⑤ 2층 방이 섬 = 다시 띄움(켬) · 끔은 밖 · ⑥ 집은 없음
// 미끼: ㉠ 끔 팔(종전)은 ② ④ ⑤ ⑦ 이 밖 · ㉡ 켬인데 ⓐ 남김 갈래를 끈 사본(`false &&`) → ② 가 밖
// 숫자 하나 박지 않음(세계 수 무관 · 끔 = 손잡이 미설정 · T1989 는 켬 기본 그대로)
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010 에 붙지 않게
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');   // [T1383] 미끼 사본의 바꾼 자리를 센다
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAIT_AT = ['    if (T2023_ROOM_STAY && _t2023Ok(b)) { _t2023.st.keepRoom++; continue; }', '    if (false && T2023_ROOM_STAY && _t2023Ok(b)) { _t2023.st.keepRoom++; continue; }   // 미끼 ㉡ — 꺼지는 청크의 플레이어 방도 지운다(종전)'];
function baitHook(on) {
  if (!on) return;
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === ZFILE) {
      const n = LB.count(content, BAIT_AT[0]);
      if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
      content = content.replace(BAIT_AT[0], BAIT_AT[1]);
    }
    return _c.call(this, content, filename);
  };
}

// ── 존 아이 ─────────────────────────────────────────────────────────
function zoneChild(phase, dbFile, bait) {
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(39730));
  process.env.DB_PATH = dbFile;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  baitHook(bait === 'bait');
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE);
  console.log = _log;
  const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
  const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
  const out = { on: B.T2023_ROOM_STAY, wall: B.T1989_WALL_STAY, phase };
  const A = { playerId: 'test_A', name: 'A', ws: { readyState: 1, send: () => {} }, x: 0, y: 0, floor: 0, inventory: { wood: 500, stone: 500, plank: 500 }, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'h1', type: 'hammer', d: 999 }], equipped: 'h1' };
  const bld = (t, x, y, side, fl, dir) => { A.x = x * S + S / 2; A.y = y * S + S / 2; A.floor = fl || 0; return !!B._tryBuildAt(A, t, fl || 0, side || null, dir || null, { skipCost: true, atX: A.x, atY: A.y }); };
  const chunkOf = (x, y) => [Math.floor(x / cs), Math.floor(y / cs)];
  const off = (x, y) => { const [a, b] = chunkOf(x, y); B.deactivateChunk(a, b, new Set()); };
  const onC = (x, y) => { const [a, b] = chunkOf(x, y); B.activateChunk(a, b); };
  //   답 셋 — 방 id · 집 안 · 지붕 몫(곁 = 멀리 = 다시 띄움이 같아야 한다)
  const ans = (x, y, f) => { const r = B.Rooms.roomAt(x, y, f | 0); const p = { x: x * S + S / 2, y: y * S + S / 2, floor: f | 0 }; const ind = B.isIndoorAt(p); return { id: r ? r.id : null, n: r ? r.cells.size : 0, in: ind, roof: B._t1438Roof(p, ind) }; };
  const T = () => ({ n: B._t2023.byId.size, st: Object.assign({}, B._t2023.st) });
  //   자리 찾기 — 네모(가로 w · 세로 h · 둘레 1칸)가 다 뭍
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  let P1 = null, P2 = null;
  for (let ky = 3; ky < CM.colsY - 3 && !(P1 && P2); ky++) for (let kx = 3; kx < CM.colsX - 4 && !(P1 && P2); kx++) {
    const x = kx * cs + 4, y = ky * cs + 4;
    if (!P1 && open(x, y, 5, 5) && open(x + 12, y, 1, 4)) { P1 = [x, y]; continue; }
    const xb = (kx + 1) * cs - 2, yb = ky * cs + 12;   // 두 청크 — 칸 xb, xb+1 | xb+2 … (경계 xb+2)
    if (P1 && !P2 && open(xb, yb, 5, 5) && (Math.abs(ky * cs - P1[1]) > cs * 2 || Math.abs(kx * cs - P1[0]) > cs * 2)) P2 = [xb, yb];
  }
  out.P1 = P1; out.P2 = P2;
  const house = (x0, y0) => {
    let n = 0;
    for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) n += bld('floor', x0 + dx, y0 + dy) ? 1 : 0;
    for (let dx = 0; dx < 5; dx++) { n += bld('wall', x0 + dx, y0, 'N') ? 1 : 0; if (dx !== 2) n += bld('wall', x0 + dx, y0 + 5, 'N') ? 1 : 0; }
    for (let dy = 0; dy < 5; dy++) { n += bld('wall', x0 - 1, y0 + dy, 'E') ? 1 : 0; n += bld('wall', x0 + 4, y0 + dy, 'E') ? 1 : 0; }
    n += bld('door', x0 + 2, y0 + 5, 'N') ? 1 : 0;
    return n;   // 45
  };
  //   2층 방 — 계단(N) 의 자동 바닥 (sx, sy-3) 층 1 · 둘레 벽 넷
  const S2 = P1 ? [P1[0] + 12, P1[1] + 4] : null;
  const upper = () => { const [sx, sy] = S2, fy = sy - 3; const r = [bld('stair', sx, sy, null, 0, 'N'), bld('wall', sx, fy, 'N', 1), bld('wall', sx, fy + 1, 'N', 1), bld('wall', sx - 1, fy, 'E', 1), bld('wall', sx, fy, 'E', 1)]; return r.filter(Boolean).length; };
  if (!P1 || !P2) { process.stdout.write('@@' + JSON.stringify({ err: '자리 못 찾음' }) + '\n'); process.exit(0); }
  const [x1, y1] = P1, [x2, y2] = P2;
  if (phase === 'a') {
    out.built1 = house(x1, y1); out.built2 = house(x2, y2); out.builtU = upper();
    B.roomsFlush();
    out.a1 = ans(x1 + 1, y1 + 1, 0); out.a4 = ans(x2 + 1, y2 + 1, 0); out.a5 = ans(S2[0], S2[1] - 3, 1);   // ① 곁
    out.ckSame = chunkOf(x1, y1).join() === chunkOf(x1 + 4, y1 + 4).join() && chunkOf(S2[0], S2[1] - 3).join() === chunkOf(x1, y1).join();
    out.ck2 = [chunkOf(x2, y2).join(), chunkOf(x2 + 4, y2).join()];
    off(x1, y1); B.roomsFlush(); out.b1 = ans(x1 + 1, y1 + 1, 0); out.b5 = ans(S2[0], S2[1] - 3, 1); out.t2 = T();   // ② · ⑤ 멀리
    out.mem2 = [...B.buildings.values()].some((b) => b.ownerId === A.playerId && Math.floor(b.x / S) === x1 && Math.floor(b.y / S) === y1);
    onC(x1, y1); B.roomsFlush(); out.c1 = ans(x1 + 1, y1 + 1, 0); out.c5 = ans(S2[0], S2[1] - 3, 1); out.t3 = T();   // ③ 다시 켬
    off(x1, y1); B.roomsFlush();                                                                       // ① 집은 꺼진 채로 판 b 에 넘긴다
    off(x2 + 4, y2); B.roomsFlush(); out.b4 = ans(x2 + 1, y2 + 1, 0); out.b4r = ans(x2 + 4, y2 + 1, 0); // ④ 두 청크 — 오른쪽 청크만 끔
    off(x2, y2); B.roomsFlush(); out.b4b = ans(x2 + 1, y2 + 1, 0);                                    //    둘 다 끔
    //   ⑥ 꺼진 사이 벽 하나(오른쪽 E 변 (x2+4, y2+2)) 를 DB 문으로 지움
    const row = B.db.db.prepare("SELECT id FROM buildings WHERE type = 'wall' AND owner_id = ? AND x = ? AND y = ?").all(A.playerId, (x2 + 4) * S, (y2 + 2) * S);
    const wid = row.map((r) => r.id).find((id) => { const d = B.db.db.prepare('SELECT data FROM buildings WHERE id = ?').get(id); try { return JSON.parse(d.data).side === 'E'; } catch (e) { return false; } });
    out.delId = wid || null;
    if (wid) B.db.deleteBuilding(wid);
    B.roomsFlush(); out.d4 = ans(x2 + 1, y2 + 1, 0); out.t6 = T();
  } else {
    out.mem7 = [...B.buildings.values()].some((b) => b.ownerId === A.playerId);
    out.t7 = T();
    B.roomsFlush();   // 첫 틱의 방 재판정(운영은 틱 몸통 `rebuildSpatialIndex` 뒤)
    out.e1 = ans(x1 + 1, y1 + 1, 0); out.e5 = ans(S2[0], S2[1] - 3, 1); out.e4 = ans(x2 + 1, y2 + 1, 0);
    onC(x1, y1); B.roomsFlush(); out.f1 = ans(x1 + 1, y1 + 1, 0);   // 그 뒤 청크 켬 — 같은 방
  }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}
if (process.argv[2] === 'child') { zoneChild(process.argv[3], process.argv[4], process.argv[5]); return; }

// ── 어미 ─────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t2023');
function run(arm, phase, db) {
  const env = Object.assign({}, process.env); delete env.T2023_ROOM_STAY; delete env.T1989_WALL_STAY;
  if (arm !== 'off') env.T2023_ROOM_STAY = '1';
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, 'child', phase, db, arm], { cwd: ROOT, env, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  const line = String(r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `아이 결과 없음(코드 ${r.status}) ${String(r.stderr || '').slice(-400)}` };
  return JSON.parse(line.slice(2));
}
function arm(name) {
  const db = path.join(TMPD, `w-${name}-${process.pid}.db`);
  for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  const a = run(name, 'a', db), b = a.err ? { err: 'a 실패' } : run(name, 'b', db);
  for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  return { a, b };
}
const same = (p, q) => !!(p && q && p.id && p.id === q.id && p.n === q.n && p.in === q.in && p.roof === q.roof);
const sh = (o) => o ? `${o.id || '밖'}(${o.n}) 안 ${o.in} 지붕 ${o.roof}` : '—';
console.log('\n=== 플레이어가 자리를 떠도 제 집은 방 (T2023) ===');
const ON = arm('on'), OFF = arm('off');
const a = ON.a, b = ON.b, oa = OFF.a, ob = OFF.b;
ok(!a.err && !b.err && !oa.err && !ob.err, '[전제] 네 아이가 다 돌았다', [a.err, b.err, oa.err, ob.err].filter(Boolean).join(' | '));
ok(a.on === true && oa.on === false && a.wall === true && oa.wall === true, '[전제] 손잡이 — 켬 판 켬 · 끔 판 끔(T1989 벽 지킴은 둘 다 켬 기본)', `${a.on} · ${oa.on} · 벽 ${a.wall} ${oa.wall}`);
ok(a.built1 === 45 && a.built2 === 45 && a.builtU === 5 && a.ckSame === true && a.ck2 && a.ck2[0] !== a.ck2[1], '[전제] 운영 짓기 문으로 집 둘(바닥 25 · 벽 19 · 문 1) · 2층 방(계단 + 층 1 벽 넷) · ① 집과 2층 방은 한 청크 · ④ 집은 두 청크', `${a.built1} · ${a.built2} · ${a.builtU} · ${a.ck2}`);
ok(a.a1 && a.a1.id && a.a1.n === 25 && a.a1.in === true && a.a4 && a.a4.n === 25 && a.a5 && a.a5.n === 1, '[전제] ① 곁 — 세 방이 섰다(25 · 25 · 1칸)', `${sh(a.a1)} · ${sh(a.a4)} · ${sh(a.a5)}`);
ok(a.mem2 === false, '[전제] ② 청크를 끄니 집이 메모리에서 내려갔다', a.mem2);

console.log('\n판 a — 켬');
ok(same(a.a1, a.b1), '② ★★곁 = 멀리 — 청크가 꺼져도 같은 방 · 집 안 · 지붕 몫', `${sh(a.a1)} ↔ ${sh(a.b1)} · 남김 ${a.t2 && a.t2.st.keepRoom} · 바닥 표 ${a.t2 && a.t2.n}`);
ok(same(a.a1, a.c1) && same(a.a5, a.c5), '③ 다시 켬 — 같은 방 id(두 번 안 섬)', `${sh(a.c1)} · ${sh(a.c5)}`);
ok(same(a.a4, a.b4) && a.b4r && a.b4r.id === a.a4.id && same(a.a4, a.b4b), '④ ★두 청크에 걸친 집 — 한쪽만 꺼도 · 둘 다 꺼도 같은 방', `${sh(a.b4)} · ${sh(a.b4b)}`);
ok(same(a.a5, a.b5), '⑤ ★2층 방(계단 자동 바닥) — 꺼져도 같은 방', `${sh(a.a5)} ↔ ${sh(a.b5)}`);
ok(a.delId && a.d4 && a.d4.id === null && a.d4.in === false && a.t6 && a.t6.st.touch >= 1, '⑥ ★★꺼진 사이 벽 하나를 DB 문으로 지움 → 방 풀림(틀리게 남지 않는다)', `${a.delId} · ${sh(a.d4)} · 다시 봄 ${a.t6 && a.t6.st.touch}`);

console.log('\n판 b — 같은 DB 로 다시 뜸(청크 안 켬) — 켬');
ok(b.mem7 === false && b.t7 && b.t7.st.boot >= 51 && b.t7.st.seed >= 51, '[전제] 플레이어 건물은 메모리에 없고 · 부팅이 바닥 표에 올리고 시드를 넣었다', `메모리 ${b.mem7} · 부팅 ${b.t7 && b.t7.st.boot} · 시드 ${b.t7 && b.t7.st.seed}`);
ok(same(a.a1, b.e1) && same(a.a5, b.e5), '⑦ ★★곁 = 다시 띄움 — 첫 틱에 ① 집 · 2층 방이 선다', `${sh(b.e1)} · ${sh(b.e5)}`);
ok(b.e4 && b.e4.id === null, '⑦ 벽을 지운 ④ 집은 다시 떠도 밖', sh(b.e4));
ok(same(a.a1, b.f1), '⑦ 그 뒤 청크 켬 — 같은 방', sh(b.f1));

console.log('\n끔 = 종전');
ok(same(oa.a1, a.a1) && same(oa.c1, a.c1), '끔 — 곁 · 다시 켬은 켬과 같은 방', `${sh(oa.a1)} · ${sh(oa.c1)}`);
ok(oa.b1 && oa.b1.id === null && oa.b5.id === null && oa.b4.id === null && ob.e1.id === null && ob.e5.id === null && oa.t2.n === 0 && ob.t7.n === 0,
  '미끼 ㉠ — 끔 판(종전)은 꺼지면 · 다시 뜨면 밖(② ④ ⑤ ⑦ 이 켬과 갈림 = 판이 그 차이를 잡는다) · 표 0', `바꾼 자리 1(손잡이) · ${sh(oa.b1)} · ${sh(oa.b4)} · ${sh(oa.b5)} · ${sh(ob.e1)} · 표 ${oa.t2 && oa.t2.n}`);

console.log('\n미끼 ㉡ — 꺼지는 청크의 플레이어 방을 지우는 사본(켬)');
const zsrc = fs.readFileSync(ZFILE, 'utf8'), nb = LB.count(zsrc, BAIT_AT[0]);
const BT = arm('bait');
ok(nb === 1 && !BT.a.err && BT.a.on === true && BT.a.b1 && BT.a.b1.id === null, '미끼 ㉡ — 켬인데 ② 가 빨강(밖)이 된다', `바꾼 자리 ${nb} · ② ${sh(BT.a.b1)} ${BT.a.err || BT.a.baitErr || ''}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
