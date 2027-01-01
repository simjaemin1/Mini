#!/usr/bin/env node
// @regress
// @bait 10
// === scripts/test-t2497-waste-cold.js — 다 만들고 남은 돌은 선 자리에 두고 간다 · 추운데 쉼터가 멀면 가까이에 모닥불 (T2497) ===
// ★왜 [지시 T2497 · 보고/T2493 5절 ③] 짐 덜기 칸이 제 집터 위에서만 서서, 임업1 손님이 남은 돌 다섯(20 kg)을 진 채 237걸음 밖 갈대밭을 오갔다. 추우면 거리와 상관없이 쉼터로 보내, 봄 광산4 손님이 642걸음을 되돌아갔다.
// 제품 칸(`onbPayPack` · `onbNextPlan`)을 vm 에 그대로 올려 부른다. 단계 재료 · 무게 · 걸음 곡선은 서버 표.
//   ① 집터 밖에서 먼 걸음을 앞두면 집에도 연장에도 안 드는 것을 하나씩 선 자리에 두게 함 · 글
//   ② 말없음 — 가까운 걸음 · 가벼운 짐 · 갈 자리 모름 · 집이 선 뒤 · 바닥 짐이 안 남는 서버 · 집터 위는 종전 칸(T2488)
//   ③ 지고 가는 것 — 집 재료 · 아직 없는 연장의 재료 · 부탁받은 것(다녀올 것 · 판의 줄) · 먹을 것
//   ④ 하네스가 따로 센 초 — 두고 가면 늘 단추 초보다 많이 빨라짐 · 되돌이 없음(두고 간 것을 또 모으라 하지 않음)
//   ⑤ 추위 — 나무를 가졌으면 그 자리 불 · 곁에 나무가 있으면 베러 · 쉼터가 가까우면 · 나무를 모르면 · 낼 나무뿐인데 숲이 멀면 쉼터 · 체력이 깎이면 낼 나무로도 · 마을 땅이면 빈 땅까지 걷는 초도 침
//   ⑥ 걷는 동안 불 ↔ 쉼터가 번갈아 안 뜸(여러 자리에서 칸대로 걸음)
// 미끼: ㉠ 남는 돌 칸 없음(종전) → ① · ㉡ 초를 안 견줌 → ② · ㉢ 연장에 드는 것을 안 봄 → ③ · ㉣ 부탁을 안 봄 → ③ · ㉤ 불을 안 견줌(종전) → ⑤ · ㉥ 걷는 초를 안 견줌 → ⑤ · ㉦ 마을 땅을 안 침 → ⑤ · ㉧ 나선 뒤에도 여유를 물음 → ⑥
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

const RCP = { axe: { cost: { wood: 5, stone: 2 } }, pickaxe: { cost: { wood: 3, stone: 5 } } };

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

