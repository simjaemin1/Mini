#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1648 할 일 4 · 7(t1630-frames.js 를 날 1073 · 1072 로 옮긴 사본) · 옛 머리: T1630 할 일 5 잰 수 — 프레임 · 다시 그리는 넓이 · 땅 다시 굽기를 재는 자(판정 0))
// === scripts/t1630-frames.js — 눈 층(T1630)이 프레임에 더하는 ms · 칠 넓이 · 땅 캐시 다시 굽기 [T1630 2026-12-05] ====================
// 하네스가 아니다(판정 문턱 0 — 수를 JSON 에 적고 사람이 읽는다). 제품 코드 0줄 수정(굽기 재기는 크롬 `route` 로 **쪽에 실리는 글자만** 감싼다 — e2e-snow-layers 의 미끼와 같은 길).
// 재는 법 = T1614 · T1629 와 같은 자: 한 프레임 CPU ms = 제품 `render()` 기록(`_gAcc`) + 프레임마다 `getImageData` 로 강제한 래스터.
// 판 둘 = 서버 손잡이 `T487_SNOW` 끔(없음) ↔ 켬(`=1`) — 존을 새로 띄운다(central 도 같이 · 판마다 DB 새로). 장면 둘 = 가) 눈 쌓인 아침(날 655 · 적설 .2508 · 위상 .1) · 나) 눈보라 밤(날 310 · 위상 .85).
// 쓰는 법:
//   node scripts/t1630-frames.js scout                  켬 존에서 자리 고르기(마을 한복판 둘레 몇 군데 중 눈 층이 가장 많이 그려지는 자리) → /tmp/t1630f/spot.json
//   node scripts/t1630-frames.js frames <on|off> <PASS>  판 하나: 크롬 1280×720 · WebKitGTK 1280×720 · 크롬 1024×768 × 장면 둘 × RUNS 회 × FRAMES 프레임 → 프레임-raw/
//   node scripts/t1630-frames.js area                   켬: 프레임마다 눈 칠이 닿는 상자 합집합 · 마스크 굽기 수 · 눈 0 ↔ 실제 화소 차
//   node scripts/t1630-frames.js area2                  켬: 쌍둥이 마스크를 주 캔버스에 찍은 `drawImage` 를 감싸 센다(변환 · 알파 · 마스크 안 칠해진 몫 반영)
//   node scripts/t1630-frames.js bake                   켬(크롬 · 굽기 함수 감쌈): 적설 값이 바뀔 때 땅 타일 다시 굽기 수 · ms · 가장 긴 프레임
//   node scripts/t1630-frames.js seam                   존 둘(한반도 · 닛폰): 이웃 존 값이 바뀔 때
//   node scripts/t1630-frames.js table                  모은 칸 → 표-프레임.md · 프레임.json · 표-땅굽기.md
'use strict';
process.env.WEATHER_SEED = '1020';
const path = require('path'), fs = require('fs'), { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = process.env.FR_OUT ? path.resolve(process.env.FR_OUT) : path.join(ROOT, '계측', 'T1648_2026-12-05'); const RAW = path.join(OUT, '프레임-raw'); fs.mkdirSync(RAW, { recursive: true });   // ★[T1686] FR_OUT = 다른 카드의 계측 폴더
const CMD = process.argv[2], MODE = process.argv[3], PASS = process.argv[4] || '1';
if (['scout', 'frames', 'split', 'area', 'area2', 'bake', 'seam'].includes(CMD)) require('./lib-port').hold(3010, 3020, 3021);
const L = require('./t1629-lib'); const { FX, sleep } = L;
const FB = require('./fixture-boot'); const BD = require('./browser-driver');
const RUNS = +process.env.RUNS || 3, FRAMES = +process.env.FRAMES || 300;
const SRV = '/tmp/t1648f'; fs.mkdirSync(SRV, { recursive: true });
const PH = SRV + '/phase.txt'; fs.writeFileSync(PH, '0.1');
const MODE_KO = { on: '켬', off: '끔' };
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const p90 = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * 0.9))] : null; };
const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ').slice(0, 3).map(Number);
const psOthers = () => { const r = spawnSync('sh', ['-c', "ps -eo pid,pcpu,comm,args --sort=-pcpu | awk 'NR>1 && $2>5.0' | cut -c1-120"]).stdout.toString().trim(); return r ? r.split('\n') : []; };
const SCENES = {
  A: { ko: '가) 한 해 가장 깊은 날 아침(날 1073 · 7.23 cm)', clk: { day: 1073, night: false }, ph: 0.1 },
  B: { ko: '나) 눈 오는 밤(날 1072)', clk: { day: 1072, night: true }, ph: 0.85 },
};
const DAYN = 1073, REAL = 0.9939;

