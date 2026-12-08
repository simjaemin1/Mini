#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1629 할 일 5 (가) 프레임 · (나) 그림판 무게 · (다) 첫 로드 바이트 — 잰 자)
// === scripts/t1629-frames.js — 잎 철 손잡이(끔 ↔ 켬)가 프레임 · 바이트에 더하는 몫 [T1629 2026-12-04] ====================
// 하네스가 아니다(판정 0 — 수를 JSON 에 적고 사람이 읽는다). 제품 코드 0줄 수정. 재는 법 = T1614 프레임(`t1614-frames.js`) · 9-28 과 같은 자:
//   한 프레임 CPU ms = 제품 render() 기록(`_gAcc`) + 프레임마다 `getImageData` 로 강제한 래스터.
// 쓰는 법:
//   node scripts/t1629-frames.js frames <on|off> <PASS>      존(손잡이 끔 = env T1629_LEAF_SEASON=0)을 띄우고 크롬 · WebKitGTK 로 장면 둘(가을 · 겨울)을 칸마다 RUNS 회 × FRAMES 프레임
//   node scripts/t1629-frames.js bytes <on|off> <PASS>       냉캐시 접속 첫 로드 바이트(크롬 CDP) — 가을 한가운데 · 가을 끝 이틀 앞
//   node scripts/t1629-frames.js weight                      수관 철 판 PNG · webp 바이트 → 표-무게.md
//   node scripts/t1629-frames.js table                       모은 칸 → 프레임.json · 표-프레임.md
'use strict';
process.env.WEATHER_SEED = '1020';
const path = require('path'), fs = require('fs'), { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '계측', 'T1629_2026-12-04'); const RAW = path.join(OUT, '프레임-raw'); fs.mkdirSync(RAW, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const [CMD, MODE, PASS] = [process.argv[2], process.argv[3], process.argv[4] || '1'];
if (CMD === 'frames' || CMD === 'bytes') require('./lib-port').hold(3010, 3020, 3021);
const L = require('./t1629-lib'); const { FX, D, TBL } = L;
const BD = require('./browser-driver');
const CH = require(path.join(ROOT, 'server', 'chunk.js')); const ZC = require(path.join(ROOT, 'server', 'zone-config.js'));
const RUNS = +process.env.RUNS || 3, FRAMES = +process.env.FRAMES || 300;
const SRV = '/tmp/t1629f'; fs.mkdirSync(SRV, { recursive: true });
const PH = SRV + '/phase.txt'; fs.writeFileSync(PH, '0.25');
const MODE_KO = { on: '켬', off: '끔' };
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
const p90 = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * 0.9))] : null; };
const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ').slice(0, 3).map(Number);
const psOthers = () => { const r = spawnSync('sh', ['-c', "ps -eo pid,pcpu,comm,args --sort=-pcpu | awk 'NR>1 && $2>5.0' | cut -c1-120"]).stdout.toString().trim(); return r ? r.split('\n') : []; };
const kindOf = L.kindOf;
const BROAD = Object.keys(TBL).filter((k) => kindOf(k) !== 'con');

// ── 자리(t1629-serve 와 같은 고르기 · 한 번 골라 적어 둔다) ──
function pickSite() {
  const Z = ZC.ZONES.hanbando, CS = CH.CHUNK_SIZE, cache = new Map();
  const trees = (cx, cy) => { const k = cx + ',' + cy; if (!cache.has(k)) { let r = []; try { r = CH.generateChunkResources('hanbando', Z.biome, cx, cy, CS, new Set(), 0) || []; } catch (e) { r = []; } cache.set(k, r.filter((t) => t.type === 'tree' && t.sp)); } return cache.get(k); };
  const NX = Math.floor(Z.zoneWidth / CS), NY = Math.floor(Z.zoneHeight / CS); let best = null;
  for (let cx = 6; cx < NX - 6; cx += 2) for (let cy = 6; cy < NY - 6; cy += 2) {
    const X = cx * CS + CS / 2, Y = cy * CS + CS / 2; const n = { aut: 0, win: 0, con: 0, all: 0 }; let near = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of trees(cx + i, cy + j)) {
      const ix = (t.x - t.y) - (X - Y), iy = ((t.x + t.y) - (X + Y)) / 2;
      if (Math.hypot(t.x - X, t.y - Y) < 40) near++;
      if (Math.abs(ix) > 640 || iy < -380 || iy > 420) continue;
      n.all++; const k = kindOf(t.sp); if (k) n[k]++;
    }
    if (near || n.aut < 20 || n.win < 2 || n.con < 4 || n.all < 45 || n.all > 90) continue;
    const score = n.aut + 2 * n.con + 2 * n.win; if (!best || score > best.score) best = { cx, cy, X, Y, n, score };
  }
  return best;
}
let SPOT, SITE;
function spot() {
  const f = path.join(SRV, 'spot.json');
  if (fs.existsSync(f)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); SPOT = j.SPOT; SITE = j.site; return; }
  SITE = pickSite(); SPOT = [Math.floor(SITE.X / 32) * 32 + 16, Math.floor(SITE.Y / 32) * 32 + 16];
  fs.writeFileSync(f, JSON.stringify({ SPOT, site: SITE }));
}

