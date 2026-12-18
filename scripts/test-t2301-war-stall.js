#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2
// === scripts/test-t2301-war-stall.js — 싸움 몸이 마을 앞에 닿는 틱의 걸음 길 찾기(T2253 고침 둘 · T2301 이 손잡이 `T2301_WAR_STALL` 을 달아 실음) ===
//   ★[T2301] 옛 코드 = 손잡이 줄을 false 로 바꾼 사본(`T2301_WAR_STALL=0` 과 같은 글자). 손잡이 끔 갈래는 T2253 앞 종전 글자 그대로다.
//
// ★왜 [T2247 · T2253] 실제 시계 판(날 365 광산6 44 → 농촌19 134)에서 적이 닿는 틱 하나에 새 걸음 길 물음 149개 · 첫 몫 꺼냄 47만이 몰려
//   존이 0.72초 굳었다(p1 · 같은 물음 겹침 0). 그 몫의 셈 대부분이 ① 첫 몫을 꺼냄 하나마다 `pathStep(S, 1)` 로 부르는 것(부를 때마다 머리 읽기 ·
//   반환 객체)과 ② 칸 술어가 칸마다 세 메모(건물 칸 집합 · 지형 · 나무)를 차례로 묻는 것이었다.
// ★고침(값 무변 · 손잡이 없음 · server/villages.js):
//   ① `_t804Local` 첫 몫 — 예산 "상한 + 1 − 지금 꺼냄"으로 한 번에 민다(한 돎에 꺼냄은 많아야 하나 ⇒ 종전과 같은 돎에서 멈춤).
//   ② `_warBlockedCell` — 세 메모의 답(OR)을 64×64 칸 조각에 적어 되묻는다(세 메모 · 존 술어 둘이 같은 객체인 동안만).
// 지키는 것(그림자 견줌 — 옛 코드 = 이 파일이 두 고침 글자를 종전 글자로 되돌린 사본):
//   ⓐ 꾸민 싸움 장면(병사 149 · 바위 · 담 · 나무 · 슬롯이 50 걸음마다 옮김 · 걸음 120 에 새 날 첫 교전 = 세대 바뀜 · 운영 `_t804Way` 로 걸음):
//      새 ↔ 옛 판의 걸음마다 답(겨눔 · 섬 · 못 찾음) · 병사 자리 · 못 찾은 칸 기억 · 세운 탐색의 꺼냄 · 돎 수 · 선 걸음 수가 다 같다
//   ⓑ ★옛 코드 빨강 팔: 첫 몫의 `pathStep` 부름 수 — 새 판 ≤ 세운 탐색 × 4 (옛 사본은 꺼냄 수만큼 → 빨강)
//   ⓒ path-core 만: 무작위 장면 3,000 에서 "꺼냄 하나씩" 첫 몫 ↔ "남은 몫 한 번에" 첫 몫의 길 · 꺼냄 · 돎 · 다 끝남 · 이어 민 뒤 답이 같다
//   ⓓ 칸 술어만: 같은 꾸민 세계 두 벌(새 · 옛)에 같은 차례의 물음 6만(음수 칸 · 열쇠 겹침 칸 포함)을 던지고, 중간에 새 날(색인 다시) · 지형 메모 갈아 끼움 ·
//      존 술어 갈아 끼움 · 대조 팔(`_warNoCollide`) 켬/끔 · 새 날 사이에 선 집을 섞어도 답 · 세 메모 내용이 같다
//   ⓔ ★미끼(이 파일 안): 예산을 하나 더 주는 꼴 → ⓒ 빨강 · 칸 메모가 세대를 못 보는 사본 → ⓓ 빨강
// 실행: node scripts/test-t2301-war-stall.js   (아이 판 여섯 · 약 1 ~ 2분)
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
process.env.ENABLE_VILLAGES = process.env.ENABLE_VILLAGES || '0';
const PCF = path.join(ROOT, 'sim', 'path-core.js'), VF = path.join(ROOT, 'server', 'villages.js');

