#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh)
// @bait 2
// === scripts/test-t2042-door-debt.js — 곳간 거래 도중 존이 죽어도 납품 두 번 · 산 물건 사라짐 0(T2042 · 사람 빚 · 2026-12-11) =========
//
// ★왜: 곳간 문은 곳간 쪽을 존 DB 에 동기로 적고(일지 줄 · 마을 행) 사람 쪽은 central 에 HTTP 로 보낸다. 그 사이에서 존이 죽으면(T2031 덧 P2 · P3)
//   다시 뜬 곳간은 문 몫을 갖고 central 의 사람 행은 문 앞 가방이다 — 납품이 두 번 · 산 물건이 사라진다. 켬(`T2042_DOOR_DEBT=1`)은 사람 몫(가방 차 · 몸 버전 sv)을
//   곳간 쓰기와 같은 트랜잭션에서 빚 줄로 적고, 그 사람이 다시 들어올 때 central 행 sv 와 견줘 얹거나 지운다.
// 지키는 것(존 하나 · 마을 6 · 하루 6시간 · 가짜 central(이 하네스 안 HTTP · T927 몸 버전 거절 그대로) · 판은 스스로 SIGKILL):
//   ① 글자 — 문 다섯 자리(팔기·사기 · 납품 · 넣기·기부 · 꺼내기 · 위세품)가 곳간 쓰기 앞에서 사람 몫을 건다 · 들어옴(`_acceptConnection`)이 몸을 세운 뒤 맞춘다 · 미끼 자리 한 곳씩
//   ② 켬 · 원자 모드(일지 길) — 납품 · 사기 × P1(곳간 커밋 앞) · P2(커밋 뒤 · 사람 저장 앞) · P3a(보냄 · central 이 안 씀) · P3b(central 이 씀 · 답 전 죽음) · P4(다 끝남)
//      → 다시 뜸 → 들어옴: P1 = 거래 0번(가방 · 곳간 문 앞) · 나머지 = 거래 한 번(가방 = 문 뒤 가방 · 곳간 = 문 뒤 곳간) · 두 번 0 · 사라짐 0
//   ③ 끔 팔(미끼 아님 · 지금 버그를 보인다): P2 · P3a 에서 납품 = 곳간에 들고 가방에도 남음(두 번) · 사기 = 곳간에서 빠지고 가방에 없음(사라짐) · P1 · P4 는 켬과 같은 답
//   ④ 늦게 닿은 옛 저장: P3a 켬 → 들어와 얹은 뒤 central 이 삼켰던 옛 저장(작은 sv)을 다시 보냄 = 거절(stale) · 가방 그대로 /
//      P3c 그 옛 저장이 다시 뜬 뒤 · 들어오기 전에 닿음 = 행 sv = 줄 sv → 지움(두 번 0) / 같은 판 다시 들어옴(얹은 저장이 닿기 전) = 다시 안 얹음
//   ⑤ 켬 · 원자 모드 밖(마을 행 길 `updateVillageState`) P2 납품 = 거래 한 번 · P4 = 빚 표 0줄(central 답이 지움)
//   ⑥ 미끼(훅이 글자 한 자리만 바꿔 싣는다): M1 일지 줄 트랜잭션에서 빚 줄 적기를 뺌 ⇒ ② P2 빨강 · M2 견줌을 `<=` → `<`(행 sv = 줄 sv 를 못 씀) ⇒ ② P3b 빨강(두 번)
// 실행: node scripts/test-t2042-door-debt.js   (존 약 36판 · 여섯씩 나란히 · 약 4 ~ 8분)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (c, m, d) => { if (c) pass++; else fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${d !== undefined ? '  ' + d : ''}`); };
const J = (o) => JSON.stringify(o);
const FLUSH_J = "_djIns.run(String(zone), vid | 0, seq | 0, day | 0, Date.now(), door == null ? null : String(door), String(data)); _pdFlush(vid | 0); db.exec('COMMIT'); }";
const CMP_LINE = 'for (const r of rows) { if (r.sv <= sv0) covered.push(r.id);';
const BAITS = {
  m1: ['M1 일지 줄 트랜잭션에서 빚 줄 적기를 뺌', 'zone-local-db', FLUSH_J, "_djIns.run(String(zone), vid | 0, seq | 0, day | 0, Date.now(), door == null ? null : String(door), String(data)); db.exec('COMMIT'); }"],
  m2: ['M2 견줌을 `<=` → `<`', 'zone', CMP_LINE, 'for (const r of rows) { if (r.sv < sv0) covered.push(r.id);'],
};

