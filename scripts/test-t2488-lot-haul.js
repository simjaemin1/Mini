#!/usr/bin/env node
// @regress
// @bait 7
// === scripts/test-t2488-lot-haul.js — 나뉜 무거운 짐은 집터에 두고 간다 · 이웃 마을도 「먼저 하기」에 (T2488) ===
// ★왜 [지시 T2488 · 보고/T2484 ㉯ ㉱] 짐 덜기 칸이 물건 하나의 더미가 25 kg 을 넘을 때만 서서, 나뉜 56 ~ 71 kg 을 말없이 지고 200걸음 밖 갈대밭과 물을 오갔다. 이웃에 낼 것을 다 지고 82 ~ 235걸음 앞에서 먹을 것 · 물로 돌아섰다.
// 제품 칸(`onbPayPack` · `onbNextPlan` · `onbLotBtn`)을 vm 에 그대로 올려 부른다. 단계 재료 · 무게 · 걸음 곡선은 서버 표.
//   ① 집터에 서서 먼 걸음을 앞두면 합으로 세어 하나씩 두게 함 — 여기서 쓸 재료부터 · 한 번에 하나 · 다음 것은 글로
//   ② 가까운 걸음 · 가벼운 짐 · 집터 밖 · 집터 바닥이 안 남는 서버 · 갈 자리를 모름 · 집이 선 뒤 = 말없음
//   ③ 지고 가는 것 — 이 걸음에 쓸 몫 · 먹을 것 · 날물고기 · 물그릇 · 이웃에 낼 몫 · 먹고 마신 뒤 바로 할 일의 몫
//   ④ 하네스가 따로 센 초 — 두고 가면 늘 단추 초보다 많이 빨라짐(가방 · 거리 여럿)
//   ⑤ 되돌이 없음 — 서까래를 두고 가도 또 만들라 하지 않음 · 풀을 구해 오면 둔 것부터 주움 · 주운 것을 도로 놓으라 하지 않음
//   ⑥ 이웃에 낼 것을 다 진 길 — 마을이 먹을 것 · 물보다 가까우면 먼저 · 멀거나 · 덜 모았거나 · 급한 몸이거나 · 돌아오는 길이면 종전
// 미끼: ㉠ 합을 안 셈(종전) → ① · ㉡ 초를 안 견줌 → ② · ㉢ 먹을 것을 안 지킴 → ③ · ㉣ 다음 일의 몫을 안 지킴 → ③ · ㉤ 바닥에 둔 것을 안 셈 → ⑤ · ㉥ 이웃 마을을 안 봄(종전) → ⑥ · ㉦ 마을 거리를 안 견줌 → ⑥
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), J = JSON.stringify, KG = require(path.join(ROOT, 'server/weights.js')).kgOfOrDefault, HS = require(path.join(ROOT, 'server/hut-stages.js')), CV = require(path.join(ROOT, 'server/carry.js')).MOVE_CURVE;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const S = 32, CAP = 25, SITE = { x: 40000, y: 40000 }, E = (n, m) => ({ x: SITE.x + n * S, y: SITE.y + (m || 0) * S }), W = {};
for (const k of ['wood', 'stone', 'fiber', 'pebble', 'twig', 'pillar', 'rafter', 'thatch', 'crucian', 'grilled_crucian', 'water_bottle']) W[k] = KG(k);
const mul = (kg) => { const r = kg / CAP; for (let i = 1; i < CV.length; i++) if (r <= CV[i][0]) return CV[i - 1][1] + (CV[i][1] - CV[i - 1][1]) * Math.max(0, r - CV[i - 1][0]) / (CV[i][0] - CV[i - 1][0]); return CV[CV.length - 1][1]; };
const kgOf = (b) => Object.keys(b).reduce((a, k) => a + b[k] * W[k], 0), row = (s) => ({ need: Object.assign({}, s.need), tool: s.tool || null, label: s.label }), HR = HS.HUT_RECIPES;
const FL = { side: 3, cost: { wood: 12, stone: 8 }, stages: { small: HS.SMALL_STAGES.map(row), big: HS.HUT_STAGES.map(row) }, recipes: Object.fromEntries(Object.keys(HR).map((k) => [k, { from: HR[k].from, to: HR[k].to, tool: HR[k].requiresTool || null }])) };
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } }, verbs: { chop: { ok: ['axe'], make: 'axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe'], make: 'pickaxe', act: '돌을 캘' } } };

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null }, uiCfg: {}, window: {}, conns: new Map([['z', { groundItems: new Map() }]]), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myAbsPredicted: { x: 0, y: 0 }, worldClock: { serverNowOffset: 0 }, vvJosa: (w, a) => a };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  //   손님 — bag · at 선 자리 · stage 움집 단계 · floor 집터 바닥
  const I = (o) => { const at = o.at || SITE, bag = Object.assign({}, o.bag), kg = kgOf(bag) + (o.rest || 0), F = o.floor || {}, on = Math.hypot(at.x - SITE.x, at.y - SITE.y) <= 1.5 * S;
    return Object.assign({ me: at, off: { x: 0, y: 0 }, wordsCell: S, words: () => '북쪽', wordsNear: 2, itemKo: (k) => k, weights: W, bag, inv: bag, carry: { kg, cap: CAP, mv: mul(kg) }, foodFx: { grilled_crucian: { hunger: 14 } }, cookRecipes: { grill: { forItem: 'crucian' } }, toolCfg: TC, recipes: {}, tools: [{ id: 'a', type: 'axe', d: 90 }, { id: 'p', type: 'pickaxe', d: 90 }], held: 'a', firstLot: FL, firstJoin: { cost: FL.cost },
      state: { vid: 1, lotOk: true }, join: { member: { vid: 1 } }, bodyNeed: {}, hunger: 80, thirst: 80, anchor: () => null, reach: (k) => (o.ans || {})[k] || null, nearRes: () => null, nearReed: () => null, winterOff: true, homeOwn: true, myLot: { x: SITE.x, y: SITE.y, inside: on }, myLot9: { x: SITE.x, y: SITE.y, inside: on }, packLot: { x: SITE.x, y: SITE.y, on },
      mySite: { id: 's', stage: o.stage == null ? 2 : o.stage, small: true, x: SITE.x, y: SITE.y, near: on }, lotFloor: { half: 2.5 }, myLotFloor: { seen: true, items: F, piles: Object.keys(F).map((k, i) => ({ id: 'g' + i, k, n: F[k], x: SITE.x, y: SITE.y })) } }, o.I); };
  const call = (o, code) => { X.__a = I(o); X.__p = o.p || null; X.__q = o.q || null; return vm.runInContext(code, X); };
  return { X, I, pay: (o) => call(o, 'onbPayPack(__a, __p)'), haul: (o) => call(Object.assign({}, o), '(() => { const f = onbNextPlan0; onbNextPlan0 = (I) => (__q ? Object.assign({}, __q) : f(I)); try { return onbPayPack(__a, __p); } finally { onbNextPlan0 = f; } })()'), next: (o) => call(o, 'onbLotBtn(__a, onbPayPack(__a, onbNextPlan(__a)))'), near: (o) => call(o, '(() => { onbNearGo = ""; onbNextPlan0 = (I) => Object.assign({}, I.bodyNeed && (I.bodyNeed.hunger || I.bodyNeed.thirst) ? __q : __p); return onbNextPlan(__a); })()') };
}
const T = (p) => (p.guide || []).map((g) => (g && g.k ? `[${g.k}]` : g)).join(''), reed = (n) => ({ stage: 'build', homeStep: true, item: '풀 모으기', guide: ['풀을 모으십시오.'], use: { fiber: 3 }, target: E(n), noun: '갈대 물가' }), water = (n) => ({ stage: 'drink', body: 'thirst', item: '물 찾기', guide: ['목이 마릅니다.'], target: E(n) });
//   칸이 내려놓으라는 대로 끝까지 — [이름 수 …] · 남은 가방
function drops(C, o) { const bag = Object.assign({}, o.bag), L = [], G = []; for (let i = 0; i < 12; i++) { const p = C.haul(Object.assign({}, o, { bag })); if (!p.haul) return { L, bag, p, G }; G.push(T(p)); L.push(`${p.dropLot.item} ${p.dropLot.n}`); bag[p.dropLot.item] -= p.dropLot.n; if (!(bag[p.dropLot.item] > 0)) delete bag[p.dropLot.item]; } return { L, bag, G, loop: true }; }
const reedA = () => Object.assign(reed(0), { target: null }), RA = (at, n) => ({ kind: 'reed', ok: true, dir: '북쪽', n: 5, steps: n, x: at.x, y: at.y, ex: at.x, ey: at.y - n * S });   // 서버 답 — 물은 자리 x y · 끝 칸 ex ey
const HEAVY = { rafter: 6, wood: 5, stone: 5, pebble: 23, twig: 4 };   // 지난 겨울 임업1 손님의 가방

