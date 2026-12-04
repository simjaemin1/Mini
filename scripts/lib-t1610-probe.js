'use strict';
// (@regress 없음 — 러너 밖 · T1610 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1610-probe.js — 어장 재생 한 번 · 일괄 깎기 판의 마을별 날마다 재기(T1610 · T1596/T1581 탐침을 늘렸다) ===
//   쓰는 법: T1610_PROBE=<폴더> T1610_ARM=<팔> NODE_OPTIONS="--require scripts/lib-t1581-probe.js --require scripts/lib-t1610-probe.js …" node scripts/server-baseline-check.js --make … --vclock
//   ★T1581 탐침 **뒤**에 건다(그 탐침이 부른 `global.__T1581P` 의 state · F 를 같이 쓴다 · villages.js 에는 이 탐침 스니펫도 따로 붙는다).
//   → <폴더>/p10-<팔>-<시드>.json  { meta, days:[ 날별 합 ], pv:{ 마을id: { name, pop[], fish[](누계 · econ 단위), starve[](누계), fd[](누계) } }, vs:{ 마을id: { name, nSites, mean[], min[] } }, t1610, diffuse }
//   물 칸 재기: 일터(어부 몸이 서 본 일터) 원판(반경 DRAW_R)에서 **물 칸만** — 제품이 세는 원판과 같은 분모. 칸 값 = `rec` 이 지금 낼 값(칸의 s 를 칸의 t 부터 지금까지 재생 · 읽기만 · 쓰기 0).
//   끔 팔도 같은 자로 재므로(T1596 은 끔 팔의 U 에 뭍 칸이 섞였다) 팔끼리 같은 분모다.
//   ⚠env `T1610_PROBE` 가 없거나 아이 존(`T577_SEED` · argv[1] = server/zone.js)이 아니면 아무것도 안 건다.
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1610_PROBE && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1610_PROBE, ARM = process.env.T1610_ARM || 'x', SEED = process.env.T577_SEED;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(DIR, `p10-${ARM}-${SEED}.json`);
const Module = require('module');
const SNIP_V = `\n;(function(){ var H = global.__T1610P; if (!H) return; try { H.V = module.exports; H.vstate = state; H.vhit = (H.vhit||0)+1;
  var lt = module.exports.npcLifeTick;
  if (lt) module.exports.npcLifeTick = function(npc, now){ var r = lt.apply(this, arguments); try { H.life(npc); } catch (e) { H.err(e); } return r; };
  var ns = noteStarved; noteStarved = function(vil){ try { H.starve(vil); } catch (e) { H.err(e); } return ns.apply(this, arguments); };
} catch (e) { H.err(e); } })();\n`;
const rec = { err: null };
const H = global.__T1610P = { V: null, vstate: null, err: (e) => { rec.err = rec.err || String(e && e.stack || e).slice(0, 400); } };
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string' && filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + SNIP_V;
  return _compile.apply(this, arguments);
};
const E = require(path.join(ROOT, 'sim', 'economy-sim'));
const SZ = 32;
const meta = { seed: +SEED, arm: ARM };
const diff = { calls: 0, ms: 0, saved: 0 };
const bodySites = new Map();   // 마을 id → Map(칸 키 → {cx,cy})
const starve = new Map();      // 마을 id → 누계
H.life = (npc) => {
  if (npc.simJob !== 'fisher') return; const ws = npc._workSite; if (!ws || ws.x == null) return;
  let m = bodySites.get(npc.simVillageId); if (!m) bodySites.set(npc.simVillageId, m = new Map());
  const k = Math.floor(ws.x / SZ) + ',' + Math.floor(ws.y / SZ); if (!m.has(k)) m.set(k, { cx: Math.floor(ws.x / SZ), cy: Math.floor(ws.y / SZ) });
};
H.starve = (vil) => { if (vil && vil.dbId != null) starve.set(vil.dbId, (starve.get(vil.dbId) || 0) + 1); };
const WC = new Map();
function isWater(cx, cy) {
  const k = cx + ',' + cy; let w = WC.get(k); if (w !== undefined) return w;
  try { const f = H.vstate && H.vstate.deps && H.vstate.deps.isWaterTileLocal; w = f ? (f(cx * SZ + SZ / 2, cy * SZ + SZ / 2) ? 1 : 0) : -1; } catch (e) { w = -1; }
  if (WC.size > 400000) WC.clear(); WC.set(k, w); return w;
}
// 일터 하나의 원판 물 칸 키들
function discWater(F, cx, cy) {
  const R = F.CFG.DRAW_R, out = [];
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R) { if (isWater(cx + dx, cy + dy) === 1) out.push((cx + dx) + '_' + (cy + dy)); }
  return out;
}
const pv = {}, vs = {}, days = [];
const VU = new Map();   // 마을 id → { disc: Map(일터 키 → 키들), nsites }
const dif0 = { moved: 0, regen: 0, newRecs: 0 };
let last = -1, F = null;
function lazyS(r, K, now, regen, dayMs) { const d = (now - r.t) / dayMs; return d > 0 ? regen(r.s, d, K) : r.s; }
function finalize(day) {
  const F1 = (global.__T1581P && global.__T1581P.F) || null, st = H.vstate; if (!F1 || !st || !st.byDbId) return; F = F1;
  const K = F.CFG.CELL_K, cells = F.fishCells, regen = (global.__T1581P && global.__T1581P.regen0) || F.regen, now = Date.now(), dayMs = F.DAY_MS;
  let size = cells.size, tot = { zero: 0, nW: 0, sum: 0 };
  for (const [vid, vil] of st.byDbId) {
    const e = vil.econ; if (!e) continue;
    const P = pv[vid] || (pv[vid] = { name: vil.name || String(vid), pop: [], fish: [], starve: [], fd: [] });
    const bf = vil._t1202Batch ? (vil._t1202Batch.fish || 0) : 0, dv = vil._t312Deliv || 0;
    P.pop[day] = (e.npcs ? e.npcs.length : 0); P.fish[day] = +(bf + dv).toFixed(4); P.starve[day] = starve.get(vil.dbId) || 0; P.fd[day] = e._fdDeadTot || 0;
    const sites = bodySites.get(vid); if (!sites || !sites.size) continue;
    let u = VU.get(vid); if (!u) VU.set(vid, u = { disc: new Map(), ks: null, nsites: 0 });
    if (u.nsites !== sites.size) { for (const [k, q] of sites) if (!u.disc.has(k)) u.disc.set(k, discWater(F, q.cx, q.cy)); u.nsites = sites.size; const set = new Set(); for (const ks of u.disc.values()) for (const kk of ks) set.add(kk); u.ks = [...set]; }
    // 칸 값은 지금 낼 값 — 칸 기록이 없으면 만땅
    const val = (k) => { const r = cells.get(k); return r ? lazyS(r, K, now, regen, dayMs) : K; };
    let s = 0, z = 0, fl = 0; for (const k of u.ks) { const v = val(k); s += v; if (v <= 1e-9) z++; else if (v >= K - 1e-4) fl++; }
    let mn = Infinity, sm = 0, ns = 0; for (const ks of u.disc.values()) { if (!ks.length) continue; let t = 0; for (const k of ks) t += val(k); const m = t / ks.length / K; sm += m; ns++; if (m < mn) mn = m; }
    const V = vs[vid] || (vs[vid] = { name: vil.name || String(vid), nSites: 0, nW: 0, mean: [], min: [], siteMean: [], zero: [], full: [] });
    V.nSites = u.disc.size; V.nW = u.ks.length;
    V.mean[day] = u.ks.length ? +(s / u.ks.length / K).toFixed(4) : null; V.min[day] = ns ? +(mn === Infinity ? 1 : mn).toFixed(4) : null; V.siteMean[day] = ns ? +(sm / ns).toFixed(4) : null; V.zero[day] = z; V.full[day] = fl;
    tot.zero += z; tot.nW += u.ks.length; tot.sum += s / K;
  }
  let def = 0; for (const [, r] of cells) def += Math.max(0, K - r.s);
  days.push({ day, size, deficit: +def.toFixed(4), uZero: tot.zero, uW: tot.nW, uRatio: tot.nW ? +(tot.sum / tot.nW).toFixed(4) : null, t1610: H.V && H.V.t1610Stat ? H.V.t1610Stat() : null });
}
function wrapDiffuse() {
  const Fm = (global.__T1581P && global.__T1581P.F); if (!Fm || Fm.__t1610w) return; Fm.__t1610w = true;
  const _df = Fm.diffuse;
  Fm.diffuse = function () { const c0 = process.cpuUsage(); let r; try { r = _df.apply(this, arguments); } finally { const c1 = process.cpuUsage(c0); diff.ms += (c1.user + c1.system) / 1000; diff.calls++; } if (r && r.saved) diff.saved += r.saved; return r; };
}
function save() {
  try { const Fm = global.__T1581P && global.__T1581P.F; if (Fm) { meta.t1596 = Object.assign({ on: !!Fm.T1596_FISH_DAY }, Fm.t1596Stat); meta.t1610f = Object.assign({ once: !!Fm.T1610_FISH_ONCE, rFish: !!Fm.T1610_FISH_R }, Fm.t1610Stat); meta.fishR = Fm.fishR ? Fm.fishR() : null; meta.dayMs = Fm.DAY_MS; } } catch (e) {}
  rec.dbg = { vhit: H.vhit || 0, hasState: !!H.vstate, bodyVillages: bodySites.size };
  try { fs.writeFileSync(OUT, JSON.stringify({ meta, err: rec.err, dbg: rec.dbg, diffuse: diff, t1610: H.V && H.V.t1610Stat ? H.V.t1610Stat() : null, pv, vs, days })); } catch (e) {}
}
const _t = E.tickVillage;
E.tickVillage = function (v, day) {
  if (day !== last) {
    if (last > 0) { try { finalize(last); } catch (e) { H.err(e); } if (last % 20 === 0) save(); }
    last = day; try { wrapDiffuse(); } catch (e) { H.err(e); }
  }
  return _t.apply(this, arguments);
};
process.on('exit', () => { try { if (last > 0) finalize(last); } catch (e) { H.err(e); } save(); });
