'use strict';
// ★[T1996 덧] 날 마감 원자 저장 한 번의 구간 표 + 그 앞 틈의 정체 — 존에 `--require` 로 싣는다(T1979_EXTRA_REQ).
//   ① villages.js 메모리 안 글자에 시각 표지(제품 파일 무변) · ② 날이 바뀌면 그 프로세스 안 CPU 프로파일(1 ms) 시작 → 저장 뒤 8초에 끝
//   ③ 10 ms 고리 시계(틈 hrtime) — 프로파일 시각(µs · 단조)과 같은 시계인지 함께 적는다
const fs = require('fs'), Module = require('module'), path = require('path');
const D = process.env.PROBE_DIR; if (!D || !require('worker_threads').isMainThread || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const OUT = path.join(D, 'dcprof');
fs.mkdirSync(OUT, { recursive: true });
const hr = () => Number(process.hrtime.bigint() / 1000n);   // µs
const marks = []; global.__dc = (t) => { marks.push([t, hr()]); };
const REP = [
  ["  try { if (state.warLive && state.warLive.snapshotRuntime) state.warLive.snapshotRuntime(); }", "  __dc('a'); try { if (state.warLive && state.warLive.snapshotRuntime) state.warLive.snapshotRuntime(); }"],
  ["  const saved = _warSnapAtomicSave(); _warSnapSavePending = false; if (T1903_SNAP_CHEAP && saved) _t1903Absorb(); return saved;", "  __dc('b'); const saved = _warSnapAtomicSave(); _warSnapSavePending = false; __dc('h'); if (T1903_SNAP_CHEAP && saved) _t1903Absorb(); __dc('i'); return saved;"],
  ["  if (!checkpoint) state._t1340C = _t1340Ctx(Date.now());\n  try {\n    for (const v of state.villages)", "  if (!checkpoint) state._t1340C = _t1340Ctx(Date.now());\n  __dc('c'); try {\n    for (const v of state.villages)"],
  ["    const meta = _t728Meta(checkpoint);\n    state.db.saveVillagesAndMeta(rows, state.zoneId, meta, state.world.day | 0);", "    __dc('d'); const meta = _t728Meta(checkpoint);\n    __dc('e'); state.db.saveVillagesAndMeta(rows, state.zoneId, meta, state.world.day | 0); __dc('f'); __dc('mb:' + meta.length + ':' + rows.reduce((s, r) => s + r.econ.length, 0));"],
];
const prev = Module._extensions['.js'];
Module._extensions['.js'] = function (m, f) {
  if (!/[\\/]server[\\/]villages\.js$/.test(f)) return prev(m, f);
  const _c = m._compile;
  m._compile = function (src, fn) {
    let bad = null; for (const [a, b] of REP) { const n = src.split(a).length - 1; if (n !== 1) { bad = 'rep n=' + n + ' ' + a.slice(0, 60); break; } src = src.replace(a, b); }
    fs.writeFileSync(path.join(OUT, bad ? 'err.txt' : 'rep-ok.txt'), bad || String(REP.length));
    return _c.call(this, src, fn);
  };
  return prev(m, f);
};
// 고리 시계
const gaps = []; let last = hr();
setInterval(() => { const n = hr(); if (n - last > 60000) gaps.push([last, n]); last = n; }, 10).unref();
// 날 바뀜 → 프로파일
const insp = require('inspector'); let S = null, day0 = null, prof = false, saveAt = null, done = false;
const poll = setInterval(() => {
  if (done) return;
  let V = null; for (const k of Object.keys(require.cache)) if (/[\\/]server[\\/]villages\.js$/.test(k)) { V = require.cache[k].exports; break; }
  if (!V || !V.__t1440) return; const W = V.__t1440.state().world; if (!W) return;
  if (day0 == null) { day0 = W.day; return; }
  if (!prof && W.day !== day0) {
    prof = true; S = new insp.Session(); S.connect();
    S.post('Profiler.enable', () => S.post('Profiler.setSamplingInterval', { interval: 1000 }, () => S.post('Profiler.start', () => { marks.push(['prof0', hr()]); })));
    return;
  }
  if (prof && saveAt == null && marks.some((m) => m[0] === 'f')) saveAt = Date.now();
  if (prof && saveAt != null && Date.now() - saveAt > 8000) {
    done = true;
    S.post('Profiler.stop', (e, r) => {
      try { fs.writeFileSync(path.join(OUT, 'dc.cpuprofile'), JSON.stringify(r.profile)); } catch (x) {}
      fs.writeFileSync(path.join(OUT, 'dc.json'), JSON.stringify({ day0, marks, gaps }));
    });
  }
}, 200);
poll.unref();
