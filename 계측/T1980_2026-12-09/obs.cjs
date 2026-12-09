// T1972 ③ 관찰기 — snow-foot make 를 감싸 메모리 장부를 1초마다 적는다(값 무변)
const Module = require('module'); const fs = require('fs'); const crypto = require('crypto');
const OUT = process.env.T1972_OBS; const orig = Module.prototype.require;
let inst = null, t0 = Date.now();
const line = (o) => fs.appendFileSync(OUT, JSON.stringify(Object.assign({ t: Date.now() - t0 }, o)) + '\n');
const dig = (S) => { const a = [...S.m.entries()].sort((x, y) => x[0] - y[0]); return { size: S.m.size, sum: +a.reduce((s, e) => s + e[1], 0).toFixed(3), h: crypto.createHash('sha1').update(JSON.stringify(a)).digest('hex').slice(0, 12), day: S.day, dirty: S.dirty }; };
Module.prototype.require = function (id) {
  const r = orig.apply(this, arguments);
  if (/snow-foot$/.test(id) && r.make && !r.__t1972) {
    r.__t1972 = 1; const mk = r.make;
    r.make = function (deps) {
      const o = mk(deps); inst = o;
      if (process.env.T1972_DAYSAVE === '1') { const dt = o.dayTick; o.dayTick = function () { const d0 = o._S.day; dt.apply(this, arguments); o.__skip = (o._S.day === d0); }; }
      const ld = o.load; o.load = function () { const n = ld.apply(this, arguments); line({ ev: 'load', n, ...dig(o._S) }); return n; };
      const sv = o.save; o.save = function () { if (o.__skip) { o.__skip = false; return false; } const d0 = o._S.dirty; const a = process.hrtime.bigint(); const r2 = sv.apply(this, arguments); const ms = Number(process.hrtime.bigint() - a) / 1e6;
        if (d0) { let bytes = 0; try { const row = deps.db.getWorldMeta(`${deps.zoneId}#t1686-snowfoot`); bytes = row ? Buffer.byteLength(row.data) : 0; } catch (e) {} line({ ev: 'save', ok: r2, ms: +ms.toFixed(3), bytes, ...dig(o._S) }); }
        return r2; };
      const dp = o.dump; o.dump = function () { const t0 = process.hrtime.bigint(); const r = dp.apply(this, arguments); const dms = Number(process.hrtime.bigint() - t0) / 1e6; const a = []; for (let i = 0; i + 1 < r.m.length; i += 2) a.push([r.m[i], r.m[i + 1]]); a.sort((x, y) => x[0] - y[0]); const j = JSON.stringify(r); line({ ev: 'dump', ms: +dms.toFixed(3), encMs: +((Number(process.hrtime.bigint() - t0) / 1e6) - dms).toFixed(3), size: a.length, h: crypto.createHash('sha1').update(JSON.stringify(a)).digest('hex').slice(0, 12), day: r.day, bytes: j.length }); return r; };
      const rs = o.restore; o.restore = function (v) { const a = []; for (let i = 0; i + 1 < v.m.length; i += 2) a.push([v.m[i], v.m[i + 1]]); a.sort((x, y) => x[0] - y[0]); line({ ev: 'restoreIn', size: a.length, h: crypto.createHash('sha1').update(JSON.stringify(a)).digest('hex').slice(0, 12), day: v.day }); const r2 = rs.apply(this, arguments); line({ ev: 'restored', n: r2, ...dig(o._S) }); return r2; };
      setInterval(() => { try { line({ ev: 'mem', steps: o.steps(), ...dig(o._S) }); } catch (e) {} }, 1000).unref();
      line({ ev: 'make', W: deps.cellsW, H: deps.cellsH });
      return o;
    };
  }
  return r;
};
// ④ 비용 — 10초마다 CPU 누계 · 이벤트 고리 지연 최대(가장 긴 틱 근사)
{ const { monitorEventLoopDelay } = require('perf_hooks'); const h = monitorEventLoopDelay({ resolution: 5 }); h.enable();
  setInterval(() => { const c = process.cpuUsage(); line({ ev: 'cost', cpu: +((c.user + c.system) / 1e6).toFixed(3), lagMax: +(h.max / 1e6).toFixed(1), lagP99: +(h.percentile(99) / 1e6).toFixed(1), rss: process.memoryUsage().rss >> 20 }); h.reset(); }, 10000).unref(); }
