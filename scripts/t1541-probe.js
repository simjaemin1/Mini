'use strict';
// (@regress 없음 — 러너 밖 · T1541 판 귀 · 제품 파일 무변 · 읽어 들인 글자에만 셈 줄을 끼운다 · 판 값을 바꾸는 줄 0)
// =============================================================================
// scripts/t1541-probe.js — 길 낡음 진단 · 캐러밴이 걸은 품 · 통짜 조각 [T1541 · S1]
//   쓰는 법: NODE_OPTIONS="… --require $PWD/scripts/t1541-probe.js" T1541_FP=<앞머리> [T1541_DIAG=1] node server/zone.js …(t577 아이 존)
//   끼우는 셈(villages.js 메모리 사본만 — 감싸서 그대로 부른다 · 값 · 차례 무변):
//     ① `_routeFinish` — 판 길(px 배열 — 캐시에 드는 그 객체)에 그 길의 코스 노드열을 붙인다(WeakMap) · 한 번의 CPU · 노드 수
//     ② `_t851Sync` — 캐러밴 동기 조각 하나의 CPU · 그 안에서 쓴 몫(길 끝 줄 `_routeFinish` · A* 알갱이 `pathStep` · 걸음 길 `_walkResume`)
//     ③ `PathCore.pathStep`(모듈 객체 칸) — 알갱이 하나의 CPU · 예산 0(한 번에 끝까지) 부름 따로
//     ④ 틱마다 캐러밴 몸을 훑어 다리(가는 · 오는 단계가 새로 선 몸)를 센다 — 그 쌍 · 그 순간 캐시 길의 품(지금 값표) · DIAG 면 지금 새 A* 의 품
//     ⑤ DIAG: 날 머리 첫 빈 틱(파던 길 없음)에 캐시의 쌍 전부 — 캐시 길 품 · 새 A*(따로 scratch — 슬롯 · 셈 · 세계를 안 만진다) 품 · 칸 같음 · 노드 같음 · 막힘
//   품 = A* 가 쓰는 값 그대로: 이웃 노드로 한 걸음 = round(100 · 140 × `_routeCostMul`(도로 할인 × 칸 열린 몫)) 의 합.
//   날 줄(`<앞머리>.days.jsonl`) · 쌍 줄(`<앞머리>.age.jsonl` — DIAG) · 다리 줄(`<앞머리>.legs.jsonl`) · 조각 줄(`<앞머리>.chunk.jsonl` — 50 ms 넘은 캐러밴 조각)
// =============================================================================
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1541_FP || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const PFX = process.env.T1541_FP, DIAG = process.env.T1541_DIAG === '1';
const DIAG_DAYS = (process.env.T1541_DIAG_DAYS || '2-12').split('-').map(Number);
//   `T1541_EPS=<날>` — 흔들림 자(T1495 의 끔E 꼴): 그날 첫 야생 굴림 하나를 버린다(호스트 흐름 `rng` 한 번 더 — 규칙 · 수 무변 · 세계에 든 것은 굴림 차례 한 칸뿐)
//     + 그날 첫 틱에 첫 마을 곳간 첫 품목(값이 있는 것)에 한 단위(판 자 빠른 시계 · 몸 없는 판은 야생 굴림이 안 돈다 — 곳간 한 단위가 흔들림의 씨)
const EPS = process.env.T1541_EPS ? parseInt(process.env.T1541_EPS, 10) : null;
const WF = path.join(ROOT, 'server', 'wildlife.js'); let epsFired = null;
const put = (f, o) => { try { fs.appendFileSync(PFX + '.' + f + '.jsonl', JSON.stringify(o) + '\n'); } catch (e) { /* 귀는 판을 건드리지 않는다 */ } };
const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };   // 진짜 CPU(가상 시계가 안 덮는다)
const { monitorEventLoopDelay } = require('perf_hooks');
const eld = monitorEventLoopDelay({ resolution: 10 }); eld.enable();

