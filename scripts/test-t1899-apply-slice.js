#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 3   ← [T1356] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t1899-apply-slice.js — 땅을 놓은 뒤 새 길 저장을 틱 몫으로(T1899 · PM 결정 족보 1277 · 재민 판정 79 · 손잡이 `T1492_ROAD_SLICE` 안 · 새 손잡이 0) ====
//
// ★왜: T1891 판 — 판정은 16 ms 몫으로 나뉘었는데 놓은 뒤 새 길 저장(`t1440Apply` · 비켜 간 쌍 수백)이 한 틱에 18 ~ 154 ms 를 먹었다.
//   켬 = 존이 `t1440Apply(job, true)` 로 줄에 넣고 `t1899ApplyStep(몫)` 이 틱마다 몫만큼 저장 · 줄에 선 쌍을 길 표에서 읽으면 그 쌍부터.
// 판(운영 함수 그대로 · 사본 0 · 꾸민 세계 = `test-t1492-road-slice` ㉮ 의 들 · 목 · 마을):
//   ① 끔(T1492 끔 · T1440 · T1466 켬) — `t1440Apply(j, true)` 도 한 번에 저장(줄 0) · 길 표 = 한 번에 저장한 길 표
//   ② 켬 · 나눠 저장 — 몫 0.000001 ms 로 틱마다 쌍 하나씩(줄이 하나씩 준다 · 걸음 수 = 쌍 수) · 끝 길 표 · DB 행 = 한 번에 저장한 것
//   ③ 켬 · 읽히면 그 쌍부터 — 줄에 넣은 뒤 그 쌍을 길 표에서 읽으면 새 길(한 번에 저장한 그 길) · 읽힌 수 1 · 나머지는 줄 그대로
// 미끼: ㉠ 몫을 안 보고 한 걸음에 다 저장하는 사본 → ② 빨강 · ㉡ 읽어도 그 쌍을 안 고치는 사본(옛 길을 준다) → ③ 빨강 · ㉢ 끔에서도 줄에 넣는 사본 → ① 빨강
// 실행: node scripts/test-t1899-apply-slice.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const RFILE = path.join(ROOT, 'server', 'road-rule.js'), VFILE = path.join(ROOT, 'server', 'villages.js');
const BAITS = {
  oneStep: { file: VFILE, at: ['    if (budgetMs > 0 && used >= budgetMs) break;\n  }\n  _t1899.st.cpu += used;', '    if (false) break;   /* 미끼 ㉠ */\n  }\n  _t1899.st.cpu += used;'] },
  noForce: { file: VFILE, at: ['function _t1899Force(key) { if (_t1899One(key)) _t1899.st.forced++; }', 'function _t1899Force(key) { /* 미끼 ㉡ */ }'] },
  offQ: { file: VFILE, at: ['  if (defer && T1492_ROAD_SLICE) {', '  if (defer) {   /* 미끼 ㉢ */'] },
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
function vilChild(scen, bait) {
  process.env.ENABLE_VILLAGES = '0';
  baitHook(bait);
  console.log = () => {};
  const V = require(VFILE), RR = require(RFILE), T = V.__t1440;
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
  const out = { scen, knob: V.T1492_ROAD_SLICE ? 1 : 0 };
  const table = () => { const o = {}; for (const [k, p] of [...st.routeCache.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) o[k] = p ? JSON.stringify(p) : null; return o; };
  const dbt = () => { const o = {}; for (const [k, j] of [...fdb.rows.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) o[k] = j; return o; };
  try {
    T.getRoute(E, F); T.getRoute(P, Q); T.getRoute(Rv, S);
    const j = V.t1440Judge(RR.pieceRect(100, NA[0], 107, NA[1]), { cls: 4, max: 5 }); V.t1440Step(j, 0);
    out.v = j.verdict; out.res = j.res.size; const keys = [...j.res.keys()];
    if (scen === 'imm') { V.t1440Apply(j); }
    else if (scen === 'off' || scen === 'def') {
      V.t1440Apply(j, true);
      const s0 = V.t1899Stat(); out.q0 = s0.q; out.steps = []; let g = 0;
      while (V.t1899Stat().q > 0 && g < 10000) { const before = V.t1899Stat().q; V.t1899ApplyStep(0.000001); out.steps.push(before - V.t1899Stat().q); g++; }
    } else if (scen === 'force') {
      V.t1440Apply(j, true);
      const k = keys[0], old = st.routeCache.get.call ? null : null;
      out.q0 = V.t1899Stat().q;
      const got = st.routeCache.get(k); out.got = got ? JSON.stringify(got) : null; out.key = k;
      const s1 = V.t1899Stat(); out.forced = s1.forced; out.pend = s1.pend;
      out.newOf = j.res.get(k) ? JSON.stringify(j.res.get(k)) : null;
    }
    out.table = table(); out.db = dbt(); out.st = V.t1899Stat();
  } catch (e) { out.err = String(e && e.stack).slice(0, 900); }
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}
if (process.argv[2] === '--vil') { vilChild(process.argv[3], process.argv[4]); return; }
let pass = 0, fail = 0;
const ok = (c, name, info) => { if (c) pass++; else fail++; console.log(`${c ? '  ✓' : '  ✗'} ${name}${info ? ' — ' + String(info).slice(0, 400) : ''}`); };
const run = (scen, bait, env) => {
  const r = spawnSync(process.execPath, [__filename, '--vil', scen, bait || '-'], { cwd: ROOT, encoding: 'utf8', timeout: 600000, maxBuffer: 64 << 20,
    env: Object.assign({}, process.env, { T1440_ROAD_RULE: '0', T1466_ROAD_FAST: '0', T1492_ROAD_SLICE: '0', T1470_ROAD_PIN: '0', T1447_PERSON_GRUDGE: '0', T1520_PUNISH_FLOW: '0' }, env || {}) });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('@@'));
  if (!line) return { err: `rc ${r.status} · ${String(r.stderr || '').slice(-900)}` };
  return JSON.parse(line.slice(2));
};
const ON = { T1440_ROAD_RULE: '1', T1466_ROAD_FAST: '1', T1492_ROAD_SLICE: '1' }, OFF = { T1440_ROAD_RULE: '1', T1466_ROAD_FAST: '1' };
console.log('=== T1899 놓은 뒤 새 길 저장을 틱 몫으로 ===');
const Im = run('imm', '-', ON), Of = run('off', '-', OFF), Df = run('def', '-', ON), Fo = run('force', '-', ON);
const same = (a, b) => !!(a && b && !a.err && !b.err && JSON.stringify(a.table) === JSON.stringify(b.table) && JSON.stringify(a.db) === JSON.stringify(b.db));
const mOff = (m) => !!(m && !m.err && m.knob === 0 && m.q0 === 0 && m.steps.length === 0 && m.st.queued === 0 && same(m, Im));
const mDef = (m) => !!(m && !m.err && m.knob === 1 && m.res >= 2 && m.q0 === m.res && m.steps.every((x) => x === 0 || x === 1) && m.steps.filter((x) => x === 1).length === m.res && m.steps.length <= 2 * m.res && same(m, Im));   // ★[T1914] 몫 앞쪽은 줄 상자 적기(쌍마다 한 번 · 저장 0)일 수 있다
const mFo = (m) => !!(m && !m.err && m.knob === 1 && m.q0 === m.res && m.forced === 1 && m.pend === m.res - 1 && m.got === m.newOf);
ok(!!(Im && !Im.err && Im.res >= 2), '판 바탕 — 판정이 쌍 둘 이상의 새 길을 낸다', Im.err || JSON.stringify({ v: Im.v, res: Im.res }));
ok(mOff(Of), '① 끔 — defer 로 불러도 한 번에 저장(줄 0) · 길 표 · DB = 한 번에 저장', Of.err || JSON.stringify({ q0: Of.q0, st: Of.st, same: same(Of, Im) }));
ok(mDef(Df), '② 켬 — 틱마다 쌍 하나씩(몫을 안 넘김) · 끝 길 표 · DB = 한 번에 저장', Df.err || JSON.stringify({ q0: Df.q0, steps: Df.steps, res: Df.res, same: same(Df, Im) }));
ok(mFo(Fo), '③ 켬 — 줄에 선 쌍을 길 표에서 읽으면 그 쌍부터(새 길 · 읽힌 수 1 · 나머지는 줄)', Fo.err || JSON.stringify({ q0: Fo.q0, forced: Fo.forced, pend: Fo.pend, eq: Fo.got === Fo.newOf }));
const nB = (k) => fs.readFileSync(BAITS[k].file, 'utf8').split(BAITS[k].at[0]).length - 1;
const b1 = run('def', 'oneStep', ON), b2 = run('force', 'noForce', ON), b3 = run('off', 'offQ', OFF);
ok(!b1.baitErr && nB('oneStep') === 1 && !mDef(b1), '미끼 ㉠ 몫을 안 보고 한 걸음에 다 저장하는 사본 → ② 빨강', b1.baitErr || `바꾼 자리 ${nB('oneStep')} · ${JSON.stringify(b1.steps || b1.err)}`);
ok(!b2.baitErr && nB('noForce') === 1 && !mFo(b2), '미끼 ㉡ 읽어도 그 쌍을 안 고치는 사본(옛 길) → ③ 빨강', b2.baitErr || `바꾼 자리 ${nB('noForce')} · ${JSON.stringify({ forced: b2.forced, eq: b2.got === b2.newOf })}`);
ok(!b3.baitErr && nB('offQ') === 1 && !mOff(b3), '미끼 ㉢ 끔에서도 줄에 넣는 사본 → ① 빨강', b3.baitErr || `바꾼 자리 ${nB('offQ')} · ${JSON.stringify(b3.st || b3.err)}`);
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
