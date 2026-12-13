#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 9   ← [T2209] 미끼 둘(집 없음 문을 걷음 · 가방에 먹을 것이 있어도 낚시 사다리) + [T2227] 셋(시작한 사다리 기억을 걷음 · 못 채울 부탁도 부탁 칸 · [R] 요리 창 없는 produces) + [T2240] 넷(개울 · 거절 기억 · 집 기억 · 불 사다리) — 미끼 판정 줄 9개 · 바꾼 자리 다 1
// === scripts/test-t2209-self-food.js — T2209 집이 선 마을 사람의 「지금 할 일」이 부탁이 없을 때 "쉬어 가기" 대신 제 먹을 것 마련을 건다 ===
//
// ★재는 것 — 제품 파일 원문(`public/client/70-lobby.js` 통째)을 vm 에 올리고 제품 함수(`onbSelfFoodPlan` · `onbNextPlan` · `onbFishWater` · `onbBoardKeyTxt`)를 그대로 부른다.
//   갈래마다 한 줄: ⓪ 집 없음 = null · ① 걸어 둔 굽기(받기 · 굽는 중) · 굽기(불 곁 모닥불 창 · 불 걸음 · 불 없음 → 불 피우기) · 낚시 사다리(재료 모으기 → 제작 [K] → 손에 들기 [I] → 물가 → [Shift F]) · 채집
//   ② 철 씨앗 심기는 뺌(null) · ③ 마을 창 모자란 재료 보태기(갚음 없음 글) · ④ 할 것 없음 = null
//   칸 자리: 쉬어 가기 갈래(집 있음 → 제 먹을 것 · 집 없음 → 종전 쉬어 가기) · 첫 의뢰 뒤 갈래(ⓐ 집 선 사람에게 빈터 말 없음 · 걸린 부탁이 있으면 부탁 칸)
//   ⓑ [Shift G] 가 여는 창 이름 — 마을 창 손잡이 켬 = 마을 창 · 끔 = 게시판(종전 글)
//   ★[T2227] 문 = 가방 먹을 것이 하루치 밑(허기 합 < 곡식 1개의 허기) · 시작한 사다리는 끝까지(`selfLadder`) · 채집이 야생 군락(버섯밭 · 나물밭)도 권함(「버섯 따기」 · 「나물 뜯기」)
//     · 집 선 사람의 부탁 칸은 지금 채울 수 있는 부탁(가방에 있음 · 맨손 곳 앎 · 도구 문)이 있을 때만 품목 · 얻는 길과 함께 — 없으면 제 먹을 것 · 쉬어 가기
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
const FX = { food: { hunger: 50, thirst: 0 }, mushroom: { hunger: 0.77, thirst: 1 }, vegetable: { hunger: 3, thirst: 1 }, berry: { hunger: 6, thirst: 4 }, fish_mackerel: { hunger: 4, thirst: 0 }, grilled_mackerel: { hunger: 9, thirst: 0 }, herb: { hunger: 0.3, thirst: 1 }, seed_millet: { hunger: 0, thirst: 0 } };
const BARE = { mushroom: ['mushroom_patch'], vegetable: ['greens_patch'], berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['grass'], pebble: ['rock'] };
const KO = { food: '곡식', mushroom: '버섯', mushroom_patch: '버섯밭', vegetable: '나물', greens_patch: '나물밭', ore_copper: '구리 광석', berry: '열매', berry_bush: '덤불', twig: '잔가지', fiber: '풀줄기', grass: '풀', crude_rod: '막대 낚싯대', fish_mackerel: '고등어', grilled_mackerel: '구운 고등어', seed_millet: '조 씨앗', rock: '바위', pebble: '자갈', log: '통나무' };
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
  // ① ★[T2227] 가방 먹을 것이 하루치(곡식 1개의 허기) 이상이면 낚시 · 채집 안 함(씨 · 보태기 없으면 null) · 하루치 밑(열매 3 = 18 < 50)이면 사다리
  r.fed = self(C, baseI({ bag: { food: 1 }, fishWater: () => W })) === null && self(C, baseI({ bag: { berry: 8, food: 1 }, fishWater: () => W })) === null;
  const lo = self(C, baseI({ bag: { berry: 3 }, fishWater: () => W }));
  r.low = !!lo && lo.selfFood === 'rodMat';
  // ① ★[T2227] 시작한 사다리는 끝까지 — 하루치가 찼어도 사다리 기억이 섰으면 낚시 걸음 · 기억이 없으면 null
  const sk = self(C, baseI({ bag: { food: 1, berry: 4 }, fishWater: () => W, tools: [{ id: 't7', type: 'crude_rod' }], held: 't7', selfLadder: true }));
  r.sticky = !!sk && sk.selfFood === 'water' && self(C, baseI({ bag: { food: 1, berry: 4 }, fishWater: () => W, tools: [{ id: 't7', type: 'crude_rod' }], held: 't7', selfLadder: false })) === null;
  //   사다리 기억 — 낚시 걸음이면 서고 · 받기 칸이면 내린다 · 집 없음이면 내린다
  C.__p = { selfFood: 'rodMat' }; C.__h = { homeOwn: true };
  vm.runInContext('onbSelfLadder = false; onbSelfLadderNote(__p, __h)', C); const s1 = vm.runInContext('onbSelfLadder', C);
  C.__p = { selfFood: 'forage' }; vm.runInContext('onbSelfLadderNote(__p, __h)', C); const s2 = vm.runInContext('onbSelfLadder', C);
  C.__p = { selfFood: 'collect' }; vm.runInContext('onbSelfLadderNote(__p, __h)', C); const s3 = vm.runInContext('onbSelfLadder', C);
  r.note = s1 === true && s2 === true && s3 === false;
  // ① ★[T2227] 채집 — 야생 군락: 버섯밭(허기 1 밑 버섯도) · 나물밭 → 「버섯 따기」 · 「나물 뜯기」(서버 동사 이름표)
  const VB = { mushroom_patch: '버섯 따기', greens_patch: '나물 뜯기', berry_bush: '열매 따기' };
  const nr = (ty) => (types) => (types.indexOf(ty) >= 0 ? { type: ty, x: px(3, 0).x, y: px(3, 0).y, d: 3 * CELL } : null);
  const m1 = self(C, baseI({ nearRes: nr('mushroom_patch'), resVerb: VB }));
  const m2 = self(C, baseI({ nearRes: nr('greens_patch'), resVerb: VB }));
  r.grove = !!m1 && m1.item === '버섯 따기' && txt(m1).indexOf('버섯밭 곁에서 [E] 키로 버섯 따기를 하십시오') >= 0 && !!m2 && m2.item === '나물 뜯기' && txt(m2).indexOf('나물 뜯기를') >= 0;
  r.groveTxt = txt(m1) + ' / ' + txt(m2);
  // ② 철 씨앗 심기는 뺐다(뒤 판 어촌2 — 제 집터 아홉 칸을 움집이 다 차지해 서버가 씨앗을 돌려줌) — 씨앗만 있으면 칸 없음
  r.noSow = self(C, baseI({ bag: { food: 1, seed_millet: 2 }, sowSeed: { seed: 'seed_millet', crop: 'millet', ko: '조', days: 40 }, myLand: { x: me.x, y: me.y, inside: true } })) === null;
  // ③ 보태기
  const v1 = self(C, baseI({ bag: { food: 1, log: 2 }, vvNeed: { name: '움집 짓기', item: '통나무', have: 1, need: 4 } }));
  r.give = !!v1 && v1.selfFood === 'give' && txt(v1).indexOf('갚는 것은 없습니다') >= 0 && txt(v1).indexOf('1/4') >= 0;
  //   ★[T2227] 마을 밖이면 제 마을 쪽 목표 · 마을 안이면 화살 없음
  const v2 = self(C, baseI({ bag: { food: 1, log: 2 }, nearVid: null, vvNeed: { name: '움집 짓기', item: '통나무', have: 1, need: 4 } }));
  r.giveGo = !!v2 && v2.selfFood === 'give' && !!v2.target && v2.target.x === px(0, -5).x && !v1.target;
  //   ★[T2227] 보태기 입력 — 모자란 몫이 낱개 하나 밑(3.97/4)이면 안 냄 · give 목록의 물건이 가방에 있어야
  const Cg = load(src, { vv: true });
  Cg.inventory = { log: 2 }; Cg.vvData = { projects: { active: [{ name: '움집 짓기', needs: [{ item: '나무', res: 'wood', have: 3.97, need: 4, give: ['log'] }] }] } };
  Cg.onbMyHome = () => true; Cg.onbCookJob = () => null; Cg.onbFishWater = () => null;
  const gi1 = vm.runInContext('onbSelfFoodInputs({}).vvNeed', Cg);
  Cg.vvData.projects.active[0].needs[0].have = 2.97;
  const gi2 = vm.runInContext('onbSelfFoodInputs({}).vvNeed', Cg);
  Cg.inventory = { wood: 2 };
  const gi3 = vm.runInContext('onbSelfFoodInputs({}).vvNeed', Cg);
  r.giveIn = gi1 === null && !!gi2 && gi2.have === 2.97 && gi3 === null;
  // 칸 자리 — 쉬어 가기 갈래(제 불이 섰음 · 부탁 없음)
  const n1 = next(C, baseI({ myFire: fireNear, fishWater: () => W, tools: [{ id: 't7', type: 'crude_rod' }], held: 't7' }));
  r.restSelf = n1.stage === 'self' && n1.selfFood === 'water';
  const n2 = next(C, baseI({ homeOwn: false, myFire: fireNear, fishWater: () => W }));
  r.restOld = n2.stage !== 'self';
  // ⓐ 첫 의뢰 뒤 — 집 선 사람에게 "빈터" 말 없음 · 걸린 부탁이 있으면 부탁 칸
  const st = { vid: 1, firstDone: true, need: 3, contrib: 1 };
  const a1 = next(C, baseI({ state: st, bag: { food: 1 } }));
  r.aNoLot = a1.stage === 'rest' && txt(a1).indexOf('빈터') < 0 && txt(a1).indexOf('지금 채울 수 있는 마을 부탁이 없습니다') >= 0 && a1.item !== '마을 부탁 들어주기';
  // ★[T2227] 채울 수 있는 부탁(맨손 곳 앎) → 품목 · 얻는 길 · 못 채울 부탁(광석)만 → 부탁 칸 없음 · 가방에 다 있음 → 납품
  const bd = (rows) => (vid) => (vid === 1 ? { rows } : null);
  const q1 = next(C, baseI({ state: st, bag: { food: 1 }, boards: bd([{ item: 'ore_copper', remain: 1, rewQty: 9 }, { item: 'berry', remain: 2, rewQty: 1 }]) }));
  r.aAsk = q1.stage === 'quest' && q1.item === '마을 부탁 — 열매 2개' && txt(q1).indexOf('덤불 곁에서 [E] 키로 얻습니다') >= 0;
  r.aAskTxt = `${q1.item} · ${txt(q1)}`;
  const q2 = next(C, baseI({ state: st, bag: { food: 1 }, boards: bd([{ item: 'ore_copper', remain: 1, rewQty: 9 }]) }));
  r.aAskNo = q2.stage !== 'quest' && q2.item !== '마을 부탁 들어주기';
  const q3 = next(C, baseI({ state: st, bag: { food: 1, ore_copper: 1 }, boards: bd([{ item: 'ore_copper', remain: 1, rewQty: 9 }]) }));
  r.aAskHave = q3.stage === 'quest' && txt(q3).indexOf('[Shift N]') >= 0;
  //   받은 판에 열린 줄이 없으면(남은 0) 옛 촌장 부탁(나무 1개 · 가방에 있음)으로 내려가지 않는다 — 판이 정본
  const q4 = next(C, baseI({ state: st, bag: { food: 1, log: 1 }, boards: bd([{ item: 'log', remain: 0, rewQty: 4 }]), greet: { vid: 1, lines: ['', '', ''], quest: { item: 'log', remain: 1 } } }));
  r.aAskStale = q4.stage !== 'quest';
  const a2 = next(C, baseI({ state: st, homeOwn: false }));
  r.aOld = txt(a2).indexOf('의뢰를 2번 더 하면 촌장이 빈터를 내어 줍니다') >= 0;
  const a3 = next(C, baseI({ state: st, bag: { food: 1 }, greet: { vid: 1, lines: ['', '', ''], quest: { item: 'fiber', remain: 1 } } }));
  r.aQuest = a3.stage === 'quest' && a3.selfFood === undefined && txt(a3).indexOf('풀 곁에서') >= 0;
  const a4 = next(C, baseI({ state: st, greet: { vid: 1, lines: ['', '', ''], quest: { item: 'log', remain: 1 } } }));
  r.aQuestNo = a4.stage !== 'quest' && a4.item !== '마을 부탁 들어주기';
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
  // ★[T2240] 낚을 물 = 서버 낚시 자리(지형 물 칸 · 바다) — 개울 · 지형 밖 물 칸(도랑)은 뺌 · 거절 받은 선 자리 둘레는 뒤로
  {
    const Cf = load(src, { vv: true });
    const terr = new Set([(CX + 4) + ',' + CY]), ditch = new Set([(CX - 1) + ',' + CY]), strm = new Set([(CX + 1) + ',' + CY]);
    const key = (x, y) => Math.floor(x / CELL) + ',' + Math.floor(y / CELL);
    Cf.clientFindZoneAt = () => ({ id: 'z', worldOffsetX: 0, worldOffsetY: 0 });
    Cf.window = { Terrain: { isWaterCellLocal: (z, lx, ly) => terr.has(key(lx, ly)) } };
    Cf.isWaterAtAbs = (x, y) => terr.has(key(x, y)) || ditch.has(key(x, y));
    Cf.isStreamAtAbs = (x, y) => strm.has(key(x, y));
    Cf.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 } };
    const f1 = vm.runInContext('onbFishWater(__c)', Cf);
    r.fwStream = !!f1 && !f1.adj && f1.x === px(4, 0).x && f1.y === px(4, 0).y;
    r.fwStreamTxt = JSON.stringify(f1);
    terr.add((CX + 1) + ',' + CY); strm.clear();
    const f2 = vm.runInContext('onbFishWater(__c)', Cf);
    vm.runInContext("onbFishNote('🎣 여기서는 물에 닿지 않습니다. 물가로 더 가까이 가십시오.')", Cf);
    const f3 = vm.runInContext('onbFishWater(__c)', Cf);
    r.fwBad = !!f2 && f2.adj === true && !!f3 && !f3.adj && f3.x === px(4, 0).x;
    r.fwBadTxt = JSON.stringify([f2, f3]);
  }
  // ★[T2240] 제 집은 한 번 보면 기억 — 덩이가 내려가 건물이 안 보여도 집 선 사람 · 헐림을 받으면 내림
  {
    const Ch = load(src, { vv: true });
    Ch.myPlayerId = 'me';
    const bs = new Map([['h1', { id: 'h1', type: 'hut', data: { owner: 'me' } }]]);
    Ch.__c = { buildings: bs };
    const h1 = vm.runInContext('onbMyHome(__c)', Ch);
    bs.clear();
    const h2 = vm.runInContext('onbMyHome(__c)', Ch);
    vm.runInContext("onbHomeGone('h1')", Ch);
    const h3 = vm.runInContext('onbMyHome(__c)', Ch);
    r.homeMem = h1 === true && h2 === true && h3 === false;
  }
  // ★[T2240] 날 물고기를 쥐고 제 불이 없으면 불 사다리(도구 칸이어도)가 낚싯대 걸음보다 먼저
  {
    const Cr = load(src, { vv: true });
    Cr.onbFirePlan = () => ({ stage: 'tool', item: '조잡한 돌도끼 만들기', target: null, guide: ['돌도끼가 있어야 나무를 벱니다.'] });
    const g = self(Cr, baseI({ bag: { fish_mackerel: 1 }, fishWater: () => W }));
    r.rawFire = !!g && g.selfFood === 'fire' && g.item === '조잡한 돌도끼 만들기' && txt(g).indexOf('구울 불이 없습니다') >= 0;
    r.rawFireTxt = g ? `${g.selfFood}/${g.item}` : 'null';
  }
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
ok(R.fed, '① ★[T2227] 가방 먹을 것이 하루치(곡식 1개 허기) 이상 → 먹을 것 걸음 없음 → null');
ok(R.low, '① ★[T2227] 가방 먹을 것이 하루치 밑(열매 3) → 낚시 사다리');
ok(R.sticky, '① ★[T2227] 시작한 사다리 기억이 섰으면 하루치가 찼어도 낚시 걸음 · 없으면 null');
ok(R.note, '① ★[T2227] 사다리 기억 — 낚시 걸음에 서고 · 받기 칸에 내림');
ok(R.grove, '① ★[T2227] 채집 — 버섯밭 · 나물밭 → 「버섯 따기」 · 「나물 뜯기」', R.groveTxt);
ok(R.noSow, '② 씨앗 심기 칸은 뺌(심을 자리 없음 — PM 판정) · 씨앗만 있으면 null');
ok(R.give, '③ 마을 창 모자란 재료 → 보태기(갚음 없음 · have/need)');
ok(R.giveGo, '③ ★[T2227] 보태기 — 마을 밖이면 제 마을 쪽 목표(받는 문은 마을 곁)');
ok(R.giveIn, '③ ★[T2227] 보태기 입력 — 모자란 몫이 낱개 하나 밑이면 안 냄 · 가방 물건은 서버 give 목록으로');
ok(R.restSelf, '칸 — 부탁 없음 · 제 불 섰음 · 집 있음 → 쉬어 가기 대신 제 먹을 것');
ok(R.restOld, '칸 — 집 없음 → 종전 칸(제 먹을 것 아님)');
ok(R.aNoLot, 'ⓐ 첫 의뢰 뒤 · 집 선 사람 → "빈터" 말 없음 · ★[T2227] 채울 부탁이 없으면 "마을 부탁 들어주기" 안 냄');
ok(R.aOld, 'ⓐ 집 없는 사람 → 종전 "빈터를 내어 줍니다" 그대로');
ok(R.aQuest, 'ⓐ 걸린 부탁을 채울 수 있으면 부탁 칸(제 먹을 것이 앞서지 않음 · 얻는 길)');
ok(R.aQuestNo, 'ⓐ ★[T2227] 걸린 부탁을 못 채우면(통나무 · 얻는 길 모름) 부탁 칸 없음');
ok(R.aAsk, 'ⓐ ★[T2227] 판에 채울 수 있는 부탁 → 품목 · 얻는 길(못 채울 광석 줄은 건너뜀)', R.aAskTxt);
ok(R.aAskNo, 'ⓐ ★[T2227] 판에 못 채울 부탁만 → 부탁 칸 없음');
ok(R.aAskHave, 'ⓐ ★[T2227] 가방에 다 있는 부탁 → [Shift N] 납품');
ok(R.aAskStale, 'ⓐ ★[T2227] 받은 판에 열린 부탁이 없으면 옛 촌장 부탁으로 납품 칸을 안 냄(판이 정본)');
ok(R.noClaim, '집 선 사람(빈터 밖 제 집) → 빈터 터 잡기 칸 없음', R.claimTxt);
ok(R.claimOld, '집 없는 사람 → 종전 터 잡기 칸 그대로');
ok(R.bVv, 'ⓑ 마을 창 켬 → [Shift G] 글이 "마을 창"');
ok(R.bOld, 'ⓑ 마을 창 끔 → 종전 "게시판" 글');
ok(R.seaFar, '물 찾기 — 바다도 낚을 물(가장 가까운 칸)');
ok(R.seaAdj, '물 찾기 — 바로 옆이면 adj');
ok(R.fwStream, '★[T2240] 낚을 물 — 개울 · 도랑(지형 밖 물 칸)은 물가가 아님 → 지형 물 칸 쪽', R.fwStreamTxt);
ok(R.fwBad, '★[T2240] 서버가 "물에 닿지 않습니다"로 거절한 선 자리 → 그 둘레 물을 빼고 다음 물로', R.fwBadTxt);
ok(R.homeMem, '★[T2240] 제 집 기억 — 안 보여도 집 선 사람 · 헐림을 받으면 내림');
ok(R.rawFire, '★[T2240] 날 물고기 · 제 불 없음 → 불 사다리(도구 칸)가 낚싯대보다 먼저', R.rawFireTxt);

