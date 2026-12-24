#!/usr/bin/env node
// T2366 — farprobe 의 바위 찾기 조각에서 쓰레기 치우기(GC) 몫을 뺀 가장 긴 조각. node gcprobe.js <db> <날> <마을> <dx,dy>
'use strict';
const path = require('path'), fs = require('fs'), { PerformanceObserver, performance } = require('perf_hooks'), GC = [], SL = [];
new PerformanceObserver((l) => { for (const e of l.getEntries()) GC.push([e.startTime, e.duration]); }).observe({ entryTypes: ['gc'] });
globalThis.__t2366Slice = (f) => { const t = performance.now(), r = f(); SL.push([t, performance.now() - t]); return r; };
const exit = process.exit, F = path.join(__dirname, 'farprobe.js');
process.exit = () => {}; setTimeout(() => { const net = SL.map(([t, d]) => d - GC.filter((g) => g[0] >= t && g[0] < t + d).reduce((a, g) => a + g[1], 0)); fs.writeSync(1, `가장 긴 조각 ${Math.max(...SL.map((s) => s[1])).toFixed(1)} · GC 뺌 ${Math.max(...net).toFixed(1)} ms · ${process.argv.slice(3).join(' ')}\n`); exit(0); }, 25000);
const M = require('module'), src = fs.readFileSync(F, 'utf8').replace(/^#!.*/, '').replace('H._t2262Tick(2)', '(kind === "rock" ? globalThis.__t2366Slice(() => H._t2262Tick(2)) : H._t2262Tick(2))');
const m = new M(F, null); m.filename = F; m.paths = M._nodeModulePaths(__dirname); m._compile(src, F);
