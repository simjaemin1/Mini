#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 5   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1492-road-slice.js — 길목 땅 선포 확인이 틱을 막지 않게(T1492 · ★재민 판정 79 · 손잡이 `T1492_ROAD_SLICE` 끔 기본 · T1440 · T1466 켬 위에서만 뜻) ====
//
// ★왜: T1466 이 판정 CPU 를 64 → 3 s 로 줄였어도 판정 몫(16 ms) 안의 덩어리 하나가 틱을 0.3 ~ 1 s 막았다(진단 — 줄 당기기 953 ms · 끊김 보기 358 ms).
//   켬 = 그 덩어리들이 몫 안에서 선다(같은 차례 · 같은 값) · 같은 판정 안 셈을 기억 · 도는 도중 세계가 바뀌면 바뀐 곳에 안 닿는 셈만 넘기고 다시 · 확인 중인 칸에는 남이 겹쳐 선포를 못 한다.
// 판(운영 함수 그대로 · 사본 0):
//   ㉮ 마을 아이(꾸민 세계 240 × 400 칸 · `test-t1466-road-fast` 의 들 · 목 · 마을 열한) —
//     ① 답 같음 — 판정 넷(목 통째 사유지 · 마을 건물 · 한 칸 · NPC 터)을 켬 · 몫 0.01 ms(잘게)로 끝까지 민 답 = 한 번에 민 답(판정 · 내줌 · 지나는 칸 · 걸음 · 쌍마다 새 길 길이)
//     ② 덩어리 안에서 선다 — 켬 · 잘게면 생성기가 선 수(RoadRule `st.yo`) > 0 · 곧은 줄 기억이 쓰였다(과녁 몸 칸 길이 선 수는 한 번 훑기 몫 하한 0.5 ms 안 CPU 에 달려 셈만)
//     ③ 도는 도중 벽 — 켬 · 잘게 셋 몫 민 뒤 목 NB 에 마을 것이 서면(가 ↔ 나 의 돌아갈 길이 막힌다) 답 = 새 세계에서 처음 한 답(내줌) ·
//        먼 곳에 마을 것이 서면 바뀐 곳에 안 닿는 셈을 넘기고 다시(넘긴 셈 > 0) · 답 = 새 세계 처음 답
//     ④ 끔 — 판정 물건에 `slice` 없음 · 덩어리가 선 수 0 · 기억 0 · 다시 세우기 0(= 종전 차례 · 종전 값)
//   ㉯ 존 아이(한반도 들 · 마을 둘 · 사람 넷 · 판정 몫을 하네스가 쥔다 — `SimVillages.t1440Step` 을 잠깐 멈춰 확인 중을 세운다) —
//     ⑤ 겹침 — 갑이 확인 중인 칸을 을이 같은 틱에 선포: 을은 줄 뒤(알림 한 줄) · 틱을 돌리면 갑의 사유지 · 을은 못 잡는다(먼저 온 차례)
//     ⑥ 떠남 — 확인 중에 갑이 존을 떠나면 그 확인을 줄에서 뺀다(빠진 수 1 · 줄 0)
//     ⑦ 저장 — 확인 중인 선포가 world_meta 한 행에 선다 · 다시 켠 듯 읽으면(그 사람 들어옴) 같은 손짓을 다시 받는다(알림 · 사유지)
//     ⑧ T1470 회부 1 — 길이 지나는 칸의 닫는 조각을 캐러밴이 부수면: T1447 켬 = 그 마을의 원한(해코지 셈 +1 · 벌점 0) · 끔 = 벌점(+8)
//   미끼: ㉠ 한 몫에 다 도는 사본(생성기가 안 선다) → ② 빨강 · ㉡ 확인 중에 남이 끼어드는 사본 → ⑤ 빨강 · ㉢ 도는 도중 벽이 섰는데 옛 답을 주는 사본 → ③ 빨강 ·
//     ㉣ 답이 T1466 과 다른 사본(몫이 다한 일을 줄에서 놓친다) → ① 빨강 · ㉤ 끔에서도 켬 칸이 서는 사본 → ④ 빨강
// 실행: node scripts/test-t1492-road-slice.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const RFILE = path.join(ROOT, 'server', 'road-rule.js'), VFILE = path.join(ROOT, 'server', 'villages.js'), ZFILE = path.join(ROOT, 'server', 'zone.js');
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다
const BAITS = {
  oneTick: { file: RFILE, at: ['function _yo(Y, w) { if (!Y || !(Y.b > 0)) return false;', 'function _yo(Y, w) { return false; /* 미끼 ㉠ */ if (!Y || !(Y.b > 0)) return false;'] },
  cutIn: { file: ZFILE, at: ['function _t1492Ahead(player, job) {   // ① 남의 확인 중 조각(미리보기 아님)과 칸을 나누나', 'function _t1492Ahead(player, job) { return false; /* 미끼 ㉡ */'] },
  stale: { file: VFILE, at: ['    if (wvGone || RoadRule.stale(job)) {', '    if (false) {   /* 미끼 ㉢ */'] },
  drop: { file: RFILE, at: ['      if (!r.done) return false;   // 몫이 다했다 — 그 일은 다음 몫에 그 자리부터', '      if (!r.done) { job.tg = null; return false; }   /* 미끼 ㉣ */'] },
  offOn: { file: VFILE, at: ['if (T1492_ROAD_SLICE) j.slice = true;', 'j.slice = true;   /* 미끼 ㉤ */'] },
};
function baitHook(name) {
  const bait = name && name !== '-' ? BAITS[name] : null; if (!bait) return;
  const Module = require('module'), _c = Module.prototype._compile;
  Module.prototype._compile = function (content, filename) {
    if (filename === bait.file) {
      const n = content.split(bait.at[0]).length - 1;
      if (n !== 1) { process.stdout.write('@@' + JSON.stringify({ baitErr: `미끼 자리 ${n}번` }) + '\n'); process.exit(3); }
      content = content.replace(bait.at[0], bait.at[1]);
    }
    return _c.call(this, content, filename);
  };
}
const plen = (p) => { let L = 0; for (let i = 1; i < (p || []).length; i++) L += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); return L; };
// ── ㉮ 마을 아이(꾸민 세계 — `test-t1466-road-fast` 의 들 · 목 · 마을) ──────────────────────────────────
function vilChild(scen, bait) {
  process.env.ENABLE_VILLAGES = '0';
  baitHook(bait);
  console.log = () => {};
  const V = require(VFILE), RR = require(RFILE), T = V.__t1440;
  const SZ = 32, W = 240, H = 400, K = RR.K;
  const NA = [150, 154], NB = [260, 264];
  const band = (x, y) => x >= 100 && x <= 107 && !(y >= NA[0] && y <= NA[1]) && !(y >= NB[0] && y <= NB[1]);
  const terr = (cx, cy) => cx < 0 || cy < 0 || cx >= W || cy >= H || band(cx, cy);
  const ta = { isBlocked: terr, isWater: () => false, isRock: () => false, isStream: () => false };
  const ZONE = { zoneWidth: W * SZ, zoneHeight: H * SZ };
  const mkV = (dbId, name, cx, cy) => ({ dbId, name, ccx: cx, ccy: cy, econ: { name, npcs: [] }, npcPids: [] });
  const E = mkV(1, '가', 40, 152), F = mkV(2, '나', 200, 152), P = mkV(3, '다', 88, 152), Q = mkV(4, '라', 120, 152), Rv = mkV(5, '마', 40, 262), S = mkV(6, '바', 200, 262);
  const vils = [E, F, P, Q, Rv, S];
  const fdb = { rows: new Map(), upsertTradeRoute(z, k, s, j) { this.rows.set(k, j); }, deleteTradeRoute() { return 1; }, t1440FirstAll() { return []; }, t1440FirstPut() {} };
  const deps = { players: new Map(), npcs: new Set(), broadcast: () => {}, isPositionActive: () => true, isTerrainBlockedLocal: (px, py) => terr(Math.floor(px / SZ), Math.floor(py / SZ)), isBlockedByWall: (nx, ny, ox, oy) => T.stepPx(ox, oy, nx, ny) };
  T.setup({ ta, ZONE, villages: vils, byDbId: new Map(vils.map((v) => [v.dbId, v])), byEcon: new Map(vils.map((v) => [v.econ, v])), zoneId: 'test', db: fdb, world: { day: 10, caravans: [], tradeLog: [] }, caravanBodies: new Map(), deps,
    pathfind: require(path.join(ROOT, 'server', 'pathfind')), dayMs: require(path.join(ROOT, 'server', 'zone-config')).WORLD.dayLengthMs });
  const st = T.state(); st.ready = true;
  RR.claimsUse(function* () {});
  const pcells = (p) => { const o = p.cells.slice(); for (const e of p.edges) o.push(...RR.edgeCells(e)); return o; };
  const put = (id, p, cls) => { RR.sAdd(id, p, cls); V.t1440Touch(pcells(p), false, cls); };
  const cellsOf = (pts) => { const s = new Set(); for (let i = 1; i < (pts || []).length; i++) T.cells(pts[i - 1], pts[i], (x, y) => { s.add(K(x, y)); return false; }); return s; };
  const NAr = () => RR.pieceRect(100, NA[0], 107, NA[1]), NBr = () => RR.pieceRect(100, NB[0], 107, NB[1]);
  const onRoute = (key, x) => { const ys = []; for (const k of cellsOf(st.routeCache.get(key))) if (RR.KX(k) === x) ys.push(RR.KY(k)); ys.sort((a, b) => a - b); return [x, ys.length ? ys[ys.length >> 1] : -1]; };
  //   판정 — 몫 0 = 한 번에 · 몫 > 0 = 그 몫으로 끝까지(존 줄 그 꼴 · `t1440Step` 이 낡음을 본다) · mid(j, k) = k 몫째에 할 일(세계 바꾸기)
  const judge = (p, meta, budget, mid) => { const j = V.t1440Judge(p, meta); if (budget) { let k = 0; while (j.phase !== 'done' && k < 1000000) { if (mid) mid(j, k); V.t1440Step(j, budget); k++; } j._steps = k; } else V.t1440Step(j, 0); return j; };
  const sum = (j) => {
    const P0 = new Set(j.piece.cells), pass = new Set(); for (const m of j.fail) for (const k of cellsOf(m.pts)) if (P0.has(k)) pass.add(k);
    const pb = []; for (const [, m] of j.passBy) for (const id of m.keys()) pb.push(String(id));
    const res = {}; for (const [k, pts] of j.res) res[k] = pts ? +plen(pts).toFixed(3) : null;
    return { v: j.verdict, pass: [...pass].sort((a, b) => a - b), pb: pb.sort(), res, step: Object.fromEntries(j.stepOf), slice: !!j.slice, steps: j._steps || 0 };
  };
  const eqS = (a, b) => JSON.stringify(Object.assign({}, a, { slice: 0, steps: 0 })) === JSON.stringify(Object.assign({}, b, { slice: 0, steps: 0 }));
  const out = { scen, knob: V.T1492_ROAD_SLICE ? 1 : 0, fast: V.T1466_ROAD_FAST || '' };
  try {
    if (scen === 'eq') {
      T.getRoute(E, F); T.getRoute(P, Q); T.getRoute(Rv, S);
      const x3 = onRoute('1_2', 70);
      const J = [[NAr(), { cls: 2, max: 2 }], [NBr(), { cls: 4, max: 5 }], [RR.pieceCell(x3[0], x3[1]), { cls: 2, max: 2, early: true }], [NAr(), { cls: 4, max: 2, early: true, npc: true }]];
      out.rows = J.map(([p, m]) => { const a = sum(judge(p, m, 0)), b = sum(judge(p, m, 0.01)); return { a, b, same: eqS(a, b) }; });
      out.st = V.t1492Stat();
    } else if (scen === 'wall' || scen === 'far') {
      T.getRoute(E, F);
      const wall = scen === 'wall' ? NBr() : RR.pieceRect(200, 380, 203, 383);   // NB = 가 ↔ 나 가 돌아갈 목 · 먼 곳 = 아무 길에도 안 닿는 한 귀퉁이
      //   벽을 세우는 때 — 목: 돌아갈 길을 찾은 훑기가 끝난 뒤(그 길이 아직 답이 되기 전 · 옛 답이 들어설 자리) · 먼 곳: 줄기 고쳐 잇기 셈이 선 뒤
      let placed = false;
      const b = judge(NAr(), { cls: 2, max: 2 }, 0.01, (j, k) => {
        if (placed) return;
        const due = scen === 'wall' ? !!(j.fs && [...j.fs.S.values()].some((SS) => SS.ph === 3)) : j.cache.size > 0;
        if (due) { put('vW', wall, 'V'); placed = true; out.at = k; }
      });
      out.placed = placed;
      out.b = sum(b); out.st = V.t1492Stat();
      out.fresh = sum(judge(NAr(), { cls: 2, max: 2 }, 0));
      out.same = eqS(out.b, out.fresh);
    } else if (scen === 'off') {
      T.getRoute(E, F); T.getRoute(P, Q);
      const j = judge(NAr(), { cls: 2, max: 2 }, 0.01);
      out.j = sum(j); out.st = V.t1492Stat(); out.sliceProp = 'slice' in j;
    }
  } catch (e) { out.err = String(e && e.stack).slice(0, 900); }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}
