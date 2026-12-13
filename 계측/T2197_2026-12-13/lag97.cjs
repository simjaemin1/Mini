// (@regress 없음 · T2197 · 값 무변) 존 이벤트 루프 막힘 자 — 10 ms 타이머가 늦은 만큼(50 ms 넘으면 막힘 한 번) + monitorEventLoopDelay. T2197_LAG=<jsonl> 일 때만.
'use strict';
const fs = require('fs'); const OUT = process.env.T2197_LAG; if (!OUT) return;
const { performance, monitorEventLoopDelay } = require('perf_hooks');
const h = monitorEventLoopDelay({ resolution: 10 }); h.enable();
let last = performance.now(), n50 = 0, n100 = 0, n500 = 0, maxG = 0, gaps = []; const t0 = Date.now();
setInterval(() => { const now = performance.now(), g = now - last - 10; last = now; if (g > 50) { n50++; if (g > 100) n100++; if (g > 500) n500++; if (gaps.length < 20000) gaps.push(Math.round(g)); } if (g > maxG) maxG = g; }, 10).unref();
setInterval(() => {
  fs.appendFileSync(OUT, JSON.stringify({ pid: process.pid, main: !process.send && !require('worker_threads').threadId, argv: (process.argv[1] || '').split('/').pop(), s: Math.round((Date.now() - t0) / 1000), n50, n100, n500, maxG: Math.round(maxG), p50: +(h.percentile(50) / 1e6).toFixed(2), p99: +(h.percentile(99) / 1e6).toFixed(2), mean: +(h.mean / 1e6).toFixed(2), rss: Math.round(process.memoryUsage().rss / 1e6) }) + '\n');
}, 60000).unref();
