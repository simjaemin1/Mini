#!/usr/bin/env node
// [T2330] 자리마다 화면(클라 메인 스레드)이 얼마나 멎나 — 존 · 화면 하나를 띄우고 teleport_debug 로 자리에 세워 프레임 · 물음(evaluate) 왕복 · CPU 프로필을 잰다
//   --walk = 막힌 자리에서 낚을 물까지 걷기(앞 · 뒤 견줌) · --fish = 찾기 한 번 값
// 쓰는 법: node slowprobe.js --base <세계 db|none> --day 319 --pts "x,y;x,y" [--secs 12] [--prof <폴더>] [--port 10]   (좌표 = 존 좌표)
'use strict';
const path = require('path'), fs = require('fs'); const { spawn } = require('child_process');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg('--root', path.join(__dirname, '..', '..')));
const FB = require(path.join(ROOT, 'scripts', 'fixture-boot')), FX = require(path.join(ROOT, 'scripts', 'fixture-clock')), C = require(path.join(ROOT, 'server', 'zone-config'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE = arg('--base', 'none'), D = +arg('--day', '319'), SECS = +arg('--secs', '12'), PROF = arg('--prof', ''), DAY = C.WORLD.dayLengthMs, HZ = C.ZONES.hanbando, XC = HZ.worldOffsetX + HZ.zoneWidth / 2;
const PTS = arg('--pts', '').split(';').filter(Boolean).map((s) => s.split(',').map(Number));
const OUT = arg('--out', '/tmp/t2330-slow'); fs.mkdirSync(OUT, { recursive: true });
const procs = []; process.on('exit', () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } });
function boot(f, env) { const p = spawn(process.execPath, [f], { cwd: ROOT, env: Object.assign({}, process.env, env), stdio: ['ignore', 'pipe', 'pipe'] }); const l = fs.createWriteStream(path.join(OUT, path.basename(f) + '.log')); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; }
(async () => {
  const now0 = Date.now(), cur = C.localPhase(XC, now0), shift = Math.round((((0.22 - cur) % 1) + 1) % 1 * DAY), nowS = now0 + shift;
  const epoch = Math.round(nowS - (D + C.localPhase(XC, nowS)) * DAY);
  const PIN = { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts', 'lib-epoch-pin.js')}` };
  const Z = path.join(OUT, 'z.db'), Cd = path.join(OUT, 'c.db'); for (const f of [Z, Cd]) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(f + s); } catch (e) {} }
  if (BASE !== 'none') fs.copyFileSync(BASE, Z);
  const c = boot(ROOT + '/server/central.js', Object.assign({ PORT: '3010', DB_PATH: Cd, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }, PIN));
  const z = boot(ROOT + '/server/zone.js', Object.assign({ PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: Z, CENTRAL_URL: 'http://localhost:3010', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' }, PIN));
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  const { chromium } = require('playwright'); const br = await chromium.launch({ headless: true, args: ['--mute-audio'] });
  const pg = await (await br.newContext({ viewport: { width: 1100, height: 800 } })).newPage(); pg.setDefaultTimeout(600000);
  await pg.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500); await pg.fill('#name', 't2330'); await sleep(3000); try { await (await pg.$('#enter')).click(); } catch (e) {}
  const w = await FX.waitInWorld(pg); if (!w.ok) throw new Error('입장 실패');
  await pg.evaluate(() => { window.__fr = []; let p = performance.now(); const f = () => { const n = performance.now(); window.__fr.push(n - p); p = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const cdp = await pg.context().newCDPSession(pg); if (PROF) { fs.mkdirSync(PROF, { recursive: true }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); }
  await sleep(8000);
  if (process.argv.includes('--walk')) {   // 막힌 자리 걷기: 낚싯대 든 배고픈 손님을 그 자리에 세우고(둘레 64칸을 이미 걸어 본 사람) 칸 글만 따라 guest27 걸음 규칙으로 낚을 물까지
    const say = (m) => pg.evaluate((x) => window.__sendPrimary(x), m), meAt = () => pg.evaluate(() => { const c = conns.get(primaryZoneId); return { x: myAbsPredicted.x, y: myAbsPredicted.y, ox: c.meta.worldOffsetX || 0, oy: c.meta.worldOffsetY || 0 }; });
    await say({ type: '__e2e_give', tools: ['crude_rod'] }); await sleep(1500); await say({ type: 'equip', tool: 'crude_rod' }); await sleep(1500);
    for (const [x, y] of PTS) {
      await say({ type: '__e2e_body', hunger: 26, thirst: 90, cold: 0, hp: 100, quiet: true }); await say({ type: 'teleport_debug', x, y }); await sleep(3000);
      await pg.evaluate(() => { const qx = Math.floor(myAbsPredicted.x / 32), qy = Math.floor(myAbsPredicted.y / 32), S = window._seenChunks; for (let ax = qx - 66; ax <= qx + 66; ax++) for (let ay = qy - 66; ay <= qy + 66; ay++) { const k = (ax >> 4) + '_' + (ay >> 4); let ch = S.get(k); if (!ch) S.set(k, ch = new Set()); ch.add(ax * 65536 + ay); } window.__fr.length = 0; });
      const t0 = Date.now(), CAPS = +arg('--cap', '360') * 1000; let steps = 0, stuck = 0, end = '시한', lastG = '', texts = [], walked = 0;
      while (Date.now() - t0 < CAPS) {
        const P = await pg.evaluate(() => { let p = null; try { p = onbNextPlan(onbNextInputs()); } catch (e) { return { err: String(e) }; } return p ? { item: p.item, target: p.target || null, guide: (p.guide || []).map((q) => (q && q.k != null) ? `[${q.k}]` : String(q)).join('') } : null; });
        const g = P ? (P.guide || P.err || '') : '(칸 없음)'; if (g !== lastG) { lastG = g; if (texts.length < 60) texts.push([Math.round((Date.now() - t0) / 1000), g.slice(0, 70)]); }
        if (P && P.item === '물고기 낚기') { end = '닿음'; break; }
        const m = await meAt(); let a = null, go = 160;
        const w = /걸어서 닿는 [^.]*?[은는] ([^.]+?)으로 (?:돌아 )?(\d+)걸음입니다/.exec(g);
        if (P && P.target) { a = Math.atan2(P.target.y - m.y, P.target.x - m.x); go = Math.min(160, Math.hypot(P.target.x - m.x, P.target.y - m.y)); }
        else if (w) { a = await pg.evaluate((dw) => { const W = onbNextInputs().words; for (let k = 0; k < 32; k++) { const b = k * Math.PI / 16; if (W(Math.cos(b), Math.sin(b)) === dw) return b; } return null; }, w[1]); go = Math.min(160, +w[2] * 32); }
        if (a != null) { let ok = false; steps++;
          out: for (const d of [go, Math.min(go, 32), 288]) for (const da of [0, 30, -30, 60, -60, 90, -90, 120, -120]) { const b = a + da * Math.PI / 180; await say({ type: 'teleport_debug', x: m.x + Math.cos(b) * d - m.ox, y: m.y + Math.sin(b) * d - m.oy }); await sleep(350); const q = await meAt(), mv = Math.hypot(q.x - m.x, q.y - m.y); if (mv > 4) { ok = true; walked += mv; break out; } }
          if (!ok) stuck++; }
        await sleep(2150);
      }
      const e = await meAt(), fr = await pg.evaluate(() => window.__fr.slice()); fr.sort((p, q) => p - q);
      console.log(JSON.stringify({ from: [x, y], end, min: +((Date.now() - t0) / 60000).toFixed(1), steps, stuck, walkedCells: Math.round(walked / 32), at: [Math.round(e.x - e.ox), Math.round(e.y - e.oy)], frames: fr.length, fr50: Math.round(fr[fr.length >> 1] || 0), fr90: Math.round(fr[Math.floor(fr.length * .9)] || 0), frMax: Math.round(fr[fr.length - 1] || 0), texts: texts.slice(0, 4).concat(texts.slice(-2)) }));
    }
    await br.close(); process.exit(0);
  }
  let k = 0; for (const [x, y] of PTS) {
    await pg.evaluate((m) => { window.__sendPrimary(m); window.__fr.length = 0; }, { type: 'teleport_debug', x, y });
    if (PROF) await cdp.send('Profiler.start');
    const t0 = Date.now(), rt = []; while (Date.now() - t0 < SECS * 1000) { const a = Date.now(); await pg.evaluate(() => 1); rt.push(Date.now() - a); await sleep(200); }
    const r = await pg.evaluate(() => { const c = conns.get(primaryZoneId); return { fr: window.__fr.slice(), x: Math.round(myAbsPredicted.x - (c.meta.worldOffsetX || 0)), y: Math.round(myAbsPredicted.y - (c.meta.worldOffsetY || 0)) }; });
    const fr = r.fr.sort((a, b) => a - b), q = (a, p) => Math.round(a[Math.floor((a.length - 1) * p)] || 0); rt.sort((a, b) => a - b);
    console.log(JSON.stringify({ want: [x, y], at: [r.x, r.y], sec: +((Date.now() - t0) / 1000).toFixed(1), frames: fr.length, fr50: q(fr, .5), fr90: q(fr, .9), frMax: q(fr, 1), rt50: q(rt, .5), rtMax: q(rt, 1) }));
    if (process.argv.includes('--fish')) {   // 낚을 물 찾기 한 번 값: 둘레 64칸을 다 본 사람(오래 걸은 손님)으로 세우고 onbFishWater 를 다섯 번
      const F = await pg.evaluate(() => { const c = conns.get(primaryZoneId), qx = Math.floor(myAbsPredicted.x / 32), qy = Math.floor(myAbsPredicted.y / 32); const S = window._seenChunks || (window._seenChunks = new Map());
        for (let ax = qx - 66; ax <= qx + 66; ax++) for (let ay = qy - 66; ay <= qy + 66; ay++) { const k = (ax >> 4) + '_' + (ay >> 4); let ch = S.get(k); if (!ch) S.set(k, ch = new Set()); ch.add(ax * 65536 + ay); }
        const T = window.Terrain, o = T.isWaterCellLocal; let n = 0; T.isWaterCellLocal = function () { n++; return o.apply(this, arguments); }; const ms = [], calls = []; let r;
        for (let i = 0; i < 5; i++) { n = 0; const a = performance.now(); r = onbFishWater(c); ms.push(Math.round((performance.now() - a) * 10) / 10); calls.push(n); } T.isWaterCellLocal = o;
        const a = performance.now(); const w = onbWaterNear(c); return { fishMs: ms, terrainCalls: calls, d: r && (r.adj ? 'adj' : Math.round(r.d / 32)), waterNearMs: Math.round(performance.now() - a), rx: r && r.x, ry: r && r.y }; });
      console.log('   낚을물', JSON.stringify(F)); }
    if (PROF) { const P = (await cdp.send('Profiler.stop')).profile; fs.writeFileSync(path.join(PROF, `p${k}.cpuprofile`), JSON.stringify(P));
      const self = new Map(), N = new Map(P.nodes.map((n) => [n.id, n])); P.samples.forEach((s, i) => { const n = N.get(s), key = `${n.callFrame.functionName || '(익명)'} ${n.callFrame.url.split('/').pop().split('?')[0]}:${n.callFrame.lineNumber + 1}`; self.set(key, (self.get(key) || 0) + (P.timeDeltas[i] || 0) / 1000); });
      const par = new Map(); for (const n of P.nodes) for (const ch of n.children || []) par.set(ch, n.id); const tot = new Map(); P.samples.forEach((s, i) => { const seen = new Set(); for (let id = s; id != null; id = par.get(id)) { const n = N.get(id), key = `${n.callFrame.functionName || '(익명)'}:${n.callFrame.lineNumber + 1}`; if (seen.has(key)) continue; seen.add(key); tot.set(key, (tot.get(key) || 0) + (P.timeDeltas[i] || 0) / 1000); } });
      const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([a, b]) => `${Math.round(b)}ms ${a}`).join(' | ');
      console.log('   self', top(self, 8)); console.log('   total', top(tot, 16)); }
    k++;
  }
  await br.close(); process.exit(0);
})().catch((e) => { console.log('오류', e && e.stack); process.exit(1); });