console.log('── 미끼(제품 글자를 한 자리 바꿔 빨강이 나야 함) ──');
{
  const a = '  if (!I || !I.homeOwn) return null;\n', b = '  if (!I) return null;\n';
  const n = LOB.split(a).length - 1, B1 = rows(LOB.split(a).join(b));
  ok(n === 1 && !(B1.noHome && B1.restOld), '★미끼 ① 집 없음 문을 걷으면(바꾼 자리 1) 집 없는 손님에게도 제 먹을 것 칸이라 빨강', `바꾼 자리 ${n}`);
}
{
  const a = '  const lowFood = dayH > 0 ? bagH < dayH : !hasFood;\n', b = '  const lowFood = !hasFood;\n';
  const n = LOB.split(a).length - 1, B2 = rows(LOB.split(a).join(b));
  ok(n === 1 && !(B2.fed && B2.low), '★미끼 ② ★[T2227] 하루치 문을 종전 "먹을 것 0" 문으로 되돌리면(바꾼 자리 1) 빨강', `바꾼 자리 ${n}`);
}
{
  const a = '  if (lowFood || I.selfLadder) {', b = '  if (lowFood) {';
  const n = LOB.split(a).length - 1, B3 = rows(LOB.split(a).join(b));
  ok(n === 1 && !B3.sticky, '★미끼 ③ ★[T2227] 시작한 사다리 기억을 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${n}`);
}
{
  const a = '    if (ask) return ask;\n', b = "    return ask || { stage: 'more', item: '마을 부탁 들어주기', guide: [] };\n";
  const n = LOB.split(a).length - 1, B4 = rows(LOB.split(a).join(b));
  ok(n === 1 && !(B4.aAskNo && B4.aQuestNo), '★미끼 ④ ★[T2227] 못 채울 부탁도 부탁 칸으로 내면(바꾼 자리 1) 빨강', `바꾼 자리 ${n}`);
}
// ★[T2227 덧] [R] 요리 창 — `produces` 없는 줄(갯벌 요리)이 있어도 그 뒤 줄(구운 어종)까지 그린다(종전 = 다섯째 줄에서 던져 창이 4줄)
const PANEL = rd('public/client/50-i-panel.js');
function cookRows(src) {
  const i0 = src.indexOf('  function renderCookPanel() {'), i1 = src.indexOf('\n  }\n', i0);
  const fn = src.slice(i0, i1 + 4);
  const list = { innerHTML: '', kids: [], appendChild(c) { this.kids.push(c); return c; }, querySelectorAll: () => [] };
  const C = { Object, document: { getElementById: (id) => (id === 'cookList' ? list : null), createElement: () => ({ className: '', innerHTML: '' }) },
    inventory: { fish_mandarin: 1, berry: 3 }, dishes: [], itemIconHtml: () => '', itemKo: (k) => k, sendPrimary() {},
    cookRecipes: { meat_cooked: { cost: { meat_raw: 1 }, produces: { meat_cooked: 1 }, label: '구운 고기' }, clam_soup: { cost: { clam: 3 }, label: '조개탕' },
      grilled_mandarin: { cost: { fish_mandarin: 1 }, produces: { grilled_mandarin: 1 }, label: '구운 쏘가리', item: true, forItem: 'fish_mandarin' },
      grilled_carp: { cost: { fish_carp: 1 }, produces: { grilled_carp: 1 }, label: '구운 잉어', item: true, forItem: 'fish_carp' } } };
  vm.createContext(C);
  let err = null;
  try { vm.runInContext(fn + '\nrenderCookPanel();', C); } catch (e) { err = String(e && e.message || e); }
  return { n: list.kids.length, html: list.kids.map((k) => k.innerHTML).join(''), err };
}
{
  const P = cookRows(PANEL);
  ok(!P.err && P.n === 3 && P.html.indexOf('구운 쏘가리') >= 0 && P.html.indexOf('조개탕') >= 0 && P.html.indexOf('구운 잉어') < 0, '덧 [R] 요리 창 — produces 없는 줄 뒤의 구운 어종 줄도 그림(가방에 없는 어종은 거름)', `줄 ${P.n}${P.err ? ' · ' + P.err : ''}`);
  const a = '      const cost = r.cost || {}, prod = r.produces || {};\n', b = '      const cost = r.cost, prod = r.produces;\n';
  const n = PANEL.split(a).length - 1, P2 = cookRows(PANEL.split(a).join(b));
  ok(n === 1 && (P2.err || P2.n !== 3), '★미끼 ⑤ 덧 — 없는 produces 를 그대로 읽으면(바꾼 자리 1) 던져 빨강', `바꾼 자리 ${n}`);
}
{
  const bb = (a, b, key) => { const n = LOB.split(a).length - 1, B = rows(LOB.split(a).join(b)); return { n, red: !B[key] }; };
  const b6 = bb('  const wet = (x, y) => onbFishable(x, y) && ', '  const wet = (x, y) => (onbFishable(x, y) || isStreamAtAbs(x, y)) && ', 'fwStream');
  ok(b6.n === 1 && b6.red, '★미끼 ⑥ ★[T2240] 개울을 다시 낚을 물로 치면(바꾼 자리 1) 빨강', `바꾼 자리 ${b6.n}`);
  const b7 = bb('  onbFishBad.set(k, (onbFishBad.get(k) || 0) + 1);\n', '', 'fwBad');
  ok(b7.n === 1 && b7.red, '★미끼 ⑦ ★[T2240] 거절 받은 선 자리를 잊으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b7.n}`);
  const b8 = bb('  return !!(onbHomeSeen && onbHomeSeen.who === who);\n', '  return false;\n', 'homeMem');
  ok(b8.n === 1 && b8.red, '★미끼 ⑧ ★[T2240] 제 집 기억을 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b8.n}`);
  const b9 = bb('    if (fp) { fp.guide = [', "    if (fp && fp.stage === 'fire') { fp.guide = [", 'rawFire');
  ok(b9.n === 1 && b9.red, '★미끼 ⑨ ★[T2240] 불 사다리를 fire 단계만 받으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b9.n}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