// ── ㉯ 존 아이(한반도 들 · 마을 둘 · 사람 넷) ─────────────────────────────────────────────────
function zoneChild(scen, bait) {
  const TMP = `/tmp/t1492-z-${process.pid}.db`;
  for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} }
  process.env.ZONE_ID = 'hanbando';
  process.env.PORT = String(require('./lib-port').port(39740));
  process.env.DB_PATH = TMP;
  process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
  baitHook(bait);
  console.log = () => {}; console.warn = () => {}; console.error = () => {};
  process.on('uncaughtException', (e) => { process.stdout.write('@@' + JSON.stringify({ scen, err: 'uncaught ' + String(e && e.stack).slice(0, 900) }) + '\n'); process.exit(0); });
  const Zone = require(ZFILE);
  const H = Zone.__testBind(), BS = H.BUILDING_SIZE, SV = H.SimVillages, RR = H.RoadRule;
  const C = (cx, cy) => [cx * BS + BS / 2, cy * BS + BS / 2];
  const blk = (cx, cy) => H.isTerrainBlockedLocal(...C(cx, cy));
  const Z = require(path.join(ROOT, 'server', 'zone-config')).ZONES.hanbando;
  let row = null;
  for (let y = 600; y < 3800 && !row; y += 37) for (let x = 200; x < 2000 && !row; x += 41) {
    let ok = true; for (let dy = -12; dy <= 12 && ok; dy += 1) for (let dx = -6; dx <= 66 && ok; dx += 1) if (blk(x + dx, y + dy)) ok = false;
    if (ok) row = [x, y];
  }
  const out = { scen, on: !!H.T1492_ROAD_SLICE, row };
  const notes = [];
  const mkP = (name) => ({ pid: 'pid_' + name, playerId: 'test_' + name, name, ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); m._to = name; notes.push(m); } catch (e) {} } }, x: 0, y: 0, floor: 0, inventory: { wood: 500, stone: 500, plank: 500, fiber: 50, item_fence: 20, item_wall: 20 }, vp: 0, hunger: 100, thirst: 100, toolItems: [] });
  const A = mkP('A'), B = mkP('B'), R = mkP('R');
  for (const pl of [A, B, R]) H.players.set(pl.pid, pl);
  const at = (pl, c) => { pl.x = c[0] * BS + BS / 2; pl.y = c[1] * BS + BS / 2; };
  const claimAtC = (x, y) => { for (const c of H.claims.values()) if (Math.floor(c.x / BS) === x && Math.floor(c.y / BS) === y) return c; return null; };
  const said = (pl) => notes.filter((m) => m._to === pl.name && m.type === 'notice').map((m) => m.text);
  //   선포 손짓(존 문 그대로 — 받은 메시지를 줄이 다시 부른다): 길 위 칸이면 기본(비켜 가게)을 그 칸 서명에 묶어 들고 간다
  const claimMsg = (pl, c) => { at(pl, c); const sig = H._t1440Sig(RR.pieceCell(c[0], c[1])); return JSON.stringify({ type: 'claim', kind: 'temporary', t1440road: 'avoid:' + sig, t1440ok: sig }); };
  const gesture = (pl, c) => { try { H.handlePlayerInput(pl, claimMsg(pl, c)); } catch (e) { out.gErr = String(e.stack).slice(0, 300); } };
  const tickAll = () => { let n = 0; while (H._t1440Q.length && n < 200000) { H._t1440Tick(); n++; } return n; };
  try {
    if (!row) throw new Error('들 없음');
    const ta = { isBlocked: (cx, cy) => { const [px, py] = C(cx, cy); if (px < 0 || py < 0 || px >= Z.zoneWidth || py >= Z.zoneHeight) return true; return H.isTerrainBlockedLocal(px, py) && !(H.isWaterTileLocal(px, py) && H.isBridgeTileLocal(px, py)); },
      isWater: (cx, cy) => H.isWaterTileLocal(...C(cx, cy)), isRock: () => false, isStream: () => false };
    const X = { dbId: 901, name: '시험가', ccx: row[0], ccy: row[1], econ: { name: '시험가', npcs: [] } }, Y = { dbId: 902, name: '시험나', ccx: row[0] + 64, ccy: row[1], econ: { name: '시험나', npcs: [] } };
    const bodies = new Map();
    SV.__t1440.setup({ ta, ZONE: { zoneWidth: Z.zoneWidth, zoneHeight: Z.zoneHeight }, villages: [X, Y], byDbId: new Map([[901, X], [902, Y]]), byEcon: new Map([[X.econ, X], [Y.econ, Y]]), zoneId: 'hanbando', db: H.db, world: { day: 5 }, caravanBodies: bodies });
    const st = SV.__t1440.state(); st.ready = true;
    const route = () => SV.__t1440.getRoute(X, Y);
    const rcells = (pts) => { const s = []; if (pts) for (let i = 1; i < pts.length; i++) SV.__t1440.cells(pts[i - 1], pts[i], (x, y) => { s.push([x, y]); return false; }); return s; };
    const yOn = (x) => { const c = rcells(route()).filter(([cx]) => cx === x).map(([, cy]) => cy).sort((a, b) => a - b); return c.length ? c[Math.floor(c.length / 2)] : row[1]; };
    route();
    //   판정 몫을 하네스가 쥔다 — hold 이면 줄 밖 몫(손짓 자리 · 틱)이 판정을 안 민다(확인 중을 세운다)
    const step0 = SV.t1440Step; let hold = false;
    SV.t1440Step = function (job, b) { if (hold) return false; return step0.apply(this, arguments); };
    const pc = [row[0] + 20, yOn(row[0] + 20)];
    if (scen === 'overlap') {
      hold = true; notes.length = 0;
      gesture(A, pc);                         // 갑 — 확인 중(줄)
      const q1 = H._t1440Q.length;
      hold = false;                           // 을의 손짓 자리에서는 판정이 민다(끼어드는 사본이면 을이 먼저 끝낸다)
      gesture(B, pc);
      const q2 = H._t1440Q.length, z = Object.assign({}, H._t1492Z);
      const ticks = tickAll();
      const cl = claimAtC(pc[0], pc[1]);
      out.r = { q1, q2, ahead: z.ahead, ticks, owner: cl ? cl.ownerPid : null, saidB: said(B), saidA: said(A), left: H._t1440Q.length };
    } else if (scen === 'gone') {
      hold = true; notes.length = 0;
      gesture(A, pc);
      const q1 = H._t1440Q.length;
      H.players.delete(A.pid); hold = false;
      tickAll();
      out.r = { q1, gone: H._t1492Z.gone, left: H._t1440Q.length, claim: !!claimAtC(pc[0], pc[1]) };
    } else if (scen === 'save') {
      hold = true; notes.length = 0;
      gesture(A, pc);
      let row0 = null; try { row0 = H.db.getWorldMeta('t1492pend:hanbando'); } catch (e) {}
      const saved = row0 ? JSON.parse(row0.data || '{}') : {};
      //   다시 켠 듯 — 줄을 비우고(메모리) 저장을 읽는다 · 그 사람이 들어온다
      H._t1440Q.length = 0; H._t1492Back.clear(); H._t1492Load(); hold = false;
      const back = H._t1492Back.has(A.playerId);
      const si = global.setImmediate; global.setImmediate = (f) => f();   // 들어온 뒤 한 틈 — 하네스는 그 자리에서(존 게임 틱을 안 돌린다)
      try { H._t1492Resume(A); } finally { global.setImmediate = si; }
      tickAll();
      const cl = claimAtC(pc[0], pc[1]);
      let row1 = null; try { row1 = H.db.getWorldMeta('t1492pend:hanbando'); } catch (e) {}
      out.r = { saved: Object.keys(saved), back, backRun: H._t1492Z.backRun, said: said(A).filter((t) => t.indexOf('다시 켜졌습니다') >= 0).length, owner: cl ? cl.ownerPid : null, after: row1 ? Object.keys(JSON.parse(row1.data || '{}')) : null };
    } else if (scen === 'grudge') {
      //   마을 것 고리(시험가 둘레 7×7) — 길이 나가는 칸 하나만 틈 → R 이 그 틈을 잡는다(내줌 · 다짐) → 길이 지나는 칸 → R 이 그 칸에 울타리(닫는 조각 · 다짐) → 시험가 캐러밴이 지나며 친다
      const ring = []; const Rr = 3, cx0 = X.ccx, cy0 = X.ccy;
      for (let dx = -Rr; dx <= Rr; dx++) ring.push([cx0 + dx, cy0 - Rr]); for (let dy = -Rr + 1; dy <= Rr; dy++) ring.push([cx0 + Rr, cy0 + dy]);
      for (let dx = Rr - 1; dx >= -Rr; dx--) ring.push([cx0 + dx, cy0 + Rr]); for (let dy = Rr - 1; dy >= -Rr + 1; dy--) ring.push([cx0 - Rr, cy0 + dy]);
      const rs0 = new Set(rcells(route()).map(([x, y]) => x + ',' + y)), gap = ring.find(([x, y]) => rs0.has(x + ',' + y) && x === cx0 + Rr) || ring.find(([x, y]) => rs0.has(x + ',' + y));
      for (const [x, y] of ring) { if (gap && x === gap[0] && y === gap[1]) continue; H.db.insertBuilding({ type: 'fence', owner_id: 'npc_simvil_901', owner_name: '시험가', x: x * BS + 16, y: y * BS + 16, data: JSON.stringify({ floor: 0 }) }); }
      SV.t1440Flush();
      at(R, gap); R._t1440Msg = { type: 'claim', kind: 'temporary' }; R._t1440Road = 'avoid:' + H._t1440Sig(RR.pieceCell(gap[0], gap[1]));
      const unq = (again) => { let r = again(); const qi = H._t1440Q.findIndex((x) => x.player === R); if (qi >= 0) { const qq = H._t1440Q.splice(qi, 1)[0]; step0(qq.job, 0); r = again(); } return r; };
      const sig = H._t1440Sig(RR.pieceCell(gap[0], gap[1]));
      R._t1440Ok = sig; unq(() => { try { H.tryClaim(R, 'temporary'); } catch (e) {} return null; }); SV.t1440Flush();
      const cl = claimAtC(gap[0], gap[1]);
      R._t1440Msg = { type: 'place_building', itemType: 'item_fence', atX: gap[0] * BS + BS / 2, atY: gap[1] * BS + BS / 2, floor: 0 }; R._t1440Ok = sig;
      let fok = false; try { fok = !!H._tryBuildAt(R, 'fence', 0, null, null, { skipCost: true }); } catch (e) { out.fErr = String(e.stack).slice(0, 300); }
      let fb = null; for (const b of H.buildings.values()) if (b.type === 'fence' && Math.floor(b.x / BS) === gap[0] && Math.floor(b.y / BS) === gap[1]) fb = b;
      //   시험가 → 시험나 캐러밴 몸(그 몸 걸음이 그 칸을 지난다)
      const cv = { pid: 'cv_t1492' }; bodies.set('cv1', { pid: cv.pid, c: { from: X.econ, to: Y.econ, id: 'c1' } });
      const vp0 = R.vp, h0 = H._t1447Z && H._t1447Z.harm != null ? H._t1447Z.harm : 0;
      const hit = H._t1440MarkHit(...C(gap[0] - 1, gap[1]), ...C(gap[0] + 1, gap[1]), cv);
      const harm = (H._t1447Z && H._t1447Z.harm != null ? H._t1447Z.harm : 0) - h0;
      out.r = { gap, pass: cl ? cl.t1440pass : null, fence: fok, mark: fb ? !!(fb.data && fb.data.t1440c) : null, why: fb && fb.data && fb.data.t1440c ? fb.data.t1440c.why : null, hit, vp: R.vp - vp0, grudgeOn: !!H.T1447_PERSON_GRUDGE, harm };
    }
  } catch (e) { out.err = String(e && e.stack).slice(0, 900); }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
  process.exit(0);
}
if (process.argv[2] === '--vil') return vilChild(process.argv[3], process.argv[4]);
if (process.argv[2] === '--zone') return zoneChild(process.argv[3], process.argv[4]);

