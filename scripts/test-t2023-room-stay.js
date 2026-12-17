#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2023-room-stay.js — 플레이어가 자리를 떠도 제 집은 "방"으로 남는다(T2023 · 손잡이 `T2023_ROOM_STAY` 켬 기본 · T2033 · `=0` 끔) ==========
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
//   판 c(봇 판 · 새 DB): ⑧ 운영 접속 길로 들어온 봇이 집을 짓고 멀리 갔다 돌아옴 — 활성 청크 격자(`qtColl`)가 선 존에서 곁 = 멀리 = 돌아옴 · 멀리 있는 동안 다시 판정해도 같음(표 갈래 탐)
//   판 b(같은 DB 로 다시 뜸 · 청크 안 켬): ⑦ 첫 `roomsFlush`(첫 틱) 뒤 ① 집 · ⑤ 2층 방이 섬 = 다시 띄움(켬) · 끔은 밖 · ⑥ 집은 없음
//   판 v(새 DB · T2033 덧): ⑨ 서쪽 변 둘이 이웃 마을 벽(`npc_9` DB 행 · T1989 표 밖)인 2 × 2 플레이어 방 — 청크가 꺼진 사이 그 방 바닥이 DB 문으로 바뀌어 다시 판정돼도 방(그 칸 DB 행을 봄)
// 미끼: ㉠ 끔 팔(종전)은 ② ④ ⑤ ⑦ 이 밖 · ㉡ 켬인데 ⓐ 남김 갈래를 끈 사본(`false &&`) → ② 가 밖 · ㉢ 켬인데 덧 DB 변 갈래를 끈 사본 → ⑨ 가 밖
// 숫자 하나 박지 않음(세계 수 무관 · 켬 = 손잡이 미설정 · 끔 = `T2023_ROOM_STAY=0`(T2033) · T1989 는 켬 기본 그대로)
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010 에 붙지 않게
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');   // [T1383] 미끼 사본의 바꾼 자리를 센다
const ROOT = path.join(__dirname, '..');
const ZFILE = path.join(ROOT, 'server', 'zone.js');
const BAIT_AT = ['    if (T2023_ROOM_STAY && _t2023Ok(b)) { _t2023.st.keepRoom++; continue; }', '    if (false && T2023_ROOM_STAY && _t2023Ok(b)) { _t2023.st.keepRoom++; continue; }   // 미끼 ㉡ — 꺼지는 청크의 플레이어 방도 지운다(종전)'];
const BAIT_V = ['  if (roomMode && T2023_ROOM_STAY && !_t2033Live(cx, cy) && _t2033DbEdge(cx, cy, side, floor)) return true;', '  if (false && roomMode && T2023_ROOM_STAY && !_t2033Live(cx, cy) && _t2033DbEdge(cx, cy, side, floor)) return true;   // 미끼 ㉢'];
function baitHook(on, at) {
  if (!on) return;
  const BA = at || BAIT_AT;
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === ZFILE) {
      const n = LB.count(content, BA[0]);
      if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
      content = content.replace(BA[0], BA[1]);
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
// ── 봇 판(판 c) — 운영 접속 길(가짜 소켓 · `wss.emit('connection')`)으로 플레이어 하나가 들어와 활성 청크 격자(`qtColl`)가 선 존에서
//   집을 짓고(운영 짓기 문 · 그 플레이어 몸) → 청크가 꺼질 만큼 멀리 갔다가(몸 자리를 옮김) → 돌아온다. 틱 · 활성 청크 · 방 재판정은 다 운영 틱이 한다.
//   멀리 있는 동안 그 집 바닥 한 칸을 DB 문으로 다시 써(같은 글자) 둘레를 다시 판정시킨다 → 바닥 표 갈래(`findFloorTile` 표 길)를 탔는지 센다.
function botChild(dbFile, bait) {
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(39740));
  process.env.DB_PATH = dbFile;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  baitHook(bait === 'bait');
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE);
  console.log = _log;
  const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
  const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
  const out = { on: B.T2023_ROOM_STAY, phase: 'c' };
  const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const EE = require('events');
  const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); };
  ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {};
  const ans = (x, y, f) => { const r = B.Rooms.roomAt(x, y, f | 0); const p = { x: x * S + S / 2, y: y * S + S / 2, floor: f | 0 }; const ind = B.isIndoorAt(p); return { id: r ? r.id : null, n: r ? r.cells.size : 0, in: ind, roof: B._t1438Roof(p, ind) }; };
  const open = (x, y, w, h) => { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; };
  (async () => {
    B.wss.emit('connection', ws, { url: '/?username=&name=t2023bot&color=%23a0a0a0', headers: { host: 'localhost', 'user-agent': 't2023' }, socket: ws._socket, method: 'GET' });
    let p = null; for (let i = 0; i < 400 && !p; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) p = q; }
    if (!p) return done({ err: '봇이 안 들어옴' });
    let P = null;
    for (let ky = 4; ky < CM.colsY - 4 && !P; ky++) for (let kx = 4; kx < CM.colsX - 16 && !P; kx++) { const x = kx * cs + 10, y = ky * cs + 10; if (open(x, y, 5, 5) && !blk(x + 12 * cs, y)) P = [x, y]; }
    if (!P) return done({ err: '자리 못 찾음' });
    const [x0, y0] = P, kOf = (x, y) => CM.keyOf(Math.floor(x / cs), Math.floor(y / cs)), K = kOf(x0, y0);
    const at = (x, y) => { p.x = x * S + S / 2; p.y = y * S + S / 2; p.floor = 0; };
    p.toolItems = (p.toolItems || []).concat([{ id: 't23h', type: 'hammer', d: 99999 }]); p.equipped = 't23h';
    at(x0 + 2, y0 + 2);
    for (let i = 0; i < 200 && !B.activeKeys().has(K); i++) await sleep(25);
    const bld = (t, x, y, side) => { const ox = p.x, oy = p.y; p.x = x * S + S / 2; p.y = y * S + S / 2; const r = !!B._tryBuildAt(p, t, 0, side || null, null, { skipCost: true, atX: p.x, atY: p.y }); p.x = ox; p.y = oy; return r; };
    let n = 0;
    for (let dy = 0; dy < 5; dy++) for (let dx = 0; dx < 5; dx++) n += bld('floor', x0 + dx, y0 + dy) ? 1 : 0;
    for (let dx = 0; dx < 5; dx++) { n += bld('wall', x0 + dx, y0, 'N') ? 1 : 0; if (dx !== 2) n += bld('wall', x0 + dx, y0 + 5, 'N') ? 1 : 0; }
    for (let dy = 0; dy < 5; dy++) { n += bld('wall', x0 - 1, y0 + dy, 'E') ? 1 : 0; n += bld('wall', x0 + 4, y0 + dy, 'E') ? 1 : 0; }
    n += bld('door', x0 + 2, y0 + 5, 'N') ? 1 : 0;
    out.built = n;
    await sleep(400);
    out.near = ans(x0 + 1, y0 + 1, 0); out.qt = B.qtCollOn(); out.act0 = B.activeKeys().has(K);
    //   멀리 — 청크가 꺼질 때까지
    at(x0 + 2 + 12 * cs, y0 + 2);
    for (let i = 0; i < 400 && B.activeKeys().has(K); i++) await sleep(25);
    await sleep(300);
    out.act1 = B.activeKeys().has(K); out.mem1 = [...B.buildings.values()].some((b) => b.ownerId === p.playerId && b.type === 'floor');
    out.away = ans(x0 + 1, y0 + 1, 0);
    const h0 = B._t2023.st.hit, e0 = B._t1989.st.hit;
    const fr = B.db.db.prepare("SELECT id, data FROM buildings WHERE type = 'floor' AND owner_id = ? LIMIT 1").get(p.playerId);
    if (fr) B.db.updateBuildingData(fr.id, fr.data);   // 같은 글자 — 둘레 다시 판정(운영 틱 `roomsFlush`)
    await sleep(400);
    out.away2 = ans(x0 + 1, y0 + 1, 0); out.qt2 = B.qtCollOn(); out.hitF = B._t2023.st.hit - h0; out.hitW = B._t1989.st.hit - e0; out.touch = B._t2023.st.touch;
    //   돌아옴
    at(x0 + 2, y0 + 2);
    for (let i = 0; i < 400 && !B.activeKeys().has(K); i++) await sleep(25);
    await sleep(500);
    out.act2 = B.activeKeys().has(K); out.mem2 = [...B.buildings.values()].some((b) => b.ownerId === p.playerId && b.type === 'floor');
    out.back = ans(x0 + 1, y0 + 1, 0);
    done(out);
  })().catch((e) => done({ err: String(e && e.stack || e).slice(0, 400) }));
}
// 판 v — 마을 벽에 기댄 플레이어 방(T2033 덧)
function vilChild(dbFile, bait) {
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(39760));
  process.env.DB_PATH = dbFile;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  baitHook(bait === 'baitv', BAIT_V);
  const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
  const Zone = require(ZFILE);
  console.log = _log;
  const done = (o) => { process.stdout.write('@@' + JSON.stringify(o) + '\n'); process.exit(0); };
  try {
    const B = Zone.__t2023Bind(), H = Zone.__testBind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
    const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
    const A = { playerId: 'test_A', name: 'A', ws: { readyState: 1, send: () => {} }, x: 0, y: 0, floor: 0, inventory: {}, vp: 0, hunger: 100, thirst: 100, toolItems: [{ id: 'h1', type: 'hammer', d: 999 }], equipped: 'h1' };
    const bld = (t, x, y, side) => { A.x = x * S + S / 2; A.y = y * S + S / 2; return !!B._tryBuildAt(A, t, 0, side || null, null, { skipCost: true, atX: A.x, atY: A.y }); };
    let P = null;
    for (let ky = 3; ky < CM.colsY - 5 && !P; ky++) for (let kx = 3; kx < CM.colsX - 5 && !P; kx++) { const x = kx * cs + 8, y = ky * cs + 8; let ok = true; for (let dy = -2; dy < 5 && ok; dy++) for (let dx = -2; dx < 5 && ok; dx++) if (blk(x + dx, y + dy)) ok = false; if (ok) P = [x, y]; }
    const [x, y] = P, ck = [Math.floor(x / cs), Math.floor(y / cs)];
    const room = () => { const r = B.Rooms.roomAt(x, y, 0); return r ? { id: r.id, n: r.cells.size } : { id: null, n: 0 }; };
    const out = { on: B.T2023_ROOM_STAY, phase: 'v' };
    let built = 0;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) built += bld('floor', x + dx, y + dy);
    for (const dx of [0, 1]) { built += bld('wall', x + dx, y, 'N'); built += bld('wall', x + dx, y + 2, 'N'); }
    built += bld('wall', x + 1, y, 'E'); built += bld('wall', x + 1, y + 1, 'E');
    for (const dy of [0, 1]) B.db.insertBuilding({ type: 'wall', owner_id: 'npc_9', owner_name: '마을', x: (x - 1) * S, y: (y + dy) * S, data: JSON.stringify({ side: 'E' }) });
    out.built = built;
    B.deactivateChunk(ck[0], ck[1], new Set()); B.activateChunk(ck[0], ck[1]); B.roomsFlush(); B.roomsFlush();
    out.near = room();
    B.deactivateChunk(ck[0], ck[1], new Set()); B.roomsFlush(); out.away = room();
    const fr = B.db.db.prepare("SELECT id,data FROM buildings WHERE type='floor' AND owner_id='test_A' LIMIT 1").get();
    const e0 = B._t2023.st.dbEdgeHit, t0 = B._t2023.st.touch;
    B.db.updateBuildingData(fr.id, fr.data); B.roomsFlush();
    out.touched = room(); out.touch = B._t2023.st.touch - t0; out.dbHit = B._t2023.st.dbEdgeHit - e0;
    done(out);
  } catch (e) { done({ err: String(e && e.stack || e).slice(0, 400) }); }
}
if (process.argv[2] === 'child') { if (process.argv[3] === 'v') vilChild(process.argv[4], process.argv[5]); else if (process.argv[3] === 'c') botChild(process.argv[4], process.argv[5]); else zoneChild(process.argv[3], process.argv[4], process.argv[5]); return; }