// ── 두 고침의 새 글자 → 옛 글자(옛 코드 사본을 만든다 — 새 글자가 한 곳씩 있어야 한다) ──
const NEW1 = "const T2301_WAR_STALL = process.env.T2301_WAR_STALL !== '0';";   // ★[T2301] 두 고침은 이 손잡이 한 줄이 켜고 끈다 — 옛 코드 사본 = 이 줄을 false 로(= `T2301_WAR_STALL=0` 종전 글자)
const OLD1 = 'const T2301_WAR_STALL = false;';
function copyWith(file, pairs, tag) {   // 글자 바꾼 사본(같은 폴더 — 상대 require 가 그대로 풀린다) · 바꾼 자리 수
  let src = fs.readFileSync(file, 'utf8'); const n = [];
  for (const [from, to] of pairs) { n.push(src.split(from).length - 1); src = src.split(from).join(to); }
  const F = path.join(path.dirname(file), `_t2301${tag}-${process.pid}.js`);
  fs.writeFileSync(F, src); return { file: F, n };
}

// ── ⓐ ⓑ 꾸민 싸움 장면 ─────────────────────────────────────────────────────────────────────────────
const SZ = 32, N = 149, STEPS = 200;
function scene(villagesFile) {
  const _l = console.log; console.log = () => {};
  let V; try { V = require(villagesFile); } finally { console.log = _l; }
  const R = (p) => require(path.join(ROOT, p));
  const WarLive = R('server/war-live.js'), BC = R('sim/battle-core.js'), PathCore = R('sim/path-core.js');
  const ZSRC = fs.readFileSync(path.join(ROOT, 'server/zone.js'), 'utf8');
  const standSrc = /function _standCellNear\(x0, y0, blocked\) \{[\s\S]*?\n\}/.exec(ZSRC);
  const standCellNear = new Function('ZONE', '_BLOCKED_STAND', standSrc[0] + '\nreturn _standCellNear;')({ zoneWidth: 1e7, zoneHeight: 1e7 }, () => false);
  //   들판 500 × 400 칸: 바위 덩이(씨 고정) · 남북 담(틈 셋) · 나무(칸 해시 6 %) — 병사는 동쪽, 슬롯은 서쪽 담 너머
  const H32 = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
  const rock = (cx, cy) => { if (cx < 0 || cy < 0 || cx >= 500 || cy >= 400) return true; const bx = cx >> 3, by = cy >> 3; return H32(bx, by) % 100 < 14 && H32(cx, cy) % 100 < 85; };
  const wall = (cx, cy) => cx === 250 && !(cy >= 60 && cy < 64) && !(cy >= 200 && cy < 203) && !(cy >= 330 && cy < 336);
  const deps = { isTerrainBlockedLocal: (px, py) => { const cx = Math.floor(px / SZ), cy = Math.floor(py / SZ); return rock(cx, cy) || wall(cx, cy); }, isWaterTileLocal: () => false,
    treeCellBlocked: (cx, cy) => H32(cx + 7, cy + 11) % 100 < 6, standCellNear, anyViewerNear: () => false };
  const world = { day: 365 };
  const H = V.__p3Bind({ ready: true, zoneId: 'test', deps, villages: [], byDbId: new Map(), byEcon: new Map(), world, db: null,
    warBodies: new Map(), _warRects: null, _warRectCells: null, _warNoCollide: false,
    _warStat: { engage: 0, standoff: 0, rout: 0, withdraw: 0, withdrawQuiet: 0, surrender: 0, walkover: 0, noArmy: 0, engageErr: 0 } });
  H.state.warLive = WarLive.createWarLive({ BC, dayOf: () => world.day, cellPx: SZ, pxPerM: SZ, tickHz: 30, resolveBattle: () => {}, blockedCell: (cx, cy) => H._warBlockedCell(cx, cy), arrowOut: () => {}, arrowNear: () => false });
  H._warBuildRectIndex(true);
  const out = {};
  const U = []; for (let i = 0; i < N; i++) { let x = 300 + (i % 15) * 4 + 0.5, y = 40 + Math.floor(i / 15) * 33 + 0.5; let k = 0; while (H._warBlockedCell(x, y) && k++ < 40) x += 1; U.push({ x, y, i }); }
  const slot = (u, t) => { const ph = Math.floor(t / 50); return { x: 60 + ((u.i * 7 + ph * 13) % 120) + 0.5, y: 20 + ((u.i * 11 + ph * 29) % 360) + 0.5 }; };
  const a0 = H._t804Stat.ask, s0 = H._t821Stat.steps;
  const b0 = PathCore.localPathBegin, p0 = PathCore.pathStep; const made = []; let calls = 0, inFirst = false, firstCalls = 0;
  PathCore.localPathBegin = function () { const S = b0.apply(this, arguments); if (S) made.push(S); return S; };
  PathCore.pathStep = function () { calls++; if (inFirst) firstCalls++; return p0.apply(this, arguments); };
  //   첫 몫 부름만 센다 — `_t804Way` 한 번 안에서 새로 세운 탐색이 있으면 그 부름 안의 pathStep 은 첫 몫(이어 밀기 `_t821Push` 는 세운 것이 없는 부름)
  const trace = []; const t0 = process.hrtime.bigint();
  for (let t = 0; t < STEPS; t++) {
    if (t === 120) { world.day++; H._warBuildRectIndex(); }   // 새 날 첫 교전 — 칸 술어 세대가 바뀐다(실측 닿는 순간 = 날 경계)
    for (const u of U) {
      const g = slot(u, t); const m0 = made.length; const c0 = calls; inFirst = true;
      const w = H._t804Way(u, u.x, u.y, g.x, g.y, 0.4, null); inFirst = false;
      if (made.length === m0) firstCalls -= (calls - c0);   // 세운 탐색이 없던 부름(이어 밀기만)은 첫 몫이 아니다
      trace.push(w ? (w.x === u.x && w.y === u.y ? 's' : 'w' + w.x.toFixed(3) + ',' + w.y.toFixed(3)) : (u._t804f != null ? 'f' + u._t804f : 'n'));
      const tx = w ? w.x : g.x, ty = w ? w.y : g.y, dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
      if (d > 0) { const s = Math.min(0.4, d), nx = u.x + dx / d * s, ny = u.y + dy / d * s; if (!H._warBlockedCell(nx, ny)) { u.x = nx; u.y = ny; } }
    }
  }
  out.ms = Number(process.hrtime.bigint() - t0) / 1e6;
  PathCore.localPathBegin = b0; PathCore.pathStep = p0;
  out.asks = H._t804Stat.ask - a0; out.pushSteps = H._t821Stat.steps - s0;
  out.searches = made.length; out.pops = made.reduce((a, S) => a + S.pops, 0); out.its = made.reduce((a, S) => a + (S.it | 0), 0);
  out.firstCalls = firstCalls; out.calls = calls;
  out.trace = require('crypto').createHash('sha1').update(trace.join('|')).digest('hex').slice(0, 16);
  out.fail = require('crypto').createHash('sha1').update(U.map((u) => String(u._t804f)).join(',')).digest('hex').slice(0, 12);
  out.pos = require('crypto').createHash('sha1').update(U.map((u) => u.x + ':' + u.y).join(',')).digest('hex').slice(0, 12);
  out.far = U.filter((u) => u._t821s).length;
  return out;
}

