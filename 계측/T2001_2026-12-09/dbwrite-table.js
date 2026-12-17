#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2001 덧 · 제품 무변) 날 마감 원자 저장의 DB 쓰기(saveVillagesAndMeta)가 무엇에 쓰이나 — 같은 바이트를 같은 문장으로 다시 써서 잰다.
//   ① 쓰는 행 수 · 바이트(행 · 메타) ② 그 DB 의 PRAGMA synchronous · journal_mode · wal_autocheckpoint · page_size
//   ③ 트랜잭션 구간: 행 UPDATE 고리 · 메타 upsert · COMMIT — 파일 DB(WAL · NORMAL = 존과 같음) ↔ 파일 DB FULL(커밋마다 fsync) ↔ 메모리 DB
//   ④ fsync 한 번 ms(쓴 WAL 파일을 fdatasync) ⑤ 어제 행과 바이트가 같은 마을 행 수(바뀐 행만 쓰면 줄 몫)
// 쓰는 법: node 계측/T2001_2026-12-09/dbwrite-table.js <오늘 DB(날 마감 저장 뒤)> <어제 DB(그 앞 날)> [되풀이 3]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { DatabaseSync } = require('node:sqlite');
const [A, Y, N0] = process.argv.slice(2); const N = +(N0 || 3);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 't2001dbw-'));
const cp = (src, dst) => { for (const s of ['', '-wal', '-shm']) if (fs.existsSync(src + s)) fs.copyFileSync(src + s, dst + s); };
const rowsOf = (f) => { const d = new DatabaseSync(f, { readOnly: true }); try {
  const rows = d.prepare('SELECT id, name, econ_state, population, day FROM villages ORDER BY id').all().map((r) => Object.assign({}, r));
  const meta = d.prepare('SELECT zone, data, day FROM world_meta').all().map((r) => Object.assign({}, r));
  const pr = {}; for (const k of ['synchronous', 'journal_mode', 'wal_autocheckpoint', 'page_size']) pr[k] = Object.values(d.prepare('PRAGMA ' + k).get())[0];
  return { rows, meta, pr }; } finally { d.close(); } };
