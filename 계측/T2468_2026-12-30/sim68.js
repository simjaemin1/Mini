#!/usr/bin/env node
// [T2468] 터 값(나무 12 · 돌 8)을 모아 빈터의 터 자리에 서기까지 걷는 초 — 지금 칸대로 걷는 손님 ↔ ㉮ 순서 · 자리 고르기 ↔ ㉯ 빈터에 내려놓고 두 번 ↔ ㉰ 빈터 둘레에서만.
//   지금 = 제품 글자(vm)의 `onbNextPlan` 이 말한 곳으로 땅 지도 위 가장 짧은 길로 걸음(칸이 말한 뒤 두 걸음마다 다시 물음) · 셋 = 같은 길 · 같은 짐 곡선(서버 carry.js)으로 센 가장 짧은 돌기(손님이 화면에서 아는 자연물만).
//   한 번 베기 · 캐기 = 여섯 개(넘친 몫은 그 자리에 둔다 — 칸이 그렇게 시킨다) · 나무 하나는 한 번 · 때리는 초는 어디나 같아 뺀다.
//   node sim68.js [--part 0/4] [--only 광산4] <map-hook 지도.json> 이름=<70-lobby.js> … > 줄마다 json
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
  function options(p, bag, rest, vis) {
    const nW = Math.ceil(Math.max(0, COST.wood - (bag.wood | 0)) / DIG), nS = COST.stone > (bag.stone | 0) ? 1 : 0, b0 = { w: bag.wood | 0, s: bag.stone | 0 }, kg = (b) => rest + b.w * W.wood + b.s * W.stone, pi0 = G.at(p), K = good.filter((r) => inView(p, r) || (!vis && inView(L, r))); const fp = fromMe(p); for (const k of ['tree', 'rock']) if (!K.some((r) => r.type === k)) for (const f of [fp, (r) => r.lot]) { const q = top(good.filter((r) => r.type === k), f, 1)[0]; if (q && f(q) <= 155) for (const z of good) if (!K.includes(z) && inView({ x: q.X, y: q.Y }, z)) K.push(z); }   // 여기서도 빈터에서도 하나도 안 보일 때만 — 서버가 답하는 가장 가까운 하나(칸 물음 · 155걸음)와 거기서 보이는 것
    const det = (r) => dE(p, r) + r.lot, dE = (a, r) => Math.hypot(a.x - r.X, a.y - r.Y) / S, Tr = K.filter((r) => r.type === 'tree'), Rk = K.filter((r) => r.type === 'rock'), uniq = (L2) => [...new Set(L2)];
    const RK = nS ? uniq([...top(Rk, det, 6), ...top(Rk, (r) => r.lot, 3), ...top(Rk, (r) => dE(p, r), 3)]) : [null], TR = nW ? uniq([...top(Tr, det, 8), ...top(Tr, (r) => r.lot, 4), ...top(Tr, (r) => dE(p, r), 4), ...RK.filter(Boolean).flatMap((q) => top(Tr, (r) => Math.hypot(q.X - r.X, q.Y - r.Y), 2))]) : [];
    if ((nS && !Rk.length) || (nW && Tr.length < nW)) return null;
    const add = (b, r) => (r.type === 'tree' ? { w: Math.min(COST.wood, b.w + DIG), s: b.s } : { w: b.w, s: COST.stone });
    const run = (trips) => { let t = 0, b = b0, last = null, tb = null; for (let i = 0; i < trips.length; i++) { for (const r of trips[i]) { const d = last === null ? dist(p, r) : last === 'lot' ? r.lot : rr(last, r); t += sec(d, kg(b)); if (tb != null) tb += sec(d, kg(b)); b = add(b, r); last = r; } if (last && last !== 'lot') { const x = sec(last.lot, kg(b)); t += x; if (tb != null) tb += x; } if (i < trips.length - 1) { b = { w: 0, s: 0 }; if (tb == null) tb = 0; last = 'lot'; } } return [t, tb || 0]; };
    const best = (gen) => { let m = [Infinity, 0, null]; for (const q of gen) { const [t, tb] = run(q); if (t < m[0] && tb < 540) m = [t, tb, q]; } return m; };
    const seqs = (R1, T1) => { const o = []; for (const r of R1) { const Rr = r ? [r] : []; if (nW === 0) o.push([Rr]); else if (nW === 1) for (const a of T1) { o.push([[a, ...Rr]]); if (r) o.push([[r, a]]); } else for (const a of T1) for (const b of T1) if (a !== b) { o.push([[a, b, ...Rr]]); if (r) { o.push([[a, r, b]]); o.push([[r, a, b]]); } } } return o; };
    const all1 = seqs(RK, TR), two = []; for (const [q] of all1) for (let i = 1; i < q.length; i++) two.push([q.slice(0, i), q.slice(i)]);
    const la = best(all1), lit = nS ? best(all1.filter(([q]) => q[q.length - 1] === top(Rk, (r) => r.lot, 1)[0])) : la, nr = best(seqs(nS ? top(Rk, (r) => r.lot, 1) : [null], nW ? top(Tr, (r) => r.lot, 3) : []));
    const lotgo = (() => { const F0 = LF[pi0]; const q = nr[2] && nr[2][0]; if (!q) return Infinity; let t = sec(F0, kg(b0)), b = b0, last = 'lot'; for (const r of q) { t += sec(last === 'lot' ? r.lot : rr(last, r), kg(b)); b = add(b, r); last = r; } return t + sec(last.lot, kg(b)); })();
    return { 가글: lit[0], 가: la[0], 나: best(two)[0], 다: nr[0], 다들름: lotgo, how: la[2] && la[2][0].map((r) => (r.type === 'tree' ? '나' : '돌')).join(''), ids: la[2] && la[2][0].map((r) => r.id).join() };
  }
  function now(src, s0, bag0, rest) {
    const C = client(src), X = C.X, bag = Object.assign({}, bag0), dead = new Set(); let me = Object.assign({}, s0), held = 'a', ck = '', t = 0, st = 0, hv = 0, RA = {};
    X.__wall = wall; X.__wet = wetF; C.run(fs.readFileSync(WE, 'utf8')); C.c.simVillages = mp.vil; X.uiCfg.firstLot = { door: 2 }; X.onbJoin = { member: { vid: v.id } }; try { C.run(`onbJoin = { member: { vid: ${v.id} } }`); } catch (e) {}
    const sync = () => { const x = Math.floor((me.x - OX) / CH), y = Math.floor((me.y - OY) / CH), k = x + ',' + y + ',' + dead.size; if (k === ck) return; ck = k; C.c.resources.clear(); for (const r of all) if (!dead.has(r.id) && Math.abs(r.c[0] - x) <= A && Math.abs(r.c[1] - y) <= A) C.c.resources.set(r.id, r); };
    const ask = (k, item) => { const c = G.at(me), key = k + c + '|' + dead.size + (item || ''); if (RA[k] && RA[k].key === key) return RA[k].a; let a = null; const base = { x: me.x - OX, y: me.y - OY };
      if (k === 'tree' || k === 'rock') { let b = null, bd = 155; const fm = fromMe(me); for (const r of good) { if (r.type !== k || dead.has(r.id)) continue; if (Math.hypot(r.X - me.x, r.Y - me.y) / S - 2 > bd) continue; const d = fm(r); if (d < bd) { bd = d; b = r; } } a = b ? Object.assign(base, { ok: true, dir: DW(b.X - me.x, b.Y - me.y), steps: Math.max(1, Math.round(bd)), res: b, here: bd === 0 }) : Object.assign(base, { ok: false }); }
      else if (k === 'lot') { const d = LF[c]; a = Object.assign(base, d < Infinity ? { ok: true, dir: DW(L.x - me.x, L.y - me.y), n: Math.max(1, Math.min(9, Math.round(d))), steps: Math.max(1, Math.round(d)) } : { ok: false, shut: true }); }
      else if (k === 'pile') { const [ix, iy] = item.split('_').map(Number), z = all.find((r) => Math.floor(r.x / S) === ix && Math.floor(r.y / S) === iy), d = z ? dist(me, z) : Infinity, str = z && G.line(me, { x: z.X, y: z.Y }, 40); a = Object.assign(base, { item }, str ? { line: true, ok: true } : d < 310 ? { ok: true, dir: DW(z.X - me.x, z.Y - me.y), n: Math.max(1, Math.min(9, Math.round(d))), steps: Math.max(1, Math.round(d)) } : { ok: false }); }
      RA[k] = { key, a }; return a; };
    const inp = () => { sync(); C.input(me, Object.assign({}, bag), rest, { held, reach: ask, state: { vid: v.id, lotOk: true, lot: v.lot }, join: { member: { vid: v.id } } }); return C.run(`(() => { __o.lotSpot = (l) => onbLotSpot(conns.get('z'), l, __o.words); __o.lotFits = (l) => onbLotSpot(conns.get('z'), l, __o.words, true); __o.landWalk = (l) => onbLandWalk(conns.get('z'), l); __o.lotKeep = () => onbLotKeep || (onbLotKeep = {}); __o.nearRes = (t, q) => onbNearRes(conns.get('z'), t, q); return __o; })()`); };
    const keep = me; me = { x: L.x, y: L.y }; C.note(inp()); me = keep; ck = '';   // 들어올 때 빈터를 보았다
    const full = () => (bag.wood | 0) >= COST.wood && (bag.stone | 0) >= COST.stone, kg = () => rest + (bag.wood | 0) * W.wood + (bag.stone | 0) * W.stone, log = [];
    for (let n = 0; n < 900; n++) {
      if (full()) { const d = LF[G.at(me)]; t += sec(d, kg()); if (mulOf(kg()) < 0.6) hv += sec(d, kg()); return { why: '끝', t, st: st + d, hv, log }; }
      if (n % 6 === 0) C.note(inp()); const I = inp(), q = C.plan(I); if (!q) return { why: '칸 없음', t, log };
      if (/손에 들기/.test(q.item)) { held = /도끼/.test(q.item) ? 'a' : 'p'; continue; }
      const get = !!q.cItem; let f = null, tgt = null;
      if (get) { const k = q.cItem === 'stone' ? 'rock' : 'tree'; if (q.p.lotTour) { const id = C.run('onbTour.at.id'); tgt = all.find((z) => z.id === id); } else if (q.at) tgt = all.find((z) => !dead.has(z.id) && z.type === k && Math.hypot(z.X - q.at.x, z.Y - q.at.y) < 2); else { const a = ask(k); tgt = a && a.ok ? a.res : null; } if (!tgt) return { why: '쪽 없음', t, log, g: q.t };
        if (dist(me, tgt) <= 0) { if (k === 'tree') { bag.wood = Math.min(COST.wood, (bag.wood | 0) + DIG); dead.add(tgt.id); } else bag.stone = Math.min(COST.stone, (bag.stone | 0) + DIG); log.push((k === 'tree' ? '나' : '돌') + Math.round(t) + (process.env.IDS ? tgt.id : '')); continue; } f = F(tgt); }
      else if (/사유지 터 잡기/.test(q.item)) { f = LF; if (LF[G.at(me)] <= 0) return { why: '터에서 멈춤', t, log, g: q.t }; }
      else return { why: '딴 칸 ' + q.item, t, log };
      if (tr) console.error(n, q.p.lotTour ? 'T' : q.go ? 'G' : '-', q.at ? 'at' : 'ask', G.at(me), JSON.stringify(C.run('typeof onbTour==="undefined"?null:onbTour')||0).slice(0,150), q.item, Math.round(f[G.at(me)]), JSON.stringify(bag), Math.round(t));
      for (let h = 0; h < 2; h++) { const i = G.at(me), x = i % G.N, y = (i - x) / G.N; let b = i, bw = 0; for (const [a, c, w] of D8) { const j = (y + c) * G.N + x + a; if (x + a < 0 || y + c < 0 || x + a >= G.N || y + c >= G.N || G.bad[j] || (a && c && (G.bad[y * G.N + x + a] || G.bad[(y + c) * G.N + x]))) continue; if (f[j] + w < f[i] + 1e-3 && (b === i || f[j] < f[b])) { b = j; bw = w; } } if (b === i) { if (f[i] > 0) return { why: '길 없음', t, log }; break; } me = G.mid(b); const z = sec(bw, kg()); t += z; st += bw; if (mulOf(kg()) < 0.6) hv += z; }
    }
    return { why: '못 끝냄', t, log };
  }
  const open = (p) => { for (let r = 0; r < 14; r++) for (let a = 0; a < 16; a++) { const q = { x: p.x + Math.cos(a * Math.PI / 8) * r * S, y: p.y + Math.sin(a * Math.PI / 8) * r * S }, i = G.at(q); if (i >= 0 && !G.bad[i] && LF[i] < Infinity) return G.mid(i); } return null; };
  const home = { x: OX + v.home[0] * S + 16, y: OY + v.home[1] * S + 16 }, starts = [['마을', home], ...(process.env.FULL ? [0, 1, 2, 3] : [0, 2]).map((k) => ['둘레', { x: L.x + Math.cos(k * Math.PI / 2 + 0.6) * 15 * S, y: L.y + Math.sin(k * Math.PI / 2 + 0.6) * 15 * S }]), ...(process.env.FULL ? [0.8, 3.9] : [3.9]).map((a) => ['60걸음', { x: L.x + Math.cos(a) * 60 * S, y: L.y + Math.sin(a) * 60 * S }])], out = [];
  for (const [i, [w, p0]] of starts.entries()) { const p = open(p0); if (!p) continue; for (const bag of [{}, { wood: 1, stone: 5 }]) for (const rest of RESTS) { const o = options(p, bag, rest), ov = process.env.IDS && options(p, bag, rest, true), r = { v: v.name, w, i, b: bag.stone ? 1 : 0, rest, d: Math.round(LF[G.at(p)]), opt: o, vis: ov ? ov.가 : undefined, visIds: ov ? ov.ids : undefined, now: {} }; for (const [n, s] of SRC) r.now[n] = now(s, p, bag, rest); out.push(r); } }
  return { out };
}
mp.out.forEach((v, i) => { if (i % pn !== pi || (only && v.name !== only)) return; const o = village(v, i); if (o.none) console.log(JSON.stringify({ v: v.name, none: o.none })); else for (const r of o.out) console.log(JSON.stringify(r)); });
