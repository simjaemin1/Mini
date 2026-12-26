#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2353-guest-leftover.js — 새 손님 남은 뿌리 넷: 낚던 자리 · 물 건너 제 모닥불 · 불 곁 먹을 것 · 광석 부탁 도구 걸음 (T2353) ===
// ★왜 [지시 T2353 · T2346 손님 판] 봄 임업1 은 방금 낚던 물가를 잊고 "조금 걸어 보십시오"만 12분 · 봄 어촌1 은 물 건너 제 모닥불을 곧은 방향으로 가리켜 허기 0 ·
//   불 걸음은 가방에 먹을 것이 있어도 "불 곁에 머무르십시오" · 첫 부탁 광석 칸은 곡괭이 값만 말하고 걸음이 없다(가을 12 ~ 14분).
// 클라 칸(vm · 제품 글자 그대로 `onbNextPlan` · `onbLineCut` · `onbFishSpotNote`):
//   ① 본 물 없음 + 서버 답 "없음" + 낚은 자리 있음 → 그 자리 쪽 · 걸음 | 서버 답 있음 → 서버 길 | 자리 없음 · 답 앞 · 와 보니 물 없음 → 종전 글
//   ② 내 모닥불까지 곧은 줄이 물에 끊김 → 서버의 걸어서 닿는 불 | 안 끊김 → 내 모닥불(종전) | 서버 "없음" → 이쪽에 새 불 | 서버 둘레 밖 → 종전
//   ③ 불 곁 + 배고픔 1단계 → 가방의 것 먹기 · 굽기 · 받기 | 가방이 비면 · 안 고프면 종전 글 | 둘레 덤불로 불을 떠나라고 안 함 | 추위 칸도
//   ④ 광석 부탁 → 곡괭이 도구 사다리 한 걸음씩 | 배고픔 2단계 · 목마름이면 몸 걸음이 먼저 | 곡괭이가 있으면 광맥 한 줄
// 미끼: ㉠ 낚은 자리를 뺌 → ① · ㉡ 끊김 가름을 뺌 → ② · ㉢ 불 칸의 먹을 것을 뺌 → ③ · ㉣ 광석 사다리를 뺌 → ④ · ㉤ 추위 칸의 먹을 것을 뺌 → ③
'use strict';
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LSRC = rd('public/client/70-lobby.js');
const DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();

let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

// ⑤ 서버 정본 — 구운 어종 표(요리 표 · 이름)와 어종 무게. 허기는 T2343 판이 잰 붕어 0.3 kg = +3.2 의 kg 비례(서버 음식 표는 존이 뜰 때 무게로 채운다)
const FG = require(path.join(ROOT, 'server/fish-grill.js')), FP = require(path.join(ROOT, 'server/freshfish.js'));
const CR = FG.cookMap(), KO = FG.labelMap();
const FX = { food: { hunger: 40 }, berry: { hunger: 6, thirst: 4 }, mushroom: { hunger: 0.77, thirst: 1 } };
for (const id of Object.keys(CR)) { const kg = FP.isFish(CR[id].forItem) ? FP.kgOf(CR[id].forItem) : 0; if (kg > 0) FX[id] = { hunger: 3.2 * kg / 0.3 }; }

