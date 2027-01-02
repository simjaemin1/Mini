#!/usr/bin/env node
// [T2505] 빈터 둘레에 권해도 되는 나무 · 바위까지 걷는 걸음(터 자리에서 가장 가까운 것) — 온 마을 · 철마다. 처음 마을에 들어설 때 · 빈터에 섰을 때 화면이 그것을 기억하나(onbLotSeenNote)도 함께.
//   node ring105.js <map-hook 지도.json> 앞=<70-lobby.js>
'use strict';
const fs = require('fs'), path = require('path'), H = path.join(__dirname, '..', '..', 'scripts', 'test-t2432-lot-first.js'), T = fs.readFileSync(H, 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('const P = (dx, dy)')).replace(/^#!.*/, '') + '\nmodule.exports = { client, mulOf, OX, OY, W, COST, DW };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(H), p)) : require(p)), path.dirname(H), M);
const { client, mulOf, OX, OY, W, COST, DW } = M.exports, WE = path.join(__dirname, '..', '..', 'public', 'water-e.js'), WEJ = require(WE), S = 32, DIG = 6;
const av = process.argv.slice(2), take = (k) => { const i = av.indexOf(k); return i >= 0 ? av.splice(i, 2)[1] : null; }, [pi, pn] = (take('--part') || '0/1').split('/').map(Number), only = take('--only'), RESTS = (take('--rest') || '6,25').split(',').map(Number), tr = take('--trace'), mp = JSON.parse(fs.readFileSync(av.shift())), SRC = av.map((a) => a.split('=')).map(([n, f]) => [n, fs.readFileSync(f, 'utf8')]);
const CH = mp.CH, A = Math.ceil(mp.act / CH), sec = (d, kg) => d / 2 / mulOf(kg), D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
function land(v) {
  const N = 2 * v.R + 1, bad = new Uint8Array(N * N), wet = new Uint8Array(N * N), x0 = v.cx - v.R, y0 = v.cy - v.R;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = v.rows[y][x]; bad[y * N + x] = q === '#' || q === 'w' ? 1 : 0; wet[y * N + x] = q === 'w' || q === 'b' ? 1 : 0; }
  const at = (p) => { const x = Math.floor((p.x - OX) / S) - x0, y = Math.floor((p.y - OY) / S) - y0; return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; }, mid = (i) => ({ x: OX + (x0 + i % N) * S + 16, y: OY + (y0 + Math.floor(i / N)) * S + 16 });
  const PN = new Int32Array(N * N * 6), PI = new Int32Array(N * N * 6), PD = new Float32Array(N * N * 6), HD = new Int32Array(2000), nb = D8.map(([a, b, w]) => [b * N + a, a, b * N, w, a && b]);
  for (let i = 0; i < N; i++) bad[i] = bad[(N - 1) * N + i] = bad[i * N] = bad[i * N + N - 1] = 1;   // 지도 테두리는 막힘(둘레 검사를 던다)
  const field = (seeds) => {   // 여덟 쪽 가장 짧은 길(모서리 자르기 금지) — 씨앗까지 걸음(400걸음까지)
    const F = new Float32Array(N * N).fill(Infinity); let n = 0, hi = 0; HD.fill(-1); const put = (i, d) => { const k = (d * 2) | 0; if (k >= 800 || n >= PN.length) return; PI[n] = i; PD[n] = d; PN[n] = HD[k]; HD[k] = n++; if (k > hi) hi = k; }; for (const i of seeds) if (i >= 0 && !bad[i]) { F[i] = 0; put(i, 0); }
    for (let k = 0; k <= hi; k++) for (let e = HD[k]; e >= 0; e = PN[e]) { const i = PI[e], d = PD[e]; if (d > F[i] + 1e-4) continue; for (let q = 0; q < 8; q++) { const B = nb[q], m = i + B[0]; if (bad[m] || (B[4] && (bad[i + B[1]] || bad[i + B[2]]))) continue; const g = d + B[3]; if (g < F[m] - 1e-4) { F[m] = g; put(m, g); } } }
    return F; };
  const line = (a, b, sl) => { const d = Math.hypot(b.x - a.x, b.y - a.y); for (let s = 16; s < d - (sl || 0); s += 16) { const i = at({ x: a.x + (b.x - a.x) * s / d, y: a.y + (b.y - a.y) * s / d }); if (i < 0 || bad[i]) return false; } return true; };
  return { N, bad, wet, at, mid, field, line };
}
function village(v, vi) {
  const G = land(v), L = { x: v.lot.x + OX, y: v.lot.y + OY }, wall = (x, y) => { const i = G.at({ x, y }); return i < 0 || !!G.bad[i]; }, wetF = (x, y) => { const i = G.at({ x, y }); return i >= 0 && !!G.wet[i]; };
  // 터 자리 = 제품이 센 그 칸들(서버 문과 같은 셈 T2422 · 문 앞 칸이 막힌 자리 뺌 T2438)
  const C1 = client(SRC.map((q) => q[1]).find((q) => q.includes('lotFits'))); C1.X.__wall = wall; C1.X.__wet = wetF; C1.X.uiCfg.firstLot = { door: 2 }; C1.X.__L = { x: L.x, y: L.y, r: v.lot.r }; const FT = C1.run('onbLotSpot(conns.get("z"), __L, (() => ""), true)'), spots = (Array.isArray(FT) ? FT : []).map(([x, y]) => G.at({ x: x * S + 16, y: y * S + 16 })).filter((q) => q >= 0);
  if (!spots.length) return { none: '터 자리 0' };
  const LF = G.field(spots), all = v.res.map((r, i) => ({ id: 'r' + i, type: r[0], x: r[1], y: r[2], r: r[3], hp: 10, X: r[1] + OX, Y: r[2] + OY })), FC = new Map();
  const ring = (q) => { const o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) o.push(G.at({ x: q.X + a * S, y: q.Y + b * S })); return o; };
  const F = (r) => { let f = FC.get(r.id); if (!f) FC.set(r.id, f = G.field(ring(r))); return f; }, dist = (p, r) => { const i = G.at(p); return i < 0 ? Infinity : F(r)[i]; }, RD = new Map();
  const stand = (r) => { let b = -1; for (const i of ring(r)) if (i >= 0 && !G.bad[i] && (b < 0 || LF[i] < LF[b])) b = i; return b; }, rr = (a, b) => { const k = a.id + b.id; let d = RD.get(k); if (d == null) { const i = stand(a); RD.set(k, d = i < 0 ? Infinity : F(b)[i]); } return d; }, fromCell = new Map(), fromMe = (p) => { const i = G.at(p); let f = fromCell.get(i); if (!f) { if (fromCell.size > 40) fromCell.clear(); fromCell.set(i, f = G.field([i])); } return (q) => { let b = Infinity; for (const j of ring(q)) if (j >= 0 && f[j] < b) b = f[j]; return b; }; }, toLot = (r) => { const i = stand(r); return i < 0 ? Infinity : LF[i]; };
  // 칸이 권해도 되는 자연물 — 제품 onbNearRes 의 가름과 같은 결(남의 땅 밖 · 물가 아님 · 걸어서 닿음)
  const C0 = client(SRC[0][1]); C0.c.simVillages = mp.vil; C0.X.__v = v.id; const landAt = C0.run('((x, y) => onbLandAt(conns.get("z"), x, y, __v))');
  for (const r of all) { r.ok = !landAt(r.X, r.Y) && Number.isFinite(toLot(r)); if (r.ok) { let dry = 0; for (let a = 0; a < 8; a++) if (WEJ.resFirst(40, WEJ.waterDist(r.X + 40 * Math.cos(a * Math.PI / 4), r.Y + 40 * Math.sin(a * Math.PI / 4), wetF, S))) dry++; r.ok = dry >= 5; } r.lot = r.ok ? toLot(r) : Infinity; r.c = [Math.floor(r.x / CH), Math.floor(r.y / CH)]; }
  const good = all.filter((r) => r.ok), inView = (p, r) => Math.abs(r.c[0] - Math.floor((p.x - OX) / CH)) <= A && Math.abs(r.c[1] - Math.floor((p.y - OY) / CH)) <= A;
  const top = (R, f, n) => R.map((r) => [f(r), r]).filter((q) => Number.isFinite(q[0])).sort((a, b) => a[0] - b[0]).slice(0, n).map((q) => q[1]);

  const near = (t) => Math.min(Infinity, ...good.filter((r) => r.type === t).map((r) => r.lot)), N = (p) => { const C = client(SRC[0][1]), X = C.X; X.__wall = wall; X.__wet = wetF; C.c.simVillages = mp.vil; X.onbJoin = { member: { vid: v.id } }; try { C.run('onbJoin = { member: { vid: ' + v.id + ' } }'); } catch (e) {}
    const cx = Math.floor((p.x - OX) / CH), cy = Math.floor((p.y - OY) / CH); for (const r of all) if (Math.abs(r.c[0] - cx) <= A && Math.abs(r.c[1] - cy) <= A) C.c.resources.set(r.id, r);
    const a = C.note(C.input(p, {}, 0, { state: { vid: v.id, lotOk: true, lot: v.lot }, join: { member: { vid: v.id } } })) || {}, g = (q) => (q ? Math.round(q.d / S) : null); return { tree: g(a.tree), rock: g(a.rock) }; };
  const home = { x: OX + v.home[0] * S + 16, y: OY + v.home[1] * S + 16 };
  return { v: v.name, tree: Math.round(near('tree')), rock: Math.round(near('rock')), home: N(home), lot: N(L) };
}
console.log(mp.out.map((v, i) => JSON.stringify(village(v, i))).join('\n'));