const OFF = { mySite: null }, AWAY = (o) => Object.assign({ at: E(0, 60), stage: 2 }, o);
//   칸이 내려놓으라는 대로 끝까지
function drops(C, o) { const bag = Object.assign({}, o.bag), L = [], G = []; for (let i = 0; i < 12; i++) { const p = C.haul(Object.assign({}, o, { bag })); if (!p.waste) return { L, bag, p, G }; G.push(T(p)); L.push(`${p.dropLot.item} ${p.dropLot.n}`); bag[p.dropLot.item] -= p.dropLot.n; if (!(bag[p.dropLot.item] > 0)) delete bag[p.dropLot.item]; } return { L, bag, G, loop: true }; }
const reedA = () => Object.assign(reed(0), { target: null }), RA = (at, n) => ({ kind: 'reed', ok: true, dir: '북쪽', n: 5, steps: n, x: at.x, y: at.y, ex: at.x, ey: at.y + n * S });
const at60 = E(0, 60), FAR = (n) => Object.assign(reed(0), { target: E(0, 60 + n) }), HEAVY = { stone: 5, pebble: 23, wood: 2, twig: 4 }, ROW = (item) => ({ boards: () => ({ rows: [{ item, n: 3 }] }) });
const SAY = [   // [이름, 물음, 두고 간 것]
  ['① 갈대 237걸음 · 돌 다섯 · 자갈 스물셋', AWAY({ p: FAR(237), bag: HEAVY, rest: 12 }), 'stone 5 · pebble 20'],
  ['① 갈대 칸의 진짜 꼴 — 목표 없이 서버 답 237걸음', AWAY({ p: reedA(), bag: HEAVY, rest: 12, I: { reedWas: () => RA(at60, 237) } }), 'stone 5 · pebble 20'],
  ['② 갈대 4걸음(가을 첫 판)', AWAY({ p: Object.assign(reed(0), { target: E(0, 7) }), at: E(0, 3), bag: HEAVY, rest: 12 }), ''],
  ['② 24 kg', AWAY({ p: FAR(237), bag: { stone: 5, wood: 1 } }), ''],
  ['② 어디로 갈지 모름', AWAY({ p: reedA(), bag: HEAVY, rest: 12 }), ''],
  ['② 집이 선 뒤', AWAY({ p: FAR(237), bag: HEAVY, rest: 12, I: { myHut: true } }), ''],
  ['② 바닥 짐이 안 남는 서버', AWAY({ p: FAR(237), bag: HEAVY, rest: 12, I: { lotFloor: null } }), ''],
  ['② 집터 위에서는 이 칸이 아님', { at: SITE, stage: 2, p: reed(237), bag: HEAVY, rest: 12 }, ''],
  ['③ 도끼가 아직 없음 — 돌은 도끼 몫', AWAY({ p: FAR(237), bag: HEAVY, rest: 12, I: { tools: [{ id: 'p', type: 'pickaxe', d: 90 }], recipes: RCP } }), 'pebble 20'],
  ['③ 다녀올 이웃이 돌을 바람', AWAY({ p: FAR(237), bag: HEAVY, rest: 12, I: { trip: { vid: 2, item: 'stone', n: 5, name: '저쪽' } } }), 'pebble 20'],
  ['③ 제 마을 판에 돌 줄', AWAY({ p: FAR(237), bag: HEAVY, rest: 12, I: ROW('stone') }), 'pebble 20'],
  ['③ 집 재료와 먹을 것', AWAY({ p: FAR(237), bag: { wood: 9, rafter: 6, crucian: 20, grilled_crucian: 20 } }), ''],
];
const say = (src) => { const C = client(src); return SAY.map(([, o]) => drops(C, o).L.join(' · ')); };
const got = say(LSRC); SAY.forEach(([n, , w], i) => ok(got[i] === w, n, got[i] || '말없음'));
{ const g = drops(client(LSRC), SAY[0][1]).G; ok(/다음 걸음은 237걸음이고 거기서 집터까지는 297걸음/.test(g[0]) && /stone 5개는 움집에도 연장에도 더 들지 않으니/.test(g[0]) && /다시 얻을 수 있습니다/.test(g[0]) && g.every((t) => !/[*`]/.test(t)), '① 글 — 걸음 · 두고 갈 것 · 까닭', g[0]); }

// ④ 따로 센 초 — 갈대까지 갔다 풀 셋을 지고 집터로
{ const C = client(LSRC); let n = 0, bad = 0, again = 0, least = 1e9; const sec = (b, f, r) => (f / mul(kgOf(b) + r) + (f + 60) / mul(kgOf(b) + r + 3 * W.fiber)) / 2;
  for (const f of [10, 40, 90, 160, 240]) for (const s of [0, 1, 4, 6, 12]) for (const p of [0, 12, 23]) for (const w of [0, 3, 8]) for (const r of [0, 10, 20]) { const bag = {}; for (const [k, v] of [['wood', w], ['stone', s], ['pebble', p]]) if (v) bag[k] = v; const o = AWAY({ p: FAR(f), bag, rest: r }), d = drops(C, o); if (d.loop) bad++; if (!d.L.length) continue; n++;
    const v = sec(bag, f, r) - sec(d.bag, f, r) - 6 * d.L.length; least = Math.min(least, v); if (!(v > -1e-6)) bad++; if (/돌|자갈|stone|pebble|바위/.test(C.next(AWAY({ bag: d.bag, rest: r })).item)) again++; }
  ok(n > 100 && !bad, '④ 두고 간 자리마다 아낀 초가 단추 초보다 큼', `자리 ${n} · 가장 작은 남는 초 ${least.toFixed(1)}`); ok(!again, '④ 두고 간 것을 다음 칸이 또 모으라 하지 않음', again); }

// ⑤ 추위
const BR = { item_campfire: { wood: 3, _buildType: 'campfire' } }, AXE = [{ id: 'a', type: 'axe', d: 90 }], TR = { vid: 2, name: '저쪽', item: 'wood', n: 3, t: 1, steps: 400 };
//   sh = 쉼터까지 걸음(북쪽) · tree = 나무까지 걸음(남쪽) · land = 마을 땅 끝까지 걸음
const cold = (o) => { const at = o.at || SITE, sh = E(0, -(o.sh || 0)), t = o.tree == null ? null : E(0, o.tree), d = (q) => Math.hypot(q.x - at.x, q.y - at.y) / S;
  return { at, bag: o.bag || {}, rest: 5, I: { bodyNeed: { hunger: 0, thirst: 0, cold: o.st || 2 }, tools: o.tools || AXE, held: 'a', join: null, myLot: null, myLot9: null, mySite: null, packLot: null, bldRecipes: BR, recipes: RCP, trip: o.trip || null, litFire: () => null, coldGo: !!o.go,
    state: { vid: 1, lotOk: false, shelter: { vid: 1, x: sh.x, y: sh.y + 3 * S } }, nearRes: (L) => (t && L.indexOf('tree') >= 0 ? { x: t.x, y: t.y, res: 'tree', type: 'tree' } : null),
    fireSpot: (p, land) => (o.land && land && at.y < SITE.y + o.land * S ? { why: '마을 땅이라', x: SITE.x, y: SITE.y + o.land * S, steps: Math.round(o.land - (at.y - SITE.y) / S) } : null) } }; };
const ask = (C, o) => C.next(cold(o)), kind = (p) => (p.coldFire ? (p.put ? '불' : '나무') : p.stage === 'warm' ? '쉼터' : p.item);
const W3 = { wood: 3 }, COLD = [
  ['⑤ 나무 셋 · 쉼터 642걸음(봄 광산4)', { sh: 642, bag: W3 }, '불'],
  ['⑤ 빈손 · 나무 15걸음 · 쉼터 642걸음', { sh: 642, tree: 15 }, '나무'],
  ['⑤ 나무 셋 · 쉼터 20걸음', { sh: 20, bag: W3 }, '쉼터'],
  ['⑤ 빈손 · 나무 120걸음 · 쉼터 130걸음', { sh: 130, tree: 120 }, '쉼터'],
  ['⑤ 빈손 · 나무 자리 모름', { sh: 642 }, '쉼터'],
  ['⑤ 도끼도 그 재료도 모름', { sh: 642, tree: 15, tools: [] }, '쉼터'],
  ['⑤ 낼 나무 셋 · 숲 180걸음 · 쉼터 200걸음', { sh: 200, tree: 180, bag: W3, trip: TR }, '쉼터'],
  ['⑤ 같은 자리인데 체력이 깎이는 단계 — 낼 나무로도 불', { sh: 200, tree: 180, bag: W3, trip: TR, st: 3 }, '불'],
  ['⑤ 마을 땅 안 · 빈 땅 20걸음 · 쉼터 300걸음', { sh: 300, bag: W3, land: 20 }, '불'],
  ['⑤ 마을 땅 안 · 빈 땅 150걸음 · 쉼터 160걸음', { sh: 160, bag: W3, land: 150 }, '쉼터'],
];
const chill = (src) => { const C = client(src); return COLD.map(([, o]) => kind(ask(C, o))); }, CG = chill(LSRC); COLD.forEach(([n, , w], i) => ok(CG[i] === w, `${n} → ${w}`, CG[i]));
{ const C = client(LSRC), a = T(ask(C, COLD[0][1])), b = T(ask(C, COLD[8][1])), c = T(ask(C, COLD[1][1])); ok(/^몸이 춥습니다\. 쉼터는 642걸음이라 가까이에 모닥불을 피우는 편이 빠릅니다\./.test(a) && /\[J\]/.test(a) && /20걸음 옮기십시오/.test(b) && /15걸음/.test(c), '⑤ 글 — 쉼터 걸음 · 누를 키 · 빈 땅 쪽 · 나무 걸음', b); }

// ⑥ 칸대로 걷기 — 쉼터 북쪽 · 나무는 비스듬히. 두 걸음씩 걸으며 칸이 바뀐 수
function flips(src) { const C = client(src); let n = 0, most = 0, fire = 0; for (const sh of [60, 90, 120, 160, 240]) for (const tx of [5, 20, 40, 70]) for (const ty of [-40, -10, 30]) { let p = { x: SITE.x, y: SITE.y }, was = '', f = 0, go = false; const t = E(tx, ty), q = E(0, -sh); n++;
    for (let i = 0; i < 200; i++) { const o = cold({ at: p, sh, tree: 1, go }); o.I.nearRes = (L) => (L.indexOf('tree') >= 0 ? { x: t.x, y: t.y, res: 'tree', type: 'tree' } : null); const r = C.next(o), k = kind(r), to = k === '나무' ? t : q, d = Math.hypot(to.x - p.x, to.y - p.y); go = !!r.coldFire; if (k === '나무') fire++; if (was && was !== k) f++; was = k; if (d < (k === '이웃' ? 10 : 2) * S) break; p = { x: p.x + (to.x - p.x) / d * 2 * S, y: p.y + (to.y - p.y) / d * 2 * S }; }
    most = Math.max(most, f); } return { n, most, fire }; }
const F0 = flips(LSRC); ok(F0.n === 60 && F0.fire > 100 && F0.most <= 1, '⑥ 걷는 동안 칸이 많아야 한 번 바뀜(가다가 나무가 가까워지면 불로)', J(F0));
{ const C = client(LSRC), p = ask(C, { sh: 70, tree: 10 }), q = ask(C, { sh: 70, tree: 10, go: true }); ok(kind(p) === '쉼터' && kind(q) === '나무', '⑥ 나서기 전에는 30초 여유 · 나선 뒤에는 그대로 견줌', `${kind(p)} · ${kind(q)}`); }

// ⑦ 이웃 길 위(T2496 의 「추워도 마저 가기」와) — 쉼터는 남쪽 뒤 · 이웃은 북쪽 앞 · 나무는 비스듬히. go 이웃까지 · sh 쉼터까지 걸음
const TS = { vid: 2, name: '저쪽', item: 'stone', n: 13, t: 1, from: 1 }, onWay = (o) => { const at = o.at || SITE, V = E(0, -o.go), c = cold(Object.assign({}, o, { trip: TS })), sh = E(0, o.sh), t = o.tx == null ? null : E(o.tx, o.ty), left = Math.hypot(V.x - at.x, V.y - at.y) / S;
  Object.assign(c.I, { nearVid: null, hunger: 60, thirst: 60, coldGo: !!o.was, anchor: (v) => (v === 2 ? { name: '저쪽', x: V.x, y: V.y } : { name: '이쪽', x: sh.x, y: sh.y }), reach: (k) => (k === 'trip' ? { kind: 'trip', ok: true, item: '1_2', dir: '북쪽', steps: left, x: at.x, y: at.y } : null), state: { vid: 1, lotOk: false, shelter: { vid: 1, x: sh.x, y: sh.y + 3 * S } }, nearRes: (L) => (t && L.indexOf('tree') >= 0 ? { x: t.x, y: t.y, res: 'tree', type: 'tree' } : null) });
  c.p = { stage: 'quest', tripStep: true, trip: TS, gate: 2, item: '저쪽 마을로 가기', guide: ['저쪽 마을은'], reach: 'trip' }; return c; };
const wayAsk = (C, o) => { const c = C.I(onWay(o)); C.X.__a = c; C.X.__p = onWay(o).p; C.X.__o = o.near || ''; const r = vm.runInContext('(() => { const f = onbNextPlan0; onbNearGo = __o; onbNextPlan0 = (I) => (I.bodyNeed && I.bodyNeed.cold ? f(I) : Object.assign({}, __p)); try { return onbNextPlan(__a); } finally { onbNextPlan0 = f; } })()', C.X); return r.nearFirst === 'warm' ? '이웃' : kind(r); };
const ROAD = [
  ['⑦ 빈손 · 나무 15걸음 · 이웃 484걸음 앞 · 쉼터 469걸음 뒤(겨울 임업2) — 마저 감', { go: 484, sh: 469, tx: 15, ty: 0 }, '이웃'],
  ['⑦ 같은 자리인데 체력이 깎이는 추위 — 불', { go: 484, sh: 469, tx: 15, ty: 0, st: 3 }, '나무'],
  ['⑦ 체력이 깎이는 추위 · 나무 셋 · 이웃 150걸음 앞 · 쉼터 600걸음 뒤', { go: 150, sh: 600, bag: W3, st: 3 }, '불'],
  ['⑦ 이웃 800걸음 앞 · 쉼터 300걸음 뒤 · 나무 15걸음 — 어느 쪽도 멀면 불', { go: 800, sh: 300, tx: 15, ty: 0 }, '나무'],
  ['⑦ 체력이 깎이는 추위 · 나무 15걸음 · 이웃 20걸음 앞', { go: 20, sh: 560, tx: 15, ty: 0, st: 3 }, '이웃'],
], road = (src) => { const C = client(src); return ROAD.map(([, o]) => wayAsk(C, o)); }, RG = road(LSRC); ROAD.forEach(([n, , w], i) => ok(RG[i] === w, `${n} → ${w}`, RG[i]));
function wayFlips(src) { const C = client(src), R = { n: 0, most: 0, fire: 0, near: 0, shel: 0, stuck: 0 }; for (const st of [2, 3]) for (const go of [60, 150, 300, 500]) for (const sh of [60, 150, 300, 500]) for (const tx of [5, 30, 60]) for (const ty of [-90, -40, 0, 40]) { let p = { x: SITE.x, y: SITE.y }, was = '', f = 0, cg = false, ng = '', i = 0; R.n++; const V = E(0, -go), Q = E(0, sh), t = E(tx, ty);
    for (; i < 400; i++) { const k = wayAsk(C, { at: p, go, sh, tx, ty, st, was: cg, near: ng }), to = k === '나무' ? t : k === '이웃' ? V : Q, d = Math.hypot(to.x - p.x, to.y - p.y); cg = k === '나무' || k === '불'; ng = k === '이웃' ? 'warm' : ''; if (was && was !== k) f++; was = k; if (d < (k === '이웃' ? 10 : 2) * S) break; p = { x: p.x + (to.x - p.x) / d * 2 * S, y: p.y + (to.y - p.y) / d * 2 * S }; }
    if (i >= 400) R.stuck++; R[was === '나무' || was === '불' ? 'fire' : was === '이웃' ? 'near' : 'shel']++; R.most = Math.max(R.most, f); } return R; }
const WF = wayFlips(LSRC); ok(WF.n === 384 && !WF.stuck && WF.most <= 2 && WF.fire > 50 && WF.near > 20, '⑦ 이웃 길에서 걷는 동안 셋(불 · 이웃 · 쉼터)이 번갈아 서지 않음', J(WF));

console.log('\n미끼');
const red = (g, R) => R.filter((r, i) => g[i] !== r[2]).map((r) => r[0]), b = (x, y) => LB.swap(LSRC, x, y);
const bait = (m, f, w) => { const r = f(m.src); return [m.n === 1 && w(r), J(r)]; }; let z;
z = bait(b('if (waste) return waste;', ''), (s) => red(say(s), SAY), (r) => r.length === SAY.filter((x) => x[2]).length); ok(z[0], '미끼 ㉠ 남는 돌 칸 없음(종전) → ① · ③ 두고 갈 자리 다 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b('!(sec(0) - sec(n * r.w) >= ONB_HAUL_BTN)', 'false'), (s) => red(say(s), SAY), (r) => r.includes('② 갈대 4걸음(가을 첫 판)')); ok(z[0], '미끼 ㉡ 초를 안 견줌 → ② 가까운 걸음 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b("if (t && !onbToolHas(I, [t], false)) add((", "if (false) add(("), (s) => red(say(s), SAY), (r) => J(r) === '["③ 도끼가 아직 없음 — 돌은 도끼 몫"]'); ok(z[0], '미끼 ㉢ 연장에 드는 것을 안 봄 → ③ 도끼 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b('|| ask(r.k)) continue;', ') continue;'), (s) => red(say(s), SAY), (r) => r.includes('③ 제 마을 판에 돌 줄')); ok(z[0], '미끼 ㉣ 부탁을 안 봄 → ③ 판의 줄 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b('if (near) return near;', ''), (s) => red(chill(s), COLD), (r) => r.length === COLD.filter((x) => x[2] !== '쉼터').length); ok(z[0], '미끼 ㉤ 불을 안 견줌(종전) → ⑤ 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b('!(sec + (I.coldGo ? 0 : ONB_COLD_SPARE) < steps / onbNearSps(I, 0))', 'false'), (s) => red(chill(s), COLD), (r) => r.includes('⑤ 나무 셋 · 쉼터 20걸음')); ok(z[0], '미끼 ㉥ 걷는 초를 안 견줌 → ⑤ 가까운 쉼터 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b('return q ? sec + q.steps / sps : null;', 'return sec;'), (s) => red(chill(s), COLD), (r) => J(r) === '["⑤ 마을 땅 안 · 빈 땅 150걸음 · 쉼터 160걸음"]'); ok(z[0], '미끼 ㉦ 마을 땅을 안 침 → ⑤ 먼 빈 땅 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b('(I.coldGo ? 0 : ONB_COLD_SPARE)', 'ONB_COLD_SPARE'), (s) => [kind(ask(client(s), { sh: 70, tree: 10, go: true }))], (r) => r[0] === '쉼터'); ok(z[0], '미끼 ㉧ 나선 뒤에도 여유를 물음 → ⑥ 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b('if (p.coldFire) return { x: me.x, y: me.y, steps: p.coldWay };', ''), (s) => red(road(s), ROAD), (r) => r.includes('⑦ 체력이 깎이는 추위 · 나무 셋 · 이웃 150걸음 앞 · 쉼터 600걸음 뒤')); ok(z[0], '미끼 ㉨ 불의 걸음을 안 말함 → ⑦ 가진 나무를 두고 마을로 감 빨강 — 바꾼 자리 1곳', z[1]);
z = bait(b('>= ONB_BODY_DRAIN ? sec * onbNearSps(I, 0) : steps,', '>= 0 ? sec * onbNearSps(I, 0) : steps,'), (s) => red(road(s), ROAD), (r) => r.some((x) => /겨울 임업2/.test(x))); ok(z[0], '미끼 ㉩ 덜 추울 때도 불부터 → ⑦ 마저 갈 이웃 길 빨강 — 바꾼 자리 1곳', z[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
