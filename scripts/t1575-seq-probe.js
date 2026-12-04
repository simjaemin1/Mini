// (@regress 없음 — 러너 밖 · T1575 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1575-seq-probe.js — 길 규칙 켬: 사유지 선포를 연달아 할 때 칸마다 확정까지 몇 틱인가(판정 105 숙제) ==========
//   쓰는 법: NODE_OPTIONS="--require <t745-vclock> --require $PWD/scripts/t1575-seq-probe.js" T1575_SEQ_OUT=<파일.json> [T1575_SEQ_DAY=10] [T1575_SEQ_GAP=30]
//             T1440_ROAD_RULE=1 T1466_ROAD_FAST=1 T1492_ROAD_SLICE=1 T1423_NO_BUILD=1 node scripts/t577-server-run.js 11 1020
//   봇 날(T1575_SEQ_DAY) 첫 틱에 자리를 고르고, 그 뒤 **틱마다 한 걸음** 손짓한다(봇이 판정을 그 자리에서 끝까지 밀지 않는다 — T1440 봇 판과 다른 점):
//     봇 몸(`p_t1575*` · 소켓 흉내 — 알림만 받아 적는다)이 제품 문 그대로 `tryClaim(P,'temporary')`(한 칸 임시 사유지 · 봇마다 4칸) — 길 위 칸 고름은 기본 "비켜 가게",
//     묻는 판정이면 다짐(`_t1440Ok` = 조각 서명). 확인 중이면 존 줄(`_t1440Q`)에 그대로 둔다 — **존 틱(`_t1440Tick`)이 틱마다 몫(16 ms)으로 민다**(사람 판정 그 길).
//     봇 몸은 `players` Map 에 없다 — 존이 "몸이 떠났다"(T1492 ③)로 빼지 않게 `players.get` 만 봇 pid 를 돌려주게 감싼다(그 Map 을 훑는 다른 문은 봇을 못 본다).
//     판정이 끝나 줄에서 빠지면 다음 틱에 같은 손짓을 다시 한다(존은 소켓 원문이 있으면 그 틱에 다시 받는다 — 봇은 원문이 없어 한 틱 늦다: +1틱).
//     확정까지 = 첫 손짓 틱 → 놓인 틱(틱 33 ms) · 놓인 뒤 다음 칸까지 T1575_SEQ_GAP 틱(기본 30 = 1초 — 사람이 다음 칸을 누르는 사이).
//   ⓐ along — 지나는 쌍이 가장 많은 길 칸에서 그 쌍의 길(꺾은 줄)을 따라 열 칸(처음 길 그대로의 칸 · 앞 칸이 놓여 길이 비켜도 다음 칸은 그 칸)
//   ⓧ across — 다른 붐비는 길 칸(ⓐ 에서 60칸 밖)을 가로지르는 열 칸(길 칸 앞 넷 · 길 칸 · 뒤 다섯 — 한쪽 끝부터 차례로: 길이 비킨 쪽을 쫓는 꼴)
//   ⓑ free — 길이 안 지나는 칸 100(둘레 2칸에 길 칸 없음 · `rTouching` 0) · ⓒ near — 붐비는 길 칸 바로 옆(4방 한 칸 · 그 칸엔 길 없음) 50
//   칸은 다 마을 땅 밖(급 2) · 물 · 다리 · 다리 둘레 3칸 · 마을 가운데 8칸 · 사유지 · 건물 칸은 뺀다.
//   기록(칸마다): 확정 틱 · 초 · 판정 몫 수 · 가장 긴 몫 · 판정 CPU · 손짓 CPU(첫 · 놓는 것 — 놓는 것에 새 길 저장이 든다) · 쌍 수 · 답 · 일 갈래 CPU(`job.tm`) ·
//     한 번 훑기(`job.fs` runs · pops · cpu) · T1492 셈(곧은 줄 · 끊김 보기 기억 · 다시 세움 — 앞뒤 차) · 다시 줄 선 수 · 존 `pendTicks` 줄.
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1575_SEQ_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
require('./lib-port').noCentral();
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1575_SEQ_OUT, DAY = +(process.env.T1575_SEQ_DAY || 10), GAP = Math.max(1, +(process.env.T1575_SEQ_GAP || 30) | 0);
const NFREE = +(process.env.T1575_SEQ_FREE || 100), NNEAR = +(process.env.T1575_SEQ_NEAR || 50), MAXWAIT = 6000, SZ = 32, TICK_S = 0.033;
const PH = new Set(String(process.env.T1575_SEQ_PHASES || 'A,X,F,N').split(',').filter(Boolean));   // A along · X across · F free · N near · K 목 가로질러 · L 목 따라
const rec = { day: DAY, gap: GAP, knobs: { ROAD: process.env.T1440_ROAD_RULE || '', FAST: process.env.T1466_ROAD_FAST || '', SLICE: process.env.T1492_ROAD_SLICE || '', NOBUILD: process.env.T1423_NO_BUILD || '' }, pick: null, claims: [], sum: null, err: null, startTick: null, endTick: null };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const cpuMs = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
const K = (x, y) => x + ',' + y;
const r1 = (v) => Math.round(v * 10) / 10;
//   판정 몫 — 존이 부르는 `SimVillages.t1440Step` 을 감싸 판정 물건마다 몫 수 · 합 · 가장 긴 몫(ms CPU)
const SL = new WeakMap();
const _p = Module._extensions['.js'];
let tickN = 0;
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1575sv') < 0) src += '\n;module.exports.__t1575sv = function () { return state; };\n'; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    const ex = m.exports;
    const st0 = ex.t1440Step;
    if (typeof st0 === 'function') ex.t1440Step = function (job) {
      const c0 = cpuMs();
      try { return st0.apply(this, arguments); }
      finally { const dt = cpuMs() - c0; let s = SL.get(job); if (!s) { s = { n: 0, sum: 0, max: 0 }; SL.set(job, s); } s.n++; s.sum += dt; if (dt > s.max) s.max = dt; }
    };
    const g = ex.onGameTick;
    ex.onGameTick = function () {
      const out = g.apply(this, arguments);
      tickN++;
      try { const st = ex.__t1575sv(); onTick(st, ex); } catch (e) { rec.err = String(e && e.stack).slice(0, 900); save(); }
      return out;
    };
  }
  return r;
};
let H = null;
const Hz = () => H || (H = require.cache[ZF] && require.cache[ZF].exports && require.cache[ZF].exports.__testBind ? require.cache[ZF].exports.__testBind() : null);
//   ── 봇 몸(소켓 흉내 — 알림 글만 적는다 · 존 `rawSend` 는 readyState 1 이면 send 를 부른다) ──
const BOTS = new Map(); let botN = 0;
function newBot(tag) {
  botN++;
  const P = { playerId: 'p_t1575' + tag + botN, pid: 'pid_t1575_' + botN, name: '봇' + tag + botN, inventory: { wood: 9999, stone: 9999, plank: 999, fiber: 999 }, x: 0, y: 0, floor: 0, vp: 0, toolItems: [], _msgs: [] };
  P.ws = { readyState: 1, bufferedAmount: 0, send(s) { try { const o = JSON.parse(s); if (o && (o.type === 'notice' || o.type === 't1440_confirm' || o.type === 't1440_choose')) { P._msgs.push(String(o.text || o.type).slice(0, 160)); if (P._msgs.length > 12) P._msgs.shift(); } } catch (e) {} } };
  BOTS.set(P.pid, P);
  return P;
}
//   ── 교역로 칸(지나는 쌍 · 방향) — T1440 봇 판 `routeCells` 그 셈 ──
function routeCells(st, cellsOf) {
  const C = new Map();
  for (const [key, pts] of (st.routeCache || new Map())) {
    if (!pts || pts.length < 2) continue; const seen = new Set();
    for (let k = 1; k < pts.length; k++) cellsOf(pts[k - 1], pts[k], (x, y) => { const z = K(x, y); if (seen.has(z)) return false; seen.add(z); const o = C.get(z) || { x, y, n: 0, dx: pts[k].x - pts[k - 1].x, dy: pts[k].y - pts[k - 1].y, keys: new Set() }; o.n++; o.keys.add(key); C.set(z, o); return false; });
  }
  return C;
}
function routeSeq(pts, cellsOf) {   // 그 길이 지나는 칸(차례 · 겹침 없이)
  const out = [], seen = new Set();
  if (!pts) return out;
  for (let k = 1; k < pts.length; k++) cellsOf(pts[k - 1], pts[k], (x, y) => { const z = K(x, y); if (!seen.has(z)) { seen.add(z); out.push([x, y]); } return false; });
  return out;
}
//   ── 자리 고르기(봇 날 첫 틱 · 한 번) ──
function pick(st, V) {
  const RR = H.RoadRule, cellsOf = V.__t1440.cells, RC = routeCells(st, cellsOf);
  const vils = st.villages || [], nearVil = (x, y, R) => vils.some((v) => Math.max(Math.abs(v.ccx - x), Math.abs(v.ccy - y)) <= R);
  const heads = new Set(); { const L = V.t1406BridgeCells ? V.t1406BridgeCells() : []; for (let i = 0; i + 1 < L.length; i += 2) heads.add(K(L[i], L[i + 1])); }
  const taken = new Set();
  for (const c of H.claims.values()) for (let y = Math.floor(c.y / SZ); y < Math.ceil((c.y + c.h) / SZ); y++) for (let x = Math.floor(c.x / SZ); x < Math.ceil((c.x + c.w) / SZ); x++) taken.add(K(x, y));
  for (const b of H.buildings.values()) if (b && Number.isFinite(b.x) && Number.isFinite(b.y)) taken.add(K(Math.floor(b.x / SZ), Math.floor(b.y / SZ)));
  const cell = (x, y) => [x * SZ + SZ / 2, y * SZ + SZ / 2];
  const bad = (x, y) => { const [px, py] = cell(x, y); return H.isTerrainBlockedLocal(px, py) || H.isBridgeTileLocal(px, py) || (H.isWaterTileLocal && H.isWaterTileLocal(px, py)); };
  const okMemo = new Map();
  const ok = (x, y) => {
    const z = K(x, y); if (okMemo.has(z)) return okMemo.get(z);
    let v = !bad(x, y) && !taken.has(z) && !H._t1440VilLand(x, y) && !nearVil(x, y, 8);
    if (v) for (let dy = -3; dy <= 3 && v; dy++) for (let dx = -3; dx <= 3; dx++) { if (heads.has(K(x + dx, y + dy)) || H.isBridgeTileLocal((x + dx) * SZ + SZ / 2, (y + dy) * SZ + SZ / 2)) { v = false; break; } }
    okMemo.set(z, v); return v;
  };
  const cand = [...RC.values()].sort((a, b) => b.n - a.n || a.x - b.x || a.y - b.y);
  const out = { rcCells: RC.size, rcMax: cand.length ? cand[0].n : 0, along: null, across: null, free: [], near: [] };
  //   ⓐ along — 붐비는 칸부터 · 그 칸을 지나는 쌍(열쇠 차례)의 길을 따라 앞으로(안 되면 뒤로) 열 칸 · 열 칸 다 길 칸 · 다 놓을 수 있는 칸
  for (const o of cand.slice(0, 4000)) {
    if (!ok(o.x, o.y)) continue;
    for (const key of [...o.keys].sort()) {
      const seq = routeSeq(st.routeCache.get(key), cellsOf), i = seq.findIndex((c) => c[0] === o.x && c[1] === o.y);
      if (i < 0) continue;
      for (const dir of [1, -1]) {
        const cells = []; for (let j = 0; j < 10; j++) { const c = seq[i + dir * j]; if (!c) break; cells.push(c); }
        if (cells.length === 10 && cells.every(([x, y]) => ok(x, y) && RC.has(K(x, y)))) { out.along = { cells, key, dir, at: [o.x, o.y], n: cells.map(([x, y]) => RC.get(K(x, y)).n) }; break; }
      }
      if (out.along) break;
    }
    if (out.along) break;
  }
  const far = (L, x, y, R) => !L || L.every(([ux, uy]) => Math.max(Math.abs(ux - x), Math.abs(uy - y)) > R);
  //   ⓧ across — ⓐ 에서 60칸 밖 붐비는 길 칸 · 길 방향에 곧게 열 칸(-4 ~ +5)
  for (const o of cand.slice(0, 4000)) {
    if (!ok(o.x, o.y) || !far(out.along && out.along.cells, o.x, o.y, 60)) continue;
    const vert = Math.abs(o.dx) >= Math.abs(o.dy), px = vert ? 0 : 1, py = vert ? 1 : 0, cells = [];
    for (let j = -4; j <= 5; j++) cells.push([o.x + px * j, o.y + py * j]);
    if (cells.every(([x, y]) => ok(x, y))) { out.across = { cells, at: [o.x, o.y], vert, n: cells.map(([x, y]) => (RC.get(K(x, y)) || { n: 0 }).n) }; break; }
  }
  //   ⓚ neckX · ⓛ neckA (T1575_SEQ_PHASES 에 K · L 이 있을 때) — 좁은 목(길 칸에 곧게 그은 줄이 12칸 안에서 양쪽 다 막힘 · 폭 3 ~ 12 · 마을 40칸 · 다리 밖):
  //     K = 그 목의 가로 줄 전부를 한쪽 끝부터(목을 막아 가는 꼴 — 마지막 칸들은 길을 내줄 수 있다) · L = 다른 목(K 에서 40칸 밖)에서 그 길을 따라 열 칸
  if (PH.has('K') || PH.has('L')) {
    const open = (x, y) => { const [px, py] = cell(x, y); return !H.isTerrainBlockedLocal(px, py) && !H.isBridgeTileLocal(px, py); };
    const cross = (o, cap) => {
      const vert = Math.abs(o.dx) >= Math.abs(o.dy), px = vert ? 0 : 1, py = vert ? 1 : 0, cells = [[o.x, o.y]];
      if (!open(o.x, o.y)) return null;
      let a = false, b = false;
      for (let i = 1; i <= cap; i++) { const x = o.x + px * i, y = o.y + py * i; if (!open(x, y)) { a = true; break; } cells.push([x, y]); }
      for (let i = 1; i <= cap; i++) { const x = o.x - px * i, y = o.y - py * i; if (!open(x, y)) { b = true; break; } cells.unshift([x, y]); }
      return { cells, sealed: a && b, vert };
    };
    const necks = [];
    for (const o of cand) {
      if (necks.length >= 40) break;
      if (o.n < 2 || nearVil(o.x, o.y, 40) || !ok(o.x, o.y)) continue;
      const c = cross(o, 12); if (!c || !c.sealed || c.cells.length < 3 || c.cells.length > 12) continue;
      if (!c.cells.every(([x, y]) => ok(x, y))) continue;
      if (!far(necks.map((q) => q.at), o.x, o.y, 40)) continue;
      necks.push({ cells: c.cells, at: [o.x, o.y], n: o.n, vert: c.vert, keys: [...o.keys].sort() });
    }
    out.necks = necks.length;
    if (PH.has('K') && necks.length) { const q = necks[0]; out.neckX = { cells: q.cells, at: q.at, width: q.cells.length, vert: q.vert, n: q.cells.map(([x, y]) => (RC.get(K(x, y)) || { n: 0 }).n) }; }
    if (PH.has('L')) for (const q of necks.slice(PH.has('K') ? 1 : 0)) {
      for (const key of q.keys) {
        const seq = routeSeq(st.routeCache.get(key), cellsOf), i = seq.findIndex((c) => c[0] === q.at[0] && c[1] === q.at[1]);
        if (i < 0) continue;
        for (const dir of [1, -1]) {
          const cells = []; for (let j = -4; j <= 5; j++) { const c = seq[i + dir * j]; if (!c) break; cells.push(c); }
          if (cells.length === 10 && cells.every(([x, y]) => ok(x, y) && RC.has(K(x, y)))) { out.neckA = { cells, key, dir, at: q.at, width: q.cells.length, n: cells.map(([x, y]) => RC.get(K(x, y)).n) }; break; }
        }
        if (out.neckA) break;
      }
      if (out.neckA) break;
    }
  }
  const used = [].concat(out.along ? out.along.cells : [], out.across ? out.across.cells : [], out.neckX ? out.neckX.cells : [], out.neckA ? out.neckA.cells : []);
  //   ⓑ free — 길 칸 둘레 2칸 없음 · rTouching 0 · 23칸 격자(겹침 없이)
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const o of RC.values()) { if (o.x < x0) x0 = o.x; if (o.y < y0) y0 = o.y; if (o.x > x1) x1 = o.x; if (o.y > y1) y1 = o.y; }
  const nearRoad = (x, y, R) => { for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (RC.has(K(x + dx, y + dy))) return true; return false; };
  for (let y = y0 + 11; y <= y1 && out.free.length < NFREE; y += 23) for (let x = x0 + 11; x <= x1 && out.free.length < NFREE; x += 23) {
    if (!ok(x, y) || nearRoad(x, y, 2) || !far(used, x, y, 10)) continue;
    if (RR.rTouching(RR.pieceCell(x, y)).length) continue;
    out.free.push([x, y]);
  }
  //   ⓒ near — 붐비는 길 칸(n ≥ 2) 바로 옆 4방 한 칸(그 칸엔 길 없음) · 서로 6칸 밖 · ⓐ ⓧ 에서 10칸 밖
  const nearSel = [];
  for (const o of cand) {
    if (nearSel.length >= NNEAR || o.n < 2) break;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const x = o.x + dx, y = o.y + dy;
      if (RC.has(K(x, y)) || !ok(x, y) || !far(used, x, y, 10) || !far(nearSel, x, y, 6)) continue;
      nearSel.push([x, y]); out.near.push([x, y, o.n]); break;
    }
  }
  return out;
}
//   ── 손짓 차례(틱마다 한 걸음) ──
const S = { started: false, done: false, plan: [], i: 0, state: 'idle', gapLeft: 0, cur: null, bot: null, botUse: 0, botPh: null };
function jobKey(sig, lvl) { return sig + '#' + lvl + ':' + lvl + ':1'; }
function stat1492(V) { try { const t = V.t1492Stat ? V.t1492Stat() : null; return t ? { cmHit: t.cmHit | 0, cmMiss: t.cmMiss | 0, fmHit: t.fmHit | 0, fmMiss: t.fmMiss | 0, rebegin: t.rebegin | 0, rebeginKept: t.rebeginKept | 0, rebeginAll: t.rebeginAll | 0, restart: t.restart | 0, restartAll: t.restartAll | 0, finSlices: t.finSlices | 0, yo: t.yo | 0 } : null; } catch (e) { return null; } }
function diff(a, b) { if (!a || !b) return null; const o = {}; for (const k of Object.keys(b)) { const d = (b[k] | 0) - (a[k] | 0); if (d) o[k] = d; } return o; }
function findClaim(P, x, y) { for (const c of H.claims.values()) if (c.ownerPid === P.playerId && Math.floor(c.x / SZ) === x && Math.floor(c.y / SZ) === y) return c; return null; }
function inQ(P) { const Q = H._t1440Q || []; for (const q of Q) if (q.player === P && !q.peek) return q; return null; }
function botFor(ph) { if (!S.bot || S.botPh !== ph || S.botUse >= 4) { S.bot = newBot(ph); S.botUse = 0; S.botPh = ph; } S.botUse++; return S.bot; }
function tryOnce(P, p) {
  P.x = p.x * SZ + SZ / 2; P.y = p.y * SZ + SZ / 2; P._t1440Msg = { type: 'claim', kind: 'temporary' };
  P._t1440Ok = p.sig; P._t1440Road = 'avoid:' + p.sig;
  const c0 = cpuMs(); try { H.tryClaim(P, 'temporary'); } catch (e) { p.err = String(e && e.message).slice(0, 200); }
  const dt = cpuMs() - c0;
  P._t1440Ok = null; P._t1440Road = null;
  return dt;
}
function issue(st, V, p) {
  const RR = H.RoadRule, P = botFor(p.ph);
  p.by = P.playerId; p.lvl = H._t1440VilLand(p.x, p.y) ? 3 : 2;
  const piece = RR.pieceCell(p.x, p.y); p.sig = H._t1440Sig(piece); p.key = jobKey(p.sig, p.lvl);
  p.touch0 = RR.rTouching(piece).length;
  p.t0 = tickN; p.s0 = stat1492(V); p.pt0 = (H._t1440Zs && H._t1440Zs.pendTicks) ? H._t1440Zs.pendTicks.length : 0; p.jobs = []; p.requeue = 0;
  P._msgs.length = 0;
  p.issueCpu = tryOnce(P, p);
  const c = findClaim(P, p.x, p.y);
  if (c) return settle(st, V, p, P, c, 0);
  const q = inQ(P);
  if (q) { p.jobs.push(q.job); S.cur = { p, P }; S.state = 'wait'; return; }
  return settle(st, V, p, P, null, 0);
}
function check(st, V) {
  const { p, P } = S.cur;
  const q = inQ(P);
  if (q) { if (!p.jobs.includes(q.job)) p.jobs.push(q.job); if (tickN - p.t0 > MAXWAIT) { p.timeout = true; settle(st, V, p, P, null, 0); } return; }
  const dt = tryOnce(P, p); p.placeCpu = r1((p.placeCpu || 0) + dt);
  const c = findClaim(P, p.x, p.y);
  if (c) return settle(st, V, p, P, c, dt);
  const q2 = inQ(P);
  if (q2) { p.requeue++; if (!p.jobs.includes(q2.job)) p.jobs.push(q2.job); return; }
  return settle(st, V, p, P, null, dt);
}
function settle(st, V, p, P, c, placeDt) {
  const job = H._t1440Jc ? H._t1440Jc.get(p.key) : null;
  const J = job || p.jobs[p.jobs.length - 1] || null;
  const jobs = p.jobs.length ? p.jobs : (job ? [job] : []);
  let sl = 0, slMax = 0, cpu = 0;
  for (const j of jobs) { const s = SL.get(j); if (s) { sl += s.n; if (s.max > slMax) slMax = s.max; } cpu += j.cpu || 0; }
  if (!p.jobs.length && job) { const s = SL.get(job); if (s) { sl = s.n; slMax = s.max; } cpu = job.cpu || 0; }
  const ticks = tickN - p.t0;
  const out = {
    ph: p.ph, i: p.idx, x: p.x, y: p.y, lvl: p.lvl, nSel: p.n, touch0: p.touch0, placed: !!c, id: c ? c.id : null, pass: c ? !!c.t1440pass : null,
    ticks, sec: +(ticks * TICK_S).toFixed(2), queued: p.jobs.length > 0, requeue: p.requeue, timeout: !!p.timeout,
    v: J ? J.verdict : null, pairs: J && J.touch ? J.touch.length : null, slices: sl, sliceMax: r1(slMax), jobCpu: r1(cpu), issueCpu: r1(p.issueCpu || 0), placeCpu: r1(p.placeCpu || 0),
    tm: J && J.tm ? Object.fromEntries(Object.entries(J.tm).filter(([, v]) => v > 0.5).map(([k, v]) => [k, Math.round(v)])) : null,
    n: J && J.n ? Object.fromEntries(Object.entries(J.n).filter(([, v]) => v)) : null,
    fs: J && J.fs ? { runs: J.fs.runs | 0, pops: J.fs.pops | 0, cpu: Math.round(J.fs.cpu || 0) } : null,
    steps: J && J.stepOf ? [...J.stepOf.values()].reduce((m, s) => { m[s] = (m[s] || 0) + 1; return m; }, {}) : null,
    fail: J && J.fail ? J.fail.length : null, passBy: J && J.passBy ? J.passBy.size : null,
    d1492: diff(p.s0, stat1492(V)), zone: (H._t1440Zs && H._t1440Zs.pendTicks) ? H._t1440Zs.pendTicks.slice(p.pt0) : null,
    msg: c ? null : P._msgs.slice(-3),
  };
  rec.claims.push(out);
  S.cur = null; S.state = 'gap'; S.gapLeft = (p.ph === 'A' || p.ph === 'X' || p.ph === 'K' || p.ph === 'L') ? GAP : 1; S.i++;
  if (rec.claims.length % 10 === 0) save();
}
function summarize() {
  const by = {};
  for (const c of rec.claims) (by[c.ph] = by[c.ph] || []).push(c);
  const sum = {};
  for (const [ph, L] of Object.entries(by)) {
    const secs = L.map((c) => c.sec), q = L.filter((c) => c.queued);
    const vs = L.reduce((m, c) => { const k = c.placed ? (c.v || '?') : 'refused'; m[k] = (m[k] || 0) + 1; return m; }, {});
    sum[ph] = { n: L.length, placed: L.filter((c) => c.placed).length, sumSec: +secs.reduce((a, b) => a + b, 0).toFixed(2), minSec: Math.min(...secs), maxSec: Math.max(...secs), queued: q.length, maxTicks: Math.max(...L.map((c) => c.ticks)),
      jobCpuSum: Math.round(L.reduce((a, c) => a + (c.jobCpu || 0), 0)), placeCpuMax: Math.max(...L.map((c) => c.placeCpu || 0)), issueCpuMax: Math.max(...L.map((c) => c.issueCpu || 0)), sliceMax: Math.max(...L.map((c) => c.sliceMax || 0)), verdicts: vs,
      pairs0: L.filter((c) => (c.touch0 | 0) > 0).length };
  }
  return sum;
}
function text() {
  const L = [];
  L.push(`T1575 seq — 봇 날 ${rec.day} · 사이 ${rec.gap}틱 · 손잡이 ${JSON.stringify(rec.knobs)} · 길 칸 ${rec.pick ? rec.pick.rcCells : '?'}(가장 붐빈 칸 쌍 ${rec.pick ? rec.pick.rcMax : '?'})`);
  for (const c of rec.claims) if (c.ph === 'A' || c.ph === 'X' || c.ph === 'K' || c.ph === 'L' || !c.placed || c.queued) L.push(`${c.ph} ${c.i} (${c.x},${c.y}) n=${c.nSel ?? '-'} 닿음=${c.touch0} 쌍=${c.pairs ?? '-'} 답=${c.placed ? c.v : '못놓음'} 틱=${c.ticks} 초=${c.sec} 몫=${c.slices} 긴몫=${c.sliceMax} 판정CPU=${c.jobCpu} 첫손짓=${c.issueCpu} 놓기=${c.placeCpu} 다시줄=${c.requeue}${c.msg && c.msg.length ? ' 알림=' + c.msg.join(' / ') : ''}`);
  for (const [ph, s] of Object.entries(rec.sum || {})) L.push(`합 ${ph}: ${s.n}칸 · 놓음 ${s.placed} · 확정 합 ${s.sumSec}초(칸마다 ${s.minSec} ~ ${s.maxSec}) · 줄 선 칸 ${s.queued} · 가장 긴 ${s.maxTicks}틱 · 판정 CPU 합 ${s.jobCpuSum} ms · 놓기 CPU 가장 큼 ${s.placeCpuMax} ms · 첫 손짓 CPU 가장 큼 ${s.issueCpuMax} ms · 몫 가장 김 ${s.sliceMax} ms · 길 닿은 칸 ${s.pairs0} · 답 ${JSON.stringify(s.verdicts)}`);
  if (rec.err) L.push('err ' + rec.err.split('\n')[0]);
  return L.join('\n') + '\n';
}
function finish() {
  S.done = true; rec.endTick = tickN; rec.sum = summarize(); save();
  try { fs.writeFileSync(OUT.replace(/\.json$/, '') + '.txt', text()); } catch (e) {}
  console.log(`[T1575] seq 끝 — ${rec.claims.length}손짓 · ${JSON.stringify(Object.fromEntries(Object.entries(rec.sum).map(([k, v]) => [k, v.sumSec])))}`);
}
function onTick(st, V) {
  if (S.done) return;
  if (!S.started) {
    const d = (st.world && st.world.day) | 0;
    if (d < DAY || !Hz() || !st.routeCache || !V.__t1440) return;
    S.started = true; rec.startTick = tickN;
    const PL = H.players, _get = PL.get;
    PL.get = function (k) { const b = BOTS.get(k); return b || _get.call(this, k); };   // 봇 몸이 줄에서 안 빠지게(T1492 ③) — 이 Map 을 훑는 문은 봇을 못 본다
    const c0 = cpuMs(); rec.pick = pick(st, V); rec.pick.cpuMs = Math.round(cpuMs() - c0);
    const P = rec.pick, plan = [];
    if (P.neckX) P.neckX.cells.forEach(([x, y], i) => plan.push({ ph: 'K', idx: i, x, y, n: P.neckX.n[i] }));
    if (P.neckA) P.neckA.cells.forEach(([x, y], i) => plan.push({ ph: 'L', idx: i, x, y, n: P.neckA.n[i] }));
    if (P.along && PH.has('A')) P.along.cells.forEach(([x, y], i) => plan.push({ ph: 'A', idx: i, x, y, n: P.along.n[i] }));
    if (P.across && PH.has('X')) P.across.cells.forEach(([x, y], i) => plan.push({ ph: 'X', idx: i, x, y, n: P.across.n[i] }));
    if (PH.has('F')) P.free.forEach(([x, y], i) => plan.push({ ph: 'F', idx: i, x, y, n: 0 }));
    if (PH.has('N')) P.near.forEach(([x, y, n], i) => plan.push({ ph: 'N', idx: i, x, y, n }));
    S.plan = plan; save();
    console.log(`[T1575] seq 시작 — 날 ${d} · 길 칸 ${P.rcCells} · along ${P.along ? P.along.at : '없음'} · across ${P.across ? P.across.at : '없음'} · free ${P.free.length} · near ${P.near.length} · 목 ${P.necks == null ? '-' : P.necks}(K ${P.neckX ? P.neckX.at + ' 폭 ' + P.neckX.width : '없음'} · L ${P.neckA ? P.neckA.at + ' 폭 ' + P.neckA.width : '없음'}) · 차례 ${[...PH].join('')} · 고르기 ${P.cpuMs} ms`);
    return;
  }
  if (S.state === 'gap') { if (--S.gapLeft > 0) return; S.state = 'idle'; }
  if (S.state === 'wait') return check(st, V);
  if (S.state === 'idle') { if (S.i >= S.plan.length) return finish(); return issue(st, V, S.plan[S.i]); }
}
process.on('exit', () => { try { if (!rec.sum && rec.claims.length) { rec.sum = summarize(); fs.writeFileSync(OUT.replace(/\.json$/, '') + '.txt', text()); } rec.exitTick = tickN; save(); } catch (e) {} });
