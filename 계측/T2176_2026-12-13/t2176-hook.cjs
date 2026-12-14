// T2176 계측(제품 0): 원자 저장(saveVillagesAndMeta) DB 쓰기를 BEGIN · 마을 행 · 메타 · COMMIT 으로 가르고, WAL 크기 · 체크포인트 일꾼 · 더러운 쪽을 한 줄씩
// 메모리 안 글자 바꿈만(zone-local-db.js) · T2176_SHM=1 이면 존 DB 를 /dev/shm 으로 옮기고 심링크
const fs = require('fs'), path = require('path'), Module = require('module');
const zarg = process.argv.find((a) => /server[\/\\]zone\.js$/.test(a));
if (zarg) {
  const ROOT = path.resolve(path.dirname(zarg), '..');
  const OUT = '/root/t2103/cur/t2176.jsonl';
  const W = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
  if (process.env.T2176_SHM === '1') {
    const D = '/dev/shm/t2176'; fs.mkdirSync(D, { recursive: true });
    for (const s of ['', '-wal', '-shm']) { const p = path.join(ROOT, 'world-hanbando.db' + s), q = path.join(D, 'world-hanbando.db' + s);
      try { fs.rmSync(q, { force: true }); if (fs.existsSync(p) && !fs.lstatSync(p).isSymbolicLink()) { fs.copyFileSync(p, q); fs.unlinkSync(p); fs.symlinkSync(q, p); } } catch (e) { W({ shmErr: e.message }); } }
    W({ shm: D });
  }
  const mem = () => { try { const t = fs.readFileSync('/proc/meminfo', 'utf8'); const g = (k) => +((t.match(new RegExp('^' + k + ':\\s+(\\d+)', 'm')) || [])[1] || 0); return [g('Dirty') >> 10, g('Writeback') >> 10]; } catch (e) { return null; } };
  const wio = () => { try { const t = fs.readFileSync('/proc/self/io', 'utf8'); return [+(t.match(/^read_bytes:\s+(\d+)/m) || [])[1], +(t.match(/^write_bytes:\s+(\d+)/m) || [])[1]]; } catch (e) { return [0, 0]; } };
  const wsz = (p) => { try { return fs.statSync(p + '-wal').size; } catch (e) { return -1; } };
  const now = () => Number(process.hrtime.bigint()) / 1e6;
  global.__t2176 = { W, mem, wio, wsz, now, ck: [] };
  const A1 = "  db.exec('BEGIN IMMEDIATE');\n  try {\n    for (const r of rows) { stmtUpdateVillageState.run(r.econ, r.pop | 0, r.day | 0, r.id); if (_djOn) _djDel.run(r.id | 0); }";
  const B1 = "  const _H = global.__t2176, _o = { at: Date.now(), n: rows.length, bytes: 0, metaB: metaJson ? metaJson.length : 0, walB: _H.wsz(DB_PATH), memB: _H.mem(), io0: _H.wio(), ckBusy: _wal.busy, pend: (_walHead() || {}), rowMs: 0, rowMax: 0, caller: (new Error().stack.split('\\n')[2] || '').trim().slice(0, 120) }; let _t = _H.now(); const _T0 = _t;\n  db.exec('BEGIN IMMEDIATE');\n  _o.beginMs = _H.now() - _t;\n  try {\n    for (const r of rows) { const _r = _H.now(); stmtUpdateVillageState.run(r.econ, r.pop | 0, r.day | 0, r.id); const _d = _H.now() - _r; _o.rowMs += _d; if (_d > _o.rowMax) _o.rowMax = _d; _o.bytes += (r.econ ? r.econ.length : 0); if (_djOn) _djDel.run(r.id | 0); }";
  const A2 = "    if (metaJson != null) stmtUpsertWorldMeta.run(zone, metaJson, day | 0, Date.now());\n    db.exec('COMMIT');\n  } catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} throw e; }\n  if (_pd) for (const r of rows) _pdDone(r.id | 0);\n}";
  const B2 = "    _t = _H.now(); if (metaJson != null) stmtUpsertWorldMeta.run(zone, metaJson, day | 0, Date.now()); _o.metaMs = _H.now() - _t;\n    _t = _H.now(); db.exec('COMMIT'); _o.commitMs = _H.now() - _t;\n  } catch (e) { try { db.exec('ROLLBACK'); } catch (x) {} throw e; }\n  if (_pd) for (const r of rows) _pdDone(r.id | 0);\n  _o.totMs = _H.now() - _T0; _o.walA = _H.wsz(DB_PATH); _o.memA = _H.mem(); { const _i = _H.wio(); _o.io = _i[1] - _o.io0[1]; _o.ioR = _i[0] - _o.io0[0]; } _o.pendA = (_walHead() || {}); _H.W(Object.assign({ save: 1 }, _o));\n}";
  const A3 = "w.on('message', (m) => { _wal.busy = false;";
  const B3 = "w.on('message', (m) => { global.__t2176 && global.__t2176.W({ ck: 1, at: Date.now(), ms: +m.ms.toFixed(1), r: m.r, err: m.err, walB: global.__t2176.wsz(DB_PATH), mem: global.__t2176.mem() }); _wal.busy = false;";
  const A4 = "  _wal.busy = true; _wal.req++; _wal.frames += pend;";
  const B4 = "  _wal.busy = true; _wal.req++; _wal.frames += pend; global.__t2176 && global.__t2176.W({ ckReq: 1, at: Date.now(), pend, walB: global.__t2176.wsz(DB_PATH) });";
  const orig = Module.prototype._compile;
  Module.prototype._compile = function (src, file) {
    if (/server[\/\\]zone-local-db\.js$/.test(file)) {
      const hit = [A1, A2, A3, A4].map((a) => src.split(a).length - 1);
      src = src.split(A1).join(B1).split(A2).join(B2).split(A3).join(B3).split(A4).join(B4);
      W({ hooked: file, hit, pid: process.pid });
      const _r = orig.call(this, src, file);
      setImmediate(() => { try { const db = this.exports && this.exports.__db; } catch (e) {} });
      return _r;
    }
    return orig.call(this, src, file);
  };
  // PRAGMA 한 줄(부팅 뒤) — zone-local-db 가 db 를 내보내지 않으면 새 연결로 읽기만
  setTimeout(() => { try { const { DatabaseSync } = require('node:sqlite'); const p = path.join(ROOT, 'world-hanbando.db'); const d = new DatabaseSync(p, { readOnly: true });
    const g = (q) => { try { return Object.values(d.prepare(q).get() || {})[0]; } catch (e) { return 'err'; } };
    W({ pragma: 1, journal_mode: g('PRAGMA journal_mode'), synchronous_newconn: g('PRAGMA synchronous'), page_size: g('PRAGMA page_size'), cache_size: g('PRAGMA cache_size'), page_count: g('PRAGMA page_count'), freelist: g('PRAGMA freelist_count'), wal_autockpt_newconn: g('PRAGMA wal_autocheckpoint'), real: fs.realpathSync(p), fsType: (() => { try { return require('child_process').execSync('stat -f -c %T ' + JSON.stringify(fs.realpathSync(p))).toString().trim(); } catch (e) { return '?'; } })() }); d.close(); } catch (e) { W({ pragmaErr: e.message }); } }, 60000).unref();
}