console.log('\n=== T2042 곳간 거래 도중 존이 죽어도 두 번 · 사라짐 0(`T2042_DOOR_DEBT`) ===');
console.log('\n① 글자');
const Z = fs.readFileSync(path.join(ROOT, 'server', 'zone.js'), 'utf8'), D = fs.readFileSync(path.join(ROOT, 'server', 'zone-local-db.js'), 'utf8');
{
  const seg = (a, b) => Z.slice(Z.indexOf(a), Z.indexOf(b, Z.indexOf(a) + 1));
  const doors = [
    ['trade', seg('function tryVillageTradeExec(', 'function tryVillageDeliver(')],
    ['deliver', seg('function tryVillageDeliver(', '// ★숯가마 조업')],
    ['withdraw', seg('function tryVillageWithdraw(', 'function tryVillageBoard(')],
    ['relic', seg('function doSellIronRelic', 'function doCraft(player')],
  ];
  const hallI = Z.indexOf("if (_pd) _t2042Stage(_pd, player, vil, _donVil ? 'donate' : 'hall');");
  const bad = doors.filter(([n, s]) => { const iS = s.indexOf('_t2042Stage('), iT = s.indexOf('SimVillages.t983Save('), iP = s.indexOf('_t2042Snap(player)'); return !(iP > 0 && iS > 0 && iT > iS && (n === 'withdraw' ? iP > iT : iS > iP)); }).map((x) => x[0]);   // 꺼내기 = 뒷정리 함수(`fin`)가 위 · 들머리가 아래
  ok(bad.length === 0 && hallI > 0 && Z.indexOf('SimVillages.t983Save(vil, _tj)', hallI) - hallI < 200, '문 다섯 자리 = 문 앞 가방(`_t2042Snap`) → 곳간 쓰기(`t983Save`) 바로 앞에서 몫을 건다(`_t2042Stage`)', J({ bad, hallI }));
  const iSet = Z.indexOf('  players.set(pid, player);\n  C.pid = pid;'), iSt = Z.indexOf('if (T2042_DOOR_DEBT) _t2042Settle(player);', iSet), iAcc = Z.lastIndexOf('function _acceptConnection', iSet), iTk = Z.lastIndexOf('if (_takeover && T890_TAKEOVER_BODY)', iSet);
  ok(iAcc > 0 && iTk > iAcc && iSet > iTk && iSt > iSet && iSt - iSet < 300, '들어옴 = `_acceptConnection` 이 몸(행 · 승계)을 세운 뒤 `players.set` 바로 아래에서 맞춘다', J({ iAcc, iTk, iSet, iSt }));
  ok(D.split(FLUSH_J).length === 2 && Z.split(CMP_LINE).length === 2, '미끼 자리 둘이 한 곳씩');
  ok(/const T2042_DOOR_DEBT = process\.env\.T2042_DOOR_DEBT !== '0' && process\.env\.T1984_DOOR_JOURNAL !== '0' && T927_BODY_VER;/.test(Z), "손잡이 = 켬 기본(T2050) · '0' 만 끔 · `T1984_DOOR_JOURNAL=0` · `T927_BODY_VER=0` 이면 함께 꺼짐");
}