// ── 부모 ───────────────────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (c) pass++; else fail++; console.log(`${c ? '  ✓' : '  ✗'} ${name}${info ? ' — ' + info : ''}`); };
const run = (mode, scen, bait, env) => {
  const r = spawnSync(process.execPath, ['--experimental-sqlite', __filename, mode, scen, bait || '-'], { cwd: ROOT, encoding: 'utf8', timeout: 900000, maxBuffer: 64 << 20,
    env: Object.assign({}, process.env, { T1440_ROAD_RULE: '0', T1466_ROAD_FAST: '0', T1492_ROAD_SLICE: '0', T1470_ROAD_PIN: '0', T1447_PERSON_GRUDGE: '0', T1423_NO_BUILD: '' }, env || {}) });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `rc ${r.status} · ${String(r.stderr || '').slice(-900)}` };
  return JSON.parse(line.slice(2));
};
const ON = { T1440_ROAD_RULE: '1', T1466_ROAD_FAST: '1', T1492_ROAD_SLICE: '1', T1423_NO_BUILD: '1' }, OFF = { T1440_ROAD_RULE: '1', T1466_ROAD_FAST: '1', T1423_NO_BUILD: '1' };
console.log('=== T1492 길목 땅 선포 확인이 틱을 막지 않게 ===');
//   ㉮ 마을 아이
const Eq = run('--vil', 'eq', '-', ON), Wl = run('--vil', 'wall', '-', ON), Fr = run('--vil', 'far', '-', ON), Of = run('--vil', 'off', '-', OFF);
const mEq = (m) => !!(m && !m.err && m.knob === 1 && m.rows && m.rows.length === 4 && m.rows.every((r) => r.same && r.b.slice && r.b.steps >= 2));
const mYield = (m) => !!(m && !m.err && m.st && m.st.yo > 0 && (m.st.cmHit + m.st.cmMiss) > 0);   // 과녁 몸 칸 길이 선 수(finSlices)는 몫 0.5 ms(한 번 훑기 몫 하한) 안 CPU 에 달려 판마다 다르다 — 셈만 싣는다
const mWall = (w, f) => !!(w && !w.err && w.placed && w.same && w.b.v === 'yield' && w.fresh.v === 'yield' && w.st.restart >= 1 && f && !f.err && f.placed && f.same && f.b.v === f.fresh.v && f.st.rebegin >= 1 && f.st.rebeginKept > 0);
const mOff = (m) => !!(m && !m.err && m.knob === 0 && m.sliceProp === false && m.st && m.st.yo === 0 && m.st.finSlices === 0 && m.st.cmHit + m.st.cmMiss === 0 && m.st.fmHit + m.st.fmMiss === 0 && m.st.rebegin === 0);
ok(mEq(Eq), '① 답 같음 — 판정 넷을 켬 · 몫 0.01 ms 로 끝까지 민 답 = 한 번에 민 답(판정 · 내줌 · 지나는 칸 · 걸음 · 쌍마다 새 길 길이)', Eq.err || JSON.stringify((Eq.rows || []).map((r) => [r.a.v, r.b.v, r.same, r.b.steps])));
ok(mYield(Eq), '② 덩어리 안에서 선다 — 생성기가 선 수 > 0 · 곧은 줄 기억이 쓰였다(과녁 몸 칸 길이 선 수는 셈만)', JSON.stringify(Eq.st || null));
ok(mWall(Wl, Fr), '③ 도는 도중 벽 — 목 NB 가 막히면 답 = 새 세계 처음 답(내줌) · 먼 곳이면 넘긴 셈 > 0 · 같은 답', JSON.stringify({ wall: Wl.err || [Wl.at, Wl.b && Wl.b.v, Wl.fresh && Wl.fresh.v, Wl.st && Wl.st.restart], far: Fr.err || [Fr.at, Fr.b && Fr.b.v, Fr.same, Fr.st && Fr.st.rebegin, Fr.st && Fr.st.rebeginKept] }));
ok(mOff(Of), '④ 끔 — 판정 물건에 slice 없음 · 선 수 0 · 기억 0 · 다시 세우기 0(종전 차례)', Of.err || JSON.stringify({ sliceProp: Of.sliceProp, st: Of.st }));
//   ㉯ 존 아이
const Ov = run('--zone', 'overlap', '-', ON), Go = run('--zone', 'gone', '-', ON), Sv = run('--zone', 'save', '-', ON);
const mOv = (m) => !!(m && !m.err && m.on && m.r && m.r.q1 === 1 && m.r.q2 === 2 && m.r.ahead === 1 && m.r.owner === 'test_A' && m.r.left === 0 && m.r.saidB.some((t) => t.indexOf('앞서 선포한 사람') >= 0));
ok(mOv(Ov), '⑤ 겹침 — 갑이 확인 중인 칸을 을이 선포: 을은 줄 뒤(알림) · 틱을 돌리면 갑의 사유지(먼저 온 차례)', Ov.err || JSON.stringify(Ov.r));
ok(!!(Go && !Go.err && Go.r && Go.r.q1 === 1 && Go.r.gone === 1 && Go.r.left === 0 && Go.r.claim === false), '⑥ 떠남 — 확인 중에 갑이 떠나면 그 확인을 줄에서 뺀다', Go.err || JSON.stringify(Go.r));
ok(!!(Sv && !Sv.err && Sv.r && Sv.r.saved.includes('test_A') && Sv.r.back === true && Sv.r.backRun === 1 && Sv.r.said === 1 && Sv.r.owner === 'test_A' && Array.isArray(Sv.r.after) && !Sv.r.after.includes('test_A')), '⑦ 저장 — 확인 중 선포가 world_meta 에 · 다시 켠 뒤 그 사람이 들어오면 같은 손짓을 다시(알림 · 사유지 · 행 지움)', Sv.err || JSON.stringify(Sv.r));
const G1 = run('--zone', 'grudge', '-', Object.assign({}, ON, { T1470_ROAD_PIN: '1', T1447_PERSON_GRUDGE: '1' })), G0 = run('--zone', 'grudge', '-', Object.assign({}, ON, { T1470_ROAD_PIN: '1' }));
ok(!!(G1 && !G1.err && G1.r && G1.r.hit && G1.r.why === 'close' && G1.r.grudgeOn && G1.r.vp === 0 && G1.r.harm >= 1 && G0 && !G0.err && G0.r && G0.r.hit && G0.r.why === 'close' && !G0.r.grudgeOn && G0.r.vp > 0),
  '⑧ T1470 회부 1 — 길이 지나는 칸의 닫는 조각을 캐러밴이 부수면 T1447 켬 = 원한(벌점 0) · 끔 = 벌점', JSON.stringify({ on: G1.err || G1.r, off: G0.err || G0.r }));
