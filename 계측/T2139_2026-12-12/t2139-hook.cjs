// T2139 막힘 일의 수(읽기만 · 겉싸개 = 같은 인자로 그대로 부름) → /root/t2103/cur/work.jsonl
require('/root/t2103/roads-hook.cjs');
require('/root/t2103/spoil-probe.cjs');
require('/root/t2103/body-probe.cjs');
if (process.argv.some((a) => /server[\/\\]zone\.js$/.test(a))) {
  const fs = require('fs'), path = require('path');
  const OUT = '/root/t2103/cur/work.jsonl'; fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const B = {}; let sched = false;
  const flush = () => { sched = false; const t = Date.now(); for (const k in B) { const o = B[k]; if (o.n) fs.appendFileSync(OUT, JSON.stringify({ k, t, t0: o.t0, n: o.n, ms: o.ms, x: o.x }) + '\n'); delete B[k]; } };
  const note = (k, ms, x) => { const o = B[k] || (B[k] = { t0: Date.now() - ms, n: 0, ms: 0, x: 0 }); o.n++; o.ms += ms; o.x += x || 0; if (!sched) { sched = true; setImmediate(flush); } };
  const wrap = (obj, name, key, xf) => { if (!obj || typeof obj[name] !== 'function' || obj[name].__t2139) return; const f = obj[name];
    const g = function (...a) { const t = Date.now(); try { return f.apply(this, a); } finally { note(key, Date.now() - t, xf ? xf(a) : 0); } }; g.__t2139 = true; obj[name] = g; };
  let inSave = false;
  try { const SQ = require('node:sqlite'); const P = SQ.DatabaseSync.prototype, ex = P.exec;
    P.exec = function (sql) { if (!inSave || sql !== 'COMMIT') return ex.apply(this, arguments); const t = Date.now(); try { return ex.apply(this, arguments); } finally { note('commitInSave', Date.now() - t); } }; } catch (e) {}
  const root = process.cwd();
  const M = require('module'), L = M._load;
  M._load = function (req, parent, isMain) {
    const r = L.apply(this, arguments);
    try {
      if (/road-rule(\.js)?$/.test(req)) wrap(r, 'clearRoute', 'clearRoute');
      if (/(^|[\/\\])spoil(\.js)?$/.test(req)) wrap(r, 'rateAtC', 'rateAtC');
      if (/zone-local-db(\.js)?$/.test(req)) { wrap(r, 'saveVillagesAndMeta', 'dbSave', (a) => { let b = 0; try { for (const row of (a[0] || [])) b += (row.econ || '').length; note('dbMetaBytes', 0, (a[2] || '').length); note('dbRows', 0, (a[0] || []).length); } catch (e) {} return b; });
        const f2 = r.saveVillagesAndMeta; if (!f2.__t2139b) { const h = function () { inSave = true; try { return f2.apply(this, arguments); } finally { inSave = false; } }; h.__t2139 = true; h.__t2139b = true; r.saveVillagesAndMeta = h; } }
    } catch (e) {}
    return r;
  };
}
