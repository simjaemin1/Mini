'use strict';
// (@regress 없음 — 러너 밖 · T1581 탐침 · 제품 무변 · 읽기만)
// === scripts/lib-t1581-probe.js — 어장 재고 흐름(누가 빼고 · 무엇이 채우나) 날마다 재기(T1581) ===
//   쓰는 법: T1581_PROBE=<폴더> T1581_ARM=<팔> NODE_OPTIONS="--require scripts/lib-t1581-probe.js" node scripts/server-baseline-check.js --make … --vclock
//   → <폴더>/flow-<팔>-<시드>.json  { meta, days:[ 날별 … ] }  (20날마다 + exit)
//   ⚠env `T1581_PROBE` 가 없거나 아이 존(`T577_SEED` · argv[1] = server/zone.js)이 아니면 아무것도 안 건다.
//   ★방식: fishing.js 끝에 스니펫을 붙여 모듈 안 바인딩(`drawStock` `regen` `drawBucketFish` `deficitBy`)을 다시 묶고 exports 도 바꾼다(내부 호출도 잡힌다).
//     drawStock = 실제 뺀 양을 부른 쪽 꼬리표(스택)로 · regen = 부른 길(diffuse ⓑ / deficitBy 안 게으른 / 그 밖 게으른)로 · diffuse = 호출 수 · dt 합 · moved · 새 기록 중 뭍.
//   마을 귀속 = (cx,cy) 에 가장 가까운 마을 중심. 일터 합집합 U = 어부 몸이 서 본 일터(`npc._workSite`)마다 반경 DRAW_R 원판 · 날마다 U 는 "지난 경계에 정한 것"으로 잰다(자라기만 한다).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1581_PROBE && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1581_PROBE, ARM = process.env.T1581_ARM || 'x', SEED = process.env.T577_SEED;
const ROOT = path.resolve(path.dirname(A1), '..');
const OUT = path.join(DIR, `flow-${ARM}-${SEED}.json`);
const Module = require('module');
const SNIP_V = `\n;(function(){ var H = global.__T1581P; if (!H) return; try { H.state = state; H.vhit = (H.vhit||0)+1;
  var lt = module.exports.npcLifeTick;
  if (lt) module.exports.npcLifeTick = function(npc, now){ var r = lt.apply(this, arguments); try { H.life(npc); } catch (e) { H.err(e); } return r; };
} catch (e) { H.err(e); } })();\n`;
const SNIP_F = `\n;(function(){ var H = global.__T1581P; if (!H) return; try { H.F = module.exports; H.fhit = (H.fhit||0)+1;
  var _rec = rec; rec = function(key, now){ var r = _rec.apply(this, arguments); if (H.log) H.log.push(key, r.s); return r; }; module.exports.rec = rec;
  var _ds = drawStock; drawStock = function(cx, cy, stock, now, onSave){ var n0 = fishCells.size, r, lg; H.log = []; try { r = _ds.apply(this, arguments); } finally { lg = H.log; H.log = null; } try { H.draw(cx, cy, stock, r, fishCells.size - n0, lg); } catch (e) { H.err(e); } return r; };
  module.exports.drawStock = drawStock;
  var _rg = regen; H.regen0 = _rg; regen = function(s0, days, K){ var r = _rg.apply(this, arguments); try { H.regen(s0, r); } catch (e) { H.err(e); } return r; };
  module.exports.regen = regen;
  var _db = drawBucketFish; drawBucketFish = function(){ try { H.bucket(); } catch (e) {} return _db.apply(this, arguments); };
  module.exports.drawBucketFish = drawBucketFish;
  var _dfb = deficitBy; deficitBy = function(){ var m = H.mode; H.mode = 'defb'; try { return _dfb.apply(this, arguments); } finally { H.mode = m; } };
  module.exports.deficitBy = deficitBy;
  var _df = module.exports.diffuse; module.exports.diffuse = function(dt, onSave){ var r; H.dIn(dt); try { r = _df.apply(this, arguments); } finally { try { H.dOut(dt, r); } catch (e) { H.err(e); } } return r; };
} catch (e) { H.err(e); } })();\n`;
const rec = { err: null };
const H = global.__T1581P = { state: null, F: null, regen0: null, mode: 'lazy', err: (e) => { rec.err = rec.err || String(e && e.stack || e).slice(0, 400); } };
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (filename === path.join(ROOT, 'server', 'villages.js')) arguments[0] = content + SNIP_V;
    else if (filename === path.join(ROOT, 'server', 'fishing.js')) arguments[0] = content + SNIP_F;
  }
  return _compile.apply(this, arguments);
};
const E = require(path.join(ROOT, 'sim', 'economy-sim'));

