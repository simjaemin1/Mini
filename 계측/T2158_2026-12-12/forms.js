// T2158 표 ㉮ — 마을 땅 칸을 싣는 꼴 셋의 바이트 · 만드는 ms · 클라 쓰는 ms (base320 DB · 값 무변 · 읽기만)
//   node 계측/T2158_2026-12-12/forms.js /tmp/t2135-base320.db
const DB = require('better-sqlite3')(process.argv[2] || '/tmp/t2135-base320.db', { readonly: true });
const { performance } = require('perf_hooks');
const vils = DB.prepare('select id, name from villages order by id').all();
const hall = new Map(DB.prepare("select village_id v, cx, cy from village_buildings where type='hall'").all().map((r) => [r.v, r]));
const terr = new Map(); const owner = new Map();
for (const r of DB.prepare("select id, village_id v, cx, cy from village_buildings where type='terr' order by id").iterate()) {
  const k = r.cx + ',' + r.cy; if (owner.has(k)) continue; owner.set(k, r.v);   // 먼저 가진 마을(부팅 T569 꼴)
  (terr.get(r.v) || terr.set(r.v, []).get(r.v)).push([r.cx, r.cy]);
}
// 꼴 A — 지금(T1063): 테두리 칸 [dx,dy,mask]
function formA(cells, ccx, ccy) {
  const set = new Set(cells.map((c) => c[0] + ',' + c[1])); const out = [];
  for (const [x, y] of cells) { let m = 0;
    if (!set.has(x + ',' + (y - 1))) m |= 1; if (!set.has((x + 1) + ',' + y)) m |= 2; if (!set.has(x + ',' + (y + 1))) m |= 4; if (!set.has((x - 1) + ',' + y)) m |= 8;
    if (m) out.push(x - ccx, y - ccy, m); }
  return out;
}
// 꼴 B — 줄 묶음: [dy, n, s0, e0, s1, e1 ...] (dy 오름 · 줄마다 run)
function formB(cells, ccx, ccy) {
  const rows = new Map(); for (const [x, y] of cells) (rows.get(y) || rows.set(y, []).get(y)).push(x);
  const out = [];
  for (const y of [...rows.keys()].sort((a, b) => a - b)) { const xs = rows.get(y).sort((a, b) => a - b); const r = [];
    for (let i = 0; i < xs.length; i++) { if (i === 0 || xs[i] !== xs[i - 1] + 1) r.push(xs[i] - ccx, xs[i] - ccx); else r[r.length - 1] = xs[i] - ccx; }
    out.push(y - ccy, r.length / 2, ...r); }
  return out;
}
// 꼴 C — 테두리 꼭짓점 고리: 방향 있는 변을 이어 모서리만 [n, x0,y0, x1,y1 ...]
function formC(cells, ccx, ccy) {
  const set = new Set(cells.map((c) => c[0] + ',' + c[1])); const nx = new Map();
  const E = (ax, ay, bx, by) => nx.set(ax + ',' + ay, [bx, by]);
  for (const [x, y] of cells) {   // 시계 방향(안쪽이 오른쪽)
    if (!set.has(x + ',' + (y - 1))) E(x, y, x + 1, y);
    if (!set.has((x + 1) + ',' + y)) E(x + 1, y, x + 1, y + 1);
    if (!set.has(x + ',' + (y + 1))) E(x + 1, y + 1, x, y + 1);
    if (!set.has((x - 1) + ',' + y)) E(x, y + 1, x, y);
  }
  // 겹 꼭짓점(두 고리가 한 점에서 만남)은 Map 하나로 덮이므로 수만 어림 — 바이트 어림용
  const out = []; const used = new Set();
  for (const k0 of nx.keys()) { if (used.has(k0)) continue; const loop = []; let k = k0, pd = null;
    while (!used.has(k)) { used.add(k); const [bx, by] = nx.get(k) || []; if (bx == null) break; const [ax, ay] = k.split(',').map(Number);
      const d = (bx - ax) + ',' + (by - ay); if (d !== pd) loop.push(ax - ccx, ay - ccy); pd = d; k = bx + ',' + by; }
    out.push(loop.length / 2, ...loop); }
  return out;
}
// 클라 — A 에서 줄 묶음 만들기(이번 고침의 길) · 칸 하나 묻기
function runsFromA(b) { const S = new Map(), Q = new Map();
  for (let i = 0; i < b.length; i += 3) { const dx = b[i], dy = b[i + 1], m = b[i + 2];
    if (m & 8) (S.get(dy) || S.set(dy, []).get(dy)).push(dx); if (m & 2) (Q.get(dy) || Q.set(dy, []).get(dy)).push(dx); }
  const R = new Map(); for (const [dy, s] of S) { const e = Q.get(dy) || []; s.sort((a, c) => a - c); e.sort((a, c) => a - c); const r = []; for (let i = 0; i < s.length; i++) r.push(s[i], e[i]); R.set(dy, r); }
  return R; }
