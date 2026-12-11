// T2019 덧 — 존 표준 출력 줄마다 프로세스 시작부터 초(줄을 낸 그 순간 · 파이프 묶음과 무관)
const { performance } = require('perf_hooks');
for (const k of ['log', 'warn', 'error', 'info']) { const f = console[k].bind(console); console[k] = (...a) => f('@' + (performance.now() / 1000).toFixed(3), ...a); }
