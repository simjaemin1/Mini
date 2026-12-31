// [T2480] 존 관찰기 하나 더(제품 글자 0 · zone77.js 다음에 -r) — 첫 손님부터 T80_SEC 초 동안 V8 CPU 프로필(1 ms) + 틱 머리 · 끝 시각 + 가비지 정리
//   왜 프로필: 긴 틈의 범인은 틱 본문 · 다른 타이머 · 소켓 답 어디나 있을 수 있다. 표본의 시각이 단조 시계라 틱 시각과 그대로 맞댄다. T80_PROF=0 이면 프로필 없이 시각 · 정리만(앞뒤 견줌 판).
'use strict';
const path = require('path'), M = require('module'), fs = require('fs'), ZF = path.join(__dirname, '..', '..', 'server', 'zone.js');
if (process.argv[1] && path.resolve(process.argv[1]) === ZF) {
  const OUT = process.env.T80_OUT, SEC = +(process.env.T80_SEC || 175), PROF = process.env.T80_PROF !== '0', T = [], G = [], X = [], us = () => Number(process.hrtime.bigint() / 1000n);
  let S = null, t0 = 0, done = false;
  const { PerformanceObserver, performance } = require('perf_hooks'), off = us() - performance.now() * 1000;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) G.push([Math.round(off + e.startTime * 1000), +e.duration.toFixed(2), e.detail && e.detail.kind]); }).observe({ entryTypes: ['gc'] });
  global.__t80b = (h) => { if (t0 && !done) T.push([h[0] * 1e6 + Math.floor(h[1] / 1e3), 0]); };
  global.__t80s = (a) => { if (t0 && !done) X.push(a); };
  global.__t80e = () => { if (T.length && !done) T[T.length - 1][1] = us(); };
  global.__t80go = () => { if (t0) return; t0 = us(); const c0 = process.cpuUsage();
    if (PROF) { const I = require('inspector'); S = new I.Session(); S.connect(); S.post('Profiler.enable'); S.post('Profiler.setSamplingInterval', { interval: +(process.env.T80_US || 1000) }); S.post('Profiler.start'); }
    setTimeout(() => { done = true; const c = process.cpuUsage(c0); fs.writeFileSync(OUT + '/tick80.json', JSON.stringify({ t0, t1: us(), cpu: (c.user + c.system) / 1000, T, G, X })); if (S) S.post('Profiler.stop', (e, r) => { if (e) return console.error(e); fs.writeFileSync(OUT + '/prof.json', JSON.stringify(r.profile)); console.log('@@prof'); }); }, SEC * 1000); };
  const rep = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('T80 자리 ' + a); return s.replace(a, () => b); };
  const c0 = M.prototype._compile; M.prototype._compile = function (s, f) {
    if (f === ZF) { s = rep(s, 'const _tickHr0 = process.hrtime();', 'const _tickHr0 = process.hrtime(); __t80b(_tickHr0);'); s = rep(s, '_t2477Idle(_tickHr0);', '__t80e(); _t2477Idle(_tickHr0);');
      //   공간 색인: 틱마다 [걸린 ms, 건물 훑기 건넘 · 훑음 · 통째로 · 몸 통째로 셈(쌓임), 켜진 청크 건물 수, 건물 쓰기 판]
      s += `\n;{ const r0 = rebuildSpatialIndex; rebuildSpatialIndex = function (n) { const h = process.hrtime(); const r = r0(n), e = process.hrtime(h); __t80s([+(e[0] * 1e3 + e[1] / 1e6).toFixed(2), AW.st.bskip, AW.st.bfull, _spInc.rebuilt.bld, _spInc.rebuilt.pl, _spInc.bld.length, _CK.bver(), activeChunkKeys.size]); return r; }; }`;
      s += `\n;{ const iv = setInterval(() => { for (const p of players.values()) if (p && !p.isNpc && p.ws) { clearInterval(iv); __t80go(); return; } }, 200); }`; }
    return c0.call(this, s, f); };
}