// ── ⓒ path-core 첫 몫 두 꼴 ────────────────────────────────────────────────────────────────────────
function firstChunk(pcFile, n, mode) {   // mode 'one' = 꺼냄 하나씩(종전) · 'rest' = 남은 몫 한 번에(T2253 ①) · 'over' = 미끼(하나 더)
  const PC = require(pcFile);
  let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const L = 200 + 0;   // 상한을 작게(무작위 장면에서 자주 넘게) — 운영 상한 16,384 와 같은 식
  const out = [];
  for (let it = 0; it < n; it++) {
    const W = 20 + Math.floor(rnd() * 160), dens = rnd() * 0.4, off = Math.floor(rnd() * 300) - 150;
    const cells = new Set(); for (let i = 0; i < W * W * dens; i++) cells.add(Math.floor(rnd() * W) * 4096 + Math.floor(rnd() * W));
    const blk = (x, y) => x < off || y < off || x >= off + W || y >= off + W || cells.has((x - off) * 4096 + (y - off));
    const sx = off + Math.floor(rnd() * W), sy = off + Math.floor(rnd() * W), gx = off + Math.floor(rnd() * W), gy = off + Math.floor(rnd() * W);
    const lim = it % 3 === 0 ? L : it % 3 === 1 ? 3 + Math.floor(rnd() * 40) : 2000;
    const S = PC.localPathBegin(sx, sy, gx, gy, { blocked: blk, blockedStep: (a, b, x, y) => blk(x, y), maxNodes: PC.ROUTE_MAX_POPS, tile: it % 2 === 0 });
    if (!S) { out.push('null'); continue; }
    let r;
    if (mode === 'one') { do { r = PC.pathStep(S, 1); } while (!r.done && S.pops <= lim); }
    else if (mode === 'rest') { do { r = PC.pathStep(S, lim + 1 - S.pops); } while (!r.done && S.pops <= lim); }
    else { do { r = PC.pathStep(S, lim + 2 - S.pops); } while (!r.done && S.pops <= lim); }
    const a = [r.done, S.pops, S.it, r.path ? r.path.length : -1];
    let z = r, k = 0; while (!z.done) { z = PC.pathStep(S, 32); k++; }   // 이어 밀기(T821 `_t821Push` 몫) — 같은 걸음 수에 같은 답
    a.push(k, z.path ? z.path.map((p) => p.x + ',' + p.y).join(';') : null, S.pops, S.it);
    out.push(JSON.stringify(a));
  }
  return { n: out.length, h: require('crypto').createHash('sha1').update(out.join('\n')).digest('hex').slice(0, 16), over: out.filter((s) => s !== 'null' && JSON.parse(s)[0] === false).length };
}

