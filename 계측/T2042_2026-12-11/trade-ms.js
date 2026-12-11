#!/usr/bin/env node
// T2042 계측 — 곳간 거래 한 번의 ms, 끔 ↔ 켬을 같은 판 안에서 번갈아(제품 무변 · 훅이 손잡이 상수 한 줄을 let 으로 바꿔 판 안에서 뒤집는다).
//   존 하나(하네스 test-t2042 판틀 · 가짜 central 이 이 러너 안) · 원자 모드(일지 길) 팔 · 아닌 팔(마을 행 길) 각각 N 쌍(팔기 + 사기 = 가방 제자리).
//   잰 것: tryVillageTradeExec 동기 몸통 ms(문 → 곳간 쓰기 → 사람 저장 보냄) · 켬의 central 답 뒤 빚 지우기(`debtAck`) ms 따로.
// 실행: node 계측/T2042_2026-12-11/trade-ms.js [N=200]  → 표 한 장(stdout) + JSON(T2042_MS_OUT)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), N = +(process.argv[2] || 200);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't2042ms-'));
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module');
const OUT = process.env.MS_OUT, N = +process.env.MS_N, ATOMIC = process.env.MS_ATOMIC === '1';
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const K = "const T2042_DOOR_DEBT = process.env.T2042_DOOR_DEBT === '1' && process.env.T1984_DOOR_JOURNAL !== '0' && T927_BODY_VER;";
const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!/[\\\\/]server[\\\\/]zone\\.js$/.test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); if (s.split(K).length !== 2) { fs.writeFileSync(OUT, JSON.stringify({ err: 'K' })); process.exit(3); }
  s = s.replace(K, K.replace('const ', 'let ') + ' global.__t2042Flip = (v) => { T2042_DOOR_DEBT = !!v; };'); return m._compile(s, f); };
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let Vv = null, Bd = null, forced = false, done = false;
const t = setInterval(() => {
  if (done) return;
  if (!Vv) Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/);
  if (ATOMIC && Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!Vv || !Vv.__t1551) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || !st.db || st.tickJobs || st._t731) return;
  const Zm = find(/[\\\\/]server[\\\\/]zone\\.js$/); if (!Zm || !Zm.__testBind) return;
  const H = Zm.__testBind();
  if (H.GL && !st.villages.every((v) => !v.econ || (() => { const r = H.GL.journalBegin(v.econ); if (r) H.GL.journalEnd(); return r; })())) return;
  done = true; clearInterval(t);
  go(st, H).catch((e) => fs.writeFileSync(OUT, JSON.stringify({ err: String(e && e.stack || e) }))).then(() => process.exit(0));
}, 50);
async function go(st, H) {
  const VS = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)), vil = VS.slice().sort((a, b) => (b.econ.npcs.length - a.econ.npcs.length) || (a.dbId - b.dbId))[0];
  const VID = vil.dbId, AT = Vv.__labProbe._memberProbe.anchorPx(vil), E = vil.econ, today = H.zoneGameDay();
  for (const r of ['food', 'wood']) if (E.storage[r] != null) E.storage[r] = (+E.storage[r] || 0) + 4000;
  const P = { pid: 'p_ms', playerId: 'u_t2042_ms_' + (ATOMIC ? 'j' : 'r'), name: 'ms', persistent: true, x: AT.x, y: AT.y, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100,
    inventory: {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, isNpc: false, isDown: false, vx: 0, vy: 0, color: '#888', ws: { readyState: 1, send() {} } };
  H.players.set(P.pid, P);
  P.inventory.food = 3000; P.inventory.wood = 3000; H.Lots.moveIn(P, 'food', [{ d: today - 1, n: 3000, e: 0, t: today }], today, 0, 'carry');
  await H.savePlayer(P); Vv.t983Save(vil);
  const ack = []; const realAck = st.db.debtAck; st.db.debtAck = function () { const t0 = process.hrtime.bigint(); const r = realAck.apply(this, arguments); ack.push(Number(process.hrtime.bigint() - t0) / 1e6); return r; };
  const ms = { off: [], on: [] }, j0 = Vv.__t1996.stat().journal;
  for (let i = 0; i < N * 2; i++) {
    const on = (i % 2) === 1; global.__t2042Flip(on);
    for (const [g, k] of [['food', 'wood'], ['wood', 'food']]) {
      const t0 = process.hrtime.bigint(); H.tryVillageTradeExec(P, VID, g, k, 21, 0, 'food'); ms[on ? 'on' : 'off'].push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    await sleep(15);   // central 답(켬 = 빚 지움)이 오게
  }
  global.__t2042Flip(true); await sleep(300);
  fs.writeFileSync(OUT, JSON.stringify({ atomic: ATOMIC, ms, ack, journal: Vv.__t1996.stat().journal - j0, t2042: H.t2042() }));
}
`);
const svOf = (tj) => { try { return JSON.parse(tj).sv; } catch (e) { return null; } };
const rows = new Map();
const CEN = http.createServer((req, res) => { let s = ''; req.on('data', (c) => s += c); req.on('end', () => {
  const send = (o, c) => { res.writeHead(c || 200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.url.startsWith('/player/') && req.method === 'POST') { const id = decodeURIComponent(req.url.slice(8)); let b = {}; try { b = JSON.parse(s); } catch (e) {} const p = rows.get(id) || {};
    const vi = svOf(b.tools_json), vr = svOf(p.tools_json); if (vi != null && vr != null && vi < vr) return send({ ok: false, reason: 'stale', sv: vr }); rows.set(id, Object.assign(p, b)); return send({ ok: true }); }
  if (req.url.startsWith('/player/')) { const p = rows.get(decodeURIComponent(req.url.slice(8))); return p ? send({ player: p }) : send({}, 404); }
  send({}, 404); }); });
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(3) : null; };
const sum = (a) => ({ n: a.length, p50: q(a, 0.5), p90: q(a, 0.9), p99: q(a, 0.99), max: a.length ? +Math.max(...a).toFixed(3) : null, mean: a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(3) : null });
(async () => {
  const cport = 40890 + (process.pid % 20); await new Promise((r) => CEN.listen(cport, '127.0.0.1', r));
  const res = {};
  for (const [arm, atomic] of [['journal', '1'], ['row', '']]) {
    const db = path.join(TMP, arm + '.db'), out = path.join(TMP, arm + '.json');
    const env = Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(40870 + (process.pid % 10) + (atomic ? 0 : 10)), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:' + cport, CENTRAL_SECRET: 'ms',
      T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(6 * 3600000), T2042_DOOR_DEBT: '1', MS_OUT: out, MS_N: String(N), MS_ATOMIC: atomic });
    env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
    const lf = fs.openSync(path.join(TMP, arm + '.log'), 'a');
    const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
    await new Promise((r) => { const k = setTimeout(() => c.kill('SIGKILL'), 900000); c.on('exit', () => { clearTimeout(k); r(); }); });
    const R = JSON.parse(fs.readFileSync(out, 'utf8'));
    res[arm] = R.err ? R : { off: sum(R.ms.off), on: sum(R.ms.on), ack: sum(R.ack), journal: R.journal, t2042: R.t2042 };
  }
  CEN.close();
  console.log(JSON.stringify(res, null, 1));
  if (process.env.T2042_MS_OUT) fs.writeFileSync(process.env.T2042_MS_OUT, JSON.stringify(res, null, 1));
})();
