// T2176 계측(제품 0): 원자 저장과 같은 쓰기(마을 행 51 UPDATE + 메타 upsert · 한 트랜잭션)를 DB 사본에 되풀이 — 캐시 차게/비게 · cache_size 갈라
// node bench.js <db> <캐시 MB 또는 0=기본> <되풀이> <drop:0|1>
const { DatabaseSync } = require('node:sqlite'), fs = require('fs');
const [db0, cmb, nrep, drop] = [process.argv[2], +process.argv[3], +process.argv[4] || 3, process.argv[5] === '1'];
const d = new DatabaseSync(db0);
d.exec('PRAGMA busy_timeout = 5000'); d.exec('PRAGMA journal_mode = WAL'); d.exec('PRAGMA synchronous = NORMAL');
if (cmb > 0) d.exec(`PRAGMA cache_size = -${cmb * 1024}`);
const rows = d.prepare('SELECT id, econ_state, population, day FROM villages').all();
const meta = d.prepare('SELECT zone, data, day FROM world_meta').all();
const up = d.prepare('UPDATE villages SET econ_state = ?, population = ?, day = ? WHERE id = ?');
const um = d.prepare('INSERT INTO world_meta (zone, data, day, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(zone) DO UPDATE SET data = excluded.data, day = excluded.day, updated_at = excluded.updated_at');
const rio = () => { const t = fs.readFileSync('/proc/self/io', 'utf8'); return [+(t.match(/^read_bytes:\s+(\d+)/m) || [])[1], +(t.match(/^write_bytes:\s+(\d+)/m) || [])[1]]; };
const now = () => Number(process.hrtime.bigint()) / 1e6;
let B = 0; for (const r of rows) B += (r.econ_state || '').length; let MB = 0; for (const m of meta) MB += (m.data || '').length;
console.log(JSON.stringify({ db: db0, rows: rows.length, rowBytes: B, metaRows: meta.length, metaBytes: MB, cacheMB: cmb }));
for (let k = 0; k < nrep; k++) {
  if (drop) { try { require('child_process').execSync('sync; echo 3 > /proc/sys/vm/drop_caches'); } catch (e) { console.log('drop 실패', e.message); } }
  const io0 = rio(), t0 = now();
  d.exec('BEGIN IMMEDIATE');
  for (const r of rows) up.run(r.econ_state + (k % 2 ? ' ' : ''), r.population, r.day, r.id);
  const t1 = now();
  for (const m of meta) um.run(m.zone, m.data + (k % 2 ? ' ' : ''), m.day, Date.now());
  const t2 = now(); d.exec('COMMIT'); const t3 = now(); const io1 = rio();
  const ck = d.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get(); const t4 = now();
  console.log(JSON.stringify({ k, drop, rowsMs: +(t1 - t0).toFixed(0), metaMs: +(t2 - t1).toFixed(0), commitMs: +(t3 - t2).toFixed(1), totMs: +(t3 - t0).toFixed(0), readMB: +((io1[0] - io0[0]) / 1e6).toFixed(1), writeMB: +((io1[1] - io0[1]) / 1e6).toFixed(1), ckptMs: +(t4 - t3).toFixed(0) }));
}
