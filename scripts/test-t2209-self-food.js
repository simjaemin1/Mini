#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 2   ← [T2209] 미끼 둘(집 없음 문을 걷음 · 가방에 먹을 것이 있어도 낚시 사다리) — 미끼 판정 줄 2개 · 바꾼 자리 다 1
// === scripts/test-t2209-self-food.js — T2209 집이 선 마을 사람의 「지금 할 일」이 부탁이 없을 때 "쉬어 가기" 대신 제 먹을 것 마련을 건다 ===
//
// ★재는 것 — 제품 파일 원문(`public/client/70-lobby.js` 통째)을 vm 에 올리고 제품 함수(`onbSelfFoodPlan` · `onbNextPlan` · `onbFishWater` · `onbBoardKeyTxt`)를 그대로 부른다.
//   갈래마다 한 줄: ⓪ 집 없음 = null · ① 걸어 둔 굽기(받기 · 굽는 중) · 굽기(불 곁 모닥불 창 · 불 걸음 · 불 없음 → 불 피우기) · 낚시 사다리(재료 모으기 → 제작 [K] → 손에 들기 [I] → 물가 → [Shift F]) · 채집
//   ② 철 씨앗(제 집터 밖 → 집터 쪽 · 안 → 우클릭 심기) · ③ 마을 창 모자란 재료 보태기(갚음 없음 글) · ④ 할 것 없음 = null
//   칸 자리: 쉬어 가기 갈래(집 있음 → 제 먹을 것 · 집 없음 → 종전 쉬어 가기) · 첫 의뢰 뒤 갈래(ⓐ 집 선 사람에게 빈터 말 없음 · 걸린 부탁이 있으면 부탁 칸)
//   ⓑ [Shift G] 가 여는 창 이름 — 마을 창 손잡이 켬 = 마을 창 · 끔 = 게시판(종전 글)
// 실행: node scripts/test-t2209-self-food.js
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
const LOB = rd('public/client/70-lobby.js');
function fakeDom() {
  const byId = new Map();
  const mk = (tag) => ({ tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false },
    appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: null };
  doc.body = mk('body');
  return doc;
}
const CELL = 32, CX = 100, CY = 100;
const FX = { berry: { hunger: 6, thirst: 4 }, fish_mackerel: { hunger: 4, thirst: 0 }, grilled_mackerel: { hunger: 9, thirst: 0 }, herb: { hunger: 0.3, thirst: 1 }, seed_millet: { hunger: 0, thirst: 0 } };
const BARE = { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['grass'], pebble: ['rock'] };
const KO = { berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀줄기', grass: '풀', crude_rod: '막대 낚싯대', fish_mackerel: '고등어', grilled_mackerel: '구운 고등어', seed_millet: '조 씨앗', rock: '바위', pebble: '자갈', log: '통나무' };
const ROD = { crude_rod: { label: '막대 낚싯대', cost: { twig: 2, fiber: 2 } } };
const COOK = { grilled_mackerel: { cost: { fish_mackerel: 1 }, produces: { grilled_mackerel: 1 }, label: '구운 고등어', item: true, forItem: 'fish_mackerel' }, stew: { cost: { meat_raw: 1 }, label: '고기 국' } };
const px = (dx, dy) => ({ x: (CX + dx + 0.5) * CELL, y: (CY + dy + 0.5) * CELL });
const me = px(0, 0);
function load(src, opt) {
  const o = opt || {};
  const C = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: me.x, y: me.y } };
  vm.createContext(C);
  vm.runInContext(src, C, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, C);
  C.CL_BUILDING_SIZE = CELL; C.isTerrainBlockedAtAbs = () => false;
  if (o.vv !== undefined) C.vvKnobOn = () => !!o.vv;
  return C;
}
const nearRes = (types) => (types.indexOf('berry_bush') >= 0 ? { type: 'berry_bush', x: px(4, 0).x, y: px(4, 0).y, d: 4 * CELL } : (types.indexOf('grass') >= 0 ? { type: 'grass', x: px(0, 3).x, y: px(0, 3).y, d: 3 * CELL } : null));
const baseI = (extra) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '모닥불 곁에서 쉬게'] }, nearVid: 1, me: { x: me.x, y: me.y }, off: { x: 0, y: 0 },
  anchor: (vid) => (vid === 1 ? { x: px(0, -5).x, y: px(0, -5).y, name: '어촌2' } : null), itemKo: (k) => KO[k] || k,
  words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, nearRes, bag: {}, tools: [], held: null, recipes: ROD, cookRecipes: COOK,
  homeOwn: true, fishWater: () => null, bodyNeed: { thirst: 0, hunger: 0, cold: 0 } }, extra || {});
