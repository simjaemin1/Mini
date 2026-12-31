// [T2485 · T2480 zone80 사본 + 표지 M] 존 관찰기 하나 더(제품 글자 0 · zone77.js 다음에 -r) — 첫 손님부터 T80_SEC 초 동안 V8 CPU 프로필(1 ms) + 틱 머리 · 끝 시각 + 가비지 정리
//   왜 프로필: 긴 틈의 범인은 틱 본문 · 다른 타이머 · 소켓 답 어디나 있을 수 있다. 표본의 시각이 단조 시계라 틱 시각과 그대로 맞댄다. T80_PROF=0 이면 프로필 없이 시각 · 정리만(앞뒤 견줌 판).
'use strict';
const path = require('path'), M = require('module'), fs = require('fs'), ZF = path.join(__dirname, '..', '..', 'server', 'zone.js');
if (process.argv[1] && path.resolve(process.argv[1]) === ZF) {
  const OUT = process.env.T80_OUT, SEC = +(process.env.T80_SEC || 175), PROF = process.env.T80_PROF !== '0', T = [], G = [], X = [], Mk = [], J = [], us = () => Number(process.hrtime.bigint() / 1000n);
  let S = null, t0 = 0, done = false;
  const { PerformanceObserver, performance } = require('perf_hooks'), off = us() - performance.now() * 1000;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) G.push([Math.round(off + e.startTime * 1000), +e.duration.toFixed(2), e.detail && e.detail.kind]); }).observe({ entryTypes: ['gc'] });
  global.__t80b = (h) => { if (t0 && !done) { const c = process.cpuUsage(); T.push([h[0] * 1e6 + Math.floor(h[1] / 1e3), 0, c.user + c.system]); } };   // [T2486] 셋째 = 그때까지 쓴 CPU us(멈춤이 존이 일한 것인지 상자가 안 돌려준 것인지)
  global.__t80s = (a) => { if (t0 && !done) X.push(a); };
  global.__t85m = (k, n) => { Mk.push([us(), k, n]); if (process.env.T85_LOG) console.log('@@85', k, n); };   // 표지: conn 받음 · welcome 보냄 · day 창 열림 · 닫힘
  global.__t85j = (n, a) => { if (t0 && !done) { const b = us(); if (b - a > 2000) J.push([a, b - a, n]); } };   // 하루 조각(2 ms 넘은 것)
  global.__t85u = us;
  global.__t80e = () => { if (T.length && !done) T[T.length - 1][1] = us(); };
  global.__t80go = () => { if (t0) return; t0 = us(); const c0 = process.cpuUsage();
    if (PROF) { const I = require('inspector'); S = new I.Session(); S.connect(); S.post('Profiler.enable'); S.post('Profiler.setSamplingInterval', { interval: +(process.env.T80_US || 1000) }); S.post('Profiler.start'); }
    setTimeout(() => { done = true; const c = process.cpuUsage(c0); fs.writeFileSync(OUT + '/tick80.json', JSON.stringify({ t0, t1: us(), cpu: (c.user + c.system) / 1000, T, G, X, M: Mk, J })); if (S) S.post('Profiler.stop', (e, r) => { if (e) return console.error(e); fs.writeFileSync(OUT + '/prof.json', JSON.stringify(r.profile)); console.log('@@prof'); }); }, SEC * 1000); };
  const rep = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('T80 자리 ' + a); return s.replace(a, () => b); };
  const c0 = M.prototype._compile; M.prototype._compile = function (s, f) {
    if (f === ZF) { s = rep(s, 'const _tickHr0 = process.hrtime();', 'const _tickHr0 = process.hrtime(); __t80b(_tickHr0);'); s = rep(s, '_t2477Idle(_tickHr0);', '__t80e(); _t2477Idle(_tickHr0);');
      //   공간 색인: 틱마다 [걸린 ms, 건물 훑기 건넘 · 훑음 · 통째로 · 몸 통째로 셈(쌓임), 켜진 청크 건물 수, 건물 쓰기 판]
      s += `\n;{ const r0 = rebuildSpatialIndex; rebuildSpatialIndex = function (n) { const h = process.hrtime(); const r = r0(n), e = process.hrtime(h); __t80s([+(e[0] * 1e3 + e[1] / 1e6).toFixed(2), AW.st.bskip, AW.st.bfull, _spInc.rebuilt.bld, _spInc.rebuilt.pl, _spInc.bld.length, _CK.bver(), activeChunkKeys.size]); return r; }; }`;
      s = rep(s, "  const C = { ref: `c${++_connSeq}`, stage: 'accepted', at: Date.now() };", "  const C = { ref: `c${++_connSeq}`, stage: 'accepted', at: Date.now() }; __t85m('conn', C.ref);");
      s = rep(s, "  updateActiveChunks();\n\n  // central에 위치 업데이트 (게스트 제외)", "  { const a = __t85u(); updateActiveChunks(); __t85m('chunk', Math.round((__t85u() - a) / 100) / 10); }\n\n  // central에 위치 업데이트 (게스트 제외)");
      s += `\n;{ const h0 = Onboarding.httpStartInfo; Onboarding.httpStartInfo = function () { const a = __t85u(); try { return h0.apply(this, arguments); } finally { __t85m('start', Math.round((__t85u() - a) / 100) / 10); } }; }`;
      s += `\n;{ const w0 = sendWelcome; sendWelcome = function (ws, o) { const a = __t85u(); const r = w0.apply(this, arguments); __t85m('welcome', (ws.__conn && ws.__conn.ref) + ' ' + (o && o.name) + ' ' + Math.round((__t85u() - a) / 1e3)); return r; }; }`;
      s += `\n;{ const iv = setInterval(() => { for (const p of players.values()) if (p && !p.isNpc && p.ws) { clearInterval(iv); setTimeout(__t80go, ${+(process.env.T85_DELAY || 0)} * 1000); return; } }, 200); }`; }
    if (f === ZF.replace('zone.js', 'villages.js')) { s = rep(s, "  state.tickCtx = C;\n  state.tickJobs = J;\n}\nlet _t523Pause", "  state.tickCtx = C;\n  state.tickJobs = J;\n  __t85m('day', T.head ? 'head' : T.tail ? 'tail' : 'vil');\n  if (T.tail) J.push({ n: 't85', f: () => __t85m('day', 'end') });\n  for (const j of J) { const f0 = j.f; j.f = function () { const a = __t85u(); try { return f0.apply(this, arguments); } finally { __t85j(j.s || j.n, a); } }; }\n}\nlet _t523Pause");
      //   [T2486] 덩이 넷의 속: 메타 저장(짓기 · 디스크 · 글자 수) · 틱 꼬리 마을 줄(몇 줄) · 저장 줄 하나 — 날 바뀜 밖도 다 센다
      s += `\n;{ const w = (n, f, x) => function () { const a = __t85u(); try { return f.apply(this, arguments); } finally { const b = __t85u() - a; if (b > 300) __t85m('fn', n + ' ' + (b / 1000).toFixed(1) + (x ? ' ' + x(arguments) : '')); } };
        _t728SaveMeta = w('meta', _t728SaveMeta); _t728Meta = w('meta.build', _t728Meta); _t1034Pack = w('meta.t1034', _t1034Pack); _t1340EconPack = w('meta.t1340', _t1340EconPack); _t742MetaOut = w('meta.t742', _t742MetaOut);
        const f0 = t1005Flush; module.exports.t1005Flush = w('t1005', function () { globalThis.__n5 = _t1005Dirty.size; return f0(); }, () => globalThis.__n5);
        const iv = setInterval(() => { if (!state.db || !state.db.upsertWorldMeta) return; clearInterval(iv); state.db.upsertWorldMeta = w('meta.disk', state.db.upsertWorldMeta, (A) => A[1].length); state.db.updateVillageState = w('row.disk', state.db.updateVillageState, (A) => A[1].length); }, 50); }`; }
    return c0.call(this, s, f); };
}