const procs = [];
const boot = (cmd, args, env, log) => { const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...(env || {}) }, stdio: log ? ['ignore', 'pipe', 'pipe'] : 'ignore' }); if (log) { const lg = fs.createWriteStream(path.join(SRV, log)); p.stdout.pipe(lg); p.stderr.pipe(lg); } procs.push(p); return p; };
const killAll = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) { } } };
process.on('exit', killAll);
async function bootServer(mode) {
  const FB = require('./fixture-boot');
  for (const f of fs.readdirSync(SRV)) if (/\.db(-wal|-shm)?$/.test(f)) fs.unlinkSync(path.join(SRV, f));
  const WRAP = path.join(SRV, 'zone-wrap.js');
  fs.writeFileSync(WRAP, `const path=require('path');const fs=require('fs');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d;
const setPh=(p)=>{ cfg.WORLD.worldEpoch=Date.now()-Math.round(d*p); };
setPh(parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8'))||0.25);
fs.watchFile(${JSON.stringify(PH)},{interval:200},()=>{ try{ const v=parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8')); if(Number.isFinite(v)) setPh(v); }catch(e){} });
Object.assign(cfg.ZONES.hanbando,{ mainSquare: { x: ${SPOT[0]}, y: ${SPOT[1]}, name: '잎 철 프로브' } });
require(path.join(ROOT,'server','zone.js'));`);
  const c = boot('node', [path.join(ROOT, 'server/central.js')], { PORT: '3010', DB_PATH: SRV + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, 'central.log');
  await FB.waitUp(c, /central server up on/, { name: 'central' });
  const env = { PORT: String(ZC.ZONES.hanbando.port), ZONE_ID: 'hanbando', DB_PATH: SRV + '/w.db', CENTRAL_URL: 'http://localhost:3010', ENABLE_VILLAGES: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', CHAR_SPRITE: 'on' };
  const base = { ...process.env }; delete base.T1629_LEAF_SEASON; for (const k of ['T487_SNOW', 'T500_WINTER_FX', 'T492_SEASON_AMB']) delete base[k];
  const z = spawn('node', [WRAP], { cwd: ROOT, env: { ...base, ...env, ...(mode === 'off' ? { T1629_LEAF_SEASON: '0' } : {}) }, stdio: ['ignore', 'pipe', 'pipe'] });
  const lg = fs.createWriteStream(path.join(SRV, 'zone.log')); z.stdout.pipe(lg); z.stderr.pipe(lg); procs.push(z);
  const r = await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 600000 });
  if (!r.ok) throw new Error('존 못 뜸');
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
const INSTALL = () => {
  window.__fsStart = (n) => {
    window.__fr = null; const rec = [], ras = []; let pa = window._gAcc || 0, pn = window._gN || 0, guard = 0;
    const step = () => {
      const a = window._gAcc || 0, nn = window._gN || 0;
      const f0 = performance.now(); ctx.getImageData(0, 0, 1, 1); const fl = performance.now() - f0;
      if (nn === pn + 1 && a >= pa) { rec.push(+(a - pa).toFixed(3)); ras.push(+fl.toFixed(3)); }
      pa = window._gAcc || 0; pn = window._gN || 0;
      if (rec.length < n && ++guard < n * 6) requestAnimationFrame(step); else window.__fr = { rec, ras, guard };
    };
    requestAnimationFrame(step); return true;
  };
  return true;
};
async function sampleFrames(pg, n) {
  await pg.evaluate((k) => window.__fsStart(k), n); const t0 = Date.now();
  for (;;) { const r = await pg.evaluate(() => window.__fr); if (r) return r; if (Date.now() - t0 > 240000) throw new Error('프레임 표본 시간 초과'); await sleep(400); }
}
// 장면에서 켬이 실제로 철 판을 그렸나 — 그루 수로(그리는 `__treeSpriteFor` = 받기 대체 포함) · 화면 안 그루만 따로 센다
const EVID = (a) => {
  const S = new Set(a.names), B = new Set(a.broad); const P = window.__leafPlates ? window.__leafPlates([myCalendar]) : null; if (!P) return null;
  const cv = document.getElementById('canvas'), W = cv ? cv.width : 1280, H = cv ? cv.height : 720;
  const o = { known: P.trees.length, knownBroad: 0, knownDrawnSeason: 0, scr: 0, scrBroad: 0, scrDrawnSeason: 0, scrPickedSeason: 0, scrConifer: 0, scrConiferDrawnSeason: 0, on: P.on, day: myCalendar && myCalendar.day, season: myCalendar && myCalendar.season, dos: myCalendar && myCalendar.dayOfSeason, W, H };
  P.trees.forEach((t, i) => {
    const d = window.__treeSpriteFor(t[0], t[1], t[2], false) || '', p = P.dict[P.rows[i].charCodeAt(0) - 48], br = B.has(t[0]);
    if (br) o.knownBroad++; if (S.has(d)) o.knownDrawnSeason++;
    const s = window.__w2s(t[1], t[2]); if (!(s.px > 0 && s.px < W && s.py > 0 && s.py < H + 60)) return;
    o.scr++; if (br) { o.scrBroad++; if (S.has(p)) o.scrPickedSeason++; if (S.has(d)) o.scrDrawnSeason++; } else { o.scrConifer++; if (S.has(d)) o.scrConiferDrawnSeason++; }
  });
  return o;
};
const SC = { A: { ko: '가을 한가운데', day: D.A_MID }, W: { ko: '겨울 한가운데', day: D.W_MID } };

async function runFrames(kind, mode) {
  const D2 = kind === 'webkit' ? await BD.webkitGtkDriver(boot) : await BD.playwrightDriver('chromium');
  const P = await D2.page(1280, 720); const pg = adapt(P);
  const out = { kind, version: D2.version, mode, W: 1280, H: 720, runsPer: RUNS, framesPer: FRAMES, pass: PASS, at: new Date().toISOString(), others: psOthers(), cells: [] };
  if (!(await enter(pg))) throw new Error('입장 실패');
  for (const key of ['A', 'W']) {
    const S = SC[key]; const clk = { day: S.day, night: false };
    fs.writeFileSync(PH, '0.25'); await sleep(900);
    if (!(await enter(pg))) throw new Error('재입장 실패');
    const c1 = await FX.setClock(pg, clk); if (!(await enter(pg))) throw new Error('재입장 실패 2'); const c2 = await FX.setClock(pg, clk);
    if (!(c1.ok && c2.ok)) console.log('★시계 못 얼림');
    await pg.evaluate(INSTALL); await tele(pg, SPOT[0], SPOT[1]); await sleep(+process.env.SETTLE || 9000);
    await pg.evaluate(() => { if (window.__terrain19) window.__terrain19.windOff = true; return true; });
    // 철 판이 다 받아질 때까지(켬) — 받기 대체(성목판)가 재는 프레임에 끼지 않게
    let ev = null;
    for (let k = 0; k < 40; k++) { ev = await pg.evaluate(EVID, { names: L.SEASON_ARR, broad: BROAD }); if (!ev || ev.scrBroad === 0 || ev.scrDrawnSeason >= ev.scrPickedSeason) { if (k > 2) break; } await sleep(500); }
    const hold = await pg.evaluate(() => (window.__leafHold ? window.__leafHold() : null));
    const cell = { scene: key, sceneKo: S.ko, day: S.day, evidence: ev, hold, runs: [] };
    console.log(`[${kind} ${MODE_KO[mode]}] ${S.ko} · 날 ${S.day} · 화면 안 활엽 ${ev && ev.scrBroad} · 철 판 그린 ${ev && ev.scrDrawnSeason} · 침엽 ${ev && ev.scrConifer}(철 판 ${ev && ev.scrConiferDrawnSeason}) · 아는 그루 ${ev && ev.known}(철 판 ${ev && ev.knownDrawnSeason}) · 켬 칸 ${ev && ev.on}`);
    for (let r = 0; r < RUNS; r++) {
      const l0 = load(), t0 = Date.now(); const s = await sampleFrames(pg, FRAMES);
      const all = s.rec.map((v, i) => +(v + s.ras[i]).toFixed(3));
      const run = { n: all.length, wallMs: Date.now() - t0, load0: l0, load1: load(), recMed: med(s.rec), rasMed: med(s.ras), allMed: med(all), allP90: p90(all), allMax: Math.max(...all), all };
      cell.runs.push(run);
      console.log(`   회 ${r + 1}: ${run.n} 프레임 · 가운데 ${run.allMed.toFixed(2)}ms (기록 ${run.recMed.toFixed(2)} + 래스터 ${run.rasMed.toFixed(2)}) · p90 ${run.allP90.toFixed(2)}ms · 부하 ${run.load0.join('/')}→${run.load1.join('/')}`);
    }
    cell.evidenceEnd = await pg.evaluate(EVID, { names: L.SEASON_ARR, broad: BROAD });
    out.cells.push(cell);
  }
  await P.close(); await D2.close();
  const f = path.join(RAW, `${kind}-${MODE_KO[mode]}-p${PASS}.json`); fs.writeFileSync(f, JSON.stringify(out)); console.log('쓴 곳', f);
}

// ── (다) 첫 로드 바이트 — 냉캐시(새 브라우저 문맥 · 캐시 없음) · 크롬 CDP · 입장 뒤 BYTES_MS 동안 받은 것 ──
async function runBytes(mode) {
  const { chromium } = require('playwright'); const browser = await chromium.launch({ headless: true });
  const cells = [];
  const days = [['A', '가을 한가운데', D.A_MID], ['E', '가을 끝 이틀 앞(다음 철 미리 받기 구간)', D.B_WIN - 2]];
  // 시계는 한 창이 세워 둔다(서버가 얼린 시계 — 잰 창은 새로 접속해 달력을 welcome 으로 받는다)
  for (const [key, ko, day] of days) {
    const setter = await (await browser.newContext({ viewport: { width: 800, height: 500 } })).newPage();
    await setter.goto('http://localhost:3010/'); await setter.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
    try { await (await setter.$('#enter')).click(); } catch (e) { }
    await FX.waitInWorld(setter); await FX.setClock(setter, { day, night: false }); await setter.close();
    for (let r = 0; r < (+process.env.BRUNS || 3); r++) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: false });
      const reqs = new Map(); let wire = 0, n = 0; const byType = {};
      cdp.on('Network.responseReceived', (e) => reqs.set(e.requestId, { url: e.response.url, type: e.type, status: e.response.status, fromCache: !!e.response.fromDiskCache }));
      cdp.on('Network.loadingFinished', (e) => { const q = reqs.get(e.requestId); if (!q) return; const b = e.encodedDataLength || 0; wire += b; n++; const t = q.type || 'Other'; byType[t] = byType[t] || { n: 0, bytes: 0 }; byType[t].n++; byType[t].bytes += b; q.bytes = b; });
      await page.goto('http://localhost:3010/');
      await page.waitForFunction(() => { const b = document.getElementById('enter'); return !!(b && b.onclick && !b.disabled); }, { timeout: 90000 }).catch(() => {});
      try { await (await page.$('#enter')).click(); } catch (e) { }
      await FX.waitInWorld(page); await sleep(+process.env.BYTES_MS || 15000);
      const ev = await page.evaluate(EVID, { names: L.SEASON_ARR, broad: BROAD }).catch(() => null);
      const seasonImg = [...reqs.values()].filter((q) => /\/assets\/trees\/tree\d+_[fw]\.(png|webp)/.test(q.url));
      cells.push({ scene: key, sceneKo: ko, day, run: r + 1, wireBytes: wire, requests: n, byType, seasonImgN: seasonImg.length, seasonImgBytes: seasonImg.reduce((a, q) => a + (q.bytes || 0), 0), seasonImgs: seasonImg.map((q) => q.url.replace(/^.*\//, '').replace(/\?.*$/, '')), evidence: ev });
      console.log(`[${MODE_KO[mode]}] ${ko} 회 ${r + 1}: 전부 ${(wire / 1024).toFixed(0)} KB · 요청 ${n} · 철 판 그림 ${seasonImg.length}장 ${(cells[cells.length - 1].seasonImgBytes / 1024).toFixed(0)} KB · 그린 철 판(화면) ${ev && ev.scrDrawnSeason}`);
      await ctx.close();
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(RAW, `bytes-${MODE_KO[mode]}-p${PASS}.json`), JSON.stringify({ mode, at: new Date().toISOString(), cells }));
}

// ── (나) 무게 ──
function weight() {
  const dir = path.join(ROOT, 'public/assets/trees'); const names = new Set(), whose = {};
  for (const [id, e] of Object.entries(TBL)) for (const k of ['sprites_autumn', 'sprites_winter']) for (const n of (e[k] || [])) { names.add(n); (whose[n] = whose[n] || []).push(id + '.' + k.replace('sprites_', '')); }
  const rows = [...names].sort().map((n) => { const f = (x) => { try { return fs.statSync(path.join(dir, n + x)).size; } catch (e) { return null; } }; return { n, png: f('.png'), webp: f('.webp'), whose: whose[n] }; });
  const sum = (a, k) => a.reduce((s, r) => s + (r[k] || 0), 0);
  const grp = (re) => rows.filter((r) => re.test(r.n));
  const A = grp(/_f$/), W = grp(/_w$/);
  const kb = (v) => (v == null ? '-' : (v / 1024).toFixed(1));
  const Ls = ['# T1629 그림판 무게 — 수관 철 판(종 표 `tree_species.json` 의 `sprites_autumn` · `sprites_winter` 가 가리키는 그림)', '', `\`public/assets/trees/\` 의 파일 크기(디스크 바이트 · 압축 전). 장 수 ${rows.length}(가을 ${A.length} · 겨울 ${W.length}). 없는 꼴은 "-".`, '',
    '| 그림 | 철 | PNG KB | webp KB | 쓰는 종 |', '|---|---|---:|---:|---|'];
  for (const r of rows) Ls.push(`| ${r.n} | ${/_f$/.test(r.n) ? '가을' : '겨울'} | ${kb(r.png)} | ${kb(r.webp)} | ${r.whose.join(' · ')} |`);
  Ls.push('', '| 합 | 장 | PNG KB | webp KB |', '|---|---:|---:|---:|', `| 가을 판 | ${A.length} | ${kb(sum(A, 'png'))} | ${kb(sum(A, 'webp'))} |`, `| 겨울 판 | ${W.length} | ${kb(sum(W, 'png'))} | ${kb(sum(W, 'webp'))} |`, `| **전부** | ${rows.length} | **${kb(sum(rows, 'png'))}** | **${kb(sum(rows, 'webp'))}** |`);
  const all = rows.map((r) => r.png).concat(rows.map((r) => r.webp)); const miss = rows.filter((r) => r.png == null || r.webp == null).map((r) => r.n);
  Ls.push('', `없는 꼴이 있는 그림: ${miss.length ? miss.join(', ') : '없음(모든 그림이 PNG · webp 둘 다 있다)'}`);
  fs.writeFileSync(path.join(OUT, '표-무게.md'), Ls.join('\n') + '\n'); fs.writeFileSync(path.join(OUT, '무게.json'), JSON.stringify({ rows, sum: { aut: { png: sum(A, 'png'), webp: sum(A, 'webp') }, win: { png: sum(W, 'png'), webp: sum(W, 'webp') }, all: { png: sum(rows, 'png'), webp: sum(rows, 'webp') } } }, null, 1)); console.log(Ls.join('\n')); void all;
}

// ── 표 ──
function table() {
  const files = fs.readdirSync(RAW).filter((f) => /^(chromium|webkit)-.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));
  const cells = new Map();
  for (const o of files) for (const cc of o.cells) { const k = `${o.kind}|${o.mode}|${cc.scene}`; const c = cells.get(k) || { o, cc, runs: [], pass: [], others: [], ev: [] }; c.runs.push(...cc.runs); c.pass.push({ pass: o.pass, med: med(cc.runs.map((r) => r.allMed)), p90: med(cc.runs.map((r) => r.allP90)), load: Math.max(...cc.runs.map((r) => Math.max(...r.load0, ...r.load1))) }); c.others.push(...o.others); c.ev.push(cc.evidence); cells.set(k, c); }
  const rows = [...cells.values()].map((c) => ({ kind: c.o.kind, version: c.o.version, mode: c.o.mode, scene: c.cc.scene, sceneKo: c.cc.sceneKo, day: c.cc.day, evidence: c.ev[0], n: c.runs.length,
    med: med(c.runs.map((r) => r.allMed)), p90: med(c.runs.map((r) => r.allP90)), pooledMed: med([].concat(...c.runs.map((r) => r.all))), pooledP90: p90([].concat(...c.runs.map((r) => r.all))), runsMed: c.runs.map((r) => r.allMed), runsP90: c.runs.map((r) => r.allP90),
    loadMax: Math.max(...c.runs.map((r) => Math.max(...r.load0, ...r.load1))), perPass: c.pass, others: [...new Set(c.others)] }));
  fs.writeFileSync(path.join(OUT, '프레임.json'), JSON.stringify({ made: new Date().toISOString(), note: '한 프레임 CPU ms = 제품 render() 기록 + 래스터 강제. 칸 값 = 회별 값(판 둘 × 3 = 6 회)의 가운데값. p90 = 회별 p90 의 가운데값(풀링 값도 적는다)', rows }, null, 1));
  const f2 = (v) => (v == null ? '-' : v.toFixed(2)), sg = (v) => (v >= 0 ? '+' : '') + v.toFixed(2);
  const find = (k, m, s) => rows.find((r) => r.kind === k && r.mode === m && r.scene === s);
  const Ls = ['# T1629 프레임 — 잎 철 끔(`T1629_LEAF_SEASON=0`) ↔ 켬 (2026-12-04 · 가지 batch/winter-on-1204)', '',
    '한 프레임 CPU ms = 제품 `render()` 기록(`_gAcc`) + 프레임마다 `getImageData` 로 강제한 래스터(T1614 · 9-28 과 같은 자). 1280×720 · 칸마다 판 둘(끔 먼저 · 켬 먼저) × 3 회 × 300 프레임. 칸 값 = 6 회의 회별 값의 가운데. 눈 셋 끔 · 존은 한반도 한 곳 · 마을 0 · 자리 = 시더 정본이 고른 숲(화면 하나에 활엽 · 침엽 · 버들).', '',
    '| 브라우저 | 장면 | 끔 가운데 | 끔 p90 | 켬 가운데 | 켬 p90 | 켬−끔(가운데) | 켬−끔(p90) | 부하 최대(끔/켬) | 켬이 그린 철 판(화면 안 활엽 중) | 끔이 그린 철 판 |', '|---|---|---:|---:|---:|---:|---:|---:|---|---|---|'];
  for (const k of ['chromium', 'webkit']) for (const s of ['A', 'W']) {
    const a = find(k, 'off', s), b = find(k, 'on', s); if (!a && !b) continue;
    const ev = (r) => (r ? `${r.evidence.scrDrawnSeason}/${r.evidence.scrBroad} 그루(침엽 ${r.evidence.scrConifer} 중 ${r.evidence.scrConiferDrawnSeason})` : '-');
    Ls.push(`| ${k === 'webkit' ? 'WebKitGTK' : '크롬 headless'} | ${(a || b).sceneKo}(날 ${(a || b).day}) | ${f2(a && a.med)} | ${f2(a && a.p90)} | ${f2(b && b.med)} | ${f2(b && b.p90)} | ${a && b ? sg(b.med - a.med) : '-'} | ${a && b ? sg(b.p90 - a.p90) : '-'} | ${a ? a.loadMax.toFixed(2) : '-'} / ${b ? b.loadMax.toFixed(2) : '-'} | ${ev(b)} | ${ev(a)} |`);
  }
  Ls.push('', '판별 값(가운데 / p90 · 판 1 = 끔 먼저 · 판 2 = 켬 먼저)', '', '| 브라우저 | 장면 | 모드 | 판 | 가운데 | p90 | 부하 최대 |', '|---|---|---|---|---:|---:|---:|');
  for (const r of rows.sort((x, y) => (x.kind + x.scene + x.mode).localeCompare(y.kind + y.scene + y.mode))) for (const p of r.perPass) Ls.push(`| ${r.kind} | ${r.sceneKo} | ${MODE_KO[r.mode]} | ${p.pass} | ${f2(p.med)} | ${f2(p.p90)} | ${p.load.toFixed(2)} |`);
  Ls.push('', '버전: ' + [...new Set(rows.map((r) => `${r.kind} ${r.version}`))].join(' · '), '', '재기 전 다른 프로세스(CPU 5% 넘는 것): ' + (rows.some((r) => r.others.length) ? '\n' + [...new Set(rows.flatMap((r) => r.others))].map((x) => '- ' + x).join('\n') : '없음'));
  fs.writeFileSync(path.join(OUT, '표-프레임.md'), Ls.join('\n') + '\n'); console.log(Ls.join('\n'));
  // 바이트 표(있으면)
  const bf = fs.readdirSync(RAW).filter((f) => /^bytes-.*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8')));
  if (bf.length) {
    const g = new Map(); for (const o of bf) for (const c of o.cells) { const k = `${o.mode}|${c.scene}`; (g.get(k) || g.set(k, { mode: o.mode, sceneKo: c.sceneKo, scene: c.scene, runs: [] }).get(k)).runs.push(c); }
    const B = [...g.values()].map((x) => ({ mode: x.mode, scene: x.scene, sceneKo: x.sceneKo, n: x.runs.length, wire: med(x.runs.map((r) => r.wireBytes)), req: med(x.runs.map((r) => r.requests)), seasonN: med(x.runs.map((r) => r.seasonImgN)), seasonBytes: med(x.runs.map((r) => r.seasonImgBytes)), imgBytes: med(x.runs.map((r) => (r.byType.Image || { bytes: 0 }).bytes)), imgN: med(x.runs.map((r) => (r.byType.Image || { n: 0 }).n)), wires: x.runs.map((r) => r.wireBytes), drawn: x.runs.map((r) => r.evidence && r.evidence.scrDrawnSeason) }));
    fs.writeFileSync(path.join(OUT, '바이트.json'), JSON.stringify({ made: new Date().toISOString(), rows: B, raw: bf }, null, 1));
    const kb = (v) => (v / 1024).toFixed(1);
    const M = ['# T1629 첫 로드 바이트 — 냉캐시 접속 (크롬 CDP `encodedDataLength` = 선로에서 받은 바이트 · 입장 뒤 15초까지)', '', '| 장면 | 모드 | 회 | 받은 전부 KB | 요청 수 | 그림(Image) KB · 장 | 철 판 그림 장 · KB | 화면에 철 판 그린 그루 |', '|---|---|---:|---:|---:|---|---|---|'];
    for (const x of B.sort((a, b) => (a.scene + a.mode).localeCompare(b.scene + b.mode))) M.push(`| ${x.sceneKo} | ${MODE_KO[x.mode]} | ${x.n} | ${kb(x.wire)} | ${x.req} | ${kb(x.imgBytes)} · ${x.imgN} | ${x.seasonN} · ${kb(x.seasonBytes)} | ${x.drawn.join(' / ')} |`);
    M.push('', '늘어난 몫(켬 − 끔, 가운데값):', '');
    for (const s of ['A', 'E']) { const a = B.find((x) => x.mode === 'off' && x.scene === s), b = B.find((x) => x.mode === 'on' && x.scene === s); if (a && b) M.push(`- ${a.sceneKo}: 전부 +${kb(b.wire - a.wire)} KB(${((b.wire / a.wire - 1) * 100).toFixed(1)}%) · 그림 +${kb(b.imgBytes - a.imgBytes)} KB · 철 판 그림 +${b.seasonN - a.seasonN} 장 · 요청 +${b.req - a.req}`); }
    fs.writeFileSync(path.join(OUT, '표-바이트.md'), M.join('\n') + '\n'); console.log(M.join('\n'));
  }
}

(async () => {
  if (CMD === 'weight') return weight();
  if (CMD === 'table') return table();
  spot(); await bootServer(MODE); console.log('존 떴다', MODE, JSON.stringify(SPOT), '부하', load().join('/'), '남의 프로세스', JSON.stringify(psOthers()));
  if (CMD === 'frames') { for (const k of (process.env.KINDS || 'chromium,webkit').split(',')) await runFrames(k, MODE); }
  else if (CMD === 'bytes') await runBytes(MODE);
  killAll(); process.exit(0);
})().catch((e) => { console.error('실패', e && e.stack || e); killAll(); process.exit(2); });