const procs = [];
const boot = (cmd, args, env, log) => { const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...(env || {}) }, stdio: log ? ['ignore', 'pipe', 'pipe'] : 'ignore' }); if (log) { const lg = fs.createWriteStream(path.join(SRV, log)); p.stdout.pipe(lg); p.stderr.pipe(lg); } procs.push(p); return p; };
const killAll = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) { } } };
process.on('exit', killAll);
const WRAP = path.join(SRV, 'zone-wrap.js');
fs.writeFileSync(WRAP, `const path=require('path');const fs=require('fs');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d;
const setPh=(p)=>{ cfg.WORLD.worldEpoch=Date.now()-Math.round(d*p); };
setPh(parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8'))||0.1);
fs.watchFile(${JSON.stringify(PH)},{interval:200},()=>{ try{ const v=parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8')); if(Number.isFinite(v)) setPh(v); }catch(e){} });
require(path.join(ROOT,'server','zone.js'));`);
// 존 올리기 — zones: ['hanbando'] 또는 ['hanbando','nippon'] · snow: 켬/끔 · fire: T1565_FIRE_FUEL
async function bootWorld(o) {
  for (const f of fs.readdirSync(SRV)) if (/\.db(-wal|-shm)?$/.test(f)) fs.unlinkSync(path.join(SRV, f));
  const zones = o.zones || ['hanbando'];
  const c = boot('node', [path.join(ROOT, 'server/central.js')], { PORT: '3010', DB_PATH: SRV + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: zones.join(',') }, 'central.log');
  await FB.waitUp(c, /central server up on/, { name: 'central' });
  const base = { ...process.env }; for (const k of ['T487_SNOW', 'T500_WINTER_FX', 'T492_SEASON_AMB', 'T1565_FIRE_FUEL']) delete base[k];
  const flags = {}; if (o.snow) flags.T487_SNOW = '1'; if (o.fire) flags.T1565_FIRE_FUEL = '1'; if (o.fx) { flags.T500_WINTER_FX = '1'; flags.T492_SEASON_AMB = 'on'; }
  const ups = [];
  for (const zid of zones) {
    const port = zid === 'hanbando' ? '3020' : '3021';
    const env = { ...base, ...flags, PORT: port, ZONE_ID: zid, DB_PATH: SRV + `/w-${zid}.db`, CENTRAL_URL: 'http://localhost:3010', VILLAGE_MAX: '3', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', CHAR_SPRITE: 'on' };
    const z = spawn('node', [WRAP], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(SRV, `zone-${zid}.log`)); z.stdout.pipe(lg); z.stderr.pipe(lg); procs.push(z);
    ups.push(FB.waitUp(z, /zone server up on/, { name: 'zone-' + zid, capMs: 600000 }));
  }
  const r = await Promise.all(ups); if (!r.every((x) => x.ok)) throw new Error('존 못 뜸');
  const { rows } = await FX.waitVillages(SRV + '/w-hanbando.db');
  return { V1: rows[0], rows };
}

// ── 쪽 어댑터(크롬 · WebKitGTK 식 하나) ──
const adapt = (P) => ({ evaluate: (fn, arg) => P.ev(`(${fn.toString()})(${JSON.stringify(arg === undefined ? null : arg)})`), raw: P });
async function enter(pg) {
  await pg.raw.goto('http://localhost:3010/');
  for (let i = 0; i < 180; i++) { if (await pg.evaluate(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); })) break; await sleep(500); }
  await pg.evaluate(() => { const b = document.getElementById('enter'); if (b) b.click(); return true; });
  return (await FX.waitInWorld(pg)).ok;
}
const tele = (pg, x, y) => pg.evaluate(([a, b]) => { window.__sendPrimary({ type: 'teleport_debug', x: a, y: b }); return true; }, [x, y]);
const RING = [[-350, 0], [350, 0], [0, -250], [0, 250], [-300, -200], [300, 200], [300, -200], [-300, 200]];
async function reveal(pg, spot) { for (const [sx, sy] of RING) { await tele(pg, spot[0] + sx, spot[1] + sy); await sleep(600); } await tele(pg, spot[0], spot[1]); await sleep(1500); }
async function setSnow(pg, v) {   // 시험 문 — null = 세계 값
  const want = v === null ? null : +v;
  const send = () => pg.evaluate((x) => { window.__sendPrimary({ type: '__e2e_snow', snow: x }); return true; }, want);
  await send();
  for (let i = 0; i < 50; i++) {
    const w = await pg.evaluate(() => (window.__wx ? window.__wx() : null)).catch(() => null);
    if (w && typeof w.snow === 'number' && (want === null ? Math.abs(w.snow - REAL) < 0.002 : Math.abs(w.snow - want) < 0.00051)) return w.snow;
    await sleep(400); if (i % 6 === 5) await send();
  }
  return null;
}
const INSTALL = () => {
  window.__fsStart = (n) => {
    window.__fr = null; const rec = [], ras = []; let pa = window._gAcc || 0, pn = window._gN || 0, guard = 0;
    const m0 = window.__snowLayers ? window.__snowLayers().made : null, f0 = window.__snowLayers ? window.__snowLayers().fail : null;
    const step = () => {
      const a = window._gAcc || 0, nn = window._gN || 0;
      const t0 = performance.now(); ctx.getImageData(0, 0, 1, 1); const fl = performance.now() - t0;
      if (nn === pn + 1 && a >= pa) { rec.push(+(a - pa).toFixed(3)); ras.push(+fl.toFixed(3)); }
      pa = window._gAcc || 0; pn = window._gN || 0;
      if (rec.length < n && ++guard < n * 6) requestAnimationFrame(step);
      else { const S = window.__snowLayers ? window.__snowLayers() : null; window.__fr = { rec, ras, guard, madeDelta: S ? S.made - m0 : null, failDelta: S ? S.fail - f0 : null, madeNow: S ? S.made : null, waitNow: S ? S.wait : null }; }
    };
    requestAnimationFrame(step); return true;
  };
  return true;
};
async function sampleFrames(pg, n) {
  await pg.evaluate((k) => window.__fsStart(k), n); const t0 = Date.now();
  for (;;) { const r = await pg.evaluate(() => window.__fr); if (r) return r; if (Date.now() - t0 > 300000) throw new Error('프레임 표본 시간 초과'); await sleep(400); }
}
// 눈 층 증거 — 층별 칠 수(지난 프레임) · 적설 · 마스크 셈
const EVID = () => { const S = window.__snowLayers ? window.__snowLayers() : null, w = window.__wx ? window.__wx() : null; const R = window.__snowLayers ? window.__snowLayers({ raw: true }) : [];
  return { t1648: window.__snowT1648 ? window.__snowT1648() : null, snowCm: w && w.snowCm, snow: w && w.snow, precip: w && w.precip, tempC: w && w.tempC, n: S && S.n, made: S && S.made, fail: S && S.fail, wait: S && S.wait, sum: S ? Object.values(S.n).reduce((a, b) => a + b, 0) : null, cv: [document.getElementById('canvas').width, document.getElementById('canvas').height] }; };

async function toScene(pg, S, spot) {
  fs.writeFileSync(PH, String(S.ph)); await sleep(900);
  if (!(await enter(pg))) throw new Error('재입장 실패');
  const c1 = await FX.setClock(pg, S.clk); if (!(await enter(pg))) throw new Error('재입장 실패 2'); const c2 = await FX.setClock(pg, S.clk);
  if (!(c1.ok && c2.ok)) console.log('★시계 못 얼림');
  await pg.evaluate((pr) => { if (window.__terrain19) window.__terrain19.windOff = true; if (pr != null && typeof window.__rainForce === 'function') window.__rainForce({ precip: pr }); if (window.__snowSkipLayers !== undefined) {} return true; }, process.env.PRECIP != null ? +process.env.PRECIP : null);   // ★[T1648] PRECIP=0 이면 내리는 비 · 눈 알갱이를 걷는다(판 둘 같게 — 눈 층 몫만 재려고)
  await pg.evaluate(INSTALL); await tele(pg, spot[0], spot[1]); await sleep(1500); await reveal(pg, spot);
  if (process.env.FOOT === '1') {   // ★[T1686] 눈 발길 상자가 실린 판 — 자리 둘레 ±40칸에 발길 1 ~ 100 을 세운다(시험 문 · 켬만 · 끔 판엔 문이 없다)
    const cx = Math.floor(spot[0] / 32), cy = Math.floor(spot[1] / 32), cells = [];
    for (let dy = -40; dy <= 40; dy++) for (let dx = -40; dx <= 40; dx++) cells.push([cx + dx, cy + dy, 1 + (((dx + 40) * 37 + (dy + 40) * 11) % 100)]);
    await pg.evaluate((c) => { window.__sendPrimary({ type: '__e2e_snow', foot: c }); return true; }, cells); await sleep(3000);
    console.log('발길 상자', JSON.stringify(await pg.evaluate((c) => window.__snowFootAt ? window.__snowFootAt(c[0], c[1]) : null, [cx, cy])));
  }
  await sleep(+process.env.SETTLE || 6000);
}
function loadSpot() { const f = path.join(SRV, 'spot.json'); if (!fs.existsSync(f)) throw new Error('spot.json 없음 — 먼저 scout'); return JSON.parse(fs.readFileSync(f, 'utf8')); }

// ── scout ──
async function runScout() {
  const { V1, rows } = await bootWorld({ snow: true });
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const e = await L.enter(browser, { w: 1280, h: 720 }); const page = e.page;
  await FX.setClock(page, { day: DAYN, night: false }); await L.feed(page, DAYN);
  const base = [V1.cx * 32 + 16, V1.cy * 32 + 16];
  const cand = [[0, 0], [0, 140], [0, 280], [-200, 140], [200, 140], [0, -140]];
  const res = [];
  for (const [dx, dy] of cand) {
    const sp = [base[0] + dx, base[1] + dy];
    for (const [sx, sy] of RING) { await L.warp(page, [sp[0] + sx, sp[1] + sy]); await sleep(500); }
    await L.warp(page, sp); await sleep(5000);
    const ev = await page.evaluate(EVID); const v = await page.evaluate(() => window.__snowLayers({ probe: true })); await sleep(1500);
    const r = await page.evaluate(() => { const S = window.__snowLayers(); return { n: S.n, made: S.made }; }); await page.evaluate(() => window.__snowLayers({ probe: false }));
    const kinds = Object.keys(r.n).filter((k) => r.n[k] > 0).length, sum = Object.values(r.n).reduce((a, b) => a + b, 0);
    res.push({ dx, dy, sp, kinds, sum, n: r.n, snow: ev.snow }); console.log(JSON.stringify({ dx, dy, kinds, sum, snow: ev.snow, n: r.n }));
  }
  res.sort((a, b) => b.kinds - a.kinds || b.sum - a.sum);
  fs.writeFileSync(path.join(SRV, 'spot.json'), JSON.stringify({ SPOT: res[0].sp, village: V1.name, cell: [V1.cx, V1.cy], pick: res[0], all: res }, null, 1));
  console.log('고름', JSON.stringify(res[0].sp), V1.name); await browser.close();
}

