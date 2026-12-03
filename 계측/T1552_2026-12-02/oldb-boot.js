#!/usr/bin/env node
'use strict';
// 옛 DB(도적 몸 칸 · 전쟁 저장 칸 없는 라이브 사본) 두 번 부팅 — 새 기본(손잡이 env 없음) · 제품 무변 · 사본만 쓴다.
//   node --experimental-sqlite oldb-boot.js <zone> <원본 world-*.db> <작업 폴더>
//   ① 첫 부팅: 던짐 0 · 복원 실패 줄 0 · 정지(SIGTERM · PID) 뒤 저장 줄에 `t1544` 칸이 선다
//   ② 둘째 부팅(사람 손 0): 오류 0 · 도적 몸이 저장된 pid · 자리로 선다(되살림 줄 몸 n/n) · 새 몸 0 · 정지 뒤 저장 줄 몸 pid 집합 = 첫 정지 때와 같다
const fs = require('fs'), path = require('path'), { spawn } = require('child_process'), net = require('net');
const [ZONE, SRC, WORK] = process.argv.slice(2);
const ROOT = path.join(__dirname, '..', '..');
const { DatabaseSync } = require('node:sqlite');
fs.mkdirSync(WORK, { recursive: true });
const DB = path.join(WORK, `world-${ZONE}.db`);
for (const x of ['', '-wal', '-shm']) { try { fs.rmSync(DB + x); } catch (e) { /* 없음 */ } }
fs.copyFileSync(SRC, DB); fs.chmodSync(DB, 0o644);
const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function readRow() {
  const d = new DatabaseSync(DB, { readOnly: true });
  try {
    const r = d.prepare('select data, day from bandit_state where zone = ?').get(ZONE);
    if (!r) return null; const o = JSON.parse(r.data), t = o.t1544;
    return { day: r.day, t1544: !!t, bodies: t ? t.bodies.length : 0, pids: t ? t.bodies.map((b) => b.$p).sort() : [], pos: t ? t.bodies.map((b) => [b.$p, b.x != null ? +b.x.toFixed(1) : null]) : [], gangs: (o.gangs || []).length, wsnap: !!(JSON.parse((d.prepare('select data from world_meta where zone = ?').get(ZONE) || { data: '{}' }).data).t1517WarSnap) };
  } finally { d.close(); }
}
async function boot(tag, waitMs) {
  const port = await freePort(), log = path.join(WORK, `${tag}.log`);
  const env = Object.assign({}, process.env, { ZONE_ID: ZONE, PORT: String(port), DB_PATH: DB, ENABLE_VILLAGES: '1', CENTRAL_URL: 'http://localhost:1' });
  for (const k of ['T1544_BANDIT_SAVE', 'T1517_WAR_SNAP']) delete env[k];   // 새 기본 = 손잡이 env 없음
  const lf = fs.createWriteStream(log);
  const child = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(lf); child.stderr.pipe(lf);
  let exited = null; child.on('exit', (c, s) => { exited = { c, s }; });
  const t0 = Date.now(); let up = null, ready = null;
  while (Date.now() - t0 < 600000 && !exited) {
    const txt = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '';   // 쓰개가 파일을 열기 전(경합)
    if (up == null && /zone server up on/.test(txt)) up = Date.now() - t0;
    if (ready == null && /도적 시뮬 준비/.test(txt)) ready = Date.now() - t0;
    if (up != null && ready != null && Date.now() - t0 > Math.max(up, ready) + waitMs) break;
    await sleep(2000);
  }
  const stoppedBy = exited ? 'died-early' : 'SIGTERM-pid-' + child.pid;
  if (!exited) { process.kill(child.pid, 'SIGTERM'); const t1 = Date.now(); while (!exited && Date.now() - t1 < 120000) await sleep(500); if (!exited) { process.kill(child.pid, 'SIGKILL'); await sleep(1000); } }
  await sleep(500);
  const txt = fs.readFileSync(log, 'utf8');
  const bad = txt.split('\n').filter((l) => /TypeError|ReferenceError|RangeError|Uncaught|uncaught|복원 실패|restore fail|Cannot read|is not defined|before initialization|SQLITE_|\bFATAL\b/i.test(l)).slice(0, 8);
  const rest = txt.split('\n').filter((l) => /\[T1544\] 도적 몸 되살림/.test(l));
  return { tag, upMs: up, readyMs: ready, stoppedBy, exit: exited, bad, restoreLines: rest, lines: txt.split('\n').length };
}
(async () => {
  const before = readRow();
  const b1 = await boot('boot1', +(process.env.OLDB_WAIT_MS || 60000));
  const row1 = readRow();
  const b2 = await boot('boot2', +(process.env.OLDB_WAIT_MS || 60000));
  const row2 = readRow();
  const ids1 = row1 ? row1.pids.join(',') : null, ids2 = row2 ? row2.pids.join(',') : null;
  const res = { zone: ZONE, src: SRC, before, boot1: b1, row1, boot2: b2, row2, same: { pids: ids1 === ids2 && !!ids1, count: row1 && row2 ? [row1.bodies, row2.bodies] : null } };
  fs.writeFileSync(path.join(WORK, 'result.json'), JSON.stringify(res, null, 1));
  const ok1 = b1.bad.length === 0 && row1 && row1.t1544, ok2 = b2.bad.length === 0 && row2 && row2.t1544 && res.same.pids && b2.restoreLines.length >= 1;
  console.log(JSON.stringify({ zone: ZONE, boot1: { up: b1.upMs, bad: b1.bad.length, t1544: row1 && row1.t1544, bodies: row1 && row1.bodies }, boot2: { bad: b2.bad.length, restore: b2.restoreLines, bodies: row2 && row2.bodies, samePids: res.same.pids }, ok1: !!ok1, ok2: !!ok2 }));
  process.exit(ok1 && ok2 ? 0 : 1);
})();
