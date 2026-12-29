#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2452-trip-road.js — 이웃 마을로 가는 길에 새지 않는다 · 낼 만큼만 지고 간다 (T2452) ===
// ★왜 [지시 T2452 · 보고/T2452] 봄 어촌1 손님이 하루치를 채워 떠났는데 길에서 한 마리 먹자마자 「가방의 먹을 것이 하루치가 안 됩니다」로 약초 · 낚시에 6분을 썼다. 이웃이 바란 나무는 1개인데 5개를 지고 떠났다.
// 클라(vm · 제품 글자): 그려진 칸을 보고 적는 기억(`onbIdleNote`)까지 제품 그대로.
//   ① 그 순간(판 기록 2,446초의 가방 · 배고픔 알림 없음) — 가던 길
//   ② 떠나기 전 하루치가 모자라면 채운 뒤 떠남 · 길에서 배고프면 가방의 것을 먹고 이어 감
//   ③ 길에서 배고픈데 가방이 비었으면 마련 · 시작했으면 알림이 가셔도 하루치까지 · 그 뒤 또 밑으로 가도 걷기
//   ④ 돌아오는 길도 — 그 이웃에서 채우고 돌아섬 · 돌아선 뒤에는 안 샘
//   ⑤ 짐 덜기 — 낼 1개만 지키고 나무를 던다 · 낼 만큼뿐이면 안 던다 · 던 것을 도로 줍게 안 함 · 받는 꼴이 여럿이면 합쳐서
// 미끼: ㉠ 길 위에서도 하루치를 물음 → ① · ㉡ 부탁받은 품목을 다 지킴 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait'), { client, guest } = require('./test-t2451-pack-fetch.js');
const ROOT = path.join(__dirname, '..'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const KC = require(path.join(ROOT, 'server/kcal.js')), KG = require(path.join(ROOT, 'server/weights.js')).kgOf;
const FISH = ['crucian', 'mandarin', 'barbel', 'minnow'], FX = { food: { hunger: KC.hungerOf('food') } }, CR = {}, DAY = FX.food.hunger;
for (const f of FISH) { FX[f] = { hunger: KC.hungerOf(f), hpDelta: -3 }; FX[`grilled_${f}`] = { hunger: +(KC.hungerOf(f) * KC.COOKED_FACTOR).toFixed(2) }; CR[`grilled_${f}`] = { label: `구운 ${f}`, forItem: f, cost: { [f]: 1 } }; }
const dayOf = (b) => Object.keys(b).reduce((a, k) => a + (FISH.indexOf(k) < 0 && FX[k] ? b[k] * FX[k].hunger : 0), 0);
const REC = { wood: 2, fiber: 2, twig: 8, pebble: 6, grilled_mandarin: 1, minnow: 5, grilled_barbel: 2, grilled_crucian: 5, rafter: 1 };   // 판 기록 2,446초
const FULL = Object.assign({}, REC, { grilled_mandarin: 9 }), V = { 1: { x: 32016, y: 32016, name: '가' }, 2: { x: 32016 + 700 * 32, y: 32016, name: '나' } };
const NBR = { vid: 2, name: '나', item: 'wood', qty: 1, remain: 1, rewQty: 1, rewN: 1, rewItem: 'food', give: ['wood'], way: true, steps: 700, min: 6, ago: 0 };
const TC = { bare: { twig: ['berry_bush'] }, via: { wood: { verb: 'chop', res: 'tree' } }, verbs: { chop: { ok: ['axe'], make: 'crude_axe', act: '나무를 벨' } } };
function road(C) {   // go({ near, bag, hu, there }) → 칸 이름
  const { X, CLK } = C; C.run('onbTrip = null; onbTripAt = 0; onbMatOn = false; if (typeof onbRoadFood !== "undefined") onbRoadFood = false;');
  return (o) => {
    CLK.t += 1000; const me = { x: 32016 + (o.near === 1 ? 0 : o.near === 2 ? 700 * 32 : 300 * 32), y: 32016 };
    X.__I = Object.assign({ state: { vid: 1, firstDone: true, lotOk: true }, nearVid: o.near == null ? null : o.near, homeOwn: true, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: { crude_rod: { label: '막대 낚싯대', cost: { twig: 2 } } }, bldRecipes: {}, cookRecipes: CR, foodFx: FX,
      bodyNeed: { thirst: 0, hunger: o.hu || 0, cold: 0 }, hunger: o.hu ? 45 : 58, fed: true, bag: o.bag, nearRes: () => null, boardFood: () => null, fishWater: () => ({ adj: true }), day: true, vvOpenFor: 1, vvLack: [], vvNeed: null, tools: [{ id: 'r', type: 'crude_rod', d: 9 }], held: 'r',
      boards: (v) => (v === 1 ? { rows: [], nbr: [NBR], at: 10 } : o.there ? { rows: o.there, nbr: [], at: CLK.t } : null), reach: (k, it) => (k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: 300 } : k === 'food' ? { ok: false } : null) }, C.run('({ trip: onbTrip, tripNo: {}, tripAt: onbTripAt, roadFood: typeof onbRoadFood !== "undefined" && onbRoadFood })'));
    const p = C.run('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()') || {}; return p.item;
  };
}
const GO = '나 마을로 가기', BACK = '가 마을로 돌아가기', ASK = '이웃 마을 부탁 — 나', cat = (re, xs) => xs.every((x) => re.test(x)), FOOD = /낚기|굽기|모닥불|모으기/;
const now = (src) => { const g = road(client(src)); return [g({ near: 1, bag: FULL }), g({ bag: FULL }), g({ bag: REC }), g({ bag: Object.assign({}, REC, { grilled_crucian: 1 }) })]; };
const G = (r) => r.join('|') === [ASK, GO, GO, GO].join('|');
const load = (src) => { const g = guest(client(src), 'trip', { bag: { wood: 5, grilled_mandarin: 9 }, rest: 14 }); return { log: g.log, wood: g.bag.wood, back: g.back }; };   // 이웃이 바란 것 = 나무 1개
const L = (r) => /^내려놓기 나무 \d/.test(r.log[0]) && r.wood >= 1 && r.wood < 5 && r.back === 0 && /이웃 마을 부탁/.test(r.log[r.log.length - 1]);
console.log('\n=== 이웃 마을 가는 길 (T2452) ===');
const r1 = now(LSRC); ok(dayOf(REC) < DAY && dayOf(FULL) >= DAY && G(r1), '① 하루치를 채워 떠난 뒤 먹어서 하루치 밑이 돼도(배고픔 알림 없음) 가던 길', J(r1));
{ const g = road(client(LSRC)), a = [g({ near: 1, bag: REC }), g({ near: 1, bag: FULL }), g({ bag: REC, hu: 1 }), g({ bag: REC })];
  ok(cat(FOOD, [a[0]]) && a[1] === ASK && a[2] === '먹을 것 먹기' && a[3] === GO, '② 모자라면 떠나기 전에 채움 · 길에서 배고프면 가방의 것을 먹고 바로 이어 감', J(a)); }
{ const g = road(client(LSRC)), E = { wood: 2 }, a = [g({ near: 1, bag: FULL }), g({ bag: E }), g({ bag: E, hu: 1 }), g({ bag: E }), g({ bag: REC }), g({ bag: FULL }), g({ bag: REC })];
  ok(a[1] === GO && cat(FOOD, a.slice(2, 5)) && a[5] === GO && a[6] === GO, '③ 배고픈데 가방이 비었으면 마련 · 시작했으면 하루치까지 · 그 뒤 밑으로 가도 안 돌아섬', J(a)); }
{ const g = road(client(LSRC)), a = [g({ near: 1, bag: FULL }), g({ bag: FULL }), g({ near: 2, bag: REC, there: [] }), g({ bag: REC, there: [] }), g({ near: 2, bag: FULL, there: [] }), g({ bag: REC, there: [] }), g({ near: 1, bag: FULL, there: [] })];
  ok(cat(FOOD, a.slice(2, 4)) && a[4] === BACK && a[5] === BACK, '④ 돌아오는 길도 같다 — 이웃에서 채우고 돌아서고 · 돌아선 뒤에는 안 샘', J(a)); }
{ const r = load(LSRC); ok(L(r), '⑤ 이웃이 나무 1개를 바라면 넘는 나무를 던다 · 도로 줍게 안 함', J(r));
  const C = client(LSRC), vp = (bag, want, also, give) => { const kg = 24 + Object.keys(bag).reduce((a, k) => a + bag[k] * KG(k), 0); C.X.__a = [{ bag, foodFx: {}, toolCfg: TC, weights: null, carry: { cap: 25, rest: 24 + kg * 0 } }, { pack: { w: { wood: 5, plank: 5 }, max: 25 } }, want, also, give]; const D = C.run('onbVeinPack(...__a)'); return D && `${D.k}:${D.n}`; };
  const v = [vp({ wood: 1 }, 'wood', ['wood'], 1), vp({ wood: 5 }, 'wood', ['wood'], 3), vp({ wood: 5 }, 'wood', ['wood']), vp({ plank: 4, wood: 2 }, 'wood', ['plank', 'wood'], 3), vp({ plank: 4, wood: 2 }, 'wood', ['plank', 'wood'], 6)];
  ok(v.join('|') === 'null:0|wood:2|null:0|plank:3|null:0', '⑤ 낼 만큼뿐이면 그대로 · 3개 부탁에 5개면 2개 · 수를 안 주는 자리(캐기)는 종전 · 받는 꼴이 여럿이면 합쳐서', J(v)); }
console.log('\n미끼');
const b1 = LB.swap(LSRC, 'if (I.roadFood || (((I.bodyNeed || {}).hunger) | 0) >= 1) return', 'if (true) return'), b2 = LB.swap(LSRC, 'c.k, r.give, c.n);', 'c.k, r.give);');
const m1 = now(b1.src), m2 = load(b2.src);
ok(b1.n === 1 && !G(m1) && m1[1] === GO, '미끼 ㉠ 길 위에서도 하루치를 물음 → ① 빨강 — 바꾼 자리 1곳', J(m1));
ok(b2.n === 1 && !L(m2) && m2.wood === 5, '미끼 ㉡ 부탁받은 품목을 다 지킴 → ⑤ 빨강 — 바꾼 자리 1곳', J(m2));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
