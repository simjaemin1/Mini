'use strict';
// (@regress 없음 — 러너 밖 · T1578 계측 · 제품 무변) 존 프로세스의 GC 사건을 벽시계 ms 로 적는다: <T1526_EAR>.gc.jsonl { w(시작 벽시계 ms), ms, kind }
const EAR = process.env.T1526_EAR || '';
if (!EAR || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const fs = require('fs');
const { PerformanceObserver, performance } = require('perf_hooks');
try {
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (e.duration < 1) continue;
      try { fs.appendFileSync(EAR + '.gc.jsonl', JSON.stringify({ w: Math.round((performance.timeOrigin + e.startTime) * 10) / 10, ms: Math.round(e.duration * 100) / 100, kind: (e.detail && e.detail.kind) != null ? e.detail.kind : e.kind }) + '\n'); } catch (x) { /* */ }
    }
  }).observe({ entryTypes: ['gc'] });
} catch (e) { /* */ }
