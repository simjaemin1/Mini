#!/usr/bin/env node
// T2050 ④ 옛 DB 첫 부팅(제품 무변 · 러너 밖): main(land1139 · 빚 표 모름)으로 세계 DB 를 만들고 → 켬 기본 코드(미설정)로 맨 부팅 → 같은 DB 에서 곳간 문 한 번(test-t2042 훅 door P4).
//   본다: 빚 표가 부팅만으로는 안 생김 · 문 한 번에 처음 생기고 central 답에 0줄 · 부팅 뒤 쓸기 조용 · 오류 줄(main 부팅과 견줘 새것).
// 쓰는 법: node 계측/T2050_2026-12-11/old-db-boot.js <main 트리> <출력 폴더>
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), MAIN = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]);
fs.mkdirSync(OUT, { recursive: true });
const DB = path.join(OUT, 'old.db');
for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(DB + s); } catch (e) {}
const src = fs.readFileSync(path.join(ROOT, 'scripts', 'test-t2042-door-debt.js'), 'utf8');
const a = src.indexOf('fs.writeFileSync(HOOK, `') + 'fs.writeFileSync(HOOK, `'.length, b = src.indexOf('`);\n\n// ── 가짜 central');
const HOOK = path.join(OUT, 'hook.js'); fs.writeFileSync(HOOK, new Function('return `' + src.slice(a, b) + '`;')());
const rows = new Map();
const CEN = http.createServer((req, res) => { let s = ''; req.on('data', (c) => s += c); req.on('end', () => {
  const send = (o, c) => { res.writeHead(c || 200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url === '/__mode' || req.url === '/__late') return send({ ok: true });
  if (req.url.startsWith('/player/') && req.method === 'POST') { const id = decodeURIComponent(req.url.slice(8)); let bd = {}; try { bd = JSON.parse(s); } catch (e) {} rows.set(id, Object.assign(rows.get(id) || {}, bd)); return send({ ok: true }); }
  if (req.url.startsWith('/player/')) { const p = rows.get(decodeURIComponent(req.url.slice(8))); return p ? send({ player: p }) : send({}, 404); }
  send({}, 404); }); });
const CP = 40880 + (process.pid % 7);
const env = (extra) => { const e = Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(40860 + (process.pid % 7)), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:' + CP, CENTRAL_SECRET: 't2050',
  T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(6 * 3600000) }, extra || {}); delete e.T2042_DOOR_DEBT; if (process.env.T2050_KNOB != null) e.T2042_DOOR_DEBT = process.env.T2050_KNOB; return e; };   // T2050_KNOB=0 = 끔 대조 판
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const zone = (tree, tag, extra, ms) => new Promise((res) => {
  const lf = fs.openSync(path.join(OUT, tag + '.log'), 'w');
  const c = spawn(process.execPath, [path.join(tree, 'server', 'zone.js')], { cwd: tree, env: env(extra), stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const k = ms ? setTimeout(() => c.kill('SIGTERM'), ms) : null, hard = setTimeout(() => c.kill('SIGKILL'), (ms || 300000) + 60000);
  c.on('exit', (code, sig) => { clearTimeout(k); clearTimeout(hard); res(code == null ? sig : code); });
});
const { DatabaseSync } = require('node:sqlite');
const table = () => { const d = new DatabaseSync(DB); try { const has = !!d.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='player_door_debt'").get(); return { has, rows: has ? d.prepare('SELECT COUNT(*) n FROM player_door_debt').get().n : null, journal: !!d.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='village_door_journal'").get() }; } finally { d.close(); } };
const errs = (tag) => fs.readFileSync(path.join(OUT, tag + '.log'), 'utf8').split('\n').filter((l) => /error|Error|실패|throw|uncaught|✗|T2042/.test(l));
(async () => {
  await new Promise((r) => CEN.listen(CP, '127.0.0.1', r));
  const R = {};
  R.mainBoot = await zone(MAIN, 'a-main', {}, 90000); R.afterMain = table();
  R.onBoot = await zone(ROOT, 'b-on-boot', {}, 90000); R.afterOn = table();
  R.onDoor = await zone(ROOT, 'c-on-door', { T2042_OUT: path.join(OUT, 'door.json'), T2042_MODE: 'door', T2042_DOOR: 'buy', T2042_KILL: 'P4', T2042_PID: 'u_t2050_old', T2042_ATOMIC: '', NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim() });
  R.afterDoor = table();
  try { const d = JSON.parse(fs.readFileSync(path.join(OUT, 'door.json'), 'utf8')); R.door = { err: d.err, note: d.note, t2042: d.t2042 && { on: d.t2042.on, stage: d.t2042.stage, ack: d.t2042.ack, ackRows: d.t2042.ackRows, sweep: d.t2042.sweep } }; } catch (e) { R.door = { err: String(e) }; }
  R.onBoot2 = await zone(ROOT, 'd-on-boot2', {}, 90000); R.afterBoot2 = table();
  const eM = errs('a-main'), eB = errs('b-on-boot'), eD = errs('c-on-door'), eB2 = errs('d-on-boot2');
  R.errMain = eM.length; R.errNew = [...eB, ...eD, ...eB2].filter((l) => !eM.includes(l)).slice(0, 30);
  CEN.close();
  console.log(JSON.stringify(R, null, 1));
  fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(R, null, 1));
})();
