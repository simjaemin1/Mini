// 팔 × 판 — node run.js > table.json
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs');
const FIX = __dirname + '/fix.js';
const ARMS = {
  F: { T1565_FIRE_FUEL: '1' },
  F0: { T1565_FIRE_FUEL: '1', T2023_ROOM_STAY: '0' },
  D: { T1438_DECAY: '1', T2041_NOFIRE: '1', T2041_WALLSHIFT: '1' },
  R: { T1438_DECAY: '1', T1454_SLOW: '1', T1536_DECAY_REST: '1', T2041_NOFIRE: '1', T2041_WALLSHIFT: '1' },
};
const only = process.argv[2] ? process.argv[2].split(',') : Object.keys(ARMS);
const run = (env, mode, db) => {
  const e = Object.assign({}, process.env, env);
  for (const k of ['T1565_FIRE_FUEL', 'T1438_DECAY', 'T1454_SLOW', 'T1536_DECAY_REST', 'T2023_ROOM_STAY']) if (!(k in env)) delete e[k];
  const r = spawnSync(process.execPath, ['--experimental-sqlite', FIX, mode, db, '0.2', '0.5'], { cwd: require('path').join(__dirname, '..', '..'), env: e, encoding: 'utf8', timeout: 300000, maxBuffer: 64 << 20 });
  const l = String(r.stdout || '').split('\n').find((x) => x.startsWith('@@'));
  return l ? JSON.parse(l.slice(2)) : { err: `결과 없음 ${r.status} ${String(r.stderr || '').slice(-300)}` };
};
const rm = (db) => { for (const f of [db, db + '-wal', db + '-shm']) try { fs.unlinkSync(f); } catch (e) {} };
const out = {};
for (const a of only) {
  const env = ARMS[a], o = out[a] = {};
  for (const m of ['near', 'away']) { const db = `/tmp/t2041-${a}-${m}.db`; rm(db); o[m] = run(env, m, db); rm(db); }
  const db = `/tmp/t2041-${a}-reb.db`; rm(db);
  o.reb1 = run(env, 'reb1', db);
  o.reb2 = o.reb1.W ? run(Object.assign({}, env, { T2041_W: JSON.stringify(o.reb1.W), T2041_LIFE: String(o.reb1.lifeRaw) }), 'reb2', db) : { err: 'reb1 실패' };
  rm(db);
  process.stderr.write(`팔 ${a} 끝\n`);
}
console.log(JSON.stringify(out, null, 1));
