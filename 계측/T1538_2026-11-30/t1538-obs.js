'use strict';
// === 계측/T1538_2026-11-30/t1538-obs.js — T1538 서버 판 곁 관찰기(읽기만 · 세계 무변 · 제품 코드 손 0) ===
//   쓰는 법: T1538_OBS=<폴더> T1538_ARM=<팔> NODE_OPTIONS="--require <이 파일>" node scripts/server-baseline-check.js --make … --vclock
//   존 아이(T577_SEED 가 선 존 프로세스)에서만 선다. env `T1538_OBS` 가 없으면 아무것도 안 건다.
//   ① 나무: 지정한 날 첫머리(SNAP)에 마을마다 — 자리(회관 + 영토 여덟 곳)에서 **걸어서**(넷 방향 BFS · 존 제 문 `isBlockedByWall`+`isTerrainBlockedLocal` ·
//      npcReach 와 같은 ±64칸 상자) 가장 가까운 벨 나무 칸까지 칸 수(× 32 px) · 회관에서 16 · 32 · 64칸 안의 나무 수 · K(교란 전) · N(서 있는 수) ·
//      아직 안 자란 벤 수(`_t341Cut` 길이 = 누적 벤 수 − 다시 자란 수).
//      나무 칸 = 정본 `_t398Cells`(영토 밖 T325_R 고리) × `t325TreesAtCell`(직업 켬 여부와 무관하게 세계에 서 있는 그루).
//   ② 물: 같은 BFS 에서 물가 칸(걸을 수 있고 넷 이웃 중 물 타일이 있는 칸 · 영토 안만 따로)까지 칸 수.
//   ③ 날마다(마을마다): 사람 수 · 식량등가 · 그날 끼니(`_foodEaten` 합 · 마지막 끼니) · 굶어 죽음 누계 · 이웃에서 들어온 누계(`tradeStats.foodImported`) ·
//      직업별 곳간 입구(econ `*ToGranary`)로 든 식량등가 · 단위.
//   쓰기: <폴더>/t1538-<팔>-<시드>.json(50날마다 · 끝에).
const path = require('path'), fs = require('fs');
const A1 = process.argv[1] || '';
if (!(process.env.T1538_OBS && process.env.T577_SEED && /server[\/\\]zone\.js$/.test(A1))) return;
const DIR = process.env.T1538_OBS;
const ROOT = path.resolve(path.dirname(A1), '..');
const ARM = process.env.T1538_ARM || 'x', SEED = process.env.T577_SEED;
const OUT = path.join(DIR, `t1538-${ARM}-${SEED}.json`);
const SNAP = (process.env.T1538_SNAP || '1,100,200,274,300,365,400,500,600,639,700,730').split(',').map(Number);
const NSTART = +(process.env.T1538_NSTART || 8);
const H = global.__T1538 = { err: (e) => { rec.errN++; if (!rec.err) rec.err = String(e && e.stack || e).slice(0, 500); } };
const Module = require('module');
const SNIP_V = `
;(function(){ var H = global.__T1538; if (!H) return; try {
  H.state = state;
  H.trees = function(vil){
    var keep = vil._t398C, had = Object.prototype.hasOwnProperty.call(vil, '_t398C');
    var C = _t398Cells(vil), xy = C.xy, cells = [], N = 0, K = 0, dp = state.deps;
    for (var i = 0; i < xy.length; i += 2) {
      var tx = xy[i], ty = xy[i + 1]; if (tx < 0 || ty < 0) continue;
      var a = null; try { a = dp.t325TreesAtCell(tx, ty); } catch (e) { a = null; }
      if (a && a.length) { cells.push(tx, ty, a.length); N += a.length; }
      var b = null; try { b = dp.t325TreesAtCell(tx, ty, true); } catch (e) { b = null; }
      if (b && b.length) K += b.length;
    }
    var key = C.key, nc = xy.length / 2;
    if (had) vil._t398C = keep; else delete vil._t398C;
    return { cells: cells, N: N, K: K, key: key, ncell: nc };
  };
} catch (e) { H.err(e); } })();
`;
const SNIP_Z = `
;(function(){ var H = global.__T1538; if (!H) return; try {
  H.bfs = function(sx, sy, R){
    var W = 2 * R + 1, C = 32, h = 16, d = new Int16Array(W * W).fill(-1), q = new Int32Array(W * W), qh = 0, qt = 1;
    d[R * W + R] = 0; q[0] = R * W + R;
    var DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
    while (qh < qt) {
      var i = q[qh++], lx = i % W, ly = (i / W) | 0, fx = sx + lx - R, fy = sy + ly - R, di = d[i];
      for (var k = 0; k < 4; k++) {
        var nlx = lx + DX[k], nly = ly + DY[k]; if (nlx < 0 || nly < 0 || nlx >= W || nly >= W) continue;
        var j = nly * W + nlx; if (d[j] !== -1) continue;
        var tx = fx + DX[k], ty = fy + DY[k];
        if (isBlockedByWall(tx * C + h, ty * C + h, fx * C + h, fy * C + h, 0)) continue;
        if (isTerrainBlockedLocal(tx * C + h, ty * C + h)) { d[j] = -2; continue; }
        d[j] = di + 1; q[qt++] = j;
      }
    }
    return d;
  };
  H.water = function(cx, cy){ return !!isWaterTileLocal(cx * 32 + 16, cy * 32 + 16); };
} catch (e) { H.err(e); } })();
`;
const _compile = Module.prototype._compile;
Module.prototype._compile = function (content, filename) {
  if (typeof filename === 'string') {
    if (/server[\/\\]villages\.js$/.test(filename)) arguments[0] = content + '\n' + SNIP_V;
    else if (filename === path.resolve(A1)) arguments[0] = content + '\n' + SNIP_Z;
  }
  return _compile.apply(this, arguments);
};
const V1 = require(path.join(ROOT, 'sim', 'economy-sim'));
const rec = { arm: ARM, seed: SEED, snapDays: SNAP, errN: 0, err: null, lastDay: 0, vil: {}, tree: {}, day: {}, secSnap: {} };
const R = 64, W = 2 * R + 1; rec.TH = [2, 4, 8, 12, 16, 24, 32, 48, 64];
const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const q90 = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * 0.9))]; };
function tick(vil) { return vil && vil.dbId != null ? String(vil.dbId) : null; }
function rowOf(vil) {
  const id = tick(vil); if (id == null) return null;
  let r = rec.day[id];
  if (!r) {
    r = rec.day[id] = { name: vil.name, pop: [], fe: [], eat: [], fd: [], imp: [], g: {} };
    rec.vil[id] = { name: vil.name, ccx: vil.ccx, ccy: vil.ccy };
  }
  return r;
}
// ---- 나무 · 물 지도 -----------------------------------------------------------------------------------------
function measure(day) {
  const vs = (H.state && H.state.villages) || [];
  const out = {};
  for (const vil of vs) {
    const id = tick(vil); if (id == null) continue;
    try {
      const own = vil._terrSet; const T = H.trees(vil);
      const ox = vil.ccx, oy = vil.ccy;
      // 출발 자리: 회관 + 영토 칸 여덟(행 우선으로 줄 세워 고르게)
      const starts = [[ox, oy]];
      let terr = [];
      if (own && own.size) { for (const k of own) { const c = k.indexOf(','); terr.push([+k.slice(0, c), +k.slice(c + 1)]); } terr.sort((a, b) => a[1] - b[1] || a[0] - b[0]); }
      if (terr.length) for (let i = 0; i < NSTART; i++) starts.push(terr[Math.floor((i + 0.5) * terr.length / NSTART)]);
      const tset = new Map(); for (let i = 0; i < T.cells.length; i += 3) tset.set(T.cells[i] + ',' + T.cells[i + 1], T.cells[i + 2]);
      const terrSet = own || new Set();
      const perStart = [];
      let hall = null;
      for (let si = 0; si < starts.length; si++) {
        const [sx, sy] = starts[si];
        const d = H.bfs(sx, sy, R);
        const TH = [2, 4, 8, 12, 16, 24, 32, 48, 64], cT = TH.map(() => 0);
        let best = Infinity, bestWater = Infinity, bestWaterT = Infinity, cnt16 = 0, cnt32 = 0, cnt64 = 0, trees16 = 0, trees32 = 0, trees64 = 0, nWaterT = 0, nWaterAny = 0, reach = 0;
        // 나무 칸
        for (let i = 0; i < T.cells.length; i += 3) {
          const tx = T.cells[i], ty = T.cells[i + 1], n = T.cells[i + 2];
          const lx = tx - sx + R, ly = ty - sy + R; if (lx < 0 || ly < 0 || lx >= W || ly >= W) continue;
          let dd = d[ly * W + lx];
          if (dd < 0) { // 나무 칸이 막힌 칸(-2)이면 이웃에서 한 걸음 — 서서 베는 자리
            let m = Infinity; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = lx + ax, ny = ly + ay; if (nx < 0 || ny < 0 || nx >= W || ny >= W) continue; const v = d[ny * W + nx]; if (v >= 0 && v + 1 < m) m = v + 1; }
            dd = m === Infinity ? -1 : m;
          }
          if (dd < 0) continue;
          if (dd < best) best = dd;
          for (let q = 0; q < TH.length; q++) if (dd <= TH[q]) cT[q] += n;
          if (dd <= 16) { cnt16++; trees16 += n; } if (dd <= 32) { cnt32++; trees32 += n; } if (dd <= 64) { cnt64++; trees64 += n; }
        }
        // 물가 칸 = 걸을 수 있고 넷 이웃 중 물 타일이 있는 칸
        if (si === 0 || si % 2 === 1) {   // 물은 회관 + 홀수 번째 출발(넷)만 — 비용
          for (let ly = 0; ly < W; ly++) for (let lx = 0; lx < W; lx++) {
            const dd = d[ly * W + lx]; if (dd < 0) continue; reach++;
            const cx = sx + lx - R, cy = sy + ly - R;
            if (H.water(cx + 1, cy) || H.water(cx - 1, cy) || H.water(cx, cy + 1) || H.water(cx, cy - 1)) {
              nWaterAny++; if (dd < bestWater) bestWater = dd;
              if (terrSet.has(cx + ',' + cy)) { nWaterT++; if (dd < bestWaterT) bestWaterT = dd; }
            }
          }
        }
        const rowS = { x: sx, y: sy, tree: best === Infinity ? null : best, c16: cnt16, c32: cnt32, c64: cnt64, cT: cT, t16: trees16, t32: trees32, t64: trees64 };
        if (si === 0 || si % 2 === 1) { rowS.water = bestWater === Infinity ? null : bestWater; rowS.waterT = bestWaterT === Infinity ? null : bestWaterT; rowS.nWaterAny = nWaterAny; rowS.nWaterT = nWaterT; rowS.reach = reach; }
        perStart.push(rowS);
        if (si === 0) hall = rowS;
      }
      const trs = perStart.map((s) => s.tree).filter((v) => v != null), wts = perStart.map((s) => s.water).filter((v) => v != null), wtT = perStart.map((s) => s.waterT).filter((v) => v != null);
      out[id] = { name: vil.name, hall: hall, treeMed: med(trs), treeP90: q90(trs), nStartNoTree: perStart.length - trs.length, nStart: perStart.length,
        waterMed: med(wts), waterTMed: med(wtT), N: T.N, K: T.K, ncell: T.ncell, ntreeCell: T.cells.length / 3, terr: own ? own.size : 0,
        backlog: (vil._t341Cut || []).length, grow: vil._t341Grow || 0, pop: vil.econ && vil.econ.npcs ? vil.econ.npcs.length : null };
    } catch (e) { H.err(e); }
  }
  rec.tree[day] = out;
}
function save() { try { fs.writeFileSync(OUT, JSON.stringify(rec)); } catch (e) {} }
// ---- 날마다(마을마다) ---------------------------------------------------------------------------------------
const feOf = (e) => { try { return +V1.totalFoodEquivalent(e) || 0; } catch (x) { return 0; } };
const JF = [['harvestToGranary', 'farmer'], ['forageToGranary', 'forager'], ['woodToGranary', 'lumberjack'], ['fishToGranary', 'fisher'], ['huntToGranary', 'hunter']];
let last = -1, inW = 0;
for (const [fn, J] of JF) {
  const f = V1[fn]; if (typeof f !== 'function') continue;
  V1[fn] = function (e) {
    if (inW) return f.apply(this, arguments);
    inW++; let fe0 = 0; try { fe0 = feOf(e); } catch (x) {}
    let r; try { r = f.apply(this, arguments); } finally { inW--; }
    try {
      const vil = H.state && H.state.byEcon && H.state.byEcon.get(e);
      if (vil && last > 0) {
        const row = rowOf(vil); if (row) {
          const g = row.g[J] || (row.g[J] = {}); const a = g[last] || (g[last] = [0, 0]);
          a[0] += feOf(e) - fe0; a[1] += +r || 0;
        }
      }
    } catch (x) { H.err(x); }
    return r;
  };
}
const _t = V1.tickVillage;
V1.tickVillage = function (v, day) {
  if (day !== last) {
    if (last > 0 && last % 50 === 0) save();
    last = day; rec.lastDay = day;
    if (SNAP.includes(day) && !rec.tree[day]) { const t0 = Date.now(); try { measure(day); } catch (e) { H.err(e); } rec.secSnap[day] = Date.now() - t0; save(); }
  }
  const r = _t.apply(this, arguments);
  try {
    const vil = H.state && H.state.byEcon && H.state.byEcon.get(v);
    if (vil) {
      const row = rowOf(vil);
      if (row) {
        const e = v; let eat = 0; const fe = e._foodEaten; if (fe) for (const k in fe) eat += +fe[k] || 0;
        row.pop[day] = (e.npcs || []).length; row.fe[day] = Math.round(feOf(e) * 100) / 100; row.eat[day] = Math.round(eat * 100) / 100;
        row.fd[day] = e._fdDeadTot || 0; row.imp[day] = Math.round(((e.tradeStats && e.tradeStats.foodImported) || 0) * 100) / 100;
      }
    }
  } catch (e) { H.err(e); }
  return r;
};
process.on('exit', () => { save(); });