//   미끼(바꾼 자리 = 원본 글자에서 앵커가 나온 수 — 꼭 1)
const nB = (k) => fs.readFileSync(BAITS[k].file, 'utf8').split(BAITS[k].at[0]).length - 1;
const b1 = run('--vil', 'eq', 'oneTick', ON), b2 = run('--zone', 'overlap', 'cutIn', ON), b3 = run('--vil', 'wall', 'stale', ON), b4 = run('--vil', 'eq', 'drop', ON), b5 = run('--vil', 'off', 'offOn', OFF);
ok(!b1.baitErr && nB('oneTick') === 1 && !mYield(b1), '미끼 ㉠ 한 몫에 다 도는 사본(생성기가 안 선다) → ② 빨강', b1.baitErr || `바꾼 자리 ${nB('oneTick')} · ${JSON.stringify(b1.st || b1.err)}`);
ok(!b2.baitErr && nB('cutIn') === 1 && !mOv(b2), '미끼 ㉡ 확인 중에 남이 끼어드는 사본 → ⑤ 빨강', b2.baitErr || `바꾼 자리 ${nB('cutIn')} · ${JSON.stringify(b2.r || b2.err)}`);
ok(!b3.baitErr && nB('stale') === 1 && !mWall(b3, Fr), '미끼 ㉢ 도는 도중 벽이 섰는데 옛 답을 주는 사본 → ③ 빨강', b3.baitErr || `바꾼 자리 ${nB('stale')} · ${JSON.stringify(b3.b ? [b3.at, b3.b.v, b3.fresh && b3.fresh.v] : b3.err)}`);
ok(!b4.baitErr && nB('drop') === 1 && !mEq(b4), '미끼 ㉣ 답이 T1466 과 다른 사본(몫이 다한 일을 줄에서 놓친다) → ① 빨강', b4.baitErr || `바꾼 자리 ${nB('drop')} · ${JSON.stringify((b4.rows || []).map((r) => r.same))}`);
ok(!b5.baitErr && nB('offOn') === 1 && !mOff(b5), '미끼 ㉤ 끔에서도 켬 칸이 서는 사본 → ④ 빨강', b5.baitErr || `바꾼 자리 ${nB('offOn')} · ${JSON.stringify(b5.st || b5.err)}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
