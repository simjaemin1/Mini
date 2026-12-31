#!/usr/bin/env node
// [T2481] 온 마을 셈 — 몸(허기 · 물)을 단 손님이 칸대로만 걷는다: ㉮ 터 재료를 다 갖추고 빈터로 ㉯ 무거운 짐을 지고 제 집터로 ㉰ 촌장에게 새 부탁을 들으러. 칸은 그려진 그대로(onbNextPlan → onbPayPack).
//   node sim81.js <지도.json> <철> 이름=<70-lobby.js> … [--v 마을]   · 걷는 길은 지도(물 · 바위를 돌아감) · 몸은 서버 body.js 깎임 × 손님 판에서 본 몫 · 화덕 = 마을 한복판
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..'), HF = path.join(ROOT, 'scripts', 'test-t2436-shore-fire.js'), T = fs.readFileSync(HF, 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('  const say = (p) =>')).replace(/^#!.*/, '') + '\n return { Cx, base }; }\nmodule.exports = { clientRun };')((p) => (p.startsWith('./') ? require(path.join(path.dirname(HF), p)) : require(p)), path.dirname(HF), M);
const B = require(ROOT + '/server/body.js'), KGF = require(ROOT + '/server/weights.js').kgOfOrDefault, CV = require(ROOT + '/server/carry.js').MOVE_CURVE, DW = require(ROOT + '/public/dir-word.js'), CAP = 25, S = 32, COST = { wood: 12, stone: 8 };
const W = {}; for (const k of ['wood', 'crucian', 'grilled_crucian', 'stone']) W[k] = KGF(k);
const mul = (kg) => { const r = kg / CAP; for (let i = 0; i < CV.length; i++) if (r <= CV[i][0]) return i ? CV[i - 1][1] + (CV[i][1] - CV[i - 1][1]) * (r - CV[i - 1][0]) / (CV[i][0] - CV[i - 1][0]) : CV[0][1]; return CV[CV.length - 1][1]; };
const args = process.argv.slice(2), only = args.indexOf('--v') >= 0 ? args.splice(args.indexOf('--v'), 2)[1] : null, [mf, season, ...src] = args, mp = JSON.parse(fs.readFileSync(mf)), HOT = season === '여름' ? 1.6 : 1;
const SRC = src.map((a) => a.split('=')).map(([n, f]) => [n, M.exports.clientRun(fs.readFileSync(f, 'utf8'))]);
for (const [, C] of SRC) { C.Cx.__T = 1e12; C.Cx.Date = class extends Date { static now() { return C.Cx.__T; } }; C.Cx.sendPrimary = () => {}; C.Cx.conns.set('hanbando', { groundItems: new Map(), meta: {} }); C.Cx.worldClock = { serverNowOffset: 0, dayLengthMs: 1440000 }; }
function field(v, goals) {   // 칸마다 가장 가까운 끝까지 걸음(열째 자리) — 여덟 쪽
  const N = v.rows.length, D = new Int32Array(N * N).fill(1e9), Q = [], ok = (i, j) => i >= 0 && j >= 0 && i < N && j < N && v.rows[j][i] !== '#' && v.rows[j][i] !== 'w', put = (i, j, d) => { const k = j * N + i; if (d < D[k]) { D[k] = d; (Q[d] = Q[d] || []).push(k); } };
  for (const [i, j] of goals) put(i, j, 0);
  for (let d = 0; d < Q.length; d++) for (const k of Q[d] || []) { if (D[k] !== d) continue; const i = k % N, j = (k - i) / N; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && ok(i + a, j + b) && (!(a && b) || (ok(i + a, j) && ok(i, j + b)))) put(i + a, j + b, d + (a && b ? 14 : 10)); }
  return D;
}
const st = (ax, v, was) => { const at = B.STAGE_AT ? B.STAGE_AT[ax] : { hunger: [0.45, 0.6975, 0.89], thirst: [0.3917, 0.6654, 0.8783] }[ax], s = 1 - v / 100; let n = was; while (n < 3 && s >= at[n] + 0.04) n++; while (n > 0 && s < at[n - 1] - 0.04) n--; return n; };
function run(C, v, G, o) {
  const N = v.rows.length, X = C.Cx, R = (q) => vm.runInContext(q, X), cellOf = (p) => [Math.floor(p.x / S) - v.cx + v.R, Math.floor(p.y / S) - v.cy + v.R], pt = (i, j) => ({ x: (i + v.cx - v.R) * S + 16, y: (j + v.cy - v.R) * S + 16 }), lot = v.lot, vil = pt(...G.vil);
  R("onbShoreGo = null; onbFishGo = false; onbLotPile = null; onbPackNo = null; (typeof onbNearSaw !== 'undefined') && (onbNearSaw = {}, onbNearGo = ''); for (const k in onbReach) delete onbReach[k]"); const GI = X.conns.get('hanbando').groundItems; GI.clear();
  let me = o.me, H = o.H, Th = o.Th, t = 0, bag = Object.assign({}, o.bag), pile = null, claim = null, sh = 0, sth = 0, minH = H, minT = Th, was = '', turns = 0, lost = 0, near = 0, ate = 0; sh = st('hunger', H, 0); sth = st('thirst', Th, 0);
  const kgs = () => (o.rest || 0) + Object.keys(bag).reduce((a, k) => a + bag[k] * (W[k] || 0), 0);
  const pass = (s) => { t += s; X.__T += s * 1000; H = Math.max(0, H - B.decayRate(H, 2880) * 1.3 * s); Th = Math.max(0, Th - B.decayRate(Th, 1440) * 1.05 * HOT * s); minH = Math.min(minH, H); minT = Math.min(minT, Th); sh = st('hunger', H, sh); sth = st('thirst', Th, sth); for (const [k, g] of GI) if (X.__T - g.droppedAt > 600000) { GI.delete(k); lost += g.count; } };
  const dist = (D, p) => { const [i, j] = cellOf(p); return D[j * N + i] / 10; };
  const ways = {}, wayTo = (D, p) => { let [i, j] = cellOf(p), n = 0, a0 = i, b0 = j; const d0 = D[j * N + i]; if (d0 >= 1e9) return null; let c = d0; const path = []; while (c > 0 && n < 400) { let b = null; for (let a = -1; a <= 1; a++) for (let q = -1; q <= 1; q++) { const k = (j + q) * N + i + a, e = D[k]; if ((a || q) && e != null && e + (a && q ? 14 : 10) === c && (!b || e < b[0])) b = [e, i + a, j + q]; } if (!b) break; [c, i, j] = b; path.push([i, j]); n++; } return { steps: d0 / 10, path, end: [i, j] }; };
  const step = (D, max) => { const w = wayTo(D, me); if (!w || !w.path.length) return false; const n = Math.min(max, w.path.length), e = w.path[n - 1], s = w.steps - D[e[1] * N + e[0]] / 10; pass(s / (2 * mul(kgs()))); me = pt(...e); return true; };
  const ans = (kind, item, D) => { const w = wayTo(D, me), a = { kind, item, x: me.x, y: me.y }; if (!w) return Object.assign(a, { ok: false }); const e = pt(...w.end), n = Math.min(10, w.path.length); if (!w.path.length) return Object.assign(a, { ok: true, here: true, steps: 0, gx: e.x, gy: e.y, ex: e.x, ey: e.y }); const q = pt(...w.path[n - 1]); return Object.assign(a, { ok: true, steps: Math.round(w.steps), dir: DW.dirWord(q.x - me.x, q.y - me.y), n, gx: e.x, gy: e.y, ex: e.x, ey: e.y, around: true, bk: '화덕' }); };
  const pileF = () => (pile.F || (pile.F = field(v, [cellOf(pile)])));
  for (let i = 0; i < 400 && t < 3600; i++) {
    const kg = kgs(), inLot = Math.hypot(me.x - lot.x, me.y - lot.y) <= lot.r, dl = dist(G.lotF, me), wd = dist(G.waterF, me), we = wayTo(G.waterF, me), atV = dist(G.vilF, me) <= 6;
    if (claim != null || (o.kind === 'home' && dl <= 1.5) || (o.kind === 'vill' && atV)) {   // 다 했음 — 급한 것부터 채우고 끝
      const T0 = t; if (claim == null) claim = t; if (o.kind !== 'vill') { for (const k of ['wood', 'stone']) delete bag[k]; }
      const F0 = G.cookF || G.vilF, legs = []; if (Th < 52) legs.push('w'); if (H < 52) legs.push('c'); legs.sort((a, b) => (sth >= sh ? (a === 'w' ? -1 : 1) : (a === 'c' ? -1 : 1)));
      for (const l of legs) { step(l === 'w' ? G.waterF : F0, 9999); if (l === 'w') { Th = 90; sth = 0; } else { pass(25); H = 80; sh = 0; } }
      return { claim, end: t, minH, minT, turns, lost, why: '끝' };
    }
    const I = C.base({ at: me, H, st: sh, home: o.kind !== 'lot', winterOff: season !== '여름', axe: true, bag: Object.assign({}, bag), greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null }, nearVid: atV ? 1 : null });
    Object.assign(I, { state: { vid: 1, lotOk: o.kind !== 'vill', lot: o.kind === 'lot' ? { x: lot.x, y: lot.y, r: lot.r } : null, shelter: { vid: 1, x: vil.x, y: vil.y } }, join: { member: { vid: 1 } }, firstJoin: { cost: COST }, inv: bag, anchor: () => ({ x: vil.x, y: vil.y, name: v.name }), bodyNeed: { hunger: sh, thirst: sth, cold: 0 }, thirst: Th, hunger: H, homeOwn: o.kind === 'home', myLot: o.kind === 'home' ? { x: lot.x, y: lot.y, inside: dl < 1.5 } : null, firstLot: false,
      carry: { kg, cap: CAP, mv: mul(kg) }, weights: W, lotFloor: { half: 2.5 }, packLot: o.kind === 'home' ? { x: lot.x, y: lot.y, on: dl <= 1.5 } : null, heard: { day: 5, of: { 1: { day: o.kind === 'vill' ? 4 : 5, no: 0 } } }, myFire: null, cookHere: dist(G.cookF || G.vilF, me) <= 1.5, held: 'r1', boards: () => null, trip: null, mealGo: !!o.meal,
      water: () => (wd < 1 ? { adj: true, x: me.x, y: me.y } : we && we.steps <= 40 ? Object.assign({ d: we.steps * S, kind: 'stream' }, pt(...we.end)) : null), waterWas: () => null, fishWater: () => null, nearRes: () => null, lotSpot: null, fed: true });
    I.fishPile.sps = 2 * mul(kg); I.fishPile.st = sh;
    I.reach = (k, item) => (k === 'cook' ? ans(k, item, G.cookF || G.vilF) : k === 'water' ? ans(k, item, G.waterF) : k === 'lot' ? ans(k, item, G.lotF) : k === 'home' ? ans(k, item, G.vilF) : k === 'spot' ? ans(k, item, G.lotF) : k === 'pile' && pile ? ans(k, item, pileF()) : k === 'food' || k === 'fish' ? { ok: false } : null);
    X.myAbsPredicted = { x: me.x, y: me.y }; X.__I = I; R('__p = onbPayPack(__I, onbNextPlan(__I))'); const p = R('__p'); if (!p) return { why: '칸 없음', end: t, minH, minT, turns, lost };
    if (process.env.LOG) console.log(t.toFixed(0), 'H', H.toFixed(1), 'T', Th.toFixed(1), 'kg', kg.toFixed(0), '빈터', dl.toFixed(0), '물', wd.toFixed(0), '마을', dist(G.vilF, me).toFixed(0), '|', p.item, p.btnLabel || '', p.nearFirst || '', '|', (p.guide || []).map((q) => (q && q.k) || q).join('').slice(0, 150));
    if (o.say && p.item + (p.btnLabel || '') !== o.last) { o.last = p.item + (p.btnLabel || ''); o.say.push(`${t.toFixed(0)}초 ${p.item}${p.btnLabel ? ` [${p.btnLabel}]` : ''}`); }
    let go = '';
    if (p.btn === 'drop') { const d = p.dropLot; R('onbNextPress')('drop', d); bag[d.item] -= d.n; if (!(bag[d.item] > 0)) delete bag[d.item]; if (o.kind === 'lot') { if (!pile || Math.hypot(pile.x - me.x, pile.y - me.y) > 64) pile = { x: me.x, y: me.y }; GI.set('g' + i, { item: d.item, count: d.n, x: me.x, y: me.y, droppedAt: X.__T }); } pass(3); continue; }
    if (p.btn === 'stash' && p.stashLot) { const d = p.stashLot, g = GI.get(d.gid), n = Math.min(d.n, g.count); R('onbNextPress')('stash', d); bag[d.item] = (bag[d.item] || 0) + n; g.count -= n; if (!(g.count > 0)) GI.delete(d.gid); pass(3); continue; }
    if (p.btn === 'claim' || (p.claimStep && inLot && !/줍기|모으기/.test(p.item) && dl <= Math.max(1, lot.r / S))) { if (Object.keys(COST).every((k) => (bag[k] || 0) >= COST[k])) { pass(3); claim = t; continue; } return { why: '재료 없음 ' + p.item, end: t, minH, minT, turns, lost }; }
    if (/먹기|먹을 것 먹/.test(p.item)) { const k = bag.grilled_crucian ? 'grilled_crucian' : null; if (!k) return { why: '먹기 헛말', end: t, minH, minT, turns, lost }; bag[k]--; if (!bag[k]) delete bag[k]; H = Math.min(100, H + 14); sh = st('hunger', H, sh); ate++; pass(3); continue; }
    if (p.body === 'thirst') { if (wd < 1) { pass(6); Th = 92; sth = 0; continue; } go = 'waterF'; }
    else if (/굽기$/.test(p.item) || p.selfFood === 'cook' || p.selfFood === 'collect') { if (dist(G.cookF || G.vilF, me) <= 1.5) { const n = bag.crucian || 0; if (!n) return { why: '굽기 헛말', end: t, minH, minT, turns, lost }; delete bag.crucian; bag.grilled_crucian = (bag.grilled_crucian || 0) + n; pass(20 * n); continue; } go = G.cookF ? 'cookF' : 'vilF'; }
    else if (/내려놓은 터 재료/.test(p.item)) go = 'pile'; else if (p.payPack || p.homeStep) go = 'lotF'; else if (p.claimStep) { if (/모으기|도끼|괭이/.test(p.item)) return { why: '새로 모으기', end: t, minH, minT, turns, lost: 1 }; go = 'lotF'; } else if (p.askAgain) go = 'vilF';
    else if (o.kind === 'home') { go = 'lotF'; } else return { why: '딴 칸 ' + p.item, end: t, minH, minT, turns, lost };
    if (was && was !== go) turns++; was = go;
    if (!step(go === 'pile' ? pileF() : G[go], 8)) { if (go === 'pile') { pass(5); continue; } return { why: '못 감 ' + go, end: t, minH, minT, turns, lost }; }
  }
  return { why: '못 끝냄', end: t, minH, minT, turns, lost };
}
const rows = [], AT = process.env.SPOTS ? JSON.parse(fs.readFileSync(process.env.SPOTS)).filter((q) => q.season === season) : null;
const PART = (process.env.PART || '0/1').split('/').map(Number);
for (const v of mp.out) {
  if (mp.out.indexOf(v) % PART[1] !== PART[0]) continue;
  if (only && v.name !== only) continue;
  const N = v.rows.length, ok = (i, j) => i >= 0 && j >= 0 && i < N && j < N && v.rows[j][i] !== '#' && v.rows[j][i] !== 'w', snap = (x, y, r) => { let b = null; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (ok(x + a, y + c)) { const d = Math.hypot(a, c); if (!b || d < b[0]) b = [d, x + a, y + c]; } return b && [b[1], b[2]]; };
  const L = snap(Math.floor(v.lot.x / S) - v.cx + v.R, Math.floor(v.lot.y / S) - v.cy + v.R, 6), V = snap(v.home[0] - v.cx + v.R, v.home[1] - v.cy + v.R, 6); if (!L || !V) { console.error('자리 없음', v.name); continue; }
  const wet = []; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) if (ok(i, j) && v.rows[j][i] !== 'b' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => 'wb'.includes(v.rows[j + b][i + a]))) wet.push([i, j]);
  if (!wet.length) for (const [i, j] of [[110, 0], [-110, 0], [0, 110], [0, -110]]) { const q = snap(V[0] + i, V[1] + j, 5); if (q) { wet.push(q); break; } }   // 지도에 물이 없는 다섯 마을(광산1 · 임업1 · 임업4 · 농촌9 · 농촌10) — 마을에서 110걸음 밖에 물이 있다고 본다
  const G = { vil: V, lotF: field(v, [L]), vilF: field(v, [V]), waterF: field(v, wet) };
  if (AT) { for (const q of AT.filter((q) => q.v === v.name)) { const loc = (p) => [p[0] - v.cx + v.R, p[1] - v.cy + v.R], sn = (p) => snap(...loc(p), 4), m = sn(q.me), F = Object.assign({}, G, q.cook ? { cookF: field(v, [sn(q.cook)]) } : {}, q.lot ? { lotF: field(v, [sn(q.lot)]) } : {}, q.water ? { waterF: field(v, [sn(q.water)]) } : {}), me = { x: (m[0] + v.cx - v.R) * S + 16, y: (m[1] + v.cy - v.R) * S + 16 }, at = (D) => Math.round(D[m[1] * N + m[0]] / 10), V2 = q.lot ? Object.assign({}, v, { lot: { x: q.lot[0] * S + 16, y: q.lot[1] * S + 16, r: v.lot.r } }) : v;
      console.log(`\n■ ${season} ${v.name} ${q.min}분 (${q.kind}) — ${{ lot: '빈터', home: '집터', vill: '마을' }[q.kind]} ${at(q.kind === 'vill' ? F.vilF : F.lotF)}걸음 · 먹을 것 ${at(F.cookF || F.vilF)} · 물 ${at(F.waterF)} · 허기 ${q.H} · 물 ${q.Th}`);
      for (const [n, C] of SRC) { const o = { kind: q.kind, me, H: q.H, Th: q.Th, bag: q.bag, rest: q.rest || 0, meal: true, say: [] }, r = run(C, V2, F, o); console.log(`  ${n}: ${r.why} · 닿은 때 ${r.claim == null ? '-' : r.claim.toFixed(0) + '초'} · 몸까지 ${r.end.toFixed(0)}초 · 낮은 허기 ${r.minH.toFixed(1)} · 낮은 물 ${r.minT.toFixed(1)} | ${o.say.join(' → ')}`); } } continue; }
  for (const kind of ['lot', 'home', 'vill']) { const c = kind === 'vill' ? V : L;
    for (const r of [4, 15, 35, 70, 120, 200]) for (let a = 0; a < 6; a++) {
      const an = a * Math.PI / 3 + r, q = snap(c[0] + Math.round(Math.cos(an) * r), c[1] + Math.round(Math.sin(an) * r), 5); if (!q || [G.lotF, G.vilF].concat(wet.length ? [G.waterF] : []).some((D) => !(D[q[1] * N + q[0]] < 1e9))) continue;
      const me = { x: (q[0] + v.cx - v.R) * S + 16, y: (q[1] + v.cy - v.R) * S + 16 };
      for (const [H, Th] of [[50.5, 75], [70, 29.2], [50.5, 40], [53, 31]]) {
        const o = { kind, me, H, Th, bag: kind === 'vill' ? { crucian: 3 } : { wood: 12, stone: 8, crucian: 3 }, rest: 3, meal: H < 51 };
        const x = { v: v.name, kind, r, a, H, Th, q: [G.lotF, G.vilF, G.waterF].map((D) => Math.round(D[q[1] * N + q[0]] / 10)) }; for (const [n, C] of SRC) { if (process.env.LOG) console.log('##', n, JSON.stringify(x)); x[n] = run(C, v, G, o); } rows.push(x);
      }
    } }
}
if (AT) process.exit(0);
if (process.env.OUT) fs.writeFileSync(process.env.OUT, rows.map((r) => JSON.stringify(r)).join('\n'));
if (!process.env.OUT) require('./tab81.js').tab(rows, season, SRC.map((s) => s[0]));