const txt = (p) => (p && p.guide ? p.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('') : '');
function self(C, I) { C.__I = I; const p = vm.runInContext('onbSelfFoodPlan(__I, (k) => ({ k }))', C); return p ? JSON.parse(JSON.stringify(p)) : null; }
function next(C, I) { C.__I = I; return JSON.parse(JSON.stringify(vm.runInContext('onbNextPlan(__I)', C))); }

function rows(src) {
  const C = load(src, { vv: true }), r = {};
  const W = { x: px(6, 0).x, y: px(6, 0).y, d: 6 * CELL };
  // ⓪ 집 없음 = null(종전 칸)
  r.noHome = self(C, baseI({ homeOwn: false, fishWater: () => W })) === null;
  // ① 굽기 — 제 불 곁
  const fireNear = { x: px(1, 0).x, y: px(1, 0).y, lit: true }, fireFar = { x: px(10, 0).x, y: px(10, 0).y, lit: true };
  const g1 = self(C, baseI({ bag: { fish_mackerel: 1 }, myFire: fireNear }));
  r.cook = !!g1 && g1.selfFood === 'cook' && !g1.target && txt(g1).indexOf('[Shift K]') >= 0 && txt(g1).indexOf('구운 고등어의 만들기') >= 0 && txt(g1).indexOf('[R]') < 0;
  r.cookTxt = txt(g1);
  const g2 = self(C, baseI({ bag: { fish_mackerel: 1 }, myFire: fireFar }));
  r.cookGo = !!g2 && g2.selfFood === 'cook' && g2.target && g2.target.x === fireFar.x && g2.target.y === fireFar.y;
  const g2b = self(C, baseI({ bag: { fish_mackerel: 1 }, myFire: Object.assign({}, fireNear, { lit: false }), fishWater: () => W }));
  r.cookDead = !!g2b && g2b.selfFood !== 'cook';   // 꺼진 불은 요리 자리가 아님 → 낚시 · 불 피우기 등
  // ① 걸어 둔 굽기 — 다 됨 → 받기 · 굽는 중 → 기다림(가방에 날 물고기가 또 있어도 받기가 먼저)
  const k1 = self(C, baseI({ cookJob: { label: '구운 고등어', done: true, near: true }, bag: { fish_mackerel: 1 }, myFire: fireNear }));
  r.collect = !!k1 && k1.selfFood === 'collect' && txt(k1).indexOf('받기') >= 0;
  const k2 = self(C, baseI({ cookJob: { label: '구운 고등어', done: false, near: true } }));
  r.cooking = !!k2 && k2.selfFood === 'cooking';
  // ① 낚시 사다리
  const f1 = self(C, baseI({ fishWater: () => W, bag: { twig: 2, fiber: 2 } }));
  r.rod = !!f1 && f1.selfFood === 'rod' && txt(f1).indexOf('[K]') >= 0;
  const f2 = self(C, baseI({ fishWater: () => W, bag: { twig: 2 } }));
  r.rodMat = !!f2 && f2.selfFood === 'rodMat' && f2.target && f2.target.x === px(0, 3).x && txt(f2).indexOf('풀줄기') >= 0;
  r.rodMatTxt = txt(f2);
  const f3 = self(C, baseI({ fishWater: () => W, tools: [{ id: 't7', type: 'crude_rod' }], held: null }));
  r.hold = !!f3 && f3.selfFood === 'hold' && txt(f3).indexOf('[I]') >= 0;
  const f4 = self(C, baseI({ fishWater: () => W, tools: [{ id: 't7', type: 'crude_rod' }], held: 't7' }));
  r.water = !!f4 && f4.selfFood === 'water' && f4.target && f4.target.x === W.x && f4.target.y === W.y;
  const f5 = self(C, baseI({ fishWater: () => ({ adj: true }), tools: [{ id: 't7', type: 'crude_rod' }], held: 't7' }));
  r.fish = !!f5 && f5.selfFood === 'fish' && txt(f5).indexOf('[Shift F]') >= 0;
  r.fishTxt = txt(f5);
  // ① 채집 — 물이 없으면 덤불
  const h1 = self(C, baseI({}));
  r.forage = !!h1 && h1.selfFood === 'forage' && h1.target && h1.target.x === px(4, 0).x;
  // ① 가방에 먹을 것이 있으면 낚시 · 채집 안 함(씨 · 보태기 없으면 null)
  r.fed = self(C, baseI({ bag: { berry: 3 }, fishWater: () => W })) === null;
  // ② 철 씨앗
  const sd = { seed: 'seed_millet', crop: 'millet', ko: '조', days: 40 };
  const s1 = self(C, baseI({ bag: { berry: 3, seed_millet: 2 }, sowSeed: sd, myLand: { x: px(8, 8).x, y: px(8, 8).y, inside: false } }));
  r.sowGo = !!s1 && s1.selfFood === 'sowGo' && s1.target && s1.target.x === px(8, 8).x;
  const s2 = self(C, baseI({ bag: { berry: 3, seed_millet: 2 }, sowSeed: sd, myLand: { x: me.x, y: me.y, inside: true } }));
  r.sow = !!s2 && s2.selfFood === 'sow' && txt(s2).indexOf('조 심기') >= 0 && txt(s2).indexOf('[I]') >= 0;
  // ③ 보태기
  const v1 = self(C, baseI({ bag: { berry: 3, log: 2 }, vvNeed: { name: '움집 짓기', item: '통나무', have: 1, need: 4 } }));
  r.give = !!v1 && v1.selfFood === 'give' && txt(v1).indexOf('갚는 것은 없습니다') >= 0 && txt(v1).indexOf('1/4') >= 0;
  // 칸 자리 — 쉬어 가기 갈래(제 불이 섰음 · 부탁 없음)
  const n1 = next(C, baseI({ myFire: fireNear, fishWater: () => W, tools: [{ id: 't7', type: 'crude_rod' }], held: 't7' }));
  r.restSelf = n1.stage === 'self' && n1.selfFood === 'water';
  const n2 = next(C, baseI({ homeOwn: false, myFire: fireNear, fishWater: () => W }));
  r.restOld = n2.stage !== 'self';
  // ⓐ 첫 의뢰 뒤 — 집 선 사람에게 "빈터" 말 없음 · 걸린 부탁이 있으면 부탁 칸
  const st = { vid: 1, firstDone: true, need: 3, contrib: 1 };
  const a1 = next(C, baseI({ state: st, bag: { berry: 3 } }));
  r.aNoLot = a1.stage === 'more' && txt(a1).indexOf('빈터') < 0 && txt(a1).indexOf('마을 부탁을 채울 수 있습니다') >= 0;
  const a2 = next(C, baseI({ state: st, homeOwn: false }));
  r.aOld = txt(a2).indexOf('의뢰를 2번 더 하면 촌장이 빈터를 내어 줍니다') >= 0;
  const a3 = next(C, baseI({ state: st, greet: { vid: 1, lines: ['', '', ''], quest: { item: 'log', remain: 1 } } }));
  r.aQuest = a3.stage === 'more' && a3.selfFood === undefined;
  // 집 선 사람에게 빈터 터 잡기 칸 없음(앞 판 농촌1 — 빈터 밖에 집을 지은 손님에게 "터에 쓸 돌 모으기" 23.6분)
  const sj = { vid: 1, firstDone: true, need: 3, contrib: 1, lotOk: true, lot: { x: px(20, 0).x, y: px(20, 0).y, r: 96 } };
  const j1 = next(C, baseI({ state: sj, join: { member: true }, firstJoin: { cost: { wood: 12, stone: 8 } }, bag: { berry: 3 }, inv: { wood: 15 } }));
  r.noClaim = j1.stage !== 'claim' && j1.stage !== 'lot';
  const j2 = next(C, baseI({ state: sj, homeOwn: false, join: { member: true }, firstJoin: { cost: { wood: 12, stone: 8 } }, inv: { wood: 15 } }));
  r.claimOld = j2.stage === 'claim';
  r.claimTxt = `${j1.stage}/${j1.item} ↔ ${j2.stage}/${j2.item}`;
  // ⓑ 창 이름
  r.bVv = txt(a1).indexOf('마을 창은 마을 한복판에서 [Shift G] 키로 엽니다') >= 0 && txt(a1).indexOf('게시판') < 0;
  const C0 = load(src, { vv: false });
  const b0 = next(C0, baseI({ state: st, homeOwn: false }));
  r.bOld = txt(b0).indexOf('게시판은 마을 한복판에서 [Shift G] 키로 봅니다') >= 0;
  // 물 찾기 — 바다도 낚을 물 · 바로 옆이면 adj
  const sea = new Set([(CX + 5) + ',' + CY]);
  C.isWaterAtAbs = (x, y) => sea.has(Math.floor(x / CELL) + ',' + Math.floor(y / CELL));
  C.isStreamAtAbs = () => false;
  C.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 } };
  const w1 = vm.runInContext('onbFishWater(__c)', C);
  r.seaFar = !!w1 && !w1.adj && w1.x === px(5, 0).x && w1.y === px(5, 0).y;
  sea.add((CX + 1) + ',' + CY);
  const w2 = vm.runInContext('onbFishWater(__c)', C);
  r.seaAdj = !!w2 && w2.adj === true;
  return r;
}

