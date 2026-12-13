// T2159 길 데우기 조각 표(읽기만 · 메모리 안 글자 덧 = 셈만) → /root/t2103/cur/warm.jsonl
require('/root/t2103/t2139-hook.cjs');
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs');
  const OUT = '/root/t2103/cur/warm.jsonl';
  const W = globalThis.__W = { step: 0, blk: 0, edge: 0, fin: 0, finMs: 0, f2: 0, rep: [] };
  const M = require('module'), C = M.prototype._compile;
  M.prototype._compile = function (src, file) {
    if (/server[\/\\]villages\.js$/.test(file)) {
      const R = [
        ['RoadRule.fixRoute(f, (cx, cy) => J.ta.isBlocked(cx, cy), J.ta.edgeBlk)', 'RoadRule.fixRoute(f, (cx, cy) => (globalThis.__W.blk++, J.ta.isBlocked(cx, cy)), (a, b, c, d) => (globalThis.__W.edge++, J.ta.edgeBlk(a, b, c, d)))'],
        ['const pts = (T1541_ROUTE_AGE && J.fz !== undefined) ? J.fz : _routeFinish(J, path);', 'const __f0 = Date.now(); const pts = (T1541_ROUTE_AGE && J.fz !== undefined) ? J.fz : _routeFinish(J, path); globalThis.__W.fin++; globalThis.__W.finMs += Date.now() - __f0;'],
        ['const r = PathCore.pathStep(J.S, auditNodes', 'globalThis.__W.step++; const r = PathCore.pathStep(J.S, auditNodes'],
        ['const out = yield* RoadRule.fixRouteG(f, (cx, cy) => J.ta.isBlocked(cx, cy), J.ta.edgeBlk, Y, null);', 'globalThis.__W.f2++; const out = yield* RoadRule.fixRouteG(f, (cx, cy) => (globalThis.__W.blk++, J.ta.isBlocked(cx, cy)), (a, b, c, d) => (globalThis.__W.edge++, J.ta.edgeBlk(a, b, c, d)), Y, null);'],
      ];
      for (const [a, b] of R) { const n = src.split(a).length - 1; W.rep.push(n); if (n === 1) src = src.replace(a, b); }
      fs.appendFileSync(OUT, JSON.stringify({ rep: W.rep }) + '\n');
    }
    return C.call(this, src, file);
  };
  const L = M._load;
  M._load = function (req) {
    const r = L.apply(this, arguments);
    try {
      if (/villages(\.js)?$/.test(req) && r && typeof r.deferLate === 'function' && !r.deferLate.__w) {
        const f = r.deferLate; const st = () => { try { return r.__t1551.st(); } catch (e) { return {}; } };
        const g = function (now) {
          const s = st(), q0 = s.routeWarmQ ? s.routeWarmQ.length : -1, a = Object.assign({}, W), t = Date.now();
          try { return f.apply(this, arguments); } finally {
            const ms = Date.now() - t, q1 = s.routeWarmQ ? s.routeWarmQ.length : -1;
            const d = { step: W.step - a.step, blk: W.blk - a.blk, edge: W.edge - a.edge, fin: W.fin - a.fin, finMs: W.finMs - a.finMs };
            if (ms >= 20 || d.step || d.fin) fs.appendFileSync(OUT, JSON.stringify(Object.assign({ t, ms, q0, q1, pairs: q0 - q1 }, d)) + '\n');
          }
        };
        g.__w = true; r.deferLate = g;
      }
    } catch (e) {}
    return r;
  };
}
// ★[T2159 덧] 마감 끝 저장(메타 10 MB 넘는 한 덩이 저장)의 행 · 메타를 그대로 떠 둔다 — 저장이 돌아온 뒤 다음 차례(setImmediate)에 스트림으로(저장 틱 안 일 0)
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'); let nDump = 0;
  const M = require('module'), L = M._load;
  M._load = function (req) {
    const r = L.apply(this, arguments);
    try {
      if (/zone-local-db(\.js)?$/.test(req) && r && typeof r.saveVillagesAndMeta === 'function' && !r.saveVillagesAndMeta.__dump) {
        const f = r.saveVillagesAndMeta;
        const g = function (rows, zone, meta, day) {
          const ret = f.apply(this, arguments);
          try { if (meta && meta.length > 10e6 && nDump < 3) { const k = ++nDump, at = Date.now(), R = (rows || []).map((x) => [x.id, x.econ]);
            setImmediate(() => { const ws = fs.createWriteStream(`/root/t2103/cur/save-${k}.jsonl`); ws.write(JSON.stringify({ at, day, metaLen: meta.length, rows: R.length }) + '\n'); ws.write(meta + '\n'); for (const x of R) { ws.write(String(x[0]) + '\t'); ws.write(x[1] + '\n'); } ws.end(); }); } } catch (e) {}
          return ret;
        };
        for (const k of Object.keys(f)) g[k] = f[k];
        g.__dump = true; r.saveVillagesAndMeta = g;
      }
    } catch (e) {}
    return r;
  };
}