// ── frames ──
async function runDriver(kind, W, H, mode, spot, out) {
  const D = kind === 'webkit' ? await BD.webkitGtkDriver(boot) : await BD.playwrightDriver('chromium');
  const P = await D.page(W, H); const pg = adapt(P);
  const tag = `${kind}-${W}x${H}`; out[tag] = { kind, version: D.version, W, H, cells: [] };
  if (!(await enter(pg))) throw new Error('입장 실패');
  for (const key of ['A', 'B']) {
    const S = SCENES[key]; await toScene(pg, S, spot);
    const ev = await pg.evaluate(EVID);
    const cell = { scene: key, sceneKo: S.ko, evidence: ev, load: load(), others: psOthers(), runs: [] };
    console.log(`[${tag} ${MODE_KO[mode]}] ${S.ko} · 적설 ${ev.snow} · 층별 칠 ${JSON.stringify(ev.n)} (합 ${ev.sum}) · 마스크 made ${ev.made}/fail ${ev.fail}/wait ${ev.wait} · 부하 ${cell.load.join('/')}`);
    for (let r = 0; r < RUNS; r++) {
      const l0 = load(), t0 = Date.now(); const s = await sampleFrames(pg, FRAMES);
      const all = s.rec.map((v, i) => +(v + s.ras[i]).toFixed(3));
      const run = { n: all.length, wallMs: Date.now() - t0, load0: l0, load1: load(), recMed: med(s.rec), rasMed: med(s.ras), allMed: med(all), allP90: p90(all), allMax: Math.max(...all), madeDelta: s.madeDelta, failDelta: s.failDelta, madeNow: s.madeNow, all };
      cell.runs.push(run);
      console.log(`   회 ${r + 1}: ${run.n} 프레임 · 가운데 ${run.allMed.toFixed(2)}ms (기록 ${run.recMed.toFixed(2)} + 래스터 ${run.rasMed.toFixed(2)}) · p90 ${run.allP90.toFixed(2)}ms · 마스크 굽기 ${run.madeDelta} · 부하 ${run.load0.join('/')}→${run.load1.join('/')}`);
    }
    cell.evidenceEnd = await pg.evaluate(EVID);
    out[tag].cells.push(cell);
  }
  await P.close(); await D.close();
}

// ── ★[T1648 ④] split — 켬 · 장면 가) 에서 눈 칠을 층마다 빼 가며 잰다(페이지 안에서 전역 함수를 감싼다 · 제품 코드 0줄) ──
async function runSplit() {
  const spot = loadSpot().SPOT;
  await bootWorld({ snow: true });
  const D = await BD.playwrightDriver('chromium'); const P = await D.page(1280, 720); const pg = adapt(P);
  if (!(await enter(pg))) throw new Error('입장 실패');
  await toScene(pg, SCENES.A, spot);
  const out = { at: new Date().toISOString(), spot, rows: [] };
  { const a = await pg.evaluate(() => window.__snowT1648()); await sleep(5000); const b = await pg.evaluate(() => window.__snowT1648()); console.log('셈 5초', JSON.stringify(a), '→', JSON.stringify(b)); out.count = [a, b]; }
  const VAR = process.env.SPLIT === 'layers' ? [['전부', null], ['도랑 뺌', ['ditch']], ['소품 뺌', ['prop']], ['지붕 뺌', ['roof']], ['나무 뺌', ['tree']], ['덤불 · 곳간 뺌', ['bush', 'granary']], ['다시 전부', null]] : [['전부', null], ['마당 뺌', ['yard']], ['마당 · 밭 뺌', ['yard', 'farm']], ['그림 눈 전부 뺌', ['*']], ['그림 + 땅 눈 뺌', ['*', 'ground']], ['다시 전부', null]];
  for (const [ko, skip] of VAR) {
    await pg.evaluate((sk) => {
      if (!window.__t1648Orig) window.__t1648Orig = { over: window._t1648Over, gp: window._gtSnowPaint };
      const O = window.__t1648Orig, S = new Set(sk || []);
      window._t1648Over = S.size ? function (g, img, dx, dy, dw, dh, mode, layer) { if (S.has('*') || S.has(layer)) return; return O.over.apply(this, arguments); } : O.over;
      const gNow = window._gtSnowPaint, gWant = S.has('ground') ? function () {} : O.gp;
      if (gNow !== gWant) { window._gtSnowPaint = gWant; if (typeof _groundTiles !== 'undefined') _groundTiles.clear(); }
      return true;
    }, skip);
    await sleep(4000);
    const rs = [];
    for (let r = 0; r < RUNS; r++) { const sm = await sampleFrames(pg, FRAMES); const all = sm.rec.map((v, i) => v + sm.ras[i]); rs.push({ med: med(all), rec: med(sm.rec), ras: med(sm.ras) }); }
    const row = { ko, skip, med: med(rs.map((x) => x.med)), rec: med(rs.map((x) => x.rec)), ras: med(rs.map((x) => x.ras)), runs: rs };
    out.rows.push(row); console.log(`${ko}: 가운데 ${row.med.toFixed(2)} ms (기록 ${row.rec.toFixed(2)} · 래스터 ${row.ras.toFixed(2)})`);
  }
  fs.writeFileSync(path.join(OUT, '프레임-층.json'), JSON.stringify(out, null, 1));
  await P.close(); await D.close();
}
async function runFrames(mode) {
  const spot = loadSpot().SPOT;
  const { V1 } = await bootWorld({ snow: mode === 'on' });
  const out = { mode, pass: PASS, at: new Date().toISOString(), spot, village: V1.name, runsPer: RUNS, framesPer: FRAMES };
  const only = process.env.ONLY ? process.env.ONLY.split(',') : ['chromium-1280', 'webkit-1280', 'chromium-1024'];
  if (only.includes('chromium-1280')) await runDriver('chromium', 1280, 720, mode, spot, out);
  if (only.includes('webkit-1280')) await runDriver('webkit', 1280, 720, mode, spot, out);
  if (only.includes('chromium-1024')) await runDriver('chromium', 1024, 768, mode, spot, out);
  const f = path.join(RAW, `프레임-${MODE_KO[mode]}-p${PASS}.json`); fs.writeFileSync(f, JSON.stringify(out)); console.log('쓴 곳', f);
}