function fakeDom() {
  const byId = new Map();
  const mk = (tag) => ({ tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false },
    appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: null }; doc.body = mk('body'); return doc;
}
function clientRun(src) {
  const CELL = 32, me = { x: 100.5 * CELL, y: 100.5 * CELL };
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: me.x, y: me.y } };
  vm.createContext(Cx);
  vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, Cx);
  vm.runInContext(rd('public/water-e.js'), Cx, { filename: 'public/water-e.js' });
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const ko = Object.assign({ berry: '열매', mushroom: '버섯', mushroom_patch: '버섯밭', berry_bush: '덤불', twig: '잔가지', fiber: '풀', crude_rod: '막대 낚싯대', ore_gold: '금 광석', minnow: '피라미', crucian: '붕어', wood: '나무', stone: '돌', pebble: '자갈', tree: '나무', rock: '바위', pickaxe: '곡괭이', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이' }, KO);
  const BARE = { mushroom: ['mushroom_patch'], berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'] };
  const rod = [{ id: 'r1', type: 'crude_rod', d: 25 }];
  const RH = (a) => (k, it) => (a[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : a[k]);
  const NO = { food: { ok: false } };
  //   ★[T2414] 빈터는 이미 받음(own) — 여기서 재는 것은 광석 사다리다(빈터 없는 손님의 광석뿐인 부탁은 문 여는 길 · 먹을 것으로 바뀐다)
  const base = (extra) => Object.assign({ state: { vid: 1, own: { need: 5 } }, greet: { vid: 1, lines: ['', ''], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null,
    itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, bodyNeed: { thirst: 0, hunger: 2, cold: 0 }, bag: {},
    nearRes: () => null, boardFood: () => null, recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } }, cookRecipes: CR, tools: rod, held: 'r1', fishWater: () => ({ adj: true }), winterOff: true, reach: RH(NO) }, extra || {});
  const run = (code, I) => { Cx.__I = I; const o = vm.runInContext(code, Cx); return o == null ? null : o; };
  const plan = (I) => { const p = run('onbNextPlan(__I)', I); if (!p) return { t: '(칸 없음)' };
    return { p, fish: !!p.fishLadder, item: p.item, stage: p.stage, food: p.food, n: p.foodN, tgt: p.target, btn: p.btn || null, reach: p.reach || null, t: (p.guide || []).map((x) => (x && x.k ? `[${x.k}]` : x)).join('') }; };
  const r = {};
  const NOF = { food: { ok: false }, fish: { ok: false } };
  const at = (dx, dy) => ({ x: me.x + dx * CELL, y: me.y + dy * CELL });
  // ① 낚은 자리 — 실제 적는 함수로
  let spot = null; try { Cx.myAbsPredicted = at(0, -200); vm.runInContext('onbFishSpotNote()', Cx); spot = vm.runInContext('onbFishSpot', Cx); } catch (e) {} Cx.myAbsPredicted = { x: me.x, y: me.y };
  const W0 = (x) => base(Object.assign({ fishWater: () => null, reach: RH(NOF), fishSpot: spot }, x || {}));
  r.spot = plan(W0());
  r.noSpot = plan(W0({ fishSpot: null }));
  r.spotSrv = plan(W0({ reach: RH({ food: { ok: false }, fish: { ok: true, dir: '동쪽', steps: 40 } }) }));
  r.spotWait = plan(W0({ reach: RH(NO) }));
  r.spotHere = plan(W0({ fishSpot: at(0, 0) }));
  // ② 세로 강(x = 104 칸) 건너 내 모닥불
  const river = (x) => Math.floor(x / CELL) === 104;
  Cx.isTerrainBlockedAtAbs = river;
  let cutFn = () => false; try { cutFn = vm.runInContext('(t) => onbLineCut(t)', Cx); cutFn(at(1, 0)); } catch (e) { cutFn = () => false; }
  r.cutRaw = [cutFn(at(20, 0)), cutFn(at(-20, 0)), cutFn(at(3, 0))];
  const HE = { ok: true, dir: '북쪽', steps: 33, around: true, bk: '화덕' };
  const F = (x, c) => base(Object.assign({ bag: { crucian: 1 }, myFire: Object.assign({ lit: true }, at(20, 0)), lineCut: cutFn, reach: RH({ food: { ok: false }, cook: c }) }, x || {}));
  const BR = { campfire: { _buildType: 'campfire', label: '모닥불', wood: 2 } };
  r.fireCut = plan(F({}, HE));
  r.fireClear = plan(F({ myFire: Object.assign({ lit: true }, at(-20, 0)) }, HE));
  r.fireNone = plan(F({ bldRecipes: BR, bag: { crucian: 1, wood: 2 } }, { ok: false }));
  r.fireOut = plan(F({}, { ok: false, out: true }));
  r.homeCut = (() => { const p = run('onbSelfFoodPlan(__I, (k) => ({ k }))', F({ homeOwn: true }, HE)); return p ? p.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('') : ''; })();
  Cx.isTerrainBlockedAtAbs = () => false;
  // ③ 불 곁 — 새 세계(부탁 없음)
  const N = (x) => base(Object.assign({ greet: { vid: 1, lines: ['', ''], quest: null }, bodyNeed: { thirst: 0, hunger: 1, cold: 1 }, myFire: Object.assign({ lit: true }, at(1, 0)), nearRes: () => Object.assign({ type: 'berry_bush', d: 200 }, at(6, 0)) }, x || {}));
  r.nEat = plan(N({ bag: { grilled_crucian: 1 } }));
  r.nCook = plan(N({ bag: { crucian: 1 }, cookHere: true }));
  r.nTake = plan(N({ cookJob: { label: '구운 붕어', done: true, near: true } }));
  r.nBare = plan(N({ bodyNeed: { thirst: 0, hunger: 1, cold: 1 } }));   // [T2400] 불 곁에 세우는 것은 추위 무들이 있을 때만
  r.nFull = plan(N({ bag: { grilled_crucian: 1 }, bodyNeed: { thirst: 0, hunger: 0, cold: 1 } }));
  const cold = (x) => N(Object.assign({ bodyNeed: { thirst: 0, hunger: 1, cold: 2 }, litFire: () => at(1, 0), greet: { vid: 1, lines: ['', ''], quest: { item: 'ore_gold', remain: 1 } } }, x));
  r.cEat = plan(cold({ bag: { grilled_crucian: 1 } }));
  r.cBare = plan(cold({}));
  r.cFar = plan(cold({ bag: { grilled_crucian: 1 }, litFire: () => at(12, 0) }));
  // ④ 광석 부탁
  const TC = { bare: Object.assign({ pebble: ['rock'] }, BARE), via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } },
    verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
  const RC = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, pickaxe: { cost: { wood: 3, stone: 5 } }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } };
  const Q = (x) => base(Object.assign({ toolCfg: TC, recipes: RC, winterOff: false, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, tools: [], held: null }, x || {}));
  const tree = (t) => (t.indexOf('tree') >= 0 ? Object.assign({ type: 'tree', d: 160 }, at(5, 0)) : null);
  const T1 = (t) => [{ id: 'q', type: t, d: 9 }];
  r.ore = plan(Q());
  r.oreTree = plan(Q({ tools: T1('crude_axe'), held: 'q', nearRes: tree }));
  r.oreNoTree = plan(Q({ tools: T1('crude_axe'), held: 'q' }));
  r.oreStone = plan(Q({ bag: { wood: 3 }, tools: T1('crude_axe'), held: 'q' }));
  r.oreMake = plan(Q({ bag: { wood: 3, stone: 5 } }));
  r.oreDone = plan(Q({ tools: T1('pickaxe'), held: 'q' }));
  r.oreHungry = plan(Q({ bodyNeed: { thirst: 0, hunger: 2, cold: 0 } }));
  r.oreThirst = plan(Q({ bodyNeed: { thirst: 2, hunger: 0, cold: 0 }, water: () => ({ adj: true }) }));
  r.oreOff1 = plan(Q({ winterOff: true, bodyNeed: { thirst: 0, hunger: 1, cold: 0 }, tools: [{ id: 'r1', type: 'crude_rod', d: 9 }], held: 'r1' }));
  return r;
}

