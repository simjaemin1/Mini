// T2125 — 몸 추위 켬 + 땔감 켬 + 방 안 불 켬(셋 다 미설정) 세계 · 새 손님 첫 겨울밤(실제 길 봇 · 실제 시계 · 틀 0 — 세계 날은 마을 행 날 칸 320 · 존 기점 핀)
//   손님 여섯이 같은 세계에 같은 때 빈손으로 들어와 저마다 갈래로 밤을 난다(서로 2,000 px 넘게 떨어짐):
//   A ㉠ 한데 불 없음 맨몸 · B ㉡ 해 지기 전까지 모은 통나무로 한데 모닥불 · C ㉢ 통나무 9(꺼지지만 않게) · D ㉢ 통나무 25(불 곁 지키게)
//   V ㉣ 마을 집 화덕(실내) 곁 · E ㉤ 움집(재료 쥐여 줌)을 지어 그 안 화덕 칸 모닥불(통나무 3).
//   걷기는 순간 이동(거리 ÷ 64 px/s 로 따로 적음). 쓰러지면 스스로 깨나 200초 기다리고, 안 깨면 첫 부활 갈래를 고른다(화면 단추 = ws `respawn_choice`).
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
(async () => {
  const out = { on: { T1565: F.T1565_FIRE_FUEL, T2071: F.T2071_FIRE_ON_FLOOR }, env: { T1518_FUEL_COLD: process.env.T1518_FUEL_COLD || null }, epoch: C.WORLD.worldEpoch };
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  out.clock = { zday: H.zoneGameDay(), econT: SV.econDayT(Date.now()), season: H.Events.seasonOf(Math.floor(SV.econDayT(Date.now()))) };
  const names = { A: '㉠한데맨몸', B: '㉡모은만큼', C: '㉢통나무9', D: '㉢통나무25', V: '㉣마을집화덕', E: '㉤움집' };
  const bots = {}; for (const k of Object.keys(names)) { const b = await join('t2125' + k); if (!b) return done({ err: '봇 ' + k }); b.arm = names[k]; bots[k] = b; }
  out.spawn = { x: Math.round(bots.A.p.x), y: Math.round(bots.A.p.y), lp: lp(bots.A.p), kit: { inv: snapInv(bots.A.p), tools: (bots.A.p.toolItems || []).map((t) => t.type), equip: (bots.A.p.equipment || []).length } };
  // 자리: 마을에서 먼 빈 땅 칸 다섯(서로 64칸 · 2,048 px) · V 는 마을 NPC 집 실내 화덕 곁
  const vl = VL(); const vc = vl.map((v) => [v.ccx, v.ccy]); out.vils = vl.length;
  const farFromVil = (x, y) => vc.every(([a, b]) => Math.hypot(x - a, y - b) > 150);
  const spots = []; const sx = Math.floor(bots.A.p.x / S), sy = Math.floor(bots.A.p.y / S);
  for (let r = 10; r < 600 && spots.length < 5; r += 8) for (let a = 0; a < 32 && spots.length < 5; a++) { const x = Math.round(sx + r * Math.cos(a / 32 * 2 * Math.PI)), y = Math.round(sy + r * Math.sin(a / 32 * 2 * Math.PI));
    if (x < 10 || y < 10 || x > 70016 / S - 20 || y > 130016 / S - 20) continue; if (!open(x, y, 10, 10) || !farFromVil(x, y)) continue; if (spots.some(([u, v]) => Math.hypot(u - x, v - y) < 64)) continue; spots.push([x, y]); }
  const order = ['A', 'B', 'C', 'D', 'E']; order.forEach((k, i) => { bots[k].spot = spots[i]; at(bots[k], cx2(spots[i][0] + 4), cx2(spots[i][1] + 4)); });
  out.spots = Object.fromEntries(order.map((k) => [k, spots[k ? order.indexOf(k) : 0]]));
  // V — 마을 NPC 집 캐리어 찾기(마을 가운데로 가서 청크를 켬)
  const vil = vl.slice().sort((a, b) => Math.hypot(a.ccx - sx, a.ccy - sy) - Math.hypot(b.ccx - sx, b.ccy - sy))[0];
  at(bots.V, cx2(vil.ccx), cx2(vil.ccy)); await sleep(4000);
  const carriers = () => Array.from(B.buildings.values()).filter((b) => HH.isCarrier(b, S) && String(b.ownerId || '').startsWith('npc_simvil_'));
  let car = null; for (let i = 0; i < 40 && !car; i++) { car = carriers().sort((a, b) => Math.hypot(a.x - bots.V.p.x, a.y - bots.V.p.y) - Math.hypot(b.x - bots.V.p.x, b.y - bots.V.p.y))[0]; if (!car) await sleep(500); }
  const vin = car ? HH.hearthsOf(car.data.hut, S, !!car.data.small).find((e) => e.key === 'in') : null;
  if (vin) at(bots.V, vin.x + 40, vin.y);
  out.V = { vil: vil && vil.name, hearth: vin, shelters: Array.from(B.buildings.values()).filter((b) => b.type === 'shelter').length };
  for (let i = 0; i < 400 && !order.every((k) => B.activeKeys().has(CM.keyOf(Math.floor(bots[k].spot[0] / cs), Math.floor(bots[k].spot[1] / cs)))); i++) await sleep(25);
  await sleep(2000);
  // 모두: ping 은 바탕 루프가
  let alive = true; (async () => { while (alive) { for (const k of Object.keys(bots)) bots[k].say({ type: 'ping', t: Date.now() }); await sleep(5000); } })();
  // ── 해 지기 전 일: B 는 모을 수 있는 만큼 · C/D 는 쥐여 줌 · E 는 움집 ──
  const sunset = (k) => lp(bots[k].p) >= 0.69 || lp(bots[k].p) < 0.2;
  const prep = {};
  const jB = (async () => { const t0 = tm(); const a = await axeUp(bots.B); const tB = Date.now(); const c = await chopUntil(bots.B, () => sunset('B') || (process.env.T2125_DRY === '1' && Date.now() - tB > 90000)); prep.B = { start: t0, axe: a, chop: c, walkSec: r3(bots.B.walked / 64), lp: lp(bots.B.p) }; })();
  const jC = (async () => { bots.C.p.inventory.wood = 9; bots.D.p.inventory.wood = 25; prep.C = { given: 9 }; prep.D = { given: 25 }; })();
  const jE = (async () => { const p = bots.E.p, t0 = Date.now(); p.toolItems = (p.toolItems || []).concat([{ id: 'pk_' + p.playerId, type: 'pickaxe', d: 9999, durability: 9999, maxDurability: 9999 }]); p.equipped = 'pk_' + p.playerId;
    const need = { pillar: 6, rafter: 8, fiber: 6, thatch: 8 }; Object.assign(p.inventory, need); p.inventory.wood = 3;
    bots.E.say({ type: 'hut_start', atX: p.x, atY: p.y }); await sleep(800);
    const site = () => Array.from(B.buildings.values()).filter((b) => (b.type === 'hut_site' || b.type === 'hut') && b.ownerId === p.playerId).pop();
    let steps = 0; for (let i = 0; i < 8 && site() && site().type === 'hut_site'; i++) { bots.E.say({ type: 'hut_advance', buildingId: site().id }); steps++; await sleep(800); }
    const h = site(); const rec = {}; for (const k of ['pillar', 'rafter', 'thatch']) { const R = (H.RECIPES && H.RECIPES[k]) || null; rec[k] = R ? (R.cost || R.from || R) : null; }
    prep.E = { hut: h && h.type, steps, sec: r3((Date.now() - t0) / 1000), given: need, recipes: rec, notes: bots.E.notes.slice(-2).map((n) => n[1]) }; })();
  await Promise.all([jB, jC, jE]);
  const DRY = process.env.T2125_DRY === '1';
  // 해 질 녘까지 기다림(현지 몫 0.66)
  while (!DRY && !order.every((k) => lp(bots[k].p) >= 0.66 || lp(bots[k].p) < 0.2)) await sleep(2000);
  // 불 놓기
  const fires = {};
  for (const k of ['B', 'C', 'D']) { if ((bots[k].p.inventory.wood | 0) >= 3) { const r = await placeFire(bots[k]); fires[k] = r.fire; prep[k] = Object.assign(prep[k] || {}, { place: { ok: !!r.fire, tries: r.tries, refusals: r.refusals }, woodAfterPlace: bots[k].p.inventory.wood | 0 }); } else prep[k] = Object.assign(prep[k] || {}, { place: { ok: false, why: '통나무 < 3' } }); }
  { const car2 = carriers().concat(Array.from(B.buildings.values()).filter((b) => HH.isCarrier(b, S))).find((b) => b.ownerId === bots.E.p.playerId);
    const hin = car2 ? HH.hearthsOf(car2.data.hut, S, !!car2.data.small).find((e) => e.key === 'in') : null;
    if (hin) { const r = await placeFire(bots.E, { x: hin.x, y: hin.y }); fires.E = r.fire; prep.E.place = { ok: !!r.fire, tries: r.tries, refusals: r.refusals, onHearthCell: !!(r.fire && Math.floor(r.fire.x / S) === hin.cx && Math.floor(r.fire.y / S) === hin.cy) }; if (r.fire) at(bots.E, r.fire.x + 40, r.fire.y); prep.E.indoor = B.isIndoorAt(bots.E.p); } }
  out.prep = prep;
  if (DRY) { out.dry = true; out.fires = Object.fromEntries(Object.entries(fires).map(([k, f]) => [k, f ? { id: f.id, v: (() => { try { return F._ffView(f, Date.now()); } catch (e) { return null; } })() } : null])); out.V2 = { near: !!F.isNearCampfire(bots.V.p), cook: !!F.facilityFor(bots.V.p, 'cook') }; out.notes = Object.fromEntries(Object.keys(bots).map((k) => [k, bots[k].notes.slice(-6)])); return done(out); }
  // ── 밤: 30초 줄 · 넣기 정책 · 쓰러짐 ──
  const view = (f) => { if (!f || !B.buildings.has(f.id)) return null; try { const v = F._ffView(f, Date.now()); return v ? { hrs: r3(v.hrs), s: r3(v.s), lit: v.lit } : null; } catch (e) { return null; } };
  const st = {}; for (const k of Object.keys(bots)) st[k] = { fed: 0, feedWakes: 0, downAt: null, wokeAt: null, wake: null, hpMin: 100, sawNight: false, morning: null, after: null, inv0: snapInv(bots[k].p) };
  const policy = { B: (v) => v && v.hrs < 0.5, C: (v) => v && v.hrs < 0.5, D: (v) => v && (v.hrs < 0.5 || v.s < 1), E: (v) => v && v.hrs < 0.5 };
  const tl = []; let lastRow = 0; const endAt = (k) => (k === 'A' ? 60 : 0);   // A 는 아침 뒤 실제 60분 더
  const tStart = Date.now();
  while (Date.now() - tStart < 100 * 60000) {
    const now = Date.now();
    for (const k of Object.keys(bots)) { const b = bots[k], p = b.p, s = st[k]; if (s.done) continue;
      const L = lp(p); if (L >= 0.7) s.sawNight = true; if (p.hp < s.hpMin) s.hpMin = Math.max(0, p.hp);
      if (p.isDown && !s.downAt) { s.downAt = { t: tm(), lp: L, inv: snapInv(p), x: Math.round(p.x), y: Math.round(p.y), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst) }; s.downMs = now; }
      if (s.downAt && !s.wokeAt) { if (!p.isDown) { s.wokeAt = { t: tm(), lp: L, hp: Math.round(p.hp), how: s.chose ? 'choice' : 'auto', inv: snapInv(p), x: Math.round(p.x), y: Math.round(p.y), moved: Math.round(Math.hypot(p.x - s.downAt.x, p.y - s.downAt.y)), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst) }; }
        else if (!s.chose && now - s.downMs > 200000) { const d = b.downs[b.downs.length - 1]; const kind = d && d.opts[0] ? d.opts[0].split(':')[0] : null; s.chose = kind || 'none'; if (kind) b.say({ type: 'respawn_choice', kind }); } }
      if (s.wokeAt && !s.redownAt && p.isDown && now - s.downMs > 240000 && tm() > s.wokeAt.t + 0.2) s.redownAt = { t: tm(), lp: L };
      const f = fires[k]; const v = view(f);
      if (f && !p.isDown && policy[k] && policy[k](v) && (p.inventory.wood | 0) > 0) { b.say({ type: 'fire_feed', id: f.id, item: 'wood' }); s.fed++; if (L >= 0.7 || L < 0.05) s.feedWakes++; }
      if (s.sawNight && L > 0.04 && L < 0.5 && !s.morning) s.morning = { t: tm(), lp: L, hp: Math.round(p.hp), cold: r3(p.body && p.body.cold), isDown: !!p.isDown, woodLeft: p.inventory.wood | 0, hunger: Math.round(p.hunger), thirst: Math.round(p.thirst) };
      if (s.morning && tm() >= s.morning.t + endAt(k)) { s.done = true; s.after = { t: tm(), hp: Math.round(p.hp), isDown: !!p.isDown, hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), inv: snapInv(p) }; }
    }
    if (now - lastRow >= 30000) { lastRow = now; const row = { t: tm() }; for (const k of Object.keys(bots)) { const p = bots[k].p; const v = view(fires[k]); row[k] = [lp(p), Math.round(p.hp), r3(p.body && p.body.cold), p.isDown ? 1 : 0, v ? v.hrs : null, v ? v.s : null, p.inventory.wood | 0, !!F.isNearCampfire(p)]; } tl.push(row); }
    if (Object.keys(bots).every((k) => st[k].done)) break;
    await sleep(2000);
  }
  alive = false;
  out.cols = '[현지 몫, 체력, 추위, 쓰러짐, 불 남은 시간 h, 불 세기 s, 든 통나무, 불 곁]';
  out.st = st; out.tl = tl;
  out.notes = Object.fromEntries(Object.keys(bots).map((k) => [k, bots[k].notes.filter((n) => !/주웠|얻었|만들어|베었|마쳤|다 지어/.test(n[1])).slice(0, 40)]));
  out.downs = Object.fromEntries(Object.keys(bots).map((k) => [k, bots[k].downs]));
  out.walk = Object.fromEntries(Object.keys(bots).map((k) => [k, r3(bots[k].walked / 64)]));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
