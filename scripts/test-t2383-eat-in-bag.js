#!/usr/bin/env node
// @regress
// @bait 2
// === scripts/test-t2383-eat-in-bag.js — 「지금 할 일」: 가방에 성한 먹을 것이 있고 배고픔 1단계면 철과 상관없이 먹기 (T2383) ===
// ★왜 [지시 T2383 · 보고/T2380 §3] 여름 새 손님이 베리를 든 채 배고픔 2단계(허기 26 · 13.3분)까지 먹으라는 말을 못 들었다(철 밖만 1단계부터 말함).
// 클라 칸(vm · `onbNextPlan` 제품 글자 그대로):
//   ① 여름 · 배고픔 1 · 산딸기 → 어느 걸음(부탁 · 마을로 가기 · 빈터 · 첫 의뢰 뒤 · 막힌 도구) 위에서든 먹기 칸 · 글은 2단계 때와 같은 글자 · 철 안과 철 밖이 같음
//   ② 먹어서 배고픔 0 이 되면 하던 걸음 그대로 · 가방에 먹을 것이 없으면 배고픔 1 이어도 하던 걸음 그대로(둘레를 새로 묻지 않음)
//   ③ 안 권함 — 시든 것 · 상한 것 · 날고기(먹으면 체력이 깎임) · 허기가 안 오르는 약초 / 섞였으면 성한 묶음만
//   ④ 급한 줄이 앞 — 목마름 2 · 추위 2 · 배탈(체력 절반 밑) / 목마름 1 · 추위 1 은 먹기가 앞
//   ⑤ 다 모은 부탁이 있으면 첫 끼 앞 = 먹기 · 첫 끼 뒤 = 납품(T2374 와 같은 규칙)
// 미끼: ㉠ 먹기 줄을 뺌 → ① 빨강 · ㉡ 체력 깎는 것 거름을 뺌 → ③ 빨강(자리마다 1곳)
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
const KO = { berry: '산딸기', herb: '약초', meat_raw: '날고기', wood: '나무', pickaxe: '곡괭이', axe: '도끼' };