// ── ⓓ 칸 술어 두 벌 ────────────────────────────────────────────────────────────────────────────────
function cells(villagesFile, n) {
  const _l = console.log; console.log = () => {};
  let V; try { V = require(villagesFile); } finally { console.log = _l; }
  const H32 = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
  let terrSeed = 1, treeSeed = 2;
  const mkTerr = (s) => (px, py) => H32(Math.floor(px / 32), Math.floor(py / 32), s) % 100 < 20;
  const mkTree = (s) => (cx, cy) => H32(cx, cy, s + 99) % 100 < 7;
  const deps = { isTerrainBlockedLocal: mkTerr(terrSeed), isWaterTileLocal: () => false, treeCellBlocked: mkTree(treeSeed), anyViewerNear: () => false };
  const world = { day: 365 };
  //   건물 행: 마을 하나 · 회관 + 집 몇(발자국 칸이 `_warRectCells` 에 든다)
  const rows = [{ type: 'house', cx: 12, cy: 9 }, { type: 'house', cx: -40, cy: 30 }, { type: 'granary', cx: 70000, cy: 5 }];
  const vil = { dbId: 1, ccx: 4, ccy: 4, name: 't' };
  const db = { getVillageStructRows: () => rows };
  const H = V.__p3Bind({ ready: true, zoneId: 'test', deps, villages: [vil], byDbId: new Map([[1, vil]]), byEcon: new Map(), world, db,
    warBodies: new Map(), _warRects: null, _warRectCells: null, _warNoCollide: false,
    _warStat: { engage: 0, standoff: 0, rout: 0, withdraw: 0, withdrawQuiet: 0, surrender: 0, walkover: 0, noArmy: 0, engageErr: 0 } });
  H._warBuildRectIndex(true);
  let seed = 3; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const ans = []; const ev = [];
  for (let i = 0; i < n; i++) {
    if (i % 9000 === 4500) { if (i > 20000 && rows.length < 6) rows.push({ type: 'house', cx: 20 + rows.length * 25, cy: 50 }); world.day++; H._warBuildRectIndex(); ev.push('day'); }   // 새 날(그 사이 집이 섬)
    if (i === 15000 || i === 41000) { H.state._warTerrMemo = new Map(); deps.isTerrainBlockedLocal = mkTerr(++terrSeed); ev.push('terr'); }   // 하네스 꼴 — 존 술어와 메모를 함께 갈아 끼움
    if (i === 23000) { H.state._warTerrMemo = new Map(); ev.push('terrMemo'); }                                                                    // 메모만 갈아 끼움(같은 술어)
    if (i === 30000) { deps.treeCellBlocked = mkTree(++treeSeed); ev.push('tree'); }                                                                  // 나무 술어만(메모는 그대로 — 옛 술어 답이 메모에 남는다)
    if (i === 33000) { H.state._warNoCollide = true; ev.push('nc+'); } if (i === 34000) { H.state._warNoCollide = false; ev.push('nc-'); }
    if (i === 52000) { H.state._warTreeMemo = null; ev.push('treeNull'); }                                                                         // 메모가 없던 자리(늦게 세움)
    //   칸: 대부분 가까운 칸(되묻기) · 가끔 음수 · 열쇠 겹침(y + 65536) · 실수 좌표
    const k = rnd(); let x, y;
    if (k < 0.7) { x = Math.floor(rnd() * 160) - 30; y = Math.floor(rnd() * 160) - 30; }
    else if (k < 0.8) { x = Math.floor(rnd() * 64) - 32; y = Math.floor(rnd() * 64) + 65536 - 32; }
    else if (k < 0.9) { x = 69990 + Math.floor(rnd() * 30); y = Math.floor(rnd() * 20); }
    else { x = rnd() * 200 - 50; y = rnd() * 200 - 50; }
    ans.push(H._warBlockedCell(x, y) ? 1 : 0);
  }
  const dump = (m) => m ? [...m.entries()].sort((a, b) => a[0] - b[0]).join(';') : 'null';
  const C = require('crypto');
  return { n, ev: ev.join(','), blocked: ans.reduce((a, b) => a + b, 0), h: C.createHash('sha1').update(ans.join('')).digest('hex').slice(0, 16),
    mem: C.createHash('sha1').update(dump(H.state._warTerrMemo) + '|' + dump(H.state._warTreeMemo) + '|' + [...(H.state._warRectCells || [])].sort((a, b) => a - b).join(',')).digest('hex').slice(0, 16),
    memo: !!H.state._t2253B };
}

