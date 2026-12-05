'use strict';
// T1659 할 일 1 — T1654 water 에 정의 C(뭍길 걸어 물가 → 이어진 물 안 직선) 띠 추가 (분석 전용 · 제품 코드 무변 · 서버 판 아님)
// 쓰는 법: node t1659-water.js <repo> <lab200.json> <p10 폴더> <out.json> [rmaxM=3000]
const path = require('path'), fs = require('fs');
const REPO = process.argv[2] || '/home/user/Mini', LAB = process.argv[3], P10 = process.argv[4], OUT = process.argv[5];
const RMAX_M = +(process.argv[6] || 3000);
const R = (p) => require(path.join(REPO, p));
const _l = console.log; console.log = () => {};
const { ZONES, findZoneAt } = R('server/zone-config');
const T = R('server/terrain'); if (T.setZonesMeta) T.setZonesMeta(ZONES);
const Chunk = R('server/chunk');
const Cal = R('server/calendar'), Kc = R('server/kcal'), Cr = R('server/crops');
console.log = _l;
const Z = 'hanbando', ZONE = ZONES[Z], SZ = 32;
const OCEAN_RECTS = Object.values(ZONES).filter(z => z.isOcean).map(z => ({ x0: z.worldOffsetX, y0: z.worldOffsetY, x1: z.worldOffsetX + z.zoneWidth, y1: z.worldOffsetY + z.zoneHeight }));
const coast = Chunk.generateCoastlineWaterTiles({ ...ZONE, id: Z }, 32, findZoneAt, OCEAN_RECTS);   // zone.js 2205 와 같은 인자
const W = Math.ceil(ZONE.zoneWidth / SZ), H = Math.ceil(ZONE.zoneHeight / SZ);
const bits = new Uint8Array(((W * H) >> 3) + 1);
for (const k of coast) { const u = k.indexOf('_'); if (u < 0) continue; const tx = +k.slice(0, u), ty = +k.slice(u + 1); if (tx >= 0 && ty >= 0 && tx < W && ty < H) { const b = ty * W + tx; bits[b >> 3] |= 1 << (b & 7); } }
const coastBit = (tx, ty) => { const b = ty * W + tx; return ((bits[b >> 3] >> (b & 7)) & 1) === 1; };
const inZ = (tx, ty) => tx >= 0 && ty >= 0 && tx < W && ty < H;
const riv = (tx, ty) => { try { return !!T.isWaterCellLocal(Z, tx * SZ + 16, ty * SZ + 16); } catch { return false; } };
// 칸 종류: 0 뭍 · 1 민물 · 2 바다 (zone.js isWaterTileLocal / isSeaTileLocal 와 같은 식)
function kind(tx, ty) { if (!inZ(tx, ty)) return 0; if (coastBit(tx, ty)) return riv(tx, ty) ? 1 : 2; return riv(tx, ty) ? 1 : 0; }
// 상수
const M2 = Cr.FIELD_CELL_M2, CELL_M = Math.sqrt(M2);
let yd = 0; for (let y = 1; y <= 400; y++) yd += Cal.yearLen(y); const YEAR_D = yd / 400;
const rDay = 0.8 / YEAR_D, kgSea = 1040 * M2 / 1e4, kgFresh = 302 * M2 / 1e4;
const kgPerUnit = Kc.DAY_KCAL / Kc.kcalPerKg('fish');   // econ 1단위 = 하루 kcal → 물고기 kg
const lab = JSON.parse(fs.readFileSync(LAB, 'utf8')).villages;
const pv = (a) => JSON.parse(fs.readFileSync(path.join(P10, `p10-${a}-1020.json`), 'utf8'));
const pe = pv('e'), po = pv('off');
const terrV = T.getZoneVillages ? T.getZoneVillages(Z) : require(path.join(REPO, 'server/hanbando-terrain.json')).hanbando.villages;
const byName = new Map(lab.map(v => [v.name, v]));
const idOf = {}; for (const [id, v] of Object.entries(pe.pv)) idOf[v.name] = id;
const NB = Math.ceil(RMAX_M / 100), res = [];
const RC = Math.ceil(RMAX_M / CELL_M);
for (const [name, id] of Object.entries(idOf)) {
  const lv = byName.get(name); if (!lv) continue;
  const cx0 = lv.cell[0], cy0 = lv.cell[1];
  const x0 = cx0 - RC, y0 = cy0 - RC, N = 2 * RC + 1;
  const kd = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) kd[j * N + i] = kind(x0 + i, y0 + j);
  // 걸어 닿는 뭍: 마을 중심에서 4방 흐름(창 안) — 뭍 칸에서 시작(중심이 물이면 가까운 뭍)
  const reach = new Uint8Array(N * N), q = [];
  let sx = RC, sy = RC; if (kd[sy * N + sx]) { let best = 1e9; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!kd[j * N + i]) { const d = (i - RC) ** 2 + (j - RC) ** 2; if (d < best) { best = d; sx = i; sy = j; } } }
  reach[sy * N + sx] = 1; q.push(sy * N + sx);
  for (let h = 0; h < q.length; h++) { const p = q[h], i = p % N, j = (p - i) / N; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue; const pp = b * N + a; if (reach[pp] || kd[pp]) continue; reach[pp] = 1; q.push(pp); } }
  const bands = Array.from({ length: NB }, () => ({ sea: 0, fresh: 0, seaAll: 0, freshAll: 0, seaC: 0, freshC: 0 }));
  // ── 정의 C ── 뭍 칸 위 최단 걸음(8방 · √2 · 대각은 두 L 길 중 하나라도 뭍이면 통과 = zone.js:21032 규칙) → 물가 뭍 칸 s 의 D(s)
  //   물 칸 w 의 C = min_{s: w 와 같은 물덩이(4방 연결)에 곁한 물가 칸} D(s) + |s−w| (정확한 직선 · 근사 아님)
  const D = new Float64Array(N * N).fill(Infinity), heap = [];
  const hpush = (d, p) => { heap.push([d, p]); let i = heap.length - 1; while (i > 0) { const u = (i - 1) >> 1; if (heap[u][0] <= heap[i][0]) break; [heap[u], heap[i]] = [heap[i], heap[u]]; i = u; } };
  const hpop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  D[sy * N + sx] = 0; hpush(0, sy * N + sx);
  const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  const land = (a, b) => a >= 0 && b >= 0 && a < N && b < N && !kd[b * N + a];
  while (heap.length) { const [d, p] = hpop(); if (d > D[p]) continue; const i = p % N, j = (p - i) / N;
    for (const [dx, dy, w] of DIRS) { const a = i + dx, b = j + dy; if (!land(a, b)) continue; if (dx && dy && !land(i + dx, j) && !land(i, j + dy)) continue; const nd = d + w, pp = b * N + a; if (nd < D[pp]) { D[pp] = nd; hpush(nd, pp); } } }
  // 물덩이 라벨(4방) — 창 안
  const wlab = new Int32Array(N * N); let nl = 0;
  for (let p0 = 0; p0 < N * N; p0++) { if (!kd[p0] || wlab[p0]) continue; wlab[p0] = ++nl; const st = [p0]; while (st.length) { const p = st.pop(), i = p % N, j = (p - i) / N; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue; const pp = b * N + a; if (kd[pp] && !wlab[pp]) { wlab[pp] = nl; st.push(pp); } } } }
  // 물덩이별 물가 칸 목록(D 작은 순)
  const shore = Array.from({ length: nl + 1 }, () => []);
  for (let p = 0; p < N * N; p++) { if (!isFinite(D[p])) continue; const i = p % N, j = (p - i) / N; const seen = new Set(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + dx, b = j + dy; if (a < 0 || b < 0 || a >= N || b >= N) continue; const l = wlab[b * N + a]; if (l && !seen.has(l)) { seen.add(l); shore[l].push([D[p], i, j]); } } }
  for (const L of shore) L.sort((x, y) => x[0] - y[0]);
  const RC_CELLS = RMAX_M / CELL_M;
  let nUnreach = 0, nWaterAll = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = kd[j * N + i]; if (!k) continue; nWaterAll++;
    const L = shore[wlab[j * N + i]]; let best = Infinity;
    for (let t = 0; t < L.length; t++) { const e = L[t]; if (e[0] >= best || e[0] > RC_CELLS) break; const dd = e[0] + Math.hypot(e[1] - i, e[2] - j); if (dd < best) best = dd; }
    if (!isFinite(best)) { nUnreach++; continue; }
    const bi = Math.floor(best * CELL_M / 100); if (bi >= NB) continue;
    (k === 2 ? bands[bi].seaC++ : bands[bi].freshC++);
  }
  const unreachFrac = nUnreach / Math.max(1, nWaterAll);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = kd[j * N + i]; if (!k) continue;
    const dm = Math.hypot(i - RC, j - RC) * CELL_M, bi = Math.floor(dm / 100); if (bi >= NB) continue;
    (k === 2 ? bands[bi].seaAll++ : bands[bi].freshAll++);
    let ok = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + dx, b = j + dy; if (a >= 0 && b >= 0 && a < N && b < N && reach[b * N + a]) { ok = true; break; } }
    if (ok) (k === 2 ? bands[bi].sea++ : bands[bi].fresh++);
  }
  const popE = pe.pv[id].pop[200] || pe.pv[id].pop[pe.pv[id].pop.length - 1] || 0;
  const share = lv.pop ? ((lv.counts && lv.counts.fisher) || 0) / lv.pop : 0;
  const lastOff = po.pv[id] ? po.pv[id].fish[po.pv[id].fish.length - 1] : 0, lastE = pe.pv[id].fish[pe.pv[id].fish.length - 1];
  const vsn = pe.vs && pe.vs[id] ? pe.vs[id] : null;
  // 원판: 한 일터(29칸) 물 칸 수 — 마을 일터 합집합 칸 수는 vs.nW (T1610 탐침)
  res.push({ id: +id, name, cell: [cx0, cy0], labPop: lv.pop, labFisher: (lv.counts && lv.counts.fisher) || 0, popE, fisherEst: share * popE, offFishUnits: lastOff, eFishUnits: lastE, unreachFrac, nSites: vsn ? vsn.nSites : 0, nW: vsn ? vsn.nW : 0, bands });
}
fs.writeFileSync(OUT, JSON.stringify({ CELL_M, YEAR_D, rDay, kgSea, kgFresh, kgPerUnit, RMAX_M, villages: res }));
_l('villages', res.length, 'cellM', CELL_M.toFixed(2), 'yearD', YEAR_D.toFixed(2), 'kg/unit', kgPerUnit.toFixed(3));
