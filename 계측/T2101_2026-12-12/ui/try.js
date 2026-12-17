// 띄우자마자 로비를 열고 '나루터로 가기' 를 눌러 화면 글자를 0.5초마다 적는다 — node try.js <tag> [envJSON]
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs'), path = require('path');
const ROOT = '/home/user/dist', TAG = process.argv[2], EX = JSON.parse(process.argv[3] || '{}');
for (const f of ['world-hanbando.db', 'central.db']) for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(path.join(ROOT, f + s)); } catch (e) {} }
const SRC = process.env.TRY_NEW ? '/nonexistent' : '/root/t2069/w100/ck/w.db'; for (const s of ['', '-wal', '-shm']) if (fs.existsSync(SRC + s)) fs.copyFileSync(SRC + s, path.join(ROOT, 'world-hanbando.db' + s));
const env = Object.assign({}, process.env, { ENABLED_ZONES: 'hanbando' }, EX); for (const k of Object.keys(env)) if (/^(NODE_OPTIONS)$/.test(k)) delete env[k];
const t0 = Date.now(), s = () => +((Date.now() - t0) / 1000).toFixed(1);
const p = spawn('npm', ['start'], { cwd: ROOT, env, stdio: 'ignore', detached: true });
const kill = () => { try { process.kill(-p.pid, 'SIGKILL'); } catch (e) {} }; process.on('exit', kill);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let zoneUp = null; const http = require('http'); (async () => { while (!zoneUp && s() < 60) { await new Promise((r) => { const q = http.get({ host: '127.0.0.1', port: 3020, path: '/health', timeout: 500 }, (x) => { x.resume(); if (x.statusCode === 200) zoneUp = s(); r(); }); q.on('error', r); q.on('timeout', () => { q.destroy(); r(); }); }); await sleep(200); } })();
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const rows = [];
  let opened = false, last0 = '';
  while (s() < 40 && !opened) { try { await pg.goto('http://localhost:3000', { timeout: 3000 }); opened = true; } catch (e) { await sleep(200); } }
  rows.push([s(), 'page']);
  try { await pg.waitForSelector('#enter', { timeout: 10000 }); } catch (e) {}
  await pg.screenshot({ path: `/root/t2089/ui/${TAG}-lobby.png` });
  let clicked = false;
  while (!clicked && s() < 40) { const why = await pg.evaluate(() => { const e = document.getElementById('enter'); if (!e) return 'no'; const r = e.getBoundingClientRect(); return (e.disabled ? 'disabled ' : '') + (r.width ? 'vis ' : 'hidden ') + (e.innerText || ''); });
    if (why !== last0) { rows.push([s(), '단추: ' + why]); last0 = why; }
    if (/hidden/.test(why)) { clicked = 'lobby-gone'; break; }
    try { await pg.click('#enter', { timeout: 500 }); clicked = true; } catch (e) { await sleep(300); } }
  rows.push([s(), 'click ' + clicked]);
  let last = '', shot = 0;
  while (s() < 45) {
    const st = await pg.evaluate(() => { const nl = document.getElementById('netLost'); const lob = document.getElementById('lobby');
      return { nl: nl && nl.classList.contains('on') ? (nl.innerText || '').replace(/\s+/g, ' ').slice(0, 140) : '', lobby: lob ? getComputedStyle(lob).display : '?', auth: (document.getElementById('authError') || {}).innerText || '', health: (document.getElementById('health') || {}).innerText || '', pid: typeof myPid !== 'undefined' ? myPid : null }; }).catch((e) => ({ err: e.message }));
    const k = JSON.stringify(st); if (k !== last) { rows.push([s(), k]); last = k; }
    if (shot < 2 && st.nl) { await pg.screenshot({ path: `/root/t2089/ui/${TAG}-${shot}.png` }); shot++; }
    if (st.pid != null) { rows.push([s(), '입장(myPid)']); await pg.screenshot({ path: `/root/t2089/ui/${TAG}-in.png` }); break; }
    await sleep(500);
  }
  rows.push([zoneUp, '존 /health 200']);
  fs.writeFileSync(`/root/t2089/ui/${TAG}.json`, JSON.stringify(rows, null, 1)); for (const r of rows) console.log(r[0], r[1]);
  await b.close(); kill(); process.exit(0);
})();
