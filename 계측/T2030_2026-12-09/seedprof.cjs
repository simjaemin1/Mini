// T2030 덧 — 존 부팅의 "마을 시딩 시작" ~ "마을 시딩 완료" 사이만 CPU 프로파일(inspector · 1ms 표본) → /tmp/t2030/seed-<pid>.cpuprofile
const fs = require('fs'), inspector = require('inspector'), { performance } = require('perf_hooks');
const OUT = process.env.T2030_PROF_DIR || '/tmp/t2030'; fs.mkdirSync(OUT, { recursive: true });
const S = new inspector.Session(); S.connect();
let on = false, t0 = 0;
const f0 = console.log.bind(console);
console.log = (...a) => {
  const s = a.map(String).join(' ');
  if (!on && /마을 시딩 시작/.test(s)) { S.post('Profiler.enable'); S.post('Profiler.setSamplingInterval', { interval: 500 }); S.post('Profiler.start'); S.post('Profiler.startPreciseCoverage', { callCount: true, detailed: false }); on = true; t0 = performance.now(); }
  f0(...a);
  if (on && /마을 시딩 완료/.test(s)) { on = false; const ms = performance.now() - t0; S.post('Profiler.takePreciseCoverage', (ce, cr) => { try { fs.writeFileSync(`${OUT}/seed-${process.pid}.cov.json`, JSON.stringify((cr.result || []).filter((x) => /\/(server|sim)\//.test(x.url)).map((x) => ({ url: x.url, f: x.functions.filter((g) => g.ranges[0].count > 0).map((g) => [g.functionName, g.ranges[0].startOffset, g.ranges[0].count]) })))); } catch (x) {} S.post('Profiler.stopPreciseCoverage'); }); S.post('Profiler.stop', (e, r) => { try { fs.writeFileSync(`${OUT}/seed-${process.pid}.cpuprofile`, JSON.stringify(r.profile)); fs.writeFileSync(`${OUT}/seed-${process.pid}.ms`, String(ms)); } catch (x) {} }); }
};
