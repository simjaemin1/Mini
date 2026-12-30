#!/usr/bin/env node
// T2464 — 한 시간 내내 낚기만 하는 손 한 사람(실제 시계 · 진짜 central · 존 · 마을 51 · 봄 새 세계 · 어촌1 곁 봄 강 = T2458 봄 자리). 화면은 없다: 날것 소켓이 찌를 보고 0.35초 뒤 챈다.
//   낚싯대 재료는 미리 쥐어 준다(줍는 45초는 안 든다). 빈 바늘 · 재고 마른 자리면 둘레 다음 물가로 옮긴다(옮기는 걸음 = 초당 2칸을 기다림).
//   쓰는 법: node heavy.js <나올 json> [분=60] [mix|now]
'use strict';
const path = require('path'), fs = require('fs'), { spawn } = require('child_process'), ROOT = path.join(__dirname, '..', '..');
const FB = require(path.join(ROOT, 'scripts/fixture-boot')), C = require(path.join(ROOT, 'server/zone-config')), WS = require(path.join(ROOT, 'node_modules/ws')), T = require(path.join(ROOT, 'server/terrain')), F = require(path.join(ROOT, 'server/fishing'));
const OUT = process.argv[2], MIN = +process.argv[3] || 60, MIX = (process.argv[4] || 'mix') === 'mix', sleep = (ms) => new Promise((r) => setTimeout(r, ms)), procs = [];
process.on('exit', () => { for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {} });
const HZ = C.ZONES.hanbando, DAY = C.WORLD.dayLengthMs, now0 = Date.now(), shift = Math.round((((0.22 - C.localPhase(HZ.worldOffsetX + 1296 * 32, now0)) % 1) + 1) % 1 * DAY), epoch = Math.round(now0 + shift - C.localPhase(HZ.worldOffsetX + HZ.zoneWidth / 2, now0 + shift) * DAY);
const env = Object.assign({}, process.env, { E2E_NOW_SHIFT_MS: String(shift), E2E_WORLD_EPOCH: String(epoch), NODE_OPTIONS: `-r ${path.join(ROOT, 'scripts/lib-epoch-pin.js')}` }); for (const k of ['T2152_FISH_SAME_RULE', 'T2464_FISH_MIX', 'T609_BIG_WINDOW']) delete env[k]; if (MIX) { env.T2464_FISH_MIX = '1'; env.T609_BIG_WINDOW = 'a'; }
const dir = fs.mkdtempSync('/tmp/t2464h-'), boot = (f, e) => { const p = spawn(process.execPath, [path.join(ROOT, 'server', f)], { cwd: ROOT, env: Object.assign({}, env, e), stdio: ['ignore', 'pipe', 'pipe'] }), l = fs.createWriteStream(path.join(dir, f + '.log')); p.stdout.pipe(l); p.stderr.pipe(l); procs.push(p); return p; };
(async () => {
  const P = require(path.join(ROOT, 'scripts/lib-port')); P.noCentral(); const cP = P.ports(2, 36470), zP = cP + 1;
  const c = boot('central.js', { PORT: String(cP), DB_PATH: dir + '/c.db', PUBLIC_HOST: 'localhost', ENABLED_ZONES: 'hanbando' }), z = boot('zone.js', { PORT: String(zP), ZONE_ID: 'hanbando', DB_PATH: dir + '/z.db', CENTRAL_URL: `http://localhost:${cP}`, ENABLE_BANDITS: '0', ENABLE_WILDLIFE: '0', E2E_GIVE: '1', VILLAGE_DAY_MS: '1440000', T1517_WAR_SNAP: '0' });
  if (!(await FB.waitUp(c, /central server up on/, { name: 'central' })).ok || !(await FB.waitUp(z, /zone server up on/, { name: 'zone', capMs: 400000 })).ok) throw new Error('기동 실패');
  if (T.setZonesMeta) T.setZonesMeta(C.ZONES); const S0 = [42448, 75216], cand = [];
  for (let dy = -40; dy <= 40; dy += 4) for (let dx = -40; dx <= 40; dx += 4) { const x = S0[0] + dx * 32, y = S0[1] + dy * 32; if (!T.isWaterCellLocal('hanbando', x, y) && !T.isRockCellLocal('hanbando', x, y) && [[64, 0], [-64, 0], [0, 64], [0, -64]].some(([a, b]) => T.isWaterCellLocal('hanbando', x + a, y + b) && F.spotAt(T, 'hanbando', x + a, y + b).water)) cand.push([x, y]); }
  cand.unshift(S0);
  const ws = new WS(`ws://localhost:${zP}`), R = { mix: MIX, min: MIN, cand: cand.length, casts: [], moves: 0, rods: 0 }; let st = null, cat = null, notes = [], inv = {}, tools = [], name = null;
  ws.on('message', (d) => { let m; try { m = JSON.parse(d); } catch (e) { return; } if (m.type === 'welcome') name = m.name; else if (m.type === 'fish_state') { st = m; if (m.state === 'bite') { ws.send(JSON.stringify({ type: 'fish_seen', biteAt: m.biteAt })); } } else if (m.type === 'fish_catch') cat = m; else if (m.type === 'notice') notes.push(String(m.text)); else if (m.type === 'inventory') { inv = m.inventory || inv; } if (m.toolItems) tools = m.toolItems; });
  const send = (o) => ws.send(JSON.stringify(o)), until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await sleep(15); } return false; };
  await until(() => name, 20000); send({ type: 'teleport_debug', x: S0[0], y: S0[1] });
  const rod = async () => { send({ type: '__e2e_give', items: { twig: 4, fiber: 8, stick: 4 }, quiet: true }); await sleep(300); send({ type: 'craft', recipe: 'crude_rod' }); await sleep(300); send({ type: 'equip', tool: 'crude_rod' }); await sleep(300); R.rods++; };
  setInterval(() => send({ type: 'ping', t: Date.now() }), 5000);   // 화면이 보내는 살아 있음 알림(없으면 서버가 35초 뒤 거둔다)
  ws.on('close', () => { console.error('끊김'); process.exit(1); });
  await rod(); const t0 = Date.now(); let at = 0, pos = S0;
  const move = async () => { at = (at + 1) % cand.length; const n = cand[at], w = Math.hypot(n[0] - pos[0], n[1] - pos[1]) / 64; await sleep(w * 1000); pos = n; send({ type: 'teleport_debug', x: n[0], y: n[1] }); R.moves++; };
  while (Date.now() - t0 < MIN * 60000) {
    st = null; cat = null; notes = []; send({ type: '__e2e_body', hunger: 100, thirst: 100, cold: 0, fatigue: 0, quiet: true }); send({ type: 'fish_cast', seen: 1 });
    await until(() => st || notes.length, 5000);
    if (!st) { const w = notes.join(' '); R.last = w; if (/낚싯대|들어야|있어야|손에/.test(w)) await rod(); else await move(); continue; }
    const cT = Date.now(), k = { t: +((cT - t0) / 1000).toFixed(1) }; await until(() => notes.length, 500); k.say = notes[0];
    await until(() => st.state === 'bite' || st.state === 'idle', 40 * 60000); k.wait = +((Date.now() - cT) / 1000).toFixed(1); await sleep(350); if (st.state === 'bite') send({ type: 'fish_cast', seen: 1 });
    await until(() => cat || st.state === 'idle', 6000); await until(() => cat, 400); if (cat) { k.sp = cat.item; k.kg = cat.kg; } else k.miss = notes.slice(-1)[0];
    R.casts.push(k); fs.writeFileSync(OUT, JSON.stringify(R)); if (/빈 바늘/.test(k.miss || '')) await move(); await sleep(1000);
  }
  try { const b = await (await fetch(`http://localhost:${zP}/bodydbg?name=${encodeURIComponent(name)}`)).json(); R.fill = b.bodies[name].fishMix; R.stats = b.bodies[name].fishStats; } catch (e) {}
  fs.writeFileSync(OUT, JSON.stringify(R)); fs.rmSync(dir, { recursive: true, force: true }); console.log('done', R.casts.length); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