const TMP = require('./lib-tmp').dir('t2042');
const HOOK = path.join(TMP, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'), Module = require('module'), http = require('http');
const OUT = process.env.T2042_OUT, BAIT = process.env.T2042_BAIT || '', MODE = process.env.T2042_MODE || '', KILL = process.env.T2042_KILL || '', DOOR = process.env.T2042_DOOR || '';
const ATOMIC = process.env.T2042_ATOMIC === '1', PID = process.env.T2042_PID || '', CEN = process.env.CENTRAL_URL;
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const w = (o) => fs.writeFileSync(OUT, JSON.stringify(o));
if (BAIT) { const B = JSON.parse(BAIT); const prev = Module._extensions['.js']; Module._extensions['.js'] = function (m, f) {
  if (!new RegExp('[\\\\\\\\/]server[\\\\\\\\/]' + B[0] + '\\\\.js$').test(f)) return prev(m, f);
  let s = fs.readFileSync(f, 'utf8'); const n = s.split(B[1]).length - 1; if (n !== 1) { w({ err: 'bait n=' + n }); process.exit(3); } s = s.replace(B[1], B[2]); return m._compile(s, f); }; }
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
const nums = (o) => { const r = {}; for (const [k, x] of Object.entries(o || {})) if (typeof x === 'number' && Math.abs(x) > 1e-9) r[k] = x; return r; };
const die = () => process.kill(process.pid, 'SIGKILL');
const cen = (method, p, body) => new Promise((res) => { const u = new URL(CEN + p); const b = body ? JSON.stringify(body) : null;
  const rq = http.request({ hostname: u.hostname, port: u.port, path: u.pathname, method, headers: b ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(b) } : {} }, (r) => { let s = ''; r.on('data', (c) => s += c); r.on('end', () => { try { res(JSON.parse(s)); } catch (e) { res(null); } }); });
  rq.on('error', () => res(null)); if (b) rq.write(b); rq.end(); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let Vv = null, Bd = null, forced = false, done = false;
const t = setInterval(() => {
  if (done) return;
  if (!Vv) Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/); if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/);
  if (ATOMIC && Bd && !forced) { Bd.t1544NeedsCheckpoint = () => true; forced = true; }
  if (!Vv || !Vv.__t1551) return; const st = Vv.__t1551.st();
  if (!st.ready || !st.world || !st.db || !st.db.saveVillagesAndMeta || st.tickJobs || st._t731) return;
  const Zm = find(/[\\\\/]server[\\\\/]zone\\.js$/); if (!Zm || !Zm.__testBind) return;
  const H = Zm.__testBind();
  if (H.GL && !st.villages.every((v) => !v.econ || (() => { const r = H.GL.journalBegin(v.econ); if (r) H.GL.journalEnd(); return r; })())) return;
  done = true; clearInterval(t);
  (MODE === 'login' ? login(st, H) : door(st, H)).catch((e) => { try { w({ err: String(e && e.stack || e).slice(0, 900) }); } catch (x) {} }).then(() => setTimeout(die, 30));
}, 50);
function pickVil(st) { const VS = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)); return VS.slice().sort((a, b) => (b.econ.npcs.length - a.econ.npcs.length) || (a.dbId - b.dbId))[0]; }
function mkP(H, AT, inv) { const p = { pid: 'p_t2042_' + Math.random().toString(36).slice(2, 7), playerId: PID, name: '빚', persistent: true, x: AT.x, y: AT.y, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100,
  inventory: inv || {}, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, isNpc: false, isDown: false, vx: 0, vy: 0, notes: [], color: '#888' };
  p.ws = { readyState: 1, send: (s) => { try { const o = JSON.parse(s); if (o.type === 'notice') p.notes.push(o.text); } catch (e) {} } }; return p; }
