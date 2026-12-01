'use strict';
// T1525 탐침 — 존 프로세스만. 루프 정지(>T1525_LAG ms) 기록 + CPU 프로파일 조각(2초) 중 정지가 든 것만 저장 + GC 긴 것. 제품 파일 무변.
const OUT = process.env.T1525_OUT || '';
if (OUT && /zone\.js$/.test(String(process.argv[1] || ''))) {
  try {
    const fs = require('fs'); const inspector = require('inspector'); const { PerformanceObserver } = require('perf_hooks');
    const TAG = OUT + '.' + (process.env.VILLAGE_TICK_SLICE_MS || 'x') + '-' + process.pid;
    const LAG = parseInt(process.env.T1525_LAG || '', 10) || 700;
    const hr = () => Number(process.hrtime.bigint() / 1000n);   // µs · CLOCK_MONOTONIC
    const put = (f, o) => { try { fs.appendFileSync(TAG + '.' + f + '.jsonl', JSON.stringify(o) + '\n'); } catch (e) {} };
    const T0 = Date.now();
    let last = hr(), lastWall = Date.now();
    setInterval(() => {
      const n = hr(), gap = (n - last) / 1000;
      if (gap > LAG) put('lag', { iso: new Date(lastWall).toISOString(), tRel: lastWall - T0, gapMs: +gap.toFixed(0), s0: last, s1: n });
      last = n; lastWall = Date.now();
    }, 20);
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 50) put('gc', { tRel: Date.now() - T0, ms: +e.duration.toFixed(1), kind: e.detail && e.detail.kind }); }).observe({ entryTypes: ['gc'] }); } catch (e) {}
    const s = new inspector.Session(); s.connect();
    const post = (m, p) => new Promise((r) => s.post(m, p || {}, (err, res) => r(res)));
    let seq = 0;
    (async () => {
      await post('Profiler.enable'); await post('Profiler.setSamplingInterval', { interval: 5000 }); await post('Profiler.start');
      let cs = hr();
      setInterval(async () => {
        const e0 = hr(); const r = await post('Profiler.stop'); await post('Profiler.start');
        const dur = (e0 - cs) / 1000; const c0 = cs; cs = hr();
        if (r && r.profile && dur > 3500) { try { fs.writeFileSync(TAG + '.prof' + (seq++) + '.json', JSON.stringify(r.profile)); } catch (e) {} }
      }, 2000);
    })();
  } catch (e) { /* 없어도 판은 돈다 */ }
}
