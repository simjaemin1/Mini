'use strict';
// ★[T2011 덧] 날 마감 원자 저장의 DB 쓰기를 프로파일러 없이 존 안에서 행마다 잰다 — 존에 `--require`(T1979_EXTRA_REQ). 제품 파일 무변(메모리 안 글자 표지).
//   villages.js 표지(T1996 dayclose-prof 과 같은 자리): c 행 직렬화 시작 · d 행 끝(메타 시작) · e 메타 끝(DB 쓰기 시작) · f DB 쓰기 끝
//   zone-local-db.js `saveVillagesAndMeta` 안: BEGIN · 행마다(UPDATE · 일지 지움) · 메타 upsert · COMMIT 을 hrtime 으로
//   10 ms 고리 시계 틈(60 ms 넘는 것) — 저장 구간과 겹치는 틈 = 그동안 이벤트 루프가 못 돎(동기)
const fs = require('fs'), Module = require('module'), path = require('path');
const D = process.env.PROBE_DIR; if (!D || !require('worker_threads').isMainThread || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const OUT = path.join(D, 'dcrows'); fs.mkdirSync(OUT, { recursive: true });
const hr = () => Number(process.hrtime.bigint() / 1000n);   // µs
const marks = []; global.__dc = (t) => { marks.push([t, hr()]); };
const saves = []; global.__dcS = (o) => { saves.push(o); };
const REPV = [
  ["  if (!checkpoint) state._t1340C = _t1340Ctx(Date.now());\n  try {\n    for (const v of state.villages)", "  if (!checkpoint) state._t1340C = _t1340Ctx(Date.now());\n  __dc('c'); try {\n    for (const v of state.villages)"],
  ["    const meta = _t728Meta(checkpoint);\n    state.db.saveVillagesAndMeta(rows, state.zoneId, meta, state.world.day | 0);", "    __dc('d'); const meta = _t728Meta(checkpoint);\n    __dc('e'); state.db.saveVillagesAndMeta(rows, state.zoneId, meta, state.world.day | 0); __dc('f'); __dc('mb:' + meta.length + ':' + rows.reduce((s, r) => s + r.econ.length, 0));"],
];
const REPD = [
  ["  if (_djOn) _djPrep();   // ★[T1996] 표가 있을 때만(문장 준비는 트랜잭션 밖)\n  db.exec('BEGIN IMMEDIATE');\n  try {\n    for (const r of rows) { stmtUpdateVillageState.run(r.econ, r.pop | 0, r.day | 0, r.id); if (_djOn) _djDel.run(r.id | 0); }   // ★[T1996] 그 행의 일지도 같은 트랜잭션에서\n    if (metaJson != null) stmtUpsertWorldMeta.run(zone, metaJson, day | 0, Date.now());\n    db.exec('COMMIT');",
   "  const _h = () => Number(process.hrtime.bigint() / 1000n), _S = { n: rows.length, at: _h(), row: [], meta: 0, metaB: metaJson ? metaJson.length : 0 }; if (_djOn) _djPrep();\n  let _t = _h(); db.exec('BEGIN IMMEDIATE'); _S.begin = _h() - _t;\n  try {\n    for (const r of rows) { _t = _h(); stmtUpdateVillageState.run(r.econ, r.pop | 0, r.day | 0, r.id); const _u = _h(); if (_djOn) _djDel.run(r.id | 0); _S.row.push([r.id, r.econ.length, _u - _t, _h() - _u]); }\n    _t = _h(); if (metaJson != null) stmtUpsertWorldMeta.run(zone, metaJson, day | 0, Date.now()); _S.meta = _h() - _t;\n    _t = _h(); db.exec('COMMIT'); _S.commit = _h() - _t; _S.end = _h(); if (global.__dcS) global.__dcS(_S);"],
];
const prev = Module._extensions['.js'];
Module._extensions['.js'] = function (m, f) {
  const isV = /[\\/]server[\\/]villages\.js$/.test(f), isD = /[\\/]server[\\/]zone-local-db\.js$/.test(f);
  if (!isV && !isD) return prev(m, f);
  const REP = isV ? REPV : REPD, _c = m._compile;
  m._compile = function (src, fn) {
    let bad = null; for (const [a, b] of REP) { const n = src.split(a).length - 1; if (n !== 1) { bad = 'rep n=' + n + ' ' + a.slice(0, 60); break; } src = src.replace(a, b); }
    fs.writeFileSync(path.join(OUT, (isV ? 'v-' : 'd-') + (bad ? 'err.txt' : 'rep-ok.txt')), bad || String(REP.length));
    return _c.call(this, src, fn);
  };
  return prev(m, f);
};
const gaps = []; let last = hr();
setInterval(() => { const n = hr(); if (n - last > 60000) gaps.push([last, n]); last = n; }, 10).unref();
const dump = () => { try { fs.writeFileSync(path.join(OUT, 'dc.json'), JSON.stringify({ marks, saves, gaps })); } catch (e) {} };
setInterval(dump, 2000).unref(); process.on('exit', dump);
