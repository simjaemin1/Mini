'use strict';
// @harness-only T1880 관찰기(읽기만 · 값 무변) — t577 서버 존(zone.js) 아이에서만. 마을-날마다 econ 숲 장부 ↔ 청크 실제 나무 ↔ 벤 것을 한 줄에.
//  행 = [n, 곳간 통나무, 장부 S0, 장부 그루터기, 장부 어린나무, 둘레 큰 나무, 둘레 어린나무, 훑기 그루(_t1642Stand.d 길이), econ 그날 나무 산출(dailyProductionBuf.wood),
//        몫 일 나무(_t1642ShareOut), 나무꾼 수식(_woodOutLast), 몸 벤 그루(t325CutTreeAt · 가장 가까운 마을), 곳간 입구 woodToGranary 단, 숲 하루 양 t1710ForestDay, 굶어 죽음 누계, 땔감 덮임, 몫 일 L]
const fs = require('fs');
const OUT = process.env.OBS80_OUT;
if (!OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const find = (re) => { for (const k of Object.keys(require.cache)) if (re.test(k)) return require.cache[k].exports; return null; };
let V = null, E = null, dPrev = null, wrapped = false; const cutBy = {}, inBy = {}; let cutAll = 0, cutNoVil = 0;
function nearVil(st, cx, cy) { let b = null, bd = Infinity; for (const x of st.villages || []) { if (!x.econ) continue; const d = (x.ccx - cx) ** 2 + (x.ccy - cy) ** 2; if (d < bd) { bd = d; b = x; } } return b; }
function wrap(st) {
  if (wrapped) return; wrapped = true;
  const oc = st.deps.t325CutTreeAt; if (typeof oc === 'function') st.deps.t325CutTreeAt = function (cx, cy) { const r = oc.apply(this, arguments); if (r) { cutAll++; const v = nearVil(st, cx, cy); if (v) cutBy[v.econ.name] = (cutBy[v.econ.name] || 0) + 1; else cutNoVil++; } return r; };
  const ow = E.woodToGranary; if (typeof ow === 'function') E.woodToGranary = function (v, u) { const g = ow.apply(this, arguments); if (v && v.name && g > 0) inBy[v.name] = (inBy[v.name] || 0) + g; return g; };
  fs.appendFileSync(OUT, JSON.stringify({ wrap: { cut: typeof oc, w2g: typeof ow }, k: (() => { try { return find(/[\\/]server[\\/]chunk\.js$/).REGROW.REGROW_K(); } catch (e) { return String(e.message).slice(0, 80); } })() }) + '\n');
}
function snap(st, d) {
  const rows = {};
  for (const x of st.villages || []) {
    const v = x.econ; if (!v) continue;
    let mat = 0, sap = 0;
    try { const xy = V._t398Cells(x).xy; for (let i = 0; i < xy.length; i += 2) { if (xy[i] < 0 || xy[i + 1] < 0) continue; const a = st.deps.t325TreesAtCell(xy[i], xy[i + 1]); if (a) for (const r of a) { if (r.type === 'sapling') sap++; else mat++; } } } catch (e) { mat = sap = null; }
    const L = v._t1672, S = v._t1642Stand, b = v.dailyProductionBuf || {};
    let fd = null; try { fd = E.t1710ForestDay ? E.t1710ForestDay(v) : null; } catch (e) {}
    const f = (z, k) => z == null ? null : +(+z).toFixed(k == null ? 2 : k);
    rows[v.name] = [(v.npcs || []).length, f((v.storage && v.storage.wood) || 0), L ? L.S0 : null, L ? f(L.stump) : null, L ? f(L.sap) : null, mat, sap, S && S.d ? S.d.length : null,
      f(b.wood || 0), f(v._t1642ShareOut || 0), f(v._woodOutLast || 0), cutBy[v.name] || 0, f(inBy[v.name] || 0), f(fd), v._fdDeadTot | 0, f(v._fuelCov, 3), f(v._t1642L || 0, 3)];
  }
  fs.appendFileSync(OUT, JSON.stringify({ d, cutAll, cutNoVil, r: rows }) + '\n');
  for (const k in cutBy) delete cutBy[k]; for (const k in inBy) delete inBy[k]; cutAll = 0; cutNoVil = 0;
}
const t = setInterval(() => {
  if (!V) V = find(/[\\/]server[\\/]villages\.js$/); if (!E) E = find(/[\\/]sim[\\/]economy-sim\.js$/);
  if (!V || !E || !V.__t1551) return; const st = V.__t1551.st(); if (!st || !st.ready || !st.world || !st.deps) return;
  wrap(st);
  const d = st.world.day | 0;
  if (dPrev == null) { dPrev = d; fs.appendFileSync(OUT, JSON.stringify({ cols: ['n', 'wood', 'S0', 'stump', 'sap', 'ringMat', 'ringSap', 'scan', 'prodWood', 'shareOut', 'woodOutLast', 'bodyCut', 'granIn', 'forestDay', 'fd', 'fuelCov', 'L'], d0: d }) + '\n'); return; }
  if (d === dPrev) return; try { snap(st, dPrev); } catch (e) { fs.appendFileSync(OUT, JSON.stringify({ d, err: e.message }) + '\n'); } dPrev = d;
}, 15);
t.unref && t.unref();
