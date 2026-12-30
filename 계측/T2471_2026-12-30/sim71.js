#!/usr/bin/env node
// [T2471] T2463 sim63.js + 못 끝낸 까닭(무엇을 향하다 · 몇 걸음 앞 · 걸어서 몇 걸음) — WHY=<파일> 이면 줄마다 적는다
// [T2463] 곡괭이를 만든 자리에서 움집이 설 때까지 칸대로만 걷는 손님 — 온 마을에서 「내 집터로 가기」 ↔ 「○○ 재료 모으기」가 하나도 안 줍고 오간 번(집 ↔ 재료 · 재료 ↔ 재료). 칸 글은 제품 글자(vm).
//   땅 · 나무 · 바위 = m-<철>.json(T2445 map-hook.js) · 덤불 = 제품 씨앗 · 화면에 온 자연물 = 둘레 덩이(1,024 px)만이라 덩이 금을 넘을 때마다 바뀐다.
//   node sim63.js [-v] [--part 0/4] [--only 임업1] [--thin 3 = 자리 셋에 하나] <지도.json> 이름=<70-lobby.js> …   손님 = 빈터에서 40 · 80 · 110걸음 × 여섯 쪽 · 두 걸음마다 칸을 다시 읽음 · 갈대 없음 · 허기 80
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), H = path.join(ROOT, 'scripts', 'test-t2435-hut-trip.js'), T = fs.readFileSync(H, 'utf8');
const M = { exports: {} }; new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('const A = say(LSRC);')).replace(/^#!.*/, '') + '\nmodule.exports = { client, G0, mulOf, bagKg, OK, HR, RCP, SM, KO, SITE, S32, DIG, OX, OY };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(H), p)) : require(p)), path.dirname(H), M);
const X = M.exports, { SITE, S32, OX, OY } = X, CHK = require(ROOT + '/server/chunk'), Z = require(ROOT + '/server/zone-config'), biome = ((Z.ZONES || Z).hanbando || {}).biome;
const av = process.argv.slice(2), take = (k) => { const i = av.indexOf(k); return i >= 0 ? av.splice(i, 2)[1] : null; }, vb = av[0] === '-v' && av.shift(), [pi, pn] = (take('--part') || '0/1').split('/').map(Number), only = take('--only'), thin = +take('--thin') || 1, mp = JSON.parse(fs.readFileSync(av.shift())), SRC = av.map((a) => a.split('=')).map(([n, f]) => [n, fs.readFileSync(f, 'utf8')]);
const CH = mp.CH, A = Math.ceil(mp.act / CH), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S32;
function world(v) {   // 빈터 한가운데를 하네스의 터 자리로 옮긴 땅
  const dx = Math.round((SITE.x - v.lot.x) / S32) * S32, dy = Math.round((SITE.y - v.lot.y) / S32) * S32,   // 칸 금을 맞춘다 — 안 맞으면 길 찾기 칸과 땅 칸이 어긋난다
    g = (x, y) => { const r = v.rows[Math.floor((y - dy) / S32) - v.cy + v.R]; return r ? r[Math.floor((x - dx) / S32) - v.cx + v.R] || '#' : '#'; }, L = v.res.map((r, i) => ({ id: 'r' + i, type: r[0], x0: r[1], y0: r[2], r: r[3] })), R = v.R * S32;
  for (let a = Math.floor((v.lot.x - R) / CH); a <= Math.floor((v.lot.x + R) / CH); a++) for (let b = Math.floor((v.lot.y - R) / CH); b <= Math.floor((v.lot.y + R) / CH); b++) for (const r of CHK.generateChunkResources('hanbando', biome, a, b, CH, new Map(), 100)) if (r.type === 'berry_bush') L.push({ id: `b${L.length}`, type: r.type, x0: r.x, y0: r.y, r: r.r || 0 });
  for (const r of L) { r.c = [Math.floor(r.x0 / CH), Math.floor(r.y0 / CH)]; r.x = r.x0 + dx - OX; r.y = r.y0 + dy - OY; r.hp = 10; }
  return { L, dx, dy, wall: (x, y) => { const q = g(x, y); return q === '#' || q === 'w'; }, wet: (x, y) => { const q = g(x, y); return q === 'w' || q === 'b'; } };
}
function go(src, w, s0) {
  const C = X.client(src), G = X.G0({ me: { x: s0.x, y: s0.y }, bag: { wood: 2 }, tools: ['crude_axe', 'crude_pick', 'pickaxe'], held: 'crude_axe', rest: 25 }), dead = new Set();
  C.run('this.__set = (a, b) => { isTerrainBlockedAtAbs = a; isWaterAtAbs = b; }; this.__c = conns.get("z")'); C.run('__set')(w.wall, w.wet); const c = C.run('__c'); let still = 0, ck = '', sec = 0, back = 0, mix = 0, kind = null, bk = '', prev = null; const log = [];
  const near = (t) => { let b = null; for (const r of w.L) { if (r.type !== t || dead.has(r.id)) continue; const q = { x: r.x + OX, y: r.y + OY, id: r.id }, d = D(q, SITE); if (d <= 20 && (!b || d < b.d)) b = Object.assign(q, { d }); } return b; };
  C.run('var __nr = (t, o) => onbNearRes(__c, t, o), __bs = typeof onbBushAll === "function" ? (t, n) => onbBushAll(__c, t, n) : null');
  const nr = C.run('__nr'), bs = C.run('__bs'), rn = REED && (C.run('(w) => { globalThis.WaterE = w; }')(require(ROOT + '/public/water-e.js')), C.run('() => onbReedNear(__c)')), cut = new Map(), O = Object.assign({ nearRes: nr, nearReed: rn || (() => null) }, bs ? { bushAll: bs } : {}, C.run('typeof onbResRound === "function"') ? { resRound: (t) => C.run('(t) => onbResRound(__c, t, __I.words)')(t) } : {}, C.run('typeof onbHutKeep !== "undefined"') ? { hutKeep: () => C.run('onbHutKeep || (onbHutKeep = {})') } : {});
  if (ROUTE) { const R = route(w), key = `${Math.floor((SITE.x - OX) / 32)}_${Math.floor((SITE.y - OY) / 32)}`; let at = '', ans = null; R.reset(); O.reach = (k, it) => { if (k !== 'spot' || it !== key) return null; const c2 = Math.floor(G.me.x / 32) + ',' + Math.floor(G.me.y / 32); if (c2 !== at) { at = c2; const z = R.ask(G.me); ans = C.run('(m) => onbTurnAns(m, __I.off.x, __I.off.y)')(Object.assign({ kind: 'spot', item: key, x: G.me.x - OX, y: G.me.y - OY }, z, z.ex ? { ex: z.ex - OX, ey: z.ey - OY } : {})); } return ans; }; }
  for (let i = 0; i < 3000; i++) {
    const x = Math.floor((G.me.x - w.dx) / CH), y = Math.floor((G.me.y - w.dy) / CH), k = x + ',' + y + ',' + dead.size; if (k !== ck) { ck = k; c.resources.clear(); for (const r of w.L) if (!dead.has(r.id) && Math.abs(r.c[0] - x) <= A && Math.abs(r.c[1] - y) <= A) c.resources.set(r.id, r); G.seen = { at: { tree: near('tree'), rock: near('rock') } }; }
    const q = C.plan(G, O); if (!q) return { why: '칸 없음', sec, back, mix, log }; const mk = q.t.match(/제작 창에서 (\S+?)[을를] 만드십시오/);
    if (mk) { const z = X.OK[mk[1]], r = X.HR[z], co = r ? r.from : X.RCP[z].cost; for (const e of Object.keys(co)) { if ((G.bag[e] || 0) < co[e]) return { why: '재료 헛말', sec, back, mix, log }; G.bag[e] -= co[e]; } if (r) G.bag[z] = (G.bag[z] || 0) + Object.values(r.to)[0]; else G.tools.push(z); continue; }
    if (/손에 들어야/.test(q.t)) { const z = G.tools.find((e) => q.t.includes(X.KO[e] + '를 손에') || q.t.includes(X.KO[e] + '을 손에')); if (!z || G.held === z) return { why: '들기 헛말', sec, back, mix, log }; G.held = z; continue; }
    if (q.btn === 'small_hut') { G.stage = 1; continue; }
    if (q.btn === 'hut') { const n = X.SM[G.stage].need; for (const e of Object.keys(n)) { if ((G.bag[e] || 0) < n[e]) return { why: '단계 헛말', sec, back, mix, log }; G.bag[e] -= n[e]; } if (++G.stage >= 4) return { why: '지음', sec, back, mix, log }; continue; }
    const now = /내 집터|움집터/.test(q.noun || '') ? '집' : (q.noun || '-'), b = JSON.stringify(G.bag) + G.stage; if (b !== bk) { bk = b; prev = null; kind = null; } if (kind && now !== kind) { if (prev === now) { if (now !== '집' && kind !== '집') mix++; else back++; if (back + mix > 60) return { why: '맴돎', sec, back, mix, log }; log.push(`${i}:${now}(${Math.round(D(G.me, SITE))})`); } prev = kind; } kind = now;
    if (q.p.spotWay && q.p.where && q.p.where.dir) { q.way = q.p.where.dir; q.at = SITE; }
    if (!q.at) { const z = (q.p.guide || []).join('').match(/걸어서 닿는 [^.]*?[은는] (.+?)으로 돌아 \d+걸음입니다/); if (z && CTR[z[1]]) { q.way = z[1]; q.at = G.me; q.free = true; } }   // ★[T2471] 돌아가는 덤불 — 말한 쪽으로 걷는다
    if (!q.at) return { why: '쪽 없음', sec, back, mix, log, t: q.t, at: G.me, now };
    const d = D(G.me, q.at), m = X.mulOf(G.rest + X.bagKg(G.bag));
    if (REED && now === '갈대 물가' && d < 1.6) { G.bag.fiber = (G.bag.fiber || 0) + 1; const z = q.at.x + ',' + q.at.y, u = (cut.get(z) || 0) + 1; cut.set(z, u); if (u >= 4) { C.run('(x, y) => { onbReedDry.set(x + "," + y, Date.now()); onbReedMemo = null; }')(Math.floor(q.at.x / S32), Math.floor(q.at.y / S32)); } continue; }   // 갈대 한 자리 = 풀 넷
    if (now !== '집' && !q.free && d < 1.6) { const r = w.L.find((e) => !dead.has(e.id) && D({ x: e.x + OX, y: e.y + OY }, q.at) < 0.1); if (!r) return { why: '헛것', sec, back, mix, log }; const z = { tree: 'wood', rock: 'stone', berry_bush: 'fiber' }[r.type]; G.bag[z] = (G.bag[z] || 0) + (z === 'fiber' ? 1 : X.DIG); if (z !== 'stone') dead.add(r.id); continue; }
    const s = q.free ? 2 : Math.min(2, d), a = Math.atan2(q.at.y - G.me.y, q.at.x - G.me.x); let ok = false;
    if (ROUTE) {
      const dir = q.way || null;
      const u = dir ? CTR[dir] : null, z = u ? pace(w, G.me, u[0], u[1], s, true) : pace(w, G.me, Math.cos(a), Math.sin(a), s, true);
      if (z.g >= 0.12) { still = 0; G.me = { x: z.x, y: z.y }; sec += z.g / (2 * m); continue; }
      if (++still > 3) return { why: '막힘', sec, back, mix, log, at: G.me, to: q.at, now, t: (q.p.guide || []).join(''), d, dir }; continue;
    }
    for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const nx = G.me.x + Math.cos(a + da) * s * S32, ny = G.me.y + Math.sin(a + da) * s * S32; if (!w.wall(nx, ny)) { G.me = { x: nx, y: ny }; ok = true; break; } }
    if (!ok) return { why: '막힘', sec, back, mix, log, at: G.me, to: q.at, now, t: q.t, d }; sec += s / (2 * m);
  }
  return { why: '못 끝냄', sec, back, mix, log };
}
//   ★ 서버 답 — 집터 · 움집터까지 걷는 길(칸 물음 `spot` · T2428): 제품 `_t2424Way` 를 글자째 떼어 그 땅 위에서 돌린다. 지도 = 터에서 거꾸로 310걸음(제품 상한).
const ZS = fs.readFileSync(process.env.ZONE || path.join(ROOT, 'server/zone.js'), 'utf8'), fnOf = (n) => { const i = ZS.indexOf(`function ${n}(`), j = ZS.indexOf('\n}\n', i); return ZS.slice(i, j + 3); }, lineOf = (n) => ZS.slice(ZS.indexOf(`const ${n} =`), ZS.indexOf('\n', ZS.indexOf(`const ${n} =`)));
const DWD = require(ROOT + '/public/dir-word.js').dirWord, SPOT = +process.env.SPOT || 310, ROUTE = process.env.ROUTE !== '0';
const wayOf = new Function('isTerrainBlockedLocal', 'isBlockedByWall', '_t2358Bare', 'ZONE', 'Onboarding', `${lineOf('_T2262_STEP')}\n${lineOf('T2424_LEG')}\n${lineOf('_T2182_DV')}\nlet _t2182Kv = null;\n${fnOf('_t2182KeyVec')}\n${fnOf('_t2424At')}\n${fnOf('_t2424Way')}\nreturn _t2424Way;`);
function route(w) {
  if (w.way) return w.way; const T = (v) => Math.floor(v / S32), C = (t) => t * S32 + 16, sx = T(SITE.x), sy = T(SITE.y), W = SPOT + 3, N = 2 * W + 1, dist = new Float64Array(N * N).fill(Infinity), ox = sx - W, oy = sy - W, I = (x, y) => (y - oy) * N + x - ox, site = new Set(), B = [];
  const bl = new Int8Array(N * N), op = (x, y) => { const i = I(x, y); if (!bl[i]) bl[i] = w.wall(C(x), C(y)) ? 2 : 1; return bl[i] === 1; }, put = (d, x, y) => { const k = Math.round(d * 1000); let b = Math.floor(d * 4); (B[b] = B[b] || []).push([d, x, y]); };
  for (let y = sy - 2; y <= sy + 2; y++) for (let x = sx - 2; x <= sx + 2; x++) { let ok = true; for (let i = 0; i <= 8 && ok; i++) ok = !w.wall(SITE.x + (x - sx) * 4 * i, SITE.y + (y - sy) * 4 * i); if (ok) { site.add(x * 131072 + y); dist[I(x, y)] = 0; put(0, x, y); } }
  for (let b = 0; b < B.length; b++) for (const [d, x, y] of B[b] || []) { if (d > dist[I(x, y)] || d > SPOT) continue; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if ((!i && !j) || !op(x + i, y + j) || (i && j && !(op(x + i, y) && op(x, y + j)))) continue; const e = d + (i && j ? Math.SQRT2 : 1), k = I(x + i, y + j); if (e < dist[k] - 1e-9 && e <= SPOT) { dist[k] = e; put(e, x + i, y + j); } } }
  const F = { S: { ox, oy, N, dist }, reach: Infinity, z: SITE, site, near: 64 }, f = wayOf(w.wall, () => false, () => true, { zoneWidth: 1e9, zoneHeight: 1e9 }, { dirWord: DWD }); let said = null;
  return (w.way = { F, at: (me) => dist[I(T(me.x), T(me.y))], ask: (me) => { if (!(dist[I(T(me.x), T(me.y))] < Infinity)) return { ok: false }; const a = f(F, me.x, me.y, said); said = a.dir || null; return a; }, reset: () => { said = null; } });
}
const CTR = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, z = DWD(Math.cos(a), Math.sin(a)), o = CTR[z] = CTR[z] || [0, 0]; o[0] += Math.cos(a); o[1] += Math.sin(a); } for (const z in CTR) { const h = Math.hypot(...CTR[z]); CTR[z] = [CTR[z][0] / h, CTR[z][1] / h]; }
function pace(w, me, ux, uy, len, slide) {   // 여덟 px 씩 — 물 · 바위를 건너뛰지 않는다 → 걸은 칸
  let x = me.x, y = me.y, g = 0; for (let d = 0; d < len * S32 - 1e-6; d += 8) { const s = Math.min(8, len * S32 - d), nx = x + ux * s, ny = y + uy * s; if (!w.wall(nx, ny)) { x = nx; y = ny; g += s; } else if (slide && !w.wall(nx, y) && Math.abs(ux) > 0.05) { x = nx; g += Math.abs(ux) * s; } else if (slide && !w.wall(x, ny) && Math.abs(uy) > 0.05) { y = ny; g += Math.abs(uy) * s; } else break; }
  return { x, y, g: g / S32 }; }
