#!/usr/bin/env node
// (@regress 없음 — 계측 · T2362) 웹킷 화면이 가만히 있다 죽는 까닭 — 두 엔진으로 들어가 가만히 둔 채 10초마다 브라우저 프로세스 메모리(RSS) · 프레임 수 · 죽음을 적는다.
//   e2e-thirst 와 같은 화면(1280×800 · 여름 낮으로 시계 얼림). 쓰는 법: node soak.js [초=420] [엔진=chromium,webkit]
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'); const { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), SEC = +(process.argv[2] || 420), ENG = (process.argv[3] || 'chromium,webkit').split(',');
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), T = fs.mkdtempSync(path.join(os.tmpdir(), 'soak-')), procs = [];
process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
const boot = (f, env) => { const p = spawn(process.execPath, [path.join(ROOT, f)], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', () => {}); p.stderr.on('data', () => {}); procs.push(p); return p; };
const rss = () => { const o = {}; for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const n = fs.readFileSync(`/proc/${d}/comm`, 'utf8').trim(); if (!/web|wpe|mini|chrom|headless/i.test(n)) continue; const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${d}/status`, 'utf8')); if (m) o[n] = Math.max(o[n] || 0, Math.round(m[1] / 1024)); } catch (e) {} } return o; };
(async () => {
  const c = boot('server/central.js', { PORT: '3010', DB_PATH: T + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), cu = FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('server/zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: T + '/z.db', CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0' }), zu = FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 });
  if (!(await cu).ok || !(await zu).ok) throw new Error('기동 실패');
  const pw = require('playwright');
  for (const eng of ENG) {
    const br = await pw[eng].launch({ headless: true }), pg = await br.newPage({ viewport: { width: 1280, height: 800 } }); let dead = null;
    pg.on('crash', () => { dead = dead || Date.now(); }); pg.on('pageerror', (e) => console.log(eng, 'PAGEERROR', String(e.message).slice(0, 160)));
    await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(3000); await (await pg.$('#enter')).click(); await FX.waitInWorld(pg); await FX.setClock(pg, { day: FX.anchorDays().summer, night: false });
    await pg.evaluate(() => { window.__fr = 0; const f = () => { window.__fr++; requestAnimationFrame(f); }; f(); }); const t0 = Date.now(); let last = 0;
    while (Date.now() - t0 < SEC * 1000 && !dead) { await sleep(10000); let n = null; try { n = await pg.evaluate(() => window.__fr); } catch (e) { dead = dead || Date.now(); }
      console.log(eng, Math.round((Date.now() - t0) / 1000) + '초', 'fps', n == null ? '-' : ((n - last) / 10).toFixed(1), JSON.stringify(rss())); last = n; }
    console.log(`== ${eng} ${dead ? '죽음 ' + Math.round((dead - t0) / 1000) + '초' : '안 죽음 ' + SEC + '초'}`); await br.close();
  }
  process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
