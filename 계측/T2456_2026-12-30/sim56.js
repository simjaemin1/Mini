#!/usr/bin/env node
// [T2456] 온 마을 이웃 부탁(나무 · 돌) 자리마다 — 칸대로만 걷는 손님이 떠나 내고 돌아오기까지. 이웃에 닿은 때 낼 것이 가방에 있나 · 다녀오는 분 · 남은 짐(앞뒤).
//   node sim56.js <옛 70-lobby.js> <새 70-lobby.js> 이름=<route-hook.js 가 낸 json> [--kg 14] [--one 자리번호]
// 진짜: 칸 글자 · 그려진 칸의 기억(`onbIdleNote`) · 이웃 줄과 교역로 칸 · 나무 · 바위 자리(잠든 청크까지) · 짐 무게와 걸음 배수(carry.js). 흉내: 땅은 다 걸을 수 있음 · 한 그루 · 한 덩이 = 여섯 개 · 때리는 초 0 · 이웃 둘레에 안 보이면 진짜 가장 가까운 것으로 곧게 감 · 먹기 없음 · 삯 = 곡식.
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), { client } = require(path.join(ROOT, 'scripts/test-t2451-pack-fetch.js')), KG = require(path.join(ROOT, 'server/weights.js')).kgOf, CR = require(path.join(ROOT, 'server/carry.js'));
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? +A.splice(i, 2)[1] : d; }, REST = opt('--kg', 14), ONE = opt('--one', -1), [OLD, NEW, ...WS] = A, CAP = 25, SPS = 1.967, DT = 2, YIELD = 6, P32 = (q) => ({ x: q[0] * 32 + 16, y: q[1] * 32 + 16 });
const CV = CR.MOVE_CURVE, mv = (x) => { if (x <= 1) return 1; for (let i = 1; i < CV.length; i++) if (x <= CV[i][0]) return CV[i - 1][1] + (CV[i][1] - CV[i - 1][1]) * (x - CV[i - 1][0]) / (CV[i][0] - CV[i - 1][0]); return CV[CV.length - 1][1]; };
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } }, verbs: { chop: { ok: ['axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe'], make: 'crude_pick', act: '돌을 캘' } } }, W = {};
for (const k of ['wood', 'stone', 'twig', 'fiber', 'pebble', 'food']) W[k] = KG(k);
const H = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function trip(C, D, id, r, G) {
  const { X, CLK } = C, R = D.R[id + '_' + r.vid].cells, t = TC.via[r.item].res, cum = [0]; for (let i = 1; i < R.length; i++) cum.push(cum[i - 1] + H(R[i], R[i - 1]));
  const L = cum[cum.length - 1], res = new Map(); for (let i = 0; i < R.length; i += 3) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const p of G[t].get(((R[i][0] >> 5) + a) + '_' + ((R[i][1] >> 5) + b)) || []) if (!res.has(p)) res.set(p, { type: t, hp: 1, x: p[0] * 32 + 16, y: p[1] * 32 + 16, r: 0, p });
  X.conns.set('z', { resources: res, meta: {}, claims: new Map(), buildings: new Map() }); X.window.__resViewR = 1500; X.CL_BUILDING_SIZE = 32;
  C.run('onbTrip = null; onbTripAt = 0; onbMatOn = false; for (const k of Object.keys(onbTripNo)) delete onbTripNo[k]; onbRoadFood = false; if (typeof onbTripResM !== "undefined") { onbTripResM = null; onbResByM.clear(); }');
  const n = r.remain != null ? r.remain : r.qty, bag = { food: 1 }, V = { [id]: Object.assign({ name: '가' }, P32(R[0])), [r.vid]: Object.assign({ name: '나' }, P32(R[R.length - 1])) }, row = Object.assign({}, r, { rewN: Math.max(1, Math.floor(r.rewQty || 1)), rewItem: 'food', remain: n, day: undefined });
  let me = R[0].slice(), at = 0, s = 0, arr = null, done = false, seen = null, stop = 0, best = 0, chops = 0, gets = 0; const log = [];
  const walk = (to, d) => { const h = H(me, to); if (h <= d) { me = to.slice(); return d - h; } me = [me[0] + (to[0] - me[0]) * d / h, me[1] + (to[1] - me[1]) * d / h]; return 0; };
  for (; s < 5400; s += DT) {
    const kg = REST + Object.keys(bag).reduce((a, k) => a + bag[k] * (W[k] || 0), 0), m = mv(kg / CAP), near = H(me, R[0]) <= 8 ? +id : H(me, R[R.length - 1]) <= 8 ? r.vid : null;
    if (near === r.vid && arr == null) arr = { s, has: Math.floor(bag[r.item] || 0), kg }; if (near === r.vid && !seen) seen = { at: CLK.t + 1, rows: [row], nbr: [] };
    CLK.t += DT * 1000; const abs = { x: me[0] * 32 + 16, y: me[1] * 32 + 16 }; X.myAbsPredicted.x = abs.x; X.myAbsPredicted.y = abs.y;
    X.__I = Object.assign({ state: { vid: +id, firstDone: true, lotOk: true }, nearVid: near, homeOwn: true, me: abs, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => ({ wood: '나무', stone: '돌', food: '곡식' })[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: {}, bldRecipes: {}, cookRecipes: {}, foodFx: {}, weights: W, carry: { kg, cap: CAP, mv: m, rest: REST }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 80, fed: true, bag: Object.assign({}, bag), nearRes: (ty, o) => C.call('onbNearRes', X.conns.get('z'), ty, o),
      tripRes: (a, b, c) => C.call('onbTripRes', X.conns.get('z'), a, b, c), resBy: (a, b) => C.call('onbResBy', X.conns.get('z'), a, b), resView: 1500, boardFood: () => null, fishWater: () => null, day: true, vvOpenFor: +id, vvLack: [], vvNeed: null, tools: [{ id: 'a', type: 'axe', d: 9 }, { id: 'p', type: 'pickaxe', d: 9 }], held: r.item === 'wood' ? 'a' : 'p',
      boards: (v) => (v === +id ? { rows: [], nbr: [row], at: 10 } : seen), reach: (k, it) => (k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: Math.max(1, Math.round(near === r.vid || (seen && done) ? cum[at] : L - cum[at])) } : null) }, C.run('({ trip: onbTrip, tripNo: Object.assign({}, onbTripNo), tripAt: onbTripAt, roadFood: onbRoadFood })'));
    const p = C.run('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()'); if (ONE >= 0 && (!log.length || log[log.length - 1][1] !== p.item + (p.btnLabel || ''))) log.push([(s / 60).toFixed(1), p.item + (p.btnLabel || ''), me.map(Math.round).join(), Math.round(kg), Math.round(L - cum[at])]);
    if (done && near === +id) return { s, arr, ok: true, chops, gets, n, L, log, left: bag[r.item] || 0 };
    if (p && p.deliver && near === r.vid && !done) { bag[r.item] -= n; bag.food += Math.min(20, row.rewN); done = true; seen = { at: CLK.t + 1, rows: [], nbr: [] }; continue; }
    if (!p || !(p.tripStep || (p.questStep && near === r.vid))) { if (done || s > 60) return { s, arr, why: p && p.item, n, L, log }; continue; }
    if (p.btn === 'drop') { bag[p.dropLot.item] -= p.dropLot.n; continue; }
    let d = DT * SPS * m;
    if (p.questStep && !p.deliver) {   // 모으기
      let to = p.target ? [(p.target.x - 16) / 32, (p.target.y - 16) / 32] : null; if (!to) { let bd = 1e9; for (const q of D.res[t]) if (!C.gone.has(q)) { const h = H(q, me); if (h < bd) { bd = h; to = q; } } }
      if (p.tripGet) gets++; if (H(me, to) > 1.2) { walk(to, Math.min(d, H(me, to))); }
      if (H(me, to) <= 1.2) { for (const [k, o] of res) if (Math.hypot(k[0] - to[0], k[1] - to[1]) < 0.6) { res.delete(k); C.gone.add(k); break; } bag[r.item] = (bag[r.item] || 0) + YIELD; chops++; }
      continue;
    }
    const dir = done ? -1 : 1;   // 길을 따라 — 길에서 벗어났으면 가장 가까운 길 칸부터
    if (H(me, R[at]) > 6) { let bd = 1e9; for (let j = 0; j < R.length; j++) { const h = H(R[j], me); if (h < bd) { bd = h; best = j; } } at = best; }
    while (d > 0) { d = walk(R[at], d); if (d > 0) { if (at + dir < 0 || at + dir >= R.length) break; at += dir; } }
  }
  return { s, arr, why: '90분 넘음', n, L, log };
}
if (require.main === module) {
  const md = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], C = [OLD, NEW].map((f) => client(fs.readFileSync(f, 'utf8')));
  for (const w of WS) { const [name, f] = w.split('='), D = JSON.parse(fs.readFileSync(f)), G = {}, seat = [];
    for (const t of ['tree', 'rock']) { G[t] = new Map(); for (const p of D.res[t]) { const k = (p[0] >> 5) + '_' + (p[1] >> 5); if (!G[t].has(k)) G[t].set(k, []); G[t].get(k).push(p); } }
    for (const id of Object.keys(D.V)) for (const r of D.V[id].nbr) if (r.way && r.min <= 15 && TC.via[r.item] && r.rewQty >= 1 && D.R[id + '_' + r.vid]) seat.push([id, r]);
    const S = ONE >= 0 ? [seat[ONE]] : seat, O = C.map((c) => S.map(([id, r]) => { c.gone = new Set(); return trip(c, D, id, r, G); })); if (ONE >= 0) { console.log(JSON.stringify(S[0]).slice(0, 300)); O.forEach((o) => console.log(JSON.stringify(o))); continue; }
    for (const it of ['wood', 'stone']) { const ix = S.map((q, i) => (q[1].item === it ? i : -1)).filter((i) => i >= 0); if (!ix.length) continue; const Q = O.map((o) => ix.map((i) => o[i])), ok = ix.map((_, j) => j).filter((j) => Q[0][j].ok && Q[1][j].ok), df = ok.map((j) => (Q[1][j].s - Q[0][j].s) / 60);
      console.log(`| ${name} | ${it === 'wood' ? '나무' : '돌'} | ${ix.length} | ${Q.map((q) => q.filter((z) => z.arr && z.arr.has >= z.n).length).join(' → ')} | ${Q.map((q) => (md(ok.map((j) => q[j].arr.s)) / 60).toFixed(1)).join(' → ')} | ${Q.map((q) => (md(ok.map((j) => q[j].s)) / 60).toFixed(1)).join(' → ')} | ${(df.reduce((a, b) => a + b, 0) / df.length).toFixed(2)} | ${df.filter((x) => x < -0.05).length} · ${df.filter((x) => x > 0.05).length} (${Math.max(...df).toFixed(1)}) | ${Q.map((q) => q.filter((z) => !z.ok).length).join(' → ')} | ${Q.map((q) => q.reduce((a, z) => a + (z.left || 0), 0)).join(' → ')} |${Q[1].find((z) => !z.ok) ? ' ' + JSON.stringify(Object.assign({}, Q[1].find((z) => !z.ok), { log: 0 })) : ''}`); } }
}
