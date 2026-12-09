'use strict';
// @harness-only T1981 관찰기(판틀 · 제품 0): 로컬 꼴 뜬 세계에 "플레이어가 지은 것"을 세우고(T1981_BUILD=1 — 존 안 가짜 봇 · 운영 문 그대로
//   `tryClaim` · `_tryBuildAt` · `tryChestPut` · test-t1423 꼴) 끊기 전 · 다시 뜬 뒤 그 자리를 적는다(T1981_OUT jsonl).
//   ⓐ 날 72 첫 틱 V0 + 60초: 그날 처음 1,500 틱 동안 마을(광산2) 몸이 가장 많이 밟은 빈 칸(마을 가운데에서 4 ~ 12칸) = 길목 → 사유지 · 벽 둘 · 문 하나 · 상자 + 넣기
//   ⓑ V0 + 480초(날 72 마지막 원자 저장 V0 + 370초 뒤 · 죽임 V0 + 722초 앞): 벽 하나 더 · 상자에 더 넣기(= 저장 뒤 · 죽기 앞에 생긴 것)
//   적기: 'built' · 원자 저장 순간(t1970 probe 'cp' · 'cpn') · 다시 뜬 첫 틱('tick1') · V0 + 60초마다('v<초>') · 날 73 머리('d73') —
//   봇 사유지(칸 · 필드) · 사유지 시계 · 봇 건물(종 · 칸 · 변 · data) · 길목 반경 20칸 몹(번호 · 종 · 자리 · hp) · 반경 10칸 마을 몸 · 길목 2칸 안을 지난 몸(누계)
const fs = require('fs');
const OUT = process.env.T1981_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const BUILD = process.env.T1981_BUILD === '1', VNAME = process.env.T1981_VIL || '광산2';
const ap = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
let H0 = null, VS = null, V0 = null, day = null, nT = 0, choke = null, done = { a: false, b: false }, marks = new Set();
const heat = new Map(), passed = new Set();
const ZB = () => { if (H0) return H0; for (const k of Object.keys(require.cache)) if (/server[\\/]zone\.js$/.test(k) && require.cache[k].exports && require.cache[k].exports.__testBind) H0 = require.cache[k].exports.__testBind; return H0; };
const VSf = () => { if (!VS) for (const k of Object.keys(require.cache)) if (/server[\\/]villages\.js$/.test(k)) VS = require.cache[k].exports; return VS; };
try { if (process.env.T1981_CHOKE) choke = JSON.parse(fs.readFileSync(process.env.T1981_CHOKE, 'utf8')); } catch (e) {}
const notes = [];
const bot = { playerId: 'test_bot', name: '봇', ws: { readyState: 1, send: (s) => { try { const m = JSON.parse(s); if (m.type === 'notice') notes.push(m.text); } catch (e) {} } },
  x: 0, y: 0, floor: 0, inventory: { wood: 500, stone: 500, plank: 200, fiber: 50 }, vp: 0, hunger: 100, thirst: 100, toolItems: [], tools: {}, hp: 100, maxHp: 100 };
