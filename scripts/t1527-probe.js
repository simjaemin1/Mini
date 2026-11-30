'use strict';
// (@regress 없음 — 러너 밖 · T1527 판 귀 · 제품 파일 무변 · 읽어 들인 글자에만 셈 줄을 끼운다 · 판 값을 바꾸는 줄 0)
// =============================================================================
// scripts/t1527-probe.js — 길 캐시를 비우는 자리 · 헛 버림 · 상자(T1527) · 날마다 전수 맞댐 [T1527]
//   쓰는 법: NODE_OPTIONS="… --require $PWD/scripts/t1527-probe.js" T1527_FP=<앞머리> [T1527_FULL=1] node server/zone.js …
//   끼우는 셈(villages.js 메모리 사본만):
//     ① `invalidateTradeDistances` 첫머리 — 부른 자리(스택 둘째 칸 = 파일:줄 함수) · 그때 캐시에 있던 쌍(버린 수) · 전수 판이면 버린 길 사본
//     ② 도랑 다시 파기(`_t1327DitchRedig`) · 다리 몫(`_t1455Rebuild`)의 쌍 지우기 — 같은 셈(부분 비움)
//     ③ 모듈 끝 — 상자 · 셈 · 따로 쓰는 scratch 로 판 새 A*(`comp` — 슬롯 · 셈 · 기록을 안 건드린다)
//   날 줄(`<앞머리>.days.jsonl`): { d, wall, cpu, eldMax(이벤트 루프 최장 지연 ms), inv{자리: 수}, ch(캐시 전체 해시 — 끔↔켬 맞댐), drop, part{까닭: 수},
//     S(T1527 셈), box(상자 쌍 수), rss, heap, cold(A* 판 수), coldMs, coldMax, full{…}(T1527_FULL 만) }
//   전수(`T1527_FULL=1`): 날 첫 빈 틱에 상자의 쌍 전부를 새 A* 와 맞댄다(boxBad = 상자가 준 길 ≠ 새 A* · 0 이어야) · 버린 쌍은 다음 빈 틱에 새 A* 와 같았나(헛 버림) · 바뀌었나
// =============================================================================
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1527_FP || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const VF = path.join(ROOT, 'server', 'villages.js');
const PFX = process.env.T1527_FP, FULL = process.env.T1527_FULL === '1';
const put = (f, o) => { try { fs.appendFileSync(PFX + '.' + f + '.jsonl', JSON.stringify(o) + '\n'); } catch (e) { /* 귀는 판을 건드리지 않는다 */ } };
const { monitorEventLoopDelay } = require('perf_hooks');
const crypto = require('crypto');
const cacheHash = (c) => { const h = crypto.createHash('sha1'); for (const k of [...c.keys()].sort()) h.update(k + '=' + J(c.get(k)) + ';'); return h.digest('hex').slice(0, 16); };
const eld = monitorEventLoopDelay({ resolution: 10 }); eld.enable();
const J = (p) => (p ? JSON.stringify(p) : 'null');
const blank = () => ({ inv: {}, drop: 0, part: {}, dropped: [] });
let cur = blank();
const site = () => { const L = String(new Error().stack).split('\n').slice(3, 6).map((s) => s.trim().replace(/^at /, '').replace(/\(?\/[^ ]*\/(server|scripts|sim)\//, '$1/').replace(/:\d+\)?$/, '')); return L[0] + ' ← ' + (L[1] || ''); };
globalThis.__t1527p = {
  inv(cx, cy, cache) {
    const k = (Number.isFinite(cx) && Number.isFinite(cy) ? 'xy ' : '— ') + site();
    cur.inv[k] = (cur.inv[k] | 0) + 1;
    if (cache) { cur.drop += cache.size; if (FULL) for (const [key, pts] of cache) cur.dropped.push([key, J(pts), k]); }
  },
  part(why, key, pts) { cur.part[why] = (cur.part[why] | 0) + 1; cur.drop++; if (FULL) cur.dropped.push([key, J(pts), why]); },
};
const PATCH = [
  ['function invalidateTradeDistances(cx, cy) { // eslint-disable-line no-unused-vars\n', 'function invalidateTradeDistances(cx, cy) { // eslint-disable-line no-unused-vars\n  try { if (state.ready) globalThis.__t1527p.inv(cx, cy, state.routeCache); } catch (e__) {}\n'],
  ['if (pts && hit(pts)) { state.routeCache.delete(k); n++; }', 'if (pts && hit(pts)) { try { globalThis.__t1527p.part(\'ditch\', k, pts); } catch (e__) {} state.routeCache.delete(k); n++; }'],
  ['const del = (k) => { state.routeCache.delete(k); dropped++;', 'const del = (k) => { try { globalThis.__t1527p.part(\'bridge\', k, state.routeCache.get(k)); } catch (e__) {} state.routeCache.delete(k); dropped++;'],
];
const TAIL = `
;globalThis.__t1527v = (() => { let sc2 = null;
  const comp = (x0, y0, x1, y1) => { const R = ensureRouteGrid(); if (!R || _pathJob) return undefined; const sc = R.sc, N = R.gw * R.gh;
    if (!sc2 || sc2.w !== R.gw || sc2.h !== R.gh) sc2 = { w: R.gw, h: R.gh, g: new R.g.constructor(N), came: new R.came.constructor(N), stamp: new R.stamp.constructor(N), gen: 0 };
    const rec = _t1527Rec, p0 = Object.assign({}, _probe); _t1527Rec = null; R.sc = sc2;
    try { return _computeRoutePts1(x0, y0, x1, y1); } finally { R.sc = sc; _t1527Rec = rec; for (const k of ['routePlain', 'pathDrop']) if (k in p0) _probe[k] = p0[k]; } };
  const peek = (key) => { const e = _t1527Box.get(key); if (!e) return { none: 1 }; const S0 = JSON.stringify(_t1527S), v0 = e.v; e.v = null;
    let r; try { r = _t1527Get(key, e.x0, e.y0, e.x1, e.y1, 0, 'chk'); } finally { _t1527Box.set(key, e); e.v = v0; const o = JSON.parse(S0); for (const k in o) _t1527S[k] = o[k]; }
    return { r, e }; };
  return { st: () => state, S: _t1527S, box: _t1527Box, comp, peek, job: () => _pathJob, probe: _probe, SZ, KEEP: T1527_ROUTE_KEEP };
})();
`;
function fullCheck(V) {
  const st = V.st(), t0 = Date.now(), F = { box: 0, boxSame: 0, boxBad: 0, boxWasteDrop: 0, boxDrop: 0, drop: 0, dropSame: 0, dropChg: 0, dropGone: 0, why: {} };
  const SZ = V.SZ, memo = new Map();
  const xy = (key) => { const ids = key.split('_'), A = st.byDbId.get(+ids[0]), B = st.byDbId.get(+ids[1]); return (A && B) ? [A.ccx * SZ + SZ / 2, A.ccy * SZ + SZ / 2, B.ccx * SZ + SZ / 2, B.ccy * SZ + SZ / 2] : null; };
  const fresh = (key, c) => { if (memo.has(key)) return memo.get(key); const p = J(V.comp(...c)); memo.set(key, p); return p; };
  const cells = (a, b) => { try { const A = JSON.parse(a) || [], B = JSON.parse(b) || []; let n = Math.abs(A.length - B.length); for (let i = 0; i < Math.min(A.length, B.length); i++) if (A[i].x !== B[i].x || A[i].y !== B[i].y) n++; return n; } catch (e) { return -1; } };
  for (const key of [...V.box.keys()]) {
    const { r, e } = V.peek(key); if (!e) continue; F.box++;
    const f = fresh(key, [e.x0, e.y0, e.x1, e.y1]);
    if (r === undefined) { F.boxDrop++; if (J(e.pts) === f) F.boxWasteDrop++; }
    else if (J(r) === f) F.boxSame++; else { F.boxBad++; if (F.boxBad <= 3) (F.bad || (F.bad = [])).push(key); }
  }
  F.ms = Date.now() - t0;
  return F;
}
function dropCheck(V, L) {
  const st = V.st(), SZ = V.SZ, t0 = Date.now(), F = { drop: L.length, dropSame: 0, dropChg: 0, dropGone: 0, why: {} }, memo = new Map();
  const xy = (key) => { const ids = key.split('_'), A = st.byDbId.get(+ids[0]), B = st.byDbId.get(+ids[1]); return (A && B) ? [A.ccx * SZ + SZ / 2, A.ccy * SZ + SZ / 2, B.ccx * SZ + SZ / 2, B.ccy * SZ + SZ / 2] : null; };
  const fresh = (key, c) => { if (memo.has(key)) return memo.get(key); const p = J(V.comp(...c)); memo.set(key, p); return p; };
  for (const [key, old, why] of L) { const c = xy(key); if (!c) { F.dropGone++; continue; } const w = F.why[why] || (F.why[why] = { n: 0, same: 0, chg: 0 }); w.n++; if (fresh(key, c) === old) { F.dropSame++; w.same++; } else { F.dropChg++; w.chg++; } }
  F.ms = Date.now() - t0;
  return F;
}
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) {
      const miss = [];
      for (const [a, b] of PATCH) { const n = src.split(a).length - 1; if (n !== 1) miss.push(a.slice(0, 40) + ' ×' + n); else src = src.replace(a, b); }
      put('meta', { patched: PATCH.length - miss.length, miss, env: { KEEP: process.env.T1527_ROUTE_KEEP || '', FULL: FULL ? 1 : 0, ZONE: process.env.ZONE_ID || '' } });
      return _c.call(this, src + TAIL, fn);
    };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick; let lastDay = -1, w0 = process.uptime(), c0 = process.cpuUsage(), pend = null;   // pend = 전수 맞댐을 기다리는 날
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const V = globalThis.__t1527v, st = V && V.st(), W = st && st.world, d = (W && W.day) | 0;
        if (FULL && cur.dropped.length && !V.job()) { const L = cur.dropped; cur.dropped = []; put('drop', Object.assign({ d }, dropCheck(V, L))); }
        if (pend !== null && !V.job()) { const F = fullCheck(V); put('full', Object.assign({ d: pend }, F)); pend = null; }
        if (W && st.ready && d !== lastDay) {
          const u = process.cpuUsage(c0), now = process.uptime(), mem = process.memoryUsage(), P = V.probe;
          if (lastDay >= 0) put('days', { d: lastDay, wall: +(now - w0).toFixed(3), cpu: +((u.user + u.system) / 1e6).toFixed(3), eldMax: +(eld.max / 1e6).toFixed(1),
            inv: cur.inv, drop: cur.drop, part: cur.part, S: Object.assign({}, V.S, { byCaller: V.S.byCaller }), box: V.box.size, cache: st.routeCache ? st.routeCache.size : 0, ch: st.routeCache ? cacheHash(st.routeCache) : '',
            rss: Math.round(mem.rss / 1048576), heap: Math.round(mem.heapUsed / 1048576), cold: P.routeCold, coldMs: P.routeMs, coldMax: P.routeMax, pathSliceMax: P.pathSliceMax });
          const keepDropped = cur.dropped;
          lastDay = d; w0 = now; c0 = process.cpuUsage(); eld.reset(); cur = blank(); cur.dropped = keepDropped;
          if (FULL) pend = lastDay;
        }
      } catch (e) { put('err', { e: String(e && e.stack).slice(0, 400) }); }
      return out;
    };
  }
  return r;
};
