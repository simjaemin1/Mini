#!/usr/bin/env node
// [T2497] 온 마을 추위 셈 — 추위 2단계(또는 체력 깎는 단계)인 손님이 칸대로만 해서 몸이 데워질 때까지(추위 1단계로). 손님과 쉼터를 빈터를 가운데 두고 마주 놓음 — 네 거리(곧게 40 · 90 · 160 · 260걸음) × 네 쪽. 나무 · 걸을 수 있는 칸은 마을 지도(hut97.js 와 같음).
//   추위 = server/body.js 의 수렴(시정수 120초 · 한데 목표 1 · 불 곁 0.05 · 쉼터는 불이 늘 켜졌다고 봄 = 옛 안에 좋은 쪽) · 체력 깎임 = 깊이 비례(EXTREME_HP_COLD). 한데 목표를 1 로 둔 것은 겨울밤 꼴(낮 · 봄은 그냥 데워져 둘 다 짧다).
//   손님 꼴: 0 도끼 · 빈 가방 | 1 도끼 · 나무 3 | 2 도끼 · 낼 나무 3 | 3 벨 연장 없음 | 4 꼴 1 인데 마을 땅(빈 땅까지 20걸음) | 5 꼴 0 인데 체력 깎는 단계
//   node cold97.js <지도.json> <철> 이름=<70-lobby.js> …   (PART · OUT · ONLY · LOG=글자 수)
'use strict';
const fs = require('fs'), path = require('path'), HS = fs.readFileSync(path.join(__dirname, 'hut97.js'), 'utf8').replace(/^#!.*/, ''), cut = HS.indexOf('const stT ='), M = { exports: {} };
new Function('require', '__dirname', 'module', 'process', HS.slice(0, cut) + '\nmodule.exports = { world, X, B, D, kgOf, ROOT, mp, SRC, DW };')(require, __dirname, M, process);
const { world, X, B, D, mp, SRC, DW } = M.exports, { SITE, S32: S, OX, OY } = X, season = process.argv[3], [pi, pn] = (process.env.PART || '0/1').split('/').map(Number), LOG = +process.env.LOG || 0;
const A = Math.ceil(mp.act / mp.CH), TAU = B.CFG.COLD_TAU_SEC, AT = B.STAGE_AT.cold, HPR = B.CFG.EXTREME_HP_COLD, FIRE = B.CFG.COLD_FIRE_TARGET, BR = { item_campfire: { wood: 3, _buildType: 'campfire' } };
const stC = (v, was) => { let n = was; while (n < 3 && v >= AT[n] + 0.04) n++; while (n > 0 && v < AT[n - 1] - 0.04) n--; return n; };
function go(src, w, s0, o0) {
  const SH = o0.sh, HF = o0.hf;
  const C = X.client(src), G = X.G0({ me: { x: s0.x, y: s0.y }, bag: Object.assign({}, o0.bag), tools: o0.tools.slice(), held: o0.held || null, rest: 6 }), R = { sec: 0, hp: 0, flip: 0, fire: 0, why: '' }, dead = new Set();
  let cold = o0.cold, st = stC(cold, 0), ck = '', fire = null, last = '', cgo = false, F = null, fk = '';
  C.run('this.__set = (a, b) => { isTerrainBlockedAtAbs = a; isWaterAtAbs = b; }; this.__c = conns.get("z")'); C.run('__set')(w.wall, w.wet); const c = C.run('__c');
  C.run('var __nr = (t, o) => onbNearRes(__c, t, o), __bs = (t, n) => onbBushAll(__c, t, n)'); const nr = C.run('__nr'), bs = C.run('__bs'), NEW = C.run("typeof onbColdNote === 'function'");
  const warm = () => (fire && D(fire, G.me) <= 2) || D(G.me, SH) < 1.5, pass = (s) => { for (let t = 0; t < s; t += 0.5) { const d = Math.min(0.5, s - t); cold += ((warm() ? FIRE : 1) - cold) * (1 - Math.exp(-d / TAU)); if (cold >= AT[2]) R.hp += HPR * (cold - AT[2]) / (1 - AT[2]) * d; } R.sec += s; st = stC(cold, st); };
  const step = (f, max) => { const q = w.way(f, G.me); if (!q) return false; if (!q.P.length) return true; const m = X.mulOf(G.rest + M.exports.kgOf(G.bag)), n = Math.min(max, q.P.length), e = q.P[n - 1], d = q.steps - f[e[1] * w.N + e[0]] / 10; G.me = w.pt(...e); pass(d / (2 * m)); return true; };
  const to = (at) => { const g = w.near(at, 3); if (!g) return null; const k = g.join(); if (k !== fk) { fk = k; F = w.field([g]); } return F; };
  const ans = (f, kind, item) => { const q = w.way(f, G.me), a = { kind, item, x: G.me.x - OX, y: G.me.y - OY }; if (!q) return Object.assign(a, { ok: false }); const P = q.P; if (!P.length) return Object.assign(a, { ok: true, here: true, steps: 0 }); const e = w.pt(...P[P.length - 1]), z = w.pt(...P[Math.min(P.length, 10) - 1]); return Object.assign(a, { ok: true, dir: DW.dirWord(z.x - G.me.x, z.y - G.me.y), leg: P.length > 10 ? 10 : 0, steps: Math.round(q.steps), ex: e.x - OX, ey: e.y - OY }); };
  const end = (why) => Object.assign(R, { why });
  for (let i = 0; i < 1200 && R.sec < 1800; i++) {
    if (st < 2) return end('데움'); if (R.hp >= 100) return end('죽음');
    const x = Math.floor((G.me.x - w.dx) / mp.CH), y = Math.floor((G.me.y - w.dy) / mp.CH), k = x + ',' + y + ',' + dead.size; if (k !== ck) { ck = k; c.resources.clear(); for (const r of w.L) if (!dead.has(r.id) && Math.abs(r.c[0] - x) <= A && Math.abs(r.c[1] - y) <= A) c.resources.set(r.id, r); }
    const ind = D(G.me, SH) < 1.5, land = o0.land && Math.hypot(G.me.x - s0.x, G.me.y - s0.y) < 20 * S;
    const o = { bodyNeed: { hunger: 0, thirst: 0, cold: st }, thirst: 80, hunger: 80, winterOff: false, nearRes: nr, bushAll: bs, bldRecipes: BR, indoor: ind, coldGo: cgo, trip: o0.trip || null, litFire: () => (fire ? { x: fire.x, y: fire.y } : null), seenShelter: () => null,
      state: { vid: 1, lotOk: false, shelter: { vid: 1, x: SH.x - OX, y: SH.y - OY + 3 * S } }, join: null, myLot: null, myLot9: null, fireLand: () => !!land, fireSpot: (p, l) => { if (!land || !l) return null; const e = w.near({ x: s0.x + 21 * S * Math.cos(o0.a), y: s0.y + 21 * S * Math.sin(o0.a) }, 8); if (!e) return null; const q = w.pt(...e); return { why: '마을 땅이라', x: q.x, y: q.y, steps: Math.round(D(q, G.me)) }; },
      reach: (kind, item) => (kind === 'spot' ? ans(HF, kind, item) : null) };
    C.plan(G, o); const p = C.run('onbPayPack(__I, onbNextPlan(__I))'); if (!p) return end('칸 없음'); if (NEW) { cgo = p.payPack ? cgo : !!p.coldFire; }
    const t = (p.guide || []).map((e) => (e && e.k ? `[${e.k}]` : e)).join(''), kd = p.coldFire || p.stage === 'fire' ? 'fire' : p.item; if (/불 곁|몸 녹이기/.test(p.item)) last = ''; else { if (last && kd !== last) R.flip++; last = kd; }
    if (LOG) console.log(R.sec.toFixed(0), '추위', cold.toFixed(2), 'hp-', R.hp.toFixed(0), '쉼터', D(G.me, SH).toFixed(0), '|', p.item, '|', JSON.stringify(G.bag), '|', t.slice(0, LOG));
    if (/^손에|손에 들어야/.test(t) || /손에 들기/.test(p.item)) { const z = G.tools.find((e) => t.includes(X.KO[e])); if (!z || G.held === z) return end('들기 헛말'); G.held = z; pass(3); continue; }
    if (p.btn === 'drop') { G.bag[p.dropLot.item] -= p.dropLot.n; pass(3); continue; }
    if (p.stage === 'fire' && p.fireReady) { if (land) { const q = o.fireSpot(G.me, true), f = q && to(q); if (!p.full) return end('마을 땅 헛말'); if (!f || !step(f, 6)) return end('빈 땅 못 감'); if (w.way(f, G.me) && !w.way(f, G.me).P.length && D(G.me, s0) < 20) return end('빈 땅 모자람'); continue; } G.bag.wood -= 3; fire = { x: G.me.x, y: G.me.y }; R.fire = 1; pass(4); continue; }
    if (/불 곁으로/.test(p.item) || /몸 녹이기/.test(p.item)) { pass(2); continue; }
    if (p.item === '쉼터 안으로 들어가기') { if (!step(HF, 8)) return end('쉼터 못 감'); if (!w.way(HF, G.me).P.length) { G.me = { x: SH.x, y: SH.y }; pass(1); } continue; }
    const mk = t.match(/제작 창에서 (\S+?)[을를] 만드십시오/); if (mk) { const z = X.OK[mk[1]], co = X.RCP[z].cost; for (const e of Object.keys(co)) { if ((G.bag[e] || 0) < co[e]) return end('재료 헛말'); G.bag[e] -= co[e]; } G.tools.push(z); pass(3); continue; }
    if (!p.target) return end('쪽 없음 ' + p.item); const at = p.target;
    if (D(G.me, at) < 1.6) { const r = w.L.filter((e) => !dead.has(e.id)).map((e) => [D({ x: e.x + OX, y: e.y + OY }, at), e]).sort((a, b) => a[0] - b[0])[0]; if (!r || r[0] > 0.2) return end('헛것'); const ty = r[1].type; if (ty === 'tree') { G.bag.wood = (G.bag.wood || 0) + 6; dead.add(r[1].id); pass(5); } else if (ty === 'rock') { G.bag.pebble = (G.bag.pebble || 0) + 1; pass(1.5); } else { const e = /풀/.test(p.item + t.slice(0, 60)) && (G.bag.fiber || 0) < 2 ? 'fiber' : 'twig'; G.bag[e] = (G.bag[e] || 0) + 1; if ((G.bag.twig || 0) > 6) return end('줍기 맴돎'); pass(2); } continue; }
    const f = to(at); if (!f || !step(f, D(G.me, at) > 12 ? 6 : 2)) return end('막힘'); if (!w.way(f, G.me).P.length) G.me = { x: at.x + 20, y: at.y };
  }
  return end('못 끝냄');
}
const TRIP = { vid: 2, name: '저쪽', item: 'wood', n: 3, t: 1, steps: 400 }, AX = ['crude_axe'], KIND = [{ tools: AX, bag: {}, cold: 0.85 }, { tools: AX, held: 'crude_axe', bag: { wood: 3 }, cold: 0.85 }, { tools: AX, held: 'crude_axe', bag: { wood: 3 }, trip: TRIP, cold: 0.85 }, { tools: [], bag: {}, cold: 0.85 }, { tools: AX, bag: { wood: 3 }, land: true, cold: 0.85 }, { tools: AX, held: 'crude_axe', bag: {}, cold: 0.975 }];
const rows = []; mp.out.forEach((v, i) => { if (i % pn !== pi || (process.env.ONLY && v.name !== process.env.ONLY)) return; const w = world(v);
  for (const d of [40, 90, 160, 260]) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.3, at = (r) => w.near({ x: SITE.x + Math.cos(a) * r * S, y: SITE.y + Math.sin(a) * r * S }, 8), g = at(d / 2), h = at(-d / 2), hf = h && w.field([h]), q = g && hf && w.way(hf, w.pt(...g)); if (!q) continue;
    for (let b = 0; b < KIND.length; b++) { if (process.env.KIND && +process.env.KIND !== b) continue; const x = { v: v.name, s: season, bi: b, d, k, way: Math.round(q.steps) };
      for (const [n, src] of SRC) { if (LOG) console.log('##', n, JSON.stringify(x)); try { x[n] = go(src, w, w.pt(...g), Object.assign({ a, sh: w.pt(...h), hf }, KIND[b])); } catch (e) { x[n] = { why: '오류 ' + e.message, sec: 0, hp: 0 }; } if (LOG) console.log('=>', JSON.stringify(x[n])); } rows.push(x); } } });
if (process.env.OUT) fs.writeFileSync(process.env.OUT, rows.map((r) => JSON.stringify(r)).join('\n') + '\n'); else for (const r of rows) console.log(JSON.stringify(r));