// ── 조각 셈(지금 도는 캐러밴 조각 안에서 쓴 몫) ───────────────────────────────────────────────
const blankC = () => ({ fin: 0, finN: 0, finMax: 0, finNodes: 0, step: 0, stepN: 0, step0: 0, step0N: 0, walk: 0 });
let inChunk = 0, CK = blankC();
const blankD = () => ({ fin: { n: 0, ms: 0, max: 0, maxNodes: 0 }, step: { n: 0, ms: 0, max: 0 }, step0: { n: 0, ms: 0, max: 0 },
  sync: { n: 0, ms: 0, max: 0, maxWhy: null }, legs: 0, legNoRoute: 0, effort: 0, effortFresh: 0, legsFresh: 0, legsStale: 0, lossLegs: 0,
  newCar: 0, kg: 0 });
let D = blankD();
const NODES = new WeakMap();   // 판 길 px 배열 → { n: Int32Array [x0,y0,x1,y1,…] · d: 판 날 · plain }
let lastNodes = null;
const pc = require(path.join(ROOT, 'sim', 'path-core.js'));
{ const ps = pc.pathStep;
  pc.pathStep = function (S, b) {
    const c0 = cpu(); const r = ps(S, b); const dt = cpu() - c0;
    if (b > 0) { D.step.n++; D.step.ms += dt; if (dt > D.step.max) D.step.max = dt; if (inChunk) { CK.step += dt; CK.stepN++; } }
    else { D.step0.n++; D.step0.ms += dt; if (dt > D.step0.max) D.step0.max = dt; if (inChunk) { CK.step0 += dt; CK.step0N++; } }
    return r;
  };
}
globalThis.__t1541p = {
  finW(J, nodesP, f) {
    const c0 = cpu(); const pts = f(J, nodesP); const dt = cpu() - c0, nn = nodesP ? nodesP.length : 0;
    D.fin.n++; D.fin.ms += dt; if (dt > D.fin.max) { D.fin.max = dt; D.fin.maxNodes = nn; }
    if (inChunk) { CK.fin += dt; CK.finN++; if (dt > CK.finMax) { CK.finMax = dt; CK.finNodes = nn; } }
    if (pts && nodesP) { const a = new Int32Array(nn * 2); for (let k = 0; k < nn; k++) { a[2 * k] = nodesP[k].x; a[2 * k + 1] = nodesP[k].y; } const o = { n: a, d: dayNow(), plain: !!(J && J.plain) }; NODES.set(pts, o); lastNodes = o; }
    else lastNodes = null;
    return pts;
  },
  nod(pts, nodesP, J) {   // 켬 · 재개형 문이 끝 줄을 몫으로 이은 길(`_routeFinish` 를 안 지난다) — 같은 노드열을 붙인다
    if (pts && nodesP) { const nn = nodesP.length, a = new Int32Array(nn * 2); for (let k = 0; k < nn; k++) { a[2 * k] = nodesP[k].x; a[2 * k + 1] = nodesP[k].y; } const o = { n: a, d: dayNow(), plain: !!(J && J.plain) }; NODES.set(pts, o); lastNodes = o; }
  },
  walkW(key, coarse, budgetMs, f) { const c0 = cpu(); const r = f(key, coarse, budgetMs); if (inChunk) CK.walk += cpu() - c0; return r; },
  syncW(C, c, f) {
    inChunk++; const c0 = cpu(); const ck0 = CK; CK = blankC();
    let r; try { r = f(C, c); } finally {
      const dt = cpu() - c0; inChunk--;
      D.sync.n++; D.sync.ms += dt;
      const why = Object.assign({ ms: +dt.toFixed(1), tag: null }, CK);
      if (dt > D.sync.max) { D.sync.max = dt; D.sync.maxWhy = why; }
      if (dt > 50) put('chunk', Object.assign({ d: dayNow() }, why));
      CK = ck0;
    }
    return r;
  },
};
let V = null;   // TAIL 이 세운 안쪽 손잡이
function dayNow() { try { const st = V && V.st(); return st && st.world ? (st.world.day | 0) : -1; } catch (e) { return -1; } }
const PATCH = [
  ['function _routeFinish(J, nodesP) {\n', 'function _routeFinish(J, nodesP) { return globalThis.__t1541p.finW(J, nodesP, _routeFinish__t1541); }\nfunction _routeFinish__t1541(J, nodesP) {\n'],
  ['function _walkResume(key, coarse, budgetMs) {\n', 'function _walkResume(key, coarse, budgetMs) { return globalThis.__t1541p.walkW(key, coarse, budgetMs, _walkResume__t1541); }\nfunction _walkResume__t1541(key, coarse, budgetMs) {\n'],
  ['function _t1541Nod(pts, nodesP, J) {', 'function _t1541Nod(pts, nodesP, J) { try { globalThis.__t1541p.nod(pts, nodesP, J); } catch (e__) {}'],
  ['function _t851Sync(C, c) {\n', 'function _t851Sync(C, c) { return globalThis.__t1541p.syncW(C, c, _t851Sync__t1541); }\nfunction _t851Sync__t1541(C, c) {\n'],
];
const TAIL = `
;globalThis.__t1541v = (() => { let sc2 = null;
  const comp = (x0, y0, x1, y1) => { const R = ensureRouteGrid(); if (!R || _pathJob) return undefined; const sc = R.sc, N = R.gw * R.gh;
    if (!sc2 || sc2.w !== R.gw || sc2.h !== R.gh) sc2 = { w: R.gw, h: R.gh, g: new R.g.constructor(N), came: new R.came.constructor(N), stamp: new R.stamp.constructor(N), gen: 0 };
    const p0 = Object.assign({}, _probe), s0 = Object.assign({}, _t1327St); R.sc = sc2;
    try { return _computeRoutePts1(x0, y0, x1, y1); } finally { R.sc = sc; for (const k of Object.keys(_probe)) if (_probe[k] !== p0[k]) _probe[k] = p0[k]; for (const k of Object.keys(_t1327St)) _t1327St[k] = s0[k]; } };
  const costFn = () => { const R = ensureRouteGrid(); if (!R) return null; const cm = _routeCostMul(R, state.roads, _routeTerrMul(R)), isBlk = _routeIsBlk(R, null);
    return { cost(a) { let c = 0; for (let i = 2; i < a.length; i += 2) { const dx = a[i] - a[i - 2], dy = a[i + 1] - a[i - 1]; c += Math.round((dx && dy ? 140 : 100) * cm(a[i], a[i + 1])); } return c; },
      blk(a) { for (let i = 0; i < a.length; i += 2) if (isBlk(a[i], a[i + 1])) return true; if (_T598E) for (let i = 2; i < a.length; i += 2) if (!_t598EdgeOk(R.ta, a[i - 2], a[i - 1], a[i] - a[i - 2], a[i + 1] - a[i - 1], R.gw)) return true; return false; } }; };
  const xyOf = (key) => { const ids = String(key).split('_'), A = state.byDbId && state.byDbId.get(+ids[0]), B = state.byDbId && state.byDbId.get(+ids[1]); return (A && B) ? [A.ccx * SZ + SZ / 2, A.ccy * SZ + SZ / 2, B.ccx * SZ + SZ / 2, B.ccy * SZ + SZ / 2] : null; };
  const nodesOfPts = (pts) => { const a = []; let lx = null, ly = null; for (const p of pts) { const x = Math.floor(p.x / SZ / DIST_STEP), y = Math.floor(p.y / SZ / DIST_STEP); if (x === lx && y === ly) continue; a.push(x, y); lx = x; ly = y; } return Int32Array.from(a); };
  return { st: () => state, comp, costFn, xyOf, nodesOfPts, keyOf: (a, b) => _routeKey(a, b).key, job: () => _pathJob, probe: _probe, SZ,
    age: () => (typeof t1541Stat === 'function' ? t1541Stat() : null), wp: () => JSON.parse(JSON.stringify(_t1061P)),
    ageU: (key) => { if (typeof _t1541 === 'undefined') return null; const r = _t1541.get(key); return r ? [r.u, r.bad ? 1 : 0, r.sus ? 1 : 0] : null; },
    ageUpd: () => { if (typeof _t1541UpdG !== 'function' || !T1541_ROUTE_AGE) return; const g = _t1541UpdG(); let r; do { r = g.next(); } while (!r.done); } };
})();
`;
// DIAG — 캐시의 쌍 전부(한 날 한 번 · 첫 빈 틱)
function diagAll(d) {
  const st = V.st(), F = V.costFn(); if (!F || !st.routeCache) return;
  const t0 = cpu(); let n = 0, rows = [];
  V.ageUpd();   // 켬 진단 판만 — 그 순간 낡음 셈(위 끝)을 한 번 더 돌려 새 A* 와 같은 순간에 맞댄다
  for (const [key, pts] of st.routeCache) {
    if (!pts) continue;
    const xy = V.xyOf(key); if (!xy) continue;
    let rec = NODES.get(pts), known = 1; if (!rec) { rec = { n: V.nodesOfPts(pts), d: -1 }; known = 0; }
    const cNow = F.cost(rec.n), blk = F.blk(rec.n) ? 1 : 0;
    const fp = V.comp(...xy); if (fp === undefined) continue;
    const fr = fp && lastNodes && NODES.get(fp) === lastNodes ? lastNodes : (fp ? { n: V.nodesOfPts(fp) } : null);
    const cFresh = fr ? F.cost(fr.n) : null;
    const sameCells = JSON.stringify(fp) === JSON.stringify(pts) ? 1 : 0;
    let sameNodes = 0; if (fr && fr.n.length === rec.n.length) { sameNodes = 1; for (let i = 0; i < rec.n.length; i++) if (fr.n[i] !== rec.n[i]) { sameNodes = 0; break; } }
    const u = USES.get(key) || 0, ut = USED_TODAY.get(key) || 0;
    const au = V.ageU(key);
    rows.push([key, rec.d, known, cNow, cFresh, sameCells, sameNodes, blk, u, ut, rec.n.length >> 1, au ? au[0] : null, au ? au[1] : null, au ? au[2] : null]);
    n++;
  }
  put('age', { d, ms: Math.round(cpu() - t0), n, cols: ['key', 'dug', 'known', 'cNow', 'cFresh', 'sameCells', 'sameNodes', 'blk', 'uses', 'usesDay', 'nodes', 'ageU', 'ageBad', 'ageSus'], rows });
}
// 다리 — 몸의 단계가 바뀌었거나 새 몸(가는 · 오는)
const PH = new Map(); const USES = new Map(), USED_TODAY = new Map(); const FRESH = new Map();
function legScan(d) {
  const st = V.st(), B = st.caravanBodies; if (!B || !st.routeCache) return;
  let F = null;
  for (const [id, body] of B) {
    const ph = body && body.phase; if (ph !== 'outbound' && ph !== 'inbound') { PH.set(id, ph); continue; }
    if (PH.get(id) === ph) continue;
    PH.set(id, ph);
    const c = body.c; if (!c) continue;
    const a = st.byEcon && st.byEcon.get(c.from), b = st.byEcon && st.byEcon.get(c.to); if (!a || !b) continue;
    const key = V.keyOf(a, b), pts = st.routeCache.get(key);
    if (!pts) { D.legNoRoute++; continue; }
    if (!F) F = V.costFn(); if (!F) return;
    const rec = NODES.get(pts) || { n: V.nodesOfPts(pts), d: -1 };
    const cNow = F.cost(rec.n);
    D.legs++; D.effort += cNow;
    USES.set(key, (USES.get(key) || 0) + 1); USED_TODAY.set(key, (USED_TODAY.get(key) || 0) + 1);
    let cFresh = null;
    if (DIAG && !V.job()) {
      let fr = FRESH.get(key);
      if (!fr || fr.d !== d) { const xy = V.xyOf(key); const fp = xy ? V.comp(...xy) : null; fr = { d, c: (fp && lastNodes && NODES.get(fp) === lastNodes) ? F.cost(lastNodes.n) : (fp ? F.cost(V.nodesOfPts(fp)) : null) }; FRESH.set(key, fr); }
      cFresh = fr.c;
      if (cFresh != null) { D.legsFresh++; D.effortFresh += cFresh; if (cNow > cFresh) { D.legsStale++; D.lossLegs += cNow - cFresh; } }
    }
    put('legs', [d, key, ph === 'outbound' ? 1 : 2, rec.d, cNow, cFresh, c.id]);
  }
}
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) {
      const miss = [];
      for (const [a, b] of PATCH) { const n = src.split(a).length - 1; if (n !== 1) miss.push(a.slice(0, 40) + ' ×' + n); else src = src.replace(a, b); }
      put('meta', { patched: PATCH.length - miss.length, miss, env: { AGE: process.env.T1541_ROUTE_AGE || '', DIAG: DIAG ? 1 : 0, ZONE: process.env.ZONE_ID || '' } });
      return _c.call(this, src + TAIL, fn);
    };
  }
  const r = _p(m, filename);
  if (filename === WF && EPS != null && m.exports && typeof m.exports.init === 'function') {
    const i0 = m.exports.init;
    m.exports.init = function (H) {
      if (H && typeof H.rng === 'function') { const r0 = H.rng; H.rng = function () { if (epsFired == null && dayNow() >= EPS) { epsFired = dayNow(); put('eps', { d: epsFired }); r0.apply(this, arguments); } return r0.apply(this, arguments); }; }
      return i0.apply(this, arguments);
    };
  }
  if (filename === VF) {
    V = globalThis.__t1541v;
    const g = m.exports.onGameTick; let lastDay = -1, w0 = process.uptime(), c0 = process.cpuUsage(), diagDone = -1, carMax = 0;
    let TK = [];   // 그날 틱마다 마을 틱 CPU(ms) — 하루 가운데 · 아흔아홉째 · 가장 큼
    m.exports.onGameTick = function () {
      const tk0 = process.cpuUsage(); const out = g.apply(this, arguments); { const u = process.cpuUsage(tk0); TK.push((u.user + u.system) / 1000); }
      try {
        const st = V.st(), W = st && st.world, d = (W && W.day) | 0;
        if (W && st.ready && EPS != null && epsFired == null && d >= EPS) {   // 흔들림 자 — 곳간 한 단위
          const v0 = (W.villages || [])[0], S0 = v0 && v0.storage; const k0 = S0 && Object.keys(S0).find((k) => +S0[k] > 0);
          if (k0) { S0[k0] += 1; epsFired = d; put('eps', { d, vil: v0.name, res: k0 }); }
        }
        if (W && st.ready) {
          legScan(d);
          if (W.caravans) for (const c of W.caravans) if (c && c.id > carMax) { carMax = c.id; D.newCar++; D.kg += (+c.kg || 0) || (+c.giveAmt || 0); }
          if (DIAG && d >= DIAG_DAYS[0] && d <= DIAG_DAYS[1] && diagDone !== d && !V.job()) { diagDone = d; diagAll(d); }
        }
        if (W && st.ready && d !== lastDay) {
          const u = process.cpuUsage(c0), now = process.uptime(), mem = process.memoryUsage(), P = V.probe;
          let pop = 0; for (const v of (W.villages || [])) pop += (v && v.npcs) ? v.npcs.length : 0;
          const tks = TK.slice().sort((x, y) => x - y), tq = (p) => (tks.length ? +tks[Math.min(tks.length - 1, Math.floor(p * (tks.length - 1)))].toFixed(2) : null); TK = [];
          if (lastDay >= 0) put('days', Object.assign({ d: lastDay, wall: +(now - w0).toFixed(3), cpu: +((u.user + u.system) / 1e6).toFixed(3), eldMax: +(eld.max / 1e6).toFixed(1), tick: { n: tks.length, p50: tq(0.5), p99: tq(0.99), max: tq(1) },
            rss: Math.round(mem.rss / 1048576), heap: Math.round(mem.heapUsed / 1048576), cache: st.routeCache ? st.routeCache.size : 0, pop,
            cold: P.routeCold, coldMs: P.routeMs, coldMax: P.routeMax, routeClear: P.routeClear, redig: P.routeRedig | 0, redigChg: P.routeRedigChanged | 0, redigPass: P.routeRedigPass | 0,
            pathSliceMax: P.pathSliceMax, pathChunkMax: P.pathChunkMax, age: V.age(), wp: V.wp() }, D));
          lastDay = d; w0 = now; c0 = process.cpuUsage(); eld.reset(); D = blankD(); USED_TODAY.clear();
        }
      } catch (e) { put('err', { e: String(e && e.stack).slice(0, 600) }); }
      return out;
    };
  }
  return r;
};
