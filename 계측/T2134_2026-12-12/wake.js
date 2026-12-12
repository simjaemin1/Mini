// T2134 — 쓰러졌다 깨는 길 여섯(까닭 둘 × 자리 셋) · 실제 길 봇 · 실제 시계(하루 24분) · 겨울 날 320(마을 행 날 칸 · T2125 꼴) · 존 기점 핀
//   머리(접속 · 순간 이동 · 짐 사진)는 T2125 winter.js 그대로. 손님 여섯이 같은 세계 같은 저녁(현지 0.58 무렵)에 들어온다.
//   까닭 ㉮ 배고픔 · 목마름 = 틀로 허기 0 · 갈증 0 · 체력 20 에서 시작(건너뛴 걸음 — 표에 적음) · ㉯ 추위 = 바람 센 칸에 맨몸으로 섬(허기 · 갈증 그대로 · 체력 100).
//   자리 ① 마을 안(완충 > 0) · ② 마을 곁 들(완충 0 · 쉼터에서 600 ~ 2,000 px) · ③ 먼 들(어느 마을에서도 150칸 밖).
//   쓰러지면 누르지 않는다(구조 창 3분이 다 가면 서버가 스스로 정함). 깨면 그 자리에 그대로 선다. 첫 쓰러짐부터 실제 40분을 지켜본다.
//   곳간에서 나간 양 = 정본 인출(`playerVillageWithdraw`)이 그 봇 짐으로 낸 수(감싸서 셈 · 값 무변).
//   node --experimental-sqlite -r ./scripts/lib-epoch-pin.js wake.js <db> <out.json>   (launch.js 로 · T2125_SCRIPT=wake.js T2125_LP=0.58)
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
async function join2(name, vid) {   // 시작 화면에서 마을을 고른 첫 접속(운영 `start_vid` 길)
  const bot = { name, notes: [], downs: [] }; const ws = mkWs(() => {}); bot.ws = ws;
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0&start_vid=${vid}`, headers: { host: 'localhost', 'user-agent': 't2134' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; return bot; } }
  return null;
}
async function join(name) {
  const bot = { name, notes: [], downs: [], walked: 0 };
  const ws = mkWs((m) => { if (m.type === 'notice') bot.notes.push([tm(), m.text]); if (m.type === 'player_downed' && bot.p && m.pid === bot.p.pid) bot.downs.push({ t: tm(), opts: (m.options || []).map((o) => o.kind + (o.vname ? ':' + o.vname : '')), source: m.source }); scanRes(m, 0); });
  bot.ws = ws;
  B.wss.emit('connection', ws, { url: `/?username=&name=${name}&color=%23a0a0a0`, headers: { host: 'localhost', 'user-agent': 't2134' }, socket: ws._socket, method: 'GET' });
  for (let i = 0; i < 400; i++) { await sleep(25); for (const q of B.players.values()) if (q.ws === ws) { bot.p = q; bot.say = (msg) => ws.emit('message', Buffer.from(JSON.stringify(msg))); bot.lastOpts = null; return bot; } }
  return null;
}
const at = (bot, x, y) => { const p = bot.p; bot.walked += Math.hypot(x - p.x, y - p.y); p.x = x; p.y = y; p.vx = 0; p.vy = 0; p.floor = 0; };
const snapInv = (p) => Object.fromEntries(Object.entries(p.inventory || {}).filter(([, v]) => v));
// ── 줍기 → 돌도끼 → 베기(T2113 길 그대로) ──
const Wind = require(ROOT + '/server/wind');
function open(x, y, w, h) { for (let dy = -2; dy <= h + 1; dy++) for (let dx = -2; dx <= w + 1; dx++) if (blk(x + dx, y + dy)) return false; return true; }
(async () => {
  const out = { env: { T2134_WAKE_MEAL: process.env.T2134_WAKE_MEAL || null, T88_MEAL: process.env.T88_MEAL || null }, epoch: C.WORLD.worldEpoch };
  const VL = () => { try { return (SV.__t1461.st().villages || []); } catch (e) { return []; } };
  for (let i = 0; i < 300 && !VL().length; i++) await sleep(500);
  const eday = SV.econDayT(Date.now());
  out.clock = { zday: H.zoneGameDay(), econT: eday, season: H.Events.seasonOf(Math.floor(eday)) };
  // 인출 셈(짐 객체 → 봇)
  const INV = new Map(); const WD = {};
  const _wd = SV.playerVillageWithdraw;
  SV.playerVillageWithdraw = function (vil, inv, item, qty) { const r = _wd.apply(this, arguments); const k = INV.get(inv); if (k && r && r.ok) (WD[k] = WD[k] || []).push({ t: tm(), vil: vil && vil.name, item: r.item, qty: r.qty }); return r; };
  const keys = ['H1', 'H2', 'H3', 'C1', 'C2', 'C3'].concat(process.env.T2144_EMPTY === '1' ? ['H4'] : []);
  const names = { H1: '㉮①배고픔·마을안', H2: '㉮②배고픔·마을곁', H3: '㉮③배고픔·먼들', C1: '㉯①추위·마을안', C2: '㉯②추위·마을곁', C3: '㉯③추위·먼들', H4: '덧·곳간빈마을안' };
  const bots = {}; for (const k of keys) { const b = await join('t2134' + k); if (!b) return done({ err: '봇 ' + k }); b.arm = names[k]; bots[k] = b; }
  const vl = VL(); const vc = vl.map((v) => [v.ccx, v.ccy]);
  const minVd = (x, y) => vc.reduce((m, [a, b]) => Math.min(m, Math.hypot(x - a, y - b)), Infinity);
  const shAt = (x, y) => { try { return SV.shelterAt(x, y) || 0; } catch (e) { return 0; } };
  const exp = (cx, cy) => { try { return Wind.exposureAt(cx2(cx), cx2(cy), eday, 0) || 0; } catch (e) { return 0; } };
  const sx = Math.floor(bots.H1.p.x / S), sy = Math.floor(bots.H1.p.y / S);
  // 가장 가까운 마을 셋을 차례로 보며 자리 고르기
  const near = vl.slice().sort((a, b) => Math.hypot(a.ccx - sx, a.ccy - sy) - Math.hypot(b.ccx - sx, b.ccy - sy));
  const used = []; const far64 = (x, y) => used.every(([u, v]) => Math.hypot(u - x, v - y) >= 64);
  const pick = (pred, score) => { let best = null, bs = -Infinity; for (const v of near.slice(0, 6)) for (let r = 2; r < 220; r += 2) for (let a = 0; a < 24; a++) {
      const x = Math.round(v.ccx + r * Math.cos(a / 24 * 2 * Math.PI)), y = Math.round(v.ccy + r * Math.sin(a / 24 * 2 * Math.PI));
      if (!open(x, y, 2, 2) || !far64(x, y) || !pred(x, y, v)) continue; const s = score(x, y); if (s > bs) { bs = s; best = [x, y, v.name]; } } return best; };
  const pickFar = (score) => { let best = null, bs = -Infinity; for (let r = 160; r < 1400; r += 8) for (let a = 0; a < 48; a++) { const x = Math.round(sx + r * Math.cos(a / 48 * 2 * Math.PI)), y = Math.round(sy + r * Math.sin(a / 48 * 2 * Math.PI));
      if (x < 10 || y < 10 || x > 70016 / S - 20 || y > 130016 / S - 20) continue; if (!open(x, y, 2, 2) || !far64(x, y) || minVd(x, y) <= 150) continue; const s = score(x, y); if (s > bs) { bs = s; best = [x, y, null]; } } return best; };
  const inVil = (x, y) => shAt(cx2(x), cx2(y)) > 0;
  const nearVil = (x, y, v) => !inVil(x, y) && Math.hypot(x - v.ccx, y - v.ccy) * S >= 600 && Math.hypot(x - v.ccx, y - v.ccy) * S <= 4000;
  const spot = {};
  const rnd = () => 0;   // 배고픔 갈래는 노출을 안 봄(가장 먼저 찾은 자리 = 점수 0 · 첫 후보)
  for (const [k, pr, sc] of [['C1', inVil, exp], ['C2', nearVil, exp], ['H1', inVil, rnd], ['H2', nearVil, rnd]]) { const s = pick(pr, sc); spot[k] = s; if (s) used.push(s); }
  if (keys.includes('H4')) { const v2 = near.find((v) => v.name !== (spot.H1 && spot.H1[2])); const s4 = v2 ? (() => { for (let r = 0; r < 20; r += 2) for (let a = 0; a < 12; a++) { const x = Math.round(v2.ccx + r * Math.cos(a / 12 * 2 * Math.PI)), y = Math.round(v2.ccy + r * Math.sin(a / 12 * 2 * Math.PI)); if (open(x, y, 2, 2) && inVil(x, y) && far64(x, y)) return [x, y, v2.name, v2.dbId]; } return null; })() : null; spot.H4 = s4; if (s4) used.push(s4); }
  spot.C3 = pickFar(exp); if (spot.C3) used.push(spot.C3);
  spot.H3 = pickFar((x, y) => -Math.abs(x - sx) - Math.abs(y - sy)); if (spot.H3) used.push(spot.H3);
  out.spots = {}; for (const k of keys) { const s = spot[k]; out.spots[k] = s ? { cx: s[0], cy: s[1], vil: s[2], exp: Math.round(exp(s[0], s[1]) * 1000) / 1000, shelter: Math.round(shAt(cx2(s[0]), cx2(s[1])) * 1000) / 1000, vd: Math.round(minVd(s[0], s[1])) } : null; }
  const ks = keys.filter((k) => spot[k]);
  for (const k of ks) { const b = bots[k]; at(b, cx2(spot[k][0] + 1), cx2(spot[k][1] + 1)); b.home = { x: b.p.x, y: b.p.y }; INV.set(b.p.inventory, k); Object.assign(b.p.inventory, { pebble: 5, twig: 3 }); }
  for (let i = 0; i < 400 && !ks.every((k) => B.activeKeys().has(CM.keyOf(Math.floor(spot[k][0] / cs), Math.floor(spot[k][1] / cs)))); i++) await sleep(25);
  let alive = true; (async () => { while (alive) { for (const k of ks) bots[k].say({ type: 'ping', t: Date.now() }); await sleep(5000); } })();
  // 틀(덧): H4 의 마을 곳간을 비움(곳간 빈 마을 길 — 세계 손질 · 그 마을 사람도 굶음)
  if (spot.H4) { const g = SV.villageByDbId(spot.H4[3]); out.emptied = { vil: spot.H4[2], before: Object.assign({}, g.econ.storage) }; for (const k of Object.keys(g.econ.storage)) g.econ.storage[k] = 0; }
  // 틀: ㉮ 허기 0 · 갈증 0 · 체력 20(건너뛴 걸음 — 굶어 가는 몇 시간)
  for (const k of ks) if (k[0] === 'H') { const p = bots[k].p; p.hunger = 0; p.thirst = 0; p.hp = 20; }
  out.t0 = { t: tm(), lp: lp(bots.H1.p) };
  const st = {}; for (const k of ks) st[k] = { downs: [], wakes: [], hpRows: [], inv0: snapInv(bots[k].p) };
  const tl = []; let lastRow = 0; const tStart = Date.now(); let firstDown = null;
  while (Date.now() - tStart < 75 * 60000) {
    const now = Date.now();
    for (const k of ks) { const b = bots[k], p = b.p, s = st[k];
      // 깨어 있는 동안만 그 자리를 지킴(깨면 깬 자리에 그대로 선다 — 옮기지 않음)
      const isD = !!p.isDown, last = s.downs[s.downs.length - 1];
      if (isD && (!last || last.wakeT != null)) { const d = { t: tm(), lp: lp(p), x: Math.round(p.x), y: Math.round(p.y), hp: Math.round(p.hp), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), cold: r3(p.body && p.body.cold), inv: snapInv(p), shelter: r3(shAt(p.x, p.y)), src: (b.downs[b.downs.length - 1] || {}).source || null, opts: (b.downs[b.downs.length - 1] || {}).opts || null, wd0: (WD[k] || []).length };
        s.downs.push(d); if (firstDown == null) firstDown = now; }
      if (!isD && last && last.wakeT == null) { last.wakeT = tm(); last.wakeSec = Math.round((last.wakeT - last.t) * 60); last.wake = { lp: lp(p), x: Math.round(p.x), y: Math.round(p.y), moved: Math.round(Math.hypot(p.x - last.x, p.y - last.y)), hp: Math.round(p.hp), hunger: Math.round(p.hunger), thirst: Math.round(p.thirst), cold: r3(p.body && p.body.cold), inv: snapInv(p), shelter: r3(shAt(p.x, p.y)), exp: p._windExp ? r3(p._windExp.v) : null, meals: (WD[k] || []).slice(last.wd0) }; }
    }
    if (now - lastRow >= 30000) { lastRow = now; const row = { t: tm() }; for (const k of ks) { const p = bots[k].p; row[k] = [lp(p), Math.round(p.hp), Math.round(p.hunger), Math.round(p.thirst), r3(p.body && p.body.cold), p.isDown ? 1 : 0, p._windExp ? r3(p._windExp.v) : null]; } tl.push(row); }
    if (firstDown != null && now - firstDown > (parseFloat(process.env.T2144_WATCH_MIN || '40')) * 60000) break;
    await sleep(1000);
  }
  alive = false;
  // ── 덧: 51 마을 새 손님 첫 자리(`start_vid` 로 들어온 실제 자리)의 바람 노출 — 존이 그 몸에 잰 값(`p._windExp`) · 같은 겨울 ──
  out.arrive = [];
  for (const v of VL()) { const b = await join2('t2134a' + v.dbId, v.dbId); if (!b) { out.arrive.push({ vid: v.dbId, err: 1 }); continue; }
    for (let i = 0; i < 40 && !b.p._windExp; i++) await sleep(100);
    const e = b.p._windExp ? b.p._windExp.v : null; let e2 = null; try { e2 = Wind.exposureAt(b.p.x, b.p.y, SV.econDayT(Date.now()), shAt(b.p.x, b.p.y)); } catch (er) {}
    out.arrive.push({ vid: v.dbId, name: v.name, x: Math.round(b.p.x), y: Math.round(b.p.y), exp: e == null ? null : r3(e), expFn: e2 == null ? null : r3(e2), raw: (() => { try { return r3(Wind.exposureAt(b.p.x, b.p.y, SV.econDayT(Date.now()), 0) || 0); } catch (er) { return null; } })(), shelter: r3(shAt(b.p.x, b.p.y)) });
    try { b.ws.emit('close'); } catch (er) {} }
  out.cols = '[현지 몫, 체력, 허기, 갈증, 추위, 쓰러짐, 바람 노출]';
  out.st = st; out.tl = tl; out.wd = WD;
  out.notes = Object.fromEntries(ks.map((k) => [k, bots[k].notes.slice(0, 60)]));
  out.downsMsg = Object.fromEntries(ks.map((k) => [k, bots[k].downs]));
  done(out);
})().catch((e) => done({ err: String(e && e.stack || e).slice(0, 900) }));