(async () => {
const T = rowsOf(A), Yd = rowsOf(Y);
const rowB = T.rows.reduce((s, r) => s + Buffer.byteLength(r.econ_state || ''), 0), metaB = T.meta.reduce((s, r) => s + Buffer.byteLength(r.data), 0);
console.log(`== 날 마감 DB 쓰기 · 오늘 ${path.basename(path.dirname(A))} · 어제 ${path.basename(path.dirname(Y))}`);
console.log(`  ① 행 ${T.rows.length}개 · ${(rowB / 1e6).toFixed(1)} MB(가장 큰 행 ${(Math.max(...T.rows.map((r) => Buffer.byteLength(r.econ_state || ''))) / 1e6).toFixed(2)} MB) · 메타 ${T.meta.length}행 ${(metaB / 1e6).toFixed(1)} MB`);
console.log(`  ② 파일의 PRAGMA(새 연결 기본 — 존은 synchronous = NORMAL · journal_mode = WAL · wal_autocheckpoint = 0 을 연결마다 건다): ${JSON.stringify(T.pr)}`);
const ms = (t) => Number(process.hrtime.bigint() - t) / 1e6;
function one(db, label) {
  const up = db.prepare('UPDATE villages SET econ_state = ?, population = ?, day = ? WHERE id = ?');
  const um = db.prepare('INSERT INTO world_meta (zone, data, day, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(zone) DO UPDATE SET data = excluded.data, day = excluded.day, updated_at = excluded.updated_at');
  const R = [];
  for (let i = 0; i < N; i++) {
    const t0 = process.hrtime.bigint(); db.exec('BEGIN IMMEDIATE');
    const t1 = process.hrtime.bigint(); for (const r of T.rows) up.run(r.econ_state, r.population, r.day, r.id);
    const t2 = process.hrtime.bigint(); for (const m of T.meta) um.run(m.zone, m.data, m.day, Date.now());
    const t3 = process.hrtime.bigint(); db.exec('COMMIT'); const t4 = process.hrtime.bigint();
    R.push({ rows: Number(t2 - t1) / 1e6, meta: Number(t3 - t2) / 1e6, commit: Number(t4 - t3) / 1e6, all: Number(t4 - t0) / 1e6 });
  }
  const med = (k) => { const a = R.map((x) => x[k]).sort((x, y) => x - y); return a[a.length >> 1].toFixed(0); };
  console.log(`  ${label.padEnd(34)} 행 UPDATE ${med('rows').padStart(5)} · 메타 ${med('meta').padStart(4)} · COMMIT ${med('commit').padStart(5)} · 합 ${med('all').padStart(5)} ms   (${N}번 가운데)`);
  return R;
}
console.log('  ③ 같은 바이트 · 같은 문장 — 트랜잭션 구간(ms):');
{ const f = path.join(tmp, 'a.db'); cp(A, f); const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL'); db.exec('PRAGMA synchronous = NORMAL'); db.exec('PRAGMA wal_autocheckpoint = 0'); one(db, '파일 · WAL · NORMAL(존과 같음)');
  const w = f + '-wal'; const fd = fs.openSync(w, 'r+'); const t = process.hrtime.bigint(); fs.fdatasyncSync(fd); const fsyncMs = ms(t); fs.closeSync(fd);
  console.log(`  ④ 쓴 WAL ${(fs.statSync(w).size / 1e6).toFixed(0)} MB 를 fdatasync 한 번 = ${fsyncMs.toFixed(0)} ms(NORMAL 은 COMMIT 에 fsync 가 없다 — 체크포인트 일꾼(T696)이 따로 · 존 고리 밖)`);
  db.close(); }
{ const f = path.join(tmp, 'c.db'); cp(A, f); const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL'); db.exec('PRAGMA synchronous = NORMAL'); db.exec('PRAGMA wal_autocheckpoint = 0');
  //   T696 일꾼과 같은 꼴 — 다른 스레드 연결이 PASSIVE 체크포인트를 쉬지 않고 돈다(존에선 옮기지 않은 프레임 ≥ 1000쪽이면 부른다)
  const { Worker } = require('worker_threads'); const sab = new Int32Array(new SharedArrayBuffer(8));
  const w = new Worker(`const { workerData } = require('worker_threads'); const { DatabaseSync } = require('node:sqlite'); const d = new DatabaseSync(workerData.f); d.exec('PRAGMA busy_timeout = 5000'); d.exec('PRAGMA synchronous = NORMAL'); const st = d.prepare('PRAGMA wal_checkpoint(PASSIVE)'); const a = workerData.sab; while (Atomics.load(a, 0) === 0) { st.get(); Atomics.add(a, 1, 1); }`, { eval: true, workerData: { f, sab } });
  await new Promise((r) => setTimeout(r, 300));
  one(db, '파일 · WAL · NORMAL + 체크포인트 일꾼 쉼 없이'); Atomics.store(sab, 0, 1); console.log(`    (그동안 일꾼 체크포인트 ${Atomics.load(sab, 1)}번)`); await w.terminate(); db.close(); }
{ const f = path.join(tmp, 'b.db'); cp(A, f); const db = new DatabaseSync(f); db.exec('PRAGMA journal_mode = WAL'); db.exec('PRAGMA synchronous = FULL'); db.exec('PRAGMA wal_autocheckpoint = 0'); one(db, '파일 · WAL · FULL(커밋마다 fsync)'); db.close(); }
{ const db = new DatabaseSync(':memory:'); const src = new DatabaseSync(A, { readOnly: true });
  for (const r of src.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name IN ('villages', 'world_meta')").all()) db.exec(r.sql);
  const ins = db.prepare('INSERT INTO villages (id, zone, name, cx, cy, population, econ_state, day, created_at) SELECT ?, zone, name, cx, cy, population, econ_state, day, created_at FROM (SELECT ? AS zone, ? AS name, 0 AS cx, 0 AS cy, 0 AS population, ? AS econ_state, 0 AS day, 0 AS created_at)');
  for (const r of T.rows) ins.run(r.id, 'hanbando', r.name, r.econ_state);
  src.close(); one(db, '메모리 DB'); db.close(); }
// ⑤ 어제와 같은 행
{ const ym = new Map(Yd.rows.map((r) => [r.id, r.econ_state])); let same = 0, sameB = 0; const diffN = [];
  for (const r of T.rows) { if (ym.get(r.id) === r.econ_state) { same++; sameB += Buffer.byteLength(r.econ_state || ''); } }
  console.log(`  ⑤ 어제 행과 바이트가 같은 마을 행 ${same} / ${T.rows.length}(${(sameB / 1e6).toFixed(1)} MB) — 바뀐 행만 쓰면 행 UPDATE 가 그만큼 준다`);
  //   마을 행 안에서 어디가 바뀌나(맨 위 칸 · 바이트 큰 칸 다섯)
  const big = {}; for (const r of T.rows) { let e = null, y = null; try { e = JSON.parse(r.econ_state); y = JSON.parse(ym.get(r.id) || 'null'); } catch (x) {} if (!e) continue;
    for (const k of Object.keys(e)) { const b = Buffer.byteLength(JSON.stringify(e[k]) || ''); const ch = !y || JSON.stringify(y[k]) !== JSON.stringify(e[k]); const o = big[k] || (big[k] = { b: 0, ch: 0, n: 0 }); o.b += b; o.n++; if (ch) o.ch++; } }
  const top = Object.entries(big).sort((a, b) => b[1].b - a[1].b).slice(0, 8);
  console.log('  ⑤′ 행 속 큰 칸(합 MB · 어제와 다른 마을 수 / 마을 수): ' + top.map(([k, o]) => `${k} ${(o.b / 1e6).toFixed(1)}(${o.ch}/${o.n})`).join(' · ')); }
fs.rmSync(tmp, { recursive: true, force: true });
})();
