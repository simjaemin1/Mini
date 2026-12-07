'use strict';
// T1862 관찰기(T1860 + feN · slack · built · cells · 훅 t1862-slack-hook 의 기록을 읽고 날마다 비움)(읽기만 · 값 무변): 마을마다 날마다 사람 장부 — 사람 수 · 죽음 누계(까닭별) · 떠남 누계 · 새로 본 사람(출생 꼴) · 다른 마을에서 온 사람(들어옴) ·
//   사라진 사람 · 출생 문(_dpDebug) · 위험 기억 · 행복 · 곳간 식량 · 전사 · 상인 · 그 마을에서 떠나 있는 캐러밴 → T1855_OUT(jsonl · 날마다 한 줄)
//   사람 알아보기는 바깥 WeakMap(npc 객체 → 마지막에 본 마을 이름) — 객체에 칸을 안 단다.
const fs = require('fs');
const OUT = process.env.T1855_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let V = null, W = null, dPrev = null;
const seen = new WeakMap();   // npc → 마을 이름
let prevSets = new Map();     // 마을 이름 → Set(npc) (어제)
const FOOD = ['food', 'fish', 'meat', 'cooked_food', 'grain', 'wheat', 'rice', 'barley'];
const __R = globalThis.__t1862 || null;
let __E = null, __vil = null;
function __feN(v) { try { if (!__E) __E = find(/[\\/]sim[\\/]economy-sim\.js$/); const f = __E && __E.__t1862TFE; const n = (v.npcs || []).length; return f && n ? +(f(v) / n).toFixed(2) : null; } catch (e) { return null; } }
function __cells(v) { const vil = __vil && __vil.get(v); return vil && vil._houseCells ? vil._houseCells.length : null; }
function snap(d) {
  try { const st = V.__t1551.st(); __vil = new Map(); for (const x of (st.villages || [])) if (x.econ) __vil.set(x.econ, x); } catch (e) {}
  const rows = {}; const cur = new Map(); const nowWhere = new Map();
  for (const v of W.villages) { const s = new Set(v.npcs || []); cur.set(v.name, s); for (const p of s) nowWhere.set(p, v.name); }
  const carOut = {}; for (const c of (W.caravans || [])) if (c.from && !c._done) carOut[c.from.name] = (carOut[c.from.name] || 0) + 1;
  for (const v of W.villages) {
    const s = cur.get(v.name), prev = prevSets.get(v.name) || new Set();
    let born = 0, inn = 0, gone = 0, goneTo = 0;
    for (const p of s) { if (prev.has(p)) continue; const w = seen.get(p); if (w == null) born++; else if (w !== v.name) inn++; else inn++; }
    for (const p of prev) if (!s.has(p)) { gone++; if (nowWhere.has(p)) goneTo++; }
    const St = v.storage || {}; let fe = 0; for (const k of FOOD) fe += +St[k] || 0;
    const ts = v.tradeStats || {}, dp = v._dpDebug || {}, cn = v.counts || {};
    rows[v.name] = [s.size, v._deadTot | 0, v._fdDeadTot | 0, v._natDeadTot | 0, v._warDeadTot | 0, v._wildDeadTot | 0, v._capOutTot | 0, ts.tradersKilled | 0, v._emigTot | 0,
      born, inn, gone, goneTo, +(dp.dP || 0).toFixed(3), dp.gated ? 1 : 0, +(dp.hunger || 0).toFixed(3), +(dp.happy || 0).toFixed(3), +(dp.K || 0).toFixed(0),
      +((v._banditRisk || 0)).toFixed(4), +((v.lastStats && v.lastStats.happiness) || 0).toFixed(3), Math.round(fe), cn.warrior | 0, cn.merchant | 0, carOut[v.name] | 0, ts.caravansRaided | 0, v.housing != null ? +(+v.housing).toFixed(1) : null, v._mapBeds != null ? +v._mapBeds : null, +Math.min(v.housing != null ? v.housing : Infinity, v._mapBeds != null ? v._mapBeds : Infinity).toFixed(1), v._t958Plan != null ? +(+v._t958Plan).toFixed(1) : null, __feN(v), __R ? (__R.s.has(v) ? +__R.s.get(v).toFixed(4) : null) : null, __R ? (__R.b.has(v) ? +__R.b.get(v).toFixed(4) : 0) : null, __cells(v)];
  }
  for (const [p, w] of nowWhere) seen.set(p, w);
  prevSets = cur;
  if (__R) { __R.s = new WeakMap(); __R.b = new WeakMap(); }
  fs.appendFileSync(OUT, JSON.stringify({ d, r: rows }) + '\n');
}
const t = setInterval(() => {
  if (!V) V = find(/[\\/]server[\\/]villages\.js$/);
  if (!V || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  W = st.world; const d = W.day | 0;
  if (dPrev == null) { dPrev = d; fs.appendFileSync(OUT, JSON.stringify({ cols: ['n', 'dead', 'fd', 'nat', 'war', 'wild', 'cap', 'tk', 'emig', 'born', 'in', 'gone', 'goneTo', 'dP', 'gated', 'hunger', 'happyT', 'K', 'risk', 'hap', 'food', 'warrior', 'merchant', 'carOut', 'raided', 'housing', 'beds', 'hcap', 'plan', 'feN', 'slack', 'built', 'cells'] }) + '\n'); snap(d); return; }
  if (d === dPrev) return; dPrev = d; snap(d);
}, 15);
t.unref && t.unref();