// ── 어미 ─────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const TMPD = require('./lib-tmp').dir('t2023');
function run(arm, phase, db) {
  const env = Object.assign({}, process.env); delete env.T2023_ROOM_STAY; delete env.T1989_WALL_STAY;
  if (arm === 'off') env.T2023_ROOM_STAY = '0';   // [T2033] 켬 기본 — 켬 · 미끼 팔은 미설정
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
  const c = run(name, 'c', db);
  for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  const v = run(name, 'v', db);
  for (const f of [db, db + '-wal', db + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  return { a, b, c, v };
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

console.log('\n판 c — 플레이어 봇이 접속한 존(활성 청크 격자 `qtColl` · 운영 틱) — 켬');
const c = ON.c, oc = OFF.c;
ok(!c.err && !oc.err && c.built === 45 && c.qt === true && c.act0 === true && c.act1 === false && c.mem1 === false && c.act2 === true && c.mem2 === true,
  '[전제] 봇이 운영 접속 길로 들어와 집을 지었고 · 격자가 섰고 · 멀리 가니 그 청크가 꺼지고 집이 메모리에서 내려갔고 · 돌아오니 다시 켜졌다', `${c.err || ''}${oc.err || ''} 지음 ${c.built} · 격자 ${c.qt} · 켬 ${c.act0}→${c.act1}→${c.act2} · 메모리 ${c.mem1}→${c.mem2}`);
ok(c.near && c.near.n === 25 && same(c.near, c.away) && same(c.near, c.back), '⑧ ★★봇 판 곁 = 멀리 = 돌아옴 — 같은 방 · 집 안 · 지붕 몫', `${sh(c.near)} · ${sh(c.away)} · ${sh(c.back)}`);
ok(same(c.near, c.away2) && c.touch >= 1 && c.hitF >= 25 && c.hitW >= 1 && c.qt2 === true, '⑧ ★멀리 있는 동안 둘레를 다시 판정시켜도 같은 방 — 바닥 표 · 벽 표 갈래를 탔다(격자가 선 채로)', `${sh(c.away2)} · 바닥 표 ${c.hitF} · 벽 표 ${c.hitW} · 다시 봄 ${c.touch}`);

console.log('\n판 v — 이웃 마을 벽에 기댄 플레이어 방(T2033 덧) — 켬');
const v = ON.v, ov = OFF.v;
ok(!v.err && !ov.err && v.built === 10 && v.near && v.near.n === 4 && ov.near && ov.near.n === 4, '[전제] 바닥 4 · 벽 6(운영 짓기 문) + 서쪽 마을 벽 2(DB 행) = 곁에서 4칸 방', `${v.err || ''}${ov.err || ''} 지음 ${v.built} · ${v.near && v.near.id}(${v.near && v.near.n})`);
ok(v.away && v.away.id === v.near.id && v.touched && v.touched.id && v.touched.n === 4 && v.touch >= 1 && v.dbHit >= 1, '⑨ ★꺼진 사이 바닥이 DB 문으로 바뀌어 다시 판정돼도 방 — 표 밖 변은 그 칸 DB 행을 봄', `멀리 ${v.away && v.away.id} · 다시 판정 ${v.touched && v.touched.id}(${v.touched && v.touched.n}) · 다시 봄 ${v.touch} · DB 변 ${v.dbHit}`);
ok(ov.away && ov.away.id === null, '⑨ 끔 — 멀리 가면 밖(종전)', ov.away && ov.away.id);

console.log('\n끔 = 종전');
ok(oc.away && oc.away.id === null && same(oc.near, c.near) && same(oc.back, c.back) && oc.hitF === 0, '미끼 ㉠(봇 판) — 끔은 멀리 가면 밖 · 곁 · 돌아옴은 켬과 같음', `${sh(oc.near)} · ${sh(oc.away)} · ${sh(oc.back)}`);
ok(same(oa.a1, a.a1) && same(oa.c1, a.c1), '끔 — 곁 · 다시 켬은 켬과 같은 방', `${sh(oa.a1)} · ${sh(oa.c1)}`);
ok(oa.b1 && oa.b1.id === null && oa.b5.id === null && oa.b4.id === null && ob.e1.id === null && ob.e5.id === null && oa.t2.n === 0 && ob.t7.n === 0,
  '미끼 ㉠ — 끔 판(종전)은 꺼지면 · 다시 뜨면 밖(② ④ ⑤ ⑦ 이 켬과 갈림 = 판이 그 차이를 잡는다) · 표 0', `바꾼 자리 1(손잡이) · ${sh(oa.b1)} · ${sh(oa.b4)} · ${sh(oa.b5)} · ${sh(ob.e1)} · 표 ${oa.t2 && oa.t2.n}`);

console.log('\n미끼 ㉡ — 꺼지는 청크의 플레이어 방을 지우는 사본(켬)');
const zsrc = fs.readFileSync(ZFILE, 'utf8'), nb = LB.count(zsrc, BAIT_AT[0]);
const BT = arm('bait');
ok(nb === 1 && !BT.a.err && BT.a.on === true && BT.a.b1 && BT.a.b1.id === null && BT.c && BT.c.away && BT.c.away.id === null, '미끼 ㉡ — 켬인데 ② · ⑧ 멀리가 빨강(밖)이 된다', `바꾼 자리 ${nb} · ② ${sh(BT.a.b1)} · ⑧ ${sh(BT.c && BT.c.away)} ${BT.a.err || BT.a.baitErr || ''}`);
console.log('\n미끼 ㉢ — 덧 DB 변 갈래를 끈 사본(켬)');
const nv = LB.count(zsrc, BAIT_V[0]);
const db3 = path.join(TMPD, `w-baitv-${process.pid}.db`);
const BV = run('baitv', 'v', db3);
for (const f of [db3, db3 + '-wal', db3 + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
ok(nv === 1 && !BV.err && BV.on === true && BV.away && BV.away.id && BV.touched && BV.touched.id === null, '미끼 ㉢ — 켬인데 ⑨ 다시 판정이 빨강(밖)이 된다(멀리 남김은 그대로)', `바꾼 자리 ${nv} · 멀리 ${BV.away && BV.away.id} · 다시 판정 ${BV.touched && BV.touched.id} ${BV.err || BV.baitErr || ''}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
