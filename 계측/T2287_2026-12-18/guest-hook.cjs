// T2189 — 손님 시각 줄(값 무변 · 읽기만): 5초마다 플레이어(사람)마다 자리 · 체력 · 가방 · 소속 · 둘레 800px 안 전쟁 몸 수 + 지켜볼 마을 곳간 · 사람.
//   NODE_OPTIONS `--require` · 결과 `T2189_GUEST_OUT`(JSONL) · 지켜볼 마을 이름 `T2189_WATCH`(쉼표).
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const OUT = process.env.T2189_GUEST_OUT; if (!OUT) return;
const WATCH = (process.env.T2189_WATCH || '').split(',').filter(Boolean);
const w = (o) => { try { fs.appendFileSync(OUT, JSON.stringify(o) + '\n'); } catch (e) {} };
let N = null;
function bind() {
  if (N) return N;
  for (const k of Object.keys(require.cache)) if (/server[\\/]zone\.js$/.test(k) && require.cache[k].exports && typeof require.cache[k].exports.__t1861Bind === 'function') { N = require.cache[k].exports.__t1861Bind(); break; }
  return N;
}
const sum = (o) => { let s = 0; for (const k in (o || {})) { const v = +o[k]; if (isFinite(v)) s += v; } return +s.toFixed(1); };
setInterval(() => {
  try {
    const B = bind(); if (!B) return;
    const P = B.players, V = B.SimVillages; const now = Date.now();
    const st = V.__t1551 && V.__t1551.st ? V.__t1551.st() : null;
    const vils = st && st.byDbId ? [...st.byDbId.values()] : [];
    const day = V.econDay ? V.econDay(now) : null;
    let war = 0; const wb = []; for (const p of P.values()) if (p.simWar) { war++; wb.push(p); }
    const guests = [];
    for (const p of P.values()) {
      if (p.isNpc) continue;
      let near = 0, nearSide = { 0: 0, 1: 0 }, nearDead = 0; for (const b of wb) { if (Math.hypot(b.x - p.x, b.y - p.y) < 800) { near++; nearSide[b._bside | 0] = (nearSide[b._bside | 0] || 0) + 1; if (b.hp != null && b.hp <= 0) nearDead++; } }
      guests.push({ name: p.name, x: Math.round(p.x), y: Math.round(p.y), hp: p.hp, member: p.member, inv: Object.assign({}, p.inventory || {}), tools: (p.toolItems || []).length, near, nearSide, nearDead, simWar: !!p.simWar, muster: !!p._muster });
    }
    const wv = {}; for (const v of vils) if (WATCH.includes(v.name)) { let wn = 0, wx = 0, wy = 0, wd = 0; for (const b of wb) if (b.simVillageId === v.dbId) { wn++; wx += b.x; wy += b.y; if (b.hp != null && b.hp <= 0) wd++; } wv[v.name] = { warN: wn, warDead: wd, warX: wn ? Math.round(wx / wn) : null, warY: wn ? Math.round(wy / wn) : null, pop: v.econ && v.econ.npcs ? v.econ.npcs.length : null, stor: sum(v.econ && v.econ.storage), food: v.econ && v.econ.storage ? +(['grain','rice','meat','fish','smoked_meat','dried_fish','fruit','vegetable','bread'].reduce((s, k) => s + (+v.econ.storage[k] || 0), 0)).toFixed(1) : null, ccx: v.ccx, ccy: v.ccy, dbId: v.dbId }; }
    w({ t: now, day, war, guests, wv });
  } catch (e) { w({ t: Date.now(), err: String(e && e.message) }); }
}, 5000).unref();