const STAY = /불 곁에 머무르/;
const T = {
  a: (r) => r.spot.item === '아까 낚던 물가로 가기' && r.spot.t === '배가 고픕니다. 아까 낚던 물가는 해 뜨는 북쪽으로 200걸음입니다. 물가에 서서 낚싯줄을 던지십시오. 던지기는 [Shift F] 키입니다.' && !!r.spot.tgt,
  b: (r) => r.fireCut.reach === 'cook' && !r.fireCut.tgt && /걸어서 닿는 화덕은 북쪽으로 돌아 33걸음입니다/.test(r.fireCut.t) && !/내 모닥불/.test(r.fireCut.t),
  c: (r) => r.nEat.food === 'grilled_crucian' && r.nCook.item === '구운 붕어 굽기' && r.nTake.item === '구운 붕어 받기',
  d: (r) => r.ore.stage === 'tool' && r.ore.p.step.make === 'crude_axe' && /금 광석은 광맥에서 곡괭이로 캡니다\. 곡괭이에 나무가 듭니다\./.test(r.ore.t),
  e: (r) => r.cEat.food === 'grilled_crucian',
};
console.log('\n=== 새 손님 남은 뿌리 넷 (T2353) ===');
const R = clientRun(LSRC);
ok(T.a(R), '① 낚을 물이 안 보이고 서버 답도 없음 → 아까 낚던 물가 쪽 · 걸음', R.spot.t);
ok(/조금 걸어 보십시오/.test(R.noSpot.t) && /조금 걸어 보십시오/.test(R.spotWait.t) && /조금 걸어 보십시오/.test(R.spotHere.t), '① 낚은 적 없음 · 서버 답 앞 · 그 자리에 와도 물 없음 → 종전 글', R.spotHere.t);
ok(R.spotSrv.reach === 'fish' && /동쪽으로 40걸음/.test(R.spotSrv.t), '① 서버가 닿는 물을 답함 → 그 길(종전)', R.spotSrv.t);
ok(/if \(typeof onbFishSpotNote === 'function'\) onbFishSpotNote\(\);/.test(rd('public/client/30-n-net.js').split("msg.type === 'fish_catch'")[1].slice(0, 700)) && /fishSpot: onbFishSpot,/.test(LSRC) && /lineCut: \(t\) => onbLineCut\(t\),/.test(LSRC), '① [이음] 낚음 쪽지에서 자리를 적고 칸 입력에 실림');
ok(R.cutRaw[0] === true && R.cutRaw[1] === false && R.cutRaw[2] === false, '② [전제] 강 건너는 끊김 · 이쪽은 안 끊김', JSON.stringify(R.cutRaw));
ok(T.b(R), '② 물 건너 내 모닥불 → 서버의 걸어서 닿는 불', R.fireCut.t);
ok(!!R.fireClear.tgt && /내 모닥불은 .*20걸음/.test(R.fireClear.t), '② 곧게 닿는 내 모닥불 → 종전', R.fireClear.t);
ok(R.fireNone.item === '모닥불 피우기' && !STAY.test(R.fireNone.t) && /내 모닥불은/.test(R.fireOut.t), '② 서버 "없음" → 이쪽에 새 불 · 둘레 밖 → 종전', `${R.fireNone.t} | ${R.fireOut.t}`);
ok(/걸어서 닿는 화덕은/.test(R.homeCut), '② 집 있는 손님 칸도 같은 가름', R.homeCut);
ok(T.c(R), '③ 불 곁 · 배고픔 1단계 → 먹기 · 굽기 · 받기', `${R.nEat.t} | ${R.nCook.item} | ${R.nTake.item}`);
ok(STAY.test(R.nBare.t) && STAY.test(R.nFull.t), '③ 추울 때 가방이 비었거나(덤불이 보여도) 안 고프면 종전 글 — 불을 떠나라고 안 함', R.nBare.t);
ok(T.e(R) && R.cBare.stage === 'warm' && R.cFar.stage === 'warm', '③ 추위 칸도 그 불 곁이면 먹기 먼저 · 가방이 비었거나 불이 멀면 종전', `${R.cEat.t} | ${R.cBare.item} | ${R.cFar.item}`);
ok(T.d(R), '④ 광석 부탁 → 곡괭이 도구 사다리 첫 걸음', R.ore.t);
ok(!!R.oreTree.tgt && R.oreTree.p.step.res === 'tree' && /둘레에 보이는 나무가 없습니다/.test(R.oreNoTree.t), '④ 돌도끼를 들면 보이는 나무 쪽 · 안 보이면 걷기 말', `${R.oreTree.t} | ${R.oreNoTree.t}`);
ok(R.oreStone.p.step.make === 'crude_pick' && R.oreMake.p.step.do === 'craft' && R.oreMake.p.step.what === 'pickaxe', '④ 나무가 차면 돌괭이 · 다 차면 곡괭이 만들기', `${R.oreStone.item} | ${R.oreMake.item}`);
ok(R.oreDone.stage === 'quest' && /광맥에서 곡괭이로 캡니다\.$/.test(R.oreDone.t), '④ 곡괭이가 있으면 광맥 한 줄(값은 안 말함)', R.oreDone.t);
ok(R.oreHungry.p.body === 'hunger' && R.oreThirst.p.body === 'thirst' && R.oreOff1.fish, '④ 배고픔 · 목마름 · 철 밖 낚시 길이 광석 걸음보다 먼저', `${R.oreHungry.item} | ${R.oreThirst.item} | ${R.oreOff1.item}`);