console.log('── T2209 집 선 사람의 제 먹을 것 마련 ──');
const R = rows(LOB);
ok(R.noHome, '⓪ 집 없음 → null(종전 칸 그대로)');
ok(R.cook, '① 굽기 — 가방의 물고기 · 제 불 곁 → 모닥불 창(시설 제작창 · [Shift K]) · 어종 이름 · [R] 요리 창 아님', R.cookTxt);
ok(R.collect, '① 걸어 둔 굽기가 다 됨 → 모닥불 창 받기');
ok(R.cooking, '① 굽는 중 → 기다림 칸');
ok(R.cookGo, '① 굽기 — 제 불이 멀면 불 쪽 목표');
ok(R.cookDead, '① 꺼진 제 불은 굽는 자리가 아님');
ok(R.rod, '① 낚시 — 재료 다 있음 → 막대 낚싯대 제작 [K]');
ok(R.rodMat, '① 낚시 — 재료 모자람 → 그 재료가 나는 자연물 쪽 [E]', R.rodMatTxt);
ok(R.hold, '① 낚시 — 낚싯대를 안 들었음 → 손에 들기 [I]');
ok(R.water, '① 낚시 — 들었고 물이 멀면 물 칸 목표');
ok(R.fish, '① 낚시 — 물 바로 옆 → [Shift F]', R.fishTxt);
ok(R.forage, '① 물이 없으면 채집(덤불 쪽)');
ok(R.fed, '① 가방에 먹을 것이 있으면 먹을 것 걸음 없음 → null');
ok(R.sowGo, '② 철 씨앗 · 제 집터 밖 → 집터 쪽');
ok(R.sow, '② 철 씨앗 · 집터 안 → 가방 우클릭 심기');
ok(R.give, '③ 마을 창 모자란 재료 → 보태기(갚음 없음 · have/need)');
ok(R.restSelf, '칸 — 부탁 없음 · 제 불 섰음 · 집 있음 → 쉬어 가기 대신 제 먹을 것');
ok(R.restOld, '칸 — 집 없음 → 종전 칸(제 먹을 것 아님)');
ok(R.aNoLot, 'ⓐ 첫 의뢰 뒤 · 집 선 사람 → "빈터" 말 없음');
ok(R.aOld, 'ⓐ 집 없는 사람 → 종전 "빈터를 내어 줍니다" 그대로');
ok(R.aQuest, 'ⓐ 걸린 부탁이 있으면 부탁 칸(제 먹을 것이 앞서지 않음)');
ok(R.noClaim, '집 선 사람(빈터 밖 제 집) → 빈터 터 잡기 칸 없음', R.claimTxt);
ok(R.claimOld, '집 없는 사람 → 종전 터 잡기 칸 그대로');
ok(R.bVv, 'ⓑ 마을 창 켬 → [Shift G] 글이 "마을 창"');
ok(R.bOld, 'ⓑ 마을 창 끔 → 종전 "게시판" 글');
ok(R.seaFar, '물 찾기 — 바다도 낚을 물(가장 가까운 칸)');
ok(R.seaAdj, '물 찾기 — 바로 옆이면 adj');

console.log('── 미끼(제품 글자를 한 자리 바꿔 빨강이 나야 함) ──');
{
  const a = '  if (!I || !I.homeOwn) return null;\n', b = '  if (!I) return null;\n';
  const n = LOB.split(a).length - 1, B1 = rows(LOB.split(a).join(b));
  ok(n === 1 && !(B1.noHome && B1.restOld), '★미끼 ① 집 없음 문을 걷으면(바꾼 자리 1) 집 없는 손님에게도 제 먹을 것 칸이라 빨강', `바꾼 자리 ${n}`);
}
{
  const a = '  if (!hasFood) {\n', b = '  if (true) {\n';
  const n = LOB.split(a).length - 1, B2 = rows(LOB.split(a).join(b));
  ok(n === 1 && !B2.fed, '★미끼 ② 가방에 먹을 것이 있어도 낚시 사다리를 걸면(바꾼 자리 1) 빨강', `바꾼 자리 ${n}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