function walkD(w, a, b) {   // 걷는 길(칸 · 대각은 두 곁이 다 트였을 때) — 걸음 | null
  const T = (v) => Math.floor(v / S32), sx = T(a.x), sy = T(a.y), gx = T(b.x), gy = T(b.y), M = new Map([[sx + ',' + sy, 0]]), Q = [[[sx, sy]]], C = (t) => t * S32 + 16, op = (x, y) => !w.wall(C(x), C(y));
  for (let d = 0; d < Q.length && d < 900; d++) for (const [x, y] of Q[d] || []) { if (M.get(x + ',' + y) < d) continue; if (Math.abs(x - gx) <= 1 && Math.abs(y - gy) <= 1) return Math.round(d / 2); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if ((!i && !j) || !op(x + i, y + j) || (i && j && !(op(x + i, y) && op(x, y + j)))) continue; const e = d + (i && j ? 3 : 2), k = (x + i) + ',' + (y + j); if (!(M.get(k) <= e)) { M.set(k, e); (Q[e] = Q[e] || []).push([x + i, y + j]); } } }
  return null; }
const REED = process.env.REED === '1';   // 제품 onbReedNear 로 갈대까지 — 지도가 바다와 강을 안 가르므로 바닷가 마을에서는 후하다
const FROM = process.env.FROM ? new Set(process.env.FROM.split(',').flatMap((f) => JSON.parse(fs.readFileSync(f))).map((r) => r.v + r.s)) : null;   // 앞서 못 지은 손님(WHY 파일)만
const WHY = [];
const N = Object.fromEntries(SRC.map(([n]) => [n, []]));
mp.out.forEach((v, i) => { if (i % pn !== pi || (only && v.name !== only)) return; const w = world(v);
  [40, 80, 110].forEach((r, j) => { for (let k = 0; k < 6; k++) { if ((i + j + k) % thin) continue; const a = (k + j / 3) * Math.PI / 3, s = { x: SITE.x + Math.cos(a) * r * S32, y: SITE.y + Math.sin(a) * r * S32 }; if (w.wall(s.x, s.y) || (FROM && !FROM.has(v.name + (r * 10 + k)))) continue;
    for (const [n, src] of SRC) { const o = go(src, w, s); N[n].push([v.name, r * 10 + k, o.why, Math.round(o.sec), o.back, o.mix]); if (process.env.WHY && o.why !== '지음') WHY.push({ n, v: v.name, s: r * 10 + k, why: o.why, now: o.now, t: o.t, d: o.d && Math.round(o.d), home: o.at && Math.round(D(o.at, SITE)), walk: o.to ? walkD(w, o.at, o.to) : undefined, siteWalk: o.at ? walkD(w, o.at, SITE) : undefined, start: walkD(w, s, SITE), cell: o.at && [Math.floor((o.at.x - w.dx) / S32), Math.floor((o.at.y - w.dy) / S32)] }); if (vb && (o.back + o.mix > 1 || only)) console.log('  ', n, v.name, r, k, o.why, Math.round(o.sec), '되돌이', o.back, o.mix, o.log.slice(0, 8).join(' '), o.t || ''); } } }); });
if (process.env.WHY) fs.writeFileSync(process.env.WHY, JSON.stringify(WHY));
if (process.env.JSON_OUT) fs.writeFileSync(process.env.JSON_OUT, JSON.stringify(N));
if (!process.env.JSON_OUT) require('../T2463_2026-12-30/tab63.js')([N]);
