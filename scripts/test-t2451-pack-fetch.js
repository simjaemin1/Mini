#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2451-pack-fetch.js — 덜라고 한 짐을 곧바로 도로 가져오라고 하지 않는다 (T2451) ===
// ★왜 [지시 T2451 · 보고/T2451] 봄 어촌1 손님이 집을 지은 뒤 「떠나기 전에 짐 덜기 — 구운 쏘가리 1개」와 「둔 구운 쏘가리 가져오기 — 하루치가 안 됩니다」를 번갈아 들으며 21분을 쓰고 이웃 마을로 못 떠났다. 두 칸이 다른 자(낱개 셋 ↔ 하루치)를 읽었다.
// 클라(vm · 제품 글자): 칸대로만 하는 손님 — 단추를 누르고(진짜 `onbNextPress` 의 쪽지를 가방 · 바닥에 옮김) · 걸으라면 걷고 · 그 밖의 일이 나오면 멈춘다.
//   ① 그 순간(판 기록의 가방 · 짐 28.5 kg) — 되돌이 없이 이웃 마을로 떠남
//   ② 덜 것이 있으면 종전대로 던다(돌 · 하루치를 넘긴 먹을 것) · 덜고 난 가방이 하루치 밑이 아님 · 하루치 표가 없는 존은 종전(셋 남김)
//   ③ 훑기 — 짐을 내려놓게 하는 칸 다섯 자리 × 가방 수백: 내려놓은 것을 딴 일 없이 도로 줍게 하는 번 0
//   ④ 짐 줄 글(「집터에 내려놓고 가십시오」)도 하루치를 남김 · 두 품목을 합쳐서도
// 미끼: ㉠ 짐 덜기(떠나기 앞 · 캐기 앞)가 하루치를 안 봄 → ① ③ · ㉡ 손으로 주운 뒤 도로 내려놓기가 안 봄 → ③ · ㉢ 무거운 더미가 안 봄 → ③
// `--table [70-lobby.js 길]` = ③ 의 표만(옛 코드에 대 보기)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KG = require(path.join(ROOT, 'server/weights.js')).kgOf, KC = require(path.join(ROOT, 'server/kcal.js')), CT = require(path.join(ROOT, 'server/stone-uses.js')).CRUDE_TOOLS, HS = require(path.join(ROOT, 'server/hut-stages.js'));
const LSRC = rd('public/client/70-lobby.js'), VV = rd('public/client/52-v-village-view.js'), v0 = VV.indexOf('function vvJosa('), VVJ = VV.slice(v0, VV.indexOf('\n}\n', v0) + 3);
const KO = { food: '곡식', crucian: '붕어', mandarin: '쏘가리', barbel: '누치', grilled_crucian: '구운 붕어', grilled_mandarin: '구운 쏘가리', grilled_barbel: '구운 누치', wood: '나무', stone: '돌', twig: '잔가지', fiber: '풀', pebble: '자갈', rafter: '서까래', pillar: '기둥', thatch: '이엉', pickaxe: '곡괭이', axe: '도끼', crude_rod: '막대 낚싯대', ore_copper: '구리 광석' };
const FISH = ['crucian', 'mandarin', 'barbel'], W = {}, FX = { food: { hunger: KC.hungerOf('food') } }, CR = {};
for (const k of ['food', 'wood', 'stone', 'twig', 'fiber', 'pebble', 'rafter', 'pillar', 'thatch', ...FISH, ...FISH.map((f) => `grilled_${f}`)]) W[k] = KG(k);
for (const f of FISH) { FX[f] = { hunger: KC.hungerOf(f), hpDelta: -3 }; FX[`grilled_${f}`] = { hunger: +(KC.hungerOf(f) * KC.COOKED_FACTOR).toFixed(2) }; CR[`grilled_${f}`] = { label: `구운 ${KO[f]}`, forItem: f, cost: { [f]: 1 } }; }
const DAY = FX.food.hunger, CAP = 25, OFF = { x: 0, y: 0 }, LOT = { x: 32016, y: 32016 }, TOWN = { x: 32016 + 40 * 32, y: 32016 };
const mv = (kg) => { const P = [[1, 1], [1.15, 0.95], [1.5, 0.8], [2, 0.6], [3, 0.4]], x = kg / CAP; if (x <= 1) return 1; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 0.4; };
const kgOf = (bag) => Object.keys(bag).reduce((a, k) => a + bag[k] * (W[k] || 0), 0), dayOf = (bag) => Object.keys(bag).reduce((a, k) => a + (FISH.indexOf(k) < 0 && FX[k] ? bag[k] * FX[k].hunger : 0), 0);
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } }, verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
const NBR = { vid: 2, name: '나', item: 'wood', qty: 1, remain: 1, rewQty: 1, rewN: 1, rewItem: 'food', give: ['wood'], way: true, steps: 300, min: 6, ago: 0 };

