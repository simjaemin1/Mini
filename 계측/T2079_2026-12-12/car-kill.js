#!/usr/bin/env node
// T2079(제품 무변 · 러너 밖): 캐러밴 몸 첫 거름 표 행도 저장 순간이 어긋나나 — 다시 만들기.
//   a 부팅 A초(길 위 캐러밴이 서도록) → SIGTERM(종료 저장: 메타에 표 행 + 캐러밴 몸 칸)
//   b 다시 부팅 → 팔 'meta' = 하루 중 메타 행(T1034 `t1034Flush` · 캐러밴 칸)이 처음 다시 쓰인 순간 SIGKILL / 팔 'early' = 메타 쓰기 전 20초에 SIGKILL
//   c 다시 부팅 150초 → uncaughtException · 표 되살림 줄 · 캐러밴 몸 수
//   DB 메타(world_meta)에서 읽음: 표 행 수(마을 몸 w 있음 / 캐러밴 몸 w 없음) · 캐러밴 몸 칸 수(t1034.b) · 몸 객체 칸(t1034.x)
// 쓰는 법: node 계측/T2079_2026-12-12/car-kill.js <출력 폴더> [a초=420] [팔=meta,early]
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.resolve(process.argv[2]), AS = +(process.argv[3] || 420), ARMS = (process.argv[4] || 'meta,early').split(',');
fs.mkdirSync(OUT, { recursive: true });
const { DatabaseSync } = require('node:sqlite');
const meta = (DB) => { const d = new DatabaseSync(DB, { readOnly: true }); try { const r = d.prepare('SELECT data, day, updated_at FROM world_meta WHERE zone = ?').get('hanbando'); if (!r) return null;
  const j = JSON.parse(r.data), t = j.t742 || {}, ss = t['zone.t1372SS'], c = j.t1034 || null;
  return { at: r.updated_at, day: r.day, ss: Array.isArray(ss) ? { n: ss.length, car: ss.filter((x) => !x.w).length, vil: ss.filter((x) => x.w).length } : ss === undefined ? 'none' : ss,
    carB: c && c.b ? Object.keys(c.b).length : 0, carX: !!(c && c.x), carAct: c && c.b ? Object.values(c.b).filter((v) => v.act).length : 0 }; } catch (e) { return { err: e.message }; } finally { d.close(); } };
const env = (DB, port) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:1', CENTRAL_SECRET: 't2079',
  T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: '360000' });
const zone = (DB, port, tag, ms, watch) => new Promise((res) => {
  const LOG = path.join(OUT, tag + '.log'), lf = fs.openSync(LOG, 'w'), t0 = Date.now();
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env: env(DB, port), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  let why = null;
  const k = ms ? setTimeout(() => { why = 'term'; c.kill('SIGTERM'); }, ms) : null, hard = setTimeout(() => { why = why || 'hard'; c.kill('SIGKILL'); }, (ms || 900000) + 60000);
  let iv = null;
  if (watch) { const m0 = meta(DB); iv = setInterval(() => { const m = watch(m0, Date.now() - t0); if (m) { why = m; clearInterval(iv); c.kill('SIGKILL'); } }, 250); }
  c.on('exit', (code, sig) => { clearTimeout(k); clearTimeout(hard); if (iv) clearInterval(iv); res({ rc: code == null ? sig : code, s: Math.round((Date.now() - t0) / 1000), why, log: fs.readFileSync(LOG, 'utf8') }); });
});
const cars = (log) => { const m = [...log.matchAll(/캐러밴 실체 (\d+)\/(\d+)/g)]; return m.length ? m[m.length - 1][0] : null; };
(async () => {
  const R = {};
  await Promise.all(ARMS.map(async (arm, i) => {
    const DB = path.join(OUT, arm + '.db'); for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(DB + s); } catch (e) {}
    const port = 41500 + i * 3;
    const a = await zone(DB, port, arm + '-a', AS * 1000); const A = meta(DB);
    const watch = arm === 'meta' ? (m0, ms) => { const m = meta(DB); return m && m0 && m.at !== m0.at && ms > 5000 ? 'meta ' + ms + 'ms' : (ms > 600000 ? 'meta-timeout' : null); }
      : (m0, ms) => (ms > 20000 ? 'early 20s' : null);
    const b = await zone(DB, port, arm + '-b', 0, watch); const B = meta(DB);
    const c = await zone(DB, port, arm + '-c', 150000); const C = meta(DB);
    const T = /첫 거름 표 되살림[^\n]*/.exec(c.log);
    R[arm] = { a: { rc: a.rc, s: a.s, cars: cars(a.log), meta: A }, b: { rc: b.rc, s: b.s, why: b.why, cars: cars(b.log), meta: B }, c: { rc: c.rc, s: c.s, cars: cars(c.log), t1372: T ? T[0] : null, uncaught: (c.log.match(/uncaughtException/g) || []).length, meta: C } };
    console.log(arm, JSON.stringify(R[arm]));
  }));
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(R, null, 1));
})();