function vil() { const V = VSf(); const st = V && V.__t1440 && V.__t1440.state(); return st && (st.villages || []).find((v) => v && v.name === VNAME || (v.econ && v.econ.name === VNAME)); }
function snap(tag) {
  const H = ZB(); if (!H) return; const h = H(); const BS = h.BUILDING_SIZE;
  const o = { k: 'snap', tag, d: day, V: Date.now(), choke };
  try { o.claims = [...h.claims.values()].filter((c) => c.ownerId === bot.playerId || c.owner_id === bot.playerId || c.playerId === bot.playerId)
    .map((c) => { const r = {}; for (const k of Object.keys(c)) { const v = c[k]; if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') r[k] = v; else if (Array.isArray(v) && v.length < 40) r[k] = v; } return r; }); } catch (e) { o.claimsErr = e.message; }
  try { o.deedClock = Object.assign({ up: h._t1402Uptime ? h._t1402Uptime() : null, clock: h._t1332Clock ? h._t1332Clock() : null }, h._t1402Stat ? h._t1402Stat() : {}); } catch (e) { o.deedErr = e.message; }
  try { o.blds = [...h.buildings.values()].filter((b) => b.ownerId === bot.playerId).map((b) => [b.type, Math.floor(b.x / BS), Math.floor(b.y / BS), b.floor | 0, (b.data && b.data.side) || null, JSON.stringify(b.data || {}), b.dbId != null ? 1 : 0, b.hp != null ? b.hp : null]).sort(); } catch (e) { o.bldErr = e.message; }
  if (choke) {
    const cx = choke.x * BS + BS / 2, cy = choke.y * BS + BS / 2;
    try { o.mobN = h.mobs.size; o.mobNear = [...h.mobs.values()].map((m) => [m.id, m.type, Math.round(m.x), Math.round(m.y), m.hp, Math.round(Math.hypot(m.x - cx, m.y - cy) / BS)]).sort((a, b) => a[5] - b[5] || String(a[0]).localeCompare(String(b[0]))).slice(0, 8); } catch (e) {}
    try { o.mobs = [...h.mobs.values()].filter((m) => Math.hypot(m.x - cx, m.y - cy) < 20 * BS).map((m) => [m.id, m.dbId != null ? m.dbId : null, m.type, Math.round(m.x), Math.round(m.y), m.hp]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))); } catch (e) { o.mobErr = e.message; }
    try { const near = []; for (const [pid, p] of h.players) if (p.isNpc && Math.hypot(p.x - cx, p.y - cy) < 10 * BS) near.push([pid, Math.round(p.x), Math.round(p.y)]); near.sort(); o.near = near; } catch (e) {}
    o.passed = [...passed].sort(); if (/^v/.test(tag)) passed.clear();
  }
  ap(o);
}
function pickChoke(h, v) {
  //   길목 = 마을 가운데 ↔ 일터(첫 1분 몸이 선 칸 가운데 8 ~ 16칸 · 가장 많이 선 칸) 곧은 줄의 55 % 자리 곁 빈 뭍(몸이 일터 ↔ 집을 오가며 지나는 칸)
  const BS = h.BUILDING_SIZE; let tg = null, bn = -1;
  for (const [k, n] of [...heat].sort()) { const [x, y] = k.split(',').map(Number); const d = Math.hypot(x - v.ccx, y - v.ccy); if (d < 8 || d > 16) continue; if (n > bn) { bn = n; tg = { x, y, n }; } }
  if (!tg) return null;
  const ok = (x, y) => { if (h.isTerrainBlockedLocal && h.isTerrainBlockedLocal(x * BS + BS / 2, y * BS + BS / 2)) return false; if (h.isWaterTileLocal && h.isWaterTileLocal(x, y)) return false;
    for (const b of h.buildings.values()) if (Math.abs(Math.floor(b.x / BS) - x) <= 1 && Math.abs(Math.floor(b.y / BS) - y) <= 1) return false; return true; };
  const mx = Math.round(v.ccx + (tg.x - v.ccx) * 0.55), my = Math.round(v.ccy + (tg.y - v.ccy) * 0.55);
  for (let r = 0; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; if (ok(mx + dx, my + dy)) return { x: mx + dx, y: my + dy, tg, vil: VNAME, ccx: v.ccx, ccy: v.ccy }; }
  return null;
}
function build(phase) {
  const H = ZB(); if (!H) return; const h = H(); const BS = h.BUILDING_SIZE, at = (x, y) => { bot.x = x * BS + BS / 2; bot.y = y * BS + BS / 2; };
  const r = { k: 'build', phase, V: Date.now(), choke, res: [] };
  const B = (x, y, type, side) => { notes.length = 0; at(x, y); let ok = null; try { ok = h._tryBuildAt(bot, type, 0, side || null, null, { skipCost: true }); } catch (e) { ok = 'ERR ' + e.message; } r.res.push([type, x, y, side || null, ok === false ? 0 : ok ? 1 : ok, notes.slice(-1)[0] || null]); };
  const { x, y } = choke;
  if (phase === 'a') {
    notes.length = 0; at(x, y); const n0 = h.claims.size; try { h.tryClaim(bot, 'personal'); } catch (e) { notes.push('ERR ' + e.message); } r.claim = [h.claims.size - n0, notes.slice(-1)[0] || null];
    //   마을 영토 안은 사유지를 못 잡는다(구성원만) — 길목에서 일터 쪽 반대로 한 칸씩 나가며 처음 잡히는 칸(영토 밖 빈 들)
    if (h.claims.size === n0) { const ux = Math.sign(x - choke.ccx) || 0, uy = Math.sign(y - choke.ccy) || 1;
      for (let s = 1; s <= 40 && h.claims.size === n0; s++) { const cx = x + ux * s, cy = y + uy * s; notes.length = 0; at(cx, cy); try { h.tryClaim(bot, 'personal'); } catch (e) { notes.push('ERR ' + e.message); }
        if (h.claims.size > n0) { r.claim2 = [cx, cy, s, notes.slice(-1)[0] || null]; choke.cl = { x: cx, y: cy }; B(cx, cy, 'wall', 'N'); B(cx, cy, 'door', 'S'); } } if (!r.claim2) r.claim2 = [null, notes.slice(-1)[0] || null]; }
    B(x, y, 'wall', 'N'); B(x, y, 'wall', 'S'); B(x + 1, y, 'door', 'W'); B(x - 1, y, 'chest');
    const ch = [...h.buildings.values()].find((b) => b.ownerId === bot.playerId && b.type === 'chest');
    if (ch) { at(x - 1, y); notes.length = 0; try { h.tryChestPut(bot, ch.id, 'wood', 20); h.tryChestPut(bot, ch.id, 'stone', 7); } catch (e) { notes.push('ERR ' + e.message); } r.put = [ch.id, ch.data, notes.slice(-2)]; }
  } else {
    B(x, y + 1, 'wall', 'E');
    const ch = [...h.buildings.values()].find((b) => b.ownerId === bot.playerId && b.type === 'chest');
    if (ch) { at(x - 1, y); notes.length = 0; try { h.tryChestPut(bot, ch.id, 'wood', 5); } catch (e) { notes.push('ERR ' + e.message); } r.put = [ch.id, ch.data, notes.slice(-1)]; }
  }
  r.inv = Object.assign({}, bot.inventory); ap(r);
}
globalThis.__t1981 = { snap };
if (globalThis.__t1951) { const si0 = globalThis.__t1951.si;
  globalThis.__t1951.si = function (f, ...rest) { return si0.call(this, function () { try { return f.apply(this, arguments); } finally { try { tick(); } catch (e) { ap({ err: e.message, st: String(e.stack).slice(0, 300) }); } } }, ...rest); }; }
function tick() {
  nT++; const V = VSf(); const st = V && V.__t1440 && V.__t1440.state(); const d = st && st.world ? st.world.day : null; if (d == null) return;
  if (day !== d) { if (day != null && d === 73) snap('d73'); day = d; if (d === 72 && V0 == null && nT > 2) V0 = null; }
  if (d !== 72) return;
  if (V0 == null) { if (choke && choke.V0) V0 = choke.V0; else V0 = Date.now(); }
  const H = ZB(); if (!H) return; const h = H(); const BS = h.BUILDING_SIZE;
  const t = Date.now() - V0;
  if (!choke && t < 60000 && (nT % 3) === 0) { const v = vil(); if (v) for (const p of h.players.values()) { if (!p.isNpc || Math.hypot(p.x / BS - v.ccx, p.y / BS - v.ccy) > 15) continue; const k = Math.floor(p.x / BS) + ',' + Math.floor(p.y / BS); heat.set(k, (heat.get(k) || 0) + 1); } }
  if (BUILD && !done.a && t >= 60000) { done.a = true; const v = vil(); choke = choke || (v ? pickChoke(h, v) : null); if (choke) { choke.V0 = V0; build('a'); try { fs.writeFileSync(OUT + '.choke.json', JSON.stringify(choke)); } catch (e) {} snap('built'); } else { const v = vil(); ap({ k: 'build', phase: 'a', err: 'no choke', heat: [...heat].map(([k, n]) => { const [x, y] = k.split(',').map(Number); return [k, n, v ? +Math.hypot(x - v.ccx, y - v.ccy).toFixed(1) : null, h.isTerrainBlockedLocal ? !!h.isTerrainBlockedLocal(x * BS + BS / 2, y * BS + BS / 2) : null, h.isWaterTileLocal ? !!h.isWaterTileLocal(x, y) : null]; }), v: v ? [v.ccx, v.ccy, (v.npcPids || []).length] : null }); } }
  if (BUILD && done.a && !done.b && choke && t >= 480000) { done.b = true; build('b'); snap('builtB'); }
  if (choke && (nT % 10) === 0) { const cx = choke.x * BS + BS / 2, cy = choke.y * BS + BS / 2; for (const [pid, p] of h.players) if (p.isNpc && Math.hypot(p.x - cx, p.y - cy) < 2 * BS) passed.add(pid); }
  const m = Math.floor(t / 60000) * 60; if (t > 0 && !marks.has(m)) { marks.add(m); if (choke) snap('v' + m); }
}