// ── area ──
async function runArea() {
  const spot = loadSpot().SPOT; await bootWorld({ snow: true });
  const D = await BD.playwrightDriver('chromium'); const P = await D.page(1280, 720); const pg = adapt(P);
  if (!(await enter(pg))) throw new Error('입장 실패');
  const out = { at: new Date().toISOString(), spot, cells: [] };
  for (const key of ['A', 'B']) {
    const S = SCENES[key]; await toScene(pg, S, spot);
    await pg.evaluate(() => window.__snowLayers({ probe: true })); await sleep(1200);
    // 프레임마다: 상자 합집합(주 캔버스 · a > 0) · 합 · 층별 · 마스크 굽기
    await pg.evaluate((N) => {
      window.__ar = null; const cv = document.getElementById('canvas'), W = cv.width, H = cv.height, Q = 4, gw = Math.ceil(W / Q), gh = Math.ceil(H / Q);
      const rows = []; let last = null, guard = 0, m0 = window.__snowLayers().made;
      const step = () => {
        const nn = window._gN || 0;
        if (nn !== last) { last = nn; const R = window.__snowLayers({ raw: true }) || []; const M = new Uint8Array(gw * gh); let sum = 0, cnt = 0, drawn = 0, off = 0; const per = {};
          for (const r of R) { if (!(r.a > 0) || !(r.w > 0)) { continue; } drawn++;
            if (!r.g) { off++; continue; }
            const x0 = Math.max(0, r.x), y0 = Math.max(0, r.y), x1 = Math.min(W, r.x + r.w), y1 = Math.min(H, r.y + r.h); if (x1 <= x0 || y1 <= y0) continue; cnt++;
            const ar = (x1 - x0) * (y1 - y0); sum += ar; per[r.L] = (per[r.L] || 0) + ar;
            for (let y = Math.floor(y0 / Q); y < Math.ceil(y1 / Q); y++) for (let x = Math.floor(x0 / Q); x < Math.ceil(x1 / Q); x++) M[y * gw + x] = 1; }
          let u = 0; for (let i = 0; i < M.length; i++) u += M[i];
          rows.push({ union: u * Q * Q / (W * H), sum: sum / (W * H), cnt, drawn, off, per: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, +(v / (W * H)).toFixed(4)])), made: window.__snowLayers().made }); }
        if (rows.length < N && ++guard < N * 8) requestAnimationFrame(step); else window.__ar = { rows, madeDelta: window.__snowLayers().made - m0, W, H };
      }; requestAnimationFrame(step); return true; }, 120);
    let ar = null; for (let i = 0; i < 200 && !ar; i++) { await sleep(300); ar = await pg.evaluate(() => window.__ar); }
    await pg.evaluate(() => window.__snowLayers({ probe: false }));
    const U = ar.rows.map((r) => r.union), Sm = ar.rows.map((r) => r.sum), C = ar.rows.map((r) => r.cnt);
    const perL = {}; for (const r of ar.rows) for (const [k, v] of Object.entries(r.per)) perL[k] = (perL[k] || 0) + v / ar.rows.length;
    const cell = { scene: key, sceneKo: S.ko, frames: ar.rows.length, unionMed: med(U), unionMax: Math.max(...U), sumMed: med(Sm), cntMed: med(C), offMed: med(ar.rows.map((r) => r.off)), perLayer: perL, madeDelta: ar.madeDelta, madeSeries: ar.rows.filter((r, i) => i === 0 || r.made !== ar.rows[i - 1].made).map((r) => r.made) };
    // 눈 0 ↔ 실제 화소 차(가 장면만 — 밤 눈보라는 획이 움직인다)
    if (key === 'A') {
      await pg.evaluate(() => { if (window.__rainForce) window.__rainForce({ precip: 0 }); return true; }); await sleep(600);
      // 화소는 쪽 안에서 비교(큰 배열을 오가지 않는다)
      await pg.evaluate(() => { const cv = document.getElementById('canvas'); window.__snapA = ctx.getImageData(0, 0, cv.width, cv.height).data; return true; });
      await setSnow(pg, 0); await sleep(2500);
      await pg.evaluate(() => { const cv = document.getElementById('canvas'); window.__snapZ1 = ctx.getImageData(0, 0, cv.width, cv.height).data; return true; }); await sleep(700);
      const df = await pg.evaluate(() => { const cv = document.getElementById('canvas'); const Z2 = ctx.getImageData(0, 0, cv.width, cv.height).data, A = window.__snapA, Z1 = window.__snapZ1; let diff = 0, noise = 0, tot = cv.width * cv.height;
        for (let i = 0; i < Z1.length; i += 4) { const nz = Math.abs(Z1[i] - Z2[i]) + Math.abs(Z1[i + 1] - Z2[i + 1]) + Math.abs(Z1[i + 2] - Z2[i + 2]) > 6; if (nz) { noise++; continue; } if (Math.abs(A[i] - Z1[i]) + Math.abs(A[i + 1] - Z1[i + 1]) + Math.abs(A[i + 2] - Z1[i + 2]) > 6) diff++; }
        return { diff, noise, tot }; });
      cell.pixelDiff = { snowPx: df.diff, noisePx: df.noise, total: df.tot, share: df.diff / (df.tot - df.noise) };
      await setSnow(pg, null);
    }
    out.cells.push(cell); console.log(JSON.stringify({ ...cell, madeSeries: cell.madeSeries.slice(0, 6) }));
  }
  await P.close(); await D.close();
  fs.writeFileSync(path.join(RAW, `넓이-p${PASS}.json`), JSON.stringify(out)); console.log('쓴 곳 넓이');
}


