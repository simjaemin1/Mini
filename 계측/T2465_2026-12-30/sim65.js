#!/usr/bin/env node
// [T2465] 칸대로만 하는 손님(T2463 sim63.js)에 「무거운 짐 내려놓기」 · 집터 바닥 · 줍기 단추를 끼운 것 — 온 마을에서 내려놓기 ↔ 모으기 되돌이. 그려진 칸 그대로(onbNextPlan → onbPayPack → onbLotBtn).
//   되돌이 = 집터에 내려놓은 것(또는 덜러 되돌아간 길)과 같은 걸음에 쓸 재료를 다시 캐러 나감. loss = 바닥에 둔 품목을 또 캔 번 · trip = 재료를 구하러 나선 길에서 덜러 집터까지 되돌아간 번
//   손님 둘: 터가 막혀 붙은 칸 셋을 더 잡아야 하는 손님(fix=1) · 그냥 짓는 손님(fix=0). 딴 짐 12 kg
//   node sim65.js [-v] [--part 0/4] [--only 광산4] [--thin 3] <지도.json> 이름=<70-lobby.js> …
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), H = path.join(ROOT, 'scripts', 'test-t2435-hut-trip.js'), T = fs.readFileSync(H, 'utf8');
const M = { exports: {} }; new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('const A = say(LSRC);')).replace(/^#!.*/, '') + '\nmodule.exports = { client, G0, mulOf, bagKg, OK, HR, RCP, SM, KO, SITE, S32, DIG, OX, OY };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(H), p)) : require(p)), path.dirname(H), M);
const X = M.exports, { SITE, S32, OX, OY } = X, CHK = require(ROOT + '/server/chunk'), Z = require(ROOT + '/server/zone-config'), biome = ((Z.ZONES || Z).hanbando || {}).biome;
const av = process.argv.slice(2), take = (k) => { const i = av.indexOf(k); return i >= 0 ? av.splice(i, 2)[1] : null; }, vb = av[0] === '-v' && av.shift(), [pi, pn] = (take('--part') || '0/1').split('/').map(Number), only = take('--only'), thin = +take('--thin') || 1, mp = JSON.parse(fs.readFileSync(av.shift())), SRC = av.map((a) => a.split('=')).map(([n, f]) => [n, fs.readFileSync(f, 'utf8')]);
const CH = mp.CH, A = Math.ceil(mp.act / CH), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S32;
function world(v) {   // 빈터 한가운데를 하네스의 터 자리로 옮긴 땅
  const dx = SITE.x - v.lot.x, dy = SITE.y - v.lot.y, g = (x, y) => { const r = v.rows[Math.floor((y - dy) / S32) - v.cy + v.R]; return r ? r[Math.floor((x - dx) / S32) - v.cx + v.R] || '#' : '#'; }, L = v.res.map((r, i) => ({ id: 'r' + i, type: r[0], x0: r[1], y0: r[2], r: r[3] })), R = v.R * S32;
  for (let a = Math.floor((v.lot.x - R) / CH); a <= Math.floor((v.lot.x + R) / CH); a++) for (let b = Math.floor((v.lot.y - R) / CH); b <= Math.floor((v.lot.y + R) / CH); b++) for (const r of CHK.generateChunkResources('hanbando', biome, a, b, CH, new Map(), 100)) if (r.type === 'berry_bush') L.push({ id: `b${L.length}`, type: r.type, x0: r.x, y0: r.y, r: r.r || 0 });
  for (const r of L) { r.c = [Math.floor(r.x0 / CH), Math.floor(r.y0 / CH)]; r.x = r.x0 + dx - OX; r.y = r.y0 + dy - OY; r.hp = 10; }
  return { L, dx, dy, wall: (x, y) => { const q = g(x, y); return q === '#' || q === 'w'; }, wet: (x, y) => { const q = g(x, y); return q === 'w' || q === 'b'; } };
}
function go(src, w, s0, fix) {
  const C = X.client(src), G = X.G0({ me: { x: s0.x, y: s0.y }, bag: { wood: 2 }, tools: ['crude_axe', 'crude_pick', 'pickaxe'], held: 'crude_axe', rest: 12 }), SIDE = [[0, -2], [0, 2], [-2, 0], [2, 0]].map(([p, q]) => [-1, 0, 1].map((t) => ({ x: SITE.x + (p || t) * S32, y: SITE.y + (q || t) * S32 }))), CELL = SIDE.find((L) => L.every((q) => !w.wall(q.x, q.y))) || SIDE[0], COST = { wood: 3, stone: 2 }; let no = false, loss = 0, trip = 0, packing = false, drops = 0, claims = 0; G.floor = {}; const dead = new Set();
  C.run('this.__set = (a, b) => { isTerrainBlockedAtAbs = a; isWaterAtAbs = b; }; this.__c = conns.get("z")'); C.run('__set')(w.wall, w.wet); const c = C.run('__c'); let was = null, ck = '', sec = 0, back = 0, mix = 0, kind = null, bk = '', prev = null; const log = [];
  const near = (t) => { let b = null; for (const r of w.L) { if (r.type !== t || dead.has(r.id)) continue; const q = { x: r.x + OX, y: r.y + OY, id: r.id }, d = D(q, SITE); if (d <= 20 && (!b || d < b.d)) b = Object.assign(q, { d }); } return b; };
  C.plan2 = (g, o) => { const q = C.plan(g, o); if (!q) return q; const p = C.run('(() => { const p = onbPayPack(__I, onbNextPlan(__I)); return onbLotBtn(__I, p); })()'); return { p, base: q.noun, item: p.item, t: (p.guide || []).map((e) => (e && e.k ? `[${e.k}]` : e)).join(''), at: p.target || null, btn: p.btn || null, noun: p.noun || null }; };
  C.run('var __nr = (t, o) => onbNearRes(__c, t, o), __bs = typeof onbBushAll === "function" ? (t, n) => onbBushAll(__c, t, n) : null');
  const nr = C.run('__nr'), bs = C.run('__bs'), O = Object.assign({ nearRes: nr, nearReed: () => null }, bs ? { bushAll: bs } : {}, C.run('typeof onbHutKeep !== "undefined"') ? { hutKeep: () => C.run('onbHutKeep || (onbHutKeep = {})') } : {});
  for (let i = 0; i < 1500; i++) {
    const on = D(G.me, SITE) <= 1.4, LO = { packLot: { x: SITE.x, y: SITE.y, on }, homeOwn: G.stage != null, hutFix: (!no || G.stage != null) ? null : { left: CELL.slice(claims).map((q) => ({ x: q.x, y: q.y, in: D(q, G.me) < 0.6 })), at: { x: SITE.x, y: SITE.y, in: D(SITE, G.me) < 1.5 }, cost: COST } }; const x = Math.floor((G.me.x - w.dx) / CH), y = Math.floor((G.me.y - w.dy) / CH), k = x + ',' + y + ',' + dead.size; if (k !== ck) { ck = k; c.resources.clear(); for (const r of w.L) if (!dead.has(r.id) && Math.abs(r.c[0] - x) <= A && Math.abs(r.c[1] - y) <= A) c.resources.set(r.id, r); G.seen = { at: { tree: near('tree'), rock: near('rock') } }; }
    const q = C.plan2(G, Object.assign(LO, O)); if (!q) return { why: '칸 없음', sec, loss, trip, drops, log }; const mk = q.t.match(/제작 창에서 (\S+?)[을를] 만드십시오/);
    if (mk) { const z = X.OK[mk[1]], r = X.HR[z], co = r ? r.from : X.RCP[z].cost; for (const e of Object.keys(co)) { if ((G.bag[e] || 0) < co[e]) return { why: '재료 헛말', sec, loss, trip, drops, log }; G.bag[e] -= co[e]; } if (r) G.bag[z] = (G.bag[z] || 0) + Object.values(r.to)[0]; else G.tools.push(z); continue; }
    if (/손에 들어야/.test(q.t)) { const z = G.tools.find((e) => q.t.includes(X.KO[e] + '를 손에') || q.t.includes(X.KO[e] + '을 손에')); if (!z || G.held === z) return { why: '들기 헛말', sec, loss, trip, drops, log }; G.held = z; continue; }
    if (q.btn === 'drop') { const L = q.p.dropLot; if (!(L.n > 0) || (G.bag[L.item] || 0) < L.n) return { why: '내려놓기 헛말', sec, loss, trip, drops, log }; G.bag[L.item] -= L.n; if (on) G.floor[L.item] = (G.floor[L.item] || 0) + L.n; drops++; if (drops > 60) return { why: '맴돎', sec, loss, trip, drops, log }; log.push(`${i}:놓음 ${L.item} ${L.n}`); packing = false; continue; }
    if (q.btn === 'stash') { const L = q.p.stashLot; G.floor[L.item] -= L.n; if (!(G.floor[L.item] > 0)) delete G.floor[L.item]; G.bag[L.item] = (G.bag[L.item] || 0) + L.n; continue; }
    if (q.btn === 'claim') { for (const e of Object.keys(COST)) { if ((G.bag[e] || 0) < COST[e]) return { why: '터 헛말', sec, loss, trip, drops, log }; G.bag[e] -= COST[e]; } claims++; continue; }
    if (q.btn === 'small_hut') { if (fix && !no) { no = true; continue; } G.stage = 1; continue; }
    if (q.btn === 'hut') { const n = X.SM[G.stage].need; for (const e of Object.keys(n)) { if ((G.bag[e] || 0) < n[e]) return { why: '단계 헛말', sec, loss, trip, drops, log }; G.bag[e] -= n[e]; } if (++G.stage >= 4) return { why: '지음', sec, loss, trip, drops, log }; continue; }
    const now = (q.p.payPack && !/내 집터|움집터/.test(q.base || '')) ? '덜기' : /내 집터|움집터|움직일|움집 자리|집터에 둔/.test(q.noun || '') || q.item === '집터 넓히기' ? '집' : (q.noun || '-');
    if (now === '덜기' && !packing && was && was !== '집') { packing = true; trip++; if (trip > 30) return { why: '맴돎', sec, loss, trip, drops, log }; log.push(`${i}:덜러(${Math.round(D(G.me, SITE))}) ${JSON.stringify(G.bag)}`); } if (now !== '덜기') packing = false; was = now;
    if (process.env.TR && i > +process.env.TR && i < +process.env.TR + 12) console.log('      ', i, q.item, '|', q.noun, '|', Math.round(D(G.me, SITE)), JSON.stringify(G.bag), JSON.stringify(G.floor), (q.t || '').slice(0, 170));
    if (!q.at && q.item === '집터 넓히기') q.at = CELL.slice(claims).sort((a, b) => D(G.me, a) - D(G.me, b))[0];   // 여섯 걸음 안은 낱말로만 말한다
    if (!q.at) return { why: '쪽 없음', sec, loss, trip, drops, log, t: q.t };
    const d = D(G.me, q.at), m = X.mulOf(G.rest + X.bagKg(G.bag));
    if (now !== '집' && now !== '덜기' && d < 1.6) { const r = w.L.find((e) => !dead.has(e.id) && D({ x: e.x + OX, y: e.y + OY }, q.at) < 0.1); if (!r) return { why: '헛것', sec, loss, trip, drops, log }; const z = { tree: 'wood', rock: 'stone', berry_bush: 'fiber' }[r.type]; if ((G.floor[z] || 0) > 0) { loss++; log.push(`${i}:또 캠 ${z} 바닥 ${G.floor[z]}`); } G.bag[z] = (G.bag[z] || 0) + (z === 'fiber' ? 1 : X.DIG); if (z !== 'stone') dead.add(r.id); continue; }
    const s = Math.min(2, Math.max(d, 0.3)), a = Math.atan2(q.at.y - G.me.y, q.at.x - G.me.x); let ok = false;
    for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const nx = G.me.x + Math.cos(a + da) * s * S32, ny = G.me.y + Math.sin(a + da) * s * S32; if (!w.wall(nx, ny)) { G.me = { x: nx, y: ny }; ok = true; break; } }
    if (!ok) return { why: '막힘', sec, loss, trip, drops, log }; sec += s / (2 * m);
  }
  return { why: '못 끝냄', sec, loss, trip, drops, log };
}
const N = Object.fromEntries(SRC.map(([n]) => [n, []]));
mp.out.forEach((v, i) => { if (i % pn !== pi || (only && v.name !== only)) return; const w = world(v);
  [40, 80, 110].forEach((r, j) => { for (let k = 0; k < 6; k++) { if ((i + j + k) % thin) continue; const a = (k + j / 3) * Math.PI / 3, s = { x: SITE.x + Math.cos(a) * r * S32, y: SITE.y + Math.sin(a) * r * S32 }; if (w.wall(s.x, s.y)) continue;
    for (const fix of [1, 0]) for (const [n, src] of SRC) { const o = go(src, w, s, fix); N[n].push([v.name, r * 10 + k, o.why, Math.round(o.sec), o.loss, o.trip, fix]); if (vb) console.log('  ', n, v.name, r, k, fix, o.why, Math.round(o.sec), '또 캠', o.loss, '덜러', o.trip, o.log.slice(0, 8).join(' '), o.t || ''); } } }); });
if (process.env.JSON_OUT) fs.writeFileSync(process.env.JSON_OUT, JSON.stringify(N));
if (!process.env.JSON_OUT) require('./tab65.js')([N]);
