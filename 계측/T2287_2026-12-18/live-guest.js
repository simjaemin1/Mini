// T2287 — T2247 러너에 「함께 싸우기」 누름 · 봇(bot-hook.cjs) · 응답 줄을 더함(T2287_PRESS_VIL · T2287_BOT · T2287_WALK_VIL).
// T2247(T2204 · T2189 러너 + 막힘 훅 · 화면 칸 줄 · 교전 한가운데로 걷기) — T2189 — 뜬 세계(t1308 체크포인트)를 실제 시계로 띄우고(central + zone) 브라우저 손님 하나를 한 마을에 들여 전쟁 한 판을 본다.
//   node live-guest.js <체크포인트 판 폴더(ck/ · progress.json)> <결과 폴더> <들 마을 이름> <지켜볼 마을 쉼표> [env JSON]
//   T2189_DAY_MS(기본 1440000) · T2189_MIN(상한 분 · 기본 70) · 판은 ck 를 결과 폴더로 복사해 그 사본 위에서(체크포인트 원본 무변).
'use strict';
const path = require('path'), fs = require('fs'), { spawn, execSync } = require('child_process');
const ROOT = process.env.T2189_ROOT || path.join(__dirname, '..', '..');
const [CK, OUT, VIL, WATCH, EXTRA] = process.argv.slice(2);
const P = JSON.parse(fs.readFileSync(path.join(CK, 'progress.json'), 'utf8'));
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
const LOG = fs.createWriteStream(path.join(OUT, 'guest.log'));
const say = (m) => { const s = `[${new Date().toISOString().slice(11, 19)}] ${m}`; LOG.write(s + '\n'); console.log(s); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
Object.assign(process.env, P.env || {}, EXTRA ? JSON.parse(EXTRA) : {}); delete process.env.NODE_OPTIONS;
process.env.T745_VCLOCK = '0'; process.env.VILLAGE_DAY_MS = process.env.T2189_DAY_MS || '1440000'; process.env.T1517_WAR_SNAP = '0';
const T577 = require(path.join(ROOT, 'scripts', 't577-server-run'));
const procs = []; const kill = () => { for (const p of procs) { try { p.kill('SIGKILL'); } catch (e) {} } };
process.on('exit', kill); process.on('SIGTERM', () => { kill(); process.exit(0); });
(async () => {
  const W = path.join(OUT, 'ck'); const from = +fs.readdirSync(path.join(CK, 'ck')).find((f) => /^stop-\d+\.json$/.test(f)).match(/\d+/)[0];
  execSync(`rm -rf ${W} && cp -r ${path.join(CK, 'ck')} ${W}`);
  const DB = path.join(W, 'w.db'), STATE = path.join(W, 'state.json');
  const env = T577.kidEnv({ seed: P.seed, port: 3020, db: DB, out: path.join(OUT, 'live.json'), days: from + 40 });
  const pre = ['t722-stop-hook.js', 't740-side-hook.js', 't1308-keep-hook.js'].map((f) => `--require ${path.join(ROOT, 'scripts', f)}`);
  env.NODE_OPTIONS = require(path.join(ROOT, 'scripts', 'lib-heap')).withHeap([`--require ${path.join(ROOT, '계측', 'T2143_2026-12-12', 't2143-hook.cjs')}`, `--require ${path.join(__dirname, 'guest-hook.cjs')}`, `--require ${path.join(__dirname, 'lag-hook.cjs')}`, `--require ${path.join(__dirname, 'bot-hook.cjs')}`].concat(pre).join(' '));
  env.T577_STATE = STATE; env.T2143_OUT = path.join(OUT, 'obs'); env.T2189_GUEST_OUT = path.join(OUT, 'guest.jsonl'); env.T2189_WATCH = WATCH; env.T2247_LAG_OUT = path.join(OUT, 'lag'); env.T2287_BOT_OUT = path.join(OUT, 'bot.json');
  const S0 = JSON.parse(fs.readFileSync(path.join(W, `stop-${from}.json`), 'utf8'));
  env.T577_RESUMED = '1'; env.T740_FORCE_JUMP = '0'; env.T1308_KEEP_IN = path.join(W, `keep-${from}.json`); env.T740_CLOCK_AT = String(S0.at);
  env.CENTRAL_URL = 'http://localhost:3010'; env.E2E_GIVE = '1'; env.PUBLIC_HOST = 'localhost';
  const CDB = path.join(OUT, 'central.db'); try { fs.unlinkSync(CDB); } catch (e) {}
  const central = spawn(process.execPath, [path.join(ROOT, 'server', 'central.js')], { cwd: ROOT, env: Object.assign({}, process.env, { PORT: '3010', DB_PATH: CDB, PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), stdio: ['ignore', 'pipe', 'pipe'] });
  procs.push(central); const clog = fs.createWriteStream(path.join(OUT, 'central.log')); central.stdout.pipe(clog); central.stderr.pipe(clog);
  const zone = spawn(process.execPath, ['-r', path.join(ROOT, 'scripts', 't577-server-hook.js'), path.join(ROOT, 'server', 'zone.js')], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.push(zone); const zlog = fs.createWriteStream(path.join(OUT, 'zone.log')); zone.stdout.pipe(zlog); zone.stderr.pipe(zlog);
  let up = false; zone.stdout.on('data', (b) => { if (/zone server up on/.test(String(b))) up = true; });
  zone.on('exit', (c) => { say('zone exit ' + c); });
  const t0 = Date.now(); while (!up && Date.now() - t0 < 600000 && zone.exitCode == null) await sleep(1000);
  say(`zone up=${up} · ${((Date.now() - t0) / 1000) | 0}초`); if (!up) { kill(); process.exit(3); }
  await sleep(8000);
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const FX = require(path.join(ROOT, 'scripts', 'fixture-clock.js'));
  const VILS = VIL.split(','), FOLLOW = process.env.T2189_FOLLOW || '';
  const lastRow = () => { try { const L = fs.readFileSync(path.join(OUT, 'guest.jsonl'), 'utf8').trim().split('\n'); for (let i = L.length - 1; i >= 0; i--) { const o = JSON.parse(L[i]); if (o.wv) return o; } } catch (e) {} return null; };
  const G = [];
  for (const vn of VILS) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage();
    const g = { vn, page, frames: { types: {}, notices: [], war: [] }, tag: vn };
    page.on('websocket', (ws) => ws.on('framereceived', (f) => {
      const s = typeof f.payload === 'string' ? f.payload : null; if (!s) { g.frames.types['(bin)'] = (g.frames.types['(bin)'] || 0) + 1; return; }
      let m; try { m = JSON.parse(s); } catch (e) { return; }
      const ty = m.type || '?'; g.frames.types[ty] = (g.frames.types[ty] || 0) + 1;
      if (ty === 'war_command_ack') { (g.frames.acks || (g.frames.acks = [])).push(Object.assign({ t: Date.now() }, m)); say(`[${vn}] 응답 ` + JSON.stringify(m)); }
      if (ty === 'war_battle') { const W = g.frames.war; if (!W.length || W[W.length - 1].phase !== m.phase) say(`[${vn}] war_battle ` + JSON.stringify(m)); W.push({ t: Date.now(), id: m.id, phase: m.phase, a: m.aliveA, b: m.aliveB, atk: m.atk, def: m.def }); }
      if (ty === 'notice' && /싸움|쳐들어|막으러|앞에 와|앞에 닿|돌아왔|조공|막아 냈|졌습니다|이겼습니다|끌려|사로잡/.test(String(m.text || ''))) { const n = (g._wn = (g._wn | 0) + 1); setTimeout(() => { g.page.screenshot({ path: path.join(OUT, 'shots', vn + '-n' + n + '.png') }).then(() => say('그림 ' + vn + '-n' + n + ' ← ' + String(m.text).slice(0, 40))).catch(() => {}); }, 500); }   // ★[T2204] 전쟁 알림이 뜬 그 화면
      if (/notice|chat|toast|news|village_msg|brief|alert|event|arrow_hit|damage|hp/.test(ty)) { const txt = (m.text || m.msg || m.message || JSON.stringify(m)).slice(0, 300); g.frames.notices.push({ t: Date.now(), ty, txt }); LOG.write(`  [${vn} 글] ${ty} ${txt}\n`); }
    }));
    await page.goto('http://localhost:3010/', { waitUntil: 'domcontentloaded' }); await sleep(3000);
    const eb = await page.$('#enter'); if (eb) await eb.click();
    const en = await FX.waitInWorld(page); say(`[${vn}] 입장 ` + JSON.stringify(en));
    await sleep(4000);
    let vrow = null; for (let i = 0; i < 30 && !vrow; i++) { const o = lastRow(); if (o && o.wv[vn]) vrow = o.wv[vn]; else await sleep(2000); }
    say(`[${vn}] 마을 ` + JSON.stringify(vrow)); g.vrow = vrow;
    if (vrow) {
      for (const [dx, dy] of [[0, 3], [3, 0], [0, -3], [-3, 0], [5, 5], [-5, 5], [6, 0], [0, 6]]) {
        const n0 = g.frames.notices.length;
        await page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [(vrow.ccx + dx) * 32 + 16, (vrow.ccy + dy) * 32 + 16]); await sleep(1500);
        if (g.frames.notices.slice(n0).some((n) => /텔레포트 →/.test(n.txt))) break;
      }
      await sleep(3000);
      await page.evaluate(() => window.__sendPrimary({ type: 'chat', text: '/가입' })); await sleep(3000);
      await page.evaluate(() => window.__sendPrimary({ type: '__e2e_give', items: { grain: 30, smoked_meat: 10, wood: 20 } })); await sleep(2000);
      await page.evaluate(() => window.__sendPrimary({ type: 'chat', text: '/소속' })); await sleep(2000);
    }
    G.push(g);
  }
  const shot = async (g, n) => { const f = path.join(OUT, 'shots', g.vn + '-' + n + '.png'); try { await g.page.screenshot({ path: f }); say('그림 ' + g.vn + '-' + n); } catch (e) { say('그림 실패 ' + n); } };
  for (const g of G) await shot(g, '00-들어감');
  const CAP = (+(process.env.T2189_MIN || 70)) * 60000, T1 = Date.now();
  for (const g of G) { g.got = { decl: 0, march: 0, battle: 0, end: 0 }; g.endAt = 0; g.lastP = Date.now(); }
  let lastFollow = 0, lastKeep = 0; const KEEP = process.env.T2189_KEEP === '1';
  const TL = fs.createWriteStream(path.join(OUT, 'screen.jsonl'));   // ★[T2247] 손님 화면 칸 글(바뀔 때만) — 진행 전투 칸 · 「지금 할 일」
  const WALK = process.env.T2247_WALK || ''; let walked = 0;   // ★[T2247 덧] 이 손님을 교전 한가운데로(싸움 붙고 60초 뒤 한 번)
  const scr = async (g) => { try { const o = await g.page.evaluate(() => { const h = document.getElementById('warHud'); let nx = null; try { nx = (typeof onbNextLast !== 'undefined' && onbNextLast) ? (onbNextLast.text || onbNextLast.title || JSON.stringify(onbNextLast)).slice(0, 200) : null; } catch (e) {} const ne = document.getElementById('onbNext'); return { hud: h && h.style.display !== 'none' ? h.innerText.replace(/\s+/g, ' ').slice(0, 300) : null, next: ne && !ne.classList.contains('hidden') ? ne.innerText.replace(/\s+/g, ' ').slice(0, 200) : nx }; }); const k = JSON.stringify(o); if (k !== g._scr) { g._scr = k; TL.write(JSON.stringify(Object.assign({ t: Date.now(), m: +((Date.now() - T1) / 60000).toFixed(2), vn: g.vn }, o)) + '\n'); } } catch (e) {} };
  const PRESS = (process.env.T2287_PRESS_VIL || '').split(',').filter(Boolean), BOTF = process.env.T2287_BOT === 'fight';
  const botRow = () => { try { return JSON.parse(fs.readFileSync(path.join(OUT, 'bot.json'), 'utf8')); } catch (e) { return null; } };
  const BL = fs.createWriteStream(path.join(OUT, 'press.jsonl'));
  const pressFor = async (g, bt) => {   // ★[T2287] 집 자리에서 한 번 누름 → 적 곁(약 100 px)으로 옮겨 다시 누름
    g.pressed = 1; await g.page.evaluate((id) => window.__sendPrimary({ type: 'war_command_join', warId: id }), bt.id).catch(() => {}); await sleep(2500);
    BL.write(JSON.stringify({ t: Date.now(), vn: g.vn, k: 'press-home', ack: (g.frames.acks || []).slice(-1)[0] || null, bot: (botRow() || { g: {} }).g[g.vn] || null }) + '\n');
    await shot(g, '07-집에서-누름');
    const r = (botRow() || { g: {} }).g[g.vn];
    if (r && r.ne && process.env.T2287_NEAR !== 'none') { const dx = r.x - r.ne.x, dy = r.y - r.ne.y, d = Math.hypot(dx, dy) || 1; const x = Math.round(r.ne.x + dx / d * 100), y = Math.round(r.ne.y + dy / d * 100);
      await g.page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [x, y]).catch(() => {}); say(`[${g.vn}] 적 곁으로 (${x},${y}) · 적까지 ${r.ne.d}px 였음`); await sleep(2000); }
    await g.page.evaluate((id) => window.__sendPrimary({ type: 'war_command_join', warId: id }), bt.id).catch(() => {}); await sleep(2500);
    BL.write(JSON.stringify({ t: Date.now(), vn: g.vn, k: 'press-near', ack: (g.frames.acks || []).slice(-1)[0] || null, bot: (botRow() || { g: {} }).g[g.vn] || null }) + '\n');
    await shot(g, '08-함께싸움'); g.pressAt = Date.now();
  };
  if (BOTF) setInterval(async () => { const B = botRow(); if (!B) return; for (const g of G) { if (!PRESS.includes(g.vn)) continue; const r = B.g[g.vn]; if (!r || !r.joined || r.down || !r.ne) continue;
    if (r.ne.d <= 60) { g.sw = (g.sw | 0) + 1; await g.page.evaluate(([ax, ay]) => window.__sendPrimary({ type: 'attack', aimX: ax, aimY: ay }), [r.ne.x - r.x, r.ne.y - r.y]).catch(() => {}); } } }, 400).unref();
  setInterval(() => { const B = botRow(); if (B) BL.write(JSON.stringify({ t: Date.now(), k: 'row', g: B.g, stat: B.stat }) + '\n'); }, 5000).unref();
  while (Date.now() - T1 < CAP) {
    for (const g of G) await scr(g);
    if (WALK && !walked) { const g = G.find((x) => x.vn === WALK); const bt = g && g.frames.war.find((x) => x.phase === 'battle' && (x.atk === WALK || x.def === WALK)); const row = lastRow();
      if (g && bt && Date.now() - bt.t > 60000 && row) { const a = row.wv[bt.atk], d = row.wv[bt.def];
        if (a && d && a.warN && d.warN) { walked = Date.now(); const x = Math.round((a.warX + d.warX) / 2), y = Math.round((a.warY + d.warY) / 2);
          await g.page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [x, y]).catch(() => {}); say(`[${WALK}] 교전 한가운데로 (${x},${y}) · 치는 몸 ${a.warN} · 막는 몸 ${d.warN}`);
          setTimeout(() => shot(g, '06-한가운데'), 6000); setTimeout(() => shot(g, '06-한가운데-60초'), 60000); } } }
    await sleep(5000);
    let decl = false; try { for (const f of fs.readdirSync(path.join(OUT, 'obs'))) if (/"k":"decl"/.test(fs.readFileSync(path.join(OUT, 'obs', f), 'utf8'))) decl = true; } catch (e) {}
    const row = lastRow(); const war = row ? row.war || 0 : 0;
    if (KEEP && Date.now() - lastKeep > 60000) { lastKeep = Date.now(); for (const g of G) await g.page.evaluate(() => window.__sendPrimary({ type: '__e2e_body', hunger: 90, thirst: 90, cold: 0 })).catch(() => {}); }   // 몸 유지 픽스처(배고픔 · 목마름 · 추위만 · 체력은 안 건드림)
    if (FOLLOW && row && row.wv[FOLLOW] && row.wv[FOLLOW].warN > 0 && Date.now() - lastFollow > 20000) {
      const g = G.find((x) => x.vn === FOLLOW), r = row.wv[FOLLOW];
      if (g && r.warX != null) { lastFollow = Date.now(); await g.page.evaluate(([x, y]) => window.__sendPrimary({ type: 'teleport_debug', x, y }), [r.warX + 64, r.warY + 64]).catch(() => {}); say(`[${FOLLOW}] 제 원정 몸 곁으로 (${r.warX},${r.warY}) · 몸 ${r.warN}`); }
    }
    for (const g of G) {
      const _W = process.env.T2189_OWN === '1' ? g.frames.war.filter((x) => x.atk === g.vn || x.def === g.vn) : g.frames.war; const ph = _W.length ? _W[_W.length - 1].phase : null;   // T2189_OWN=1 = 제 마을 싸움만
      if (decl && !g.got.decl) { g.got.decl = 1; await shot(g, '01-선포'); }
      if (war > 0 && !g.got.march) { g.got.march = 1; await shot(g, '02-소집행군'); }
      if (ph === 'battle' && !g.got.battle) { g.got.battle = 1; await shot(g, '03-싸움'); }
      if (ph === 'battle' && PRESS.includes(g.vn) && !g.pressed) await pressFor(g, _W[_W.length - 1]);
      if (process.env.T2287_REPRESS === '1' && ph === 'battle' && g.pressed && Date.now() - (g.rpAt || 0) > 8000) {   // ★[T2287 덧] 안 들었으면(거절 · 빠짐) 8초마다 다시 누름 — 쓰러지면 그만
        const r = (botRow() || { g: {} }).g[g.vn]; if (r && !r.joined && !r.down) { g.rpAt = Date.now(); g.rp = (g.rp | 0) + 1; await g.page.evaluate((id) => window.__sendPrimary({ type: 'war_command_join', warId: id }), _W[_W.length - 1].id).catch(() => {}); await sleep(1500);
          BL.write(JSON.stringify({ t: Date.now(), vn: g.vn, k: 'repress', n: g.rp, ack: (g.frames.acks || []).slice(-1)[0] || null, bot: r }) + '\n'); if (g.rp === 1 || (g.frames.acks || []).slice(-1)[0]?.joined) await shot(g, '08b-다시누름-' + g.rp); } }
      if (g.pressAt && !g.got.end && Date.now() - g.pressAt > 15000 && !g._p15) { g._p15 = 1; await shot(g, '09-누르고-15초'); }
      if (ph === 'resolved' && !g.got.end) { g.got.end = 1; g.endAt = Date.now(); await shot(g, '04-끝'); }
      if (g.got.battle && !g.got.end && Date.now() - g.lastP > 30000) { g.lastP = Date.now(); await shot(g, '03-싸움-' + ((Date.now() - T1) / 1000 | 0)); }
      if (!g.got.battle && Date.now() - g.lastP > 300000) { g.lastP = Date.now(); await shot(g, 'x-' + ((Date.now() - T1) / 1000 | 0)); }
    }
    if (G.every((g) => g.endAt && Date.now() - g.endAt > (+process.env.T2247_AFTER_MS || 90000))) { for (const g of G) await shot(g, '05-끝뒤'); break; }
  }
  for (const g of G) { await g.page.evaluate(() => window.__sendPrimary({ type: 'chat', text: '/소속' })).catch(() => {}); }
  await sleep(2000);
  fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(G.map((g) => ({ vn: g.vn, got: g.got, sw: g.sw | 0, frames: g.frames })), null, 0));
  for (const g of G) say(`끝 [${g.vn}] ` + JSON.stringify(g.got) + ' · 글 ' + g.frames.notices.length + ' · 형 ' + JSON.stringify(g.frames.types).slice(0, 600));
  await browser.close(); kill(); process.exit(0);
})().catch((e) => { say('오류 ' + (e && e.stack)); kill(); process.exit(1); });
