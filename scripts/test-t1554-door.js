#!/usr/bin/env node
'use strict';
// @regress
// @bait 2
// === scripts/test-t1554-door.js — 자리 쓰기 문 하나(`body-cols` `DOOR` · `onWrite`) · 깬 몸 줄 ③ 잠든 몸 거름(공간 색인 · 밀기) [T1554] ===
//   존을 띄우지 않는다 — 자식 프로세스(손잡이 env 가 모듈을 읽을 때 정해지므로 팔마다 하나)가 `server/stand-skip.js`(PMap · OrdSet · 칸) · `server/awake-list.js` ·
//   `server/body-cols.js` · `server/quadtree.js` 를 싣고, `server/zone.js` 글자에서 공간 색인(`_spKeep` · `_t774Put` · `_rebuildSpatialInc` · `_zVerify` · `_zSepV`) 과
//   서로 비키기(`sepNpcs` · `_sepPut`)를 떠서 vm 에 싣는다(사본 0 — 제품 글자 그대로).
//   ① 정적 — 네 파일(zone · villages · war-live · war-snapshot-host)의 몸 x · y 쓰기 자리가 전부 쓰기 문(`T1554_W` 켬 갈래 `BC.w` · `wx` · `wy`)을 지나거나 몸이 아닌 것으로 적혀 있다(표 = `T1554_TABLE=<파일>`)
//   ② 동적 — 대본 600 틱(씨앗 고정): 들고 남(spawn · delete · 같은 열쇠 다른 몸 · 차례 되돌림) · 사람 걸음 · 활성 집합 바뀜(바뀐 글자 · 같은 글자 새 객체 · 차례만 바뀜) ·
//      주민 걸음 · 잠든 주민이 가끔 움직임(캐러밴 꼴 — 활성 밖 · 활성 안으로 들어옴) · 체력 · 넘김 중.
//      종전 글자(a23a76c57 의 `_rebuildSpatialInc` · `sepNpcs` — 이 파일에 박음) ↔ 끔 ↔ 값 3 ↔ 값 3v ↔ (T1145 열 켬 + 3): 틱마다
//      ⓐ 색인 줄(항목 차례 · x · y · 둘레 질의 차례) ⓑ 칸 열(몸 차례 · 청크 · 활성) ⓒ T774 열(x · y · 정체) ⓓ 밀기 뒤 주민 자리 비트가 같다.
//      ③ 값 3 은 실제로 건넜다(`zskip` · `sskip` > 0 · 깨움 · 판 수) · 3v 어긋남 0.
//   ★미끼 둘 [T1356 규약 — 바꾼 자리 1곳 · 그 판정 줄이 빨강]:
//      ⓐ 대본의 "잠든 주민이 활성 안으로 뜀" 한 자리가 쓰기 문을 건너뛰고 `p.x = …` 로 씀 → 값 3 의 ⓐ 색인 줄 빨강(끔과 다름) · 3v 어긋남 > 0
//      ⓑ 존 글자 사본에서 끔 갈래 한 줄(색인을 통째로 다시 세우는 갈래의 "활성 밖 주민 건넘")을 뗌 → 끔 ≠ 종전 글자(ⓐ 색인 줄) 빨강
//   날짜 · 벽시계를 안 쓴다(틱 번호 · 고정 수 대본만).
const path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm'), { spawnSync } = require('child_process');
if (require.main === module) require('./lib-port').noCentral();   // [T1288 ⑯d] 존을 안 띄운다 — 혹시 띄워도 남의 central 에 붙지 않게
const ROOT = path.join(__dirname, '..');