function client(src) {
  const CLK = { t: 1e6 }, sent = [];
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} },
    myPlayerId: 'me', myAbsPredicted: { x: 0, y: 0 }, sendPrimary: (m) => sent.push(JSON.parse(J(m))), isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false, foodEffects: FX };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X);
  const call = (f, ...a) => { a.forEach((x, i) => { X[`__${i}`] = x; }); return vm.runInContext(`${f}(${a.map((_, i) => `__${i}`).join(',')})`, X); };
  return { X, CLK, sent, call, run: (s) => vm.runInContext(s, X) };
}
// 손님 하나 — S = { bag, rest(가방 밖 kg), floor: [{ id, item, count, x, y }], me, on: 자리 이름 }
const SEATS = {
  trip: { name: '이웃 마을로 떠나기 앞(짐 덜기)', I: {} },
  ore: { name: '광맥에서 캐기 앞(짐 덜기)', I: { boards: (v) => (v === 1 ? { at: 5, rows: [{ item: 'ore_copper', qty: 1, remain: 1, rewQty: 1, rewN: 1, rewItem: 'food', give: ['ore_copper'] }] } : null) } },
  tool: { name: '곡괭이를 다시 만드는 중(광석 부탁)', I: null },
  took: { name: '손으로 더미째 주운 뒤(남은 것 내려놓기)', I: {}, took: true, at: LOT },
  pay: { name: '무거운 삯(무거운 짐 내려놓기)', I: { boards: () => null }, at: LOT },
  hut: { name: '움집 짓는 중(집터에 둔 재료)', I: { homeOwn: false }, at: LOT },
};
SEATS.tool.I = SEATS.ore.I;
function guest(C, seat, S) {
  const { X, CLK, sent } = C, V = { 1: { x: TOWN.x, y: TOWN.y, name: '가' }, 2: { x: TOWN.x + 300 * 32, y: TOWN.y, name: '나' } }, R = SEATS[seat];
  const claim = { ownerPid: 'me', kind: 'personal', x: LOT.x - 48, y: LOT.y - 48, w: 96, h: 96, state: 'active' }, G = new Map(), c = { claims: new Map([['c', claim]]), groundItems: G, buildings: new Map(), meta: {} };
  X.conns.set('z', c); X.uiCfg.nextTool = TC; C.run('onbStashTook = null; onbToolPiles = []; onbLotPile = null; onbTrip = null; onbTripAt = 0; onbMatOn = false'); let gn = 0;
  const bag = Object.assign({}, S.bag), st = { me: Object.assign({}, S.me || R.at || TOWN) }, put = (item, count, x, y) => { const h = [...G.values()].find((g) => g.item === item && Math.hypot(g.x - x, g.y - y) < 64); if (h) h.count += count; else { const id = `g${++gn}`; G.set(id, { id, item, count, x, y }); } };
  for (const k of Object.keys(S.floor || {})) put(k, S.floor[k], LOT.x, LOT.y + 8);
  if (R.took) C.run(`onbStashTook = ${J(S.took || null)}`);
  const inLot = (g) => g.x >= claim.x && g.x < claim.x + 96 && g.y >= claim.y && g.y < claim.y + 96;
  const stash = () => {   // 서버 `_t2411Spots` 의 고르는 차례: 하루치에서 자른 허기가 가장 큰 더미 · 같으면 가벼운 것
    const L = [...G.values()].filter((g) => inLot(g) && FX[g.item] && !((FX[g.item].hpDelta || 0) < 0)).map((g) => ({ g, v: Math.min(DAY, g.count * FX[g.item].hunger), kg: g.count * W[g.item] })).sort((a, b) => (b.v - a.v) || (a.kg - b.kg))[0];
    if (!L) return { ok: false }; const d = Math.hypot(L.g.x - st.me.x, L.g.y - st.me.y);
    return { ok: true, place: 'lot', res: L.g.item, n: L.g.count, f: 1, skip: 0, gid: L.g.id, r: 80, x: st.me.x, y: st.me.y, gx: L.g.x, gy: L.g.y, steps: Math.max(1, Math.round(d / 32)), dir: '동쪽', around: false };
  };
  const plan = () => {
    CLK.t += 3000; X.myAbsPredicted.x = st.me.x; X.myAbsPredicted.y = st.me.y; const kg = S.rest + kgOf(bag);
    const I = Object.assign({ state: { vid: 1, contrib: 1, need: 1, firstDone: true, lotOk: true }, greet: { vid: 1, lines: ['', '', ''], quest: null }, nearVid: Math.hypot(st.me.x - TOWN.x, st.me.y - TOWN.y) < 260 ? 1 : null, homeOwn: true, me: Object.assign({}, st.me), off: OFF, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '동쪽', wordsCell: 32, wordsNear: 10,
      weights: W, bag: Object.assign({}, bag), carry: { kg, cap: CAP, mv: mv(kg), rest: S.rest }, foodFx: S.noDay ? Object.assign({}, FX, { food: undefined }) : FX, cookRecipes: CR, recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, pickaxe: { cost: { wood: 3, stone: 5 }, label: '곡괭이' }, crude_axe: { cost: CT.crude_axe.cost }, crude_pick: { cost: CT.crude_pick.cost } }, bldRecipes: {}, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 58, fed: true, tools: [{ id: 'r', type: 'crude_rod', d: 25 }, seat === 'tool' ? { id: 'c', type: 'crude_pick', d: 9 } : { id: 'p', type: 'pickaxe', d: 90 }, { id: 'a', type: 'axe', d: 90 }], held: seat === 'ore' ? 'p' : 'r',
      toolCfg: TC,
      boards: (v) => (v === 1 ? { at: 5, rows: [], nbr: [NBR] } : null), nearRes: () => null, boardFood: () => null, fishWater: () => ({ adj: true }), fishPile: { sps: 2, cookSec: 20, fishSec: 9 }, day: true, vvOpenFor: 1, lineCut: () => false, lotFloor: { half: 2 }, packLot: { x: LOT.x, y: LOT.y, on: Math.hypot(st.me.x - LOT.x, st.me.y - LOT.y) < 24 }, stash, stashTook: C.run('onbStashTook'),
      tripNo: {}, tripAt: 0, trip: null, reach: (k) => (k === 'vein' ? { ok: true, here: true, item: 'ore_copper', steps: 0, dir: '동쪽', res: 'ore_copper', pack: { w: W, max: CAP, cap: true } } : k === 'ores' ? { ok: true, item: 'ore_copper', list: { ore_copper: { walk: 1, one: 1, first: 1 } } } : k === 'food' ? { ok: false } : null) }, R.I);
    I.myLotFloor = C.call('onbMyLotFloor', c);
    if (seat === 'hut') { const L0 = HS.SMALL_STAGES[1] || {}; I.p0 = { stage: 'build', homeStep: true, item: '움집 올리기', use: { wood: 6, twig: 4 }, guide: ['재료를 모으십시오.'], target: null, L0 }; }
    let p; if (I.p0) p = I.p0; else p = C.call('onbNextPlan', I);
    p = p && C.call('onbPayPack', I, C.call('onbMineHand', p, I)); if (p) C.call('onbLotBtn', I, p);
    return { p, I };
  };
  const log = []; let back = 0; const down = {}, up = {};
  for (let n = 0; n < 24; n++) {
    const { p } = plan(); if (!p) { log.push('없음'); break; }
    if (p.btn === 'drop' || p.btn === 'stash') {
      const lot = p.btn === 'drop' ? p.dropLot : p.stashLot; sent.length = 0; C.call('onbNextPress', p.btn, lot); const m = sent[0] || {};
      if (m.type === 'drop_item') { const k = m.item, q = Math.min(m.amount, bag[k] || 0); bag[k] -= q; if (!(bag[k] > 0)) delete bag[k]; put(k, q, st.me.x, st.me.y + 12); down[k] = 1; if (up[k]) back++; log.push(`내려놓기 ${KO[k]} ${q}`); }
      else if (m.type === 'pickup_item') { const g = G.get(m.giId), q = Math.min(m.amount, g.count); g.count -= q; if (!(g.count > 0)) G.delete(g.id); bag[g.item] = (bag[g.item] || 0) + q; up[g.item] = 1; if (down[g.item]) back++; log.push(`줍기 ${KO[g.item]} ${q}`); }
      else { log.push('모르는 단추'); break; }
      if (back > 4) { log.push('…'); break; }
      continue;
    }
    if (p.packGo || p.noun === '내 집터' || (p.stash && !p.btn)) { st.me = Object.assign({}, LOT); log.push('집터로'); continue; }
    log.push(p.item); return { log, back, bag, last: p };
  }
  return { log, back, bag, last: null };
}
// ① 판 기록(봄 어촌1 2,543초) — 짐 줄 28.2 kg · 먹을 것 그대로. 가방 밖 몫 = 짐 줄 − 가방
//    ★[T2452] 기록의 나무는 5개였다 — 이제 낼 1개를 넘는 나무는 던다(test-t2452). 덜 것이 먹을 것뿐인 그 순간을 그대로 재려고 나무 1개 · 짐 줄은 같은 28.2 kg
const REC = { wood: 1, fiber: 2, twig: 3, pebble: 3, grilled_crucian: 3, grilled_barbel: 1, grilled_mandarin: 4 }, REC_KG = 28.2;
const rec = (C) => guest(C, 'trip', { bag: REC, rest: REC_KG - kgOf(REC) });
// ③ 자리마다 가방 — 구운 것 · 곡식 · 재료 · 가방 밖 몫을 촘촘히(난수 없음)
function bags(seat) {
  const out = [];
  for (const man of [0, 2, 4, 6, 9]) for (const cru of [0, 3, 8]) for (const food of [0, 1, 4]) for (const mat of [{}, { stone: 2 }, { twig: 7, rafter: 1 }]) for (const rest of [8, 16, 24]) out.push({ bag: Object.assign({}, man && { grilled_mandarin: man }, cru && { grilled_crucian: cru }, food && { food }, mat), rest });
  if (seat === 'took') return out.map((o) => Object.assign(o, { rest: o.rest + 14, took: o.bag.grilled_mandarin ? 'grilled_mandarin' : o.bag.grilled_crucian ? 'grilled_crucian' : 'food' }));
  if (seat === 'tool') return out.map((o, i) => ({ bag: Object.assign({}, o.bag, { wood: i % 11, stone: i % 13 }), rest: o.rest }));
  if (seat === 'pay') return out.filter((o) => !o.bag.food).map((o, i) => ({ bag: Object.assign({}, o.bag, { grilled_mandarin: 0, grilled_crucian: 140 + i }), rest: o.rest }));
  if (seat === 'hut') return out.map((o) => ({ bag: Object.assign({}, o.bag, { wood: o.rest }), rest: o.rest, floor: { wood: 6, twig: 4 } }));
  return out;
}
function sweep(src) {
  const C = client(src), r = {};
  for (const seat of Object.keys(SEATS)) { const o = r[seat] = { n: 0, drop: 0, back: 0, low: 0, eg: '' }; for (const S of bags(seat)) { for (const k of Object.keys(S.bag)) if (!(S.bag[k] > 0)) delete S.bag[k]; const d0 = dayOf(S.bag), g = guest(C, seat, S); o.n++; if (g.log.some((x) => /^내려놓기/.test(x))) o.drop++; if (g.back) { o.back++; if (!o.eg) o.eg = `${J(S.bag)} ${S.rest}kg → ${g.log.slice(0, 6).join(' · ')}`; } if (g.log.some((x) => /^내려놓기/.test(x)) && d0 >= DAY && dayOf(g.bag) < DAY - 1e-6) o.low++; } }
  return r;
}
if (process.argv[2] === '--table') {
  const src = process.argv[3] ? fs.readFileSync(process.argv[3], 'utf8') : LSRC, r = sweep(src);
  console.log(`그 순간: ${rec(client(src)).log.join(' · ')}`);
  for (const k of Object.keys(r)) console.log(`| ${SEATS[k].name} | ${r[k].n} | ${r[k].drop} | ${r[k].back} | ${r[k].low} | ${r[k].eg}`);
  process.exit(0);
}
if (require.main !== module) { module.exports = { client, guest }; return; }
const T = {
  now: (C) => { const g = rec(C); return g.back === 0 && g.last && /이웃 마을 부탁/.test(g.last.item); },
  all: (r) => Object.keys(r).every((k) => r[k].back === 0 && r[k].low === 0),
};
const C = client(LSRC), g1 = rec(C), txt = (p) => (p && p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('');
ok(T.now(C) && kgOf(REC) + 1 < REC_KG && dayOf(REC) >= DAY && dayOf(Object.assign({}, REC, { grilled_mandarin: 3 })) < DAY, '① 하루치에 막 찬 가방 · 짐 28.2 kg — 되돌이 없이 이웃 마을로 떠남', `${g1.log.join(' · ')} | ${txt(g1.last)}`);
const st = guest(C, 'trip', { bag: { stone: 5, grilled_mandarin: 6 }, rest: 20 }), much = guest(C, 'trip', { bag: { grilled_mandarin: 12 }, rest: 22 }), no = guest(C, 'trip', { bag: REC, rest: REC_KG - kgOf(REC), noDay: true });
ok(st.log[0] === '내려놓기 돌 5' && st.bag.grilled_mandarin === 6 && /이웃/.test(st.log[st.log.length - 1]), '② 다른 짐(돌)은 종전대로 던다', st.log.join(' · '));
ok(much.log[1] === '내려놓기 구운 쏘가리 6' && dayOf(much.bag) >= DAY && much.back === 0, '② 하루치를 넘긴 먹을 것은 집터에 두고 하루치는 진 채 떠남', `${much.log.join(' · ')} · 남은 허기 ${dayOf(much.bag).toFixed(1)}`);
ok(no.log.indexOf('내려놓기 구운 쏘가리 1') >= 0, '② 하루치 표가 없는 존은 종전(셋 남김)', no.log.join(' · '));
const R = sweep(LSRC), sum = (k) => Object.values(R).reduce((a, r) => a + r[k], 0);
ok(T.all(R) && Object.values(R).every((r) => r.drop >= 20), '③ 여섯 자리 훑기 — 내려놓은 것을 딴 일 없이 도로 줍게 하는 번 0 · 하루치를 깨는 덜기 0(자리마다 덜기가 스무 번 넘게 섬)', `${sum('n')}가방 · 덜기 ${sum('drop')} · 되돌이 ${sum('back')}`);
const line = (bag, rest) => { const kg = rest + kgOf(bag); return C.call('onbLotDrop', { lotFloor: { half: 2 }, carry: { kg, cap: CAP, mv: 0.4 }, myLotFloor: { seen: true, items: {} }, weights: W, bag, foodFx: FX, cookRecipes: CR, itemKo: (k) => KO[k] || k, toolCfg: TC, recipes: {} }, { stage: 'rest', item: '쉬어 가기', guide: [] }); };
const two = { grilled_mandarin: 7, grilled_barbel: 7 }, l2 = line(two, 60), left = Object.assign({}, two); for (const r of (l2 && l2.list) || []) left[r.k] -= r.n;
ok(l2 && l2.list.length === 2 && dayOf(left) >= DAY && line({ grilled_mandarin: 6 }, 60) === null, '④ 짐 줄 글도 두 품목을 합쳐 하루치를 남김 · 하루치뿐이면 내려놓으라 안 함', J(l2 && l2.list));

console.log('\n미끼');
const cb = (a, b) => { const x = LB.swap(LSRC, a, b); return { n: x.n, src: x.src }; };
const b1 = cb('Math.min(Math.floor(n) - Math.max(hold, ONB_PACK_FOOD), onbFoodSpare(I, k)) : Math.floor(n)', 'Math.floor(n) - Math.max(hold, ONB_PACK_FOOD) : Math.floor(n)'), b2 = cb('Math.min(Math.floor((I.bag || {})[k] || 0) - ONB_PACK_FOOD, onbFoodSpare(I, k)) : 0', 'Math.floor((I.bag || {})[k] || 0) - ONB_PACK_FOOD : 0'), b3 = cb('(I.foodFx || {})[top.k] ? onbFoodSpare(I, top.k) : Infinity', 'Infinity');
const r1 = sweep(b1.src), r2 = sweep(b2.src), r3 = sweep(b3.src), only = (r, ks) => Object.keys(r).filter((k) => r[k].back > 0).join() === ks;
ok(b1.n === 1 && !T.now(client(b1.src)) && r1.trip.back > 0 && r1.ore.back > 0, '미끼 ㉠ 짐 덜기가 하루치를 안 봄 → ① ③ 빨강 — 바꾼 자리 1곳', `${r1.trip.eg}`);
ok(b2.n === 1 && only(r2, 'took'), '미끼 ㉡ 손으로 주운 뒤 도로 내려놓기가 안 봄 → ③ 빨강 — 바꾼 자리 1곳', `${r2.took.eg}`);
ok(b3.n === 1 && only(r3, 'pay'), '미끼 ㉢ 무거운 더미가 안 봄 → ③ 빨강 — 바꾼 자리 1곳', `${r3.pay.eg}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
