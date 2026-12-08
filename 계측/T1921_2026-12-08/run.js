#!/usr/bin/env node
// T1921 판 — 로컬 꼴 존(마을 켬 · 정본 하루 24분)을 띄우고 브라우저 손님 하나를 CX · CY(기본 농촌5 옆 1388 · 2101)에 세워 게임 하루 동안 관찰기를 돌린다.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.resolve(__dirname, '..', '..');
require(path.join(ROOT, 'scripts', 'lib-port')).hold(3010, 3020);
const { spawn } = require('child_process');
const CPORT = 3010, ZPORT = 3020, MIN = +(process.env.MIN || 25), CX = +(process.env.CX || 1388), CY = +(process.env.CY || 2101);   // 손님 자리(셀) — 기본 농촌5 옆
const OUT = process.env.T1921_OUT || '/tmp/t1921-obs.jsonl';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 't1921-'));
const sleep = (m) => new Promise((r) => setTimeout(r, m)); const procs = [];
function boot(f, env, log) { const p = spawn('node', [f], { env: { ...process.env, ...env }, stdio: ['ignore', fs.openSync(log, 'w'), fs.openSync(log, 'a')], cwd: ROOT }); procs.push(p); return p; }
async function waitHttp(u, n = 900) { for (let i = 0; i < n; i++) { try { const r = await fetch(u); if (r.ok) return true; } catch (e) {} await sleep(1000); } return false; }
const die = (c) => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } process.exit(c); };
(async () => {
  try { fs.unlinkSync(OUT); } catch (e) {}
  const W = path.join(TMP, 'zw.js');
  fs.writeFileSync(W, `const path=require('path');const ROOT=${JSON.stringify(ROOT)};
const cfg=require(path.join(ROOT,'server','zone-config'));Object.assign(cfg.ZONES.hanbando,{mainSquare:{x:${CX}*32+16,y:${CY}*32+16,name:'고정'}});
require(path.join(ROOT,'server','zone.js'));`);
  boot(path.join(ROOT, 'server', 'central.js'), { PORT: '' + CPORT, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, path.join(TMP, 'central.log'));
  await sleep(2000);
  boot(W, { PORT: '' + ZPORT, ZONE_ID: 'hanbando', DB_PATH: path.join(TMP, 'z.db'), CENTRAL_URL: `http://localhost:${CPORT}`, T1921_OUT: OUT,
    NODE_OPTIONS: `--require ${path.join(__dirname, 't1921-obs.cjs')}` }, path.join(TMP, 'zone.log'));
  if (!await waitHttp(`http://localhost:${ZPORT}/health`)) { console.error('존 안 뜸', TMP); die(1); }
  console.log('존 뜸', TMP);
  const { chromium } = require('playwright');
  const br = await chromium.launch({ headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await (await br.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  await pg.goto(`http://localhost:${CPORT}/`); await sleep(2000);
  try { const b = await pg.$('#enter'); if (b) await b.click(); } catch (e) {}
  for (let i = 0; i < MIN; i++) {
    await sleep(60000);
    if (process.env.SHOT && i === +process.env.SHOT) await pg.screenshot({ path: process.env.SHOT_OUT || '/tmp/t1921-shot.png' });
    const n = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').trim().split('\n').length : 0;
    console.log(`분 ${i + 1}/${MIN} · 관찰 줄 ${n}`);
  }
  const cm = await pg.evaluate(() => { const c = [...conns.values()][0]; const o = {}; for (const [mid, m] of c.mobs) { const k = m.type + (String(mid).startsWith('w') ? '|블록' : '|레거시'); o[k] = (o[k] || 0) + 1; } return o; });
  fs.writeFileSync(OUT.replace(/\.jsonl$/, '') + '-client.json', JSON.stringify(cm));
  await br.close(); die(0);
})().catch((e) => { console.error(e); die(1); });
