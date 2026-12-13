// T2231 — 교전 가름 관찰기 + (선택) 한 교전만 T1561 켬. NODE_OPTIONS --require(맨 앞). 값 무변(T2231_ON 미설정이면 기록만).
//   T2231_OUT=<접두>  · T2231_ON=<war id,...>(그 전쟁의 교전만 시야 규칙 켬 — 나머지는 끔 그대로)
'use strict';
if (!require('worker_threads').isMainThread) return;
const OUT = process.env.T2231_OUT; if (!OUT) return;
const fs = require('fs'), path = require('path'), Module = require('module');
const put = (o) => { try { fs.appendFileSync(OUT + '.' + process.pid + '.jsonl', JSON.stringify(o) + '\n'); } catch (_) { } };
const ON = new Set(String(process.env.T2231_ON || '').split(',').filter(Boolean).map(Number));
const hit = {};
const one = (src, from, to, file) => { const n = src.split(from).length - 1; hit[path.basename(file) + ':' + from.slice(0, 30)] = n; return n === 1 ? src.replace(from, to) : src; };
const comp = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  const b = path.basename(file);
  if (b === 'war-live.js' && /server/.test(file)) {
    src = one(src, 'T1561_FORM_WAIT ? ctx.world : null', '((T1561_FORM_WAIT || (globalThis.__t2231On && f.w && globalThis.__t2231On.has(f.w.id))) ? ctx.world : null)', file);
    src = one(src, 'u.ctl = false; guards.push(u);', 'u.ctl = false; guards.push(u); if (globalThis.__t2231R) globalThis.__t2231R(f, u);', file);
    src = one(src, '  function stepFight(f) {', '  function stepFight(f) { const __ev = __t2231Step0(f); if (globalThis.__t2231S) globalThis.__t2231S(f, __ev); return __ev; }\n  function __t2231Step0(f) {', file);
  }
  if (b === 'battle-core.js' && /sim/.test(file)) {
    src = one(src, 'function hurt(ctx,target,dmg,fromX,fromY,kind,shBrk,blk){', 'function hurt(ctx,target,dmg,fromX,fromY,kind,shBrk,blk){ const __h0=target.hp; const __r=__t2231Hurt0(ctx,target,dmg,fromX,fromY,kind,shBrk,blk); if(__h0>0&&target.hp<=0&&globalThis.__t2231K)globalThis.__t2231K(ctx,target,kind); return __r; }\nfunction __t2231Hurt0(ctx,target,dmg,fromX,fromY,kind,shBrk,blk){', file);
  }
  if (b === 'villages.js' && /server/.test(file)) {
    src = one(src, 'function _warEndFight(body, why, winner) {', 'function _warEndFight(body, why, winner) { if (globalThis.__t2231E) globalThis.__t2231E(body, why, winner, state);', file);
    src = one(src, "function _warSnapGate(kind, f, detail) {", "function _warSnapGate(kind, f, detail) { if (globalThis.__t2231G) globalThis.__t2231G(kind, f);", file);
  }
  return comp.call(this, src, file);
};
globalThis.__t2231On = ON;
const F = new Map();   // war id → 교전 기록
const rec = (f) => { const id = f.w ? f.w.id : -1; let r = F.get(id); if (!r) { r = { id, atk: f.w && f.w.atk && f.w.atk.name, def: f.w && f.w.def && f.w.def.name, on: ON.has(id), t0: f.t, n0: null, contactT: null, kill: {}, fw: { A: 0, B: 0 }, outA: 0, outB: 0, outMaxA: 0, outMaxB: 0, ticks: 0, routT: null }; F.set(id, r); } return r; };
globalThis.__t2231S = (f, ev) => { const r = rec(f); r.ticks++; r.t = f.t;
  if (r.n0 == null) { let a = 0, b = 0, ar = { A: {}, B: {} }; for (const u of f.ctx.units) { if (u.hp <= 0) continue; if (u.side === 'A') a++; else b++; ar[u.side][u.type] = (ar[u.side][u.type] || 0) + 1; } r.n0 = [a, b]; r.comp = ar; }
  if (ev && ev.contact && r.contactT == null) r.contactT = f.t;
  if (ev && ev.rout && r.routT == null) { r.routT = f.t; r.rout = ev.rout; }
  if (f.state !== 'engaged' && !f.engagedOnce) { let oa = 0, ob = 0; for (const u of f.ctx.units) if (u.hp > 0 && !u.ctl) { if (u.side === 'A') oa++; else ob++; } r.outA += oa; r.outB += ob; if (oa > r.outMaxA) r.outMaxA = oa; if (ob > r.outMaxB) r.outMaxB = ob; }
  f.ctx.__t2231 = r; };
globalThis.__t2231R = (f, u) => { const r = rec(f); const k = 'rel' + u.side; r[k] = (r[k] || 0) + 1; const s = r['relU' + u.side] || (r['relU' + u.side] = new Set()); s.add(u.agent != null ? u.agent : u.id); if (!r.engT && f.engagedOnce) r.engT = f.t; if (!f.engagedOnce) r[k + 'Pre'] = (r[k + 'Pre'] || 0) + 1; };
globalThis.__t2231K = (ctx, target, kind) => { const r = ctx.__t2231; if (!r) return; const k = target.side + ':' + (kind || '?'); r.kill[k] = (r.kill[k] || 0) + 1; };
globalThis.__t2231G = (kind, f) => { if (kind !== 'form-wait' || !f) return; const r = rec(f); const s = f.adv && f.adv.side; if (s) r.fw[s]++; };
globalThis.__t2231E = (body, why, winner, state) => { const f = body.fight; const w = body.w || {}; const r = f ? rec(f) : { id: w.id };
  let a = 0, b = 0; if (f) for (const u of f.ctx.units) if (u.hp > 0) { if (u.side === 'A') a++; else b++; }
  const day = state && state.world ? state.world.day : null;
  put(Object.assign({ k: 'end', day, why, winner, alive: [a, b], op: w.op, force: w.force }, r, { relUA: r.relUA ? r.relUA.size : 0, relUB: r.relUB ? r.relUB.size : 0 })); };
let V = null, lastLog = 0, lastDay = null, ROOT = process.env.T2231_ROOT;
function step() { try {
  if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) { V = require.cache[k].exports; put({ k: 'hook', hit }); } }
  if (!V || !V.__t740) return; const st = V.__t740(); if (!st || !st.world || !st.war) return;
  const day = st.world.day | 0;
  if (day !== lastDay) { lastDay = day; const s = st.war.stats(); const L = s.log || [];
    const tot = s.battle + '|' + s.atkWin + '|' + s.defWin + '|' + s.cas + '|' + (s.weaponLoot || 0) + '|' + (s.loot || 0);
    put({ k: 'day', day, tot, log: L.slice(Math.max(0, L.length - 40)) }); }
} catch (e) { put({ k: 'err', m: String(e && e.stack).slice(0, 300) }); } }
setInterval(step, 50).unref();
process.on('exit', () => { try { const st = V && V.__t740 && V.__t740(); const s = st && st.war && st.war.stats(); put({ k: 'exit', day: lastDay, stats: s ? Object.assign({}, s, { log: (s.log || []).slice(-200) }) : null }); } catch (_) { } });
