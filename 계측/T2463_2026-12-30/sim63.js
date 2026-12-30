#!/usr/bin/env node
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
  const dx = SITE.x - v.lot.x, dy = SITE.y - v.lot.y, g = (x, y) => { const r = v.rows[Math.floor((y - dy) / S32) - v.cy + v.R]; return r ? r[Math.floor((x - dx) / S32) - v.cx + v.R] || '#' : '#'; }, L = v.res.map((r, i) => ({ id: 'r' + i, type: r[0], x0: r[1], y0: r[2], r: r[3] })), R = v.R * S32;
  for (let a = Math.floor((v.lot.x - R) / CH); a <= Math.floor((v.lot.x + R) / CH); a++) for (let b = Math.floor((v.lot.y - R) / CH); b <= Math.floor((v.lot.y + R) / CH); b++) for (const r of CHK.generateChunkResources('hanbando', biome, a, b, CH, new Map(), 100)) if (r.type === 'berry_bush') L.push({ id: `b${L.length}`, type: r.type, x0: r.x, y0: r.y, r: r.r || 0 });
  for (const r of L) { r.c = [Math.floor(r.x0 / CH), Math.floor(r.y0 / CH)]; r.x = r.x0 + dx - OX; r.y = r.y0 + dy - OY; r.hp = 10; }
  return { L, dx, dy, wall: (x, y) => { const q = g(x, y); return q === '#' || q === 'w'; }, wet: (x, y) => { const q = g(x, y); return q === 'w' || q === 'b'; } };
}
function go(src, w, s0) {
  const C = X.client(src), G = X.G0({ me: { x: s0.x, y: s0.y }, bag: { wood: 2 }, tools: ['crude_axe', 'crude_pick', 'pickaxe'], held: 'crude_axe', rest: 25 }), dead = new Set();
  C.run('this.__set = (a, b) => { isTerrainBlockedAtAbs = a; isWaterAtAbs = b; }; this.__c = conns.get("z")'); C.run('__set')(w.wall, w.wet); const c = C.run('__c'); let ck = '', sec = 0, back = 0, mix = 0, kind = null, bk = '', prev = null; const log = [];
  const near = (t) => { let b = null; for (const r of w.L) { if (r.type !== t || dead.has(r.id)) continue; const q = { x: r.x + OX, y: r.y + OY, id: r.id }, d = D(q, SITE); if (d <= 20 && (!b || d < b.d)) b = Object.assign(q, { d }); } return b; };
  C.run('var __nr = (t, o) => onbNearRes(__c, t, o), __bs = typeof onbBushAll === "function" ? (t, n) => onbBushAll(__c, t, n) : null');
  const nr = C.run('__nr'), bs = C.run('__bs'), O = Object.assign({ nearRes: nr, nearReed: () => null }, bs ? { bushAll: bs } : {}, C.run('typeof onbHutKeep !== "undefined"') ? { hutKeep: () => C.run('onbHutKeep || (onbHutKeep = {})') } : {});
  for (let i = 0; i < 1500; i++) {
    const x = Math.floor((G.me.x - w.dx) / CH), y = Math.floor((G.me.y - w.dy) / CH), k = x + ',' + y + ',' + dead.size; if (k !== ck) { ck = k; c.resources.clear(); for (const r of w.L) if (!dead.has(r.id) && Math.abs(r.c[0] - x) <= A && Math.abs(r.c[1] - y) <= A) c.resources.set(r.id, r); G.seen = { at: { tree: near('tree'), rock: near('rock') } }; }
    const q = C.plan(G, O); if (!q) return { why: '칸 없음', sec, back, mix, log }; const mk = q.t.match(/제작 창에서 (\S+?)[을를] 만드십시오/);
    if (mk) { const z = X.OK[mk[1]], r = X.HR[z], co = r ? r.from : X.RCP[z].cost; for (const e of Object.keys(co)) { if ((G.bag[e] || 0) < co[e]) return { why: '재료 헛말', sec, back, mix, log }; G.bag[e] -= co[e]; } if (r) G.bag[z] = (G.bag[z] || 0) + Object.values(r.to)[0]; else G.tools.push(z); continue; }
    if (/손에 들어야/.test(q.t)) { const z = G.tools.find((e) => q.t.includes(X.KO[e] + '를 손에') || q.t.includes(X.KO[e] + '을 손에')); if (!z || G.held === z) return { why: '들기 헛말', sec, back, mix, log }; G.held = z; continue; }
    if (q.btn === 'small_hut') { G.stage = 1; continue; }
    if (q.btn === 'hut') { const n = X.SM[G.stage].need; for (const e of Object.keys(n)) { if ((G.bag[e] || 0) < n[e]) return { why: '단계 헛말', sec, back, mix, log }; G.bag[e] -= n[e]; } if (++G.stage >= 4) return { why: '지음', sec, back, mix, log }; continue; }
    const now = /내 집터|움집터/.test(q.noun || '') ? '집' : (q.noun || '-'), b = JSON.stringify(G.bag) + G.stage; if (b !== bk) { bk = b; prev = null; kind = null; } if (kind && now !== kind) { if (prev === now) { if (now !== '집' && kind !== '집') mix++; else back++; if (back + mix > 60) return { why: '맴돎', sec, back, mix, log }; log.push(`${i}:${now}(${Math.round(D(G.me, SITE))})`); } prev = kind; } kind = now;
    if (!q.at) return { why: '쪽 없음', sec, back, mix, log, t: q.t };
    const d = D(G.me, q.at), m = X.mulOf(G.rest + X.bagKg(G.bag));
    if (now !== '집' && d < 1.6) { const r = w.L.find((e) => !dead.has(e.id) && D({ x: e.x + OX, y: e.y + OY }, q.at) < 0.1); if (!r) return { why: '헛것', sec, back, mix, log }; const z = { tree: 'wood', rock: 'stone', berry_bush: 'fiber' }[r.type]; G.bag[z] = (G.bag[z] || 0) + (z === 'fiber' ? 1 : X.DIG); if (z !== 'stone') dead.add(r.id); continue; }
    const s = Math.min(2, d), a = Math.atan2(q.at.y - G.me.y, q.at.x - G.me.x); let ok = false;
    for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const nx = G.me.x + Math.cos(a + da) * s * S32, ny = G.me.y + Math.sin(a + da) * s * S32; if (!w.wall(nx, ny)) { G.me = { x: nx, y: ny }; ok = true; break; } }
    if (!ok) return { why: '막힘', sec, back, mix, log }; sec += s / (2 * m);
  }
  return { why: '못 끝냄', sec, back, mix, log };
}
const N = Object.fromEntries(SRC.map(([n]) => [n, []]));
mp.out.forEach((v, i) => { if (i % pn !== pi || (only && v.name !== only)) return; const w = world(v);
  [40, 80, 110].forEach((r, j) => { for (let k = 0; k < 6; k++) { if ((i + j + k) % thin) continue; const a = (k + j / 3) * Math.PI / 3, s = { x: SITE.x + Math.cos(a) * r * S32, y: SITE.y + Math.sin(a) * r * S32 }; if (w.wall(s.x, s.y)) continue;
    for (const [n, src] of SRC) { const o = go(src, w, s); N[n].push([v.name, r * 10 + k, o.why, Math.round(o.sec), o.back, o.mix]); if (vb && (o.back + o.mix > 1 || only)) console.log('  ', n, v.name, r, k, o.why, Math.round(o.sec), '되돌이', o.back, o.mix, o.log.slice(0, 8).join(' '), o.t || ''); } } }); });
if (process.env.JSON_OUT) fs.writeFileSync(process.env.JSON_OUT, JSON.stringify(N));
require('./tab63.js')([N]);