// 종전 글자(`a23a76c57` — T1554 앞의 zone.js) — 끔 갈래가 이것과 같은 일을 하나
const OLD_INDEX = `function _rebuildSpatialInc(nowIT, W, H) {
  const S = _spInc;
  // ── 활성 청크 집합이 **순서까지** 지난 판과 같은가(같으면 몸마다 청크만 보면 된다)
  let keysSame = true, ki = 0;
  for (const k of activeChunkKeys) { if (keysSame && S.keys[ki] !== k) keysSame = false; S.keys[ki++] = k; }
  if (ki !== S.keys.length) { keysSame = false; S.keys.length = ki; }
  const cs = chunkManager.chunkSize;
  // ── 주민 — 한 바퀴에 입력 타임아웃 · 활성 여부(캐시) · 나무 유지 판정
  let ok = qtPlayers instanceof QuadtreeInc, j = 0, i = 0;
  for (const p of players.values()) {
    if (nowIT !== undefined) _inputTOStep(p, nowIT);   // ★[T385] 앞 묶음 — 입력 타임아웃
    const cx = Math.floor(p.x / cs), cy = Math.floor(p.y / cs);
    let act;
    if (keysSame && S.ref[i] === p && S.cx[i] === cx && S.cy[i] === cy) act = S.act[i];
    else { act = activeChunkKeys.has(chunkManager.keyOf(cx, cy)); S.ref[i] = p; S.cx[i] = cx; S.cy[i] = cy; S.act[i] = act; }   // = isPositionActive(p.x, p.y)
    if (T774_ACTIVE_COL) _t774Put(i, p);   // ★[T774] 그 몸의 x · y(이 판 값) — 뒤 문이 "그 뒤 안 움직였나"를 본다
    i++;
    if (p.isNpc && !p.canadiaVillage && !act) continue;
    if (ok && !_spKeep(qtPlayers, S.pl, j, p, p.x, p.y)) ok = false;
    j++;
  }
  if (i < S.ref.length) { S.ref.length = i; S.cx.length = i; S.cy.length = i; S.act.length = i; }
  if (T774_ACTIVE_COL) { _t774N = i; _t774Src = activeChunkKeys; }
  if (ok && j !== S.pl.length) ok = false;
  if (!ok) {   // 통째로 — 종전과 같은 차례(활성 여부는 위에서 이번 판 값으로 적어 두었다)
    qtPlayers = new QuadtreeInc(0, 0, W, H); S.pl = []; let ii = 0;
    for (const p of players.values()) {
      const act = S.act[ii++];
      if (p.isNpc && !p.canadiaVillage && !act) continue;
      const e = { x: p.x, y: p.y, ref: p }; qtPlayers.insert(e); S.pl.push(e);
    }
    S.rebuilt.pl++;
  } else S.kept.pl++;
  // ── 몹 — 전부 넣는다(종전 그대로)
  ok = qtMobs instanceof QuadtreeInc; j = 0;
  for (const m of mobs.values()) { if (ok && !_spKeep(qtMobs, S.mob, j, m, m.x, m.y)) { ok = false; break; } j++; }
  if (ok && j !== S.mob.length) ok = false;
  if (!ok) {
    qtMobs = new QuadtreeInc(0, 0, W, H); S.mob = [];
    for (const m of mobs.values()) { const e = { x: m.x, y: m.y, ref: m }; qtMobs.insert(e); S.mob.push(e); }
    S.rebuilt.mob++;
  } else S.kept.mob++;
  // ── 건물 — 활성 청크 건물(종전 그대로 · 청크 차례 → 청크 안 차례)
  ok = qtBuildings instanceof QuadtreeInc; j = 0;
  outer: for (const k of activeChunkKeys) { const c = chunkManager.chunks.get(k); if (!c) continue;
    for (const b of c.buildings.values()) { if (ok && !_spKeep(qtBuildings, S.bld, j, b, b.x, b.y)) { ok = false; break outer; } j++; } }
  if (ok && j !== S.bld.length) ok = false;
  if (!ok) {
    qtBuildings = new QuadtreeInc(0, 0, W, H); S.bld = [];
    qtColl = new Quadtree(0, 0, W, H);   // ★[T449 ③] 벽 질의 격자 — 같은 자리 · 같은 차례에서 그 종류만
    for (const k of activeChunkKeys) { const c = chunkManager.chunks.get(k); if (c) for (const b of c.buildings.values()) { const e = { x: b.x, y: b.y, ref: b }; qtBuildings.insert(e); S.bld.push(e); if (COLL_TYPES.has(b.type)) qtColl.insert({ x: b.x, y: b.y, ref: b }); } }
    S.rebuilt.bld++;
  } else S.kept.bld++;
}`;

