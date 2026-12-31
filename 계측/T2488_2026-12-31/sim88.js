#!/usr/bin/env node
// [T2488] 온 마을 셈 — 터를 막 잡은 손님이 칸대로만 해서 움집을 다 지을 때까지: 짐에 잃은 분 · 25 kg 넘게 지고 걸은 분 · 되돌이. 칸은 그려진 그대로(onbNextPlan → onbPayPack → onbLotBtn).
//   sim65.js(하네스 손님 · 나무 · 바위 · 덤불 지도) + sim81.js(물 · 바위를 돌아가는 걸음 지도 · 물의 깎임). 풀은 여름만 덤불, 다른 철은 큰 물가 갈대(지도 · 없는 마을은 터에서 가장 먼 끝). 허기는 안 셈(T2487 몫).
//   되돌이 = ㉠ 집터 바닥에 둔 품목을 또 캠 ㉡ 집터에서 주운 품목을 쓰지 않고 도로 내려놓음 ㉢ 내려놓으러 가던 길에서 되돌아감. 손님 = 가방 넷(빈 · 자갈 · 돌 · 지난 겨울 임업1 판처럼 나무 17) × 나무 자리 여섯
//   node sim88.js <지도.json> <철> 이름=<70-lobby.js> …   (PART=0/4 · OUT=파일 · ONLY=마을 · LOG=1)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), H = path.join(ROOT, 'scripts', 'test-t2435-hut-trip.js'), T = fs.readFileSync(H, 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('const A = say(LSRC);')).replace(/^#!.*/, '') + '\nmodule.exports = { client, G0, mulOf, OK, HR, RCP, SM, KO, SITE, S32, DIG, OX, OY, W };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(H), p)) : require(p)), path.dirname(H), M);
const X = M.exports, { SITE, S32: S, OX, OY } = X, CHK = require(ROOT + '/server/chunk'), Z = require(ROOT + '/server/zone-config'), biome = ((Z.ZONES || Z).hanbando || {}).biome, DW = require(ROOT + '/public/dir-word.js'), B = require(ROOT + '/server/body.js');
const [mf, season, ...src] = process.argv.slice(2), mp = JSON.parse(fs.readFileSync(mf)), SRC = src.map((a) => a.split('=')).map(([n, f]) => [n, fs.readFileSync(f, 'utf8')]), CH = mp.CH, A = Math.ceil(mp.act / CH), HOT = season === '여름' ? 1.6 : 1, SUM = season === '여름', [pi, pn] = (process.env.PART || '0/1').split('/').map(Number), LOG = process.env.LOG;
const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S, kgOf = (b) => Object.keys(b).reduce((a, k) => a + b[k] * (X.W[k] || 0), 0);
function world(v) {
  const dx = SITE.x - v.lot.x, dy = SITE.y - v.lot.y, N = v.rows.length, ok = (i, j) => i >= 0 && j >= 0 && i < N && j < N && v.rows[j][i] !== '#' && v.rows[j][i] !== 'w', cell = (p) => [Math.floor((p.x - dx) / S) - v.cx + v.R, Math.floor((p.y - dy) / S) - v.cy + v.R], pt = (i, j) => ({ x: (i + v.cx - v.R) * S + 16 + dx, y: (j + v.cy - v.R) * S + 16 + dy });
  const field = (goals) => { const F = new Int32Array(N * N).fill(1e9), Q = [], put = (i, j, d) => { const k = j * N + i; if (d < F[k]) { F[k] = d; (Q[d] = Q[d] || []).push(k); } }; for (const [i, j] of goals) if (ok(i, j)) put(i, j, 0);
    for (let d = 0; d < Q.length; d++) for (const k of Q[d] || []) { if (F[k] !== d) continue; const i = k % N, j = (k - i) / N; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && ok(i + a, j + b) && (!(a && b) || (ok(i + a, j) && ok(i, j + b)))) put(i + a, j + b, d + (a && b ? 14 : 10)); } return F; };
  const way = (F, p) => { let [i, j] = cell(p); const d0 = F[j * N + i]; if (!(d0 < 1e9)) return null; let c = d0; const P = []; while (c > 0) { let b = null; for (let a = -1; a <= 1; a++) for (let q = -1; q <= 1; q++) { const e = F[(j + q) * N + i + a]; if ((a || q) && i + a >= 0 && i + a < N && e != null && e + (a && q ? 14 : 10) === c && (!b || e < b[0])) b = [e, i + a, j + q]; } if (!b) break; [c, i, j] = b; P.push([i, j]); } return { steps: d0 / 10, P }; };
  const near = (p, r) => { const [i, j] = cell(p); let b = null; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (ok(i + a, j + c)) { const d = Math.hypot(a, c); if (!b || d < b[0]) b = [d, i + a, j + c]; } return b && [b[1], b[2]]; };
  const L = v.res.map((r, i) => ({ id: 'r' + i, type: r[0], x0: r[1], y0: r[2], r: r[3] })), R = v.R * S;
  if (SUM) for (let a = Math.floor((v.lot.x - R) / CH); a <= Math.floor((v.lot.x + R) / CH); a++) for (let b = Math.floor((v.lot.y - R) / CH); b <= Math.floor((v.lot.y + R) / CH); b++) for (const r of CHK.generateChunkResources('hanbando', biome, a, b, CH, new Map(), 100)) if (r.type === 'berry_bush') L.push({ id: `b${L.length}`, type: r.type, x0: r.x, y0: r.y, r: r.r || 0 });
  for (const r of L) { r.c = [Math.floor(r.x0 / CH), Math.floor(r.y0 / CH)]; r.x = r.x0 + dx - OX; r.y = r.y0 + dy - OY; r.hp = 10; }
  const shore = (cs) => { const o = []; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) if (ok(i, j) && v.rows[j][i] !== 'b' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => cs.includes(v.rows[j + b][i + a]))) o.push([i, j]); return o; };
  const home = field([near(SITE, 6)]), far = () => { let b = null; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = home[j * N + i]; if (d < 1e9 && (!b || d > b[0])) b = [d, i, j]; } return b ? [[b[1], b[2]]] : []; };
  const reach = (F) => !!way(F, SITE); let reed = field(shore('w')), wat = field(shore('wb')); if (!reach(reed)) reed = field(far()); if (!reach(wat)) wat = field(far());
  const g = (x, y) => { const [i, j] = cell({ x, y }), r = v.rows[j]; return r ? r[i] || '#' : '#'; };
  return { L, dx, dy, N, cell, pt, field, way, near, home, reed, wat, wall: (x, y) => { const q = g(x, y); return q === '#' || q === 'w'; }, wet: (x, y) => { const q = g(x, y); return q === 'w' || q === 'b'; } };
}
const stT = (v, was) => { const at = B.STAGE_AT.thirst, s = 1 - v / 100; let n = was; while (n < 3 && s >= at[n] + 0.04) n++; while (n > 0 && s < at[n - 1] - 0.04) n--; return n; };
function go(src, w, s0, bag0, Th) {
  const C = X.client(src), G = X.G0({ me: { x: s0.x, y: s0.y }, bag: Object.assign({}, bag0), tools: ['crude_axe', 'crude_pick', 'pickaxe'], held: 'crude_axe', rest: 6 }); G.floor = {};
  const R = { sec: 0, slow: 0, lost: 0, loss: 0, redo: 0, turn: 0, drops: 0, why: '', low: Th }, dead = new Set(), took = {}; let st = stT(Th, 0), ck = '', packing = false, F = null, fk = '';
  C.run('this.__set = (a, b) => { isTerrainBlockedAtAbs = a; isWaterAtAbs = b; }; this.__c = conns.get("z")'); C.run('__set')(w.wall, w.wet); const c = C.run('__c');
  C.run('var __nr = (t, o) => onbNearRes(__c, t, o), __bs = (t, n) => onbBushAll(__c, t, n)'); const nr = C.run('__nr'), bs = C.run('__bs');
  const near = (t) => { let b = null; for (const r of w.L) { if (r.type !== t || dead.has(r.id)) continue; const q = { x: r.x + OX, y: r.y + OY, id: r.id }, d = D(q, SITE); if (d <= 20 && (!b || d < b.d)) b = Object.assign(q, { d }); } return b; };
  const pass = (s) => { R.sec += s; Th = Math.max(0, Th - B.decayRate(Th, 1440) * 1.05 * HOT * s); R.low = Math.min(R.low, Th); st = stT(Th, st); };
  const ans = (kind, item, f) => { const q = w.way(f, G.me), a = { kind, item, x: G.me.x - OX, y: G.me.y - OY }; if (!q) return Object.assign(a, { ok: false }); const P = q.P, e = P.length ? w.pt(...P[P.length - 1]) : G.me; if (!P.length) return Object.assign(a, { ok: true, here: true, steps: 0, ex: e.x - OX, ey: e.y - OY }); const n = Math.min(10, P.length), z = w.pt(...P[n - 1]); return Object.assign(a, { ok: true, steps: Math.round(q.steps), dir: DW.dirWord(z.x - G.me.x, z.y - G.me.y), n, ex: e.x - OX, ey: e.y - OY, around: true }); };
  const step = (f, max) => { const q = w.way(f, G.me); if (!q) return false; if (!q.P.length) return true; const kg = G.rest + kgOf(G.bag), m = X.mulOf(kg), n = Math.min(max, q.P.length), e = q.P[n - 1], d = q.steps - f[e[1] * w.N + e[0]] / 10; pass(d / (2 * m)); if (kg > 25) R.slow += d / (2 * m); R.lost += d / 2 * (1 / m - 1); G.me = w.pt(...e); return true; };
  const to = (at) => { const g = w.near(at, 3); if (!g) return null; const k = g.join(); if (k !== fk) { fk = k; F = w.field([g]); } return F; };
  const end = (why) => Object.assign(R, { why });
  for (let i = 0; i < 1500 && R.sec < 5400; i++) {
    const d0 = D(G.me, SITE), on = d0 <= 1.4, x = Math.floor((G.me.x - w.dx) / CH), y = Math.floor((G.me.y - w.dy) / CH), k = x + ',' + y + ',' + dead.size; if (k !== ck) { ck = k; c.resources.clear(); for (const r of w.L) if (!dead.has(r.id) && Math.abs(r.c[0] - x) <= A && Math.abs(r.c[1] - y) <= A) c.resources.set(r.id, r); G.seen = { at: { tree: near('tree'), rock: near('rock') } }; }
    const wd = w.way(w.wat, G.me), rd = w.way(w.reed, G.me), re = !SUM && rd && rd.steps <= 20 ? Object.assign({ d: rd.steps * S }, rd.P.length ? w.pt(...rd.P[rd.P.length - 1]) : G.me) : null, RA = ans('reed', null, w.reed);
    const o = { packLot: { x: SITE.x, y: SITE.y, on }, homeOwn: G.stage != null, lotFloor: { half: 2.5 }, bodyNeed: { hunger: 0, thirst: st, cold: 0 }, thirst: Th, hunger: 80, winterOff: !SUM, nearRes: nr, bushAll: bs, nearReed: () => re, reedWas: () => RA, hutKeep: () => C.run('onbHutKeep || (onbHutKeep = {})'),
      water: () => (wd && wd.steps < 1 ? { adj: true, x: G.me.x, y: G.me.y } : null), waterWas: () => null, reach: (kind, item) => (kind === 'reed' ? RA : kind === 'water' ? ans(kind, item, w.wat) : kind === 'spot' ? ans(kind, item, w.home) : null) };
    const p = (() => { C.plan(G, o); return C.run('(() => { const p = onbPayPack(__I, onbNextPlan(__I)); return onbLotBtn(__I, p); })()'); })(); if (!p) return end('칸 없음');
    const t = (p.guide || []).map((e) => (e && e.k ? `[${e.k}]` : e)).join('');
    if (LOG) console.log(R.sec.toFixed(0), '물', Th.toFixed(0), 'kg', (G.rest + kgOf(G.bag)).toFixed(0), '터', d0.toFixed(0), '|', p.item, p.btnLabel || p.btn || '', '|', JSON.stringify(G.bag), JSON.stringify(G.floor), '|', t.slice(0, +LOG > 1 ? +LOG : 90));
    if (p.btn === 'drop') { const L = p.dropLot; if (!(L.n > 0) || (G.bag[L.item] || 0) < L.n) return end('내려놓기 헛말'); G.bag[L.item] -= L.n; if (on) G.floor[L.item] = (G.floor[L.item] || 0) + L.n; R.drops++; if (took[L.item]) { R.redo++; took[L.item] = 0; } packing = false; pass(3); if (R.drops > 60) return end('맴돎'); continue; }
    if (p.btn === 'stash') { const L = p.stashLot; G.floor[L.item] -= L.n; if (!(G.floor[L.item] > 0)) delete G.floor[L.item]; G.bag[L.item] = (G.bag[L.item] || 0) + L.n; took[L.item] = 1; pass(3); continue; }
    if (p.btn === 'small_hut') { G.stage = 1; pass(3); continue; }
    if (p.btn === 'hut') { const n = X.SM[G.stage].need; for (const e of Object.keys(n)) { if ((G.bag[e] || 0) < n[e]) return end('단계 헛말'); G.bag[e] -= n[e]; took[e] = 0; } pass(4); if (++G.stage >= 4) return end('지음'); continue; }
    if (p.body === 'thirst') { if (wd && wd.steps < 1) { pass(6); Th = 92; st = 0; continue; } if (!step(w.wat, 8)) return end('물 못 감'); continue; }
    const mk = t.match(/제작 창에서 (\S+?)[을를] 만드십시오/);
    if (mk) { const z = X.OK[mk[1]], r = X.HR[z], co = r ? r.from : X.RCP[z].cost; for (const e of Object.keys(co)) { if ((G.bag[e] || 0) < co[e]) return end('재료 헛말'); G.bag[e] -= co[e]; took[e] = 0; } if (r) G.bag[z] = (G.bag[z] || 0) + Object.values(r.to)[0]; else G.tools.push(z); pass(3); continue; }
    if (/손에 들어야/.test(t)) { const z = G.tools.find((e) => t.includes(X.KO[e] + '를 손에') || t.includes(X.KO[e] + '을 손에')); if (!z || G.held === z) return end('들기 헛말'); G.held = z; pass(3); continue; }
    if (p.reach === 'reed' || /갈대/.test(p.noun || '') || (/갈대/.test(t) && !p.target)) { if (rd && rd.steps < 1) { if (G.floor.fiber > 0) R.loss++; G.bag.fiber = (G.bag.fiber || 0) + 1; pass(2); continue; } if (!step(w.reed, 8)) return end('갈대 못 감'); continue; }
    if (p.payPack && !packing && d0 > 3) { packing = true; R.turn++; if (R.turn > 30) return end('맴돎'); } if (!p.payPack) packing = false;
    if (/내 집터|움집터/.test(p.noun || '') && !/집터에 둔/.test(p.noun)) { const f = w.home; if (d0 > 1 && w.way(f, G.me) && w.way(f, G.me).P.length) { step(f, 8); continue; } G.me = { x: SITE.x, y: SITE.y }; pass(1); continue; }
    if (!p.target) return end('쪽 없음'); const at = p.target;
    if (/집터에 둔/.test(p.noun || '')) { if (D(G.me, at) > 2) { const f = to(at); if (!f || !step(f, 8)) return end('더미 못 감'); } else G.me = { x: at.x, y: at.y }; continue; }
    if (D(G.me, at) < 1.6) { const dd = (e) => D({ x: e.x + OX, y: e.y + OY }, at), ty = /berry_bush|덤불/.test(p.noun || t.slice(0, 20)) ? 'berry_bush' : '', r = w.L.filter((e) => !dead.has(e.id) && dd(e) < 0.1 && (!ty || e.type === ty)).sort((x, y) => dd(x) - dd(y))[0]; if (!r) return end('헛것'); const z = { tree: 'wood', rock: 'stone', berry_bush: 'fiber' }[r.type]; if ((G.floor[z] || 0) > 0) { R.loss++; if (LOG) console.log('      또 캠', z, G.floor[z]); } G.bag[z] = (G.bag[z] || 0) + (z === 'fiber' ? 1 : X.DIG); pass(z === 'fiber' ? 2 : 5); if (z !== 'stone') dead.add(r.id); continue; }
    const f = to(at); if (!f || !step(f, D(G.me, at) > 12 ? 6 : 2)) return end('막힘'); if (!w.way(f, G.me).P.length) G.me = { x: at.x + 20, y: at.y };
  }
  return end('못 끝냄');
}
const rows = []; mp.out.forEach((v, i) => { if (i % pn !== pi || (process.env.ONLY && v.name !== process.env.ONLY)) return; const w = world(v), rs = w.way(w.reed, SITE); if (!rs) { console.error('자리 없음', v.name); return; }
  for (let k = 0; k < 6; k++) for (const [bi, bag, Th] of [[0, { wood: 0, stone: 0 }, 80], [1, { wood: 5, stone: 5, pebble: 23, twig: 4 }, 45], [2, { wood: 8, stone: 10, pebble: 10 }, 60], [3, { wood: 17, stone: 5, pebble: 6, twig: 4 }, 60]]) { if ((i + k + bi) % (+process.env.THIN || 1)) continue; const a = k * Math.PI / 3, g = w.near({ x: SITE.x + Math.cos(a) * 25 * S, y: SITE.y + Math.sin(a) * 25 * S }, 6); if (!g || !w.way(w.home, w.pt(...g))) continue; const x = { v: v.name, k, bi, reed: Math.round(rs.steps) };
    for (const [n, src] of SRC) { if (LOG) console.log('##', n, JSON.stringify(x)); try { x[n] = go(src, w, w.pt(...g), bag, Th); } catch (e) { x[n] = { why: '오류 ' + e.message, sec: 0 }; } if (LOG) console.log('=>', JSON.stringify(x[n])); } rows.push(x); } });
if (process.env.OUT) fs.writeFileSync(process.env.OUT, rows.map((r) => JSON.stringify(r)).join('\n')); else require('./tab88.js').tab(rows, season, SRC.map((s) => s[0]));
