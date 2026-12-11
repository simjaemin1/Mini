// T2040 덧 — 존 부팅을 실릴 때부터 T2040_PROF_MS 동안 CPU 프로파일(표본 1 ms) → /tmp/t2040/boot-<pid>.cpuprofile
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), inspector = require('inspector');
const OUT = process.env.T2040_PROF_DIR || '/tmp/t2040'; fs.mkdirSync(OUT, { recursive: true });
const S = new inspector.Session(); S.connect();
S.post('Profiler.enable'); S.post('Profiler.setSamplingInterval', { interval: 1000 }); S.post('Profiler.start');
setTimeout(() => S.post('Profiler.stop', (e, r) => { try { fs.writeFileSync(`${OUT}/boot-${process.pid}.cpuprofile`, JSON.stringify(r.profile)); } catch (x) {} }), +(process.env.T2040_PROF_MS || 20000)).unref();
