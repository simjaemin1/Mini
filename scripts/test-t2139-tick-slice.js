#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T2139] 미끼 판정 줄 수(파일 안 · `test-harness-lint` ⑲b 가 센다)
// === scripts/test-t2139-tick-slice.js — 틱 몫으로 나눈 일의 끝 = 한 틱에 다 한 끝(T2139 · 날 마감 둘레 1초 넘는 막힘) ==========================
//
// ★무엇을 보나(마을 층 아이 · 꾸민 세계 240×700 칸 · 마을 열 · `T1440_ROAD_RULE=1` · 운영 함수 그대로)
//   ① 쌍 버리기(`_t1440Flush` ↔ 틱 몫 `t2139FlushTick`) — 모든 쌍의 길을 판 뒤 마을 것(V) 조각 여럿을 길 위에 세우고 칸을 알린다:
//      one   = 한 번에 다 본다(`t1440Flush` · 종전 그대로)
//      slice = 틱 문만 되풀이(시계를 부를 때마다 60 ms 앞으로 — 한 틱에 쌍 하나) → 끝 캐시(쌍 · 길) · 지운 영속 행 · 버린 수 · 데우기 줄이 one 과 같다 · 틱 여럿으로 나뉘었다
//      mid   = slice + 첫 틱 뒤에 one 이 버린 쌍을 읽는다(그 쌍만 먼저 본다 → 없음) → 끝도 one 과 같다
//      iter  = slice + 첫 틱 뒤에 쌍을 통째로 훑는다(남은 쌍을 다 본다 → one 의 끝 쌍 목록) → 끝도 one 과 같다
//   ③ 썩음 셈(`spoil.cumExposure`) — 묵은 로트와 지금을 번갈아 물어도 떠난 창 둘의 하루치 노출을 다시 쓴다: 종전 셈 사본과 누적 값 비트 같음 · 세 배 넘게 빠름
//   ② 미끼 둘(이 파일이 아이로 실린다 · `T2139_BAIT`) — 한 자리만 되돌린 사본:
//      `noKey`  = 읽기 문에서 안 본 쌍을 먼저 보지 않는다 → mid 의 읽기가 막힌 옛 길을 받는다(빨강)
//      `noIter` = 통째로 훑는 문에서 남은 쌍을 다 보지 않는다 → mid 의 훑기가 one 의 끝 쌍 목록과 다르다(빨강)
// 실행: node scripts/test-t2139-tick-slice.js   (아이 여섯 · 수 초)
'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const VFILE = path.join(ROOT, 'server', 'villages.js'), RFILE = path.join(ROOT, 'server', 'road-rule.js');
const BAITS = {
  noKey: ['    RC.get = function (k) { if (_t2139R.job) _t2139Key(k); return g3.call(RC, k); };', '    RC.get = function (k) { return g3.call(RC, k); };   // 미끼 noKey'],
  noIter: ["RC[m] = function (...a) { if (_t2139R.job) _t2139Finish(); return f3.apply(RC, a); }; }", 'RC[m] = function (...a) { return f3.apply(RC, a); }; }   /* 미끼 noIter */'],
};