const SAY = [   // [이름, 물음, 두고 간 것]
  ['① 갈대 230걸음 · 나뉜 더미 다섯', { p: reed(230), bag: HEAVY }, 'wood 5 · stone 5'],
  ['① 물 200걸음', { p: water(200), q: reed(230), bag: HEAVY }, 'wood 5 · stone 5'],
  ['① 갈대 칸의 진짜 꼴 — 목표 없이 서버 답 230걸음', { p: reedA(), bag: HEAVY, I: { reedWas: () => RA(SITE, 230) } }, 'wood 5 · stone 5'],
  ['① 물가에서 받은 낡은 답 "5걸음"을 든 채 집터에', { p: reedA(), bag: HEAVY, I: { reedWas: () => RA(E(0, -225), 5) } }, 'wood 5 · stone 5'],
  ['② 서버 답 갈대 4걸음', { p: reedA(), bag: HEAVY, I: { reedWas: () => RA(SITE, 4) } }, ''],
  ['② 갈대 6걸음', { p: reed(6), bag: HEAVY }, ''],
  ['② 24 kg', { p: reed(230), bag: { rafter: 6, wood: 3, stone: 1 } }, ''],
  ['② 집터에서 30걸음 밖', { p: reed(230), bag: HEAVY, at: E(-30) }, ''],
  ['② 바닥 짐이 사라지는 서버', { p: reed(230), bag: { rafter: 6, wood: 5, pebble: 23 }, I: { lotFloor: null } }, ''],
  ['② 어디로 갈지 모름', { p: Object.assign(reed(0), { target: null }), bag: HEAVY }, ''],
  ['② 집이 선 뒤', { p: reed(230), bag: HEAVY, I: { state: { vid: 1, lotOk: true, own: 1 } } }, ''],
  ['③ 이 걸음에 쓸 돌 · 나무', { p: Object.assign(reed(230), { use: { stone: 5, wood: 5, fiber: 3 } }), bag: HEAVY }, 'rafter 6 · pebble 20'],
  ['③ 먹을 것 · 날물고기 · 물그릇', { p: reed(230), bag: { rafter: 6, crucian: 40, grilled_crucian: 40, water_bottle: 2 } }, 'rafter 6'],
  ['③ 이웃에 낼 나무 6', { p: reed(230), bag: { wood: 6, rafter: 6, pebble: 10 }, I: { trip: { vid: 2, item: 'wood', n: 6, name: '저쪽' } } }, 'rafter 6'],
  ['③ 물 마신 뒤 바로 벨 나무', { p: water(200), q: { stage: 'build', homeStep: true, item: '서까래 재료 모으기', noun: '나무', use: { wood: 9 }, guide: [''], target: E(200) }, bag: { wood: 6, stone: 5, pebble: 23 } }, 'stone 5 · pebble 20'],
];
const say = (src) => { const C = client(src); return SAY.map(([, o]) => drops(C, o).L.join(' · ')); };
const got = say(LSRC); SAY.forEach(([n, , w], i) => ok(got[i] === w, n, got[i] || '말없음'));
{ const g = drops(client(LSRC), SAY[0][1]).G; ok(/230걸음/.test(g[0]) && /그다음은 stone 5개/.test(g[0]) && !/그다음은/.test(g[1]) && g.every((t) => /집터에 둔 짐은 사라지지 않/.test(t)), '① 글 — 걸음 · 두고 갈 것 하나 · 그다음 것', g[0]); }