const OLD_SEP = `const SEP_SOFT_PX = 27.2, SEP_BODY_PX = 16, SEP_BK = 64;   // 0.85셀 개인공간 · 0.5셀 몸(NPC_BODY 정본 수동 동기) · 버킷 2셀
// ★★[T676 ③] 버킷 다시 쓰기 — \`T676_STAMP=1\` 이면 버킷 지도·배열·\`movers\` 를 틱마다 새로 안 짓고 비워서 다시 쓴다.
//   ★같은 답: 버킷 안 차례 = 넣은 차례(같다) · 지난 틱에만 쓴 버킷은 **빈 배열**로 남는다 ⇒ 아래 밀기 루프의 \`if (!c) continue\` 와
//     빈 \`for\` 는 같은 일이다(아무것도 안 더한다). 지도가 너무 커지면(버킷 6.5만 넘게 남으면) 비운다(답 무관).
const _sepG = new Map(), _sepUsed = [], _sepMovers = [];
function _sepPut(G, k, p) { let c = G.get(k); if (!c) G.set(k, c = []); if (!c.length) _sepUsed.push(c); c.push(p); }
function sepNpcs(dt) {
  let G, movers;
  if (T676_STAMP) {
    for (let i = 0; i < _sepUsed.length; i++) _sepUsed[i].length = 0;
    _sepUsed.length = 0; if (_sepG.size > 65536) _sepG.clear();
    G = _sepG; movers = _sepMovers; movers.length = 0;
  } else { G = new Map(); movers = []; }
  const gkey = (x, y) => ((x / SEP_BK) | 0) * 100000 + ((y / SEP_BK) | 0) + 5000000;
  for (const pid of npcs) {
    const p = players.get(pid);
    if (!p || p.hp <= 0 || p.handingOff) continue;
    if (!p.canadiaVillage && !isPositionActive(p.x, p.y)) continue;   // dormant 스킵(비용·기존 정지 규약 동일)
    const k = gkey(p.x, p.y);
    if (T676_STAMP) _sepPut(G, k, p);
    else { const c = G.get(k); c ? c.push(p) : G.set(k, [p]); }
    if (p.simCaravan || p.simWar) continue;   // 단일 작성자 계약 — 고정체로만 참여
    movers.push(p);
  }
  for (const p of (T1498_AW2 ? AW.list() : players.values())) {   // 사람 = 밀리지 않는 고정체 등록(NPC가 비켜감) · ★[T1498 ②] 켬 = 사람 줄(players 차례 그대로 — 버킷 안 차례 같음)
    if (p.isNpc || p.handingOff) continue;
    const k = gkey(p.x, p.y);
    if (T676_STAMP) _sepPut(G, k, p);
    else { const c = G.get(k); c ? c.push(p) : G.set(k, [p]); }
  }
  const R2 = SEP_SOFT_PX * SEP_SOFT_PX;
  const push = Math.min(16, 26 * dt);   // 소프트 밀림 상한(랩 min(0.5, 0.35·dGM)셀 동형 스케일)
  for (const p of movers) {
    let sx = 0, sy = 0, n = 0, hx = 0, hy = 0, hn = 0;
    const bx = (p.x / SEP_BK) | 0, by = (p.y / SEP_BK) | 0;
    for (let ix = bx - 1; ix <= bx + 1; ix++) for (let iy = by - 1; iy <= by + 1; iy++) {
      const c = G.get(ix * 100000 + iy + 5000000);
      if (!c) continue;
      for (const o of c) {
        if (o === p || (o.floor || 0) !== (p.floor || 0)) continue;
        const dx = p.x - o.x, dy = p.y - o.y, d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          sx += dx / d * (1 - d / SEP_SOFT_PX); sy += dy / d * (1 - d / SEP_SOFT_PX); n++;
          if (d < SEP_BODY_PX) { hx += dx / d * (SEP_BODY_PX - d) * 0.5; hy += dy / d * (SEP_BODY_PX - d) * 0.5; hn++; }   // ★몸 하한 침범분 위치보정 누적(소프트와 별개 층)
        }
      }
    }
    if (!n && !hn) continue;
    let mx = n ? sx / n * push : 0, my = n ? sy / n * push : 0;
    if (hn) { const hl = Math.hypot(hx, hy); if (hl > 1e-9) { const hk = Math.min(1, Math.max(push, 2.5) / hl); mx += hx * hk; my += hy * hk; } }   // 몸 겹침 해소 최소 2.5px/틱(랩 0.08셀 동형) — 1×에서도 수 틱 내 단단히 풀림
    const pf = p.floor || 0;
    const nx = p.x + mx, ny = p.y + my;
    if (T1322_PF) _t1322Touch(p);   // ★[T1322] 몸을 옮기기 전 — 첫 거름 표를 내린다(미룬 도장 = 옮기기 전 자리)
    if (!isTerrainBlockedLocal(nx, p.y) && !isBlockedByWall(nx, p.y, p.x, p.y, pf)) { if (T1145_XY_COLS) BC.wx(p, nx); else p.x = nx; }   // 물·벽 변으로는 안 밀림(성분별 취소) · ★[T1145] 켬 = 쓰기 길
    if (!isTerrainBlockedLocal(p.x, ny) && !isBlockedByWall(p.x, ny, p.x, p.y, pf)) { if (T1145_XY_COLS) BC.wy(p, ny); else p.y = ny; }
  }
}`;