function child(arm, bait) {
  process.env.ENABLE_VILLAGES = '0'; process.env.T1440_ROAD_RULE = '1';
  if (bait) {
    const Module = require('module'), _c = Module.prototype._compile, B = BAITS[bait];
    Module.prototype._compile = function (content, filename) {
      if (filename === VFILE) { const n = LB.count(content, B[0]); process.stdout.write('@@n' + n + '\n'); content = content.replace(B[0], B[1]); }
      return _c.call(this, content, filename);
    };
  }
  const _log = console.log; console.log = () => {};
  const V = require(VFILE), RR = require(RFILE), T = V.__t1440;
  const SZ = 32, W = 240, H = 700;
  const NECK = [[38, 42], [330, 334], [630, 634]];
  const terr = (cx, cy) => cx < 0 || cy < 0 || cx >= W || cy >= H || (cx >= 100 && cx <= 107 && !NECK.some(([a, b]) => cy >= a && cy <= b));
  const ta = { isBlocked: terr, isWater: () => false, isRock: () => false, isStream: () => false };
  const mkV = (dbId, name, cx, cy) => ({ dbId, name, ccx: cx, ccy: cy, econ: { name, npcs: [] }, npcPids: [] });
  const vils = [mkV(1, '가', 30, 40), mkV(2, '나', 200, 40), mkV(3, '다', 150, 480), mkV(4, '라', 230, 560), mkV(5, '마', 20, 480), mkV(6, '바', 90, 480),
    mkV(7, '사', 30, 632), mkV(8, '아', 200, 632), mkV(9, '자', 30, 332), mkV(10, '차', 200, 332)];
  const fdb = { dels: [], upsertTradeRoute() {}, deleteTradeRoute(z, k) { this.dels.push(k); return 1; }, t1440FirstAll() { return []; }, t1440FirstPut() {} };
  const world = { day: 10, caravans: [], tradeLog: [] };
  const deps = { players: new Map(), npcs: new Set(), broadcast: () => {}, isPositionActive: () => true, isTerrainBlockedLocal: (px, py) => terr(Math.floor(px / SZ), Math.floor(py / SZ)),
    isBlockedByWall: (nx, ny, ox, oy) => T.stepPx(ox, oy, nx, ny), t1440MarkHit: () => false };
  T.setup({ ta, ZONE: { zoneWidth: W * SZ, zoneHeight: H * SZ }, villages: vils, byDbId: new Map(vils.map((v) => [v.dbId, v])), byEcon: new Map(vils.map((v) => [v.econ, v])), zoneId: 'test', db: fdb, world, caravanBodies: new Map(), deps,
    pathfind: require(path.join(ROOT, 'server', 'pathfind')), dayMs: require(path.join(ROOT, 'server', 'zone-config')).WORLD.dayLengthMs });
  const st = T.state(); st.ready = true;
  for (let i = 0; i < vils.length; i++) for (let j = i + 1; j < vils.length; j++) T.getRoute(vils[i], vils[j]);   // 모든 쌍의 길(45)
  const n0 = st.routeCache.size;
  //   길 위에 마을 것(V) 조각 — 쌍마다 길 가운데 칸 하나씩(짝수 번째 쌍만) · 알림은 한꺼번에(다시 뜬 첫 틱의 되올림 꼴)
  const keys0 = [...st.routeCache.keys()].sort();
  const cells = [];
  keys0.forEach((k, i) => { if (i % 2) return; const pts = st.routeCache.get(k); if (!pts || pts.length < 2) return; const m = pts[Math.floor(pts.length / 2)]; const cx = Math.floor(m.x / SZ), cy = Math.floor(m.y / SZ);
    const p = RR.pieceCell(cx, cy); RR.sAdd('v' + i, p, 'V'); cells.push(...p.cells); });
  V.t1440Touch(cells, false, 'V');
  const realNow = Date.now; let clk = realNow();
  const sig = () => [...st.routeCache.keys()].sort().map((k) => { const p = st.routeCache.get(k); return k + ':' + (p ? p.length + '@' + Math.round(p[0].x) + ',' + Math.round(p[p.length - 1].y) : 'null'); }).join('|');
  const out = { arm, n0, cells: cells.length };
  if (arm === 'one') { V.t1440Flush(); out.ticks = 1; }
  else {
    Date.now = () => (clk += 60);   // 부를 때마다 60 ms — 50 ms 몫이 쌍 하나마다 바닥난다
    let ticks = 0;
    try {
      do { V.t2139FlushTick(); ticks++;
        if (arm === 'mid' && ticks === 1) out.midRead = (JSON.parse(process.env.T2139_DROP || '[]')).map((k) => st.routeCache.get(k) === undefined ? 'gone' : 'stale');
        if (arm === 'iter' && ticks === 1) out.midIter = [...st.routeCache.keys()].sort().join(',');
      } while (V.t2139Stat().pending > 0 && ticks < 10000);
    } finally { Date.now = realNow; }
    out.ticks = ticks; out.stat = V.t2139Stat();
  }
  out.sig = sig(); out.keys = [...st.routeCache.keys()].sort().join(','); out.dels = fdb.dels.slice().sort().join(','); out.drop = T.S.drop | 0;
  out.warm = (st.routeWarmQ || []).map(([a, b]) => a.dbId + '_' + b.dbId).join(',');
  out.dropped = keys0.filter((k) => !st.routeCache.has(k));
  console.log = _log;
  process.stdout.write('@@' + JSON.stringify(out) + '\n');
}

