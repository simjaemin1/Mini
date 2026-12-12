// T2125 덧판(wind.js) — 원판 winter.js 머리를 그대로 씀 · 몸 추위 켬 + 땔감 켬 + 방 안 불 켬(셋 다 미설정) 세계 · 새 손님 첫 겨울밤(실제 길 봇 · 실제 시계 · 틀 0 — 세계 날은 마을 행 날 칸 320 · 존 기점 핀)
//   손님 여섯이 같은 세계에 같은 때 빈손으로 들어와 저마다 갈래로 밤을 난다(서로 2,000 px 넘게 떨어짐):
//   A ㉠ 한데 불 없음 맨몸 · B ㉡ 해 지기 전까지 모은 통나무로 한데 모닥불 · C ㉢ 통나무 9(꺼지지만 않게) · D ㉢ 통나무 25(불 곁 지키게)
//   V ㉣ 마을 집 화덕(실내) 곁 · E ㉤ 움집(재료 쥐여 줌)을 지어 그 안 화덕 칸 모닥불(통나무 3).
//   걷기는 순간 이동(거리 ÷ 64 px/s 로 따로 적음). 쓰러지면 스스로 깨나 200초 기다리고, 안 깨면 첫 부활 갈래를 고른다(화면 단추 = ws `respawn_choice`).
//   ㉠ 한데 · 불 없음 · 맨몸 넷을 바람 노출 띠(≈0 · ≈0.25 · ≈0.5 · 가장 센 곳)에 세우고 배고픔 · 목마름을 80 위로 붙잡아 추위만 가른다(S16 T2105 꼴). 손에 잔돌 5 · 잔가지 3 을 쥐여 쓰러질 때 잃는 것을 본다.
//   node --experimental-sqlite -r ./scripts/lib-epoch-pin.js winter.js <db> <out.json>
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require(ROOT + '/scripts/lib-port').port(39940)), DB_PATH: process.argv[2] });
const OUT = process.argv[3];
require(ROOT + '/scripts/lib-port').noCentral();
const _log = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _log;
const B = Zone.__t2023Bind(), H = Zone.__testBind(), F = Zone.__t1565Bind(), S = B.BUILDING_SIZE, CM = B.chunkManager, cs = CM.chunkSize / S;
const C = require(ROOT + '/server/zone-config'); const HH = require(ROOT + '/server/hut-hearth');
const SV = Zone.__t2002Bind().SimVillages;
const done = (o) => { fs.writeFileSync(OUT, JSON.stringify(o)); process.stdout.write('@@done\n'); process.exit(0); };
process.on('uncaughtException', (e) => done({ err: String(e && e.stack).slice(0, 900) }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r3 = (v) => Math.round(v * 1000) / 1000;
const T0 = Date.now(); const tm = () => r3((Date.now() - T0) / 60000);
const blk = (cx, cy) => H.isTerrainBlockedLocal(cx * S + S / 2, cy * S + S / 2);
const cx2 = (c) => c * S + S / 2;
const lp = (p) => r3(C.localPhase(H.ZONE.worldOffsetX + p.x, Date.now()));
function mkWs(log) { const EE = require('events'); const ws = new EE(); ws.readyState = 1; ws.bufferedAmount = 0; ws.protocol = ''; ws._socket = { remoteAddress: '127.0.0.1', setNoDelay() {}, setKeepAlive() {} };
  ws.send = (d, o, cb) => { try { log(JSON.parse(String(d))); } catch (e) {} if (typeof o === 'function') o(); else if (typeof cb === 'function') cb(); }; ws.close = () => { ws.readyState = 3; }; ws.terminate = () => {}; ws.ping = () => {}; ws.pong = () => {}; return ws; }
const RES = new Map();
function scanRes(m, depth) { if (!m || depth > 4) return; if (Array.isArray(m)) { for (const x of m) scanRes(x, depth + 1); return; } if (typeof m !== 'object') return;
  if ((m.type === 'tree' || m.type === 'berry_bush') && m.id != null && Number.isFinite(m.x)) RES.set(m.id, m); for (const k of Object.keys(m)) if (m[k] && typeof m[k] === 'object') scanRes(m[k], depth + 1); }
async function join(name) {
  const bot = { name, notes: [], downs: [], walked: 0 };
  const ws = mkWs((m) => { if (m.type === 'notice') bot.notes.push([tm(), m.text]); if (m.type === 'player_downed' && bot.p && m.pid === bot.p.pid) bot.downs.push({ t: tm(), opts: (m.options || []).map((o) => o.kind + (o.vname ? ':' + o.vname : '')), source: m.source }); scanRes(m, 0); });
  bot.ws = ws;
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2125' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg))); bot.lastOpts = null; return bot; } }
  return null;
}
const at = (bot, x, y) => { const p = bot.p; bot.walked += Math.hypot(x - p.x, y - p.y); p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.floor = 0; };
const snapInv = (p) => Object.fromEntries(Object.entries(p.inventory || {}).filter(([, v]) => v));
// ── 줍기 → 돌도끼 → 베기(T2113 길 그대로) ──
async function axeUp(bot) {
  const p = bot.p, rc = H.RECIPES.crude_axe.cost, ctx = H._forageCtx(p), home = { x: p.x, y: p.y }; let presses = 0; const t0 = Date.now();
  const bushes = Array.from(H.resources.values()).filter((r) => r.type === 'berry_bush' && Math.hypot(r.x - p.x, r.y - p.y) < 3000).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  for (const bu of bushes.slice(0, 4)) { if ((p.inventory.twig | 0) >= rc.twig) break; at(bot, bu.x + 20, bu.y); await sleep(300); for (let k = 0; k < 4 && (p.inventory.twig | 0) < rc.twig; k++) { bot.say({ type: 'gather', resId: bu.id }); presses++; await sleep(1000); } }
  for (const kind of Object.keys(rc)) { let tries = 0;
    while ((p.inventory[kind] | 0) < rc[kind] && tries++ < 12) { let best = null, bd = Infinity; const cx = Math.floor(p.x / S), cy = Math.floor(p.y / S);
      for (let r = 0; r <= 160 && !best; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const px = (cx + dx) * S + S / 2, py = (cy + dy) * S + S / 2;
        if (H.isTerrainBlockedLocal(px, py)) continue; const s = H.Forage.sourceAt(px, py, ctx); if (s && s.kind === kind) { const d = Math.hypot(px - p.x, py - p.y); if (d < bd) { bd = d; best = { x: px, y: py }; } } }
      if (!best) break; at(bot, best.x, best.y); await sleep(300);
      for (let k = 0; k < 6 && (p.inventory[kind] | 0) < rc[kind]; k++) { const n0 = p.inventory[kind] | 0; p._forageAt = 0; H.tryForage(p); presses++; await sleep(950); if ((p.inventory[kind] | 0) === n0) break; } } }
  bot.say({ type: 'craft', recipe: 'crude_axe' }); await sleep(500);
  const ax = (p.toolItems || []).find((t) => t.type === 'crude_axe'); if (ax) { bot.say({ type: 'equip', toolItemId: ax.id }); await sleep(300); }
  at(bot, home.x, home.y);
  return { sec: r3((Date.now() - t0) / 1000), presses, axe: !!ax };
}
async function chopUntil(bot, stop) {   // stop() 참이면 멈춤 — 통나무 수 · 친 수 · 그루
  const p = bot.p, home = { x: p.x, y: p.y }, t0 = Date.now(); let hits = 0, trees = 0, full = null; const tried = new Set();
  while (!stop() && trees < 60) {
    const act = B.activeKeys(); let best = null, bd = Infinity;
    for (const r of H.resources.values()) { if (r.type !== 'tree' || tried.has(r.id)) continue; const d = Math.hypot(r.x - home.x, r.y - home.y); if (d < bd) { bd = d; best = r; } }
    if (!best) { await sleep(500); if (Date.now() - t0 > 600000) break; continue; }
    tried.add(best.id); trees++; at(bot, best.x + 20, best.y); await sleep(300);
    for (let k = 0; k < 20 && !stop(); k++) { const w0 = p.inventory.wood | 0, n0 = bot.notes.length; bot.say({ type: 'gather', resId: best.id }); hits++; await sleep(1000);
      const nn = bot.notes.slice(n0).map((n) => n[1]).join(' '); if (/무거|들 수 없|가득/.test(nn)) { full = nn.slice(0, 120); break; }
      if ((p.inventory.wood | 0) === w0 && /없|사라|다 베|너무 멉/.test(nn)) break; }
    if (full) break;
  }
  at(bot, home.x, home.y);
  return { sec: r3((Date.now() - t0) / 1000), hits, trees, wood: p.inventory.wood | 0, full };
}
// ── 모닥불 놓기: 거절이면 빈 칸으로 옮겨 다시(★T2125 봇 고침) ──
async function placeFire(bot, near) {
  const p = bot.p; const c0x = Math.floor((near ? near.x : p.x) / S), c0y = Math.floor((near ? near.y : p.y) / S); const tried = [];
  const occupied = (cx, cy) => Array.from(B.buildings.values()).some((b) => Math.floor(b.x / S) === cx && Math.floor(b.y / S) === cy && (b.floor | 0) === 0 && b.type !== 'floor');
  for (let r = near ? 0 : 1; r <= 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const cx = c0x + dx, cy = c0y + dy;
    if (blk(cx, cy) || occupied(cx, cy)) continue;
    at(bot, cx2(cx), cx2(cy + 1)); await sleep(200);
    const n0 = bot.notes.length; bot.say({ type: 'build', buildType: 'campfire', floor: 0, atX: cx2(cx), atY: cx2(cy) }); await sleep(900);
    const f = Array.from(B.buildings.values()).filter((b) => b.type === 'campfire' && b.ownerId === p.playerId).pop();
    tried.push(bot.notes.slice(n0).map((n) => n[1]).join(' | ').slice(0, 80) || '(글 없음)');
    if (f) { at(bot, f.x + 40, f.y); return { fire: f, tries: tried.length, refusals: tried.slice(0, -1).slice(0, 5) }; }
    if (tried.length >= 20) return { fire: null, tries: tried.length, refusals: tried.slice(0, 5) };
  }
  return { fire: null, tries: tried.length, refusals: tried.slice(0, 5) };
}
function open(x, y, w, h) { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; }
const Wind = require(ROOT + '/server/wind');
(async () => {
  const out = { on: { T1565: F.T1565_FIRE_FUEL, T2071: F.T2071_FIRE_ON_FLOOR }, epoch: C.WORLD.worldEpoch, mode: 'wind' };
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  const eday = SV.econDayT(Date.now());
  out.clock = { zday: H.zoneGameDay(), econT: eday, season: H.Events.seasonOf(Math.floor(eday)) };
  const names = { W0: '㉠바람0', W1: '㉠바람0.25', W2: '㉠바람0.5', W3: '㉠바람최대' };
  const bots = {}; for (const k of Object.keys(names)) { const b = await join('t2125' + k); if (!b) return done({ err: '봇 ' + k }); b.arm = names[k]; bots[k] = b; }
  const vc = VL().map((v) => [v.ccx, v.ccy]); const farFromVil = (x, y) => vc.every(([a, b]) => Math.hypot(x - a, y - b) > 150);
  const sx = Math.floor(bots.W0.p.x / S), sy = Math.floor(bots.W0.p.y / S);
  const cand = [];
  for (let r = 10; r < 1400; r += 6) for (let a = 0; a < 48; a++) { const x = Math.round(sx + r * Math.cos(a / 48 * 2 * Math.PI)), y = Math.round(sy + r * Math.sin(a / 48 * 2 * Math.PI));
    if (x < 10 || y < 10 || x > 70016 / S - 20 || y > 130016 / S - 20) continue; if (!open(x, y, 4, 4) || !farFromVil(x, y)) continue;
    let e = 0; try { e = Wind.exposureAt(cx2(x + 2), cx2(y + 2), eday, 0) || 0; } catch (er) {} cand.push([x, y, r3(e), r]); }
  out.candN = cand.length; out.candMax = cand.reduce((m, c) => Math.max(m, c[2]), 0);
  const pick = (lo, hi, used) => cand.filter((c) => c[2] >= lo && c[2] <= hi && used.every((u) => Math.hypot(u[0] - c[0], u[1] - c[1]) >= 64)).sort((a, b) => a[3] - b[3])[0];
  const used = []; const want = { W0: [0, 0.03], W1: [0.2, 0.32], W2: [0.45, 0.6] };
  for (const k of ['W0', 'W1', 'W2']) { const c = pick(want[k][0], want[k][1], used); if (c) used.push(c); bots[k].spot = c || null; }
  { const c = cand.filter((c) => used.every((u) => Math.hypot(u[0] - c[0], u[1] - c[1]) >= 64)).sort((a, b) => b[2] - a[2])[0]; if (c) used.push(c); bots.W3.spot = c || null; }
  out.spots = Object.fromEntries(Object.keys(bots).map((k) => [k, bots[k].spot]));
  for (const k of Object.keys(bots)) { const b = bots[k]; if (!b.spot) continue; at(b, cx2(b.spot[0] + 2), cx2(b.spot[1] + 2)); Object.assign(b.p.inventory, { pebble: 5, twig: 3 }); }
  const ks = Object.keys(bots).filter((k) => bots[k].spot);
  for (let i = 0; i < 400 && !ks.every((k) => B.activeKeys().has(CM.keyOf(Math.floor(bots[k].spot[0] / cs), Math.floor(bots[k].spot[1] / cs)))); i++) await sleep(25);
  let alive = true; (async () => { while (alive) { for (const k of ks) bots[k].say({ type: 'ping', t: Date.now() }); await sleep(5000); } })();
  const hold = (p) => { if (p.hunger < 80) p.hunger = 80; if (p.thirst < 80) p.thirst = 80; };
  // 해 질 녘(현지 0.70) 전에 추위 0 · 체력 100 으로 맞춤(S16 꼴) — 그 전엔 그냥 서 있음
  while (!ks.every((k) => { const L = lp(bots[k].p); return L >= 0.695 || L < 0.2; })) { for (const k of ks) hold(bots[k].p); await sleep(2000); }
  for (const k of ks) { const p = bots[k].p; p.hp = 100; if (p.body) p.body.cold = 0; }
  const st = {}; for (const k of ks) st[k] = { downAt: null, wokeAt: null, hpMin: 100, coldMax: 0, sawNight: false, morning: null, after: null, inv0: snapInv(bots[k].p) };
  const tl = []; let lastRow = 0; const tStart = Date.now();
  while (Date.now() - tStart < 60 * 60000) {
    const now = Date.now();
    for (const k of ks) { const b = bots[k], p = b.p, s = st[k]; if (s.done) continue; hold(p);
      const L = lp(p); if (L >= 0.7) s.sawNight = true; if (p.hp < s.hpMin) s.hpMin = Math.max(0, Math.round(p.hp)); const cd = p.body ? p.body.cold : 0; if (cd > s.coldMax) s.coldMax = r3(cd);
      if (p.isDown && !s.downAt) { s.downAt = { t: tm(), lp: L, inv: snapInv(p), x: Math.round(p.x), y: Math.round(p.y), cold: r3(cd) }; s.downMs = now; }
      if (s.downAt && !s.wokeAt) { if (!p.isDown) { s.wokeAt = { t: tm(), lp: L, hp: Math.round(p.hp), how: s.chose ? 'choice:' + s.chose : 'auto', inv: snapInv(p), x: Math.round(p.x), y: Math.round(p.y), moved: Math.round(Math.hypot(p.x - s.downAt.x, p.y - s.downAt.y)), cold: r3(p.body && p.body.cold) }; }
        else if (!s.chose && now - s.downMs > 200000) { const d = b.downs[b.downs.length - 1]; const kind = d && d.opts[0] ? d.opts[0].split(':')[0] : null; s.chose = kind || 'none'; s.opts = d && d.opts; if (kind) b.say({ type: 'respawn_choice', kind }); } }
      if (s.wokeAt && !s.redownAt && p.isDown && tm() > s.wokeAt.t + 0.2) s.redownAt = { t: tm(), lp: L, sinceWake: r3(tm() - s.wokeAt.t) };
      if (s.sawNight && L > 0.04 && L < 0.5 && !s.morning) s.morning = { t: tm(), lp: L, hp: Math.round(p.hp), cold: r3(cd), isDown: !!p.isDown };
      if (s.morning && tm() >= s.morning.t + 5) { s.done = true; s.after = { t: tm(), hp: Math.round(p.hp), isDown: !!p.isDown, inv: snapInv(p) }; }
    }
    if (now - lastRow >= 30000) { lastRow = now; const row = { t: tm() }; for (const k of ks) { const p = bots[k].p; row[k] = [lp(p), Math.round(p.hp), r3(p.body && p.body.cold), p.isDown ? 1 : 0, p._windExp ? r3(p._windExp.v) : null]; } tl.push(row); }
    if (ks.every((k) => st[k].done)) break;
    await sleep(2000);
  }
  alive = false;
  out.cols = '[현지 몫, 체력, 추위, 쓰러짐, 서버가 잰 바람 노출]';
  out.st = st; out.tl = tl;
  out.notes = Object.fromEntries(ks.map((k) => [k, bots[k].notes.slice(0, 40)]));
  out.downs = Object.fromEntries(ks.map((k) => [k, bots[k].downs]));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