// ④ 따로 센 초 — 갈대까지 갔다 풀 셋을 지고 돌아옴
{ const C = client(LSRC); let n = 0, bad = 0, least = 1e9; const sec = (b, f) => (f / mul(kgOf(b)) + f / mul(kgOf(b) + 3 * W.fiber)) / 2;
  for (const f of [15, 40, 90, 160, 240]) for (const w of [0, 3, 8, 12]) for (const s of [0, 4, 6]) for (const p of [0, 12, 23]) for (const r of [0, 6]) { const bag = {}; for (const [k, v] of [['wood', w], ['stone', s], ['pebble', p], ['rafter', r]]) if (v) bag[k] = v; const d = drops(C, { p: reed(f), bag }); if (d.loop) bad++; if (!d.L.length) continue; n++; const v = sec(bag, f) - sec(d.bag, f) - 6 * d.L.length; least = Math.min(least, v); if (!(v > -1e-6)) bad++; }
  ok(n > 100 && !bad, '④ 두고 간 자리마다 아낀 초가 단추 초보다 큼', `자리 ${n} · 가장 작은 남는 초 ${least.toFixed(1)}`); }

// ⑤ 되돌이
function round(src) {
  const C = client(src), it = (bag, floor, o) => { const p = C.next(Object.assign({ bag, floor }, o)); return p.item + (p.btnLabel ? ` [${p.btnLabel}]` : p.btn ? ` [${p.btn}]` : ''); };
  const A = { reed: { ok: true, dir: '북쪽', steps: 230, x: SITE.x, y: SITE.y, n: 9, ex: SITE.x, ey: SITE.y - 230 * S } };
  return [it({ twig: 4 }, { rafter: 6, stone: 5 }, { ans: A, at: E(4) }), it({ fiber: 3 }, { rafter: 6, wood: 5 }), it({ fiber: 3, rafter: 5 }, { rafter: 1, wood: 5 }), it({ fiber: 15, thatch: 0 }, { rafter: 6, stone: 5 }, { at: E(200) })];
}
const RT = round(LSRC); ok(!/서까래|rafter/.test(RT[0]) && /풀|fiber/.test(RT[0]), '⑤ 서까래를 두고 나온 손님 — 서까래를 또 만들라 하지 않고 풀을 모으라 함', RT[0]);
ok(/집터에 둔 재료 줍기/.test(RT[1]) && /rafter/.test(RT[1]), '⑤ 풀을 구해 오면 집터에 둔 서까래를 주움', RT[1]);
ok(/골조/.test(RT[2]) && /hut/.test(RT[2]), '⑤ 주운 뒤에는 도로 놓으라 하지 않고 움집을 올림', RT[2]);
ok(!/재료 줍기|rafter|서까래/.test(RT[3]) || /골조/.test(RT[3]), '⑤ 멀리서도 둔 것을 가진 것으로 셈', RT[3]);

