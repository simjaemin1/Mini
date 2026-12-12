#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T2097 판 자 · 제품 무변)
// T2104 — 서버를 켠 채 얼었다 깨면(노트북 덮음): 봇 준비는 T2097 resume-bot 그대로 → 끄지 않고 ㉠ SIGSTOP N초 → SIGCONT · ㉡ 벽시계만 +N ms(`clock-jump`) · 없음(평시 막힘 자)
// 쓰는 법: node 계측/T2104_2026-12-12/freeze-bot.js <출력 폴더> <A|B> <stop:초 | jump:ms | none:초> <포트 바탕>
// (옛 머리 — T2097 — 실제 접속 길(central + 존 · 계정 이름/비밀번호 소켓)에서 여덟 시간 껐다 켬: A 끔(종전 날 뜀) ↔ B 켬(`T2097_RESUME_AT_STOP=1`).
//   봇: 빈 들로 걸음 → 상추 심기(가을이라 조는 못 심음) → 상자 짓기 · 날고기 3 · 훈제육 3 넣기 → 모닥불 짓기 · 소나무 통나무 넣기(`T1565_FIRE_FUEL=1`)
//   → 존 · central 우아하게 끔(SIGTERM) → 여덟 시간 지난 것으로 다시 띄움(두 프로세스의 벽시계를 `phase-pin` 상수 옮김으로 +8시간 — lib-phase 한 자리)
//   → 다시 접속: welcome(달력 · 세계 시계) · 밭 · 불 · 상자(존 DB) · 상자에서 날고기 · 훈제 하나씩 꺼내 가방 로트(신선도) · 마을 곳간 · 사람(존 로그)
// 쓰는 법: node 계측/T2097_2026-12-12/resume-bot.js <출력 폴더> <A|B>
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const WebSocket = require(path.join(ROOT, 'node_modules/ws'));
const FB = require(path.join(ROOT, 'scripts/fixture-boot'));
const { DatabaseSync } = require('node:sqlite');
const OUT = path.resolve(process.argv[2]), ARM = process.argv[3] || 'A', SHIFT = 8 * 3600000, MODE = String(process.argv[4] || 'none:60'), PBASE = +process.argv[5] || 42030;
const [MK, MV, MJV] = MODE.split(':'), MN = +MV, MJ = +MJV || 0;   // ★[T2120] stopjump:<초>:<ms> = 멈춘 사이에 벽시계 +ms(㉢)
const JF = path.join(OUT, 'jump.txt'), OBS = path.join(__dirname, 'obs.cjs'), CJ = path.join(ROOT, 'scripts', 'clock-jump.js');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(f, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await sleep(150); } return f(); }
const CDB = path.join(OUT, 'c.db'), ZDB = path.join(OUT, 'z.db');
fs.writeFileSync(path.join(OUT, 'jump.txt'), '0');
for (const f of [CDB, ZDB]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
const [CP] = [require(path.join(ROOT, 'scripts/lib-port')).ports(2, PBASE)], ZP = CP + 1;
const PP = path.join(ROOT, 'scripts', 'phase-pin.js');
const procs = []; let bootN = 0;
function boot(file, env, shift) {
  const e = Object.assign({}, process.env, env, { T2104_JUMP_FILE: JF, NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + CJ + (file === 'zone.js' ? ' --require ' + OBS : '')).trim() }, shift ? { T1299_PHASE_HOUR: '0', T1299_PHASE_OFF: String(shift), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require ' + PP + ' --require ' + CJ + (file === 'zone.js' ? ' --require ' + OBS : '')).trim() } : {});
  const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(OUT, file + '.' + (bootN++) + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p;
}
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const INV = 'item_chest:1,item_campfire:1,pine_log:3,meat_raw:3,smoked_meat:3,seed_lettuce:2';
const CENV = { PORT: String(CP), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' };
const ZENV = { PORT: String(ZP), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_HOST: 'localhost', CENTRAL_PORT: String(CP), CENTRAL_URL: `http://localhost:${CP}`, ENABLED_ZONES: 'hanbando',
  ZONE_TEST_INV: INV, T1565_FIRE_FUEL: '1', ...(ARM === 'B' ? { T2097_RESUME_AT_STOP: '1' } : {}) };
const rec = { mode: MODE, arm: ARM, inv: INV, steps: [], err: null };
// ★[T2102] 마을 곳간 — 존 DB villages.econ_state.storage 의 먹을 것(열량 정본 `server/kcal` isFoodRes) 합 · 곡식(3,500 kcal/kg) 환산 kg · 사람 합
const KC = require(path.join(ROOT, 'server/kcal'));
function granary() { const d = new DatabaseSync(ZDB, { readOnly: true }); try { let kcal = 0, food = 0, pop = 0, day = null, n = 0;
  for (const r of d.prepare('SELECT econ_state, population, day FROM villages').all()) { n++; pop += r.population | 0; day = r.day; let e = null; try { e = JSON.parse(r.econ_state); } catch (x) {} const st = e && e.storage || {};
    for (const [k, v] of Object.entries(st)) if (KC.isFoodRes(k) && v > 0) { kcal += v * KC.kcalPerKg(k); food += v; } }
  return { villages: n, pop, day, foodKg: +food.toFixed(1), grainEqKg: +(kcal / 3500).toFixed(1) }; } finally { d.close(); } }
const save = () => fs.writeFileSync(path.join(OUT, 'rec.json'), JSON.stringify(rec, null, 1));
function connect() {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ username: 'botT2097', password: 'pw2097pw', color: '#a05a20' });
    const ws = new WebSocket(`ws://localhost:${ZP}/?${q}`);
    const C = { ws, me: null, inv: {}, lots: null, notices: [], added: [], upd: [], W: null, types: {}, calMsgs: [] };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (C.tally) { C.types[m.type] = (C.types[m.type] || 0) + 1; if (m.calendar || m.worldClock || m.day != null) C.calMsgs.push({ t: m.type, s: +((Date.now() - C.tally) / 1000).toFixed(1), cal: m.calendar && m.calendar.label, wc: m.worldClock, day: m.day }); }
      if (m.type === 'welcome') { const sf = m.self || m; C.me = { x: sf.x, y: sf.y }; if (m.inventory) C.inv = Object.assign({}, m.inventory);
        C.W = { calendar: m.calendar, worldClock: m.worldClock, lots: m.lots, simVillagesN: Array.isArray(m.simVillages) ? m.simVillages.length : null,
          simPop: Array.isArray(m.simVillages) ? m.simVillages.reduce((s, v) => s + (+v.pop || +v.population || (v.npcs ? v.npcs.length : 0) || 0), 0) : null,
          granStocks: m.granStocks ? JSON.stringify(m.granStocks).slice(0, 400) : null, mine: (m.buildings || []).filter((b) => b.ownerId === 'botT2097' || b.owner_id === 'botT2097' || b.ownerName === 'botT2097').map((b) => ({ id: b.id, type: b.type, data: b.data })) };
        clearTimeout(to); setTimeout(() => resolve(C), 2500); }
      else if (m.type === 'notice') C.notices.push(String(m.text || ''));
      else if (m.type === 'inventory') { C.inv = Object.assign({}, m.inventory || {}); if (m.lots) C.lots = m.lots; }
      else if (m.type === 'building_added' && m.building) C.added.push(m.building);
      else if (m.type === 'building_updated' && m.building) C.upd.push(m.building);
    });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
const close = (C) => { try { clearInterval(C.beat); C.ws.close(); } catch (e) {} };
const zq = (sql, ...a) => { const d = new DatabaseSync(ZDB, { readOnly: true }); try { return d.prepare(sql).all(...a); } finally { d.close(); } };
const mine = () => zq('SELECT id, type, data FROM buildings WHERE owner_id = ?', 'botT2097').map((r) => { let d = {}; try { d = JSON.parse(r.data || '{}'); } catch (e) {} return { type: r.type, data: d }; });
const gday = (W) => W && W.worldClock ? { day: Math.floor((W.worldClock.serverNow - W.worldClock.epoch) / W.worldClock.dayLengthMs), epoch: W.worldClock.epoch } : null;
async function step(C, name, fn) { const n0 = C.notices.length; const r = await fn(); await sleep(1200); const s = { name, r, notices: C.notices.slice(n0).slice(0, 6), inv: Object.assign({}, C.inv) }; rec.steps.push(s); save(); return s; }
async function walk(C, TX, TY) {
  let q = 0;
  for (let leg = 0; leg < 8; leg++) {
    const d = Math.hypot(TX - C.me.x, TY - C.me.y); if (d < 40) break;
    const n = Math.min(450, Math.ceil(d / (64 / 30 * 0.4)));
    for (let i = 0; i < n; i++) { send(C, { type: 'input', seq: ++q, vx: (TX - C.me.x) / d, vy: (TY - C.me.y) / d }); await sleep(1000 / 30); }
    for (let i = 0; i < 20; i++) { send(C, { type: 'input', seq: ++q, vx: 0, vy: 0 }); await sleep(1000 / 30); }
    await sleep(800); close(C); await sleep(2500); C = await connect();
  }
  return C;
}
const zoneLogPop = (f) => { const s = fs.readFileSync(f, 'utf8'); const j = [...s.matchAll(/날 뜀 (\d+)/g)].map((m) => +m[1]); const t = (/T2097\] 멈춘 날에서 잇기 — [^\n]*/.exec(s) || [''])[0]; return { jump: j.length ? j[j.length - 1] : null, t2097: t, unc: (s.match(/uncaughtException/g) || []).length }; };
(async () => {
  let c = boot('central.js', CENV, 0);
  let cu = await FB.waitUp(c, /central server up on/, { name: 'central' }); if (!cu.ok) throw new Error('central ' + cu.why);
  let z = boot('zone.js', ZENV, 0);
  let zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); if (!zu.ok) throw new Error('zone ' + zu.why);
  await sleep(3000);
  let C = await connect();
  C = await walk(C, 31280, 60976);
  rec.me = C.me; rec.W0 = C.W; rec.g0 = gday(C.W);
  await step(C, '심기 상추', async () => { const n0 = C.notices.length; send(C, { type: 'plant', crop: 'lettuce' }); await waitFor(() => C.notices.length > n0, 8000); });
  const OFFS = [[64, 0], [-64, 0], [0, 64], [0, -64], [64, 64], [-64, 64], [64, -64], [-64, -64]];
  const used = new Set();
  async function place(item, type) { for (const [dx, dy] of OFFS) { const k = dx + ',' + dy; if (used.has(k)) continue; const a0 = C.added.length, n0 = C.notices.length;
    send(C, { type: 'place_building', itemType: item, floor: 0, atX: Math.round(C.me.x + dx), atY: Math.round(C.me.y + dy) });
    await waitFor(() => C.added.slice(a0).some((o) => o.type === type) || C.notices.length > n0, 8000);
    const b = C.added.slice(a0).find((o) => o.type === type); if (b) { used.add(k); return b; } } return null; }
  let chest = null, fire = null;
  await step(C, '상자 짓기', async () => { chest = await place('item_chest', 'chest'); return chest && chest.id; });
  await step(C, '날고기 · 훈제 넣기', async () => { if (!chest) return 'no chest'; for (const it of ['meat_raw', 'smoked_meat']) { const i0 = JSON.stringify(C.inv); send(C, { type: 'chest_put', buildingId: chest.id, item: it, amount: 3 }); await waitFor(() => JSON.stringify(C.inv) !== i0, 8000); } });
  await step(C, '모닥불 짓기', async () => { fire = await place('item_campfire', 'campfire'); return fire && fire.id; });
  await step(C, '통나무 넣기', async () => { if (!fire) return 'no fire'; const n0 = C.notices.length; send(C, { type: 'fire_feed', id: fire.id, item: 'pine_log' }); await waitFor(() => C.notices.length > n0, 8000); });
  rec.before = mine(); rec.g1 = gday(C.W); save();
  // 끄지 않는다 — 손님을 붙인 채로 얼린다
  let closed = null; const t0b = Date.now(); C.ws.on('close', (code) => { if (!closed) closed = { code, sAfterWake: wakeAt ? +((Date.now() - wakeAt) / 1000).toFixed(1) : null, sAfterStart: +((Date.now() - t0b) / 1000).toFixed(1) }; });
  let wakeAt = 0; await sleep(5000);
  const zl = () => path.join(OUT, 'zone.js.1.log');
  const lines0 = fs.readFileSync(zl(), 'utf8').split('\n').length;
  rec.freezeAt = Date.now();
  if (MK === 'stop') { z.kill('SIGSTOP'); c.kill('SIGSTOP'); await sleep(MN * 1000); c.kill('SIGCONT'); z.kill('SIGCONT'); }
  else if (MK === 'jump') { fs.writeFileSync(JF, String(MN)); }
  else if (MK === 'stopjump') { z.kill('SIGSTOP'); c.kill('SIGSTOP'); await sleep(3000); fs.writeFileSync(JF, String(MJ)); await sleep(MN * 1000 - 3000); c.kill('SIGCONT'); z.kill('SIGCONT'); }
  else await sleep(MN * 1000);
  wakeAt = Date.now(); rec.wakeAt = wakeAt; const nW = C.notices.length; C.tally = wakeAt;
  await sleep(90000);
  rec.closed = closed; rec.stayed = !closed && C.ws.readyState === 1; rec.wakeNotices = C.notices.slice(nW).slice(0, 12); rec.wakeTypes = C.types; rec.wakeCal = C.calMsgs.slice(0, 12);
  close(C); await sleep(1500);
  C = await connect(); rec.W2 = C.W; rec.g2 = gday(C.W); await sleep(8000);
  rec.after = mine(); rec.upd2 = C.upd.filter((b) => [fire && fire.id, chest && chest.id].includes(b.id)).map((b) => ({ id: b.id, data: b.data }));
  if (chest) for (const it of ['meat_raw', 'smoked_meat']) { const i0 = JSON.stringify(C.inv); send(C, { type: 'chest_take', buildingId: chest.id, item: it, amount: 1 }); await waitFor(() => JSON.stringify(C.inv) !== i0, 8000); await sleep(800); }
  rec.lots2 = C.lots; rec.inv2 = C.inv; close(C); save();
  // 존 로그 — 깬 뒤 줄만
  const L = fs.readFileSync(zl(), 'utf8').split('\n'), pre = L.slice(0, lines0), post = L.slice(lines0);
  const js = (arr, tag) => arr.map((l) => { const m = l.match(new RegExp('T2104O ' + tag + ' (\\{.*\\})')); return m ? JSON.parse(m[1]) : null; }).filter(Boolean);
  const sPre = js(pre, 's'), sPost = js(post, 's'), bPre = js(pre, 'b'), bPost = js(post, 'b');
  const econSeq = []; for (const x of sPost) if (!econSeq.length || econSeq[econSeq.length - 1].econ !== x.econ) econSeq.push({ econ: x.econ, s: +((x.rt - wakeAt) / 1000).toFixed(1) });
  rec.obs = { pre: sPre[sPre.length - 1] || null, post0: sPost.find((x) => x.rt >= wakeAt + 500) || null, postLast: sPost[sPost.length - 1] || null, econSeq,
    maxBlockPre: bPre.reduce((m, x) => Math.max(m, x.ms), 0), blocksPost: bPost.map((x) => ({ s: +((x.rt - wakeAt) / 1000).toFixed(1), ms: x.ms })),
    errs: post.filter((l) => /uncaught|TypeError|RangeError|Error:/.test(l)).slice(0, 8), jumpLines: post.filter((l) => /날 뜀|T2097|T2104/.test(l) && !/T2104O/.test(l)).slice(0, 8) };
  save();
  // 그 뒤 저장 · 다시 띄움이 깨끗한가 — 우아한 종료 → 같은 시계로 다시 띄움
  z.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); rec.exit1 = z.exitCode;
  c.kill('SIGTERM'); await new Promise((r) => c.exitCode != null ? r() : c.on('exit', r));
  const RS = MK === 'jump' ? MN : MK === 'stopjump' ? MJ : 0; if (RS) fs.writeFileSync(JF, '0');   // 다시 띄운 프로세스는 처음부터 뛴 벽시계(phase-pin 상수)로
  c = boot('central.js', CENV, RS); cu = await FB.waitUp(c, /central server up on/, { name: 'central' });
  z = boot('zone.js', ZENV, RS); zu = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 }); rec.reboot = { ok: zu.ok, ms: zu.ms };
  await sleep(20000);
  rec.z3 = zoneLogPop(path.join(OUT, 'zone.js.' + (bootN - 1) + '.log'));
  { const s3 = js(fs.readFileSync(path.join(OUT, 'zone.js.' + (bootN - 1) + '.log'), 'utf8').split('\n'), 's'); rec.obs3 = s3[s3.length - 1] || null; }
  // ★[T2120] 하루 더 — 다시 띄운 세계의 벽시계를 +1날(24분) 뛰어 마감 한 번 뒤에도 달력 ↔ 공식 차가 그대로인가
  if (process.env.T2120_DAY_MORE !== '0') { fs.writeFileSync(JF, String(24 * 60000)); await sleep(30000); const s4 = js(fs.readFileSync(path.join(OUT, 'zone.js.' + (bootN - 1) + '.log'), 'utf8').split('\n'), 's'); rec.obs4 = s4[s4.length - 1] || null;
    const C4 = await connect().catch((e) => null); if (C4) { rec.W4cal = C4.W && C4.W.calendar && C4.W.calendar.label; rec.g4 = gday(C4.W); close(C4); } }
  z.kill('SIGTERM'); await new Promise((r) => z.exitCode != null ? r() : z.on('exit', r)); rec.exit2 = z.exitCode; c.kill('SIGTERM'); await sleep(1500);
  rec.gran = granary(); save();
  console.log(JSON.stringify({ mode: MODE, arm: ARM, stayed: rec.stayed, closed: rec.closed, g1: rec.g1, g2: rec.g2, obs: { pre: rec.obs.pre, post0: rec.obs.post0, postLast: rec.obs.postLast, econSeq: rec.obs.econSeq.slice(0, 12), maxBlockPre: rec.obs.maxBlockPre, blocksPost: rec.obs.blocksPost.slice(0, 10), errs: rec.obs.errs, jumpLines: rec.obs.jumpLines }, reboot: rec.reboot, z3: rec.z3, obs3: rec.obs3, obs4: rec.obs4, W4cal: rec.W4cal, g4: rec.g4, wakeNotices: rec.wakeNotices, wakeTypes: rec.wakeTypes, wakeCal: rec.wakeCal, W2cal: rec.W2 && rec.W2.calendar && rec.W2.calendar.label, exit: [rec.exit1, rec.exit2] }));
  process.exit(0);
})().catch((e) => { rec.err = String(e && e.stack || e); save(); console.error(e); process.exit(1); });
