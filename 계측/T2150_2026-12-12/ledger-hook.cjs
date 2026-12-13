// T2150 — 마을 하나의 식량 장부 관찰기(값 무변 · 읽기만). NODE_OPTIONS --require 로 서버 기준선 존 아이에.
//   env T2150_VIL=<마을 이름> · T2150_OUT=<머리>. 그 마을 econ 곳간(`vil.econ.storage`)을 Proxy 로 감싸 식량 품목(`storageFoodPer` > 0)의
//   쓰기마다 Δ × 식량 환산을 "부른 함수 이름"별로 날마다 더한다(쓰기 Δ 합 = 곳간 변화 · 감싸기 밖 쓰기는 '안 잡힘' 칸 = 스냅 차 − Δ 합).
//   날마다 모든 마을 [사람 · 식량 환산]과 그 마을 직업 수(`v.counts`) · 옷 · 땔감 · 교역 장부(`world.tradeLog`) 가운데 그 마을이 낀 새 줄.
'use strict';
if (!require('worker_threads').isMainThread) return;
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.T2150_OUT, VN = process.env.T2150_VIL; if (!OUT || !VN) return;
let V = null, ES = null, last = -1, wrapped = null, fe0 = null, tlSeen = 0, raw = null;
const D = {}, TL = [], R = { err: null, wraps: 0 };
let cur = {};
const r2 = (x) => Math.round((+x || 0) * 1000) / 1000;
function who() {
  const s = String(new Error().stack || '').split('\n').slice(3, 9);
  const out = [];
  for (const l of s) { const m = /at (?:Object\.|Proxy\.|Module\.)?([^\s(]+)/.exec(l.trim()); if (m && !/^set$|^Reflect|ledger-hook/.test(m[1])) out.push(m[1]); if (out.length >= 2) break; }
  return out.join('<');
}
function wrap(v) {
  if (v.storage && v.storage.__t2150) return;
  raw = v.storage; const tgt = raw;
  v.storage = new Proxy(tgt, { set(o, k, val) {
    try { if (typeof k === 'string' && ES) { const f = ES.storageFoodPer(v, k); if (f > 0) { const d = ((+val || 0) - (+o[k] || 0)) * f; if (d) { const w = who() + '|' + k; cur[w] = (cur[w] || 0) + d; } } } } catch (e) { R.err = 'set ' + e.message; }
    o[k] = val; return true; },
    deleteProperty(o, k) { try { if (typeof k === 'string' && ES) { const f = ES.storageFoodPer(v, k); if (f > 0 && o[k]) { const w = 'delete<' + who(); cur[w] = (cur[w] || 0) - (+o[k] || 0) * f; } } } catch (e) {} delete o[k]; return true; },
    get(o, k) { if (k === '__t2150') return true; return o[k]; } });
  wrapped = v; R.wraps++;
}
function step() {
  try {
    if (!V) { const k = path.join(ROOT, 'server', 'villages.js'); if (require.cache[k]) V = require.cache[k].exports; }
    if (!ES) { const k = path.join(ROOT, 'sim', 'economy-sim.js'); if (require.cache[k]) ES = require.cache[k].exports; }
    if (!V || !V.__t1551 || !ES) return;
    const st = V.__t1551.st(); if (!st || !st.byDbId) return;
    let tv = null; for (const vil of st.byDbId.values()) if (vil.name === VN && vil.econ) tv = vil.econ;
    if (tv && !(tv.storage && tv.storage.__t2150)) wrap(tv);
    const ed = V.econDay ? V.econDay() : null; if (ed == null || ed === last) return;
    const all = {};
    for (const vil of st.byDbId.values()) { const v = vil.econ; if (!v) continue; all[vil.name] = [v.npcs ? v.npcs.length : 0, r2(ES.totalFoodEquivalent(v))]; }
    const fe = tv ? ES.storageFoodEquivalent(tv, tv.storage, false) : null;
    const sum = Object.values(cur).reduce((s, x) => s + x, 0);
    const row = { all, fe: r2(fe), dFe: fe0 == null ? null : r2(fe - fe0), sumD: r2(sum), flows: Object.fromEntries(Object.entries(cur).map(([k, x]) => [k, r2(x)])) };
    if (tv) { const s = tv.storage; row.jobs = Object.assign({}, tv.counts || {}); row.clothes = r2(s.clothes); row.wood = r2(s.firewood); row.wood2 = r2(s.wood); row.N = tv.npcs ? tv.npcs.length : 0; row.fd = tv._fdDeadTot || 0; row.eaten = tv._foodEaten ? r2(Object.entries(tv._foodEaten).reduce((a, [r, q]) => a + (q || 0) * (ES.storageFoodPer(tv, r) || 0), 0)) : null; row.land = tv.land ? r2(tv.land.size) : null; row.crisis = tv._crisis || tv.crisis || null; }
    // 교역 장부 새 줄(그 마을이 낀 것만)
    const W = st.world; if (W && Array.isArray(W.tradeLog)) { const n = W.tradeLog.length; if (n < tlSeen) tlSeen = 0; for (let i = tlSeen; i < n; i++) { const e = W.tradeLog[i]; const j = JSON.stringify(e); if (j.includes('"' + VN + '"')) TL.push(Object.assign({ _d: ed }, e)); } tlSeen = n; }
    D[ed] = row; last = ed; fe0 = fe; cur = {};
    if (ed % 20 === 0) dump();
  } catch (e) { R.err = String(e && e.stack).slice(0, 300); }
}
function dump() { try { fs.writeFileSync(OUT + '.' + process.pid + '.json', JSON.stringify({ vil: VN, R, days: D, tl: TL })); } catch (e) {} }
setInterval(step, 100).unref(); process.on('exit', dump);
