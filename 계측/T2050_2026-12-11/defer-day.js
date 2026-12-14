#!/usr/bin/env node
// T2050 덧(제품 무변 · 러너 밖): 마감 중 미뤄진 곳간 쓰기(반대쪽 틈 · T2042 회부 2)가 하루에 얼마나 열리나.
//   존 하나(test-t2042 판틀 · 하루 = 운영 길이 · 가짜 central) · 봇(훅 안 가짜 사람) 하나가 1분마다 납품 + 사기.
//   센다: ① 문마다 그 순간 마감 중(`tickJobs` · `_t731`)이었나 · 곳간 쓰기가 미뤄졌나(문 안에서 마을 행 · 일지 쓰기 0) · 미뤄진 몫이 디스크에 들기까지 ms
//         ② 하루 동안 마감 창(`tickJobs` 참) 열림 수 · 길이(20 ms 표본) — 1분 봇이 아닌 "아무 때나 문" 의 확률을 보려고.
// 쓰는 법: node 계측/T2050_2026-12-11/defer-day.js <출력 폴더> [분=26]
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.resolve(process.argv[2]), MIN = +(process.argv[3] || 26);
fs.mkdirSync(OUT, { recursive: true });
const DB = path.join(OUT, 'w.db'); for (const s of ['', '-wal', '-shm']) try { fs.unlinkSync(DB + s); } catch (e) {}
const HOOK = path.join(OUT, 'hook.js');
fs.writeFileSync(HOOK, `'use strict';
const fs = require('fs'); const OUT = process.env.DD_OUT, MIN = +process.env.DD_MIN;
if (!OUT || !/zone\\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let Vv = null, done = false, Bd = null;   // DD_ATOMIC=1 = 도적 점검 문을 참으로(원자 모드 · 일지 길)
const t = setInterval(() => {
  if (done) return; if (!Vv) Vv = find(/[\\\\/]server[\\\\/]villages\\.js$/);
  if (process.env.DD_ATOMIC === '1') { if (!Bd) Bd = find(/[\\\\/]server[\\\\/]bandits\\.js$/); if (Bd) Bd.t1544NeedsCheckpoint = () => true; }
  if (!Vv || !Vv.__t1551) return; const st = Vv.__t1551.st(); if (!st.ready || !st.world || !st.db || st.tickJobs || st._t731) return;
  const Zm = find(/[\\\\/]server[\\\\/]zone\\.js$/); if (!Zm || !Zm.__testBind) return; const H = Zm.__testBind();
  done = true; clearInterval(t); go(st, H);
}, 50);
function go(st, H) {
  const R = { t0: Date.now(), dayMs: st.dayMs, doors: [], win: [], defer: [] };
  const VS = st.villages.filter((v) => v.econ && Number.isFinite(v.dbId)), vil = VS.slice().sort((a, b) => (b.econ.npcs.length - a.econ.npcs.length) || (a.dbId - b.dbId))[0], VID = vil.dbId;
  const AT = Vv.__labProbe._memberProbe.anchorPx(vil), E = vil.econ, today = H.zoneGameDay();
  for (const r of ['food', 'wood']) if (E.storage[r] != null) E.storage[r] = (+E.storage[r] || 0) + 4000;
  const P = { pid: 'p_dd', playerId: 'u_t2050_dd', name: 'dd', persistent: true, x: AT.x, y: AT.y, floor: 0, hp: 100, maxHp: 100, hunger: 50, thirst: 100, inventory: { food: 3000, wood: 3000 }, toolItems: [], equipment: [], equipSlots: {}, craftSkill: {}, oreLedger: {}, oreCarry: {}, dishes: [], lots: {}, isNpc: false, isDown: false, vx: 0, vy: 0, color: '#888', ws: { readyState: 1, send(m) { try { const o = JSON.parse(m); if (o.type === 'notice') notes.push(o.text); } catch (e) {} } } };
  const notes = [];
  H.Lots.moveIn(P, 'food', [{ d: today - 1, n: 3000, e: 0, t: today }], today, 0, 'carry'); H.players.set(P.pid, P);
  // 마을 행 쓰기를 본다(미뤄진 몫이 디스크에 드는 때)
  let writes = 0; const pend = [];
  for (const fn of ['appendDoorJournal', 'updateVillageState', 'saveVillagesAndMeta']) { const real = st.db[fn]; st.db[fn] = function (a, b) {
    const r = real.apply(this, arguments); writes++;
    const ids = fn === 'saveVillagesAndMeta' ? (a || []).map((x) => x.id | 0) : fn === 'appendDoorJournal' ? [b | 0] : [a | 0];
    for (let i = pend.length - 1; i >= 0; i--) if (ids.includes(pend[i].vid)) { R.defer.push({ door: pend[i].door, ms: Date.now() - pend[i].at, by: fn }); pend.splice(i, 1); }
    return r; }; }
  // 마감 창 표본
  let open = 0, wins = 0, o2 = 0; R.winTj = []; const samp = setInterval(() => { const tjOn = !!st.tickJobs; if (tjOn && !o2) o2 = Date.now(); else if (!tjOn && o2) { R.winTj.push(Date.now() - o2); o2 = 0; } const on = !!(st.tickJobs || st._t731); if (on && !open) { open = Date.now(); wins++; } else if (!on && open) { R.win.push(Date.now() - open); open = 0; } }, 20);
  let req = null; const L = st.ledger, DEP = new Set(Object.values(Vv.playerVillageDepositMap() || {}));
  const ensureReq = () => { if (req && L.detOf(VID, req)) return; req = null; for (const r of ['wood', 'food', 'stone', 'hide']) { if (!DEP.has(r)) continue; const q = { vid: VID, item: r, qty: 1000, filled: 0, rewItem: null, rewQty: 0, day: st.world.day | 0 }; try { if (L.loadRequest(VID, q)) { const d = L.detOf(VID, r); if (d) d.short = true; req = r; break; } } catch (e) {} } };
  const t9 = () => { const x = Vv.tickPerf().t983 || {}; return { n: x.n | 0, skip: x.skipClose | 0 }; };
  const door = (name, fn) => { const w0 = writes, a = t9(), tj = !!st.tickJobs, c7 = !!st._t731, at = Date.now(), nn = notes.length; fn(); const b = t9(); const deferred = b.skip > a.skip; R.doors.push({ name, at: at - R.t0, tj, c7, wrote: writes > w0, t983: b.n - a.n, deferred, day: st.world.day | 0, note: String(notes[nn] || '').slice(0, 60) }); if (deferred) pend.push({ vid: VID, door: name, at }); };
  const step = () => {
    ensureReq(); const it = req ? ((L.deliverable.items.get(req) || [req])[0]) : null; if (it) P.inventory[it] = (P.inventory[it] || 0) + 2;
    if (req) door('deliver', () => H.tryVillageDeliver(P, VID, req, 2));
    door('buy', () => H.tryVillageTradeExec(P, VID, 'wood', 'food', 31, 0, 'food'));
    door('sell', () => H.tryVillageTradeExec(P, VID, 'food', 'wood', 6, 0, 'food'));
  };
  step(); const iv = setInterval(step, 60000);
  const dump = () => { R.wins = wins; R.pendLeft = pend.length; R.t2042 = H.t2042(); fs.writeFileSync(OUT, JSON.stringify(R)); };
  setInterval(dump, 30000);
  setTimeout(() => { clearInterval(iv); clearInterval(samp); dump(); process.exit(0); }, MIN * 60000);
}
`);
const CEN = http.createServer((req, res) => { let s = ''; req.on('data', (c) => s += c); req.on('end', () => { res.writeHead(req.url.startsWith('/player/') && req.method === 'POST' ? 200 : 404, { 'content-type': 'application/json' }); res.end(req.method === 'POST' ? '{"ok":true}' : '{}'); }); });
const CP = 40840 + (process.pid % 7);
CEN.listen(CP, '127.0.0.1', () => {
  const env = Object.assign({}, process.env, { ZONE_ID: 'hanbando', PORT: String(40830 + (process.pid % 7)), DB_PATH: DB, ENABLE_VILLAGES: '1', VILLAGE_MAX: '6', CENTRAL_URL: 'http://127.0.0.1:' + CP, CENTRAL_SECRET: 'dd',
    T315_MAPBEDS: '0', VILLAGE_NPC_CAP: '1', T640_BOOT_SLICE: '0', ENABLE_WILDLIFE: '0', DD_OUT: path.join(OUT, 'defer.json'), DD_MIN: String(MIN), DD_ATOMIC: process.env.DD_ATOMIC || '' });
  env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + HOOK).trim();
  const lf = fs.openSync(path.join(OUT, 'zone.log'), 'w');
  const c = spawn(process.execPath, [path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', lf, lf] }); fs.closeSync(lf);
  const k = setTimeout(() => c.kill('SIGKILL'), (MIN + 10) * 60000);
  c.on('exit', () => { clearTimeout(k); CEN.close();
    let R = null; try { R = JSON.parse(fs.readFileSync(path.join(OUT, 'defer.json'), 'utf8')); } catch (e) { console.log('no result'); return; }
    const W = R.win.slice().sort((a, b) => a - b), q = (p) => W.length ? W[Math.min(W.length - 1, Math.floor(p * W.length))] : null;
    const sumW = W.reduce((a, b) => a + b, 0);
    console.log(JSON.stringify({ atomic: process.env.DD_ATOMIC === '1', journal: R.t2042 ? undefined : undefined, dayMs: R.dayMs, doors: R.doors.length, inTickJobs: R.doors.filter((d) => d.tj).length, inT731: R.doors.filter((d) => d.c7).length, t983: R.doors.reduce((a, d) => a + d.t983, 0), failed: R.doors.filter((d) => !d.t983 && !d.deferred).map((d) => d.name + ':' + d.note).slice(0, 5), winTj: R.winTj, deferred: R.doors.filter((d) => d.deferred).length, defer: R.defer, pendLeft: R.pendLeft,
      days: [...new Set(R.doors.map((d) => d.day))], windows: R.wins, winMs: { n: W.length, p50: q(0.5), p90: q(0.9), max: W.length ? W[W.length - 1] : null, sum: sumW, frac: +(sumW / (MIN * 60000)).toFixed(4) } }, null, 1)); });
});
