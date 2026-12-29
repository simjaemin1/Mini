'use strict';
// T2450 흉내 프리로드 — 틱 안 선계산 자리에 "이 틱 몫이 안 남은" 판을 일부러 만든다(`TB.out(…, 'route')` 가 처음 STARVE_N 번 뒤로 늘 참).
//   쓰는 법: NODE_OPTIONS="--require <이 파일>" node scripts/test-slot-keep.js   (옛 하네스 ③ 빨강 · 고친 하네스 초록)
const M = require('module'), ol = M._load;
M._load = function (r, ...a) { const x = ol.call(this, r, ...a); if (/tick-budget$/.test(r) && !x.__t2450) { const o = x.out; x.__t2450 = 1; x.out = (own, name) => (name === 'route' ? (o(own, name), true) : o(own, name)); } return x; };
//   + 하네스 프로세스에서는 무효화 뒤 캐시를 다시 묻는 요청(`/routedbg` 만)을 4초 늦춘다 = 두 요청 틈에 빠른 날(3초)이 지나 캐러밴이 새 쌍을 판 꼴(옛 ① 빨강).
if (/test-slot-keep\.js$/.test(process.argv[1] || '') && global.fetch) { const f = global.fetch; global.fetch = async (u, ...a) => { if (/\/routedbg$/.test(String(u))) await new Promise((r) => setTimeout(r, 4000)); return f(u, ...a); }; }