// ── 자식: 한 팔(env 가 손잡이 · mode = old | new · bait = '' | bypass) ──────────────────────────────────────────
if (process.argv[2] === '--child') {
  const zoneFile = process.argv[3], mode = process.argv[4], bait = process.argv[5] || '', outFile = process.argv[6];
  const Z = fs.readFileSync(zoneFile, 'utf8');
  const SS = require(path.join(ROOT, 'server', 'stand-skip.js')), AW = require(path.join(ROOT, 'server', 'awake-list.js')), BC = require(path.join(ROOT, 'server', 'body-cols.js'));
  const { Quadtree, QuadtreeInc } = require(path.join(ROOT, 'server', 'quadtree.js'));
  const cut = (a, b) => { const i = Z.indexOf(a), j = Z.indexOf(b, i); if (i < 0 || j < 0) throw new Error('자를 자리 없음: ' + a.slice(0, 40)); return Z.slice(i, j); };
  const W = 1000, H = 1000, CS = 100;
  const players = SS.newPlayers(), npcs = SS.newNpcs();
  const T1498_AW1 = SS.AW_ON && AW.LEVEL >= 1, T1145_XY_COLS = BC.ON;
  const T1554_Z = mode === 'new' && T1498_AW1 && AW.LEVEL >= 3;   // ★[T1584] zone 의 지금 식과 같다 — `!T1145_XY_COLS` 는 뺐다(`bindMap` 이 PMap 문을 지난다 · T1554 회부 2)
  const ctx = { players, npcs, mobs: new Map(), SS, AW, BC, Quadtree, QuadtreeInc, process, console, Math, Object, Float64Array, Number, Infinity,
    T1145_XY_COLS, T1554_W: mode === 'new' ? BC.DOOR : false, T1554_Z, T1554_ZV: T1554_Z && AW.VERIFY, T1584_B: false, T1584_BV: false, T1599_Q: false, T1599_QV: false, _CK: { bver: () => 1 }, T1498_AW2: T1498_AW1 && AW.LEVEL >= 2, T676_STAMP: true, T1322_PF: false, _t1322Touch: () => {},
    COLL_TYPES: new Set(), chunkManager: { chunkSize: CS, keyOf: (cx, cy) => cx + '_' + cy, chunks: new Map() },
    isTerrainBlockedLocal: (x, y) => Math.floor(x / 10) % 13 === 5 && Math.floor(y / 10) % 3 === 0,
    isBlockedByWall: (x, y, ox, oy) => Math.floor(x / 25) === 17 && Math.floor(ox / 25) !== 17 };
  vm.createContext(ctx);
  // 같이 쓰는 덩이는 지금 글자 그대로(종전 ↔ 지금 사이에 안 바뀐 것) · 바뀐 두 함수만 mode 에 따라 종전 글자 ↔ 지금 글자
  const head = cut('const _spInc = ', 'function _t774Act(');
  const inputTO = cut('function _inputTOStep(', '// AOI: 활성 청크 안 건물만');
  let idxSrc, sepSrc, zsrc = '';
  if (mode === 'old') { idxSrc = OLD_INDEX; sepSrc = OLD_SEP; }
  else { zsrc = cut('const _zS = ', 'function _rebuildSpatialInc('); idxSrc = cut('function _rebuildSpatialInc(', 'function rebuildSpatialIndex('); sepSrc = cut('const SEP_SOFT_PX = ', '\n// ★[T316] 이 NPC 가'); }
  const prelude = 'let activeChunkKeys = new Set(), qtPlayers, qtMobs, qtResources, qtBuildings, qtColl;\n'
    + 'function isPositionActive(x, y) { return activeChunkKeys.has(chunkManager.keyOf(Math.floor(x / chunkManager.chunkSize), Math.floor(y / chunkManager.chunkSize))); }\n';
  const epilog = '\nthis.__api = { rebuild: _rebuildSpatialInc, sep: sepNpcs, spInc: _spInc, t774: () => ({ X: _t774X, Y: _t774Y, N: _t774N, src: _t774Src }), qt: () => qtPlayers,'
    + ' setActive: (s) => { activeChunkKeys = s; }, active: () => activeChunkKeys };';
  vm.runInContext([prelude, inputTO, head, zsrc, idxSrc, '\n', sepSrc, epilog].join('\n'), ctx, { filename: 'zone-excerpt.js' });
  const api = ctx.__api;
  if (T1554_Z) { AW.bindSleep(SS.slot, SS.own); BC.onWrite(AW.wake); }   // zone.js 의 같은 두 줄
  // 대본 — 씨앗 고정(어느 팔이든 같은 쓰기) · 쓰기는 zone 과 같은 꼴(`T1554_W` 켬 = 쓰기 문 · 끔 = 종전 글자)
  let sd = 1554; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const put = (p, x, y) => { if (ctx.T1554_W) BC.w(p, x, y); else { p.x = x; p.y = y; } };
  let pidN = 0; const cl = (v) => Math.max(1, Math.min(W - 1, v));
  const mk = (kind) => {
    const pid = (kind === 'h' ? 'h' : 'n') + (pidN++);
    const c = r() < 0.5, p = { pid, x: cl(c ? 250 + r() * 120 : 600 + r() * 300), y: cl(c ? 250 + r() * 120 : 550 + r() * 350), hp: 10, vx: 0, vy: 0, floor: 0, handingOff: false, lastSeen: 1000 };
    if (kind !== 'h') p.isNpc = true;
    if (kind === 'v') p.canadiaVillage = true;
    if (kind === 'c') p.simCaravan = true;
    return p;
  };
  const add = (p) => { SS.install(p); players.set(p.pid, p); if (p.isNpc) npcs.add(p.pid); };
  const humans = [];
  for (let i = 0; i < 5; i++) { const p = mk('h'); humans.push(p); add(p); }
  for (let i = 0; i < 150; i++) add(mk(i % 8 === 0 ? 'v' : i % 11 === 0 ? 'c' : 'd'));
  const wantActive = () => { const s = new Set(); for (const p of players.values()) { if (p.isNpc) continue; const cx = Math.floor(p.x / CS), cy = Math.floor(p.y / CS); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { if (cx + dx >= 0 && cy + dy >= 0 && cx + dx < 10 && cy + dy < 10) s.add(ctx.chunkManager.keyOf(cx + dx, cy + dy)); } } return s; };
  const same = (a, b) => { if (a.size !== b.size) return false; const x = [...a], y = [...b]; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
  const num = (v) => (Object.is(v, -0) ? '-0' : String(v));
  const ev = { spawn: 0, del: 0, rekey: 0, reorder: 0, humanMove: 0, hop: 0, walk: 0, dormMove: 0, jumpIn: 0, actSwap: 0, actCopy: 0, actReorder: 0, sepSwap: 0 };
  api.setActive(wantActive());
  const trace = [];
  for (let t = 0; t < 600; t++) {
    const now = 1000 + t * 33;
    // 1. 들고 남 · 사람 걸음
    const u = r(), keys = [...players.keys()];
    if (u < 0.015) { add(mk('d')); ev.spawn++; }
    else if (u < 0.02) { const p = mk('h'); humans.push(p); add(p); ev.spawn++; }
    else if (u < 0.04 && keys.length) { const k = keys[Math.floor(r() * keys.length)], p = players.get(k); if (p && p.isNpc) { players.delete(k); npcs.delete(k); ev.del++; } }
    else if (u < 0.05 && keys.length) { const k = keys[Math.floor(r() * keys.length)], o = players.get(k); if (o && o.isNpc) { const nb = Object.assign({}, o); SS.install(nb); players.set(k, nb); ev.rekey++; } }   // 같은 열쇠 다른 몸(새 칸)
    else if (u < 0.06 && keys.length) { const k = keys[Math.floor(r() * keys.length)], o = players.get(k); if (o) { players.delete(k); players.set(k, o); if (o.isNpc) { npcs.delete(k); npcs.add(k); } ev.reorder++; } }   // 차례 되돌림
    for (const p of humans) { if (!players.has(p.pid) || players.get(p.pid) !== p) continue; p.lastSeen = now - (r() < 0.1 ? 3000 : 0); if (r() < 0.3) { put(p, cl(p.x + (r() - 0.5) * 16), cl(p.y + (r() - 0.5) * 16)); ev.humanMove++; } else r(); r(); }
    if (r() < 0.012) { const p = humans[Math.floor(r() * humans.length)]; if (p && players.get(p.pid) === p) { put(p, cl(r() * W), cl(r() * H)); ev.hop++; } }   // 사람이 멀리 뜀 — 활성 집합이 크게 바뀐다
    // 2. 활성 집합(zone 은 틱마다 새로 짓는다 — 글자가 같으면 같은 차례)
    const want = wantActive(), cur = api.active(), q = r();
    if (!same(want, cur)) { api.setActive(want); ev.actSwap++; }
    else if (q < 0.10) { api.setActive(new Set(cur)); ev.actCopy++; }
    else if (q < 0.14 && cur.size > 1) { api.setActive(new Set([...cur].reverse())); ev.actReorder++; }
    // 3. 공간 색인(틱 머리)
    api.rebuild(now, W, H);
    const S = api.spInc, qt = api.qt(), T = api.t774();
    const row = {
      idx: S.pl.map((e) => e.ref.pid + ':' + num(e.x) + ',' + num(e.y)).join(' ') + ' | ' + [[100, 100, 160], [500, 500, 320], [880, 300, 220], [300, 300, 120]].map(([x, y, rr]) => qt.queryCircle(x, y, rr).map((e) => e.pid).join(',')).join(' / '),
      col: S.ref.map((p) => p.pid).join(',') + ' | ' + S.cx.join(',') + ' | ' + S.cy.join(',') + ' | ' + S.act.map((a) => (a ? 1 : 0)).join(''),
      t774: T.N + ' ' + (T.src === api.active()) + ' ' + Array.from(T.X.subarray(0, T.N)).map(num).join(',') + ' ' + Array.from(T.Y.subarray(0, T.N)).map(num).join(','),
    };
    // 4. 이 틱의 걸음(색인 뒤)
    const list = [...players.values()];
    for (const p of list) {
      if (!p.isNpc) continue;
      if (isActive(p)) { if (r() < 0.35) { put(p, cl(p.x + (r() - 0.5) * 12), cl(p.y + (r() - 0.5) * 12)); ev.walk++; } else r(), r(); }
      else if (!p.canadiaVillage && r() < 0.015) { put(p, cl(p.x + (r() - 0.5) * 40), cl(p.y + (r() - 0.5) * 40)); ev.dormMove++; }   // 캐러밴 꼴 — 활성 밖에서 가끔 움직임
      else r(), r();
      if (r() < 0.01) p.hp = p.hp > 0 ? 0 : 10;
      if (r() < 0.01) p.handingOff = !p.handingOff;
    }
    if (t % 25 === 12) {   // 잠든 주민 하나가 활성 안으로 뜀(색인 뒤 · 다음 색인 앞)
      const sl = list.filter((p) => p.isNpc && !p.canadiaVillage && !isActive(p)), h = humans.find((p) => players.get(p.pid) === p);
      if (sl.length && h) {
        const p = sl[Math.floor(r() * sl.length)], jx = cl(h.x + (r() - 0.5) * 60), jy = cl(h.y + (r() - 0.5) * 60);
        if (bait === 'bypass') { p.x = jx; p.y = jy; } else put(p, jx, jy);   // ★미끼 ⓐ 의 자리 — 미끼 판은 쓰기 문을 건너뛴다(대본 · 난수 차례는 같다)
        ev.jumpIn++;
      }
    }
    if (r() < 0.06) { api.setActive(new Set(api.active())); ev.sepSwap++; }   // 색인 뒤 같은 글자 새 집합 객체(밀기는 색인 때 객체가 아니면 다 본다)
    // 5. 서로 비키기
    api.sep(1 / 30);
    row.sep = [...players.values()].filter((p) => p.isNpc).map((p) => num(p.x) + ',' + num(p.y)).join(';');
    trace.push(row);
  }
  fs.writeFileSync(outFile, JSON.stringify({ trace, ev, st: AW.st, on3: T1554_Z, door: !!ctx.T1554_W, rebuilt: api.spInc.rebuilt, kept: api.spInc.kept }));
  return;
  function isActive(p) { return api.active().has(ctx.chunkManager.keyOf(Math.floor(p.x / CS), Math.floor(p.y / CS))); }
}

// ── 어미 ───────────────────────────────────────────────────────────────────────
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) { pass++; console.log('  ✓ ' + m + (d !== undefined ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + m + (d !== undefined ? '  ' + d : '')); } };
const SV = path.join(ROOT, 'server');
const ZF = path.join(SV, 'zone.js'), ZS = fs.readFileSync(ZF, 'utf8');
const hasDoor = fs.existsSync(path.join(SV, 'body-cols.js')) && /DOOR/.test(fs.readFileSync(path.join(SV, 'body-cols.js'), 'utf8')) && /T1554_W/.test(ZS);
ok(hasDoor, '[전제] 쓰기 문(`body-cols` `DOOR`)과 존 글자(`T1554_W`)가 있다(옛 코드면 여기서 빨강)');
if (!hasDoor) { console.log(`\n${pass} 통과 · ${fail} 실패`); process.exit(1); }

