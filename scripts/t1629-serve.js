#!/usr/bin/env node
// (@regress 없음 — 러너 밖 · T1629 맞물림 · 코너 잰 자의 상주 서버) 중앙 + 한반도 하나 · 손잡이는 **기본 그대로**(T1629_LEAF_SEASON 안 줌 · 눈 셋 끔).
// 환경: FAR=1(T380 원경) · VIL=n(마을 n 곳 켬 · 없으면 마을 0) · ZONES=hanbando[,nippon] · NIPPON_LEAF=0(닛폰만 잎 철 끔) · DAY=n(월드 시계를 그 날에 묶음 — 둘 이상 존 공용 · 없으면 아래 위상 파일만)
// 하루 위상 파일 /tmp/t1629s3-phase.txt (0.25 = 한낮 · 0.8 = 밤) · 자리: 시더 정본이 고른 숲(화면 하나에 활엽 · 침엽 · 버들) — 광장을 거기로 옮긴다(e2e-leaf-season 문법).
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..');
require('./lib-port').hold(3010, 3020, 3021);
const FB = require('./fixture-boot');
const CH = require(path.join(ROOT, 'server', 'chunk.js'));
const ZC = require(path.join(ROOT, 'server', 'zone-config.js'));
const TBL = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/assets/trees/tree_species.json'), 'utf8')).species;
const OUT = process.env.OUT || '/tmp/t1629s3';
fs.mkdirSync(OUT, { recursive: true });
const PH = '/tmp/t1629s3-phase.txt'; if (!fs.existsSync(PH)) fs.writeFileSync(PH, '0.25');
const Z = ZC.ZONES.hanbando, CS = CH.CHUNK_SIZE;
const kindOf = (sp) => { const e = TBL[sp]; return !e ? null : e.sprites_autumn ? 'aut' : e.sprites_winter ? 'win' : 'con'; };
function pickSite() {
  const cache = new Map();
  const trees = (cx, cy) => { const k = cx + ',' + cy; if (!cache.has(k)) { let r = []; try { r = CH.generateChunkResources('hanbando', Z.biome, cx, cy, CS, new Set(), 0) || []; } catch (e) { r = []; } cache.set(k, r.filter((t) => t.type === 'tree' && t.sp)); } return cache.get(k); };
  const NX = Math.floor(Z.zoneWidth / CS), NY = Math.floor(Z.zoneHeight / CS);
  let best = null;
  for (let cx = 6; cx < NX - 6; cx += 2) for (let cy = 6; cy < NY - 6; cy += 2) {
    const X = cx * CS + CS / 2, Y = cy * CS + CS / 2; const n = { aut: 0, win: 0, con: 0, all: 0 }; let near = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of trees(cx + i, cy + j)) {
      const ix = (t.x - t.y) - (X - Y), iy = ((t.x + t.y) - (X + Y)) / 2;
      if (Math.hypot(t.x - X, t.y - Y) < 40) near++;
      if (Math.abs(ix) > 640 || iy < -380 || iy > 420) continue;
      n.all++; const k = kindOf(t.sp); if (k) n[k]++;
    }
    if (near || n.aut < 20 || n.win < 2 || n.con < 4 || n.all < 45 || n.all > 90) continue;
    const score = n.aut + 2 * n.con + 2 * n.win;
    if (!best || score > best.score) best = { cx, cy, X, Y, n, score };
  }
  return best;
}
const SITE = pickSite(); if (!SITE) { console.log('자리 없음'); process.exit(2); }
const SPOT = [Math.floor(SITE.X / 32) * 32 + 16, Math.floor(SITE.Y / 32) * 32 + 16];
fs.writeFileSync(path.join(OUT, 'spot.json'), JSON.stringify({ SPOT, site: SITE }));
const WRAP = path.join(OUT, 'zone-wrap.js');
fs.writeFileSync(WRAP, `const path=require('path');const fs=require('fs');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));
const d=86400000; cfg.WORLD.dayLengthMs=d;
const DAY=${process.env.DAY ? +process.env.DAY : 0};
const setPh=(p)=>{ cfg.WORLD.worldEpoch=Date.now()-Math.round(d*(DAY+p)); };
setPh(parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8'))||0.25);
fs.watchFile(${JSON.stringify(PH)},{interval:200},()=>{ try{ const v=parseFloat(fs.readFileSync(${JSON.stringify(PH)},'utf8')); if(Number.isFinite(v)) setPh(v); }catch(e){} });
if (process.env.ZONE_ID==='hanbando' && process.env.MOVE_SQUARE!=='0') Object.assign(cfg.ZONES.hanbando,{ mainSquare: { x: ${SPOT[0]}, y: ${SPOT[1]}, name: '잎 철 프로브' } });
require(path.join(ROOT,'server','zone.js'));`);
const procs = [];
const boot = (f, env) => { const p = spawn(process.execPath, [f], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] }); const lg = fs.createWriteStream(path.join(OUT, path.basename(f) + '-' + (env.ZONE_ID || 'c') + '.log')); p.stdout.pipe(lg); p.stderr.pipe(lg); procs.push(p); return p; };
process.on('exit', () => procs.forEach((p) => { try { p.kill('SIGKILL'); } catch (e) { } }));
process.on('SIGTERM', () => process.exit(0));
(async () => {
  const zones = (process.env.ZONES || 'hanbando').split(',');
  for (const f of fs.readdirSync(OUT)) if (/\.db(-wal|-shm)?$/.test(f)) fs.unlinkSync(path.join(OUT, f));
  const c = boot(path.join(ROOT, 'server/central.js'), { PORT: '3010', DB_PATH: path.join(OUT, 'c.db'), PUBLIC_HOST: 'localhost', ENABLED_ZONES: zones.join(',') });
  await FB.waitUp(c, /central server up on/, { name: 'central' });
  const vil = process.env.VIL ? { ENABLE_VILLAGES: '1', VILLAGE_MAX: process.env.VIL } : { ENABLE_VILLAGES: '0' };
  const ups = [];
  for (const zid of zones) {
    const env = { PORT: String(ZC.ZONES[zid].port), ZONE_ID: zid, DB_PATH: path.join(OUT, 'w-' + zid + '.db'), CENTRAL_URL: 'http://localhost:3010', ...vil, ENABLE_BANDITS: '0', ENABLE_ROADS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', CHAR_SPRITE: 'on' };
    if (process.env.FAR === '1') env.T380_FAR_TREES = '1';
    if (zid === 'nippon' && process.env.NIPPON_LEAF === '0') env.T1629_LEAF_SEASON = '0'; else delete process.env.T1629_LEAF_SEASON;
    if (zones.length > 1) env.MOVE_SQUARE = '0';
    for (const k of ['T487_SNOW', 'T500_WINTER_FX', 'T492_SEASON_AMB']) delete process.env[k];
    ups.push(FB.waitUp(boot(WRAP, env), /zone server up on/, { name: zid, capMs: 600000 }));
  }
  const rs = await Promise.all(ups);
  console.log('READY', rs.every((r) => r.ok), JSON.stringify(SPOT));
  fs.writeFileSync(path.join(OUT, 'ready'), String(Date.now()));
  setInterval(() => {}, 1e6);
})();