function main() {
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const sub = (spec) => {
  let out = '';
  try { out = execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { __T2253_SUB: spec }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 900000, maxBuffer: 16 * 1024 * 1024 }); }
  catch (e) { out = String((e && e.stdout) || ''); }
  const m = /@@T2253 (\{.*\})/.exec(out); return m ? JSON.parse(m[1]) : null;
};
const src = fs.readFileSync(VF, 'utf8');
console.log(`\n=== T2253 닿는 틱 걸음 길 — 꾸민 싸움(병사 ${N} · 걸음 ${STEPS}) · 첫 몫 두 꼴 · 칸 술어 두 벌 · 미끼 ===`);
ok(src.split(NEW1).length === 2, '손잡이 줄이 한 곳 있다(옛 코드 사본 = 그 줄을 false 로)', `${src.split(NEW1).length - 1}`);
const old = copyWith(VF, [[NEW1, OLD1]], 'old');
let nw = null, od = null, cn = null, co = null;
try { nw = sub(`scene|${VF}`); od = sub(`scene|${old.file}`); cn = sub(`cells|${VF}|60000`); co = sub(`cells|${old.file}|60000`); } finally { try { fs.unlinkSync(old.file); } catch (e) {} }
// ⓐ
ok(!!nw && !!od && nw.searches >= N && nw.asks >= N && nw.far > 0 && nw.pops > 100000, 'ⓐ 상황 — 병사마다 실제로 묻는다 · 첫 몫을 넘는 먼 물음이 있다 · 꺼냄 10만 넘음',
  nw ? `물음 ${nw.asks} · 세운 탐색 ${nw.searches} · 꺼냄 ${nw.pops} · 끝에 이어 미는 병사 ${nw.far}` : '판 없음');
ok(!!nw && !!od && nw.trace === od.trace && nw.pos === od.pos && nw.fail === od.fail && nw.pops === od.pops && nw.its === od.its && nw.searches === od.searches && nw.pushSteps === od.pushSteps,
  'ⓐ 그림자 견줌 — 새 ↔ 옛 걸음마다 답 · 병사 자리 · 못 찾은 칸 기억 · 꺼냄 · 돎 · 세운 탐색 · 이어 민 걸음 다 같음',
  nw && od ? `걸음 답 ${nw.trace}/${od.trace} · 자리 ${nw.pos}/${od.pos} · 꺼냄 ${nw.pops}/${od.pops} · 돎 ${nw.its}/${od.its} · 이어 민 ${nw.pushSteps}/${od.pushSteps}` : '');