// ⑥ 이웃 마을
const TR = { vid: 2, name: '저쪽', item: 'wood', n: 6, t: 1, steps: 400 }, GO = (t) => ({ stage: 'quest', tripStep: true, trip: t || TR, gate: 2, item: '저쪽 마을로 가기', guide: ['저쪽 마을은'] }), eat = (n) => ({ stage: 'eat', body: 'hunger', item: '굽기', guide: ['배가 고픕니다.'], target: E(n) }), way = (n, id) => ({ trip: { ok: true, item: id || '1_2', dir: '북쪽', steps: n, x: SITE.x, y: SITE.y } });
const nb = (o) => { const I = Object.assign({ anchor: (v) => (v === 2 ? Object.assign({ name: '저쪽' }, E(o.go)) : Object.assign({ name: '이쪽' }, E(-400))), trip: o.trip || TR, homeOwn: false, packLot: null, myLot: null, myLot9: null, mySite: null, state: { vid: 1, lotOk: false }, bodyNeed: o.need, hunger: 50, thirst: 60 }, o.I); return { q: o.q, p: GO(o.trip), bag: o.bag || { wood: 6 }, ans: way(o.way || o.go), I }; };
const NBR = [
  ['⑥ 마을 82 · 불 153 (배고픔)', nb({ go: 82, q: eat(-153), need: { hunger: 1 } }), true],
  ['⑥ 마을 60 · 물 100 (목마름)', nb({ go: 60, q: water(-100), need: { thirst: 2 }, I: { thirst: 29 } }), true],
  ['⑥ 불이 더 가까움', nb({ go: 120, q: eat(-40), need: { hunger: 1 } }), false],
  ['⑥ 곧게 82 여도 걷는 길 300', nb({ go: 82, way: 300, q: eat(-153), need: { hunger: 1 } }), false],
  ['⑥ 낼 것이 모자람', nb({ go: 82, q: eat(-153), need: { hunger: 1 }, bag: { wood: 5 } }), false],
  ['⑥ 배고픔 2단계', nb({ go: 82, q: eat(-153), need: { hunger: 2 }, I: { hunger: 26 } }), false],
  ['⑥ 돌아오는 길', nb({ go: 82, q: eat(-153), need: { hunger: 1 }, trip: Object.assign({ back: true }, TR) }), false],
];
const near = (src) => NBR.map(([, o]) => client(src).near(o).nearFirst === 'nbr'), NG = near(LSRC); NBR.forEach(([n, , w], i) => ok(NG[i] === w, `${n} → ${w ? '마을부터' : '종전'}`, NG[i]));