const TAGS = ['body', 'batch', 'player', 'other'];
const mk = () => ({ draw: { body: 0, batch: 0, player: 0, other: 0 }, drawN: { body: 0, batch: 0, player: 0, other: 0 },
  regen: { diff: 0, defb: 0, lazy: 0 }, regenN: { diff: 0, defb: 0, lazy: 0 },
  diff: { calls: 0, dt: 0, moved: 0, regen: 0, newRecs: 0, newLand: 0, newUnk: 0 }, created: 0, pruned: 0, bucket: 0, vd: {}, bodyLand: 0, bodyWater: 0, bodyUnk: 0 });   // ★[T1596] bodyLand/Water/Unk = 몸이 깎은 양 중 뭍/물 칸 몫
let cur = mk();
const meta = { seed: +SEED, arm: ARM, otherSamples: [], otherSeen: 0, cnt: { draw: 0, regen: 0, diffuse: 0, bucket: 0 }, landSamples: [], waterFn: null };
const SZ = 32;
const WC = new Map();   // ★[T1596] 칸 키 → 물 판정(1 물 · 0 뭍 · -1 못 잼)
let prevPost = null, createdSince = 0;
let VIL = null, VILN = -1; const NEAR = new Map();
function vils() {
  const st = H.state; if (!st || !st.byDbId) return [];
  if (!VIL || VILN !== st.byDbId.size) { VIL = []; for (const [id, v] of st.byDbId) if (v && v.ccx != null) VIL.push({ id, x: v.ccx, y: v.ccy }); VILN = st.byDbId.size; NEAR.clear(); }
  return VIL;
}
function nearest(cx, cy) {
  const k = cx + ',' + cy; let r = NEAR.get(k); if (r !== undefined) return r;
  let b = null, bd = Infinity; for (const v of vils()) { const d = (v.x - cx) ** 2 + (v.y - cy) ** 2; if (d < bd) { bd = d; b = v.id; } }
  if (NEAR.size > 50000) NEAR.clear(); NEAR.set(k, b); return b;
}
const VS = new Map();      // 마을 id → { U: Map(칸 키 → 지난 경계 s) }
function tagOf(stack) {
  if (/npcFishDraw/.test(stack)) return 'batch';
  if (/t312DrawFishAt|_t312Catch/.test(stack)) return 'body';
  if (/_fishLand/.test(stack)) return 'player';
  return 'other';
}
H.draw = (cx, cy, stock, took, created, lg) => {
  meta.cnt.draw++; cur.created += created; createdSince += created;
  const lim = Error.stackTraceLimit; Error.stackTraceLimit = 16; const stack = String(new Error().stack); Error.stackTraceLimit = lim;
  const tag = tagOf(stack);
  if (tag === 'other') { meta.otherSeen++; if (meta.otherSamples.length < 5) meta.otherSamples.push(stack.split('\n').slice(2, 4).map((s) => s.trim()).join(' <- ')); }
  cur.draw[tag] += took; cur.drawN[tag]++;
  if (tag === 'body' && lg) { const cells = H.F.fishCells, K = H.F.CFG.CELL_K;   // ★[T1596] 몸이 깎은 양을 칸별로 뭍/물에 나눈다(칸 물 판정은 캐시)
    for (let i = 0; i < lg.length; i += 2) { const r = cells.get(lg[i]); const tk = lg[i + 1] - (r ? r.s : K); if (!(tk > 0)) continue;
      let w = WC.get(lg[i]); if (w === undefined) { const j = lg[i].indexOf('_'); w = isWater(+lg[i].slice(0, j), +lg[i].slice(j + 1)); WC.set(lg[i], w); }
      if (w === 0) cur.bodyLand += tk; else if (w === 1) cur.bodyWater += tk; else cur.bodyUnk += tk; } }
  const vid = nearest(cx, cy); if (vid == null) return;
  const d = cur.vd[vid] || (cur.vd[vid] = { all: { body: 0, batch: 0, player: 0, other: 0 }, u: { body: 0, batch: 0, player: 0, other: 0 } });
  d.all[tag] += took;
  const vs = VS.get(vid); if (vs && lg && vs.U.size) { const cells = H.F.fishCells, K = H.F.CFG.CELL_K; let tu = 0;
    for (let i = 0; i < lg.length; i += 2) { if (!vs.U.has(lg[i])) continue; const r = cells.get(lg[i]); const tk = lg[i + 1] - (r ? r.s : K); if (tk > 0) tu += tk; }
    d.u[tag] += tu; }
};
H.regen = (s0, r) => { meta.cnt.regen++; const d = r - s0; if (d > 0) { cur.regen[H.mode] += d; cur.regenN[H.mode]++; } };
H.bucket = () => { meta.cnt.bucket++; cur.bucket++; };
function isWater(cx, cy) {
  try { const f = H.state && H.state.deps && H.state.deps.isWaterTileLocal; if (!f) return -1; meta.waterFn = true; return f(cx * SZ + SZ / 2, cy * SZ + SZ / 2) ? 1 : 0; } catch (e) { return -1; }
}
let dBefore = 0;
H.dIn = (dt) => {
  meta.cnt.diffuse++; H.mode = 'diff'; const f = H.F.fishCells; dBefore = f.size;
  if (prevPost != null) { const pr = prevPost + createdSince - f.size; if (pr > 0) cur.pruned += pr; }
};
H.dOut = (dt, r) => {
  H.mode = 'lazy'; const f = H.F.fishCells, n = f.size - dBefore, D = cur.diff;
  D.calls++; if (dt > 0) D.dt += dt; if (r) { D.moved += r.moved || 0; D.regen += r.regen || 0; }
  if (n > 0) {
    D.newRecs += n; let i = 0;
    for (const k of f.keys()) { if (i++ < dBefore) continue; const j = k.indexOf('_'); const w = isWater(+k.slice(0, j), +k.slice(j + 1)); if (w === 0) D.newLand++; else if (w < 0) D.newUnk++; }
  }
  prevPost = f.size; createdSince = 0;
};
const bodySites = new Map();
H.life = (npc) => {
  if (npc.simJob !== 'fisher') return; const ws = npc._workSite; if (!ws || ws.x == null) return;
  let m = bodySites.get(npc.simVillageId); if (!m) bodySites.set(npc.simVillageId, m = new Map());
  const k = Math.floor(ws.x / SZ) + ',' + Math.floor(ws.y / SZ); if (!m.has(k)) m.set(k, { cx: Math.floor(ws.x / SZ), cy: Math.floor(ws.y / SZ) });
};
function discKeys(F, cx, cy) {
  const R = F.CFG.DRAW_R, out = [];
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R) { if (F.T1596_FISH_DAY && F._t1596W && !F._t1596W(cx + dx, cy + dy)) continue; out.push((cx + dx) + '_' + (cy + dy)); }   // ★[T1596] 켬 = 물 칸만(제품이 세는 원판과 같게)
  return out;
}
const sOf = (cells, k, K) => { const r = cells.get(k); return r ? r.s : K; };
const prevEcon = new Map();
const days = [];
let wall0 = null, real0 = null, lastWall = null, lastReal = null;
function finalize(day, partial) {
  const F = H.F, st = H.state; if (!F || !st || !st.byDbId) return;
  const K = F.CFG.CELL_K, cells = F.fishCells, rg = H.regen0 || F.regen;
  const nowW = Date.now(), nowR = Number(process.hrtime.bigint() / 1000000n);
  let def = 0; for (const [, r] of cells) def += Math.max(0, K - r.s);
  const o = { day, partial: !!partial, wallMs: lastWall == null ? null : nowW - lastWall, realMs: lastReal == null ? null : nowR - lastReal, dayMsCfg: F.DAY_MS,
    size: cells.size, deficit: +def.toFixed(5), draw: cur.draw, drawN: cur.drawN, regen: cur.regen, regenN: cur.regenN, diff: cur.diff, created: cur.created, pruned: Math.max(0, cur.pruned), bucket: cur.bucket, bodyLand: +cur.bodyLand.toFixed(5), bodyWater: +cur.bodyWater.toFixed(5), bodyUnk: +cur.bodyUnk.toFixed(5), vil: {} };
  lastWall = nowW; lastReal = nowR;
  { const h = { zero: 0, lt01: 0, lt1: 0, lt5: 0, lt_full: 0 }; for (const [, r] of cells) { const v = r.s; if (v <= 1e-9) h.zero++; else if (v < 0.01) h.lt01++; else if (v < 0.1) h.lt1++; else if (v < 0.5) h.lt5++; else h.lt_full++; } o.hist = h; }
  if (day % 10 === 0 || partial) { let land = 0, wat = 0, unk = 0; for (const k of cells.keys()) { const j = k.indexOf('_'); const w = isWater(+k.slice(0, j), +k.slice(j + 1)); if (w === 1) wat++; else if (w === 0) land++; else unk++; } o.recLand = { land, water: wat, unk }; }
  for (const [vid, sites] of bodySites) {
    const vil = st.byDbId.get(vid); if (!vil || !sites.size) continue;
    let vs = VS.get(vid); if (!vs) VS.set(vid, vs = { U: new Map() });
    const vd = cur.vd[vid] || { all: { body: 0, batch: 0, player: 0, other: 0 }, u: { body: 0, batch: 0, player: 0, other: 0 } };
    const row = { name: vil.name || String(vid), nSites: sites.size, nU: vs.U.size, drawAll: vd.all, drawU: vd.u };
    if (vs.U.size) {
      let s0 = 0, s1 = 0, ra = 0, nz = 0, nf = 0;
      for (const [k, a] of vs.U) { const b = sOf(cells, k, K); if (b <= 1e-9) nz++; else if (b >= K - 1e-4) nf++; s0 += a; s1 += b; ra += ((rg(a, 1, K) - a) + (rg(b, 1, K) - b)) / 2; }
      const du = vd.u.body + vd.u.batch + vd.u.player + vd.u.other;
      row.U = { zero: nz, full: nf, s0: +s0.toFixed(4), s1: +s1.toFixed(4), regen1: +ra.toFixed(5), draw: +du.toFixed(5), inflow: +(s1 - s0 + du - ra).toFixed(5) };
    }
    let sum = 0, mn = Infinity;
    for (const q of sites.values()) { const ks = discKeys(F, q.cx, q.cy); let t = 0; for (const k of ks) t += sOf(cells, k, K); const m = t / ks.length / K; sum += m; if (m < mn) mn = m; for (const k of ks) if (!vs.U.has(k)) vs.U.set(k, 0); }
    for (const k of vs.U.keys()) vs.U.set(k, sOf(cells, k, K));
    row.stockMean = +(sum / sites.size).toFixed(4); row.stockMin = +mn.toFixed(4);
    const e = vil.econ || {}, L = e.land || {}, B = vil._t312 || null, pe = prevEcon.get(vid) || { bf: 0, dv: 0 };
    const bf = vil._t1202Batch ? (vil._t1202Batch.fish || 0) : 0, dv = vil._t312Deliv || 0;
    row.econ = { fishOutLast: e._fishOutLast == null ? null : +(+e._fishOutLast).toFixed(5), fishSustain: L.fishSustain == null ? null : +(+L.fishSustain).toFixed(4), fishBase: L._fishBase == null ? null : +(+L._fishBase).toFixed(4),
      t312Cells: e._t312Cells | 0, t312: B ? { day: B.day, per: +B.per.toFixed(6), took: +B.took.toFixed(5), n: B.n } : null, batchIn: +(bf - pe.bf).toFixed(5), delivIn: +(dv - pe.dv).toFixed(5) };
    prevEcon.set(vid, { bf, dv });
    o.vil[vid] = row;
  }
  days.push(o); cur = mk();
}
function save() {
  try { if (H.F && H.F.t1596Stat) meta.t1596 = Object.assign({ on: !!H.F.T1596_FISH_DAY }, H.F.t1596Stat); } catch (e) {}   // ★[T1596] 존 틱 계측
  rec.dbg = { vhit: H.vhit || 0, fhit: H.fhit || 0, hasF: !!H.F, hasState: !!H.state, bodyVillages: bodySites.size };
  try { fs.writeFileSync(OUT, JSON.stringify({ meta, err: rec.err, dbg: rec.dbg, days })); } catch (e) {}
}
let last = -1;
const _t = E.tickVillage;
E.tickVillage = function (v, day) {
  if (day !== last) {
    if (last > 0) { try { finalize(last, false); } catch (e) { H.err(e); } if (last % 20 === 0) save(); }
    else { lastWall = Date.now(); lastReal = Number(process.hrtime.bigint() / 1000000n); }
    last = day;
  }
  return _t.apply(this, arguments);
};
process.on('exit', () => { try { if (last > 0) finalize(last, true); } catch (e) { H.err(e); } save(); });
process.on('SIGTERM', () => process.exit(0));   // ★[T1596] 라이브 꼴 판은 시한 TERM 으로 끊는다 — exit 길로 저장이 돈다
