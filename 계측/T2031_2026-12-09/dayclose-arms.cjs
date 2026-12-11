'use strict';
// ★[T2031] (T2011 dayclose-rows.cjs + 연결 PRAGMA · WAL 크기 · 체크포인트 일꾼 상태 · 팔 PRAGMA) 날 마감 원자 저장의 DB 쓰기를 프로파일러 없이 존 안에서 행마다 잰다
//   팔: T2031_P_CACHE=<cache_size 값(음수 = KiB)> · T2031_P_MMAP=<mmap_size 바이트> — 존 연결을 연 바로 뒤 PRAGMA 로만(제품 파일 무변) — 존에 `--require`(T1979_EXTRA_REQ). 제품 파일 무변(메모리 안 글자 표지).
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
   "  const _h = () => Number(process.hrtime.bigint() / 1000n), _S = { n: rows.length, at: _h(), row: [], meta: 0, metaB: metaJson ? metaJson.length : 0 }; try { const _fs = require('fs'), _P = {}; for (const k of ['cache_size', 'journal_mode', 'synchronous', 'wal_autocheckpoint', 'mmap_size', 'page_size', 'page_count', 'freelist_count']) _P[k] = Object.values(db.prepare('PRAGMA ' + k).get())[0]; _S.pr = _P; _S.wal0 = _fs.existsSync(DB_PATH + '-wal') ? _fs.statSync(DB_PATH + '-wal').size : 0; _S.ck0 = global.__dcWal ? global.__dcWal() : null; } catch (e) { _S.prErr = e.message; } if (_djOn) _djPrep();\n  let _t = _h(); db.exec('BEGIN IMMEDIATE'); _S.begin = _h() - _t;\n  try {\n    for (const r of rows) { _t = _h(); stmtUpdateVillageState.run(r.econ, r.pop | 0, r.day | 0, r.id); const _u = _h(); if (_djOn) _djDel.run(r.id | 0); _S.row.push([r.id, r.econ.length, _u - _t, _h() - _u]); }\n    _t = _h(); if (metaJson != null) stmtUpsertWorldMeta.run(zone, metaJson, day | 0, Date.now()); _S.meta = _h() - _t;\n    _t = _h(); db.exec('COMMIT'); _S.commit = _h() - _t; _S.end = _h(); if (process.env.T2031_REPEAT === '1' && !global.__dcRep) { global.__dcRep = 1; try { const _rw = (cn, tag) => { const u = cn.prepare('UPDATE villages SET econ_state = ?, population = ?, day = ? WHERE id = ?'), m = cn.prepare('INSERT INTO world_meta (zone, data, day, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(zone) DO UPDATE SET data = excluded.data, day = excluded.day, updated_at = excluded.updated_at'); const t0 = _h(); cn.exec('BEGIN IMMEDIATE'); for (const r of rows) u.run(r.econ, r.pop | 0, r.day | 0, r.id); const t1 = _h(); if (metaJson != null) m.run(zone, metaJson, day | 0, Date.now()); const t2 = _h(); cn.exec('ROLLBACK'); const t3 = _h(); return { tag, rows: t1 - t0, meta: t2 - t1, rb: t3 - t2 }; }; _S.rep = []; _S.rep.push(_rw(db, 'same-1')); db.exec('PRAGMA cache_size = -65536'); _S.rep.push(_rw(db, 'cache64')); _S.rep.push(_rw(db, 'cache64-2')); db.exec('PRAGMA cache_size = ' + (_S.pr ? _S.pr.cache_size : -2000)); _S.rep.push(_rw(db, 'same-2')); const { DatabaseSync: _DS } = require('node:sqlite'); const c2 = new _DS(DB_PATH); c2.exec('PRAGMA busy_timeout = 5000'); c2.exec('PRAGMA synchronous = NORMAL'); _S.rep.push(_rw(c2, 'fresh-conn')); c2.close(); const _j = rows.map((r) => ({ econ: String(r.econ).split('').join(''), pop: r.pop, day: r.day, id: r.id })); const _t = _h(); const _rows0 = rows; rows = _j; _S.rep.push(Object.assign(_rw(db, 'copied-str'), { copy: _h() - _t })); rows = _rows0; } catch (e) { _S.repErr = String(e && e.message || e); } } try { const _fs = require('fs'); _S.wal1 = _fs.existsSync(DB_PATH + '-wal') ? _fs.statSync(DB_PATH + '-wal').size : 0; _S.ck1 = global.__dcWal ? global.__dcWal() : null; } catch (e) {} if (global.__dcS) global.__dcS(_S);"],
  ["db.exec('PRAGMA busy_timeout = 5000');\ntry {\n  db.exec('PRAGMA journal_mode = WAL');", "db.exec('PRAGMA busy_timeout = 5000');\nif (process.env.T2031_P_CACHE) db.exec('PRAGMA cache_size = ' + (+process.env.T2031_P_CACHE)); if (process.env.T2031_P_MMAP) db.exec('PRAGMA mmap_size = ' + (+process.env.T2031_P_MMAP));\nglobal.__dcWal = () => (typeof _wal !== 'undefined' ? { on: _wal.on, busy: _wal.busy, req: _wal.req, done: _wal.done, maxPend: _wal.maxPend, head: _walHead() } : null);\ntry {\n  db.exec('PRAGMA journal_mode = WAL');"],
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