function run(src) {
  const me = { x: 3216, y: 3216 };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Date, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z',
    myAbsPredicted: me, CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  const asked = [], B = (hunger, x) => Object.assign({ thirst: 0, hunger, cold: 0 }, x || {});
  const lot = (stage, fresh, n) => ({ day: 1, k: 1, n: n || 1, stage, fresh });
  const plan = (o) => {
    const I = Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '', '나무를 구해 오게'], quest: { item: 'wood', remain: 4 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => ({ x: me.x, y: me.y, name: '가마을' }), itemKo: (k) => KO[k] || k,
      words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: { bare: { berry: ['berry_bush'] }, via: { wood: { verb: 'chop', res: 'tree' } }, verbs: { chop: { ok: ['axe'], make: 'axe', act: '나무를 벨' } } }, recipes: { axe: { label: '도끼', cost: { wood: 5, stone: 2 } } }, bldRecipes: {}, cookRecipes: {},
      foodFx: { berry: { hunger: 6, thirst: 4 }, herb: { hunger: 0, thirst: 1 }, meat_raw: { hunger: 20, hpDelta: -3 } }, bodyNeed: B(1), hunger: 50, hp: 100, hpMax: 100, bag: { berry: 2 }, tools: [{ id: 'a', type: 'axe', d: 9 }], held: 'a',
      nearRes: () => null, boardFood: () => null, fishWater: () => null, water: () => ({ adj: true }), litFire: () => null, seenShelter: () => null, winterOff: false, day: true, reach: (k) => { asked.push(k); return null; } }, o || {});
    Cx.__I = I; const p = JSON.parse(JSON.stringify(vm.runInContext('onbNextPlan(__I)', Cx))) || {};
    return { stage: p.stage, food: p.food, item: p.item, eatLot: p.eatLot, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join(''), all: JSON.stringify(p) };
  };
  const SPOT = {   // 하던 걸음 — 손님이 거치는 자리들
    부탁: {}, '마을로 가기': { greet: null, nearVid: null, anchor: () => ({ x: me.x, y: me.y - 3200, name: '가마을' }) }, 빈터: { state: { vid: 1, lotOk: true, lot: { x: me.x + 3200, y: me.y, r: 100 } } },
    '첫 의뢰 뒤': { state: { vid: 1, firstDone: true } }, '막힌 도구': { need: { verb: 'chop' }, tools: [], held: null },
  };
  const r = { spot: {}, back: {}, empty: {} };
  for (const k of Object.keys(SPOT)) {   // [T2414] '첫 의뢰 뒤'(빈터 없는 손님)는 걸린 부탁이 없으면 배고픔 칸이 서므로 empty 에서 뺌
    const S = SPOT[k], base = plan(Object.assign({}, S, { bodyNeed: B(0) }));
    r.spot[k] = plan(S); r.back[k] = [base.stage, base.stage !== 'eat' && !/배가 고픕니다/.test(base.t)];
    asked.length = 0; const e0 = plan(Object.assign({}, S, { bag: {}, bodyNeed: B(0) })), n0 = asked.length; asked.length = 0; const e1 = plan(Object.assign({}, S, { bag: {} })); if (k !== '첫 의뢰 뒤') r.empty[k] = e1.all === e0.all && asked.length === n0;
  }
  r.st2 = plan({ bodyNeed: B(2) }); r.winter = plan({ winterOff: true });
  r.bad = { wilt: plan({ lots: { berry: [lot('wilt', 0.5, 2)] } }), spoiled: plan({ lots: { berry: [lot('spoiled', 0, 2)] } }), raw: plan({ bag: { meat_raw: 3 } }), herb: plan({ bag: { herb: 3 } }) };
  r.mix = plan({ lots: { berry: [lot('wilt', 0.4), lot('fresh', 0.8)] } }); r.rawMix = plan({ bag: { meat_raw: 3, berry: 1 } });
  const SK = { sick: true, hp: 40 };
  r.order = { 목마름2: plan({ bodyNeed: B(1, { thirst: 2 }) }).stage, 추위2: plan({ bodyNeed: B(1, { cold: 2 }) }).stage, '배탈 · 체력 40': plan(SK).stage, 목마름1: plan({ bodyNeed: B(1, { thirst: 1 }) }).stage, 추위1: plan({ bodyNeed: B(1, { cold: 1 }) }).stage, '배탈 · 체력 90': plan({ sick: true, hp: 90 }).stage };
  const full = { bag: { berry: 2, wood: 4 } }; r.dlv = [plan(Object.assign({ fed: false }, full)), plan(Object.assign({ fed: true }, full)), plan({ fed: true }), plan(Object.assign({ fed: false }, full, { state: { vid: 1, own: { need: 5 } } })), plan(Object.assign({ fed: false }, full, { hunger: 20 }))];
  return r;
}
const T = {
  a: (r) => Object.values(r.spot).every((q) => q.stage === 'eat' && q.food === 'berry' && q.t === r.st2.t) && r.st2.stage === 'eat' && r.winter.t === r.st2.t,
  c: (r) => Object.values(r.bad).every((q) => q.stage && q.stage !== 'eat'),
};
console.log('\n=== 가방에 먹을 것이 있으면 배고픔 1단계부터 먹기 (T2383) ===');
const R = run(LSRC);
ok(T.a(R), '★① 여름 · 배고픔 1 · 산딸기 → 다섯 걸음 어디서든 먹기 칸 · 2단계 · 철 밖과 같은 글', `${Object.entries(R.spot).map(([k, q]) => `${k}:${q.stage}`).join(' · ')} | ${R.st2.t}`);
ok(Object.values(R.back).every((q) => q[1]), '② 배고픔 0 이면 하던 걸음', Object.entries(R.back).map(([k, q]) => `${k}:${q[0]}`).join(' · '));
ok(Object.values(R.empty).every(Boolean), '② 가방에 먹을 것이 없으면 배고픔 1 이어도 칸 글자 · 서버 물음 수가 그대로', JSON.stringify(R.empty));
ok(T.c(R), '★③ 시든 것 · 상한 것 · 날고기 · 약초뿐이면 안 권함', Object.entries(R.bad).map(([k, q]) => `${k}:${q.stage}`).join(' · '));
ok(R.mix.stage === 'eat' && R.mix.eatLot && R.mix.eatLot.item === 'berry' && /싱싱한 묶음/.test(R.mix.t) && R.rawMix.food === 'berry', '③ 섞였으면 성한 묶음 · 산딸기만', R.mix.t);
ok(R.order.목마름2 === 'drink' && !['eat', 'quest'].includes(R.order.추위2) && R.order['배탈 · 체력 40'] === 'sick', '★④ 목마름 2 · 추위 2 · 배탈(체력 절반 밑)이 먹기보다 앞', JSON.stringify(R.order));
ok(R.order.목마름1 === 'eat' && R.order.추위1 === 'eat' && R.order['배탈 · 체력 90'] === 'eat', '④ 목마름 1 · 추위 1 · 배탈 기운(체력 넉넉)이면 먹기');
ok(R.dlv[0].stage === 'quest' && R.dlv[3].stage === 'eat' && R.dlv[4].stage === 'eat' && R.dlv[1].stage === 'quest' && /납품/.test(R.dlv[1].t) && R.dlv[2].stage === 'eat', '⑤ 다 모은 부탁 — 첫 끼 앞 먹기(★[T2414] 빈터 없는 손님은 문 여는 납품 먼저 · 허기 20 이면 먹기) · 첫 끼 뒤 납품 · 덜 모았으면 먹기', R.dlv.map((q) => q.stage).join(' · '));
console.log('\n미끼');
const bait = (a, b) => { const s = LB.swap(LSRC, a, b); return { n: s.n, r: s.n === 1 ? run(s.src) : null }; };
const ba = bait('const ep = onbBagEat(I, K);', 'const ep = null;'), bb = bait('if (FX[k] && !((+FX[k].hpDelta || 0) < 0)) safe[k] = FX[k];', 'safe[k] = FX[k];');
ok(ba.n === 1 && !T.a(ba.r) && T.c(ba.r), '미끼 ㉠ 먹기 줄을 뺌 → ① 빨강 — 바꾼 자리 1곳', ba.r && Object.values(ba.r.spot).map((q) => q.stage).join(' · '));
ok(bb.n === 1 && T.a(bb.r) && !T.c(bb.r) && bb.r.bad.raw.stage === 'eat', '미끼 ㉡ 체력 깎는 것 거름을 뺌 → ③ 빨강 — 바꾼 자리 1곳', bb.r && bb.r.bad.raw.t);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