// ── area2 — 눈 쌍둥이 마스크를 주 캔버스에 찍은 것만 `drawImage` 를 감싸 센다(변환 · 알파 반영 · 쪽에 실리는 글자만) ──
const INIT_DI = () => {
  const S = new WeakSet(); const pid = CanvasRenderingContext2D.prototype.putImageData;
  CanvasRenderingContext2D.prototype.putImageData = function (...a) { try { S.add(this.canvas); } catch (e) { } return pid.apply(this, a); };
  const di = CanvasRenderingContext2D.prototype.drawImage; window.__di = { on: false, rows: [], all: 0, cvs: [] };
  CanvasRenderingContext2D.prototype.drawImage = function (img, ...a) {
    const D = window.__di;
    if (D.on && this.canvas && this.canvas.id === 'canvas') {
      D.all++;
      if (S.has(img)) {
        const t = this.getTransform(); let dx, dy, dw, dh;
        if (a.length === 2) { dx = a[0]; dy = a[1]; dw = img.width; dh = img.height; } else if (a.length === 4) { dx = a[0]; dy = a[1]; dw = a[2]; dh = a[3]; } else { dx = a[4]; dy = a[5]; dw = a[6]; dh = a[7]; }
        let k = D.cvs.indexOf(img); if (k < 0) { k = D.cvs.length; D.cvs.push(img); }
        D.rows.push([window.__fn || 0, t.a * dx + t.c * dy + t.e, t.b * dx + t.d * dy + t.f, Math.abs(t.a * dw), Math.abs(t.d * dh), this.globalAlpha, k]);
      }
    }
    return di.call(this, img, ...a);
  };
};
async function runArea2() {
  const spot = loadSpot().SPOT; await bootWorld({ snow: true });
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const e = await L.enter(browser, { w: 1280, h: 720, init: INIT_DI }); const page = e.page; if (!e.inWorld) throw new Error('입장 실패');
  const pg = { evaluate: (fn, arg) => page.evaluate(fn, arg === undefined ? null : arg), raw: { goto: (u) => page.goto(u) } };
  const out = { at: new Date().toISOString(), spot, cells: [] };
  for (const key of ['A', 'B']) {
    await toScene(pg, SCENES[key], spot);
    await page.evaluate(() => { window.__fn = 0; const tick = () => { window.__fn++; if (window.__di.on) requestAnimationFrame(tick); }; window.__di.on = true; window.__di.rows = []; window.__di.all = 0; requestAnimationFrame(tick); });
    for (let i = 0; i < 200 && (await page.evaluate(() => window.__fn)) < 90; i++) await sleep(150);
    const r = await page.evaluate(() => {
      const D = window.__di; D.on = false; const cv = document.getElementById('canvas'), W = cv.width, H = cv.height, Q = 4, gw = Math.ceil(W / Q), gh = Math.ceil(H / Q);
      const frac = D.cvs.map((c) => { try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n / (c.width * c.height); } catch (e) { return null; } });
      const by = new Map(); for (const q of D.rows) { if (!by.has(q[0])) by.set(q[0], []); by.get(q[0]).push(q); }
      const frames = by.size, g1 = window.__fn; const res = [];
      for (const [g, rows] of by) { const M = new Uint8Array(gw * gh); let sum = 0, paint = 0, on = 0;
        for (const q of rows) { const x0 = Math.max(0, q[1]), y0 = Math.max(0, q[2]), x1 = Math.min(W, q[1] + q[3]), y1 = Math.min(H, q[2] + q[4]); if (x1 <= x0 || y1 <= y0) continue; on++;
          const ar = (x1 - x0) * (y1 - y0); sum += ar; paint += ar * (frac[q[6]] == null ? 1 : frac[q[6]]) * Math.min(1, q[5]);
          for (let y = Math.floor(y0 / Q); y < Math.ceil(y1 / Q); y++) for (let x = Math.floor(x0 / Q); x < Math.ceil(x1 / Q); x++) M[y * gw + x] = 1; }
        let u = 0; for (let i = 0; i < M.length; i++) u += M[i]; res.push({ n: rows.length, on, union: u * Q * Q / (W * H), sum: sum / (W * H), paint: paint / (W * H) }); }
      return { frames, g1, res, allDraws: D.all, W, H, twins: D.cvs.length, fracMed: frac.filter((x) => x != null).sort((a, b) => a - b)[frac.length >> 1] };
    });
    const R = r.res, m = (k) => med(R.map((x) => x[k])), mx = (k) => Math.max(...R.map((x) => x[k]));
    const cell = { scene: key, sceneKo: SCENES[key].ko, frames: r.frames, drawsPerFrame: m('n'), onScreenPerFrame: m('on'), allMainDrawsPerFrame: r.allDraws / Math.max(1, r.g1), unionMed: m('union'), unionMax: mx('union'), sumMed: m('sum'), paintMed: m('paint'), twinCanvases: r.twins, fracMed: r.fracMed };
    out.cells.push(cell); console.log(JSON.stringify(cell));
  }
  fs.writeFileSync(path.join(RAW, `넓이2-p${PASS}.json`), JSON.stringify(out)); console.log('쓴 곳 넓이2'); await browser.close();
}