async function door(st, H) {
  const out = { mode: 'door', kill: KILL, door: DOOR, atomic: ATOMIC, t2042: H.t2042() };
  const vil = pickVil(st), VID = vil.dbId, AT = Vv.__labProbe._memberProbe.anchorPx(vil), E = vil.econ, today = H.zoneGameDay();
  out.vid = VID;
  for (const r of ['food', 'wood']) if (E.storage[r] != null) E.storage[r] = (+E.storage[r] || 0) + 400;
  const P = mkP(H, AT); H.players.set(P.pid, P);
  const give = (item, n) => { P.inventory[item] = (P.inventory[item] || 0) + n; if (H.Lots.isLot(item)) H.Lots.moveIn(P, item, [{ d: today - 1, n, e: 0, t: today }], today, 0, 'carry'); };
  give('food', 300); give('wood', 300);
  const L = st.ledger, DEP = new Set(Object.values(Vv.playerVillageDepositMap() || {}));
  let req = null;
  if (DOOR === 'deliver') { for (const r of ['wood', 'food', 'stone', 'hide']) { if (!DEP.has(r)) continue; const q = { vid: VID, item: r, qty: 30, filled: 0, rewItem: null, rewQty: 0, day: st.world.day | 0 }; try { if (L.loadRequest(VID, q)) { const d = L.detOf(VID, r); if (d) d.short = true; req = r; break; } } catch (e) {} }
    const it = req ? ((L.deliverable.items.get(req) || [req])[0]) : null; if (it) give(it, 20); out.req = req; out.delivItem = it; }
  //   첫 저장(central 행 = 문 앞 가방 · 몸 버전 k) — 닿을 때까지 기다린다
  await cen('POST', '/__mode', { pid: PID, mode: 'normal' });
  const r0 = await H.savePlayer(P); out.save0 = r0 && r0.ok;
  //   곳간 행 = 문 앞 곳간(원자 모드는 원자 저장 한 번 = 일지 base · 아니면 마을 행)
  Vv.t983Save(vil);
  const g0 = nums(E.storage), b0 = nums(P.inventory);
  out.g0 = g0; out.b0 = b0; out.sv0 = P._saveVer; w(out);
  if (KILL === 'P3a') await cen('POST', '/__mode', { pid: PID, mode: 'hole' });
  if (KILL === 'P3b') await cen('POST', '/__mode', { pid: PID, mode: 'noack' });
  //   P1 · P2: 곳간이 디스크에 드는 쓰기 셋을 감싼다(앞 · 뒤에서 죽음)
  let armed = true;
  for (const fn of ['appendDoorJournal', 'updateVillageState', 'saveVillagesAndMeta']) { const real = st.db[fn]; st.db[fn] = function () {
    if (armed && KILL === 'P1') { out.at = fn; w(out); die(); }
    const r = real.apply(this, arguments);
    if (armed && KILL === 'P2') { out.at = fn; out.g1 = nums(E.storage); out.b1 = nums(P.inventory); out.debtDb = H.t2042().db; w(out); die(); }
    return r; }; }
  // ── 문(같은 동기 턴에서 곳간 커밋 · 사람 저장 보냄) ──
  if (DOOR === 'deliver') H.tryVillageDeliver(P, VID, req, 2);
  else H.tryVillageTradeExec(P, VID, 'wood', 'food', 31, 0, 'food');   // 사기: 나무를 내고 곳간 곡식을 받는다
  armed = false;
  out.g1 = nums(E.storage); out.b1 = nums(P.inventory); out.note = P.notes.slice(-1)[0]; out.sv1 = P._saveVer; out.stat1 = Vv.__t1996.stat(); w(out);
  await sleep(KILL === 'P4' ? 400 : 600);
  out.t2042 = H.t2042(); out.debtRows = H.t2042().db.rows; w(out);
}
async function login(st, H) {
  const out = { mode: 'login', t2042a: H.t2042(), rep: Vv.__t1996.replay() };
  const vil = pickVil(st), AT = Vv.__labProbe._memberProbe.anchorPx(vil);
  out.vid = vil.dbId; out.g = nums(vil.econ.storage);
  if (process.env.T2042_LATE === '1') { const sw = await cen('POST', '/__late', { pid: PID }); out.late = sw; }   // P3c: 삼켜 둔 옛 저장이 이제 닿는다(들어오기 전)
  await cen('POST', '/__mode', { pid: PID, mode: 'normal' });
  const got = await cen('GET', '/player/' + encodeURIComponent(PID)); const row = got && got.player;
  if (!row) { out.err = 'no row'; w(out); return; }
  //   들어옴 = _acceptConnection 의 복원(행 칸 → 가방 · 몸) 그대로 → players.set → 맞춤
  const mk = (row) => { let ext = {}; try { ext = row.inventory_json ? JSON.parse(row.inventory_json) : {}; } catch (e) {} const inv = Object.assign({ wood: row.wood | 0, stone: row.stone | 0 }, ext);
    let raw = {}; try { raw = row.tools_json ? JSON.parse(row.tools_json) : {}; } catch (e) {} const B = H.parseBody(raw, { vitals: true });
    const p = mkP(H, AT, inv); H._bodyInto(p, B, null); p.inventory = inv; return p; };
  const P = mk(row); out.rowSv = P._saveVer; out.bRow = nums(P.inventory);
  H.players.set(P.pid, P);
  out.applied = H._t2042Settle(P); out.bLogin = nums(P.inventory); out.svLogin = P._saveVer;
  //   같은 판 다시 들어옴(얹은 저장이 닿기 전 — 옛 행으로 다시 세운 몸)
  const P2 = mk(row); H.players.set(P2.pid, P2); out.applied2 = H._t2042Settle(P2); H.players.delete(P2.pid);
  await sleep(500);
  const after = await cen('GET', '/player/' + encodeURIComponent(PID)); const ar = after && after.player;
  if (ar) { let ext = {}; try { ext = JSON.parse(ar.inventory_json || '{}'); } catch (e) {} out.bCentral = nums(Object.assign({ wood: ar.wood, stone: ar.stone }, ext)); try { out.svCentral = JSON.parse(ar.tools_json).sv; } catch (e) {} }
  if (process.env.T2042_STALE === '1') out.stale = await cen('POST', '/__late', { pid: PID });   // 삼켜 둔 옛 저장을 얹은 뒤에 보냄
  if (process.env.T2042_STALE === '1') { const a2 = await cen('GET', '/player/' + encodeURIComponent(PID)); const r2 = a2 && a2.player; if (r2) { let ext = {}; try { ext = JSON.parse(r2.inventory_json || '{}'); } catch (e) {} out.bCentral2 = nums(Object.assign({ wood: r2.wood, stone: r2.stone }, ext)); } }
  out.t2042 = H.t2042(); w(out);
}
`);

// ── 가짜 central(T927 몸 버전 거절 · 사람마다 모드: normal · hole(받고 안 씀 · 답 없음) · noack(쓰고 답 없음)) ──
const rows = new Map(), mode = new Map(), swallowed = new Map();
const svOf = (tj) => { try { const v = JSON.parse(tj).sv; return Number.isFinite(+v) ? +v : null; } catch (e) { return null; } };
const write = (id, data) => {
  const p = rows.get(id) || { player_id: id, wood: 0, stone: 0, inventory_json: '{}', tools_json: '{}' };
  const vIn = svOf(data.tools_json), vRow = svOf(p.tools_json);
  if (vIn != null && vRow != null && vIn < vRow) return { ok: false, reason: 'stale', sv: vRow };
  for (const k of ['wood', 'stone', 'tools_json', 'equipped', 'inventory_json', 'hunger', 'thirst', 'last_zone', 'last_x', 'last_y', 'color']) if (data[k] != null) p[k] = data[k];
  rows.set(id, p); return { ok: true };
};
const CEN = http.createServer((req, res) => {
  let s = ''; req.on('data', (c) => s += c); req.on('end', () => {
    const send = (o, code) => { res.writeHead(code || 200, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    let body = {}; try { body = s ? JSON.parse(s) : {}; } catch (e) {}
    if (req.url === '/__mode') { mode.set(body.pid, body.mode); return send({ ok: true }); }
    if (req.url === '/__late') { const L = swallowed.get(body.pid) || []; const rs = L.map((b) => write(body.pid, b)); return send({ n: L.length, rs }); }
    if (req.url.startsWith('/player/') && req.method === 'GET') { const id = decodeURIComponent(req.url.slice(8)); const p = rows.get(id); return p ? send({ player: p }) : send({ error: 'not found' }, 404); }
    if (req.url.startsWith('/player/') && req.method === 'POST') {
      const id = decodeURIComponent(req.url.slice(8)), m = mode.get(id) || 'normal';
      if (m === 'hole') { if (!swallowed.has(id)) swallowed.set(id, []); swallowed.get(id).push(body); return; }   // 받고 안 씀 · 답 없음
      const r = write(id, body); if (m === 'noack') return; return send(r);
    }
    send({ error: 'not found' }, 404);
  });
});

//   ★[T2291] 하루 6시간 + `worldEpoch` 0 ⇒ 현지 자정 창이 벽시계 고정 띠(UTC 04:20 · 10:30 · 16:48 · 22:30 께)에 열려 그 띠에 뜬 판은 훅의 `_t731` 빔을 상한까지 기다렸다(T2286 과 같은 뿌리).
//     ⇒ `lib-day-phase` — 지금이 세계 하루의 0.35 자리에 오는 6시간 곁 하루(env `T2042_PHASE` 로 창 안 재현 · 0.8 꼴).
const DAY = require('./lib-day-phase').dayAt('T2042', 0.35);
const zoneEnv = (db, port, extra) => Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(port), DB_PATH: db, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6',
  CENTRAL_SECRET: 't2042', T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: String(DAY) }, extra || {});
const exitOf = (c, ms) => new Promise((res) => { const k = setTimeout(() => { try { c.kill('SIGKILL'); } catch (e) {} }, ms); c.on('exit', (code, sig) => { clearTimeout(k); res(code == null ? sig : code); }); });
const readJ = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
let PORT = 0, CPORT = 0, nRun = 0;
const run = async (tag, db, extra) => {
  const out = path.join(TMP, tag + '.json'), port = PORT + (nRun++);
  const env = zoneEnv(db, port, Object.assign({ T2042_OUT: out, CENTRAL_URL: 'http://127.0.0.1:' + CPORT }, extra)); env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const log = path.join(TMP, tag + '.log'), lf = fs.openSync(log, 'a');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  //   ★[하네스 린트 ⑬a] 준비 증인 = 훅이 쓴 결과 파일 · 또는 존 종료(스스로 SIGKILL) · 상한 600초
  const code = await exitOf(c, 600000); const r = readJ(out) || {}; r.code = code; r.log = fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : ''; return r;
};
const { DatabaseSync } = require('node:sqlite');
const debtRows = (db) => { const d = new DatabaseSync(db); try { const has = !!d.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='player_door_debt'").get(); return has ? d.prepare('SELECT pid, sv, vid, door, data FROM player_door_debt').all().map((r) => Object.assign({}, r)) : null; } finally { d.close(); } };
const diff = (a, b) => { const bad = []; for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) { const x = (a || {})[k] || 0, y = (b || {})[k] || 0; if (Math.abs(x - y) > 1e-6 * Math.max(1, Math.abs(x), Math.abs(y))) bad.push([k, +(+x).toFixed(4), +(+y).toFixed(4)]); } return bad; };
//   기대: 곳간 · 가방이 둘 다 문 앞(0번) 또는 둘 다 문 뒤(1번)
const judge = (d, l) => {
  if (!d || !l || d.err || l.err) return { verdict: 'err', why: (d && d.err) || (l && l.err) || 'no out' };
  const gOnce = diff(l.g, d.g1).length === 0, gZero = diff(l.g, d.g0).length === 0;
  const bag = l.bCentral || l.bLogin, bOnce = diff(bag, d.b1).length === 0, bZero = diff(bag, d.b0).length === 0;
  const verdict = gOnce && bOnce ? 'once' : gZero && bZero ? 'zero' : gOnce && bZero ? (d.door === 'deliver' ? 'double' : 'vanish') : 'other';
  return { verdict, g: diff(l.g, d.g1), b: diff(bag, d.b1) };
};

(async () => {
  CPORT = require('./lib-port').port(40920); PORT = require('./lib-port').ports(48, 40930);
  await new Promise((r) => CEN.listen(CPORT, '127.0.0.1', r));
  let nPid = 0;
  const chain = async (tag, doorEnv, loginEnv) => {
    const db = path.join(TMP, tag + '.db'), pid = 'u_t2042_' + tag + '_' + (++nPid);
    const base = { T2042_PID: pid };
    const d = await run(tag + '-door', db, Object.assign({ T2042_MODE: 'door' }, base, doorEnv));
    const dDb = fs.existsSync(db) ? debtRows(db) : null;
    const l = await run(tag + '-login', db, Object.assign({ T2042_MODE: 'login' }, base, loginEnv || {}, { T2042_DOOR_DEBT: doorEnv.T2042_DOOR_DEBT || '0', T2042_BAIT: (loginEnv && loginEnv.T2042_BAIT) || doorEnv.T2042_BAIT || '' }));
    return { tag, d, dDb, l, j: judge(d, l), lDb: fs.existsSync(db) ? debtRows(db) : null };
  };
  const ON = { T2042_DOOR_DEBT: '1', T2042_ATOMIC: '1' }, OFF = { T2042_DOOR_DEBT: '0', T2042_ATOMIC: '1' };   // ★[T2050] 켬 기본 — 끔 팔은 '0'
  const jobs = [];
  for (const door of ['deliver', 'buy']) for (const k of ['P1', 'P2', 'P3a', 'P3b', 'P4']) jobs.push(['on-' + door + '-' + k, Object.assign({ T2042_DOOR: door, T2042_KILL: k }, ON)]);
  for (const door of ['deliver', 'buy']) for (const k of ['P1', 'P2', 'P3a', 'P4']) jobs.push(['off-' + door + '-' + k, Object.assign({ T2042_DOOR: door, T2042_KILL: k }, OFF)]);
  jobs.push(['stale-deliver-P3a', Object.assign({ T2042_DOOR: 'deliver', T2042_KILL: 'P3a' }, ON), { T2042_STALE: '1' }]);
  jobs.push(['late-buy-P3c', Object.assign({ T2042_DOOR: 'buy', T2042_KILL: 'P3a' }, ON), { T2042_LATE: '1' }]);
  jobs.push(['row-deliver-P2', { T2042_DOOR: 'deliver', T2042_KILL: 'P2', T2042_DOOR_DEBT: '1', T2042_ATOMIC: '' }]);
  jobs.push(['row-buy-P4', { T2042_DOOR: 'buy', T2042_KILL: 'P4', T2042_DOOR_DEBT: '1', T2042_ATOMIC: '' }]);
  jobs.push(['m1-deliver-P2', Object.assign({ T2042_DOOR: 'deliver', T2042_KILL: 'P2', T2042_BAIT: J(BAITS.m1.slice(1)) }, ON)]);
  jobs.push(['m2-buy-P3b', Object.assign({ T2042_DOOR: 'buy', T2042_KILL: 'P3b', T2042_BAIT: J(BAITS.m2.slice(1)) }, ON)]);
  if (process.env.T2042_ONLY) { const re = new RegExp(process.env.T2042_ONLY); for (let i = jobs.length - 1; i >= 0; i--) if (!re.test(jobs[i][0])) jobs.splice(i, 1); }
  const R = {}; let next = 0;
  const POOL = Math.max(1, +(process.env.T2042_POOL || 6));
  await Promise.all(Array.from({ length: POOL }, async () => { while (next < jobs.length) { const [tag, de, le] = jobs[next++]; R[tag] = await chain(tag, de, le); } }));
  CEN.close();
  if (process.env.T2042_DUMP) console.log(J(R).slice(0, 30000));
  const brief = (x) => x ? J({ v: x.j.verdict, g: x.j.g, b: x.j.b, at: x.d && x.d.at, applied: x.l && x.l.applied, rowSv: x.l && x.l.rowSv, dDebt: x.dDb && x.dDb.length, err: (x.d && x.d.err) || (x.l && x.l.err) || undefined, tail: (x.d && x.d.err) || (x.l && x.l.err) ? String((x.l && x.l.log) || '').slice(-600) : undefined }) : 'none';

  console.log('\n② 켬 · 원자 모드(일지 길)');
  {
    const on = Object.keys(R).filter((k) => k.startsWith('on-'));
    const jr = on.map((k) => [k, R[k].d && R[k].d.stat1 && R[k].d.stat1.journal]);
    ok(on.filter((k) => !k.endsWith('P1') && !k.endsWith('P2')).every((k) => R[k].d && R[k].d.stat1 && R[k].d.stat1.journal >= 1 && R[k].d.save0 === true) && on.filter((k) => k.endsWith('P1') || k.endsWith('P2')).every((k) => R[k].d && R[k].d.at === 'appendDoorJournal'),
      '[상황 · 자명 통과 금지] 켬 문이 일지 길로 곳간을 적었다(P1 · P2 는 일지 쓰기 앞 · 뒤에서 죽음) · 첫 저장은 central 에 닿음', J({ jr, at: on.map((k) => [k, R[k].d && R[k].d.at]) }));
    ok(['deliver', 'buy'].every((d) => { const x = R['on-' + d + '-P2']; return x && x.dDb && x.dDb.length === 1 && x.dDb[0].pid.startsWith('u_t2042_'); }), '[상황] P2 에서 죽은 DB = 빚 줄 한 줄(일지 줄과 같은 트랜잭션)', J(['deliver', 'buy'].map((d) => R['on-' + d + '-P2'] && R['on-' + d + '-P2'].dDb)));
    for (const door of ['deliver', 'buy']) {
      const p1 = R['on-' + door + '-P1'];
      ok(p1 && p1.j.verdict === 'zero', `${door} P1(곳간 커밋 앞) = 거래 0번(가방 · 곳간 문 앞)`, brief(p1));
      for (const k of ['P2', 'P3a', 'P3b', 'P4']) { const x = R['on-' + door + '-' + k]; ok(x && x.j.verdict === 'once', `★★${door} ${k} → 다시 뜸 → 들어옴 = 거래 한 번(가방 = 문 뒤 · 곳간 = 문 뒤 · 두 번 0 · 사라짐 0)`, brief(x)); }
    }
    const p2 = ['deliver', 'buy'].map((d) => R['on-' + d + '-P2']), p3a = ['deliver', 'buy'].map((d) => R['on-' + d + '-P3a']);
    ok([...p2, ...p3a].every((x) => x && x.l && x.l.applied === 1 && x.lDb && x.lDb.length === 0), 'P2 · P3a = 들어올 때 빚 한 줄을 얹고 · 얹은 저장이 닿아 빚 표 0줄', J([...p2, ...p3a].map((x) => x && [x.tag, x.l && x.l.applied, x.lDb && x.lDb.length])));
    const p3b = ['deliver', 'buy'].map((d) => R['on-' + d + '-P3b']);
    ok(p3b.every((x) => x && x.l && x.l.applied === 0 && x.l.rowSv === x.d.sv1 && x.lDb && x.lDb.length === 0), 'P3b(central 이 씀 · 답 전 죽음) = 행 sv = 줄 sv → 얹지 않고 지움', J(p3b.map((x) => x && [x.tag, x.l && x.l.applied, x.l && x.l.rowSv, x.d && x.d.sv1])));
    const p4 = ['deliver', 'buy'].map((d) => R['on-' + d + '-P4']);
    ok(p4.every((x) => x && x.dDb && x.dDb.length === 0 && x.l && x.l.applied === 0), 'P4 = central 답이 빚을 지움(죽기 전 빚 표 0줄) · 들어와도 얹음 0', J(p4.map((x) => x && [x.tag, x.dDb && x.dDb.length, x.d && x.d.t2042 && x.d.t2042.ackRows])));
  }
  console.log('\n③ 끔 팔(지금 길)');
  {
    const v = (k) => R[k] && R[k].j.verdict;
    ok(v('off-deliver-P2') === 'double' && v('off-deliver-P3a') === 'double', '끔 납품 P2 · P3a = 두 번(곳간에 들고 가방에도 남음 · T2031 표 그대로)', J([brief(R['off-deliver-P2']), brief(R['off-deliver-P3a'])]));
    ok(v('off-buy-P2') === 'vanish' && v('off-buy-P3a') === 'vanish', '끔 사기 P2 · P3a = 사라짐(곳간에서 빠지고 가방에 없음)', J([brief(R['off-buy-P2']), brief(R['off-buy-P3a'])]));
    ok(v('off-deliver-P1') === 'zero' && v('off-buy-P1') === 'zero' && v('off-deliver-P4') === 'once' && v('off-buy-P4') === 'once', 'P1 · P4 = 켬과 같은 답(0번 · 한 번)', J(['off-deliver-P1', 'off-buy-P1', 'off-deliver-P4', 'off-buy-P4'].map(v)));
    ok(['off-deliver-P2', 'off-buy-P2', 'off-deliver-P4'].every((k) => R[k] && R[k].dDb === null && R[k].lDb === null), '끔 = 빚 표가 안 생김', J(['off-deliver-P2', 'off-buy-P2', 'off-deliver-P4'].map((k) => R[k] && R[k].dDb)));
  }
  console.log('\n④ 늦게 닿은 옛 저장 · 다시 들어옴');
  {
    const s = R['stale-deliver-P3a'];
    ok(s && s.j.verdict === 'once' && s.l.stale && s.l.stale.n >= 1 && s.l.stale.rs.every((r) => r.ok === false && r.reason === 'stale') && diff(s.l.bCentral2, s.d.b1).length === 0, '★얹은 뒤 삼켰던 옛 저장(작은 sv)이 닿음 = central 이 거절(stale) · 가방 = 거래 한 번 그대로', J({ v: s && s.j.verdict, stale: s && s.l.stale, b2: s && diff(s.l.bCentral2, s.d.b1) }));
    const l = R['late-buy-P3c'];
    ok(l && l.j.verdict === 'once' && l.l.late && l.l.late.n >= 1 && l.l.applied === 0, '★P3c 옛 저장이 다시 뜬 뒤 · 들어오기 전에 닿음 = 행 sv = 줄 sv → 얹지 않음(두 번 0)', J({ v: l && l.j.verdict, late: l && l.l.late, applied: l && l.l.applied }));
    const xs = ['on-deliver-P2', 'on-buy-P3a', 'stale-deliver-P3a'].map((k) => R[k]);
    ok(xs.every((x) => x && x.l && x.l.applied === 1 && x.l.applied2 === 0), '같은 판 다시 들어옴(얹은 저장이 닿기 전 · 옛 행으로 세운 몸) = 다시 안 얹음', J(xs.map((x) => x && [x.tag, x.l && x.l.applied, x.l && x.l.applied2])));
  }
  console.log('\n⑤ 원자 모드 밖(마을 행 길)');
  {
    const a = R['row-deliver-P2'], b = R['row-buy-P4'];
    ok(a && a.d.at === 'updateVillageState' && a.dDb && a.dDb.length === 1 && a.j.verdict === 'once', '★마을 행 길 P2 납품 = 행 쓰기와 같은 트랜잭션의 빚 한 줄 → 거래 한 번', brief(a));
    ok(b && b.j.verdict === 'once' && b.dDb && b.dDb.length === 0, '마을 행 길 P4 = 빚 표 0줄(central 답이 지움)', brief(b));
  }
  ok(Object.values(R).every((x) => x.d && !x.d.err && x.l && !x.l.err && !/★\[T2042\] 빚을 얹다 가방이 모자람/.test(x.l.log || '')), '오류 0 · 모자람 자름 0', J(Object.values(R).filter((x) => !x.d || x.d.err || !x.l || x.l.err).map((x) => [x.tag, x.d && x.d.err, x.l && x.l.err])));
  console.log('\n⑥ 미끼');
  ok(R['m1-deliver-P2'] && R['m1-deliver-P2'].j.verdict !== 'once', `미끼 ${BAITS.m1[0]} ⇒ ② P2 빨강(바꾼 자리 zone-local-db.js appendDoorJournal 한 곳)`, brief(R['m1-deliver-P2']));
  ok(R['m2-buy-P3b'] && R['m2-buy-P3b'].j.verdict !== 'once', `미끼 ${BAITS.m2[0]} ⇒ ② P3b 빨강(두 번 · 바꾼 자리 zone.js _t2042Settle 한 곳)`, brief(R['m2-buy-P3b']));
  console.log(`\n=== T2042: 통과 ${pass} · 실패 ${fail} ===`);
  process.exit(fail ? 1 : 0);
})();