// ⓑ
ok(!!nw && !!od && nw.firstCalls <= nw.searches * 4 && od.firstCalls > od.searches * 4, 'ⓑ 첫 몫 pathStep 부름 — 새 ≤ 세운 탐색 × 4 · 옛 사본은 꺼냄마다(빨강 팔)',
  nw && od ? `새 ${nw.firstCalls} · 옛 ${od.firstCalls} (세운 탐색 ${nw.searches}) · 장면 시간 새 ${nw.ms.toFixed(0)} ms · 옛 ${od.ms.toFixed(0)} ms(참고 · 판정 밖)` : '');
// ⓒ
const one = sub(`first|${PCF}|3000|one`), rest = sub(`first|${PCF}|3000|rest`);
ok(!!one && !!rest && one.h === rest.h && one.n === 3000 && one.over > 300, 'ⓒ path-core 첫 몫 — 꺼냄 하나씩 ↔ 남은 몫 한 번에: 길 · 꺼냄 · 돎 · 끝남 · 이어 민 뒤 답 같음(무작위 3,000)',
  one && rest ? `${one.h}/${rest.h} · 상한 넘긴 탐색 ${one.over}` : '');
// ⓓ
ok(!!cn && !!co && cn.h === co.h && cn.mem === co.mem && cn.memo && !co.memo && cn.ev === co.ev && ['day', 'terr', 'terrMemo', 'tree', 'nc+', 'treeNull'].every((e) => cn.ev.split(',').includes(e)) && cn.blocked > 6000,
  'ⓓ 칸 술어 두 벌 — 물음 6만(새 날 · 메모 · 존 술어 갈아 끼움 · 대조 팔 · 음수 · 열쇠 겹침) 답 · 세 메모 내용 같음',
  cn && co ? `답 ${cn.h}/${co.h} · 메모 ${cn.mem}/${co.mem} · 막힘 ${cn.blocked} · 일 ${cn.ev}` : '');
// ⓔ 미끼
{ const b = copyWith(PCF, [], 'pc'); let r = null;   // path-core 는 그대로(미끼는 첫 몫 꼴 — 'over' = 예산 하나 더)
  try { r = sub(`first|${b.file}|3000|over`); } finally { try { fs.unlinkSync(b.file); } catch (e) {} }
  ok(!!r && !!one && r.h !== one.h, 'ⓔ ★미끼 — 첫 몫 예산을 하나 더 주는 꼴(바꾼 자리: 예산 식 + 1) → ⓒ 빨강(다른 답)', r ? `사본 ${r.h} · 종전 ${one && one.h}` : '사본 판 없음'); }
{ const FROM = 'if (E && E.rc === state._warRectCells && E.tm === state._warTerrMemo && E.trm === state._warTreeMemo && E.tf === tf && E.tb === tb) return E;';
  const b = copyWith(VF, [[FROM, 'if (E) return E;']], 'bait'); let r = null;
  try { r = sub(`cells|${b.file}|60000`); } finally { try { fs.unlinkSync(b.file); } catch (e) {} }
  ok(b.n[0] === 1 && !!r && !!co && (r.h !== co.h || r.mem !== co.mem), 'ⓔ ★미끼 — 칸 메모가 세대(새 날 · 갈아 끼운 메모 · 존 술어)를 못 보는 사본(바꾼 자리 1) → ⓓ 빨강', r ? `바꾼 자리 ${b.n[0]} · 사본 답 ${r.h} · 옛 ${co && co.h}` : '사본 판 없음'); }
console.log(`\n=== T2253 닿는 틱 걸음 길: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
}
if (process.env.__T2253_SUB) {   // 아이 판
  const [kind, file, a, b] = process.env.__T2253_SUB.split('|');
  const r = kind === 'scene' ? scene(file) : kind === 'first' ? firstChunk(file, +a, b) : cells(file, +a);
  fs.writeSync(1, '@@T2253 ' + JSON.stringify(r) + '\n'); process.exit(0);
} else main();
