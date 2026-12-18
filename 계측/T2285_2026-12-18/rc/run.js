// T2103 판: 로컬 꼴(npm start · ENABLED_ZONES=hanbando · 손잡이 미설정) + live-d100b 사본(서명 맞춘 w.db) + 실제 시계 + 봇 손님 하나
//   node run.js <트리> <태그> [<세계 db>]  → /home/user/t2285rc/<태그>/{blocks,log,days,win}.jsonl(훅) · bot.json · ticks.json · npm.log
const path = require('path'), fs = require('fs'), { spawn, execSync } = require('child_process');
const ROOT = path.resolve(process.argv[2]), TAG = process.argv[3], SRC = process.argv[4] || '/dev/shm/t2226rc-src/w.db';
const OUT = `/home/user/t2285rc/${TAG}`; fs.mkdirSync(OUT, { recursive: true });
const CUR = '/home/user/t2285rc/cur'; fs.rmSync(CUR, { recursive: true, force: true });
const WS = require(path.join(ROOT, 'node_modules', 'ws'));
const CAP_MIN = +(process.env.RUN_CAP_MIN || 56), AFTER2 = +(process.env.RUN_AFTER2 || 240);
for (const f of ['world-hanbando.db', 'central.db']) for (const s of ['', '-wal', '-shm', '-journal']) { try { fs.unlinkSync(path.join(ROOT, f + s)); } catch (e) {} }
for (const s of ['', '-wal', '-shm']) { if (fs.existsSync(SRC + s)) fs.copyFileSync(SRC + s, path.join(ROOT, 'world-hanbando.db' + s)); }
const base = Object.assign({}, process.env); for (const k of Object.keys(base)) if (/^(T\d|VILLAGE_|NODE_OPTIONS|ENABLE_|DB_PATH|PORT$|ZONE_ID|RUN_)/.test(k)) delete base[k];
const env = Object.assign(base, { ENABLED_ZONES: 'hanbando', ZONE_TEST_INV: 'pebble:6,twig:3,fiber:4,wood:4', NODE_OPTIONS: '--require /home/user/t2285rc/scan-hook.cjs --require /home/user/t2285rc/prof-hook.cjs --cpu-prof --cpu-prof-interval 1000 --cpu-prof-dir /home/user/t2285rc/cur/prof' }, JSON.parse(process.env.LOC_ENV || '{}'));
const t0 = Date.now(); const s = () => +((Date.now() - t0) / 1000).toFixed(2);
const lg = fs.createWriteStream(`${OUT}/npm.log`);
const p = spawn('npm', ['start'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
p.stdout.on('data', (b) => lg.write(b)); p.stderr.on('data', (b) => lg.write(b));
let dead = false; p.on('exit', (c) => { dead = true; lg.write(`\n[exit ${c}]\n`); });
const kill = () => { try { process.kill(-p.pid, 'SIGKILL'); } catch (e) {} };
async function stopSoft() { try { process.kill(-p.pid, 'SIGINT'); } catch (e) {} R.stopAbs = Date.now(); let zp = null; try { zp = JSON.parse(fs.readFileSync(`${CUR}/clock.json`, 'utf8')).pid; } catch (e) {} for (let i = 0; i < 360; i++) { let alive = false; try { if (zp) { process.kill(zp, 0); alive = true; } } catch (e) {} if (!alive && dead) break; await sleep(500); } await sleep(2000); }
process.on('exit', kill); process.on('SIGTERM', () => process.exit(0));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = { tag: TAG, t0, env: { ZONE_TEST_INV: env.ZONE_TEST_INV, LOC_ENV: process.env.LOC_ENV || null }, steps: [], notices: [], err: null };
const ticks = [];   // [받은 abs ms, 서버 t]
const save = () => { fs.writeFileSync(`${OUT}/bot.json`, JSON.stringify(R, null, 1)); fs.writeFileSync(`${OUT}/ticks.json`, JSON.stringify(ticks)); };
const step = (what, x) => { R.steps.push(Object.assign({ at: s(), what }, x || {})); save(); console.log(s(), what, JSON.stringify(x || {}).slice(0, 300)); };
function connect(vid) {
  return new Promise((resolve, reject) => {
    const q = new URLSearchParams({ name: '틈봇', color: '#3070c0' }); if (vid != null) q.set('start_vid', String(vid));
    const ws = new WS(`ws://localhost:3020/?${q}`);
    const C = { ws, pid: null, me: null, inv: {}, res: new Map(), seq: 0, other: {} };
    const to = setTimeout(() => reject(new Error('접속 시간초과')), 120000);
    ws.on('message', (raw) => {
      const t = Date.now(); let m; try { m = JSON.parse(String(raw)); } catch (e) { return; }
      if (m.type === 'tick') { ticks.push([t, m.t]); for (const e of m.players || []) if (e.pid === C.pid) C.me = Object.assign({}, C.me || {}, e); return; }
      if (m.type === 'welcome') { C.pid = m.pid; C.me = { x: m.x, y: m.y }; C.welcome = { x: m.x, y: m.y, at: t }; for (const r of m.resources || []) C.res.set(r.id, r); clearTimeout(to); resolve(C); }
      else if (m.type === 'notice') R.notices.push([s(), String(m.text || '').slice(0, 160)]);
      else if (m.type === 'inventory') C.inv = Object.assign({}, m.inventory || {});
      else if (m.type === 'resource_spawn') C.res.set(m.resource.id, m.resource);
      else if (m.type === 'resources_spawn') for (const r of m.resources || []) C.res.set(r.id, r);
      else if (m.type === 'resource_removed') C.res.delete(m.id);
      else if (m.type === 'resources_removed') for (const id of m.ids || []) C.res.delete(id);
      else if (m.type === 'resource_update' && m.resource) C.res.set(m.resource.id, Object.assign(C.res.get(m.resource.id) || {}, m.resource));
      C.other[m.type] = (C.other[m.type] | 0) + 1;
      if (/village|trade|donate/.test(m.type || '')) (C.replies = C.replies || []).push([s(), m.type, JSON.stringify(m).slice(0, 400)]);
    });
    ws.on('close', () => { C.closed = s(); step('소켓 닫힘'); });
    ws.on('error', (e) => { clearTimeout(to); reject(e); });
    C.beat = setInterval(() => { try { if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping', t: Date.now() })); } catch (e) {} }, 2000);
  });
}
const send = (C, o) => { try { C.ws.send(JSON.stringify(o)); } catch (e) {} };
async function walkTo(C, x, y, near, capMs) { const tA = Date.now(); let side = 0, lastD = 1e9, lastAt = tA;
  while (Date.now() - tA < capMs && C.me) { const dx = x - C.me.x, dy = y - C.me.y, d = Math.hypot(dx, dy); if (d < near) break;
    if (d < lastD - 8) { lastD = d; lastAt = Date.now(); } else if (Date.now() - lastAt > 2500) { side = (side + 1) % 3; lastAt = Date.now(); }
    const a = Math.atan2(dy, dx) + [0, Math.PI / 2, -Math.PI / 2][side]; send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(a), vy: Math.sin(a) }); await sleep(50); }
  send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(300); return C.me ? Math.round(Math.hypot(x - C.me.x, y - C.me.y)) : null; }
const isTree = (r) => /tree|pine|oak|birch|maple|willow|chestnut|elm|ash|zelkova|bamboo|나무|소나무|참나무/i.test(String(r.type || r.kind || r.resType || ''));
function hookDays() { try { return fs.readFileSync(`${CUR}/days.jsonl`, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse); } catch (e) { return []; } }
(async () => {
  let health = null;
  while (s() < 900 && !dead) { try { const r = await fetch('http://localhost:3020/health', { signal: AbortSignal.timeout(2000) }); if (r.ok) { health = s(); break; } } catch (e) {} await sleep(500); }
  step('존 health', { health });
  let info = null; for (let i = 0; i < 120; i++) { try { const r = await fetch('http://localhost:3020/startinfo'); info = await r.json(); if (info && info.villages && info.villages.length) break; } catch (e) {} await sleep(1000); }
  const vs = (info && info.villages || []).filter((v) => v.arrive !== false);
  const vil = vs.find((v) => /^임업/.test(v.name)) || vs[0];
  step('마을 고름', { vid: vil && vil.vid, name: vil && vil.name, n: vs.length });
  const C = await connect(vil && vil.vid); R.welcome = s(); step('입장', { x: C.me.x, y: C.me.y, res: C.res.size });
  const sx = C.me.x, sy = C.me.y;
  // 깨우기 — 2초 걷기(접속 직후 첫 입력은 버려진다)
  for (let i = 0; i < 40; i++) { send(C, { type: 'input', seq: ++C.seq, vx: i < 20 ? 1 : -1, vy: 0 }); await sleep(50); }
  send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 }); await sleep(800);
  step('깨움', { x: C.me && C.me.x, y: C.me && C.me.y, moved: C.me ? Math.round(Math.hypot(C.me.x - sx, C.me.y - sy)) : null });
  send(C, { type: 'craft', recipe: 'crude_axe' }); await sleep(1500); send(C, { type: 'equip', tool: 'crude_axe' }); await sleep(1200);
  step('돌도끼', { inv: C.inv });
  const sample = [...C.res.values()].slice(0, 3); step('자연물 표본', { n: C.res.size, sample });
  // 나무 베기 — 가장 가까운 나무(통나무가 늘 때까지 · 4분 상한)
  const inv0 = Object.assign({}, C.inv); const tCut = Date.now(); let tries = 0, tree = null;
  while (Date.now() - tCut < 240000) {
    const trees = [...C.res.values()].filter(isTree).map((r) => [Math.hypot(r.x - C.me.x, r.y - C.me.y), r]).sort((a, b) => a[0] - b[0]);
    if (!trees.length) { step('나무 못 찾음', { types: [...new Set([...C.res.values()].map((r) => r.type))].slice(0, 30) }); break; }
    tree = trees[0][1]; const d = await walkTo(C, tree.x, tree.y, 40, 60000);
    for (let i = 0; i < 30 && C.res.has(tree.id); i++) { send(C, { type: 'gather', resId: tree.id }); tries++; await sleep(700); }
    const got = Object.keys(C.inv).filter((k) => (+C.inv[k] || 0) > (+inv0[k] || 0));
    if (got.length && !C.res.has(tree.id)) { step('나무 벰', { tree: [tree.type, Math.round(tree.x), Math.round(tree.y)], d, tries, got: Object.fromEntries(got.map((k) => [k, C.inv[k] - (inv0[k] || 0)])) }); break; }
    if (got.some((k) => /log|wood/.test(k)) && tries > 60) { step('나무 일부', { got }); break; }
    C.res.delete(tree.id);
  }
  // 마을 한가운데로 가서 곳간에 넣고 거래 한 번
  let A = null; try { A = JSON.parse(fs.readFileSync(`${CUR}/anchors.json`, 'utf8'))[vil.vid]; } catch (e) {}
  const back = A ? await walkTo(C, A[0], A[1], 120, 120000) : await walkTo(C, sx, sy, 60, 90000); step('마을로', { back, A });
  const giveK = Object.keys(C.inv).find((k) => /^log/.test(k) && C.inv[k] >= 1) || 'wood';
  const r0 = (C.replies || []).length, n0 = R.notices.length;
  send(C, { type: 'village_donate', vid: vil.vid, want: { [giveK]: 1 } }); await sleep(2500);
  step('곳간에 넣음', { giveK, notices: R.notices.slice(n0).map((x) => x[1]), replies: (C.replies || []).slice(r0).map((x) => x[1]) });
  const r1 = (C.replies || []).length, n1 = R.notices.length;
  send(C, { type: 'village_trade', vid: vil.vid }); await sleep(1500);
  send(C, { type: 'village_trade_exec', vid: vil.vid, give: 'wood', take: 'food', qty: 1 }); await sleep(2500);
  step('거래', { notices: R.notices.slice(n1).map((x) => x[1]), replies: (C.replies || []).slice(r1).map((x) => x[1] + ' ' + x[2].slice(0, 200)), inv: C.inv });
  // 놀기 — 마을 안에서 6초 걷고 10초 서기 · 날 마감 둘 뒤 AFTER2 초까지(상한 CAP_MIN 분)
  const tPlay = Date.now(); let k = 0, closes = [], d0 = null;
  while (Date.now() - t0 < CAP_MIN * 60000) {
    const ang = (k++ % 4) * Math.PI / 2; const tw = Date.now();
    while (Date.now() - tw < 6000) { send(C, { type: 'input', seq: ++C.seq, vx: Math.cos(ang) * 0.5, vy: Math.sin(ang) * 0.5 }); await sleep(50); }
    send(C, { type: 'input', seq: ++C.seq, vx: 0, vy: 0 });
    if (k % 8 === 0 && C.me && Math.hypot(C.me.x - (A ? A[0] : sx), C.me.y - (A ? A[1] : sy)) > 250) await walkTo(C, A ? A[0] : sx, A ? A[1] : sy, 80, 20000);
    await sleep(10000);
    const D = hookDays().filter((x) => x.econDay != null && x.from != null && x.abs > R.welcome * 1000 + t0);
    if (D.length !== closes.length) { closes = D; step('econ 날 바뀜', { d: D.map((x) => [x.t, x.from, x.econDay]) }); }
    { const NC = +(process.env.RUN_CLOSES || 2); if (closes.length >= NC && Date.now() - closes[NC - 1].abs > AFTER2 * 1000) break; }
    if (C.closed) break; save();
  }
  step('끝', { playMin: +((Date.now() - tPlay) / 60000).toFixed(1), closes: closes.length });
  R.other = C.other; save();
  try { const r = await fetch('http://localhost:3020/perf'); fs.writeFileSync(`${OUT}/perf.json`, await r.text()); } catch (e) {}
  try { C.ws.close(); } catch (e) {} await stopSoft(); step('멈춤', { dead });
  execSync(`cp -r ${CUR}/. ${OUT}/`);
  console.log('DONE'); kill(); process.exit(0);
})().catch((e) => { R.err = String(e && e.stack || e); save(); console.log('ERR', R.err); for (const f of ['blocks.jsonl', 'log.jsonl', 'days.jsonl', 'win.jsonl']) { try { fs.copyFileSync(`${CUR}/${f}`, `${OUT}/${f}`); } catch (e2) {} } kill(); process.exit(1); });