const inR = (R, dx, dy) => { const r = R.get(dy); if (!r) return false; for (let i = 0; i < r.length; i += 2) if (dx >= r[i] && dx <= r[i + 1]) return true; return false; };
const rows = []; const T = { A: 0, B: 0, C: 0 }, ms = { A: 0, B: 0, C: 0, cliA: 0 }; let bad = 0, cellsN = 0, grow = { A: [], B: [], C: [] };
for (const v of vils) {
  const cells = terr.get(v.id) || []; const h = hall.get(v.id); if (!cells.length || !h) continue; cellsN += cells.length;
  const f = {}; for (const [k, fn] of [['A', formA], ['B', formB], ['C', formC]]) { const t0 = performance.now(); f[k] = fn(cells, h.cx, h.cy); ms[k] += performance.now() - t0; T[k] += JSON.stringify(f[k]).length; }
  const t1 = performance.now(); const R = runsFromA(f.A); ms.cliA += performance.now() - t1;
  // 맞음: 칸 집합 = 줄 묶음 안 칸 (상자 안 모든 칸)
  const set = new Set(cells.map((c) => c[0] + ',' + c[1])); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of cells) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (set.has(x + ',' + y) !== inR(R, x - h.cx, y - h.cy)) bad++;
  // 땅이 한 칸 넓어진 날 — 테두리 밖 첫 칸 하나 더
  const add = (() => { for (let i = 0; i < f.A.length; i += 3) if (f.A[i + 2] & 2) return [h.cx + f.A[i] + 1, h.cy + f.A[i + 1]]; })();
  const c2 = cells.concat([add]);
  for (const [k, fn] of [['A', formA], ['B', formB], ['C', formC]]) grow[k].push(JSON.stringify({ [v.id]: fn(c2, h.cx, h.cy) }).length);
  rows.push({ id: v.id, name: v.name, cells: cells.length, A: JSON.stringify(f.A).length, B: JSON.stringify(f.B).length, C: JSON.stringify(f.C).length });
}
const avg = (a) => Math.round(a.reduce((s, x) => s + x, 0) / a.length);
console.log(JSON.stringify({ villages: rows.length, cells: cellsN, bytes: T, kb: { A: +(T.A / 1024).toFixed(1), B: +(T.B / 1024).toFixed(1), C: +(T.C / 1024).toFixed(1) },
  serverMs: { A: +ms.A.toFixed(1), B: +ms.B.toFixed(1), C: +ms.C.toFixed(1) }, clientRunsFromA_ms: +ms.cliA.toFixed(2), membershipMismatch: bad,
  growDayOneVillageBytes: { A: avg(grow.A), B: avg(grow.B), C: avg(grow.C) } }, null, 1));
require('fs').writeFileSync(__dirname + '/forms-rows.json', JSON.stringify(rows));