// ── bake (한 존 · 굽기 함수 감쌈) ──
const WRAP_BAKE = (src) => {
  const from = 'function _bakeGroundTile(itx, ity, zlist) {';
  if (src.split(from).length !== 2) return null;
  return src.replace(from, `function _bakeGroundTile(itx, ity, zlist) { const __a = performance.now(); const __r = _bakeGroundTile__o(itx, ity, zlist); const __b = performance.now(); try { if (__r && __r.cv) __r.cv.getContext('2d').getImageData(0, 0, 1, 1); } catch (e) { } const __c = performance.now(); const B = (window.__bk = window.__bk || { n: 0, ms: 0, msF: 0 }); B.n++; B.ms += __b - __a; B.msF += __c - __a; return __r; }\n  function _bakeGroundTile__o(itx, ity, zlist) {`);
};
const LOGGER = () => {   // 프레임마다 한 줄 — 렌더 CPU(_gAcc 차) · 래스터 · rAF 간격 · 굽기 누적 · 적설
  window.__lgStart = (ms) => { window.__lg = null; const rows = []; let pa = window._gAcc || 0, pn = window._gN || 0, pt = performance.now(); const T0 = pt;
    const step = () => { const a = window._gAcc || 0, nn = window._gN || 0, t = performance.now(); const t0 = performance.now(); ctx.getImageData(0, 0, 1, 1); const fl = performance.now() - t0; const B = window.__bk || { n: 0, ms: 0, msF: 0 }; const w = window.__wx ? window.__wx() : null, z = window.__snowZones ? window.__snowZones() : null;
      rows.push({ t: +(t - T0).toFixed(1), dt: +(t - pt).toFixed(2), rec: nn === pn + 1 && a >= pa ? +(a - pa).toFixed(2) : null, ras: +fl.toFixed(2), bn: B.n, bms: +B.ms.toFixed(2), bmsF: +B.msF.toFixed(2), snow: w && w.snow, drop: z && z.drop, own: z && z.own, baked: window.__groundDbg ? window.__groundDbg.baked : null, cached: window.__groundDbg ? window.__groundDbg.cached : null, tiles: window.__groundDbg ? window.__groundDbg.tiles : null });
      pa = window._gAcc || 0; pn = window._gN || 0; pt = t;
      if (t - T0 < ms) requestAnimationFrame(step); else window.__lg = rows; };
    requestAnimationFrame(step); return true; };
  return true;
};
async function logWindow(pg, ms, trigger) {
  await pg.evaluate((m) => window.__lgStart(m), ms); const t0 = Date.now();
  if (trigger) { await sleep(500); await trigger(); }
  for (let i = 0; i < 400; i++) { const r = await pg.evaluate(() => window.__lg); if (r) return r; await sleep(300); }
  throw new Error('로거 시간 초과');
}
function summarize(rows, label, note) {
  // 값이 바뀐 첫 프레임(적설 · 존 값이 바뀐 곳) 뒤 · 굽기 수가 늘어난 프레임 모음
  const b0 = rows[0].bn, bms0 = rows[0].bms, bmsF0 = rows[0].bmsF;
  const bn = rows[rows.length - 1].bn - b0, bms = rows[rows.length - 1].bms - bms0, bmsF = rows[rows.length - 1].bmsF - bmsF0;
  const bakeFr = []; for (let i = 1; i < rows.length; i++) if (rows[i].bn > rows[i - 1].bn) bakeFr.push(i);
  const cost = rows.map((r) => (r.rec == null ? null : r.rec + r.ras)).filter((x) => x != null);
  const first = bakeFr.length ? bakeFr[0] : null, last = bakeFr.length ? bakeFr[bakeFr.length - 1] : null;
  const during = first == null ? [] : rows.slice(first, last + 1).map((r) => (r.rec == null ? null : r.rec + r.ras)).filter((x) => x != null);
  const dtAll = rows.slice(1).map((r) => r.dt), dtDuring = first == null ? [] : rows.slice(first, last + 1).map((r) => r.dt);
  const quiet = rows.filter((r, i) => !bakeFr.includes(i) && i > 3).map((r) => (r.rec == null ? null : r.rec + r.ras)).filter((x) => x != null), quietDt = rows.filter((r, i) => !bakeFr.includes(i) && i > 3).map((r) => r.dt);
  const s0 = rows[0].snow, s1 = rows[rows.length - 1].snow, o0 = rows[0].own, o1 = rows[rows.length - 1].own, d0 = rows[0].drop, d1 = rows[rows.length - 1].drop;
  const out = { label, note: note || '', frames: rows.length, snow: [s0, s1], own: [o0, o1], droppedTiles: d1 - d0, bakedTiles: bn, bakeMsCall: +bms.toFixed(1), bakeMsWithFlush: +bmsF.toFixed(1), msPerTile: bn ? +(bmsF / bn).toFixed(2) : null,
    bakeFrames: bakeFr.length, bakeSpanFrames: first == null ? 0 : last - first + 1, maxBakesInFrame: bakeFr.length ? Math.max(...bakeFr.map((i) => rows[i].bn - rows[i - 1].bn)) : 0,
    frameCostMaxDuring: during.length ? +Math.max(...during).toFixed(2) : null, frameCostMaxQuiet: quiet.length ? +Math.max(...quiet).toFixed(2) : null, frameCostMedQuiet: quiet.length ? +med(quiet).toFixed(2) : null,
    dtMaxDuring: dtDuring.length ? +Math.max(...dtDuring).toFixed(1) : null, dtMaxQuiet: quietDt.length ? +Math.max(...quietDt).toFixed(1) : null, dtMedQuiet: quietDt.length ? +med(quietDt).toFixed(1) : null, dtMaxAll: +Math.max(...dtAll).toFixed(1),
    cachedBefore: rows[0].cached, cachedAfter: rows[rows.length - 1].cached, tilesDrawn: rows[rows.length - 1].tiles };
  return out;
}
async function runBake() {
  const spot = loadSpot().SPOT; await bootWorld({ snow: true });
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); let wrapped = -1;
  await ctx.route('**/client/00-const.js*', async (route) => { const r = await route.fetch(); let t = await r.text(); const w = WRAP_BAKE(t); wrapped = w ? 1 : 0; if (w) t = w; const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding']; await route.fulfill({ response: r, body: t, headers: h }); });
  const e = await L.enter(browser, { ctx, w: 1280, h: 720 }); const page = e.page; if (!e.inWorld) throw new Error('입장 실패');
  console.log('굽기 함수 감쌈', wrapped);
  const pg = { evaluate: (fn, arg) => page.evaluate(fn, arg === undefined ? null : arg) };
  fs.writeFileSync(PH, '0.1'); await sleep(900);
  await FX.setClock(page, { day: DAYN, night: false }); await L.feed(page, DAYN);
  await page.evaluate(LOGGER); await page.evaluate(() => { window.__terrain19.windOff = true; });
  await L.warp(page, spot); await reveal(adaptP(page), spot); await sleep(5000);
  const cases = []; const rec = async (label, note, ms, trigger) => { const rows = await logWindow(pg, ms, trigger); const s = summarize(rows, label, note); cases.push(s); console.log(JSON.stringify(s)); await sleep(1500); };
  const MS = +process.env.WIN || 6000;
  await setSnow(pg, null); await sleep(2500);
  await rec('조용한 창(바뀜 없음)', '실제 적설 .2508 그대로 6 초', MS, null);
  await rec('시험 문 .2508 → .29', '', MS, () => setSnow(pg, 0.29));
  await sleep(2000);
  await rec('시험 문 .29 → .31', '카드 문구 그대로 · 차 .02', MS, () => setSnow(pg, 0.31));
  await sleep(2000);
  await rec('시험 문 .31 → .3101', '아주 작은 차(.0001)', MS, () => setSnow(pg, 0.3101));
  await sleep(2000);
  await rec('시험 문 .3101 → 0', '', MS, () => setSnow(pg, 0));
  await sleep(2000);
  await rec('시험 문 0 → 1', '', MS, () => setSnow(pg, 1));
  await sleep(2000);
  await rec('시험 문 1 → 0', '', MS, () => setSnow(pg, 0));
  await sleep(2000);
  await setSnow(pg, null); await sleep(2500);
  // 하루 넘김 — 서버 시계(`__e2e_clock`) 날 655(.2508) → 656(0) → 655 · 654(0) → 655
  const clk = async (d) => { const w = await FX.setClock(page, { day: d, night: false }); return w; };
  await rec('하루 넘김 655 → 656', '서버 시계(날) · .2508 → 0', MS, () => clk(656));
  await sleep(2000);
  await rec('하루 넘김 656 → 655', '0 → .2508', MS, () => clk(655));
  await sleep(2000);
  await rec('하루 넘김 655 → 654 → …', '.2508 → 0', MS, () => clk(654));
  await sleep(2000);
  await rec('하루 넘김 654 → 655', '0 → .2508', MS, () => clk(655));
  // 걷기(타일 새로 보임 — 값은 그대로) — 참고 줄: 눈 켬에서 땅 타일을 처음 굽는 값
  const walkRows = await logWindow(pg, 8000, async () => { for (let i = 1; i <= 12; i++) { await L.warp(page, [spot[0] + i * 120, spot[1] + i * 60]); await sleep(300); } });
  const ws = summarize(walkRows, '참고: 값은 그대로 · 걸어서 새 타일(멀리 순간이동 12번)', '값이 안 바뀌어도 새 자리 타일은 처음 굽는다'); cases.push(ws); console.log(JSON.stringify(ws));
  fs.writeFileSync(path.join(RAW, `굽기-p${PASS}.json`), JSON.stringify({ at: new Date().toISOString(), spot, wrapped, cases })); console.log('쓴 곳 굽기');
  await browser.close();
}
const adaptP = (page) => ({ evaluate: (fn, arg) => page.evaluate(fn, arg === undefined ? null : arg), raw: null });
// reveal 은 tele 를 쓴다 — Playwright 쪽도 같은 evaluate 이름이라 그대로 동작한다.

// ── seam (존 둘) ──
async function runSeam() {
  await bootWorld({ snow: true, zones: ['hanbando', 'nippon'] });
  const ZC = require(path.join(ROOT, 'server', 'zone-config')).ZONES, HB = ZC.hanbando;
  const TT = require(path.join(ROOT, 'server', 'terrain')); if (TT.setZonesMeta) TT.setZonesMeta(ZC);
  const CHK = require(path.join(ROOT, 'server', 'chunk')), CS = CHK.CHUNK_SIZE; const NB = ZC.nippon;
  const SEAM = HB.worldOffsetX + HB.zoneWidth, W2 = 256;
  const own = (wx, wy) => [['hanbando', HB], ['nippon', NB]].find(([, Z]) => wx >= Z.worldOffsetX && wy >= (Z.worldOffsetY || 0) && wx < Z.worldOffsetX + Z.zoneWidth && wy < (Z.worldOffsetY || 0) + Z.zoneHeight);
  const blk = (wx, wy) => { const o = own(wx, wy); if (!o) return true; const x = wx - o[1].worldOffsetX, y = wy - (o[1].worldOffsetY || 0); return !!(TT.isWaterCellLocal(o[0], x, y) || TT.isRockCellLocal(o[0], x, y)); };
  let WY = null;
  for (let k = 0; k < 160 && WY === null; k++) {
    const wy = (HB.worldOffsetY || 0) + Math.floor(HB.zoneHeight / 2) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 512; let clean = true;
    for (let x = SEAM - 760; x <= SEAM + 420 && clean; x += 16) for (let dy = -64; dy <= 64; dy += 16) if (blk(x, wy + dy)) { clean = false; break; }
    if (clean) WY = wy;
  }
  if (WY === null) throw new Error('열린 줄 없음');
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.route('**/client/00-const.js*', async (route) => { const r = await route.fetch(); let t = await r.text(); const w = WRAP_BAKE(t); if (w) t = w; const h = Object.assign({}, r.headers(), { 'content-length': String(Buffer.byteLength(t)) }); delete h['content-encoding']; await route.fulfill({ response: r, body: t, headers: h }); });
  const e = await L.enter(browser, { ctx, w: 1280, h: 720 }); const page = e.page; if (!e.inWorld) throw new Error('입장 실패');
  const pg = { evaluate: (fn, arg) => page.evaluate(fn, arg === undefined ? null : arg) };
  await FX.setClock(page, { day: DAYN, night: false }); await L.feed(page, DAYN);
  await page.evaluate(LOGGER); await page.evaluate(() => { window.__terrain19.windOff = true; });
  const HX = (wx) => wx - HB.worldOffsetX, HY = (wy) => wy - (HB.worldOffsetY || 0);
  await setSnow(pg, 0.5);   // 한반도(주 존)
  await L.warp(page, [HX(SEAM - 120), HY(WY)]); await sleep(3000);
  let zs = null; for (let i = 0; i < 60; i++) { zs = await page.evaluate(() => window.__snowZones()); if (zs.live.some(([z]) => z === 'nippon')) break; await sleep(500); }
  console.log('존 값', JSON.stringify(zs));
  // 닛폰 존에 봇을 붙여 `__e2e_snow` 를 보낸다(그 존 적설이 바뀐다 → 관측자 줄 `{type:'snow'}` → 주 존 클라가 이웃 값을 받는다)
  const WebSocket = require('ws'); const bot = await new Promise((res) => { const ws = new WebSocket('ws://localhost:3021/?username=&name=seambot&color=%23a0a0a0'); ws.on('message', (d) => { let m; try { m = JSON.parse(d); } catch (e2) { return; } if (m.type === 'welcome') res(ws); }); ws.on('error', () => res(null)); setTimeout(() => res(null), 30000); });
  if (!bot) throw new Error('닛폰 봇 못 붙음');
  const sendN = (v) => bot.send(JSON.stringify({ type: '__e2e_snow', snow: v }));
  const cases = []; const MS = +process.env.WIN || 6000;
  const rec = async (label, note, trig) => { const rows = await logWindow(pg, MS, trig); const s = summarize(rows, label, note); s.zones = await page.evaluate(() => window.__snowZones()); cases.push(s); console.log(JSON.stringify(s)); await sleep(2000); };
  await rec('이웃 존(닛폰) 값 처음 앎 → 바뀜(이음매 w 안 · 한반도 .5)', '닛폰 .2 로 세움', () => sendN(0.2));
  await rec('이웃 존 .2 → .6', '', () => sendN(0.6));
  await rec('이웃 존 .6 → .6001(아주 작은 차)', '', () => sendN(0.6001));
  await rec('이웃 존 .6001 → 0', '', () => sendN(0));
  // 이음매에서 멀리(이웃 존이 화면 밖) — 이웃 값이 바뀌어도 타일을 안 버리나
  await L.warp(page, [HX(SEAM - 1800), HY(WY)]); await sleep(4000);
  await rec('이웃 존 값 바뀜 · 나는 이음매에서 1800 px 떨어짐', '화면 밖 이웃 값', () => sendN(0.9));
  fs.writeFileSync(path.join(RAW, `이음매-p${PASS}.json`), JSON.stringify({ at: new Date().toISOString(), WY, SEAM, cases })); console.log('쓴 곳 이음매');
  try { bot.close(); } catch (e2) { } await browser.close();
}

// ── table ──
function tableCmd() {
  const rd = (f) => { const p = path.join(RAW, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };
  const files = fs.readdirSync(RAW).filter((f) => /^프레임-(끔|켬)-p\d+\.json$/.test(f)).sort();
  const cells = {};   // tag → scene → mode → [runs]
  const evid = {};
  for (const f of files) { const j = JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8'));
    for (const [tag, d] of Object.entries(j)) { if (!d || !d.cells) continue; for (const c of d.cells) { const k = tag + '|' + c.scene; ((cells[k] = cells[k] || {})[j.mode] = (cells[k][j.mode] || [])).push(...c.runs.map((r) => ({ ...r, pass: j.pass }))); (evid[k] = evid[k] || {})[j.mode] = c; } } }
  const agg = (runs) => { const all = [].concat(...runs.map((r) => r.all)); return { runs: runs.length, frames: all.length, med: med(runs.map((r) => r.allMed)), p90: med(runs.map((r) => r.allP90)), medAll: med(all), p90All: p90(all), meds: runs.map((r) => +r.allMed.toFixed(2)), p90s: runs.map((r) => +r.allP90.toFixed(2)), load: runs.map((r) => r.load0[0] + '→' + r.load1[0]), madeDelta: runs.map((r) => r.madeDelta), max: Math.max(...runs.map((r) => r.allMax)) }; };
  const J = { at: new Date().toISOString(), cells: {} }; const TAGKO = { 'chromium-1280x720': '크롬 1280×720', 'webkit-1280x720': 'WebKitGTK 1280×720', 'chromium-1024x768': '크롬 1024×768(저사양)' };
  const L2 = ['# 표 — 프레임 끔 ↔ 켬 (T1630 · 눈 층) — 한 프레임 CPU ms(기록 + 래스터)', '', '재는 법: T1614 · T1629 와 같은 자(`scripts/t1630-frames.js`) — `render()` 기록(`_gAcc`) + 프레임마다 `getImageData` 래스터. 판 둘(끔 = `T487_SNOW` 없음 · 켬 = `T487_SNOW=1`) × 칸마다 회 × 프레임. "가운데" = 회 가운데값들의 가운데 · "p90" = 회 p90 들의 가운데. 위치 = 같은 자리(눈 층이 가장 많이 그려진 마을 한복판 둘레).', ''];
  L2.push('| 칸 | 끔 가운데 | 켬 가운데 | 차 | 끔 p90 | 켬 p90 | 차 | 끔 회별 가운데 | 켬 회별 가운데 | 켬 마스크 굽기(회 안) | 부하(회 앞→뒤) 끔 / 켬 |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const k of Object.keys(cells).sort()) { const [tag, sc] = k.split('|'); const m = cells[k]; if (!m.off || !m.on) continue; const a = agg(m.off), b = agg(m.on);
    J.cells[k] = { off: a, on: b, evidenceOn: evid[k].on && evid[k].on.evidence, evidenceOff: evid[k].off && evid[k].off.evidence };
    const f = (x) => x.toFixed(2); L2.push(`| ${TAGKO[tag] || tag} · ${SCENES[sc].ko} | ${f(a.med)} | ${f(b.med)} | ${(b.med - a.med >= 0 ? '+' : '') + f(b.med - a.med)} | ${f(a.p90)} | ${f(b.p90)} | ${(b.p90 - a.p90 >= 0 ? '+' : '') + f(b.p90 - a.p90)} | ${a.meds.join(' / ')} | ${b.meds.join(' / ')} | ${b.madeDelta.join(' / ')} | ${a.load.join(' ')} / ${b.load.join(' ')} |`); }
  L2.push('', '## 켬이 실제로 눈을 그렸나(층별 칠 수 · 지난 프레임 · `__snowLayers`)', '');
  for (const k of Object.keys(J.cells).sort()) { const e = J.cells[k].evidenceOn; if (e) L2.push(`- ${TAGKO[k.split('|')[0]]} · ${SCENES[k.split('|')[1]].ko}: 적설 ${e.snow} · 강수 ${e.precip} · 칠 합 ${e.sum} · ${JSON.stringify(e.n)} · 마스크 made ${e.made} fail ${e.fail} wait ${e.wait}`); }
  fs.writeFileSync(path.join(OUT, '프레임.json'), JSON.stringify(J, null, 1)); fs.writeFileSync(path.join(OUT, '표-프레임.md'), L2.join('\n') + '\n'); console.log('쓴 곳 표-프레임.md · 프레임.json');
  // 땅 굽기 표
  const bk = rd('굽기-p1.json'), sm = rd('이음매-p1.json'), ar = rd('넓이-p1.json'), a2 = rd('넓이2-p1.json');
  const G = ['# 표 — 땅 캐시 다시 굽기 (T1630) · 다시 그리는 넓이 · 마스크 굽기', '', '재는 법: 크롬(켬) · `route` 로 쪽에 실린 `00-const.js` 의 `_bakeGroundTile` 을 감싸 `performance.now` 로 잰다(굽는 캔버스에 `getImageData` 한 번으로 래스터를 그 안에서 끝낸다 = "래스터 포함" ms). 프레임마다 렌더 CPU(`_gAcc` 차 + 래스터) · rAF 간격. 서버 시계는 실제(빨리 감지 않음).', ''];
  const row = (s) => `| ${s.label} | ${s.snow[0]} → ${s.snow[1]} | ${s.droppedTiles} | ${s.bakedTiles} | ${s.bakeMsWithFlush} (호출만 ${s.bakeMsCall}) | ${s.msPerTile} | ${s.bakeSpanFrames} 프레임 · 한 프레임 최대 ${s.maxBakesInFrame}장 | ${s.frameCostMaxDuring} | ${s.frameCostMaxQuiet} (가운데 ${s.frameCostMedQuiet}) | ${s.dtMaxDuring} | ${s.dtMaxQuiet} (가운데 ${s.dtMedQuiet}) |`;
  const H = ['| 경우 | 적설 | 버린 타일 | 다시 구운 타일 | 굽기 ms 합(래스터 포함) | 타일당 ms | 굽는 데 걸린 프레임 | 굽는 동안 프레임 CPU 최대 | 그 밖 프레임 CPU 최대 | 굽는 동안 rAF 간격 최대 | 그 밖 rAF 간격 최대 |', '|---|---|---|---|---|---|---|---|---|---|---|'];
  if (bk) { G.push('## 한 존 — 적설 값이 바뀔 때', '', ...H, ...bk.cases.map(row), ''); }
  if (sm) { G.push('## 존 둘 — 이웃 존 값이 바뀔 때(한반도 · 닛폰)', '', ...H, ...sm.cases.map(row), ''); }
  if (ar) { G.push('## 다시 그리는 넓이 · 마스크 굽기(켬 · 크롬 1280×720)', '', '| 장면 | 프레임 | 칠 상자 합집합(화면 몫) 가운데 / 최대 | 상자 합(겹침 포함) | 칠 수(주 캔버스) | 쌍둥이 마스크 굽기(구간 안) | 눈 0 ↔ 실제 화소 차 |', '|---|---|---|---|---|---|---|', ...ar.cells.map((c) => `| ${c.sceneKo} | ${c.frames} | ${(c.unionMed * 100).toFixed(1)} % / ${(c.unionMax * 100).toFixed(1)} % | ${(c.sumMed * 100).toFixed(1)} % | ${c.cntMed} | ${c.madeDelta} | ${c.pixelDiff ? (c.pixelDiff.share * 100).toFixed(1) + ' % (' + c.pixelDiff.snowPx + ' / ' + (c.pixelDiff.total - c.pixelDiff.noisePx) + ')' : '-'} |`), '', '층별 화면 몫(프레임 평균 · 상자 합):', ...ar.cells.map((c) => `- ${c.sceneKo}: ${Object.entries(c.perLayer).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v * 100).toFixed(1) + '%').join(' · ')}`), ''); }
  if (a2) { G.push('## 다시 그리는 넓이 2 — 눈 쌍둥이 마스크를 주 캔버스에 찍은 `drawImage`(쪽에 실리는 감쌈 · 변환 · 알파 반영)', '', '`putImageData` 로 만든 캔버스(= 눈 쌍둥이 + 몇 가지 다른 것)의 `drawImage` 를 센다 — 화면 몫은 화면 안으로 자른 상자 기준(겹침은 합에 중복 · 합집합엔 한 번). "칠한 몫" = 상자 × 마스크의 안 투명한 화소 몫 × 그린 알파(겹침 중복 · 눈 말고 다른 putImageData 캔버스가 섞였을 수 있어 어림).', '', '| 장면 | 프레임 | 마스크 찍기 / 프레임 | 그 가운데 화면에 닿는 것 | 주 캔버스 drawImage 전부 / 프레임 | 상자 합집합 | 상자 합(겹침 중복) | 칠한 몫(어림) |', '|---|---|---|---|---|---|---|---|', ...a2.cells.map((c) => `| ${c.sceneKo} | ${c.frames} | ${c.drawsPerFrame} | ${c.onScreenPerFrame} | ${Math.round(c.allMainDrawsPerFrame)} | ${(c.unionMed * 100).toFixed(1)} % | ${(c.sumMed * 100).toFixed(0)} % | ${(c.paintMed * 100).toFixed(0)} % |`), ''); }
  G.push('## 읽기(재는 자의 한 줄들 — 판정 아님)', '',
    '- 적설 값이 바뀌면 화면의 땅 타일 16장(1280×720)을 전부 버리고 다시 굽는다(차 .0001 도 같다 — 지문 없이 값이 다르기만 하면). 굽기 예산 `GT_BAKE_PER_FRAME` = 5장/프레임 → 4프레임에 걸친다 · 합 90 ~ 145 ms(래스터 포함 · 타일당 5.6 ~ 9.3 ms) · 굽는 프레임 CPU 최대 45 ~ 99 ms(가운데 프레임 13 ~ 21 ms). 한 존에서 값이 바뀌는 때는 하루 한 번(세계 값) · 이음매 곁에선 이웃 존 값이 바뀔 때마다(한 번에 11장 · 3프레임 · 50 ~ 60 ms · 최대 프레임 38 ~ 57 ms) · 이음매에서 1800 px 떨어지면 0장.',
    '- 줄이는 길 ㉠(s_b = ⌊16 s⌋/16 굽기 + 덧칠) = **지금은 필요한 크기가 아니다** — 값이 바뀌는 때가 하루 한 번(이음매 곁은 이웃 값 변화마다)이고 한 번 값 = 0.1 초짜리 4프레임 덜컥임이다. 이 덜컥임은 T1630 이전(적설이 지문에 있던 때 = 값이 바뀌면 `clear`)과 같은 몫이고 T1630 ④ 가 존 값이 바뀐 존에만 걸치게 줄였다. ㉠ 이 값을 하는 때 = 적설이 하루 안에서 이어서 바뀌는 기후(녹는 낮 · 눈이 오는 동안)를 켜거나 불 곁을 땅 굽기에 넣을 때(지금 불 곁은 굽기 밖 쌍둥이 땅이라 0).',
    '- 굽는 동안 5장/프레임 예산 때문에 아직 못 구운 자리는 그 프레임 동안 배경색이다(34-m-renderloop 188행 `continue`) — 16장이면 3프레임(11 · 6 · 1장 비움 ≈ 50 ms) — 화소로 확인한 값은 아니다(구조 · 수로 어림). T1630 이전에도 값이 바뀔 때 `clear` 로 같은 일이 있었다.', '');
  fs.writeFileSync(path.join(OUT, '표-땅굽기.md'), G.join('\n') + '\n'); console.log('쓴 곳 표-땅굽기.md');
}

(async () => {
  if (CMD === 'scout') await runScout();
  else if (CMD === 'frames') await runFrames(MODE);
  else if (CMD === 'split') await runSplit();
  else if (CMD === 'area') await runArea();
  else if (CMD === 'area2') await runArea2();
  else if (CMD === 'bake') await runBake();
  else if (CMD === 'seam') await runSeam();
  else if (CMD === 'table') tableCmd();
  else { console.error('쓰는 법: scout | frames <on|off> <PASS> | area | bake | seam | table'); process.exit(2); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
