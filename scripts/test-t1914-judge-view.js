#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1914-judge-view.js — 판정 · 버림 검사가 저장 줄의 새 길을 직접 본다(T1914 · T1899 둘째 고침 · 손잡이 `T1492_ROAD_SLICE` 안 · 새 손잡이 0) ====
//
// ★왜: T1899 판 Q1b — 사람이 바로 다음 칸을 누르면 그 판정(`rTouching` · `routeOf`)이 앞 칸의 저장 줄을 끌어와 손짓 처리가 37 ~ 208 ms 멈췄다(끌려온 쌍 1,464).
//   켬 = 판정 쪽 읽기(`viewOf` = `_t1899Peek`)는 줄의 새 길을 보고 저장하지 않는다 · 후보는 줄 전용 역색인(새 길이 갈린 곳의 칸 상자 · 적기 전엔 늘 후보) · 있나(has)도 끌어오지 않는다 · 출발(get)만 그 쌍부터 저장.
// 판(운영 함수 그대로 · 사본 0 · 꾸민 세계 = `test-t1899-apply-slice` 의 들 · 목 둘(A · B) · 마을 여섯):
//   ④ 버림 검사(T1899 둘째 고침) — 판정 1(목 A 막음)의 새 길(목 B 로 돎)이 줄에 선 채 목 B 에 구조물이 서면 그 쌍을 버린다(줄에서도) = 한 번에 저장한 뒤 버린 끝(길 표 · DB) · 끌려온 쌍 0
//      ④a 줄 상자를 다 적은 뒤 · ④b 적기 전(늘 후보)
//   ⑤ 판정(T1914) — 줄에 선 채 목 B 를 판정 2 가 보면 줄의 새 길로 닿음을 가린다: 판정 2 의 답(쌍 · 길) = 한 번에 저장한 뒤의 답 · 끌려온 쌍 0 · 있나 = 참(끌어오지 않음) · 둘 다 저장한 끝 길 표 · DB 같음
//   ⑥ 마디 상자 색인 — 길 점 배열(점 64 넘음)에서 상자 둘레 마디(`_segsNear`) · 길이 · 막힘 검사(`clearRoute` · 구조물 무작위)가 색인 켬 ↔ 끔 같다(무작위 길 200 · 상자 400)
// 미끼: ㉠ 판정 쪽 읽기를 끌어오는 길 표 읽기로 되돌린 사본 → ⑤ 빨강 · ㉡ 줄 전용 역색인을 안 보는 사본 → ④a · ④b 빨강
// 실행: node scripts/test-t1914-judge-view.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const RFILE = path.join(ROOT, 'server', 'road-rule.js'), VFILE = path.join(ROOT, 'server', 'villages.js');
const BAITS = {
  peekForce: { file: VFILE, at: ['viewOf: T1492_ROAD_SLICE ? ((k) => { if (_t2139R.job) _t2139Finish(); return _t1899Peek(k); }) : null', 'viewOf: null /* 미끼 ㉠ */'] },
  noBox: { file: RFILE, at: ['function _pHit(x0, y0, x1, y1, fn) { for (const k of RP.lazy) fn(k);', 'function _pHit(x0, y0, x1, y1, fn) { return; /* 미끼 ㉡ */ for (const k of RP.lazy) fn(k);'] },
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
function vilChild(scen, how, bait) {
  process.env.ENABLE_VILLAGES = '0';
  baitHook(bait);
  console.log = () => {};
  const V = require(VFILE), RR = require(RFILE), T = V.__t1440;
  const out = { scen, how, knob: V.T1492_ROAD_SLICE ? 1 : 0 };
  if (scen === 'seg') {   // ⑥
    RR.bindRoutes({ cellsOf: T.cells, routeOf: () => null });
    RR.init({ W: 600, H: 600 }); RR.claimsUse(function* () {}); let sid = 0, cr = 0, crHit = 0;
    let seed = 1914; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const SZ = 32; let bad = 0, n = 0, hits = 0;
    for (let r = 0; r < 200; r++) {
      const pts = []; let x = 50 + rnd() * 400, y = 50 + rnd() * 400;
      const L = 64 + Math.floor(rnd() * 300);
      for (let i = 0; i < L; i++) { pts.push({ x: x * SZ + 16, y: y * SZ + 16 }); const long = rnd() < 0.1; x = Math.max(0, x + Math.floor((rnd() - 0.5) * (long ? 60 : 6))); y = Math.max(0, y + Math.floor((rnd() - 0.5) * (long ? 60 : 6))); }
      for (let b = 0; b < 2; b++) {
        const p = pts[Math.floor(rnd() * pts.length)], cx = Math.floor(p.x / SZ) + Math.floor((rnd() - 0.5) * 8), cy = Math.floor(p.y / SZ) + Math.floor((rnd() - 0.5) * 8), w = Math.floor(rnd() * 6);
        const box = [cx, cy, cx + w, cy + w];
        RR.setPlenMemo(false); const a = RR._segsNear(pts, box).map(([s, C]) => s + ':' + [...C].sort().join(','));
        RR.setPlenMemo(true); RR.plenWarm(pts); const c = RR._segsNear(pts, box).map(([s, C]) => s + ':' + [...C].sort().join(','));
        const c2 = RR._segsNear(pts, box).map(([s, C]) => s + ':' + [...C].sort().join(','));   // 색인 다시 씀
        n++; if (a.length) hits++; if (a.join('|') !== c.join('|') || a.join('|') !== c2.join('|')) bad++;
        if (rnd() < 0.5) RR.sAdd('x' + (sid++), RR.pieceRect(cx + 1, cy + 1, cx + 1 + Math.floor(rnd() * 2), cy + 1 + Math.floor(rnd() * 2)), 'V');
        RR.setPlenMemo(false); const q0 = RR.clearRoute(pts, box); RR.setPlenMemo(true); RR.plenWarm(pts); const q1 = RR.clearRoute(pts, box); cr++; if (!q0) crHit++; if (q0 !== q1) bad++;
        const p0 = (() => { RR.setPlenMemo(false); return RR.plen(pts); })(), p1 = (() => { RR.setPlenMemo(true); RR.plen(pts); return RR.plen(pts); })();
        if (p0 !== p1) bad++;
      }
    }
    process.stdout.write('@@' + JSON.stringify(Object.assign(out, { n, hits, bad, cr, crHit })) + '\n'); return;
  }
  const SZ = 32, W = 240, H = 400;
  const NA = [150, 154], NB = [260, 264];
  const band = (x, y) => x >= 100 && x <= 107 && !(y >= NA[0] && y <= NA[1]) && !(y >= NB[0] && y <= NB[1]);
  const terr = (cx, cy) => cx < 0 || cy < 0 || cx >= W || cy >= H || band(cx, cy);
  const ta = { isBlocked: terr, isWater: () => false, isRock: () => false, isStream: () => false };
  const ZONE = { zoneWidth: W * SZ, zoneHeight: H * SZ };
  const mkV = (dbId, name, cx, cy) => ({ dbId, name, ccx: cx, ccy: cy, econ: { name, npcs: [] }, npcPids: [] });
  const E = mkV(1, '가', 40, 152), F = mkV(2, '나', 200, 152), P = mkV(3, '다', 88, 152), Q = mkV(4, '라', 120, 152), Rv = mkV(5, '마', 40, 262), S = mkV(6, '바', 200, 262);
  const vils = [E, F, P, Q, Rv, S];
  const fdb = { rows: new Map(), upsertTradeRoute(z, k, s, j) { this.rows.set(k, j); }, deleteTradeRoute(z, k) { this.rows.delete(k); return 1; }, t1440FirstAll() { return []; }, t1440FirstPut() {} };
  const deps = { players: new Map(), npcs: new Set(), broadcast: () => {}, isPositionActive: () => true, isTerrainBlockedLocal: (px, py) => terr(Math.floor(px / SZ), Math.floor(py / SZ)), isBlockedByWall: (nx, ny, ox, oy) => T.stepPx(ox, oy, nx, ny) };
  T.setup({ ta, ZONE, villages: vils, byDbId: new Map(vils.map((v) => [v.dbId, v])), byEcon: new Map(vils.map((v) => [v.econ, v])), zoneId: 'test', db: fdb, world: { day: 10, caravans: [], tradeLog: [] }, caravanBodies: new Map(), deps,
    pathfind: require(path.join(ROOT, 'server', 'pathfind')), dayMs: require(path.join(ROOT, 'server', 'zone-config')).WORLD.dayLengthMs });
  const st = T.state(); st.ready = true;
  RR.claimsUse(function* () {});
  const pcells = (p) => p.cells;
  const put = (id, p, cls) => { RR.sAdd(id, p, cls); V.t1440Touch(pcells(p), false, cls); };
  const table = () => { const o = {}; for (const [k, p] of [...st.routeCache.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) o[k] = p ? JSON.stringify(p) : null; return o; };
  const dbt = () => { const o = {}; for (const [k, j] of [...fdb.rows.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) o[k] = j; return o; };
  const drain = () => { let g = 0; while (V.t1899Stat().q > 0 && g++ < 100000) V.t1899ApplyStep(0); };
  const boxes = () => { let g = 0; while (V.t1899Stat().unx > 0 && g++ < 100000) V.t1899ApplyStep(0.000001); };
  const apply = (j) => { if (how === 'imm') V.t1440Apply(j); else V.t1440Apply(j, true); };
  try {
    T.getRoute(E, F); T.getRoute(P, Q); T.getRoute(Rv, S);
    const pA = RR.pieceRect(100, NA[0], 107, NA[1]), pB = RR.pieceRect(100, NB[0], 107, NB[1]);
    const j1 = V.t1440Judge(pA, { cls: 4, max: 5 }); V.t1440Step(j1, 0);
    out.v1 = j1.verdict; out.res1 = j1.res.size;
    apply(j1);
    if (how !== 'imm' && scen === 'dropA') boxes();
    out.q1 = V.t1899Stat().q; out.unx1 = V.t1899Stat().unx;
    if (scen === 'dropA' || scen === 'dropB') {   // ④ 목 B 에 구조물(사유지 급) — 줄의 새 길이 막힌다
      put('xB', pB, 'V'); V.t1440Flush();
      out.forced = V.t1899Stat().forced; out.qAfter = V.t1899Stat().pend;
    } else if (scen === 'judge') {   // ⑤ 목 A 에 사유지(판정 1 의 조각이 놓였다) · 줄에 선 채 목 B 를 판정 2
      put('cA', pA, 'P'); V.t1440Flush();
      const k0 = [...j1.res.keys()][0]; out.has = st.routeCache.has(k0);
      const j2 = V.t1440Judge(pB, { cls: 4, max: 5 }); V.t1440Step(j2, 0);
      out.forced = V.t1899Stat().forced; out.v2 = j2.verdict;
      out.res2 = {}; for (const [k, p] of [...j2.res.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) out.res2[k] = p ? JSON.stringify(p) : null;
      out.touch2 = (j2.touch || []).map((m) => m.key).sort();
      apply(j2);
    }
    drain();
    out.table = table(); out.db = dbt(); out.st = V.t1899Stat();
  } catch (e) { out.err = String(e && e.stack).slice(0, 900); }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}
if (process.argv[2] === '--vil') { vilChild(process.argv[3], process.argv[4], process.argv[5]); return; }
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (c) pass++; else fail++; console.log(`${c ? '  ✓' : '  ✗'} ${name}${info ? ' — ' + String(info).slice(0, 400) : ''}`); };
const run = (scen, how, bait, env) => {
  const r = spawnSync(process.execPath, [__filename, '--vil', scen, how, bait || '-'], { cwd: ROOT, encoding: 'utf8', timeout: 600000, maxBuffer: 64 << 20,
    env: Object.assign({}, process.env, { T1440_ROAD_RULE: '0', T1466_ROAD_FAST: '0', T1492_ROAD_SLICE: '0', T1470_ROAD_PIN: '0', T1447_PERSON_GRUDGE: '0', T1520_PUNISH_FLOW: '0' }, env || {}) });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `rc ${r.status} · ${String(r.stderr || '').slice(-900)}` };
  return JSON.parse(line.slice(2));
};
const ON = { T1440_ROAD_RULE: '1', T1466_ROAD_FAST: '1', T1492_ROAD_SLICE: '1' };
console.log('=== T1914 판정 · 버림 검사가 저장 줄의 새 길을 직접 본다 ===');
const same = (a, b) => !!(a && b && !a.err && !b.err && JSON.stringify(a.table) === JSON.stringify(b.table) && JSON.stringify(a.db) === JSON.stringify(b.db));
const Di = run('dropA', 'imm', '-', ON), Da = run('dropA', 'def', '-', ON), Db = run('dropB', 'def', '-', ON);
const Ji = run('judge', 'imm', '-', ON), Jd = run('judge', 'def', '-', ON), Sg = run('seg', '-', '-', ON);
ok(!!(Di && !Di.err && Di.res1 >= 2 && Ji && !Ji.err && Ji.res1 >= 2), '판 바탕 — 판정 1 이 쌍 둘 이상의 새 길을 낸다', (Di.err || Ji.err) || JSON.stringify({ v1: Di.v1, res1: Di.res1 }));
const mDrop = (m, boxed) => !!(m && !m.err && m.knob === 1 && m.q1 === m.res1 && (boxed ? m.unx1 === 0 : m.unx1 === m.res1) && m.forced === 0 && same(m, Di) && JSON.stringify(m.table) !== JSON.stringify(Ji.table || {}));
ok(mDrop(Da, true), '④a 버림 검사 — 줄 상자를 다 적은 뒤 목 B 가 막히면 줄의 새 길을 버린다(끝 = 한 번에 저장한 뒤 버림 · 끌려온 쌍 0)', Da.err || JSON.stringify({ q1: Da.q1, unx1: Da.unx1, forced: Da.forced, same: same(Da, Di) }));
ok(mDrop(Db, false), '④b 버림 검사 — 줄 상자를 적기 전(늘 후보)에도 같다', Db.err || JSON.stringify({ q1: Db.q1, unx1: Db.unx1, forced: Db.forced, same: same(Db, Di) }));
const mJ = (m) => !!(m && !m.err && m.knob === 1 && m.q1 === m.res1 && m.forced === 0 && m.has === true && m.touch2.length >= 2 && m.v2 === Ji.v2 && JSON.stringify(m.res2) === JSON.stringify(Ji.res2) && JSON.stringify(m.touch2) === JSON.stringify(Ji.touch2) && same(m, Ji));
ok(mJ(Jd), '⑤ 판정 — 줄에 선 채 판정 2 가 줄의 새 길로 닿음을 가린다(답 = 한 번에 저장한 뒤 · 끌려온 쌍 0 · 있나 참 · 끝 길 표 · DB 같음)', Jd.err || JSON.stringify({ forced: Jd.forced, has: Jd.has, v2: [Jd.v2, Ji.v2], touch2: [Jd.touch2, Ji.touch2], res: JSON.stringify(Jd.res2) === JSON.stringify(Ji.res2), same: same(Jd, Ji) }));
ok(!!(Sg && !Sg.err && Sg.n === 400 && Sg.hits >= 100 && Sg.crHit >= 20 && Sg.cr - Sg.crHit >= 20 && Sg.bad === 0), '⑥ 마디 상자 색인 — 상자 둘레 마디 · 길이 · 막힘 검사(clearRoute)가 색인 켬 ↔ 끔 같다(무작위 길 200 · 상자 400)', Sg.err || JSON.stringify({ n: Sg.n, hits: Sg.hits, cr: Sg.cr, crHit: Sg.crHit, bad: Sg.bad }));
const nB = (k) => fs.readFileSync(BAITS[k].file, 'utf8').split(BAITS[k].at[0]).length - 1;
const b1 = run('judge', 'def', 'peekForce', ON), b2a = run('dropA', 'def', 'noBox', ON), b2b = run('dropB', 'def', 'noBox', ON);
ok(!b1.baitErr && nB('peekForce') === 1 && !mJ(b1), '미끼 ㉠ 판정 쪽 읽기를 끌어오는 길 표 읽기로 되돌린 사본 → ⑤ 빨강', b1.baitErr || `바꾼 자리 ${nB('peekForce')} · ${JSON.stringify({ forced: b1.forced, err: b1.err })}`);
ok(!b2a.baitErr && !b2b.baitErr && nB('noBox') === 1 && !mDrop(b2a, true) && !mDrop(b2b, false), '미끼 ㉡ 줄 전용 역색인을 안 보는 사본 → ④a · ④b 빨강', (b2a.baitErr || b2b.baitErr) || `바꾼 자리 ${nB('noBox')} · ${JSON.stringify({ a: same(b2a, Di), b: same(b2b, Di) })}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
