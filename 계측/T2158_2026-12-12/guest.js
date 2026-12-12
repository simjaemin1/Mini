#!/usr/bin/env node
// [T2158] T2146 판틀 그대로 + 「지금 할 일」 칸의 줍기 앞 한 줄(`landLine`)이 새로 뜬 때마다 out.landLines(초 · 글 · 마을) · ZDB 이름만 t2158
// === 계측/T2138_2026-12-12/guest.js — T2135 손님 판(first.js)을 그대로 옮기고 「지금 할 일」 칸의 새 걸음(제작 [K] · 손에 들기 [I] · [J])을 따르는 규칙 R6 ~ R8 을 더했다 (T2138 · 판틀) ===
//   R6 칸이 "제작 창에서 X를 만드십시오 … [K]" → K 로 제작 창을 열고 X 줄의 「제작」 단추를 누른다(안 보이면 갈래 탭을 하나씩) · R7 "X를 손에 들어야 … [I]" → I 로 가방을 열고 X 줄을 누른다
//   R8 "[J] 키를 누르면 모닥불을 놓습니다" → J · 칸 글이 바뀐 때마다 한 줄(들어온 뒤 실제 초 · 하늘 시각 · 칸 글) = out.steps · `--nopick` = 시작 마을을 안 고르고 들어가기(입장만)
//   준비: node first.js --prep            → 새 세계 첫 부팅 DB 를 만들고 `UPDATE villages SET day=320`(S4 T2125 꼴) → base320.db
//   밤:   node first.js --night <base|wind> --outdir DIR
//     존 env: VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 E2E_GIVE=1(쓰러짐 덧의 부활 단추 외에는 안 씀 · 순간이동 = 걸음 대신) + lib-epoch-pin
//       (E2E_NOW_SHIFT_MS = 띄울 때 그 마을 현지 몫이 해 지기 두 시간 앞보다 조금 이르게 · E2E_WORLD_EPOCH = 날 320 + 그 몫 — S4 launch.js 식) + hook.cjs(몸 ctx 줄 · 날 밀기 0)
//     손님 규칙(화면이 시킨 것만 — 보고 §규칙):
//       R1 「지금 할 일」 칸(#onbNext)에 단추가 보이면 누른다 · 화살(목표)이 있으면 그 쪽으로 걷는다(64 px/초 = MOVE_SPEED · 순간이동을 걸음 몫으로 쪼갬)
//          · 글이 "E 키로 … 베십시오/캐십시오"면 목표 곁에서 E 를 누르고 있는다.
//       R2 알림 · 촌장 말 · 풀이 글에 "<키> 키로 … 모닥불/불"이 있으면 그 키를 누른다(그 말이 없으면 불을 놓지 않는다).
//       R3 "불 곁으로" 말을 들으면 손님 화면이 아는 가장 가까운 불(모닥불 · 화덕 건물)로 걷는다(없으면 그대로).
//       R4 쓰러지면 덧: 넉 장(쓰러진 순간 · 갈래 창 · 기다림 · 깬 순간) — 갈래는 첫 단추.
//     현지 30분(실제 30초)마다 한 줄: 화면이 새로 한 말 · 그 말로 한 일 · 체력 · 몸 추위(서버 줄) · 가진 것.
'use strict';
const path = require('path'), fs = require('fs');
const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot'));
const FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const C = require(path.join(ROOT, 'server', 'zone-config'));
const argv = process.argv; const arg = (k, d) => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CPORT = 3010, ZPORT = 3020, DAY = C.WORLD.dayLengthMs, D = 320;
const HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const BASE = process.argv.includes('--shelter') ? path.join('/tmp', 't2138-base320sh.db') : path.join('/tmp', 't2135-base320.db');   // [PM 덧 판] `--shelter` = 쉼터 백필이 지난 세계(`--prep-shelter` 로 만듦)
const procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(file, env, outdir) { const p = spawn(process.execPath, [file], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const log = fs.createWriteStream(path.join(outdir, path.basename(file) + '.log')); p.stdout.pipe(log); p.stderr.pipe(log); procs.push(p); return p; }
const SUNSET = C.WORLD.dayPhaseRatio;            // 현지 몫(해 뜸 0)에서 해 짐
const ENTER = SUNSET - 2 / 24;                    // 해 지기 두 시간 앞

async function prep() {
  const od = '/tmp/t2135-prep'; fs.mkdirSync(od, { recursive: true });
  const zdb = '/tmp/t2135-prep-zone.db', cdb = '/tmp/t2135-prep-central.db';
  for (const f of [zdb, cdb]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  const c = boot(path.join(ROOT, 'server', 'central.js'), { PORT: String(CPORT), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, od);
  const z = boot(path.join(ROOT, 'server', 'zone.js'), { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_URL: `http://localhost:${CPORT}`, ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, od);
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const { rows } = await FX.waitVillages(zdb);
  await sleep(8000);
  for (const p of procs) { try { p.kill('SIGTERM'); } catch (e) {} } await sleep(4000); for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  const { DatabaseSync } = require('node:sqlite');
  const d = new DatabaseSync(zdb); d.exec('PRAGMA wal_checkpoint(TRUNCATE)'); const r = d.prepare('UPDATE villages SET day = ?').run(D); d.close();
  fs.copyFileSync(zdb, BASE);
  console.log('@@prep', JSON.stringify({ villages: rows.length, updated: r.changes, base: BASE }));
}

// [PM 덧 판] 첫 날 마감 뒤 꼴 — base320 세계를 띄워 쉼터 백필(`/shelterdbg?scan=1` = `_shelterBackfill` · 날 마감이 부르는 문과 같음)을 다 채운 뒤 뜬다
async function prepShelter() {
  const od = '/tmp/t2138-prepsh'; fs.mkdirSync(od, { recursive: true });
  const zdb = '/tmp/t2138-prepsh-zone.db', cdb = '/tmp/t2138-prepsh-central.db', OUTB = '/tmp/t2138-base320sh.db';
  for (const f of [zdb, cdb]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  fs.copyFileSync('/tmp/t2135-base320.db', zdb);
  const c = boot(path.join(ROOT, 'server', 'central.js'), { PORT: String(CPORT), DB_PATH: cdb, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, od);
  const z = boot(path.join(ROOT, 'server', 'zone.js'), { PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: zdb, CENTRAL_URL: `http://localhost:${CPORT}`, ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, od);
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const get = (u) => new Promise((res) => { require('http').get(`http://localhost:${ZPORT}${u}`, (r) => { let s = ''; r.on('data', (b) => { s += b; }); r.on('end', () => { try { res(JSON.parse(s)); } catch (e) { res(null); } }); }).on('error', () => res(null)); });
  let r = null;
  for (let k = 0; k < 40; k++) { r = await get('/shelterdbg?scan=1'); await sleep(3000); r = await get('/shelterdbg'); if (r && r.n && r.withShelter >= r.n) break; }
  await sleep(4000);
  for (const p of procs) { try { p.kill('SIGTERM'); } catch (e) {} } await sleep(5000); for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} }
  const { DatabaseSync } = require('node:sqlite');
  const d = new DatabaseSync(zdb); d.exec('PRAGMA wal_checkpoint(TRUNCATE)'); const nSh = d.prepare("SELECT count(*) AS n FROM village_buildings WHERE type = 'shelter'").get().n; d.close();
  fs.copyFileSync(zdb, OUTB);
  console.log('@@prep-shelter', JSON.stringify({ n: r && r.n, withShelter: r && r.withShelter, dbShelters: nSh, base: OUTB }));
}

async function night(which, OUTDIR) {
  fs.mkdirSync(OUTDIR, { recursive: true });
  const Wind = require(path.join(ROOT, 'server', 'wind')), Terr = require(path.join(ROOT, 'server', 'terrain'));
  Wind.bindTerrain({ isRock: (x, y) => { if (x < 0 || y < 0 || x >= 70016 || y >= 130016) return false; return Terr.isRockCellLocal('hanbando', Math.floor(x / 32) * 32 + 16, Math.floor(y / 32) * 32 + 16); },
    forestMult: (x, y) => { try { return Terr.getForestMultiplier('hanbando', x, y); } catch (e) { return 1; } } });
  const VIL = JSON.parse(fs.readFileSync(path.join(__dirname, 'villages.json'), 'utf8'));
  const expV = (v) => { let s = 0, n = 0; for (let a = -3; a <= 3; a += 3) for (let b = -3; b <= 3; b += 3) { const x = (v.cx + a) * 32 + 16, y = (v.cy + b) * 32 + 16; s += Math.min(Wind.exposureAt(x, y, 0, 0) || 0, Wind.exposureAt(x, y, 1, 0) || 0); n++; } return s / n; };
  const VE = VIL.map((v) => ({ id: v.id, name: v.name, cx: v.cx, cy: v.cy, e: +expV(v).toFixed(3) }));
  const windV = VE.slice().sort((a, b) => b.e - a.e)[0];
  const spawnX = 30864;   // S4 T2125 본판 손님 첫 자리(농촌22 곁) — 같은 세계 시드 · 같은 자리
  const refX = which === 'wind' ? HZ.worldOffsetX + windV.cx * 32 + 16 : HZ.worldOffsetX + spawnX;
  // 밀 몫 — 띄우는 순간 그 자리 현지 몫이 ENTER − 0.09(≈ 실제 130초 앞 · 부팅 + 입장 몫)
  const now0 = Date.now(), want = ENTER - 0.09;
  const cur = C.localPhase(refX, now0); const shift = Math.round((((want - cur) % 1) + 1) % 1 * DAY);
  const nowS = now0 + shift, L = C.localPhase(XC, nowS), epoch = Math.round(nowS - (D + L) * DAY);
  const pre = `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')} -r ${path.join(__dirname, 'hook.cjs')}`;
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' ' + pre).trim() };
  const ZDB = `/tmp/t2158-zone-${which}.db`, CDB = `/tmp/t2158-central-${which}.db`, BODY = path.join(OUTDIR, 'body.jsonl'), HARM = path.join(OUTDIR, 'harm.jsonl');
  for (const f of [ZDB, CDB, BODY, HARM]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  fs.copyFileSync(BASE, ZDB);
  const out = { which, windV, vexp: VE.sort((a, b) => b.e - a.e).slice(0, 5), shift, epoch, enterPhase: ENTER, rows: [], acts: [], shots: [], screen: [], downs: [] };
  const c = boot(path.join(ROOT, 'server', 'central.js'), Object.assign({ PORT: String(CPORT), DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN), OUTDIR);
  const z = boot(path.join(ROOT, 'server', 'zone.js'), Object.assign({ PORT: String(ZPORT), ZONE_ID: 'hanbando', DB_PATH: ZDB, CENTRAL_URL: `http://localhost:${CPORT}`,
    ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0', T2116_OUT: BODY, T2146_HARM: HARM }, PIN), OUTDIR);
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const lp = () => C.localPhase(refX, Date.now() + shift);
  out.bootPhase = +lp().toFixed(4);
  while (!process.env.T2135_PROBE && lp() < ENTER && lp() > 0.3) await sleep(1000);   // 해 지기 두 시간 앞에 들어온다
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const errs = [];
  const pg = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
  pg.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await pg.goto(`http://localhost:${CPORT}/`, { waitUntil: 'domcontentloaded' });
  await sleep(2500); await pg.fill('#name', 't2146' + which[0] + (argv.includes('--nopick') ? 'n' : ''));
  // 시작 마을 고르기(로비 카드 · 사람이 누르는 그대로) — 본판 = 농촌22(T2125 와 같은 곳) · 바람 판 = 바람 센 마을. 판 1 은 고르지 않고 「입장」만 눌러 「지금 할 일」 칸이 안 섰다(onboarding_state.vid = null).
  const pickVid = which === 'wind' ? windV.id : (VIL.find((v) => v.name === arg('--vname', '농촌22')) || {}).id;   // [T2146] `--vname` = 고를 시작 마을
  if (argv.includes('--nopick')) { for (let k = 0; k < 20; k++) { const r = await pg.evaluate(() => (typeof onbInfo !== 'undefined' && onbInfo) ? onbInfo.recommend : null).catch(() => null); if (r != null) break; await sleep(500); } }
  else for (let k = 0; k < 20; k++) { const ok = await pg.evaluate((v) => { if (typeof onbSelect !== 'function') return false; onbSelect(v); return onbStartVid === v; }, pickVid).catch(() => false); if (ok) break; await sleep(500); }
  out.pick = { vid: argv.includes('--nopick') ? null : pickVid, nopick: argv.includes('--nopick') };
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) { await pg.screenshot({ path: path.join(OUTDIR, 'fail.png') }); throw new Error('입장 실패'); }
  out.enterAt = { phase: +lp().toFixed(4), startVid: await pg.evaluate(() => onbStartVid).catch(() => null) }; const tEnter = Date.now(); out.steps = []; let lastItem = null;
  await pg.evaluate(() => {
    window.__N = [];
    const o = showNotice; showNotice = function (t, ms, k) { try { window.__N.push([typeof gameTimeString === 'function' ? gameTimeString() : '', String(t), k || '']); } catch (e) {} return o.apply(this, arguments); };
    window.__me = () => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; return { x: myAbsPredicted.x, y: myAbsPredicted.y, off }; };
  });
  const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m);
  if (process.env.T2135_PROBE) {   // 진단: 「지금 할 일」 칸이 왜 안 서나
    for (let k = 0; k < 4; k++) { await sleep(8000);
      const r = await pg.evaluate(() => { let I = null, P = null, e = null; try { I = onbNextInputs(); P = onbNextPlan(I); } catch (x) { e = String(x); }
        const el = document.getElementById('onbNext');
        return { uiNext: uiCfg && uiCfg.nextStep, uiOwn: uiCfg && uiCfg.firstLot, state: (typeof onbState !== 'undefined') ? onbState : 'undef', greet: I && I.greet, arrive: I && I.arrive, nearVid: I && I.nearVid, P, e, el: el ? { cls: el.className, txt: (el.innerText || '').slice(0, 200) } : null }; });
      console.log('@@probe', k, JSON.stringify(r).slice(0, 2500)); }
    await snap('probe'); process.exit(0);
  }
  const snap = async (why) => { const L = await look().catch(() => ({})); const fn = `${which}-${why}-${String(L.sky || '').replace(':', '')}.png`; await pg.screenshot({ path: path.join(OUTDIR, fn) }); out.shots.push({ why, f: fn, sky: L.sky, hp: L.hp }); };
  // 처음: 바람 센 마을 판은 그 마을 가운데에 선다(자리 고르기 — 손님 행동 아님)
  const look = () => pg.evaluate(() => {
    const t = (id) => { const e = document.getElementById(id); return e && !e.classList.contains('hidden') ? (e.innerText || e.textContent || '').trim() : null; };
    const wb = document.getElementById('wxBadge'), dp = document.getElementById('downPanel');
    let plan = null; try { plan = (typeof onbNextPlan === 'function' && typeof onbNextInputs === 'function') ? onbNextPlan(onbNextInputs()) : null; } catch (e) {}
    const bt = document.getElementById('onbNextBtn');
    const inv = {}; try { for (const [k, v] of Object.entries(inventory || {})) if (v) inv[k] = Math.floor(v); } catch (e) {}
    const tools = []; try { for (const ti of (toolItems || [])) tools.push(ti.type); } catch (e) {}
    const N = window.__N.splice(0);
    const board = t('boardPane');
    let greet = null; try { const I = onbNextInputs(); greet = I && I.greet ? (I.greet.lines || []).join(' / ') + (I.greet.quest ? ' [의뢰 ' + JSON.stringify(I.greet.quest).slice(0, 120) + ']' : '') : null; } catch (e) {}
    return { sky: gameTimeString(), dark: +darknessLevel().toFixed(2), hp: t('hpText'), hpTip: (document.getElementById('hpText') || {}).title || '',
      weather: wb ? (wb.innerText || '').trim() : null, weatherTip: wb ? wb.title : null, moods: t('moodles'), next: t('onbNext'),
      plan: plan ? { stage: plan.stage, item: plan.item, btn: plan.btn || null, target: plan.target || null, guide: (plan.guide || []).map((g) => (g && g.k != null) ? `[${g.k}]` : String(g)).join('') } : null,
      greet, btn: bt && !bt.classList.contains('hidden') ? bt.textContent.trim() : null, board: board ? board.slice(0, 400) : null,
      down: dp && !dp.classList.contains('hidden') ? (dp.innerText || '').trim().slice(0, 500) : null, downBtns: [...document.querySelectorAll('#downOptions button')].map((b) => b.textContent.trim() + (b.disabled ? '(막힘)' : '')),
      plan0: (typeof onbNextLast !== 'undefined' && onbNextLast) ? { landLine: onbNextLast.landLine || null, landVid: onbNextLast.landVid || null } : null,   // [T2158] 칸이 그린 줍기 앞 한 줄
      inv, tools, notices: N, me: window.__me(),
      fires: (() => { const c = conns.get(primaryZoneId); const off = { x: (c && c.meta && c.meta.worldOffsetX) || 0, y: (c && c.meta && c.meta.worldOffsetY) || 0 }; const a = []; if (c && c.buildings) for (const b of c.buildings.values()) if (b && /campfire|hearth|bonfire|fire/.test(b.type)) a.push({ type: b.type, x: b.x + off.x, y: b.y + off.y }); return a; })() };
  });
  const lastBody = () => { try { const L = fs.readFileSync(BODY, 'utf8').trim().split('\n'); return JSON.parse(L[L.length - 1]); } catch (e) { return null; } };
  const said = new Set(); let heldFire = false, step = 0, downState = 0, downT = 0;
  // 걸음 — 곧게 한 몫(64 px/초 × dt) · 물 위라 안 되면(서버 거절 = 자리 그대로) 옆으로 꺾어 본다(30° 씩 ±120° 까지 · 사람이 물가를 따라 돌아가는 꼴 · 길 찾기 0)
  const walkTo = async (x, y, dtSec) => {
    const me = (await pg.evaluate(() => window.__me())); const d = Math.hypot(x - me.x, y - me.y); if (d < 8) return 0;
    const go = Math.min(d, 64 * dtSec), a0 = Math.atan2(y - me.y, x - me.x);
    for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) {
      const a = a0 + da * Math.PI / 180, nx = me.x + Math.cos(a) * go, ny = me.y + Math.sin(a) * go;
      await say({ type: 'teleport_debug', x: nx - me.off.x, y: ny - me.off.y }); await sleep(350);
      const m2 = await pg.evaluate(() => window.__me());
      if (Math.hypot(m2.x - me.x, m2.y - me.y) > 4) { if (da) out.detours = (out.detours || 0) + 1; return Math.hypot(x - m2.x, y - m2.y); }
    }
    out.stuck = (out.stuck || 0) + 1; return d;
  };
  const tStart = Date.now(); let lastRow = 0, lastAct = 0;
  let lastLand = null, lastTgt = null; out.landLines = []; out.probe = [];   // [T2158]
  await snap('들어옴');
  while (Date.now() - tStart < 16 * 60000) {
    const L = await look();
    const now = Date.now();
    // 화면이 새로 한 말
    const fresh = [];
    for (const n of L.notices) fresh.push(['알림', n[1]]);
    for (const [k, v] of [['할일', L.plan ? `${L.plan.item} — ${L.plan.guide}${L.btn ? ' [단추 ' + L.btn + ']' : ''}` : null], ['촌장', L.greet], ['게시판', L.board], ['체력풀이', L.hpTip], ['날씨풀이', L.weatherTip], ['무드', L.moods], ['쓰러짐', L.down]]) { const key = k + String(v || '').replace(/-?[0-9.]+/g, '#'); if (v && !said.has(key)) { said.add(key); fresh.push([k, v]); } }
    for (const f of fresh) out.screen.push({ sec: Math.round((Date.now() - tEnter) / 1000), sky: L.sky, src: f[0], text: f[1] });
    { const ll = L.plan0 && L.plan0.landLine; if (ll && ll !== lastLand) out.landLines.push({ sec: Math.round((Date.now() - tEnter) / 1000), sky: L.sky, text: ll, vid: L.plan0.landVid }); if (ll && ll !== lastLand && out.landLines.length <= 2) await snap('땅줄' + out.landLines.length); lastLand = ll || null; }   // [T2158]
    if (L.plan && L.plan.target && JSON.stringify(L.plan.target) !== lastTgt) { lastTgt = JSON.stringify(L.plan.target); out.probe.push(Object.assign({ sec: Math.round((Date.now() - tEnter) / 1000), item: L.plan.item }, await pg.evaluate((t) => {   // [T2158] 칸 목표 칸의 땅 · 안개(제 칸 · 둘레)
      const c = conns.get(primaryZoneId); const sc = window._seenChunks; const ax = Math.floor(t.x / 32), ay = Math.floor(t.y / 32);
      const has = (qx, qy) => { const ch = sc && sc.get((qx >> 4) + '_' + (qy >> 4)); return !!(ch && ch.has(qx * 65536 + qy)); };
      let n3 = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (has(ax + a, ay + b)) n3++;
      const g = onbLandAt(c, t.x, t.y, null); window._seenChunks = undefined; const ng = onbLandAt(c, t.x, t.y, null); window._seenChunks = sc;
      return { t, self: has(ax, ay), n3, land: g ? g.name : null, landNoFog: ng ? ng.name : null };
    }, L.plan.target))); }
    const acts = [];
    if (L.plan && L.plan.item !== lastItem) { lastItem = L.plan.item; out.steps.push({ sec: Math.round((Date.now() - tEnter) / 1000), sky: L.sky, item: L.plan.item, guide: L.plan.guide, inv: L.inv, tools: L.tools }); }
    if (!L.plan && lastItem !== '(칸 없음)') { lastItem = '(칸 없음)'; out.steps.push({ sec: Math.round((Date.now() - tEnter) / 1000), sky: L.sky, item: '(칸 없음)' }); }
    // R4 쓰러짐(덧)
    if (L.down) {
      if (downState === 0) { downState = 1; downT = now; await snap('쓰러진순간'); out.downs.push({ sky: L.sky, text: L.down, btns: L.downBtns }); }
      else if (downState === 1 && L.downBtns.length && now - downT > 4000) { await snap('갈래창'); try { await pg.click('#downOptions button'); acts.push('갈래 첫 단추'); } catch (e) {} downState = 2; downT = now; }
      else if (downState === 2 && now - downT > 15000) { await snap('기다림'); downState = 3; }
    } else if (downState >= 1) { await snap('깬순간'); downState = 0; out.downs.push({ sky: L.sky, woke: true, notices: L.notices.map((n) => n[1]) }); }
    if (!L.down && now - lastAct > 4500) {
      lastAct = now;
      // R2 "<키> 키로 … 모닥불"
      const all = fresh.map((f) => f[1]).join(' ');
      const m = all.match(/\[?([A-Za-z])\]? ?키로[^.。]*?(모닥불|불을)/);
      if (m && !heldFire) { heldFire = true; await pg.keyboard.press(m[1].toLowerCase()); acts.push(`R2 ${m[1]} 키(모닥불 말)`); }
      // R3 "불 곁으로"
      if (!out.goFire && /불 곁으로|모닥불 곁/.test(all) && L.fires.length) { const me = L.me; const f = L.fires.slice().sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; out.goFire = f; acts.push(`R3 불 곁으로(${f.type} ${Math.round(Math.hypot(f.x - me.x, f.y - me.y))} px)`); }
      if (out.goFire) { const rem = await walkTo(out.goFire.x + 40, out.goFire.y, 4.5); if (rem < 8) acts.push('불 곁 닿음'); }
      // R5 "게시판은 … [Shift G] 키로 봅니다" — 한 번 열어 본다(판 글을 적는다)
      if (!out.boardSeen && L.plan && /\[Shift G\] 키로 봅니다/.test(L.plan.guide)) { out.boardSeen = true; await pg.keyboard.down('Shift'); await pg.keyboard.press('g'); await pg.keyboard.up('Shift'); await sleep(1500); const bd = await pg.evaluate(() => { const e = document.getElementById('boardPane'); return e && !e.classList.contains('hidden') ? (e.innerText || '').trim().slice(0, 600) : null; }); out.board = bd; acts.push('R5 게시판 열어 봄'); if (bd) { out.screen.push({ sky: L.sky, src: '게시판', text: bd }); await snap('게시판'); } await pg.keyboard.press('Escape'); }
      // R8 "[J] 키를 누르면 모닥불을 놓습니다"
      else if (L.plan && /\[J\] 키를 누르면 모닥불을 놓습니다/.test(L.plan.guide)) { await pg.keyboard.press('j'); acts.push('R8 J(모닥불)'); }
      // R6 "제작 창에서 X를 만드십시오 … [K] 키로 엽니다"
      else if (L.plan && /제작 창에서 (.+?)[을를] 만드십시오/.test(L.plan.guide) && /\[K\] 키로 엽니다/.test(L.plan.guide)) {
        const nm = L.plan.guide.match(/제작 창에서 (.+?)[을를] 만드십시오/)[1];
        await pg.keyboard.press('k'); await sleep(1200);
        const r = await pg.evaluate(async (nm) => {
          const vis = (e) => !!(e && e.offsetParent);
          const find = () => [...document.querySelectorAll('button[data-craft]')].find((b) => vis(b) && (b.closest('tr,div,li') || b).innerText.indexOf(nm) >= 0);
          let b = find(), tabs = 0;
          if (!b) for (const c of [...document.querySelectorAll('[data-cat]')].filter(vis)) { c.click(); tabs++; await new Promise((r) => setTimeout(r, 400)); b = find(); if (b) break; }
          if (!b) return { ok: false, tabs };
          const dis = b.disabled; b.click(); return { ok: true, tabs, dis };
        }, nm).catch((e) => ({ err: String(e).slice(0, 120) }));
        await sleep(800); await snap('제작창'); await pg.keyboard.press('k');
        acts.push(`R6 제작 ${nm} ${JSON.stringify(r)}`);
      }
      // R7 "X를 손에 들어야 … 가방은 [I] 키로 엽니다"
      else if (L.plan && /(.+?)[을를] 손에 들어야/.test(L.plan.guide) && /\[I\] 키로 엽니다/.test(L.plan.guide)) {
        const nm = (L.plan.item || '').replace(/ 손에 들기$/, '');
        await pg.keyboard.press('i'); await sleep(1200);
        const r = await pg.evaluate((nm) => {
          const vis = (e) => !!(e && e.offsetParent);
          const tr = [...document.querySelectorAll('tr[data-tool]')].find((t) => vis(t) && t.innerText.indexOf(nm) >= 0);
          if (!tr) return { ok: false, rows: document.querySelectorAll('tr[data-tool]').length };
          tr.click(); return { ok: true };
        }, nm).catch((e) => ({ err: String(e).slice(0, 120) }));
        await sleep(800); await snap('가방'); await pg.keyboard.press('i');
        acts.push(`R7 손에 들기 ${nm} ${JSON.stringify(r)}`);
      }
      // R9b [T2146] "마을 땅 밖으로 <방위>으로 조금 걸어 보십시오" — 그 방위 낱말 쪽으로(사람이 낱말을 읽는 꼴 · 낱말 → 각은 화면의 방위 표로)
      else if (L.plan && !L.plan.target && /마을 땅 밖으로 (.+?)으로 조금 걸어 보십시오/.test(L.plan.guide)) {
        const dw = L.plan.guide.match(/마을 땅 밖으로 (.+?)으로 조금 걸어 보십시오/)[1];
        const ang = await pg.evaluate((dw) => { try { const W = onbNextInputs().words; if (!W) return null; for (let k = 0; k < 32; k++) { const a = k * Math.PI / 16; if (W(Math.cos(a), Math.sin(a)) === dw) return a; } } catch (e) {} return null; }, dw).catch(() => null);
        const me = L.me; const a = ang == null ? 0 : ang;
        const rem = await walkTo(me.x + Math.cos(a) * 400, me.y + Math.sin(a) * 400, 4.5);
        out.landWalk = (out.landWalk || 0) + 1; acts.push(`R9b 땅 밖으로 ${dw}(${ang == null ? '각 모름' : Math.round(a * 180 / Math.PI) + '°'} · 남은 ${Math.round(rem)})`);
      }
      // R9 "조금 걸어 보십시오" — 목표가 없으면 한 쪽으로 걷는다(막히면 45° 씩 돌린다)
      else if (L.plan && !L.plan.target && /조금 걸어 보십시오/.test(L.plan.guide)) {
        out.wander = out.wander == null ? 0 : out.wander; const me = L.me; const a = out.wander * Math.PI / 4;
        const rem = await walkTo(me.x + Math.cos(a) * 400, me.y + Math.sin(a) * 400, 4.5); if (rem > 380) out.wander = (out.wander + 1) % 8;
        acts.push(`R9 조금 걷기(${out.wander * 45}°)`);
      }
      // R1 할 일 칸
      else if (L.plan) {
        if (L.btn) { try { await pg.click('#onbNextBtn'); acts.push(`R1 단추 ${L.btn}`); } catch (e) {} }
        else if (L.plan.target) { const rem = await walkTo(L.plan.target.x, L.plan.target.y, 4.5); acts.push(`R1 걸음(${L.plan.item} · 남은 ${Math.round(rem)} px)`);
          if (rem < 40 && /E\] 키로/.test(L.plan.guide)) { await pg.keyboard.down('e'); await sleep(3800); await pg.keyboard.up('e'); acts.push('R1 E 누름'); } }
        else if (/E\] 키로/.test(L.plan.guide)) { await pg.keyboard.down('e'); await sleep(3800); await pg.keyboard.up('e'); acts.push('R1 E 누름(목표 없음)'); }
      }
    }
    if (acts.length) out.acts.push({ sky: L.sky, acts });
    if (now - lastRow >= 30000) { lastRow = now; const b = lastBody(); out.rows.push({ sky: L.sky, dark: L.dark, hp: L.hp, cold: b && b.cold, nearFire: b && b.nearFire, indoor: b && b.indoor, indoorF: b && b.indoorF, fireF: b && b.fireF, firesNear: (L.fires || []).filter((f) => Math.hypot(f.x - L.me.x, f.y - L.me.y) < 260).map((f) => f.type + '@' + Math.round(Math.hypot(f.x - L.me.x, f.y - L.me.y)) + (f.lit === false ? '(꺼짐)' : '')), wind: b && b.wind, C: b && b.C, inv: L.inv, tools: L.tools, plan: L.plan && L.plan.item, new: out.screen.filter((s) => s.sky && !s._r).map((s) => { s._r = 1; return s.src + ': ' + s.text.slice(0, 160); }), acts: out.acts.filter((a) => !a._r).map((a) => { a._r = 1; return a.acts.join(' · '); }) });
      if (step++ % 4 === 0) await snap('줄' + step); fs.writeFileSync(path.join(OUTDIR, 'night.json'), JSON.stringify(out)); }
    if (argv.includes('--short')) {   // 판 6 — 안 고른 손님: 칸이 서나 · 마을에 들면 게시판(Shift G) 한 번 열어 그림 · 4분에 끝
      if (!out.boardShot && L.plan && L.plan.item !== '마을로 들어가기' && L.plan.item !== '(칸 없음)') {
        out.boardShot = true; await pg.keyboard.down('Shift'); await pg.keyboard.press('g'); await pg.keyboard.up('Shift'); await sleep(2500);
        out.board = await pg.evaluate(() => { const p = document.getElementById('vvPane'); return p && !p.classList.contains('hidden') ? (p.innerText || '').slice(0, 1500) : null; }).catch(() => null);
        await snap('게시판'); await pg.keyboard.press('Escape');
      }
      if (Date.now() - tStart > 4 * 60000) break;
    }
    if (argv.includes('--untilfire')) {   // [T2146] 불 곁 칸이 서고 60초 뒤 · 아니면 들어온 지 9분에 끝
      if (L.plan && L.plan.item === '불 곁에서 밤 나기' && !out.fireSec) out.fireSec = Math.round((Date.now() - tEnter) / 1000);
      if ((out.fireSec && Date.now() - tEnter > (out.fireSec + 60) * 1000) || Date.now() - tEnter > 9 * 60000) break;
    }
    const ph = lp(); if (ph > 0.02 && ph < 0.1 && Date.now() - tStart > 5 * 60000) break;   // 해 뜬 뒤 현지 30분 ~ 두 시간
    await sleep(1500);
  }
  await snap('아침');
  out.errs = errs.slice(-8);
  fs.writeFileSync(path.join(OUTDIR, 'night.json'), JSON.stringify(out));
  console.log('@@done', out.rows.length);
  await browser.close(); process.exit(0);
}
(async () => {
  if (argv.includes('--prep')) { await prep(); process.exit(0); }
  if (argv.includes('--prep-shelter')) { await prepShelter(); process.exit(0); }
  await night(arg('--night', 'base'), arg('--outdir', '/tmp/t2135'));
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