console.log('\n미끼');
const red = (g, R) => R.filter((r, i) => g[i] !== r[2]).map((r) => r[0]), b = (x, y) => LB.swap(LSRC, x, y);
const m1 = b('return onbHaulOff(I, p) || p;', 'return p;'), m2 = b('if (g.v >= ONB_HAUL_BTN) break;', 'if (g.v >= -1e9) break;'), m3 = b('if (raw[r.k] || (FX[r.k] && +FX[r.k].hunger > 0) ||', 'if ('), m4 = b("(q && q.noun !== '움집터' && !q.lotTake) ? onbStepUse(I, q) || {} : {};", '{};'), m5 = b('tot = (k) => has(k) + Math.floor(FLR[k] || 0)', 'tot = has'), m6 = b('} else if (T && p.tripStep && p.trip &&', '} else if (false && p.trip &&'), m7 = b('was = [at.steps, f];', 'was = [0, 1];');
const r1 = red(say(m1.src), SAY), r2 = red(say(m2.src), SAY), r3 = red(say(m3.src), SAY), r4 = red(say(m4.src), SAY), r5 = round(m5.src)[0], r6 = red(near(m6.src), NBR), r7 = red(near(m7.src), NBR);
ok(m1.n === 1 && r1.length === SAY.filter((r) => r[2]).length, '미끼 ㉠ 합을 안 셈(종전) → 두고 갈 자리 다 빨강 — 바꾼 자리 1곳', r1.length);
ok(m2.n === 1 && r2.includes('② 갈대 6걸음'), '미끼 ㉡ 초를 안 견줌 → ② 빨강 — 바꾼 자리 1곳', J(r2));
ok(m3.n === 1 && J(r3) === '["③ 먹을 것 · 날물고기 · 물그릇"]', '미끼 ㉢ 먹을 것을 안 지킴 → ③ 빨강 — 바꾼 자리 1곳', J(r3));
ok(m4.n === 1 && J(r4) === '["③ 물 마신 뒤 바로 벨 나무"]', '미끼 ㉣ 다음 일의 몫을 안 지킴 → ③ 빨강 — 바꾼 자리 1곳', J(r4));
ok(m5.n === 1 && /서까래|rafter/.test(r5), '미끼 ㉤ 바닥에 둔 것을 안 셈 → ⑤ 서까래를 또 만들라 함 — 바꾼 자리 1곳', r5);
ok(m6.n === 1 && r6.length === 2, '미끼 ㉥ 이웃 마을을 안 봄(종전) → ⑥ 빨강 — 바꾼 자리 1곳', J(r6));
ok(m7.n === 1 && r7.includes('⑥ 불이 더 가까움'), '미끼 ㉦ 마을 거리를 안 견줌 → ⑥ 빨강 — 바꾼 자리 1곳', J(r7));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
