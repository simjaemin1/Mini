// 존에만: 20 ms 넘는 루프 빈틈마다 {t, gap, run(스레드 CPU ms), wait(줄 선 ms), gc, marks}
'use strict';
if (/server[\\/]zone\.js$/.test(process.argv[1] || '') && process.env.TR_DIR) {
  const fs = require('fs'), M = require('module'), { PerformanceObserver, monitorEventLoopDelay } = require('perf_hooks');
  const lab = (/slicer-(\w+)-z\.db/.exec(process.env.DB_PATH || '') || [, 'seed'])[1];
  const F = `${process.env.TR_DIR}/${process.env.TR_TAG || 'r'}-${lab}.jsonl`; try { fs.unlinkSync(F); } catch (e) {}
  const now = () => Number(process.hrtime.bigint()) / 1e6, ss = () => { const a = fs.readFileSync('/proc/self/task/' + process.pid + '/schedstat', 'utf8').split(' '); return [a[0] / 1e6, a[1] / 1e6]; };
  const steal = () => +fs.readFileSync('/proc/stat', 'utf8').split('\n')[0].split(/\s+/)[8] * 10;
  let marks = [], gcs = []; globalThis.__pm = (k, ms, x) => { if (k !== 'tick_debt_drop') marks.push([k, +ms.toFixed(0), x && x.at || undefined, x && x.maxChunk || undefined]); };
  const c0 = M.prototype._compile;
  M.prototype._compile = function (s, f) { if (/server[\\/]zone\.js$/.test(f)) s = s.replace('function perfMark(kind, ms, extra) {', (m) => m + ' globalThis.__pm(kind, ms, extra);').replace('const out = { p50: ms(_loopMon', (m) => 'if (reset) globalThis.__rst(); else globalThis.__lp(ms(_loopMon.max)); ' + m); if (/server[\\/]zone\.js$/.test(f)) s = s.replace('  const r = _shelterBackfill();\n  _shBackfillTries++;\n  _t969Sh', (m) => '  const __a = Date.now(); ' + m.replace('_shBackfillTries++;', 'globalThis.__pm("shelter:" + r.made, Date.now() - __a); _shBackfillTries++;')); return c0.call(this, s, f); };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) gcs.push([e.startTime, e.duration, e.detail && e.detail.kind]); }).observe({ entryTypes: ['gc'] });
  let out = []; let lp = null; globalThis.__lp = (v) => { if (v !== lp) { lp = v; out.push({ loop: v, t: Date.now() }); } }; globalThis.__rst = () => out.push({ reset: 1, t: Date.now() });
  let t0 = now(), s0 = ss(), st0 = steal(), p0 = performance.now();
  setInterval(() => { const t = now(), g = t - t0; if (g > 30) { const s = ss(), st = steal(), rec = { t: Date.now(), up: +process.uptime().toFixed(1), gap: +g.toFixed(1), run: +(s[0] - s0[0]).toFixed(1), wait: +(s[1] - s0[1]).toFixed(1), steal: st - st0, marks }; const a = p0, b = performance.now(); setTimeout(() => { rec.gc = +gcs.filter((x) => x[0] >= a - 1 && x[0] <= b).reduce((q, x) => q + x[1], 0).toFixed(1); gcs = gcs.filter((x) => x[0] > b); out.push(rec); }, 30); }
    marks = []; t0 = now(); s0 = ss(); st0 = steal(); p0 = performance.now(); }, 10).unref();
  setInterval(() => { if (out.length) { fs.appendFileSync(F, out.map((x) => JSON.stringify(x)).join('\n') + '\n'); out = []; } }, 1000).unref();
}
