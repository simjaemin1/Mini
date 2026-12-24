// T2368 — 마감을 N초 끌어 놓고 마을 사람에게 말을 걸어 누구 말로 뜨는지 찍는다(진짜 존 · 크로미움).
// 실행: node 계측/T2368_2026-12-24/shot.js <제품 뿌리> <태그> <그림 폴더> [끄는 초=9]
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const HERE = path.resolve(__dirname, '../..'), S = path.join(HERE, 'scripts');
require(path.join(S, 'lib-port')).hold(3010, 3020);
const FB = require(path.join(S, 'fixture-boot'));
const [ROOT, TAG, OUT, HOLD_S = '9'] = process.argv.slice(2);
const T = `/tmp/t2368-${TAG}-${process.pid}`, HOLD = `${T}.hold`, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const procs = [];
const boot = (file, env) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', file)], { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  const lf = fs.createWriteStream(`${T}.${file}.log`); p.stdout.pipe(lf); p.stderr.pipe(lf); procs.push(p); return p; };
process.on('exit', () => procs.forEach((p) => { try { p.kill('SIGKILL'); } catch (e) {} }));
(async () => {
  const c = boot('central.js', { PORT: '3010', DB_PATH: `${T}-c.db`, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' });
  await FB.waitUp(c, /central server up on/, { name: 'central' });
  const z = boot('zone.js', { PORT: '3020', ZONE_ID: 'hanbando', DB_PATH: `${T}-z.db`, CENTRAL_URL: 'http://localhost:3010', VILLAGE_MAX: '8', ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1',
    T2368_HOLD: HOLD, NODE_OPTIONS: `-r ${path.join(__dirname, 'hold-hook.cjs')}` });
  await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 300000 });
  const b = await require('playwright').chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e.message)));
  await p.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(2500);
  await p.evaluate(() => { const e = document.getElementById('enter'); if (e) e.click(); });
  for (let i = 0; i < 80 && !(await p.evaluate(() => !!(window.__getMyAbs && window.__getMyAbs()))); i++) await sleep(500);
  await sleep(3000);
  let vs = [];
  for (let i = 0; i < 120 && !vs.length; i++) { vs = await p.evaluate(() => [...conns.values()].flatMap((c) => (c.simVillages || []).map((v) => ({ id: v.id, name: v.name, x: v.cx * 32 + 16, y: v.cy * 32 + 16 })))); if (!vs.length) await sleep(1000); }
  const near = () => p.evaluate(() => { const r = canvas.getBoundingClientRect(); let B = null;
    for (const e of (_lastPeopleDrawn || [])) { if (e.isMe || e.pid === myPid) continue; const c = [...conns.values()].find((k) => k.others && k.others.get(e.pid)); const o = c && c.others.get(e.pid); if (!o || !o.npc) continue;
      const s = worldAbsToScreen(e.wx, e.wy); if (s.px < 200 || s.py < 200 || s.px > cvW() - 250 || s.py > cvH() - 200) continue;
      const d = Math.hypot(e.wx - myAbsPredicted.x, e.wy - myAbsPredicted.y); if (!B || d < B.d) B = { d, pid: e.pid, name: o.name, x: r.left + s.px * r.width / cvW(), y: r.top + s.py * r.height / cvH() }; }
    return B; });
  // 한자리에 선(2초에 8px 안) 마을 사람 곁으로 가서 묻는다 — 걷는 사람은 답이 오기 전에 화면을 벗어난다.
  const still = () => p.evaluate(async () => {
    const snap = () => { const m = new Map(); for (const c of conns.values()) if (c.others) for (const o of c.others.values()) if (o.npc) m.set(o.pid, { x: o.x, y: o.y }); return m; };
    const a = snap(); await new Promise((r) => setTimeout(r, 2000)); const b = snap(), A = window.__getMyAbs(), c = conns.get(primaryZoneId), ox = c.meta.worldOffsetX || 0, oy = c.meta.worldOffsetY || 0;
    return [...b].filter(([k, q]) => a.has(k) && Math.hypot(q.x - a.get(k).x, q.y - a.get(k).y) < 8).map(([pid, q]) => ({ pid, x: q.x, y: q.y, d: Math.hypot(q.x + ox - A.x, q.y + oy - A.y) })).sort((m, n) => m.d - n.d); });
  let asked = null;
  for (let round = 0; round < 4 && !asked; round++) for (const v of vs) {
    if (asked) break;
    await p.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [v.x, v.y]); await sleep(4000);
    const S = (await still()).slice(0, 4);
    console.log(v.name, 'still', S.length, S.map((q) => Math.round(q.d)).join(','));
    for (const q of S) {
      await p.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [q.x + 70, q.y + 70]); await sleep(2500);
      const n = await near(); if (!n || (await p.evaluate(() => window.__evNearVid)) == null) continue;
      fs.writeFileSync(HOLD, '1');
      await p.mouse.click(n.x, n.y, { button: 'right' }); await sleep(400);
      const hit = await p.evaluate(() => { const m = document.getElementById('ctxMenu'); if (!m || !/말 걸기/.test(m.textContent)) return null; villageBubbles.clear(); window.__notices = []; m.children[0].click(); return { pid: _npcAsk.pid, name: _npcAsk.name }; });
      if (hit) { asked = hit; break; }
      fs.unlinkSync(HOLD); await p.keyboard.press('Escape');
    }
  }
  if (!asked) { console.log('못 물음', JSON.stringify(vs)); process.exit(2); }
  const st = () => p.evaluate((pid) => ({ bubble: (speechBubbles.get(pid) || {}).text || null, chief: [...villageBubbles.values()].map((b) => b.lines[0]), notices: (window.__notices || []).slice(-4), drawn: !!(_lastPeopleDrawn || []).find((e) => e.pid === pid) }), asked.pid);
  const t0 = Date.now(); await sleep(3000);
  const wait = await st(); await p.screenshot({ path: path.join(OUT, `${TAG}_기다림.png`) });
  await sleep(Math.max(0, HOLD_S * 1000 - (Date.now() - t0))); fs.unlinkSync(HOLD);
  for (let i = 0; i < 100; i++) { const s = await st(); if (s.chief.length || (s.bubble && s.bubble !== '…')) break; await sleep(100); }
  const ms = Date.now() - t0; await sleep(300);
  const done = await st(); await p.screenshot({ path: path.join(OUT, `${TAG}_답.png`) });
  const r = { tag: TAG, asked, answerMs: ms, wait, done, errs }; console.log(JSON.stringify(r, null, 1)); fs.writeFileSync(path.join(OUT, `${TAG}.json`), JSON.stringify(r, null, 1));
  await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
