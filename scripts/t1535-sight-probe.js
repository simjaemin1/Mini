// (@regress 없음 — 러너 밖 · T1535 진단 계측기 · 제품 무변 · 프리로드로만 실린다)
// === scripts/t1535-sight-probe.js — 흔적이 보이나: ① 영토 안에 무엇이 서 있나(흔적이 될 것) ② 그 마을 몸이 하루에 영토 칸을 얼마나 보나 · 구석은 며칠에 한 번 ==========
//   쓰는 법: `NODE_OPTIONS="--require <t745-vclock> --require $PWD/scripts/t1535-sight-probe.js" T1535_PROBE_OUT=<파일.json> T1535_PROBE_CFG=<설정.json>
//            node scripts/t577-server-run.js <날> <시드>`(판 자가 아이 존에 env 를 그대로 준다 · 존 아이에서만 돈다)
//   설정 { census: [날…](영토 안 자연물 · 마을 건물 헤아리기) · from: 날(보기 셈 시작) }
//   ① 헤아리기 — 마을마다 영토 칸(`vil._terrSet`)에 선 자연물(존 색인 `_idxAtCell` 정본 + 깨어 있는 DB 개체) 종류별 수 · 마을 건물(그 마을 것 — `npc_simvil_<id>`) 종류별 수.
//   ② 보기 — 목격 술어(`zone.js _t1447Witness` — 그 마을 몸 · 살아 있고 · 쓰러지지 않고 · AOI 800px 안)와 같은 원판을 몸이 지나간 자리마다 칠한다(몸이 STEP 칸 넘게 움직였거나 날이 바뀌면 한 번).
//      깬 몸(자는 몸 = 침상에 누운 `취침` · `요양` 빼고)과 자는 몸을 따로 칠한다. 날이 끝나면 마을마다: 영토 칸 · 깬 몸이 본 칸 · 자는 몸만 본 칸 ·
//      칸마다 본 날 사이(쉰 날) — 전부 · 가장자리(4방 이웃이 영토 밖) · 먼 칸(중심에서 먼 위 10 %).
//   ⚠읽기만 — 세계 한 칸도 안 바꾼다.
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
if (!process.env.T1535_PROBE_OUT || !/server[\\/]zone\.js$/.test(process.argv[1] || '')) return;
require('./lib-port').noCentral();
const ROOT = path.dirname(path.dirname(path.resolve(process.argv[1])));
const ZF = path.join(ROOT, 'server', 'zone.js'), VF = path.join(ROOT, 'server', 'villages.js');
const OUT = process.env.T1535_PROBE_OUT;
const CFG = Object.assign({ census: [1], from: 1, step: 3 }, process.env.T1535_PROBE_CFG ? JSON.parse(fs.readFileSync(process.env.T1535_PROBE_CFG, 'utf8')) : {});
const rec = { cfg: CFG, census: [], days: [], gaps: {}, err: null, last: null, marks: 0, ms: 0 };
const save = () => { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} };
const _p = Module._extensions['.js'];
Module._extensions['.js'] = function (m, filename) {
  if (filename === VF) {
    const _c = m._compile;
    m._compile = function (src, fn) { if (src.indexOf('__t1535v') < 0) src += '\n;module.exports.__t1535v = function () { return state; };\n'; return _c.call(this, src, fn); };
  }
  const r = _p(m, filename);
  if (filename === VF) {
    const g = m.exports.onGameTick; let lastDay = -1;
    m.exports.onGameTick = function () {
      const out = g.apply(this, arguments);
      try {
        const st = m.exports.__t1535v(), d = (st.world && st.world.day) | 0;
        if (d !== lastDay) { if (lastDay >= 0) dayEnd(st, lastDay); lastDay = d; dayStart(st, d); }
        if (d >= CFG.from) tick(st, d);
      } catch (e) { rec.err = String(e && e.stack).slice(0, 800); save(); }
      return out;
    };
  }
  return r;
};
let H = null;
const Hz = () => H || (H = require.cache[ZF] && require.cache[ZF].exports && require.cache[ZF].exports.__testBind ? require.cache[ZF].exports.__testBind() : null);
const SZ = 32;
// ── 원판(목격 술어와 같은 넓이 — AOI 반지름 px ÷ 칸) ─────────────────────────────
let OFF = null, RC = 25;
function disc() {
  if (OFF) return OFF;
  const Z = Hz(); RC = Math.round(((Z && Z.AOI_RADIUS) || 800) / SZ);
  const a = [];
  for (let dy = -RC; dy <= RC; dy++) for (let dx = -RC; dx <= RC; dx++) if (Math.hypot(dx, dy) <= RC) a.push(dx, dy);
  OFF = Int16Array.from(a);
  return OFF;
}
// ── 마을 판(날마다 영토로 다시) ───────────────────────────────────────────────
const V = new Map();   // vid → { x0, y0, W, Hh, terr Uint8, flag Uint8, cells: [[x,y]…], rim Set idx, far Set idx, last Map(key → 날) }
const lastOf = new Map();   // vid → Map(cellKey → 마지막으로 깬 몸이 본 날)
function board(vil) {
  const T = vil._terrSet; if (!T || !T.size) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const cells = [];
  for (const k of T) { const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1); cells.push(x, y); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const W = x1 - x0 + 1, Hh = y1 - y0 + 1, terr = new Uint8Array(W * Hh);
  for (let i = 0; i < cells.length; i += 2) terr[(cells[i + 1] - y0) * W + (cells[i] - x0)] = 1;
  //   가장자리 = 4방 이웃 하나라도 영토 밖 · 먼 칸 = 중심 거리 위 10 %
  const rim = new Uint8Array(W * Hh), dist = [];
  for (let i = 0; i < cells.length; i += 2) {
    const x = cells[i], y = cells[i + 1], j = (y - y0) * W + (x - x0);
    const inT = (xx, yy) => xx >= x0 && xx <= x1 && yy >= y0 && yy <= y1 && terr[(yy - y0) * W + (xx - x0)];
    if (!inT(x + 1, y) || !inT(x - 1, y) || !inT(x, y + 1) || !inT(x, y - 1)) rim[j] = 1;
    dist.push(Math.hypot(x - vil.ccx, y - vil.ccy));
  }
  const ds = dist.slice().sort((a, b) => a - b), d90 = ds[Math.floor(ds.length * 0.9)] || 0;
  const far = new Uint8Array(W * Hh);
  for (let i = 0, q = 0; i < cells.length; i += 2, q++) if (dist[q] >= d90) far[(cells[i + 1] - y0) * W + (cells[i] - x0)] = 1;
  return { x0, y0, x1, y1, W, Hh, terr, rim, far, flag: new Uint8Array(W * Hh), cells, n: cells.length / 2, dMax: ds[ds.length - 1] || 0, d90 };
}
const bodyLast = new Map();   // pid → [cx, cy, 날, 잠]
function dayStart(st, d) {
  V.clear(); bodyLast.clear();
  if (d < CFG.from) return;
  for (const vil of st.villages || []) { if (!vil || !vil.econ) continue; const b = board(vil); if (b) V.set(vil.dbId, b); }
  if ((CFG.census || []).includes(d)) census(st, d);
}
function mark(b, cx, cy, bit) {
  const O = disc();
  for (let i = 0; i < O.length; i += 2) {
    const x = cx + O[i], y = cy + O[i + 1];
    if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
    const j = (y - b.y0) * b.W + (x - b.x0);
    if (b.terr[j]) b.flag[j] |= bit;
  }
  rec.marks++;
}
function tick(st, d) {
  const t0 = process.cpuUsage();
  const P = st.deps && st.deps.players; if (!P) return;
  for (const p of P.values()) {
    if (!p || !p.isNpc || p.simVillageId == null || !(p.hp > 0) || p.isDown) continue;
    const b = V.get(p.simVillageId); if (!b) continue;
    const cx = Math.floor(p.x / SZ), cy = Math.floor(p.y / SZ), sl = (p._lifeAct === '취침' || p._lifeAct === '요양') ? 1 : 0;
    const L = bodyLast.get(p.pid);
    if (L && L[2] === d && L[3] === sl && Math.max(Math.abs(L[0] - cx), Math.abs(L[1] - cy)) < CFG.step) continue;
    bodyLast.set(p.pid, [cx, cy, d, sl]);
    mark(b, cx, cy, sl ? 2 : 1);
  }
  const cu = process.cpuUsage(t0); rec.ms += (cu.user + cu.system) / 1000;   // CPU 시계(가상 시계 판에서도 흐른다)
}
const GAPS = { all: new Map(), rim: new Map(), far: new Map() };   // 쉰 날 → 칸 수
const gp = (M, g) => M.set(g, (M.get(g) || 0) + 1);
function dayEnd(st, d) {
  if (d < CFG.from) return;
  for (const [vid, b] of V) {
    const vil = st.byDbId && st.byDbId.get(vid); if (!vil) continue;
    let sA = 0, sS = 0, sOnlyS = 0, rimN = 0, rimA = 0, farN = 0, farA = 0;
    let L = lastOf.get(vid); if (!L) { L = new Map(); lastOf.set(vid, L); }
    for (let i = 0; i < b.cells.length; i += 2) {
      const x = b.cells[i], y = b.cells[i + 1], j = (y - b.y0) * b.W + (x - b.x0), f = b.flag[j];
      if (f & 1) sA++; if (f & 2) sS++; if (f === 2) sOnlyS++;
      if (b.rim[j]) { rimN++; if (f & 1) rimA++; }
      if (b.far[j]) { farN++; if (f & 1) farA++; }
      if (f & 1) {
        const k = x * 65536 + y, l = L.get(k);
        if (l != null) { const g = d - l; gp(GAPS.all, g); if (b.rim[j]) gp(GAPS.rim, g); if (b.far[j]) gp(GAPS.far, g); }
        L.set(k, d);
      }
    }
    const bodies = (vil.npcPids || []).length, pop = (vil.econ && vil.econ.npcs && vil.econ.npcs.length) || 0;
    rec.days.push([d, vid, vil.name, pop, bodies, b.n, sA, sS, sOnlyS, rimN, rimA, farN, farA, +b.dMax.toFixed(1)]);
  }
  //   끝까지 한 번도 안 본 칸 — 오늘 영토 칸 가운데 그 마을 장부에 날이 없는 칸(창 시작부터)
  const never = [];
  for (const [vid, b] of V) { const L = lastOf.get(vid) || new Map(); let n = 0, nr = 0, nf = 0; for (let i = 0; i < b.cells.length; i += 2) { const k = b.cells[i] * 65536 + b.cells[i + 1], j = (b.cells[i + 1] - b.y0) * b.W + (b.cells[i] - b.x0); if (!L.has(k)) { n++; if (b.rim[j]) nr++; if (b.far[j]) nf++; } } never.push([vid, b.n, n, nr, nf]); }
  rec.never = { day: d, rows: never };
  for (const k of Object.keys(GAPS)) {
    const M = GAPS[k], ks = [...M.keys()].sort((a, b) => a - b); let n = 0; for (const g of ks) n += M.get(g);
    const pc = (q) => { let c = 0; for (const g of ks) { c += M.get(g); if (c > n * q) return g; } return ks.length ? ks[ks.length - 1] : null; };
    const h = {}; for (const g of ks) h[g] = M.get(g);
    rec.gaps[k] = { n, p50: pc(0.5), p90: pc(0.9), p99: pc(0.99), max: ks.length ? ks[ks.length - 1] : null, hist: h };
  }
  rec.last = d; save();
}
// ── ① 헤아리기 ──────────────────────────────────────────────────────────────
function census(st, d) {
  const Z = Hz(); if (!Z) { rec.err = 'zone __testBind 없음'; return; }
  const t0 = Date.now(), rows = [];
  const dbByCell = new Map();
  for (const r of Z.resources.values()) { if (!r || r.isSeed) continue; const k = Math.floor(r.x / SZ) * 65536 + Math.floor(r.y / SZ); const a = dbByCell.get(k) || []; a.push(r); dbByCell.set(k, a); }
  const bld = new Map();
  for (const b of Z.buildings.values()) { const m = /^npc_simvil_(\d+)$/.exec(String(b.ownerId || '')); if (!m) continue; const v = +m[1]; const o = bld.get(v) || {}; o[b.type] = (o[b.type] || 0) + 1; bld.set(v, o); }
  let gd = null; try { gd = Z.gameDayNow(); } catch (e) {}
  for (const vil of st.villages || []) {
    if (!vil || !vil._terrSet || !vil._terrSet.size) continue;
    const seed = {}, db = {}, cut = { tree: 0, other: 0 };
    for (const k of vil._terrSet) {
      const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1);
      let a = []; try { a = Z._idxAtCell(x, y, false, gd); } catch (e) { a = []; }
      for (const e of a) seed[e.type] = (seed[e.type] || 0) + 1;
      const q = dbByCell.get(x * 65536 + y); if (q) for (const r of q) db[r.type + (r.plantedDay != null ? '(심음)' : '')] = (db[r.type + (r.plantedDay != null ? '(심음)' : '')] || 0) + 1;
    }
    rows.push({ vid: vil.dbId, name: vil.name, pop: (vil.econ && vil.econ.npcs && vil.econ.npcs.length) || 0, terr: vil._terrSet.size, seed, db, bld: bld.get(vil.dbId) || {} });
  }
  //   벤 장부 — 이 존에서 벤 씨 수 · 그 가운데 영토 칸에 든 것(나무 자리는 술어가 'gone' 을 낸다)
  let led = 0; try { led = Z.harvestedSeeds ? Z.harvestedSeeds.size : 0; } catch (e) {}
  rec.census.push({ day: d, gameDay: gd, ms: Date.now() - t0, ledger: led, rows });
  save();
}
process.on('exit', save);
