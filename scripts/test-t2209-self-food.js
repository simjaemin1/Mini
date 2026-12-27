#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 23   ← [T2385] 하나 더(보태기 글에서 쪽 이름을 걷음) · [T2264] 넷 더(가장 싱싱한 묶음 차례를 걷음 · 체력 넉넉한 배탈도 쉬기 · 주의 한 줄을 걷음 · 말리기 걸음을 걷음) · ⑩ ⑰ 은 T2264 꼴로 바꿈 · [T2209] 미끼 둘(집 없음 문을 걷음 · 가방에 먹을 것이 있어도 낚시 사다리) + [T2227] 셋(시작한 사다리 기억을 걷음 · 못 채울 부탁도 부탁 칸 · [R] 요리 창 없는 produces) + [T2240] 넷(개울 · 거절 기억 · 집 기억 · 불 사다리) + [T2251] 넷(건조대 줄도 훈제 표 · 넘는 몫 셈을 걷음 · 마을 창 열기 칸을 걷음 · 연 뒤에도 열기) + [T2254] 넷(시든 것도 먹기 · 먹을 만큼 굽기 문 · 배탈 쉬기 · 시든 것도 하루치에 셈 · 신선도 차례를 걷음) — 미끼 판정 줄 18개 · 바꾼 자리 다 1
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
const FX = { food: { hunger: 50, thirst: 0 }, mushroom: { hunger: 0.77, thirst: 1 }, vegetable: { hunger: 3, thirst: 1 }, berry: { hunger: 6, thirst: 4 }, fish_mackerel: { hunger: 4, thirst: 0 }, grilled_mackerel: { hunger: 9, thirst: 0 }, herb: { hunger: 0.3, thirst: 1 }, seed_millet: { hunger: 0, thirst: 0 }, meat_raw: { hunger: 20, thirst: 0 }, fish_carp: { hunger: 4, thirst: 0 } };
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
  //   ★[T2385] 창이 열리는 쪽(대시보드)에는 「재료 가져오기」가 없다 → 글이 그 단추가 있는 쪽 이름(마을 창 `tabs` 줄에서 읽음)을 단추보다 먼저 말한다
  {
    const VV = fs.readFileSync(path.join(ROOT, 'public/client/52-v-village-view.js'), 'utf8');
    const tab = (VV.match(/\['proj', '([^']+)'\]/) || [])[1], fnBody = (n) => { const i = VV.indexOf(`function ${n}(`); return VV.slice(i, VV.indexOf('\n}\n', i)); };
    const only = ['vvProj', 'vvDash', 'vvMem', 'vvStore'].filter((n) => fnBody(n).indexOf("vvBtn('재료 가져오기'") >= 0).join();
    const g = v1 ? txt(v1) : '', i = tab ? g.indexOf(`위에서 ${tab}${/[가-힣]$/.test(tab) && (tab.charCodeAt(tab.length - 1) - 0xAC00) % 28 ? '을' : '를'} 고른 뒤`) : -1;
    r.giveTab = only === 'vvProj' && /vvTab = 'dash'/.test(fnBody('openVillageView')) && i > g.indexOf('[Shift G]') && g.indexOf('[Shift G]') >= 0 && g.indexOf('재료 가져오기를 누르십시오') > i;
    r.giveTabTxt = g;
  }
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
  const n2 = next(C, baseI({ homeOwn: false, myFire: fireNear, fishWater: () => W, bodyNeed: { thirst: 0, hunger: 0, cold: 1 } }));   // [T2400] 추위가 있을 때 — 없으면 불이 선 손님도 먹을 것 마련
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
  const a2 = next(C, baseI({ state: st, homeOwn: false, bag: { food: 1 } }));   // [T2414] 하루치 먹을 것을 든 채(없으면 먹을 것 마련이 먼저)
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
  const b0 = next(C0, baseI({ state: st, homeOwn: false, bag: { food: 1 } }));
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
  // ★[T2251] 하루치가 찬 집 선 사람 — 남는 날것 훈제(서버 훈제 표만 · 구운 것 · 건조대 줄은 아님) · 마을 창 열기 · 연 뒤 쉬어 가기
  {
    const Cs = load(src, { vv: true });
    Cs.__m = [{ key: 'smoke_meat', label: '고기 훈제', kind: 'cook', from: 'meat_raw', outKo: '훈제육', needs: { wood: 1 } }, { key: 'dry_fish', label: '생선 말리기', kind: 'dry', from: 'fish_carp', outKo: '말린 잉어', needs: {} }];
    vm.runInContext('onbSmokeNote(__m)', Cs);
    Cs.__f = [{ id: 'smoke_meat', label: '고기 훈제', kind: 'preserve', preserve: true, cost: { meat_game: 1, wood: 1 }, from: 'meat_game', outKo: '훈제 들짐승고기' }];
    vm.runInContext("onbSmokeNote(__f, 'cook')", Cs);
    const SK = vm.runInContext('onbSmokeKnown', Cs);
    const fireNear = { x: px(1, 0).x, y: px(1, 0).y, lit: true }, fireFar = { x: px(10, 0).x, y: px(10, 0).y, lit: true };
    const s1 = self(Cs, baseI({ bag: { food: 1, meat_raw: 3, wood: 1 }, myFire: fireNear, smokeKnown: SK }));
    const s2 = self(Cs, baseI({ bag: { food: 1, meat_raw: 3, wood: 1 }, myFire: fireFar, smokeKnown: SK }));
    const s3 = self(Cs, baseI({ bag: { meat_raw: 3, wood: 1 }, myFire: fireNear, smokeKnown: SK }));   // 60 ≥ 50 · 넘는 몫 = (60 − 50) ÷ 20 → 0 개
    r.smoke = !!s1 && s1.selfFood === 'smoke' && s1.item === '고기 훈제' && !s1.target && txt(s1).indexOf('[Shift K]') >= 0 && txt(s1).indexOf('훈제육') >= 0
      && !!s2 && s2.selfFood === 'smoke' && s2.target && s2.target.x === fireFar.x && s3 === null && SK.has('meat_game');
    r.smokeTxt = `${txt(s1)} | ${s2 && s2.selfFood} | ${JSON.stringify(s3)} | ${[...SK.keys()]}`;
    //   구운 것 · 건조대 줄(물고기)만 남으면 안 권함 · 땔감이 없으면 안 권함
    const c1 = self(Cs, baseI({ bag: { food: 1, grilled_mackerel: 9, wood: 1 }, myFire: fireNear, smokeKnown: SK }));
    const c2 = self(Cs, baseI({ bag: { food: 1, fish_carp: 9, wood: 1 }, myFire: fireNear, smokeKnown: SK }));
    const c3 = self(Cs, baseI({ bag: { food: 1, meat_raw: 3 }, myFire: fireNear, smokeKnown: SK }));
    r.noSmoke = c1 === null && c2 === null && c3 === null;
    r.noSmokeTxt = JSON.stringify([c1, c2, c3].map((x) => x && x.selfFood));
    //   마을 창 — 안 열었으면 열기 칸(쉬어 가기 앞) · 열었고 보탤 것이 없으면 쉬어 가기 · 마을 창 끔이면 칸 없음
    const st = { vid: 1, firstDone: true, need: 3, contrib: 1 };
    const o1 = next(Cs, baseI({ state: st, bag: { food: 1 }, vvOpenFor: null }));
    const o1b = next(Cs, baseI({ state: st, bag: { food: 1 }, vvOpenFor: null, nearVid: null }));
    r.vvOpen = o1.selfFood === 'vvOpen' && o1.item === '마을 창 열기' && txt(o1).indexOf('[Shift G]') >= 0 && !o1.target && !!o1b.target && o1b.target.x === px(0, -5).x;
    r.vvOpenTxt = `${o1.stage}/${o1.item} · ${txt(o1)}`;
    const o2 = next(Cs, baseI({ state: st, bag: { food: 1 }, vvOpenFor: 1 }));
    const o3 = next(Cs, baseI({ state: st, bag: { food: 1 } }));
    r.vvRest = o2.stage === 'rest' && o3.stage === 'rest';
    r.vvRestTxt = `${o2.stage}/${o2.item} · ${o3.stage}`;
  }
  // ★[T2254] 성한 것만 먹기 · 먹을 만큼만 굽기 · 배탈이면 쉬기
  {
    const Cw = load(src, { vv: true });
    const body = (C2, I) => { C2.__I = I; const p = vm.runInContext('onbBodyPlan(__I, (k) => ({ k }))', C2); return p ? JSON.parse(JSON.stringify(p)) : null; };
    const W1 = { grilled_mackerel: [{ day: 3, n: 3, stage: 'wilt' }] };
    const hungry = { thirst: 0, hunger: 2, cold: 0 };
    const e1 = body(Cw, baseI({ bodyNeed: hungry, bag: { grilled_mackerel: 3 }, lots: W1 }));
    r.wiltOnly = !!e1 && e1.item === '먹을 것 얻기' && txt(e1).indexOf('가방의 구운 고등어는 시들어 먹으면 배탈이 납니다.') === 0;
    r.wiltOnlyTxt = e1 ? `${e1.item} · ${txt(e1)}` : 'null';
    const e2 = body(Cw, baseI({ bodyNeed: hungry, bag: { grilled_mackerel: 3, berry: 2 }, lots: { grilled_mackerel: [{ day: 2, n: 1, stage: 'wilt', fresh: 0.5 }], berry: [{ day: 5, n: 2, stage: 'fresh', fresh: 0.7 }] } }));
    const e3 = body(Cw, baseI({ bodyNeed: hungry, bag: { grilled_mackerel: 3, berry: 2 }, lots: { grilled_mackerel: [{ day: 5, n: 3, stage: 'fresh', fresh: 0.9 }], berry: [{ day: 5, n: 2, stage: 'fresh', fresh: 0.6 }] } }));
    const e4 = body(Cw, baseI({ bodyNeed: hungry, bag: { grilled_mackerel: 3, berry: 2 }, lots: { grilled_mackerel: [{ day: 5, n: 3, stage: 'fresh', fresh: 0.65 }], berry: [{ day: 5, n: 2, stage: 'fresh', fresh: 0.95 }] } }));
    r.wiltMix = !!e2 && e2.food === 'berry' && !!e3 && e3.food === 'grilled_mackerel' && !!e4 && e4.food === 'berry';
    //   ★[T2264] 성한 묶음 골라 먹기 — 가장 오래된 묶음이 시들어도 성한 묶음이 있으면 그 품목 · 칸 단추가 f 가 가장 큰 성한 묶음(lotDay · lotK) · 글에 시든 묶음 한 줄
    const LM = { grilled_mackerel: [{ day: 2, k: 2000, n: 1, stage: 'wilt', fresh: 0.4 }, { day: 4, k: 4000, n: 1, stage: 'fresh', fresh: 0.7 }, { day: 5, k: 5000, n: 1, stage: 'fresh', fresh: 0.9 }], berry: [{ day: 5, n: 2, stage: 'fresh', fresh: 0.6 }] };
    const l1 = body(Cw, baseI({ bodyNeed: hungry, bag: { grilled_mackerel: 3, berry: 2 }, lots: LM }));
    const l2 = body(Cw, baseI({ bodyNeed: hungry, bag: { grilled_mackerel: 3 }, lots: { grilled_mackerel: [{ day: 5, k: 5000, n: 3, stage: 'fresh', fresh: 0.9 }] } }));
    const l3 = body(Cw, baseI({ bodyNeed: hungry, bag: { food: 1 } }));
    r.eatLot = !!l1 && l1.food === 'grilled_mackerel' && l1.btn === 'eat' && !!l1.eatLot && l1.eatLot.lotDay === 5 && l1.eatLot.lotK === 5000 && l1.eatLot.item === 'grilled_mackerel'
      && txt(l1).indexOf('싱싱한 묶음') >= 0 && txt(l1).indexOf('시든 묶음은 먹으면 배탈이 납니다.') >= 0 && txt(l1).indexOf('버리') < 0
      && !!l2 && l2.btn === 'eat' && l2.eatLot.lotDay === 5 && txt(l2).indexOf('시든 묶음') < 0 && txt(l2).indexOf('가방의 구운 고등어를 드십시오') >= 0
      && !!l3 && l3.food === 'food' && !l3.btn && !l3.eatLot;
    r.eatLotTxt = JSON.stringify([l1 && l1.eatLot, l1 && txt(l1), l2 && l2.eatLot, l3 && l3.btn]);   // 둘 다 신선이면 f 가 큰 것(배탈 몸 1 − f 가 작은 것)   // 가장 오래된 로트가 시들면 그 품목은 뺌(서버 먹기 = 오래된 것부터)
    r.wiltMixTxt = `${e2 && e2.food} · ${e3 && e3.food} · ${e4 && e4.food}`;
    const fireNear = { x: px(1, 0).x, y: px(1, 0).y, lit: true };
    const c1 = self(Cw, baseI({ bag: { food: 1, fish_mackerel: 2 }, myFire: fireNear }));
    const c2 = self(Cw, baseI({ bag: { fish_mackerel: 2 }, myFire: fireNear }));
    const c3 = self(Cw, baseI({ bag: { food: 1, fish_mackerel: 2 }, lots: { food: [{ day: 1, n: 1, stage: 'wilt' }] }, myFire: fireNear }));
    const c4 = self(Cw, baseI({ bag: { food: 1, fish_mackerel: 2 }, myFire: fireNear, fishWater: () => ({ adj: true }), tools: [{ id: 't7', type: 'crude_rod' }], held: 't7', selfLadder: true }));
    r.cookEnough = (c1 === null || c1.selfFood !== 'cook') && !!c2 && c2.selfFood === 'cook' && !!c3 && c3.selfFood === 'cook' && (c4 === null || (c4.selfFood !== 'fish' && c4.selfFood !== 'cook'));
    r.cookEnoughTxt = JSON.stringify([c1, c2, c3, c4].map((x) => x && x.selfFood));
    const LO = { hp: 40, hpMax: 100 }, HI = { hp: 90, hpMax: 100 };   // ★[T2264] 쉬기는 체력 절반 밑일 때만
    const s1 = body(Cw, baseI(Object.assign({ sick: true }, LO)));
    const s2 = body(Cw, baseI(Object.assign({ sick: true, bodyNeed: { thirst: 2, hunger: 0, cold: 0 }, water: () => ({ adj: true }) }, LO)));
    const s3 = body(Cw, baseI(Object.assign({ sick: true, bodyNeed: { thirst: 0, hunger: 3, cold: 0 }, bag: { berry: 2 } }, LO)));
    const s4 = body(Cw, baseI(Object.assign({ sick: true, bodyNeed: hungry, bag: { berry: 2 } }, LO)));
    const n5 = next(Cw, baseI(Object.assign({ sick: true, fishWater: () => ({ adj: true }), tools: [{ id: 't7', type: 'crude_rod' }], held: 't7' }, LO)));
    //   ★[T2264] 배탈 + 체력 넉넉 = 걸음 안 바뀜(낚기 그대로) · 안내 끝에 주의 한 줄 · 배탈 아니면 그 줄 없음
    const h1 = body(Cw, baseI(Object.assign({ sick: true }, HI)));
    const h2 = next(Cw, baseI(Object.assign({ sick: true, fishWater: () => ({ adj: true }), tools: [{ id: 't7', type: 'crude_rod' }], held: 't7' }, HI)));
    const h3 = next(Cw, baseI(Object.assign({ fishWater: () => ({ adj: true }), tools: [{ id: 't7', type: 'crude_rod' }], held: 't7' }, HI)));
    const h4 = body(Cw, baseI(Object.assign({ sick: true, bodyNeed: hungry, bag: { berry: 2 } }, HI)));
    r.sickNote = h1 === null && !!h2 && h2.selfFood === 'fish' && txt(h2).indexOf('배탈 기운이 있습니다. 시든 묶음은 먹으면 배탈이 납니다.') >= 0
      && !!h3 && h3.selfFood === 'fish' && txt(h3).indexOf('배탈') < 0 && !!h4 && h4.stage === 'eat';
    r.sickNoteTxt = JSON.stringify([h1, h2 && h2.selfFood, h2 && txt(h2), h3 && h3.selfFood, h4 && h4.stage]);
    r.sickRest = !!s1 && s1.stage === 'sick' && txt(s1).indexOf('배탈이 났고 체력이 절반 아래입니다. 나을 때까지 쉬십시오') === 0 && !!s2 && s2.stage === 'drink' && !!s3 && s3.stage === 'eat' && !!s4 && s4.stage === 'sick' && n5.stage === 'sick'
      && body(Cw, baseI(LO)) === null;
    r.sickRestTxt = JSON.stringify([s1, s2, s3, s4, n5].map((x) => x && x.stage));
  }
  // ★[T2264] 말릴 종 목록(서버 `preserve_menu` · 건조대 창 줄의 `fromAny`) → 남는 날 물고기 → 내 건조대에서 말리기(건조대가 있을 때만 · 하루치 밑이면 안 함)
  {
    const Cd = load(src, { vv: true });
    Cd.__m = [{ key: 'dry_fish', label: '생선 말리기', kind: 'dry', from: 'fish_carp', fromAny: ['fish_carp', 'fish_mackerel'], outKo: '말린 생선', needs: {} }];
    vm.runInContext('onbSmokeNote(__m)', Cd);
    Cd.__f = [{ id: 'dry_fish', label: '생선 말리기', kind: 'preserve', preserve: true, cost: { fish_crucian: 1 }, from: 'fish_crucian', fromAny: ['fish_crucian'], outKo: '말린 붕어' }];
    vm.runInContext("onbSmokeNote(__f, 'dry')", Cd);
    const DK = vm.runInContext('onbDryKnown', Cd), SK = vm.runInContext('onbSmokeKnown', Cd);
    const rkN = { x: px(1, 0).x, y: px(1, 0).y }, rkF = { x: px(10, 0).x, y: px(10, 0).y };
    const d1 = self(Cd, baseI({ bag: { food: 1, fish_mackerel: 2 }, myRack: rkN, dryKnown: DK }));
    const d2 = self(Cd, baseI({ bag: { food: 1, fish_mackerel: 2 }, myRack: rkF, dryKnown: DK }));
    const d3 = self(Cd, baseI({ bag: { food: 1, fish_mackerel: 2 }, dryKnown: DK }));   // 건조대 없음 → 안 권함(짓기도 안 권함)
    const d4 = self(Cd, baseI({ bag: { fish_mackerel: 2 }, myRack: rkN, dryKnown: DK }));   // 하루치 밑 → 말리기 아님
    r.dry = !!d1 && d1.selfFood === 'dry' && !d1.target && txt(d1).indexOf('[Shift K]') >= 0 && txt(d1).indexOf('생선 말리기') >= 0
      && !!d2 && d2.selfFood === 'dry' && !!d2.target && d2.target.x === rkF.x
      && (d3 === null || d3.selfFood !== 'dry') && (d4 === null || d4.selfFood !== 'dry')
      && DK.has('fish_carp') && DK.has('fish_mackerel') && DK.has('fish_crucian') && !SK.has('fish_carp') && !SK.has('fish_crucian');
    r.dryTxt = JSON.stringify([d1 && d1.selfFood, d2 && d2.selfFood, d3 && d3.selfFood, d4 && d4.selfFood, [...DK.keys()]]);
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
ok(R.giveTab, '③ ★[T2385] 보태기 글이 누를 차례대로 — [Shift G] → 마을 창의 프로젝트 쪽(「재료 가져오기」가 있는 유일한 쪽 · 창은 대시보드로 열림) → 재료 가져오기', R.giveTabTxt);
ok(R.giveIn, '③ ★[T2227] 보태기 입력 — 모자란 몫이 낱개 하나 밑이면 안 냄 · 가방 물건은 서버 give 목록으로');
ok(R.restSelf, '칸 — 부탁 없음 · 제 불 섰음 · 집 있음 → 쉬어 가기 대신 제 먹을 것');
ok(R.restOld, '칸 — 집 없음(추위 있음) → 종전 칸(제 먹을 것 아님)');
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
ok(R.smoke, '★[T2251] 하루치 넘는 날고기 · 땔감 · 제 불 → 모닥불 창 훈제(곁이면 화살 없음 · 멀면 불 쪽) · 넘는 몫 0 이면 안 권함 · 내 모닥불 창 줄의 사냥 고기도 표에', R.smokeTxt);
ok(R.noSmoke, '★[T2251] 구운 것 · 건조대 줄(날 물고기) · 땔감 없음 → 훈제 안 권함', R.noSmokeTxt);
ok(R.vvOpen, '★[T2251] 마을 창을 이 판에서 안 열었음 → 쉬어 가기 앞에 「마을 창 열기」 [Shift G](마을 밖이면 마을 쪽)', R.vvOpenTxt);
ok(R.wiltOnly, '★[T2254] 시든 것만 있음 → 먹기 칸 안 냄 · 「가방의 ○는 시들어 먹으면 배탈이 납니다」 한 줄 + 구하는 걸음', R.wiltOnlyTxt);
ok(R.wiltMix, '★[T2254] 성한 것 · 시든 것 섞임 → 성한 것(가장 오래된 로트가 시들면 그 품목은 뺌 · 다 신선하면 그 품목 · 둘 다 신선이면 더 싱싱한 것)', R.wiltMixTxt);
ok(R.cookEnough, '★[T2254] 굽기는 먹을 만큼만 — 성한 먹을 것이 하루치면 안 굽고(낚기도 안 이음) · 모자라거나 시든 것만이면 굽기', R.cookEnoughTxt);
ok(R.eatLot, '★[T2264] 성한 묶음 골라 먹기 — 칸 단추가 f 가 가장 큰 성한 묶음(lotDay · lotK) · 시든 묶음 한 줄(버리라고 안 시킴) · 로트 없는 품목은 단추 없음', R.eatLotTxt);
ok(R.sickNote, '★[T2264] 배탈 + 체력 넉넉 → 걸음 그대로 + 주의 한 줄(배탈 아니면 줄 없음)', R.sickNoteTxt);
ok(R.dry, '★[T2264] 말릴 종 목록(fromAny) → 남는 날 물고기 내 건조대에서 말리기(건조대 없음 · 하루치 밑 = 안 함 · 훈제 표엔 안 듦)', R.dryTxt);
ok(R.sickRest, '★[T2254] 배탈 → 쉬기가 먹기 · 낚기 앞(목마름 걸음 · 체력 깎는 배고픔은 그 앞 · 배탈 아니면 종전)', R.sickRestTxt);
ok(R.vvRest, '★[T2251] 마을 창을 열었고 보탤 것 없음 · 마을 창 자료 없음(끔) → 쉬어 가기(종전)', R.vvRestTxt);

console.log('── 미끼(제품 글자를 한 자리 바꿔 빨강이 나야 함) ──');
{
  const a = '  if (!I || !(I.homeOwn || I.selfAll)) return null;', b = '  if (!I) return null;';
  const n = LOB.split(a).length - 1, B1 = rows(LOB.split(a).join(b));
  ok(n === 1 && !(B1.noHome && B1.restOld), '★미끼 ① 집 없음 문을 걷으면(바꾼 자리 1) 집 없는 손님에게도 제 먹을 것 칸이라 빨강', `바꾼 자리 ${n}`);
}
{
  const a = '  const lowFood = dayH > 0 ? bagH < dayH : !hasFood;\n', b = '  const lowFood = !hasFood;\n';
  const n = LOB.split(a).length - 1, B2 = rows(LOB.split(a).join(b));
  ok(n === 1 && !(B2.fed && B2.low), '★미끼 ② ★[T2227] 하루치 문을 종전 "먹을 것 0" 문으로 되돌리면(바꾼 자리 1) 빨강', `바꾼 자리 ${n}`);
}
{
  const a = '  if (lowFood || (I.selfLadder && !g)) {', b = '  if (lowFood) {';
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
  const one = (n) => { const j = src.indexOf(`  function ${n}(`); return j < 0 ? '' : src.slice(j, src.indexOf('\n  }\n', j) + 5); };
  const fn = one('cookSpoiled') + one('cookSpoiledHtml') + src.slice(i0, i1 + 4);   // ★[T2359] 요리 줄이 부르는 상한 재료 경고(원문)
  const list = { innerHTML: '', kids: [], appendChild(c) { this.kids.push(c); return c; }, querySelectorAll: () => [] };
  const C = { Object, document: { getElementById: (id) => (id === 'cookList' ? list : null), createElement: () => ({ className: '', innerHTML: '' }) },
    inventory: { fish_mandarin: 1, berry: 3 }, myLots: {}, dishes: [], itemIconHtml: () => '', itemKo: (k) => k, sendPrimary() {},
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
  const b10 = bb("; continue; }\n    if (k !== 'cook') continue;\n", '; }\n', 'noSmoke');
  ok(b10.n === 1 && b10.red, '★미끼 ⑩ ★[T2251] 건조대 줄도 훈제 표에 넣으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b10.n}`);
  const b11 = bb('    const over = h > 0 ? Math.min(n, Math.floor((bagH - dayH) / h)) : n;\n', '    const over = n;\n', 'smoke');
  ok(b11.n === 1 && b11.red, '★미끼 ⑪ ★[T2251] 하루치 안 몫까지 훈제로 권하면(바꾼 자리 1) 빨강', `바꾼 자리 ${b11.n}`);
  const b12 = bb('    if (vo) return vo;\n', '', 'vvOpen');
  ok(b12.n === 1 && b12.red, '★미끼 ⑫ ★[T2251] 마을 창 열기 칸을 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b12.n}`);
  const b13 = bb('  if (gv == null || I.vvOpenFor === gv) return null;\n', '  if (gv == null) return null;\n', 'vvRest');
  ok(b13.n === 1 && b13.red, '★미끼 ⑬ ★[T2251] 연 뒤에도 열기 칸을 내면(바꾼 자리 1) 빨강', `바꾼 자리 ${b13.n}`);
  const b14 = bb('eat(k) && onbFresh(I, k));', 'eat(k));', 'wiltOnly');
  ok(b14.n === 1 && b14.red, '★미끼 ⑭ ★[T2254] 시든 것도 먹기 칸에 넣으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b14.n}`);
  const b15 = bb('  if (g && (lowFood || !(dayH > 0))) {', '  if (g) {', 'cookEnough');
  ok(b15.n === 1 && b15.red, '★미끼 ⑮ ★[T2254] 하루치가 차도 굽게 하면(바꾼 자리 1) 빨강', `바꾼 자리 ${b15.n}`);
  const b16 = bb('  if (sick && hu < ONB_BODY_DRAIN) return {', '  if (false) return {', 'sickRest');
  ok(b16.n === 1 && b16.red, '★미끼 ⑯ ★[T2254] 배탈 쉬기 칸을 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b16.n}`);
  const b17 = bb('!raw[k] && onbFresh(I, k)) ? onbFreshN(I, k, +bag[k] || 0)', '!raw[k]) ? (+bag[k] || 0)', 'cookEnough');
  ok(b17.n === 1 && b17.red, '★미끼 ⑰ ★[T2254] 시든 것도 하루치에 세면(바꾼 자리 1) 빨강', `바꾼 자리 ${b17.n}`);
  const b18 = bb(' || (onbFreshF(I, q) - onbFreshF(I, p))', '', 'wiltMix');
  ok(b18.n === 1 && b18.red, '★미끼 ⑱ ★[T2254] 신선도 차례를 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b18.n}`);
  const b19 = bb('(!b || (+l.fresh || 0) > (+b.fresh || 0))', '(!b || +l.day < +b.day)', 'eatLot');
  ok(b19.n === 1 && b19.red, '★미끼 ⑲ ★[T2264] 가장 싱싱한 묶음 대신 가장 오래된 성한 묶음을 고르면(바꾼 자리 1) 빨강', `바꾼 자리 ${b19.n}`);
  const b20 = bb('  const sick = onbSickRest(I);', '  const sick = !!I.sick;', 'sickNote');
  ok(b20.n === 1 && b20.red, '★미끼 ⑳ ★[T2264] 체력이 넉넉해도 배탈 쉬기로 바꾸면(바꾼 자리 1) 빨강', `바꾼 자리 ${b20.n}`);
  const b21 = bb("  p.guide = p.guide.concat([' 배탈 기운이 있습니다.", "  p.guide = p.guide.concat([]); void (['", 'sickNote');
  ok(b21.n === 1 && b21.red, '★미끼 ㉑ ★[T2264] 배탈 주의 한 줄을 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b21.n}`);
  const b22 = bb('  if (!lowFood && I.myRack && I.dryKnown) {', '  if (false) {', 'dry');
  ok(b22.n === 1 && b22.red, '★미끼 ㉒ ★[T2264] 말리기 걸음을 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b22.n}`);
  const b23 = bb('위에서 프로젝트를 고른 뒤 ', '', 'giveTab');
  ok(b23.n === 1 && b23.red, '★미끼 ㉓ ★[T2385] 보태기 글에서 쪽 이름을 걷으면(바꾼 자리 1) 빨강', `바꾼 자리 ${b23.n}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