//   ③ 썩음 셈 아이 — 묵은 로트(지금보다 2만 날 앞 · 200날 퍼짐)와 지금을 번갈아 4,000번 묻는다 · `noMem` = 떠난 창 기억을 안 쓰는 사본(종전 셈)
function spChild(noMem) {
  const SF = path.join(ROOT, 'server', 'spoil.js');
  if (noMem) {
    const Module = require('module'), _c = Module.prototype._compile;
    Module.prototype._compile = function (content, filename) {
      if (filename === SF) { const n = LB.count(content, 'const x = _t2139Dx(t, last);'); process.stdout.write('@@n' + n + '\n'); content = content.replace('const x = _t2139Dx(t, last);', 'const x = dayExposure(last, t.e, t.w);'); }
      return _c.call(this, content, filename);
    };
  }
  const _log = console.log; console.log = () => {};
  const S = require(SF);
  let rnd = 12345; const R = () => (rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648;
  const now0 = 1247965.3, out = []; const t0 = Date.now();
  for (let i = 0; i < 4000; i++) { const d = (i % 2) ? now0 + i * 0.0001 : 1227200 + R() * 200; out.push(S.cumExposure(d, i % 7 ? 0 : 0.123, i % 3 ? 0 : 0.55)); }
  const ms = Date.now() - t0;
  console.log = _log;
  process.stdout.write('@@' + JSON.stringify({ ms, out: out.map((x) => x.toString(36)).join(','), avail: require(path.join(ROOT, 'server', 'weather.js')).available() }) + '\n');
}

if (process.env.T2139_SP) spChild(process.env.T2139_SP === 'old');
else if (process.env.T2139_ARM) { child(process.env.T2139_ARM, process.env.T2139_BAIT || ''); }
else {
  let fail = 0;
  const ok = (c, name, det) => { console.log(`${c ? '✅' : '❌'} ${name}${det ? ' — ' + det : ''}`); if (!c) fail++; };
  const run = (arm, bait, drop) => {
    const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2139_ARM: arm, T2139_BAIT: bait || '', T2139_DROP: JSON.stringify(drop || []) }), encoding: 'utf8', maxBuffer: 64 << 20, timeout: 300000 });
    const ln = (r.stdout || '').split('\n'), j = ln.find((l) => l.startsWith('@@{')), n = ln.find((l) => l.startsWith('@@n'));
    if (!j) { console.log((r.stdout || '').slice(-2000), (r.stderr || '').slice(-2000)); return { bad: true, n: n ? +n.slice(3) : 0 }; }
    return Object.assign(JSON.parse(j.slice(2)), { n: n ? +n.slice(3) : null });
  };
  const one = run('one'), sl = run('slice'), mid = run('mid', '', one.dropped), it = run('iter');
  const cnt = (a) => a ? `없음 ${a.filter((x) => x === 'gone').length} · 옛 길 ${a.filter((x) => x === 'stale').length}` : '-';
  console.log('① 쌍 버리기 — 한 번에 ↔ 틱 몫');
  ok(!one.bad && one.n0 >= 40 && one.dropped.length > 0 && one.keys.split(',').length < one.n0, '판 섬 — 쌍을 다 판 뒤 길 위 조각이 쌍 몇을 막는다', `쌍 ${one.n0} · 칸 ${one.cells} · 버림 ${one.dropped.length} · 지운 행 ${one.dels.split(',').filter(Boolean).length}`);
  ok(!sl.bad && sl.ticks > 10 && sl.stat.slices > 10, 'slice 가 틱 여럿으로 나뉘었다(한 틱에 쌍 하나)', `틱 ${sl.ticks} · 나눔 ${sl.stat && sl.stat.slices}`);
  ok(!sl.bad && sl.sig === one.sig && sl.dels === one.dels && sl.drop === one.drop && sl.warm === one.warm, '★slice 끝 = one 끝(캐시 쌍 · 길 · 지운 행 · 버린 수 · 데우기 줄)', `버린 수 ${sl.drop} ↔ ${one.drop} · 데우기 ${sl.warm.split(',').filter(Boolean).length} ↔ ${one.warm.split(',').filter(Boolean).length}`);
  ok(!mid.bad && mid.midRead.length === one.dropped.length && mid.midRead.every((x) => x === 'gone'), '★mid — 첫 틱 뒤 읽은 버릴 쌍은 다 없음(그 쌍만 먼저 봄)', `읽음 ${cnt(mid.midRead)} · 먼저 본 쌍 ${mid.stat && mid.stat.keyForce}`);
  ok(!mid.bad && mid.sig === one.sig && mid.dels === one.dels && mid.drop === one.drop && mid.warm === one.warm, '★mid 끝 = one 끝', `다 본 수 ${mid.stat && mid.stat.finish}`);
  ok(!it.bad && it.midIter === one.keys && it.sig === one.sig && it.dels === one.dels && it.warm === one.warm, '★iter — 첫 틱 뒤 통째로 훑은 쌍 = one 의 끝 쌍 · 끝도 같다', `다 본 수 ${it.stat && it.stat.finish} · 틱 ${it.ticks}`);
  console.log('③ 썩음 셈 — 떠난 창 기억 ↔ 종전 셈');
  const spRun = (m) => { const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { T2139_SP: m }), encoding: 'utf8', maxBuffer: 64 << 20, timeout: 300000 }); const ln = (r.stdout || '').split('\n'); const j = ln.find((l) => l.startsWith('@@{')), n = ln.find((l) => l.startsWith('@@n')); return j ? Object.assign(JSON.parse(j.slice(2)), { n: n ? +n.slice(3) : null }) : { bad: true }; };
  const spN = spRun('new'), spO = spRun('old');
  ok(!spN.bad && !spO.bad && spN.avail && spO.n === 1 && spN.out === spO.out, '★묵은 로트 ↔ 지금 번갈아 4,000번 — 누적 노출 비트 같음(날씨 정본 붙음)', `종전 셈 사본 바꾼 자리 ${spO.n} · ${spO.ms} ms → ${spN.ms} ms`);
  ok(!spN.bad && !spO.bad && spN.ms * 3 < spO.ms, '떠난 창 기억이 다시 쌓기를 덜었다(세 배 넘게 빠름)', `${spO.ms} ms → ${spN.ms} ms`);
  console.log('② 미끼 — 한 자리만 되돌린 사본');
  const bk = run('mid', 'noKey', one.dropped), bi = run('iter', 'noIter');
  ok(bk.n === 1 && !bk.bad && bk.midRead.some((x) => x === 'stale'), '★미끼 noKey — 읽기 문이 안 본 쌍을 먼저 안 보면 막힌 옛 길을 받는다(빨강)', `바꾼 자리 ${bk.n} · 읽음 ${cnt(bk.midRead)}`);
  ok(bi.n === 1 && !bi.bad && bi.midIter !== one.keys, '★미끼 noIter — 통째로 훑는 문이 남은 쌍을 안 보면 쌍 목록이 one 끝과 다르다(빨강)', `바꾼 자리 ${bi.n} · 훑은 쌍 ${bi.midIter && bi.midIter.split(',').length} ↔ one 끝 ${one.keys.split(',').length}`);
  console.log(`\n결과: ${10 - fail} 통과 · ${fail} 실패`);
  process.exit(fail ? 1 : 0);
}
