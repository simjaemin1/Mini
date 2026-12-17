#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2031) 같은 바이트 날 마감 쓰기를 OS 페이지 캐시에서 DB · WAL 을 내쫓은 뒤(posix_fadvise DONTNEED — python 으로) 와 따뜻할 때 견준다.
// 쓰는 법: node 계측/T2031_2026-12-09/evict-write.js <날 마감 저장 뒤 DB> [팔 …]   팔: warm · cold · cold-trunc(WAL 을 TRUNCATE 체크포인트로 0 으로 줄인 뒤 차가움) · cold-limit(journal_size_limit 0) · cold-warm(내쫓은 뒤 DB · WAL 을 차례로 한 번 읽음) · cold-mmap(mmap_size 256 MB) · cold-cache(cache_size 256 MB)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');
const [A, ...arms0] = process.argv.slice(2); const arms = arms0.length ? arms0 : ['warm', 'cold', 'cold-trunc'];
const src = new DatabaseSync(A, { readOnly: true });
const rows = src.prepare('SELECT id, econ_state, population, day FROM villages ORDER BY id').all().map((r) => Object.assign({}, r));
const meta = src.prepare('SELECT zone, data, day FROM world_meta').all().map((r) => Object.assign({}, r)); src.close();
const h = () => Number(process.hrtime.bigint()) / 1e6;
const evict = (f) => execFileSync('python3', ['-I', '-c', 'import os,sys\nfor p in sys.argv[1:]:\n  if os.path.exists(p):\n    fd=os.open(p,os.O_RDONLY); os.fsync(fd); os.posix_fadvise(fd,0,0,os.POSIX_FADV_DONTNEED); os.close(fd)', f, f + '-wal', f + '-shm']);
for (const arm of arms) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 't2031ew-')), db = path.join(tmp, 'w.db');
  for (const s of ['', '-wal', '-shm']) if (fs.existsSync(A + s)) fs.copyFileSync(A + s, db + s);
  const d = new DatabaseSync(db); d.exec('PRAGMA busy_timeout = 5000'); d.exec('PRAGMA journal_mode = WAL'); d.exec('PRAGMA synchronous = NORMAL'); d.exec('PRAGMA wal_autocheckpoint = 0');
  if (arm === 'cold-trunc') d.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  if (arm === 'cold-limit') { d.exec('PRAGMA journal_size_limit = 0'); d.exec('PRAGMA wal_checkpoint(TRUNCATE)'); }
  if (arm !== 'warm') evict(db);
  let pre = null; if (arm === 'cold-warm') { const tp = h(); for (const s of ['', '-wal']) if (fs.existsSync(db + s)) { const fd = fs.openSync(db + s, 'r'), B = Buffer.alloc(1 << 20); while (fs.readSync(fd, B, 0, B.length, null) > 0); fs.closeSync(fd); } pre = h() - tp; }
  if (arm === 'cold-mmap') d.exec('PRAGMA mmap_size = 268435456');
  if (arm === 'cold-cache') d.exec('PRAGMA cache_size = -262144');
  const walMB = fs.existsSync(db + '-wal') ? fs.statSync(db + '-wal').size / 1e6 : 0;
  const up = d.prepare('UPDATE villages SET econ_state = ?, population = ?, day = ? WHERE id = ?');
  const um = d.prepare('INSERT INTO world_meta (zone, data, day, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(zone) DO UPDATE SET data = excluded.data, day = excluded.day, updated_at = excluded.updated_at');
  const t0 = h(); d.exec('BEGIN IMMEDIATE'); for (const r of rows) up.run(r.econ_state, r.population | 0, r.day | 0, r.id); const t1 = h();
  for (const m of meta) um.run(m.zone, m.data, m.day | 0, Date.now()); const t2 = h(); d.exec('COMMIT'); const t3 = h();
  console.log(`${arm.padEnd(10)} WAL 앞 ${walMB.toFixed(1)} MB ·${pre != null ? ` 미리 읽기 ${pre.toFixed(0)} ms ·` : ''} 행 UPDATE ${(t1 - t0).toFixed(0)} · 메타 ${(t2 - t1).toFixed(0)} · COMMIT ${(t3 - t2).toFixed(0)} · 합 ${(t3 - t0).toFixed(0)} ms`);
  d.close(); fs.rmSync(tmp, { recursive: true, force: true });
}
