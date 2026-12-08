'use strict';
// @harness-only  T1879 가벼운 관찰기(읽기만 · 값 무변): 마을마다 날마다 — 사람 · 죽음 누계(전체 · 굶음 · 늙음 · 전쟁 · 짐승) · 떠남 누계 · 주거 · 지은 침상 · 집 칸 ·
//   통나무 곳간 · 곳간 식량 일치(fe ÷ 사람) · 출생 문 dP · gated(`_dpDebug`) → T1879_OUT(jsonl · 날마다 한 줄 · 마디마다 이어 씀). 서버 존(zone.js) 아이에서만.
const fs = require('fs');
const OUT = process.env.T1879_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let V = null, E = null, dPrev = null, t0 = Date.now();
function snap(st, d) {
  const vil = new Map(); for (const x of (st.villages || [])) if (x.econ) vil.set(x.econ, x);
  const rows = {};
  for (const v of st.world.villages) {
    const N = (v.npcs || []).length, fe = E.totalFoodEquivalent(v), x = vil.get(v), dp = v._dpDebug || {};
    rows[v.name] = [N, v._deadTot | 0, v._fdDeadTot | 0, v._natDeadTot | 0, v._warDeadTot | 0, v._wildDeadTot | 0, v._emigTot | 0,
      v.housing != null ? +(+v.housing).toFixed(2) : null, v._mapBeds != null ? +v._mapBeds : null, x && x._houseCells ? x._houseCells.length : null,
      +((v.storage && v.storage.wood) || 0).toFixed(1), N ? +(fe / N).toFixed(2) : null, +(dp.dP || 0).toFixed(3), dp.gated ? 1 : 0];
  }
  const now = Date.now();
  fs.appendFileSync(OUT, JSON.stringify({ d, wall: now - t0, r: rows }) + '\n'); t0 = now;
}
const t = setInterval(() => {
  if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/);
  if (!V || !E || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world) return;
  const d = st.world.day | 0;
  if (dPrev == null) { dPrev = d; fs.appendFileSync(OUT, JSON.stringify({ cols: ['n', 'dead', 'fd', 'nat', 'war', 'wild', 'emig', 'housing', 'beds', 'cells', 'wood', 'feN', 'dP', 'gated'], seg0: d }) + '\n'); return; }
  if (d === dPrev) return; dPrev = d; try { snap(st, d); } catch (e) { fs.appendFileSync(OUT, JSON.stringify({ d, err: e.message }) + '\n'); }
}, 15);
t.unref && t.unref();