console.log('\n미끼');
const B = {
  a: ['  if (sp && I.me && RW && !RW.ok && ', '  if (false && sp && I.me && RW && !RW.ok && '],
  b: ['const cutF = !!(I.myFire && I.lineCut && I.lineCut(I.myFire))', 'const cutF = false'],
  c: ['{ const ff = onbDayFood(I, K) || onbFireFood(I, K); if (ff) {', '{ const ff = null; if (ff) {'],
  d: ['  if (pk.t === 3 && pc) {', '  if (false && pc) {'],
  e: ['const ff = onbFireFood(I, K, true);', 'const ff = null;'],
};
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let red = false; if (n === 1) { try { red = !T[k](clientRun(LSRC.split(B[k][0]).join(B[k][1]))); } catch (e) { red = false; } } return { n, red }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = bait('d'), be = bait('e');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 낚은 자리를 뺌 → ① 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 끊김 가름을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 불 칸의 먹을 것을 뺌 → ③ 빨강 — 바꾼 자리 1곳', `${bc.n}`);
ok(bd.n === 1 && bd.red, '미끼 ㉣ 광석 사다리를 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${bd.n}`);
ok(be.n === 1 && be.red, '미끼 ㉤ 추위 칸의 먹을 것을 뺌 → ③ 빨강 — 바꾼 자리 1곳', `${be.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
