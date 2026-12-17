'use strict';
// (@regress 없음 — 러너 밖 · T2104 관찰기 · 제품 무변) 존 프리로드: 이벤트 루프 막힘(단조 시계) · econ 날 · 공식 날 · epoch · 길 위 캐러밴을 줄로 남긴다.
//   줄: `T2104O b {rt, ms}` = 100ms 박자가 1초 넘게 늦은 막힘(ms = 단조 시계 틈) · `T2104O s {rt, w, econ, f, ep, cv}` = 1초마다(rt = 실제 벽시계 · w = 프로세스 벽시계)
const { performance } = require('perf_hooks');
const RT = () => performance.timeOrigin + performance.now();
let last = performance.now();
const b = setInterval(() => { const n = performance.now(), g = n - last; last = n; if (g > 1100) console.log('T2104O b ' + JSON.stringify({ rt: Math.round(RT()), ms: Math.round(g) })); }, 100);
b.unref && b.unref();
let lastEcon = null;
const s = setInterval(() => {
  let V = null, Z = null; for (const k of Object.keys(require.cache)) { if (/[\\/]server[\\/]villages\.js$/.test(k)) V = require.cache[k].exports; if (/[\\/]server[\\/]zone-config\.js$/.test(k)) Z = require.cache[k].exports; }
  if (!V || !Z || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  const W = Z.WORLD, w = Date.now(), cv = Array.isArray(st.world.caravans) ? st.world.caravans.length : null;
  const econ = st.world.day | 0;
  console.log('T2104O s ' + JSON.stringify({ rt: Math.round(RT()), w, econ, f: Math.floor((w - (W.worldEpoch || 0)) / W.dayLengthMs), ep: W.worldEpoch || 0, cv }));
  lastEcon = econ;
}, 1000);
s.unref && s.unref();