// ── ① 정적 — 몸 x · y 쓰기 자리 전수 ───────────────────────────────────────────
console.log('\n① 정적 — 몸 x · y 쓰기 자리가 전부 쓰기 문을 지난다(아니면 몸이 아닌 것으로 적혀 있다)');
const FILES = ['zone.js', 'villages.js', 'war-live.js', 'war-snapshot-host.js'];
// 몸이 아닌 x · y 쓰기(받는 이 · 까닭) — 새 쓰기 자리가 이 목록에 없으면 빨강이다(몸이면 쓰기 문으로 · 몸이 아니면 여기에 적는다)
const NOT_BODY = [
  ['zone.js', /\be\.x = x; e\.y = y;/, '공간 색인 항목(`_spKeep`)'],
  ['zone.js', /\br\.x = s\.x/, '터 기록(`_t1455` 자리 표)'],
  ['zone.js', /\bm\.x = (clamp\(ox|ox; m\.y = oy|x; m\.y = y; m\.g|nx; m\.y = ny)/, '짐승(mob) · 던짐 표'],
  ['zone.js', /\bS\.(x|y) = /, '막힘 자리 기록(`_stuckPos` · 몸 자리가 아니라 지난 자리 장부)'],
  ['zone.js', /\ba\.x \+= a\.vx/, '화살(arrow)'],
  ['zone.js', /\bbest\.(x|y) = /, '회피 목표 점(객체 리터럴)'],
  ['zone.js', /\btarget\.(x|y) \+=/, '일터 목표 점(지형 군집 좌표)'],
  ['zone.js', /\bm\.x = nx; m\.y = ny/, '짐승(mob)'],
  ['villages.js', /\bF\.x \+= X\.size/, '합계 객체'],
  ['villages.js', /\bo\.x = g\.cmd\.cx/, '일반 객체(`_t804o`)'],
  ['villages.js', /\be\.x \+= r\.x/, '합계 객체'],
  ['villages.js', /\bu\.(x|y) (=|\+=) /, '전쟁 병사(`g.units` — 몸에 묶인 병사는 war-live 접근자(`T1554_W` 켬 = `BC.wx`)가 받는다)'],
  ['war-live.js', /\b[ua]\.(x|y) = /, '전쟁 병사(`u` · `a`) — 몸에 묶인 병사는 아래 접근자(`T1554_W` 켬 = 쓰기 문)가 받는다'],
  ['war-live.js', /this\.#p\.(x|y) = |\bp\.(x|y) = v \* /, '종전 접근자(끔 갈래) — `T1554_W` 켬이면 `d1145()` · `_t1145Bind` 가 같은 칸을 쓰기 문으로 덮는다'],
];
const stripC = (l) => l.replace(/(^|[^:'"`])\/\/.*$/, '$1');
const RW = /([A-Za-z_$#][\w$.#]*)\.(x|y)\s*(?:[-+*\/]?=(?!=)|\+\+|--)/g;
const sites = [];
for (const f of FILES) {
  const L = fs.readFileSync(path.join(SV, f), 'utf8').split('\n');
  const fnAt = (i) => { for (let k = i; k >= Math.max(0, i - 400); k--) { const m = /\b(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/.exec(L[k]) || /^\s*(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w$]+)\s*=>/.exec(L[k]) || /^(setInterval)\(/.exec(L[k]); if (m) return m[1]; } return '(위)'; };
  for (let i = 0; i < L.length; i++) {
    const code = stripC(L[i]); if (/^\s*(\*|\/\*)/.test(code)) continue;
    if (/BC\.w[xy]?\(/.test(code) || /_BC\.w[xy]?\(/.test(code)) {   // 쓰기 문 부름(켬 갈래 · 또는 무조건)
      const m = /BC\.(w[xy]?)\(/.exec(code); sites.push({ f, line: i + 1, fn: fnAt(i), kind: /T1554_W/.test(code) || /_BC\./.test(code) ? '문(켬 갈래)' : '문(무조건)', t: m[1] });
    }
    let m; RW.lastIndex = 0;
    while ((m = RW.exec(code))) {
      const recv = m[1];
      let door = false;
      // 같은 줄 — `BC.w*(recv, …)` 가 앞에 있고 이 쓰기가 그 `else` 갈래
      const esc = recv.replace(/[.$#]/g, '\\$&');
      const dre = new RegExp('BC\\.w[xy]?\\(\\s*' + esc + '\\s*[,)]');
      if (/T1554_W/.test(code) && dre.test(code) && /\belse\b/.test(code.slice(0, m.index))) door = true;
      for (let k = i - 1; !door && k >= Math.max(0, i - 9); k--) { const c2 = stripC(L[k]); if (/T1554_W/.test(c2) && dre.test(c2)) { const between = L.slice(k, i + 1).map(stripC).join('\n'); if (/\belse\b/.test(between.slice(between.indexOf('BC.w')))) door = true; break; } }
      if (door) { sites.push({ f, line: i + 1, fn: fnAt(i), kind: '종전 갈래(끔)', t: recv + '.' + m[2] }); continue; }
      const nb = NOT_BODY.find(([ff, re]) => ff === f && re.test(code));
      sites.push(nb ? { f, line: i + 1, fn: fnAt(i), kind: '몸 아님', t: recv + '.' + m[2], why: nb[2] } : { f, line: i + 1, fn: fnAt(i), kind: '빨강', t: recv + '.' + m[2], text: code.trim().slice(0, 140) });
    }
  }
}
const by = (f, k) => sites.filter((s) => s.f === f && s.kind === k).length;
const red = sites.filter((s) => s.kind === '빨강');
ok(red.length === 0, '① 쓰기 문을 안 지나는 몸 x · y 쓰기 0(몸이면 `T1554_W` 문으로 · 아니면 `NOT_BODY` 에 까닭을 적는다)', red.slice(0, 6).map((s) => `${s.f}:${s.line} ${s.fn} ${s.text}`).join(' | '));
const doorN = (f) => by(f, '문(켬 갈래)') + by(f, '문(무조건)');
ok(doorN('zone.js') >= 22 && doorN('villages.js') >= 25 && doorN('war-live.js') >= 3 && doorN('war-snapshot-host.js') === 2, '① 문 자리 수 — zone ≥ 22 · villages ≥ 25 · war-live ≥ 3 · war-snapshot-host 2(무조건)', FILES.map((f) => `${f} ${doorN(f)}`).join(' · '));
ok(by('zone.js', '종전 갈래(끔)') >= 20 && by('villages.js', '종전 갈래(끔)') >= 20, '① 켬 갈래마다 끔 갈래(종전 글자)가 짝으로 남아 있다', `zone ${by('zone.js', '종전 갈래(끔)')} · villages ${by('villages.js', '종전 갈래(끔)')}`);
ok(/const T1554_W = BC\.DOOR;/.test(ZS) && /const T1554_W = BC\.DOOR;/.test(fs.readFileSync(path.join(SV, 'villages.js'), 'utf8')) && /const T1554_W = !!\(_BC && _BC\.DOOR\);/.test(fs.readFileSync(path.join(SV, 'war-live.js'), 'utf8')), '① 문 손잡이는 `BC.DOOR` 하나(존 · 마을 · 전쟁 판 셋 다)');
ok(!/BC\.ON\b[^;\n]*\?[^;\n]*BC\.w/.test(ZS) && (ZS.match(/if \(T1145_XY_COLS\) BC\.w/g) || []).length === 0, '① 옛 문 손잡이(`if (T1145_XY_COLS) BC.w`)가 존에 안 남았다(두 문 손잡이 금지)');
if (process.env.T1554_TABLE) { fs.writeFileSync(process.env.T1554_TABLE, '파일:줄\t함수\t갈래\t받는 이 · 칸\t까닭\n' + sites.map((s) => `${s.f}:${s.line}\t${s.fn}\t${s.kind}\t${s.t}\t${s.why || ''}`).join('\n') + '\n'); }

// ── ② 동적 ─────────────────────────────────────────────────────────────────────
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1554-'));
let runN = 0;
function run(env, zf, mode, bait) {
  const e = Object.assign({}, process.env); delete e.T1498_AWAKE; delete e.T1145_XY_COLS; delete e.T1348_LOOP; delete e.T1322_PREFILTER; delete e.T774_ACTIVE_COL; Object.assign(e, env);
  const of = path.join(TMP, 'out-' + (++runN) + '.json');
  const r = spawnSync(process.execPath, [__filename, '--child', zf, mode, bait || '', of], { env: e, encoding: 'utf8', maxBuffer: 1 << 28 });
  try { return JSON.parse(fs.readFileSync(of, 'utf8')); } catch (x) { return { err: 'no-output ' + (r.stderr || '').slice(0, 700) }; }
}
const put = (name, src) => { const f = path.join(TMP, name); fs.writeFileSync(f, src); return f; };
const bait = (src, a, b) => { const n = src.split(a).length - 1; return { src: n === 1 ? src.replace(a, () => b) : null, n }; };
const COMP = [['idx', 'ⓐ 색인 줄(항목 차례 · x · y · 둘레 질의 차례)'], ['col', 'ⓑ 칸 열(몸 차례 · 청크 · 활성)'], ['t774', 'ⓒ T774 열(x · y · 정체)'], ['sep', 'ⓓ 밀기 뒤 주민 자리 비트']];
const sameC = (A, B, c) => !!A && !!B && !A.err && !B.err && A.trace.length === B.trace.length && A.trace.every((row, i) => row[c] === B.trace[i][c]);
const firstDiff = (A, B, c) => { if (!A || !B || A.err || B.err) return '(판 없음)'; const i = A.trace.findIndex((row, k) => row[c] !== B.trace[k][c]); return i < 0 ? '' : `틱 ${i}`; };

console.log('\n② 동적 — 종전 글자 ↔ 끔 ↔ 값 3 ↔ 값 3v ↔ (T1145 열 켬 + 3): 600 틱 · 틱마다 같다');
const OLD = run({ T1498_AWAKE: '0' }, ZF, 'old'), OFF = run({ T1498_AWAKE: '0' }, ZF, 'new'),   // ★[T1603] 켬 기본 3 — 끔은 '0'
      ON3 = run({ T1498_AWAKE: '3' }, ZF, 'new'), ON3V = run({ T1498_AWAKE: '3v' }, ZF, 'new'), XY = run({ T1498_AWAKE: '3', T1145_XY_COLS: '1' }, ZF, 'new');
ok(![OLD, OFF, ON3, ON3V, XY].some((x) => x.err), '[전제] 다섯 판이 돌았다', [OLD, OFF, ON3, ON3V, XY].map((x) => x.err || 'ok').join(' · '));
ok(OLD.door === false && OFF.door === false && ON3.door === true && ON3.on3 === true && ON3V.on3 === true && XY.door === true && XY.on3 === true && OFF.on3 === false, '[전제] 손잡이 — 쓰기 문은 값 3 · 열 켬에서만 서고 · 거름은 값 3 · 3v · 열 켬 + 3 에서 선다(T1584 — bindMap 이 PMap 문을 지난다)', `${OLD.door}/${OFF.door}/${ON3.door}/${ON3.on3}/${XY.door}/${XY.on3}`);
const ev = ON3.ev || {};
ok(ev.spawn > 10 && ev.del > 10 && ev.rekey > 3 && ev.reorder > 5 && ev.humanMove > 500 && ev.hop >= 2 && ev.walk > 2000 && ev.dormMove > 50 && ev.jumpIn >= 20 && ev.actSwap > 20 && ev.actCopy > 20 && ev.actReorder > 10 && ev.sepSwap > 15, '[전제] 대본이 갈래를 다 밟았다 — 들고 남 · 같은 열쇠 다른 몸 · 차례 되돌림 · 사람 걸음 · 먼 뜀 · 주민 걸음 · 잠든 주민 움직임 · 활성 안으로 뜀 · 활성 집합 바뀜 셋', JSON.stringify(ev));
const PAIRS = [['끔 = 종전 글자', OLD, OFF], ['값 3 = 끔', OFF, ON3], ['값 3v = 끔', OFF, ON3V], ['열 켬 + 3 = 끔', OFF, XY]];
for (const [nm, A, B] of PAIRS) for (const [c, label] of COMP) ok(sameC(A, B, c), `② ${nm} — ${label}`, sameC(A, B, c) ? '' : firstDiff(A, B, c));
const s3 = ON3.st || {}, sv = ON3V.st || {};
ok(s3.zskip > 1000 && s3.sskip > 500 && s3.zfast > 100 && s3.zfull > 20 && s3.sfast > 100 && s3.zwake > 20 && s3.zdrain > 500, '③ 값 3 은 실제로 건넜다 — 색인 · 밀기 · 깨움 · 판(빠른 길 · 몸 전부 본 길)', `zfast ${s3.zfast} zfull ${s3.zfull} zskip ${s3.zskip} sfast ${s3.sfast} sskip ${s3.sskip} zwake ${s3.zwake} zdrain ${s3.zdrain}`);
ok(sv.zv >= 590 && sv.zvbad === 0 && sv.zskip > 1000, '③ 값 3v — 틱마다 종전 길로 다시 셈해 견줌 · 어긋남 0', `zv ${sv.zv} zvbad ${sv.zvbad} zskip ${sv.zskip}`);
ok((OFF.st || {}).zskip === 0 && (OFF.st || {}).sskip === 0, '③ 끔은 아무것도 안 건넜다(셈 0)', `끔 ${(OFF.st || {}).zskip}/${(OFF.st || {}).sskip}`);
const sx = XY.st || {};
ok(sx.zskip > 1000 && sx.sskip > 500 && sx.zwake > 20, '③ [T1584] 열 켬 + 3 도 이제 건넌다(T1554 회부 2 — bindMap 이 PMap 문을 지난다 · 틱마다 종전과 비트 같음은 위 ② "열 켬 + 3 = 끔" 네 줄)', `zskip ${sx.zskip} sskip ${sx.sskip} zwake ${sx.zwake}`);

console.log('\n★ 미끼 — 바꾼 자리 1곳 · 그 판정 줄이 빨강');
{ const B3 = run({ T1498_AWAKE: '3' }, ZF, 'new', 'bypass'), B3V = run({ T1498_AWAKE: '3v' }, ZF, 'new', 'bypass');
  ok(!B3.err && !B3V.err && !sameC(OFF, B3, 'idx'), '미끼 ⓐ 대본의 "활성 안으로 뜀" 한 자리가 쓰기 문을 건너뜀 — 바꾼 자리 1곳 · 값 3 의 ⓐ 색인 줄 빨강(끔과 다름)', B3.err || firstDiff(OFF, B3, 'idx'));
  ok(!B3V.err && B3V.st && B3V.st.zvbad > 0, '미끼 ⓐ 같은 자리 — 3v 가 어긋남을 센다(zvbad > 0)', B3V.err || (B3V.st && `zvbad ${B3V.st.zvbad}`)); }
{ const b = bait(ZS, '      const act = S.act[ii++];\n      if (p.isNpc && !p.canadiaVillage && !act) continue;', '      const act = S.act[ii++];');
  const R = b.src && run({ T1498_AWAKE: '0' }, put('zone-b.js', b.src), 'new');   // ★[T1603] 끔 = '0'
  ok(b.n === 1 && R && !R.err && !sameC(OLD, R, 'idx'), '미끼 ⓑ 존 글자 사본에서 끔 갈래 한 줄(색인을 통째로 다시 세우는 갈래의 활성 밖 주민 건넘)을 뗌 — 바꾼 자리 1곳 · 끔 = 종전 글자의 ⓐ 색인 줄 빨강', R && (R.err || firstDiff(OLD, R, 'idx'))); }

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {}
console.log(`\n${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
