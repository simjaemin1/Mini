#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 17   ← [T2262] 하나(서버 물 답 갈래 뺌) + [T2257] 하나(본 칸 쉼터 뺌) + [T2163] 미끼 셋(바다도 마실 물로 · 깎임 단계에서만 · 남의 땅 덤불을 앞으로) + [T2167] 하나(바로 앞이면 쪽 뺌) + [T2173] 넷(추위 뺌 · 꺼진 불 · 가방 있어도 덤불 줄 · 도구 칸 어디서 걷음) — 미끼 판정 줄 8개 · 바꾼 자리 다 1
// === scripts/test-t2163-body-step.js — T2163 「지금 할 일」 칸이 몸이 급하면(목마름 · 배고픔 2단계) 맨 위에 물 · 먹을 것 걸음을 올린다 ===
//
// ★재는 것 — 제품 파일 원문(`public/client/70-lobby.js` 통째)과 방위말 정본(`public/dir-word.js`)을 vm 에 올리고 제품 함수를 그대로 부른다.
//   ① 목마름 2단계 → 물 걸음 · 쪽 · 걸음이 실제 자리와 맞음(본 칸의 가장 가까운 민물 · `onbWaterNear`)
//   ② 바다만 보이면 가리키지 않음("물가를 찾으십시오" · 나루터 도착이면 꼬리 · 아니면 꼬리 없음)
//   ③ 물 바로 옆(서버 E 와 같은 네 칸)이면 E 글 · 안 가 본 물은 안 가리킴 · 개울 · 우물도 마실 물
//   ④ 배고픔 2단계 → 가방의 먹을 것(서버 표 `foodEffects` 허기 — 하나 먹어 +1 이상) 이름 · 가방이 비면 본 덤불(남의 땅 밖 것 먼저) · 게시판 줄은 갚을 것이 먹을 것일 때만
//   ⑤ 몸이 멀쩡하면(단계 0 · 1) 칸 차례 · 글자가 종전과 한 글자도 안 다름(여러 단계 칸) · 무들에서 밀린 축도 깎는 중이면 선다
//   ⑥ 덧 — 칸 없는 손님의 남의 땅 알림: 마을마다 게임 하루 한 번
//   ⑦ [T2173] 추위 2단계 → 타는 모닥불 · 쉼터 안 · 불 걸음 · 겹침 차례 · ⑦′ [T2257] 깬 꼴 셋(곁 불 · 불 모름 + 쉼터 앞 · 둘 다 없음)   ⑧ "쉬어 가기" 아래 덤불 줄(가방 빔일 때만 · 있으면 바이트 같음)   ⑨ 도구 칸 재료 "어디서"
// 실행: node scripts/test-t2163-body-step.js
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
function fakeDom() {
  const byId = new Map();
  const mk = (tag) => ({ tagName: tag, id: '', className: '', style: {}, dataset: {}, children: [], textContent: '', classList: { add() {}, remove() {}, contains: () => false },
    appendChild(c) { this.children.push(c); if (c.id) byId.set(c.id, c); return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const doc = { getElementById: (id) => byId.get(id) || null, createElement: (t) => mk(t), body: null };
  doc.body = mk('body');
  return doc;
}
const CELL = 32, CX = 100, CY = 100;
const FX = { berry: { hunger: 6, thirst: 4 }, meat_raw: { hunger: 10, thirst: 0, hpDelta: -3 }, food_cooked: { hunger: 9, thirst: 2 }, herb: { hunger: 0.3, thirst: 1 } };
const BARE = { berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] };
function run(src) {
  const C = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(C);
  vm.runInContext(src, C, { filename: 'public/client/70-lobby.js' });
  vm.runInContext(VVJ, C);   // 조사 정본(제품 `vvJosa`)
  vm.runInContext(rd('public/water-e.js'), C, { filename: 'public/water-e.js' });   // [T2208] 물가 E 차례 정본(서버 `tryGather` 와 같은 파일) — `WaterE`
  C.CL_BUILDING_SIZE = CELL; C.isTerrainBlockedAtAbs = () => false;
  const px = (dx, dy) => ({ x: (CX + dx + 0.5) * CELL, y: (CY + dy + 0.5) * CELL });
  const me = px(0, 0);
  // 물 세계 — 민물 칸 · 바다 칸 · 개울 칸 · 우물(존 로컬 = 절대 · 오프셋 0)
  const W = { fresh: new Set(), sea: new Set(), stream: new Set() };
  const key = (x, y) => Math.floor(x / CELL) + ',' + Math.floor(y / CELL);
  C.isWaterAtAbs = (x, y) => W.fresh.has(key(x, y)) || W.sea.has(key(x, y));
  C.sfxSeaAt = (x, y) => W.sea.has(key(x, y));
  C.isStreamAtAbs = (x, y) => W.stream.has(key(x, y));
  const put = (set, dx, dy) => set.add((CX + dx) + ',' + (CY + dy));
  const conn = (res, blds) => ({ meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: [], buildings: new Map((blds || []).map((b, i) => [i + 1, b])), resources: new Map((res || []).map((r, i) => [i + 1, Object.assign({ hp: 5, r: 10 }, r)])) });
  const water = (c) => { C.__c = c; vm.runInContext('onbWaterMemo = null', C); return vm.runInContext('onbWaterNear(__c)', C); };
  const base = (extra) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '모닥불 곁에서 쉬게'] }, nearVid: 1, me: { x: me.x, y: me.y }, off: { x: 0, y: 0 },
    anchor: (vid) => (vid === 1 ? { x: px(0, -5).x, y: px(0, -5).y, name: '농촌22' } : null), itemKo: (k) => ({ berry: '열매', berry_bush: '덤불', meat_raw: '날고기', food_cooked: '익힌 음식', rock: '바위', twig: '잔가지' }[k] || k),
    words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE } }, extra || {});
  const plan = (I) => { C.__I = I; return JSON.parse(JSON.stringify(vm.runInContext('onbNextPlan(__I)', C))); };
  const r = {};
  // ① 민물 하나(해 뜨는 북쪽 · 15,−15 칸) · 더 먼 민물 하나 · 다 본 칸(안개 없음)
  put(W.fresh, 15, -15); put(W.fresh, 30, 0);
  C.myAbsPredicted = { x: me.x, y: me.y };
  const c1 = conn();
  const w1 = water(c1);
  const I1 = base({ bodyNeed: { thirst: 2, hunger: 0 }, water: () => w1 });
  const p1 = plan(I1);
  const T = px(15, -15), steps = Math.round(Math.hypot(T.x - me.x, T.y - me.y) / CELL), dir = DW.dirWord(T.x - me.x, T.y - me.y);
  r.drink = p1.stage === 'drink' && p1.where && p1.where.steps === steps && p1.where.dir === dir && p1.target.x === T.x && p1.target.y === T.y;
  r.drinkTxt = p1.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('') + ` (맞음 ${dir} ${steps})`;
  // ② 바다만
  W.fresh.clear(); put(W.sea, 5, 0); put(W.sea, 6, 0);
  const w2 = water(c1);
  r.seaNull = w2 === null;
  const p2 = plan(base({ bodyNeed: { thirst: 3, hunger: 0 }, water: () => w2 }));
  const g2 = p2.guide.join('');
  r.sea = p2.stage === 'drink' && !p2.target && g2.indexOf('물가를 찾으십시오.') >= 0 && g2.indexOf('나루터') < 0;
  const p2d = plan(base({ bodyNeed: { thirst: 3, hunger: 0 }, water: () => w2, arrive: { vid: 1, kind: 'dock', name: '농촌22' } }));
  r.dock = p2d.guide.join('').indexOf('물가를 찾으십시오 — 나루터는 물가에 있습니다.') >= 0;
  r.seaTxt = g2;
  //   ★[T2262] 본 물이 없을 때 — 서버 칸 물음 답(걸어서 닿는 민물)이 있으면 그 쪽 · 걸음 · 돌아감 · 없다고 오면 종전 "물가를 찾으십시오"
  { const asked = []; const RH = (ans) => (k, it) => { asked.push(k); return k === 'water' ? ans : k === 'ores' ? { ok: false, item: it, list: {} } : null; };
    const pa = plan(base({ bodyNeed: { thirst: 3, hunger: 0 }, water: () => w2, reach: RH({ ok: true, dir: '해 지는 남쪽', steps: 41, around: true }) }));
    const pb = plan(base({ bodyNeed: { thirst: 3, hunger: 0 }, water: () => w2, reach: RH({ ok: false }) }));
    const pc = plan(base({ bodyNeed: { thirst: 3, hunger: 0 }, water: () => w1, reach: RH({ ok: true, dir: '남쪽', steps: 9, around: false }) }));
    const ga = pa.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join(''), gb = pb.guide.join('');
    r.reachW = pa.stage === 'drink' && !pa.target && ga === '목이 마릅니다. 걸어서 닿는 마실 물은 해 지는 남쪽으로 돌아 41걸음입니다. 물 바로 옆에 서서 [E]를 누르면 마실 수 있습니다.'
      && gb.indexOf('물가를 찾으십시오.') >= 0 && pc.target && asked.filter((k) => k === 'water').length === 2;
    r.reachWTxt = ga + ' / ' + gb; }
  // ③ 물 바로 옆 · 안개 · 개울 · 우물
  W.sea.clear(); put(W.fresh, 1, 0);
  const w3 = water(c1);
  const p3 = plan(base({ bodyNeed: { thirst: 2, hunger: 0 }, water: () => w3 }));
  r.adj = !!(w3 && w3.adj) && p3.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('') === '목이 마릅니다. 물가에서 [E]를 누르면 마실 수 있습니다.';
  W.fresh.clear(); put(W.fresh, 8, 0);
  C.window._seenChunks = new Map();
  r.fog = water(c1) === null;
  const ax = CX + 8, ay = CY;
  C.window._seenChunks.set((ax >> 4) + '_' + (ay >> 4), new Set([ax * 65536 + ay]));
  const wf = water(c1); r.fogSeen = !!(wf && wf.kind === 'fresh' && wf.x === px(8, 0).x);
  delete C.window._seenChunks;
  W.fresh.clear(); put(W.stream, 0, 6);
  const ws = water(c1); r.stream = !!(ws && ws.kind === 'stream' && ws.y === px(0, 6).y);
  { const pn = plan(base({ bodyNeed: { thirst: 2, hunger: 0 }, water: () => ws })); r.nearTxt = pn.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('');   // ★[T2167] 바로 앞이어도 쪽 + 걸음
    r.nearDir = !!(pn.where && pn.where.dir === '해 지는 남쪽' && pn.where.steps === 6) && r.nearTxt.indexOf('개울이 바로 앞, 해 지는 남쪽으로 6걸음입니다.') >= 0; }   // ★[land1151] 방위 글은 화면에서 보는 쪽(S4 T2175 `dirWord` · 족보 1602) — 세계 남쪽 = 화면 왼쪽 아래 = "해 지는 남쪽"
  W.stream.clear();
  const ww = water(conn([], [{ type: 'well', data: { x0: CX - 4, y0: CY + 1 } }])); r.well = !!(ww && ww.kind === 'well');
  const pw = plan(base({ bodyNeed: { thirst: 2, hunger: 0 }, water: () => ww })); r.wellTxt = pw.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('');
  // ④ 배고픔 — 가방
  const p4 = plan(base({ bodyNeed: { thirst: 0, hunger: 2 }, bag: { meat_raw: 2, food_cooked: 1, herb: 3, twig: 4 } }));
  r.bag = p4.stage === 'eat' && p4.food === 'food_cooked' && p4.guide.join('').indexOf('가방의 익힌 음식을 드십시오.') >= 0;
  r.bagTxt = p4.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('');
  const p4b = plan(base({ bodyNeed: { thirst: 0, hunger: 2 }, bag: { herb: 3 } }));
  r.herbNo = p4b.food !== 'herb';
  // 가방이 비면 덤불 — 남의 땅 덤불(가까움)보다 땅 밖 덤불(멂)
  const LV = { id: 7, name: '어촌1', cx: CX + 5, cy: CY, tr: 3 * CELL };
  const c4 = conn([{ type: 'berry_bush', x: px(4, 0).x, y: px(4, 0).y }, { type: 'berry_bush', x: px(-12, 0).x, y: px(-12, 0).y }]);
  c4.simVillages = [LV];
  C.__c4 = c4;
  const p5 = plan(base({ bodyNeed: { thirst: 0, hunger: 3 }, bag: {}, nearRes: (types) => { C.__ty = types; return vm.runInContext('onbNearRes(__c4, __ty)', C); } }));
  r.bush = p5.stage === 'eat' && p5.target && p5.target.x === px(-12, 0).x && p5.guide.join('').indexOf('덤불 곁에서 ') >= 0;
  r.bushTxt = p5.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('');
  // 덤불이 다 남의 땅 안 · 게시판 없음 → 땅 밖으로 · 게시판에 먹을 것 갚음 → 게시판 줄
  const c5 = conn([{ type: 'berry_bush', x: px(4, 0).x, y: px(4, 0).y }]); c5.simVillages = [LV]; C.__c5 = c5;
  const nr5 = (types) => { C.__ty = types; return vm.runInContext('onbNearRes(__c5, __ty)', C); };
  const p6 = plan(base({ bodyNeed: { thirst: 0, hunger: 2 }, bag: {}, nearRes: nr5, boardFood: () => null }));
  r.landOnly = !p6.target && p6.guide.join('').indexOf('마을 땅 안에 있습니다') >= 0 && p6.guide.join('').indexOf('게시판') < 0;
  //   ★[T2304 ③] 부탁 줄 = 지금 가방의 것으로 채울 수 있고 삯이 먹을 것인 부탁(`onbBoardFood` → { give · n · rew · rewN · vid })
  const p7 = plan(base({ bodyNeed: { thirst: 0, hunger: 2 }, bag: { stone: 2 }, nearRes: nr5, boardFood: () => ({ item: 'stone', give: 'stone', n: 2, rew: 'food_cooked', rewN: 1, vid: 1 }) }));
  r.board = p7.guide.join('').indexOf('개로 마을 부탁을 채우면') >= 0 && p7.guide.join('').indexOf('개를 받습니다') >= 0;
  vm.runInContext("boardPaneData = { rows: [ { item: 'wood', rewItem: 'stone', remain: 3 }, { item: 'twig', rewItem: 'berry', remain: 0 } ] }; foodEffects = " + JSON.stringify(FX) + "; inventory = { stone: 2 }", C);
  r.boardNo = vm.runInContext('onbBoardFood()', C) === null;
  vm.runInContext("boardPaneData.rows.push({ item: 'ore_gold', rewItem: 'food_cooked', remain: 2, qty: 2, rewQty: 6 })", C);
  r.boardNo2 = vm.runInContext('onbBoardFood()', C) === null;   // 가방에 없는 것(금 광석) — 지금 채울 수 없음
  vm.runInContext("boardPaneData.rows.push({ item: 'stone', rewItem: 'food_cooked', remain: 2, qty: 2, rewQty: 4 })", C);
  const by = vm.runInContext('onbBoardFood()', C);
  r.boardYes = r.boardNo2 && !!by && by.rew === 'food_cooked' && by.give === 'stone' && by.n === 2 && by.rewN === 4;
  // ⑤ 몸이 멀쩡하면 종전 그대로 — 여러 칸(빈 판 쉬어 가기 · 마을로 들어가기 · 촌장 기다리기 · 의뢰)
  const states = [
    base({}), base({ nearVid: null, greet: null }), base({ greet: null }),
    base({ greet: { vid: 1, quest: { item: 'wood', remain: 3 }, lines: ['', '', '나무를 구해 오게'] } }),
  ];
  let same = 0;
  for (const S of states) {
    const a = plan(Object.assign({}, S, { bag: { food_cooked: 1 } }));   // ★[T2188] 같은 가방으로 견준다(부탁 칸이 가방을 읽는다 — 몸 단계만 다르게)
    for (const bn of [{ thirst: 0, hunger: 0 }, { thirst: 1, hunger: 1 }]) { if (JSON.stringify(plan(Object.assign({}, S, { bodyNeed: bn, water: () => w1, bag: bn.hunger ? {} : { food_cooked: 1 } }))) === JSON.stringify(a)) same++; }   // ★[T2383] 배고픔 1단계 + 가방에 먹을 것 = 먹기 칸(새 규칙 · `test-t2383-eat-in-bag`) → 1단계는 빈 가방으로
  }
  r.same = same === states.length * 2; r.sameTxt = `${same}/${states.length * 2}`;
  // 무들에서 밀린 축 — 깎는 중(T2118 draining)이면 3
  vm.runInContext("myBody = { moodles: [ { axis: 'cold', stage: 3 }, { axis: 'fatigue', stage: 3 }, { axis: 'injury', stage: 2 } ] }", C);
  C.window.__t2118 = { draining: () => ['thirst'] };
  const bn = vm.runInContext('onbBodyNeed()', C);
  r.drain = bn.thirst === 3 && bn.hunger === 0;
  C.window.__t2118 = { draining: () => [] };
  vm.runInContext("myBody = { moodles: [ { axis: 'thirst', stage: 2 }, { axis: 'hunger', stage: 1 } ] }", C);
  const bn2 = vm.runInContext('onbBodyNeed()', C);
  r.moodle = bn2.thirst === 2 && bn2.hunger === 1;
  // 둘 다 서면 높은 단계 · 같으면 목마름
  r.both = plan(base({ bodyNeed: { thirst: 2, hunger: 3 }, water: () => w1, bag: { berry: 1 } })).stage === 'eat'
    && plan(base({ bodyNeed: { thirst: 2, hunger: 2 }, water: () => w1, bag: { berry: 1 } })).stage === 'drink';
  // ⑥ 덧 — 마을마다 게임 하루 한 번
  vm.runInContext('__m = new Map()', C);
  const pick = (w, d) => { C.__w = w; C.__d = d; return vm.runInContext('onbLandNoticePick(__m, __w, __d)', C); };
  const wA = { vid: 7, text: '어촌1 마을 땅입니다 — 어촌1 사람이 보면 당신을 미워합니다.' }, wB = { vid: 8, text: '광산4 마을 땅입니다 — 광산4 사람이 보면 당신을 미워합니다.' };
  r.once = pick(wA, 5) === wA.text && pick(wA, 5) === null && pick(wB, 5) === wB.text && pick(wA, 6) === wA.text && pick(null, 6) === null;
  // ⑦ [T2173] 추위 2단계 — 본 칸의 타는 모닥불 쪽 + 걸음 · 꺼진 불은 안 침 · 불 없으면 쉼터 안 · 지붕 아래면 머무름 · 쉼터도 없으면 불 걸음 · 다 없으면 한 줄
  const flat = (q) => q.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('');
  const fireAt = px(0, -12), deadAt = px(3, 0);
  const cF = conn([], [{ type: 'campfire', x: fireAt.x, y: fireAt.y, floor: 0, data: {} }, { type: 'campfire', x: deadAt.x, y: deadAt.y, floor: 0, data: { fire: { lit: false } } }]);
  C.__cF = cF; const lf = () => vm.runInContext('onbLitFire(__cF)', C);
  const pc1 = plan(base({ bodyNeed: { thirst: 0, hunger: 0, cold: 2 }, litFire: lf }));
  r.coldFire = pc1.stage === 'warm' && pc1.body === 'cold' && pc1.target && pc1.target.x === fireAt.x && pc1.target.y === fireAt.y && pc1.where && pc1.where.dir === DW.dirWord(0, -1) && pc1.where.steps === 12;
  r.coldFireTxt = flat(pc1);
  const cD = conn([], [{ type: 'campfire', x: deadAt.x, y: deadAt.y, floor: 0, data: { fire: { lit: false } } }]); C.__cD = cD;
  r.coldDead = vm.runInContext('onbLitFire(__cD)', C) === null;
  const SH = { vid: 1, x: px(0, 8).x, y: px(0, 8).y };
  const pc2 = plan(base({ state: { vid: 1, shelter: SH }, bodyNeed: { cold: 3 }, litFire: () => null }));
  r.coldShelter = pc2.stage === 'warm' && pc2.target && pc2.target.x === SH.x && pc2.target.y === SH.y - 3 * CELL && flat(pc2).indexOf('쉼터 안으로 들어가 몸을 녹이십시오.') >= 0;
  r.coldShelterTxt = flat(pc2);
  const pc3 = plan(base({ state: { vid: 1, shelter: { vid: 1, x: me.x, y: me.y + 3 * CELL } }, bodyNeed: { cold: 2 }, litFire: () => null, indoor: true }));
  r.coldStay = !pc3.target && flat(pc3) === '몸이 춥습니다. 쉼터 지붕 아래입니다. 몸이 데워질 때까지 여기 머무르십시오.';
  const BR = { campfire: { _buildType: 'campfire', twig: 3 } };
  const pc4 = plan(base({ bodyNeed: { cold: 2 }, litFire: () => null, bag: {}, bldRecipes: BR }));
  r.coldFireStep = pc4.stage === 'fire' && pc4.body === 'cold' && flat(pc4).indexOf('몸이 춥습니다. 모닥불에 잔가지 3개가 듭니다.') === 0;
  r.coldFireStepTxt = flat(pc4);
  const pc5 = plan(base({ bodyNeed: { cold: 2 }, litFire: () => null }));
  r.coldNone = pc5.stage === 'warm' && flat(pc5) === '몸이 춥습니다. 불 곁이나 지붕 아래로 가십시오.';
  // ⑦′ [T2257] 추위로 쓰러졌다 깬 꼴(추위 3 · 체력 20) — ⓐ 곁에 타는 모닥불 → 불 ⓑ 불 모름(쉼터 실내 화덕 = 건물 campfire 아님) + 쉼터 앞 · 상태 쉼터 칸 빔(접속이 백필 앞) → 본 칸 쉼터 집채 가운데 ⓒ 둘 다 없음 → 불 걸음
  const shB = []; for (let dx = -2; dx <= 3; dx++) for (let dy = -5; dy <= -2; dy++) { const q = px(dx, dy); shB.push({ type: (dx === -2 || dx === 3 || dy === -5) ? 'wall' : 'floor', x: q.x, y: q.y, floor: 0, data: { hut: [0, 0, 0, 0], shelter: 1 } }); }
  const hutB = []; for (let dx = 20; dx <= 25; dx++) for (let dy = -5; dy <= -2; dy++) { const q = px(dx, dy); hutB.push({ type: 'floor', x: q.x, y: q.y, floor: 0, data: { hut: [0, 0, 0, 0] } }); }
  const cS = conn([], shB.concat(hutB)); C.__cS = cS; const ss = () => vm.runInContext('onbSeenShelter(__cS)', C);
  const shMid = { x: (px(-2, 0).x + px(3, 0).x) / 2, y: (px(0, -5).y + px(0, -2).y) / 2 };
  const wake = (x) => plan(base(Object.assign({ state: { vid: 1, shelter: null }, bodyNeed: { cold: 3, hunger: 1, thirst: 1 }, bag: {}, bldRecipes: BR }, x)));
  const kA = wake({ litFire: lf, seenShelter: ss });
  r.wakeFire = kA.item === "불 곁으로 가기" && kA.target && kA.target.x === fireAt.x && kA.target.y === fireAt.y;
  const kB = wake({ litFire: () => null, seenShelter: ss });
  r.wakeShelter = kB.item === '쉼터 안으로 들어가기' && kB.target && kB.target.x === shMid.x && kB.target.y === shMid.y && flat(kB).indexOf('몸이 춥습니다. 쉼터') === 0 && flat(kB).indexOf('쉼터 안으로 들어가 몸을 녹이십시오.') >= 0;
  r.wakeShelterTxt = flat(kB);
  const kC = wake({ litFire: () => null, seenShelter: () => null });
  r.wakeChain = kC.stage === 'fire' && flat(kC).indexOf('몸이 춥습니다. 모닥불에 잔가지 3개가 듭니다.') === 0;
  r.wakeChainTxt = flat(kC);
  //   상태 쉼터(시작 마을)가 더 멀면 본 칸 쉼터 · 더 가까우면 상태 쉼터(종전)
  const farSH = { vid: 1, x: px(0, 40).x, y: px(0, 40).y };
  const kD = wake({ state: { vid: 1, shelter: farSH }, litFire: () => null, seenShelter: ss });
  const kE = wake({ state: { vid: 1, shelter: SH }, litFire: () => null, seenShelter: () => ({ x: px(0, -60).x, y: px(0, -60).y, d: 60 * CELL }) });
  r.wakeNear = kD.target && kD.target.x === shMid.x && kD.target.y === shMid.y && kE.target && kE.target.x === SH.x && kE.target.y === SH.y - 3 * CELL;
  // 겹침 — 단계 높은 것 · 같으면 목마름 → 추위 → 배고픔
  const st = (bn) => plan(base({ bodyNeed: bn, water: () => w1, bag: { berry: 1 }, litFire: lf })).stage;
  r.coldOrder = st({ thirst: 2, cold: 2 }) === 'drink' && st({ hunger: 2, cold: 2 }) === 'warm' && st({ hunger: 3, cold: 2 }) === 'eat' && st({ thirst: 2, cold: 3 }) === 'warm' && st({ thirst: 3, hunger: 3, cold: 3 }) === 'drink';
  vm.runInContext("myBody = { moodles: [ { axis: 'cold', stage: 2 } ] }", C);
  r.coldMoodle = vm.runInContext('onbBodyNeed()', C).cold === 2;
  C.window.__t2118 = { draining: () => ['cold'] }; vm.runInContext('myBody = { moodles: [] }', C);
  r.coldMoodle = r.coldMoodle && vm.runInContext('onbBodyNeed()', C).cold === 3;
  C.window.__t2118 = { draining: () => [] };
  // ⑧ [T2173] "쉬어 가기" 아래 한 줄 — 몸 멀쩡 · 가방에 먹을 것 없음 → 덤불 쪽 + 걸음(목표 = 덤불 · 게시판 글 없음) · 있으면 아래 줄 없음
  const bushAt = px(-15, 0), cB = conn([{ type: 'berry_bush', x: bushAt.x, y: bushAt.y }]); C.__cB = cB;
  const nrB = (types) => { C.__ty = types; return vm.runInContext('onbNearRes(__cB, __ty)', C); };
  const RS = { state: { vid: 1, shelter: SH }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네. 마을 쉼터에서 쉬게.'] }, nearRes: nrB };
  const pr1 = plan(base(Object.assign({ bag: {}, bodyNeed: { thirst: 1, hunger: 1, cold: 1 } }, RS)));
  //   ★[T2399] 배고픔 1단계면 집 없는 손님도 쉬어 가기 대신 배고픔 칸(같은 덤불 · 같은 쪽)
  r.restFood = pr1.stage === 'eat' && pr1.target && pr1.target.x === bushAt.x && /^배가 고픕니다\. .*덤불 곁에서 \[E\] 키로 열매를 얻어 가방에서 드십시오\.$/.test(flat(pr1)) && flat(pr1).indexOf('게시판') < 0 && pr1.where && pr1.where.dir === DW.dirWord(-1, 0);
  r.restFoodTxt = flat(pr1);
  const pr2 = plan(base(Object.assign({ bag: { herb: 2 } }, RS))); r.restHerb = pr2.selfFood === 'forage' && pr2.target.x === bushAt.x;   // ★[T2399] 안 고프면 제 먹을 것 마련 칸
  return r;
}
// ⑧′ 몸 멀쩡 · 가방에 먹을 것 있음 = 고치기 전(T2167 끝 24d67b921)과 바이트 같음 · ⑨ 도구 칸 재료에 "어디서"
function cmp(src, old) {
  const C = (s) => { const X = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
    vm.createContext(X); vm.runInContext(s, X); vm.runInContext(VVJ, X); X.CL_BUILDING_SIZE = CELL; X.isTerrainBlockedAtAbs = () => false; return X; };
  const N = C(src), O = C(old);
  const px = (dx, dy) => ({ x: (CX + dx + 0.5) * CELL, y: (CY + dy + 0.5) * CELL }), me = px(0, 0);
  const res = [{ type: 'berry_bush', x: px(-9, 0).x, y: px(-9, 0).y, hp: 5, r: 10 }, { type: 'rock', x: px(5, 5).x, y: px(5, 5).y, hp: 5, r: 10 }];
  const mk = (X) => { X.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: [], buildings: new Map(), resources: new Map(res.map((q, i) => [i + 1, q])) }; X.myAbsPredicted = { x: me.x, y: me.y }; return (types) => { X.__ty = types; return vm.runInContext('onbNearRes(__c, __ty)', X); }; };
  const nrN = mk(N), nrO = mk(O);
  const ko = (k) => ({ berry: '열매', berry_bush: '덤불', rock: '바위', pebble: '자갈', twig: '잔가지', fiber: '풀', crude_axe: '조잡한 돌도끼' }[k] || k);
  const I0 = (nr, extra) => Object.assign({ state: { vid: 1, shelter: { vid: 1, x: px(0, 8).x, y: px(0, 8).y } }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네. 마을 쉼터에서 쉬게.'] }, nearVid: 1, me: { x: me.x, y: me.y }, off: { x: 0, y: 0 },
    anchor: (vid) => (vid === 1 ? { x: px(0, -5).x, y: px(0, -5).y, name: '농촌22' } : null), itemKo: ko, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, nearRes: nr }, extra || {});
  const P = (X, I) => { X.__I = I; return JSON.stringify(vm.runInContext('onbNextPlan(__I)', X)); };
  let same = 0, n = 0;
  //   ★[T2383] 배고픔 1단계 + 성한 먹을 것 = 먹기 칸 · ★[T2399] 권하지 않는 날고기뿐이면 배고픔 칸 → 배고픔 0 에서만 견준다
  for (const bag of [{ berry: 1 }, { food_cooked: 2, twig: 1 }, { meat_raw: 1 }]) for (const bn of [{ thirst: 0, hunger: 0 }, { thirst: 1, hunger: 0, cold: 1 }]) for (const st of [{}, { greet: null }, { nearVid: null, greet: null }]) {
    n++; if (P(N, I0(nrN, Object.assign({ bag, bodyNeed: bn }, st))) === P(O, I0(nrO, Object.assign({ bag, bodyNeed: bn }, st)))) same++;
  }
  const T = { bare: BARE, verbs: { fell: { ok: ['crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['crude_pick'], make: 'crude_pick', act: '돌을 캘', hint: '자갈은 바위 곁에서 맨손으로 주울 수 있습니다.' } }, via: {} };
  const R = { crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } };
  const TP = (need) => { N.__I = I0(nrN, { toolCfg: T, recipes: R, need, bag: { twig: 2, fiber: 1 }, tools: [] }); return vm.runInContext('onbToolPlan(__I)', N); };
  const a = TP({ verb: 'fell' }), b = TP({ verb: 'quarry' });
  const fa = (q) => q.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('');
  return { same: same === n, sameTxt: `${same}/${n}`, toolWhere: !!(a && fa(a).indexOf('지금 자갈 0개, 잔가지 2개, 풀 1개가 있습니다. 자갈은 바위 곁에서 [E] 키로 얻습니다.') >= 0 && a.target && a.target.x === px(5, 5).x && a.noun === '바위'),
    toolTxt: a ? fa(a) : '', toolHint: !!(b && fa(b).split('자갈은 바위 곁에서').length === 2 && b.target && b.target.x === px(5, 5).x && fa(b).indexOf('[E] 키로 줍습니다.') >= 0) };   // [T2188] 보이는 바위면 키도
}
// ⑩ [T2188] 부탁 칸이 얻는 걸음을 바로 건다 — 나무(돌도끼 사다리) · 약초(쪽 + 걸음) · 광석만(한 줄) · 여럿이면 맨손 것 먼저 · 서 있는 마을 먼저 · 먼 마을은 다 모은 뒤에만
function quest(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(X); vm.runInContext(src, X); vm.runInContext(VVJ, X); vm.runInContext(rd('public/water-e.js'), X); X.CL_BUILDING_SIZE = CELL; X.isTerrainBlockedAtAbs = () => false;
  const px = (dx, dy) => ({ x: (CX + dx + 0.5) * CELL, y: (CY + dy + 0.5) * CELL }), me = px(0, 0);
  const res = [{ type: 'tree', x: px(6, 0).x, y: px(6, 0).y }, { type: 'rock', x: px(5, 5).x, y: px(5, 5).y }, { type: 'herb', x: px(-7, 3).x, y: px(-7, 3).y }, { type: 'berry_bush', x: px(-9, 0).x, y: px(-9, 0).y }];
  X.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: [], buildings: new Map(), resources: new Map(res.map((q, i) => [i + 1, Object.assign({ hp: 5, r: 10 }, q)])) }; X.myAbsPredicted = { x: me.x, y: me.y };
  const nr = (types) => { X.__ty = types; return vm.runInContext('onbNearRes(__c, __ty)', X); };
  const ko = (k) => ({ wood: '나무', stone: '돌', herb: '약초', tree: '나무', rock: '바위', ore_gold: '금 광석', pebble: '자갈', twig: '잔가지', fiber: '풀', berry_bush: '덤불', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이', pickaxe: '곡괭이', hide: '가죽', crude_blade: '조잡한 돌날', axe: '도끼', pillar: '기둥', rafter: '서까래', thatch: '이엉' }[k] || k);
  const T = { bare: { herb: ['herb'], pebble: ['rock'], twig: ['berry_bush'], fiber: ['berry_bush'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'quarry', res: 'rock' } },
    verbs: { chop: { ok: ['crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['crude_pick'], make: 'crude_pick', act: '돌을 캘', hint: '자갈은 바위 곁에서 맨손으로 주울 수 있습니다.' }, attack: { ok: ['crude_blade'], make: 'crude_blade', act: '싸울' } } };
  const RC = { crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } }, pickaxe: { cost: { wood: 3, stone: 5 } }, axe: { cost: { wood: 5, stone: 2 } } };
  const A = { 1: { x: px(0, -5).x, y: px(0, -5).y, name: '어촌1' }, 2: { x: px(0, 4).x, y: px(0, 4).y, name: '농촌13' }, 3: { x: px(0, -1700).x, y: px(0, -1700).y, name: '농촌22' } };
  const row = (item, remain, rewQty) => ({ item, remain, qty: remain, filled: 0, rewItem: 'food', rewQty, give: [item] });
  const I0 = (extra) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '요즘 나무가 달리네.', '해 뜨는 북쪽 강가로 가 보게.'], quest: { item: 'wood', remain: 4, qty: 4, rewQty: 8 } }, nearVid: 1, me: { x: me.x, y: me.y }, off: { x: 0, y: 0 },
    anchor: (v) => A[v] || null, itemKo: ko, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: T, recipes: RC, bag: {}, tools: [], nearRes: nr, boards: () => null, bodyNeed: { thirst: 0, hunger: 0 } }, extra || {});
  const P = (I) => { X.__I = I; const q = vm.runInContext('onbNextPlan(__I)', X); return q ? Object.assign(JSON.parse(JSON.stringify(q)), { txt: q.guide.map((x) => (x && x.k ? `[${x.k}]` : x)).join('') }) : null; };
  const B = (m) => (v) => (m[v] ? { rows: m[v] } : null);
  const r = {};
  const a = P(I0());   // 판 없음 · 촌장 첫 부탁(나무 4) · 빈 가방
  r.wood = !!(a && a.txt.indexOf('어촌1 마을 부탁입니다. 나무 4개를 구해 오면 됩니다.') >= 0 && a.txt.indexOf('조잡한 돌도끼') >= 0 && a.txt.indexOf('자갈은 바위 곁에서 [E] 키로 얻습니다.') >= 0 && a.target && a.target.x === px(5, 5).x); r.woodTxt = a ? a.txt : '';
  const a2 = P(I0({ tools: [{ id: 't1', type: 'crude_axe', d: 50 }], held: 't1' }));   // 도끼를 들었다 → 본 나무 쪽 + [E]
  r.woodTree = !!(a2 && a2.stage === 'quest' && a2.noun === '나무' && a2.target && a2.target.x === px(6, 0).x && a2.txt.indexOf('나무 곁에서 [E] 키로 나무를 벨 수 있습니다.') >= 0); r.woodTreeTxt = a2 ? a2.txt : '';
  const b = P(I0({ boards: B({ 1: [row('herb', 1, 3)] }) }));
  r.herb = !!(b && b.noun === '약초' && b.target && b.target.x === px(-7, 3).x && b.where && b.where.steps > 0 && b.txt.indexOf('약초는 약초 곁에서 [E] 키로 얻습니다.') >= 0); r.herbTxt = b ? b.txt : '';
  const OWN = { state: { vid: 1, own: { need: 5 } } };   // [T2414] 빈터 없는 손님이면 광석 앞에 문 여는 길이 선다 — 여기는 광석 칸 글을 잰다
  const c = P(I0({ ...OWN, boards: B({ 1: [row('ore_gold', 1, 7)] }) }));
  r.ore = !!(c && c.stage === 'tool' && c.qItem === 'ore_gold' && c.txt.indexOf('금 광석은 광맥에서 곡괭이로 캡니다. 곡괭이에 나무가 듭니다. 조잡한 돌도끼') >= 0 && c.txt.indexOf('광맥은 ') < 0); r.oreTxt = c ? c.txt : '';   // ★[T2353 ㉣ · PM] 값 한 줄(걸음 없음) → 곡괭이 도구 사다리
  const cHv = P(I0({ ...OWN, boards: B({ 1: [row('ore_gold', 1, 7)] }), tools: [{ id: 'p1', type: 'pickaxe', d: 50 }], held: 'p1' }));   // 곡괭이가 있으면 종전 사실 한 줄
  r.oreHave = !!(cHv && !cHv.target && cHv.noWay && cHv.txt.indexOf('금 광석은 광맥에서 곡괭이로 캡니다.') >= 0); r.oreHaveTxt = cHv ? cHv.txt : '';
  const d = P(I0({ boards: B({ 1: [row('ore_gold', 1, 7), row('wood', 5, 59), row('herb', 1, 1)] }) }));
  const d2 = P(I0({ boards: B({ 1: [row('ore_gold', 1, 70), row('wood', 5, 59), row('stone', 1, 23)] }) }));
  r.order = !!(d && d.qItem === 'herb' && d2 && d2.qItem === 'wood'); r.orderTxt = `${d && d.qItem} · ${d2 && d2.qItem}`;
  const e = P(I0({ nearVid: 2, boards: B({ 1: [row('wood', 4, 8)], 2: [row('herb', 1, 2)] }) }));
  r.here = !!(e && e.qVid === 2 && e.txt.indexOf('농촌13 마을 부탁입니다.') >= 0);
  const f = P(I0({ nearVid: null, greet: { vid: 3, lines: [], quest: { item: 'herb', remain: 1, qty: 1, rewQty: 1 } }, state: { vid: 3 } }));
  const f2 = P(I0({ nearVid: null, greet: { vid: 3, lines: [], quest: { item: 'herb', remain: 1, qty: 1, rewQty: 1 } }, state: { vid: 3 }, bag: { herb: 1 } }));
  r.far = !!(f && f.txt.indexOf('다 모으면') < 0 && f.noun === '약초' && f2 && f2.txt.indexOf('다 모았습니다. 마을 한복판에서 [Shift N] 키로 납품하십시오.') >= 0 && f2.target && f2.target.y === A[3].y); r.farTxt = `${f ? f.txt : ''} → ${f2 ? f2.txt : ''}`;
  const g = P(I0({ bag: { wood: 4 } }));
  const h = P(I0({ boards: B({ 1: [row('stone', 1, 23)] }), bag: { pebble: 3, twig: 1 } }));   // 돌 부탁 · 돌괭이 재료 풀만 모자람(그 문의 hint 는 자갈만 말함)
  r.fiberWhere = !!(h && h.txt.indexOf('풀은 덤불 곁에서 [E] 키로 얻습니다.') >= 0 && h.target && h.target.x === px(-9, 0).x); r.fiberTxt = h ? h.txt : '';
  const k2 = P(I0({ need: { verb: 'quarry' }, needSoft: true }));   // 바위 곁 맨손 줍기가 남긴 돌괭이 말(거절 아님) — 나무 부탁 걸음이 앞
  r.softKeep = !!(k2 && k2.txt.indexOf('조잡한 돌도끼') >= 0 && k2.txt.indexOf('나무 4개를 구해 오면') >= 0);
  r.done = !!(g && g.txt.indexOf('나무 4개를 다 모았습니다.') >= 0 && !g.target);
  // ⑪ [T2195] 「사유지 터 잡기」 — 가입 뒤 빈터 · 터 값 나무 12 · 돌 8 — 모자란 것만 사다리 · 다 있음 → [C] · 빈터 밖이면 빈터 쪽
  const lotAt = px(-3, -3), CJ = (extra) => I0(Object.assign({ state: { vid: 1, lotOk: true, lot: { x: lotAt.x, y: lotAt.y, r: 60 } }, join: { member: true, offer: null }, firstJoin: { cost: { wood: 12, stone: 8 } }, greet: { vid: 1, lines: [] } }, extra || {}));
  const c1 = P(CJ({ bag: { stone: 5 }, inv: { wood: 0, stone: 5 } }));   // 나무 모자람 → 돌도끼 사다리(자갈은 바위 곁)
  r.cWood = !!(c1 && c1.claimStep && c1.cItem === 'wood' && c1.txt.indexOf('터를 잡으려면 나무 12개와 돌 8개가 있어야 합니다. 지금 나무 0개와 돌 5개가 있습니다.') >= 0 && c1.txt.indexOf('조잡한 돌도끼') >= 0 && c1.target && c1.target.x === px(5, 5).x); r.cWoodTxt = c1 ? c1.txt : '';
  const c2 = P(CJ({ bag: { wood: 12, stone: 5 }, inv: { wood: 12, stone: 5 }, tools: [{ id: 'p1', type: 'crude_pick', d: 50 }], held: 'p1' }));   // 돌 모자람 · 돌괭이 듦 → 본 바위 쪽 + [E] + 다 모이면 빈터에서 [C]
  r.cStone = !!(c2 && c2.claimStep && c2.cItem === 'stone' && c2.noun === '바위' && c2.target && c2.target.x === px(5, 5).x && /바위 곁에서 \[E\] 키로 돌을 캘 수 있습니다\. 다 모이면 빈터에서 \[C\] 키로 터를 잡습니다\.$/.test(c2.txt)); r.cStoneTxt = c2 ? c2.txt : '';
  //   [T2229 덧] 터 값 사다리 — 짐이 이미 가벼울 때 한도를 넘었으면 끝에 "짐이 이미 n kg 로 가득합니다(… 남는 자리 0 kg) — 돌 3개(12 kg)를 더 들면 걸음이 더 느려집니다."
  const c2f = P(CJ({ bag: { wood: 12, stone: 5 }, inv: { wood: 12, stone: 5 }, tools: [{ id: 'p1', type: 'crude_pick', d: 50 }], held: 'p1', weights: { stone: 4, wood: 3 }, carry: { kg: 56, cap: 25, mv: 0.55 } }));
  r.cFull = !!(c2f && c2f.claimStep && /다 모이면 빈터에서 \[C\] 키로 터를 잡습니다\. 짐이 이미 56 kg 로 가득합니다\(가벼울 때 25 kg · 남는 자리 0 kg\) — 돌 3개\(12 kg\)를 더 들면 걸음이 더 느려집니다\.$/.test(c2f.txt) && !/가득/.test(c2.txt)); r.cFullTxt = c2f ? c2f.txt : '';
  //   [T2236] 다른 터 값 재료가 몫을 넘겼으면(돌 41 · 몫 8 — 연장 든 채 E 로 딸려 옴) "돌은 8개면 됩니다(지금 41개) — 더 캐면 걸음이 느려집니다."
  const c1o = P(CJ({ bag: { stone: 41 }, inv: { wood: 0, stone: 41 } }));
  r.cOver = !!(c1o && c1o.cItem === 'wood' && c1o.txt.indexOf(' 돌은 8개면 됩니다(지금 41개) — 더 캐면 걸음이 느려집니다.') >= 0 && c1.txt.indexOf('더 캐면') < 0); r.cOverTxt = c1o ? c1o.txt.slice(-90) : '';
  const c3 = P(CJ({ bag: { wood: 12, stone: 8 }, inv: { wood: 12, stone: 8 } }));   // 다 있음 · 빈터 밖 → 빈터 쪽
  const c4 = P(CJ({ bag: { wood: 12, stone: 8 }, inv: { wood: 12, stone: 8 }, me: { x: lotAt.x, y: lotAt.y } }));   // 다 있음 · 빈터 안 → [C]
  const c5 = P(CJ({ bag: { wood: 12, stone: 8 }, inv: { wood: 12, stone: 8 }, me: { x: lotAt.x, y: lotAt.y }, lotBad: { cells: 3, gate: null } }));
  const c6 = P(CJ({ bag: { wood: 12, stone: 8 }, inv: { wood: 12, stone: 8 }, me: { x: lotAt.x, y: lotAt.y }, lotBad: { cells: 3, gate: null, sx: 3, sy: 0 } }));   // 막힌 칸 셋이 동쪽(dx +1) → 반대쪽 낱말
  const wW = DW.dirWord(-1, 0); r.cAway = !!(c6 && wW && c6.txt.indexOf(`발밑 집터에 막힌 칸이 3개 있습니다 — ${wW}으로 한두 걸음 옮기십시오.`) >= 0); r.cAwayTxt = c6 ? c6.txt : '';
  r.cGo = !!(c3 && c3.claimStep && c3.stage === 'claim' && c3.target && c3.target.x === lotAt.x); r.cGoTxt = c3 ? c3.txt : '';
  // ⑫ [T2202] 「내 집 짓기」 — 터 잡은 뒤 간이 움집까지 한 걸음씩(서버 표 꼴 그대로: 간이 넷 단계 · 레시피 셋 · 곡괭이 · 도끼)
  const FL = { stages: { small: [{ need: {}, tool: 'pickaxe', label: '① 수혈 굴착(터파기)' }, { need: { pillar: 2 }, tool: null, label: '② 굴립주 기둥 세우기(기둥 2)' }, { need: { rafter: 5, fiber: 3 }, tool: null, label: '③ 도리·서까래 골조(서까래 5·풀 3)' }, { need: { thatch: 3 }, tool: null, label: '④ 이엉 지붕 잇기(이엉 3)' }] },
    recipes: { pillar: { from: { wood: 3 }, to: { pillar: 1 }, tool: 'axe' }, rafter: { from: { wood: 1 }, to: { rafter: 2 }, tool: 'axe' }, thatch: { from: { fiber: 4 }, to: { thatch: 1 }, tool: null } } };
  const L9 = (inside) => ({ x: lotAt.x, y: lotAt.y, inside }), PK = { id: 'k1', type: 'pickaxe', d: 50 }, AX = { id: 'a1', type: 'axe', d: 50 };
  const H = (extra) => P(CJ(Object.assign({ firstLot: FL, myLot: L9(true), myLot9: L9(true), inv: { wood: 0, stone: 0 }, me: { x: lotAt.x, y: lotAt.y } }, extra || {})));
  const h1 = H({ bag: {} });   // 곡괭이 없음 · 빈손 → 곡괭이 재료(나무 → 돌도끼 사다리)
  r.hPick = !!(h1 && h1.homeStep && h1.txt.indexOf('간이 움집은 수혈 굴착(터파기)부터 합니다. 터를 파려면 곡괭이가 있어야 합니다. 곡괭이에 나무 3개와 돌 5개가 듭니다. 지금 나무 0개와 돌 0개가 있습니다.') >= 0 && h1.txt.indexOf('조잡한 돌도끼') >= 0); r.hPickTxt = h1 ? h1.txt : '';
  const h2 = H({ bag: { wood: 3, stone: 5 } });   // 곡괭이 재료 다 있음 → 제작 [K]
  r.hCraft = !!(h2 && h2.txt.indexOf('제작 창에서 곡괭이를 만드십시오. 제작 창은 [K] 키로 엽니다.') >= 0 && !h2.target); r.hCraftTxt = h2 ? h2.txt : '';
  const h3 = H({ bag: {}, tools: [PK], myLot9: L9(false), me: { x: me.x, y: me.y } });   // 곡괭이 있음 · 집터 밖 → 집터 쪽
  const h4 = H({ bag: {}, tools: [PK] });   // 집터 안 → 단추 + 건축 판
  r.hDig = !!(h3 && h3.target && h3.target.x === lotAt.x && h3.txt.indexOf('내 집터 아홉 칸 안으로 가십시오.') >= 0 && h4 && h4.btn === 'small_hut' && h4.txt.indexOf('건축 판 [Shift B] 에서 간이 움집 터파기를 고르고 집터 가운데를 누르십시오.') >= 0); r.hDigTxt = `${h3 ? h3.txt : ''} / ${h4 ? h4.txt : ''}`;
  const site = (stage, near) => ({ small: true, stage, near, x: lotAt.x, y: lotAt.y, id: 'b1' });
  const h5 = H({ bag: {}, tools: [PK], mySite: site(1, true) });   // ② 기둥 · 도끼 없음 → 도끼 재료
  r.hAxe = !!(h5 && h5.txt.indexOf('간이 움집 4단계 가운데 1단계를 마쳤습니다. ② 굴립주 기둥 세우기(기둥 2)에 기둥 2개가 듭니다.') >= 0 && h5.txt.indexOf('기둥을 만들려면 도끼가 있어야 합니다. 도끼에 나무 5개와 돌 2개가 듭니다.') >= 0); r.hAxeTxt = h5 ? h5.txt : '';
  const h6 = H({ bag: { wood: 6 }, tools: [PK, AX], mySite: site(1, true) });   // 도끼 · 나무 6 → 기둥 만들기 2번
  r.hPillar = !!(h6 && h6.txt.indexOf('제작 창에서 기둥을 만드십시오(2번). 제작 창은 [K] 키로 엽니다.') >= 0); r.hPillarTxt = h6 ? h6.txt : '';
  const h7 = H({ bag: { pillar: 2 }, tools: [PK, AX], mySite: site(1, true) }), h7b = H({ bag: { pillar: 2 }, tools: [PK, AX], mySite: Object.assign(site(1, false), { x: px(8, 8).x, y: px(8, 8).y }) });
  r.hRaise = !!(h7 && h7.btn === 'hut' && !h7.target && h7.txt.indexOf('움집 올리기 단추를 누르거나 움집터를 누르십시오.') >= 0 && h7b && !h7b.btn && h7b.target && h7b.target.x === px(8, 8).x && h7b.where && /^움집터는 /.test(h7b.where.text)); r.hRaiseTxt = `${h7 ? h7.txt : ''} / ${h7b ? h7b.txt : ''}`;
  const h8 = H({ bag: {}, tools: [PK, AX], mySite: site(3, true) });   // ④ 이엉 — 풀 12 · 덤불 쪽 [E]
  r.hFiber = !!(h8 && h8.noun === '덤불' && h8.target && h8.target.x === px(-9, 0).x && h8.txt.indexOf('이엉 3개를 만들려면 풀 12개가 있어야 합니다. 지금 풀 0개가 있습니다. 풀은 덤불 곁에서 [E] 키로 얻습니다.') >= 0); r.hFiberTxt = h8 ? h8.txt : '';
  //   ⑭ [T2212] 풀이 모자란 걸음 — 갈대 물가도 출처(제품 `onbReedNear` · 서버 맨손 E 가 갈대를 베는 자리 = `WaterE.resFirst` 거짓) · 바닥 글 받은 물가는 뒤로
  {
    const wc = (x, y) => { const ax = Math.floor(x / CELL) - CX, ay = Math.floor(y / CELL) - CY; return ax === X.__wx && ay >= -2 && ay <= 2; };
    const RN = () => { vm.runInContext('onbReedMemo = null', X); return vm.runInContext('onbReedNear(__c)', X); };
    const HR = (wx) => { X.__wx = wx; X.isWaterAtAbs = wc; vm.runInContext('onbReedMemo = null; onbReedDry.clear()', X); return H({ bag: {}, tools: [PK, AX], mySite: site(3, true), nearReed: RN }); };
    const q1 = HR(4);   // 물 칸 줄 x = +4(−2 ~ +2) — 선 자리 +3 이 96 px · 덤불(−9) 288 px
    r.hReed = !!(q1 && q1.noun === '갈대 물가' && q1.target && q1.target.x === px(3, 0).x && q1.target.y === px(3, 0).y && q1.txt.indexOf('풀은 물가 갈대에서도 얻습니다. 물가에 서서 [E] 키로 갈대를 베십시오(한 번에 풀 1개).') >= 0);
    r.hReedTxt = q1 ? `${q1.noun} · ${q1.target && (q1.target.x / CELL - CX - 0.5)},${q1.target && (q1.target.y / CELL - CY - 0.5)} · ${q1.txt}` : '';
    //   서버 바닥 글을 그 자리에서 받으면 → 그 칸은 뒤로(다음 물가 칸)
    X.__wx = 4; vm.runInContext('onbReedMemo = null; onbReedDry.clear()', X); const me0 = X.myAbsPredicted; X.myAbsPredicted = px(3, 0);
    const said = vm.runInContext("onbReedNote('🤏 갈대 군락은(는) 다 훑었습니다. 잠시 뒤 다시 자라니 옆을 찾아보십시오.')", X); X.myAbsPredicted = me0;
    const q2 = H({ bag: {}, tools: [PK, AX], mySite: site(3, true), nearReed: RN });
    r.hReedDry = !!(said && q2 && q2.noun === '갈대 물가' && q2.target && !(q2.target.x === px(3, 0).x && q2.target.y === px(3, 0).y) && q2.target.x === px(3, 0).x);
    r.hReedDryTxt = q2 ? `${q2.target && (q2.target.x / CELL - CX - 0.5)},${q2.target && (q2.target.y / CELL - CY - 0.5)}` : '';
    const q3 = HR(20);   // 물이 멂(선 자리 +19 · 608 px) — 덤불(288 px)이 가까워 종전 그대로
    r.hReedFar = !!(q3 && q3.noun === '덤불' && q3.target && q3.target.x === px(-9, 0).x);
    delete X.isWaterAtAbs; vm.runInContext('onbReedMemo = null; onbReedDry.clear()', X);
  }
  const h9 = H({ bag: {}, tools: [PK, AX], myHut: true });
  r.hDone = !!(h9 && h9.done && !h9.target && !h9.btn && h9.txt === '간이 움집을 다 지었습니다. 움집 안 화덕은 늘 타고 있어 곁에 서면 몸이 데워지고 그 불로 요리할 수 있습니다.'); r.hDoneTxt = h9 ? h9.txt : '';
  const hw = P(I0({ need: { verb: 'quarry' }, bag: { pebble: 2, twig: 2, fiber: 4 }, nearRes: () => null, greet: { vid: 1, lines: [] } }));   // 돌괭이 · 자갈 2/3 · 바위 안 보임 → 걸으라는 한 줄(T2202 앞 판 어촌1 1,400초)
  r.hintWalk = !!(hw && hw.txt.indexOf('자갈은 바위 곁에서 맨손으로 주울 수 있습니다.') >= 0 && /둘레에 보이는 바위가 없습니다\. 조금 걸어 보십시오\.$/.test(hw.txt)); r.hintWalkTxt = hw ? hw.txt : '';
  //   물가 나무는 뒤로(서버 맨손 E 물가 갈래가 먼저 — T2202 뒤 판 임업2 갈대 101번) — 가까운 나무 둘레에 물 칸 · 먼 나무는 마름
  //   [T2208] 서버와 같은 셈(`WaterE`) — 나무 곁 E 자리(나무에서 나 쪽 40 px)의 십자 네 칸에 물이 있고 그 물이 나무보다 가깝거나 같으면 뒤로 · 나무 너머 물은 E 자리에 안 닿아 안 밀림
  X.__c.resources.set(99, { type: 'tree', x: px(14, 0).x, y: px(14, 0).y, hp: 5, r: 10 }); const wk = (x, y) => Math.floor(x / CELL) === CX + 5 && Math.floor(y / CELL) === CY + 1;
  const wkFar = (x, y) => Math.floor(x / CELL) === CX + 7 && Math.floor(y / CELL) === CY;
  X.isWaterAtAbs = wk; const wt = nr(['tree']); X.isWaterAtAbs = wkFar; const ft = nr(['tree']); delete X.isWaterAtAbs; const dt = nr(['tree']); X.__c.resources.delete(99);
  r.wetTree = !!(wt && wt.x === px(14, 0).x && dt && dt.x === px(6, 0).x && ft && ft.x === px(6, 0).x); r.wetTreeTxt = `${wt && (wt.x / CELL - CX - 0.5)} · 너머 물 ${ft && (ft.x / CELL - CX - 0.5)} · ${dt && (dt.x / CELL - CX - 0.5)}`;
  // ⑫′ 덧 — 짐 한 줄(걸음 0.8 아래만 · 터 값을 다 든 터 걸음이면 "한 번에 들고 가야")
  const cl = (I) => { X.__I = I; X.__p = vm.runInContext('onbNextPlan(__I)', X); return vm.runInContext('onbCarryLine(__I, __p)', X); };
  const kc1 = cl(CJ({ bag: { wood: 2 }, carry: { kg: 30, cap: 25, mv: 0.85 } })), kc2 = cl(CJ({ bag: { wood: 20, food: 9 }, carry: { kg: 66, cap: 25, mv: 0.6 } })), kc3 = cl(CJ({ bag: { wood: 12, stone: 8 }, inv: { wood: 12, stone: 8 }, carry: { kg: 68, cap: 25, mv: 0.6 } }));
  r.carry = kc1 === '' && kc2 === '짐 66 kg(가벼울 때 25 kg) — 걸음이 느립니다. 지금 걸음에 안 쓰는 것은 버리거나 쓰십시오.' && kc3 === '짐 68 kg(가벼울 때 25 kg) — 걸음이 느립니다. 터 값은 한 번에 들고 가야 합니다.'; r.carryTxt = `${kc1} / ${kc2} / ${kc3}`;
  //   [T2224 덧] 걸음 0.5배 밑 — "절반" 머리 + 가장 무거운 품목(서버 무게 표 × 가방 수) · 무게 표가 없으면 품목 없이 · 0.5 그 자리는 종전 머리 · "곳간 · 상자" 글 0
  const WT = { stone: 4, wood: 3, food: 0.7, berry: 0.5 };
  const kh1 = cl(CJ({ bag: { stone: 49, wood: 18, food: 23 }, weights: WT, carry: { kg: 271, cap: 25, mv: 0.4 } }));
  const kh2 = cl(CJ({ bag: { food: 59, wood: 24, berry: 8 }, weights: WT, carry: { kg: 172, cap: 25, mv: 0.4 } }));
  const kh3 = cl(CJ({ bag: { stone: 49 }, carry: { kg: 196, cap: 25, mv: 0.4 } }));
  const kh4 = cl(CJ({ bag: { stone: 15 }, weights: WT, carry: { kg: 62.5, cap: 25, mv: 0.5 } }));
  r.half = kh1 === '짐이 무거워 걸음이 절반입니다(짐 271 kg · 가벼울 때 25 kg) — 가장 무거운 것: 돌 41개(164 kg). 터 값은 한 번에 들고 가야 합니다.'   // 터 값을 다 든 터 걸음(광산4 271 kg 그 순간) · [T2229] 터 값 몫(돌 8)을 뺀 41
    && kh2 === '짐이 무거워 걸음이 절반입니다(짐 172 kg · 가벼울 때 25 kg) — 가장 무거운 것: food 59개(41 kg). 지금 걸음에 안 쓰는 것은 버리거나 쓰십시오.'   // [T2229] 나무는 지금 걸음(터에 쓸 나무 모으기) 몫이라 빠짐
    && kh3 === '짐이 무거워 걸음이 절반입니다(짐 196 kg · 가벼울 때 25 kg). 지금 걸음에 안 쓰는 것은 버리거나 쓰십시오.'
    && kh4 === '짐 63 kg(가벼울 때 25 kg) — 걸음이 느립니다. 쓸 만큼만 지고 나머지 돌 7개는 집터나 상자에 내려놓으십시오. 집터를 잡으면 거기 둘 수 있습니다.'   // [T2416] 한 더미가 혼자 한도(25 kg)를 넘음 → 집터 · 상자를 말한다(카드 T2416)
    && ![kc1, kc2, kc3, kh1, kh2, kh3].some((t) => /곳간|상자/.test(t));
  r.halfTxt = `${kh1} / ${kh2} / ${kh3} / ${kh4}`;
  //   [T2229] 켬(`lotFloor`) + 내 집터가 보임 — 절반 밑이면 "무거운 ○○ n개는 집터에 내려놓고"(지금 걸음 몫 뺌 · 절반 문턱 cap × half 밑까지 · 두 품목까지) · 모자란 걸음 재료가 집터 바닥에 있으면 "집터에 둔 ○○ n개를 가져오십시오" · 끔 = 종전
  const LFo = { half: 2.5 }, seen = (items) => ({ seen: true, items: items || {} });
  const kl1 = cl(CJ({ bag: { stone: 41, food: 23 }, weights: WT, firstJoin: { cost: { wood: 3, stone: 5 } }, lotFloor: LFo, myLotFloor: seen(), carry: { kg: 203, cap: 25, mv: 0.4 } }));
  const kl2 = cl(CJ({ bag: { stone: 49, wood: 18, food: 23 }, weights: WT, lotFloor: LFo, myLotFloor: seen(), carry: { kg: 271, cap: 25, mv: 0.4 } }));
  const kl3 = cl(CJ({ bag: { stone: 41, food: 23 }, weights: WT, firstJoin: { cost: { wood: 3, stone: 5 } }, carry: { kg: 203, cap: 25, mv: 0.4 } }));   // 끔(칸 없음)
  const kl4 = cl(CJ({ bag: { stone: 41, food: 23 }, weights: WT, firstJoin: { cost: { wood: 3, stone: 5 } }, lotFloor: LFo, carry: { kg: 203, cap: 25, mv: 0.4 } }));   // 켬 · 집터 안 보임
  const kl5 = cl(CJ({ bag: { wood: 12 }, weights: WT, lotFloor: LFo, myLotFloor: seen({ stone: 30 }), carry: { kg: 36, cap: 25, mv: 0.8 } }));   // 터 값 돌 8 모자람 · 집터 바닥에 돌 30
  r.lotDrop = kl1 === '짐이 무거워 걸음이 절반입니다(짐 203 kg · 가벼울 때 25 kg) — 가장 무거운 것: 돌 36개(144 kg). 무거운 돌 36개는 집터에 내려놓고 가십시오 — 집터에 둔 짐은 사라지지 않습니다. 가방(I 키)에서 돌 줄을 바닥 칸으로 끌어 놓으면 됩니다(Shift = 10개씩).'
    && kl2 === '짐이 무거워 걸음이 절반입니다(짐 271 kg · 가벼울 때 25 kg) — 가장 무거운 것: 돌 41개(164 kg). 무거운 돌 41개 · 나무 6개는 집터에 내려놓고 가십시오 — 집터에 둔 짐은 사라지지 않습니다. 가방(I 키)에서 돌 줄을 바닥 칸으로 끌어 놓으면 됩니다(Shift = 10개씩).'
    && kl3 === '짐이 무거워 걸음이 절반입니다(짐 203 kg · 가벼울 때 25 kg) — 가장 무거운 것: 돌 36개(144 kg). 쓸 만큼만 지고 나머지 돌 36개는 집터나 상자에 내려놓으십시오. 집터를 잡으면 거기 둘 수 있습니다.' && kl4 === kl3   // [T2416] 종전 "버리거나 쓰십시오"
    && kl5 === '집터에 둔 돌 8개를 가져오십시오. 집터의 그 더미 곁에 서면 줍기 단추가 나옵니다.';
  r.lotDropTxt = `${kl1} / ${kl2} / ${kl3} / ${kl4} / ${kl5}`;
  r.cC = !!(c4 && c4.btn === 'claim' && c4.claimStep && c4.txt.indexOf('[C] 키로 선 자리에 터를 잡으십시오.') >= 0 && c5 && /발밑 집터에 막힌 칸이 3개 있습니다 — (\S+ )*\S+으로 한두 걸음 옮기십시오\.$/.test(c5.txt)); r.cCTxt = `${c4 ? c4.txt : ''} / ${c5 ? c5.txt : ''}`;
  return r;
}
// ⑪′ [T2195] 집터 미리보기 조건(제품 `lotPreviewWant` · 32-m-render) — 터 걸음이거나 가방에 터 값이 다 있을 때만 · 내 땅이 서면 끝
function lotWant(src) {
  const X = { Math, Object, uiCfg: { firstLot: { cost: { wood: 12, stone: 8 } } }, myPlayerId: 'me', conns: new Map([['z', { claims: new Map() }]]), onbNextLast: null, inventory: {} };
  vm.createContext(X); vm.runInContext(src.slice(src.indexOf('  let lotPreview = null'), src.indexOf('  function lotPreviewOnMsg')), X);
  const W = (st) => { Object.assign(X, st); return vm.runInContext('lotPreviewWant()', X); };
  const r = {};
  r.idle = W({ onbNextLast: { stage: 'enter', claimStep: false }, inventory: { wood: 3 } }) === false;
  r.step = W({ onbNextLast: { stage: 'tool', claimStep: true }, inventory: {} }) === true;
  r.bag = W({ onbNextLast: { stage: 'rest', claimStep: false }, inventory: { wood: 12, stone: 8 } }) === true;
  X.conns.get('z').claims.set('c1', { ownerPid: 'me', kind: 'personal', state: 'active' });
  r.mine = W({ onbNextLast: { stage: 'claim', claimStep: true }, inventory: { wood: 12, stone: 8 } }) === false;
  return r;
}
const LOB = rd('public/client/70-lobby.js');
console.log('\n① ~ ⑥ 「지금 할 일」 몸이 급한 걸음(제품 `onbNextPlan` · `onbBodyPlan` · `onbWaterNear` · `onbBodyNeed` · `onbBoardFood` · `onbLandNoticePick`)');
const R = run(LOB);
ok(R.drink, '★① 목마름 2단계 → 맨 위 "물 마시기" · 쪽 · 걸음이 본 칸 가장 가까운 민물과 맞음', R.drinkTxt);
ok(R.seaNull && R.sea, '★② 바다만 보이면 가리키지 않음 · "물가를 찾으십시오." (나루터 도착 아니면 꼬리 없음)', R.seaTxt);
ok(R.reachW, '★②′ [T2262] 본 물이 없으면 서버 답(걸어서 닿는 마실 물 · 쪽 · 돌아 · 걸음) · 없다고 오면 종전 "물가를 찾으십시오" · 본 물이 있으면 안 물음', R.reachWTxt);
ok(R.dock, '② 나루터로 온 손님이면 "— 나루터는 물가에 있습니다" 꼬리');
ok(R.adj, '★③ 물 바로 옆(서버 E 와 같은 네 칸)이면 E 글');
ok(R.fog && R.fogSeen, '③ 안 가 본 칸의 물은 가리키지 않음 · 가 본 칸이면 가리킴');
ok(R.stream && R.well, '③ 개울 · 우물도 마실 물', R.wellTxt);
ok(R.nearDir, '★③′ 물이 바로 앞(열 걸음 안)이어도 쪽 + 걸음을 말함(T2167 · 밤 광산4)', R.nearTxt);
ok(R.bag, '★④ 배고픔 2단계 → 가방의 먹을 것 이름(해 없는 것 · 배가 더 차는 것 먼저)', R.bagTxt);
ok(R.herbNo, '④ 하나 먹어 허기가 +0 인 것(약초 · 서버 알림 반올림)은 먹을 것으로 안 셈(T2163 판 농촌22)');
ok(R.bush, '★④ 가방이 비면 본 덤불 — 가까운 남의 땅 덤불보다 땅 밖 덤불', R.bushTxt);
ok(R.landOnly, '④ 덤불이 다 남의 땅 안이고 게시판 먹을 것이 없으면 땅 밖으로 걸으라(게시판 줄 없음)');
ok(R.board && R.boardNo && R.boardYes, '④ 게시판 줄은 받은 판에 갚을 것이 먹을 것인 부탁이 남았을 때만');
ok(R.same, '★⑤ 몸이 멀쩡하면(단계 0 · 1) 칸 차례 · 글자가 종전과 같음(배고픔 1단계는 빈 가방 — T2383)', R.sameTxt);
ok(R.drain && R.moodle, '⑤ 무들 칸에서 밀린 축도 깎는 중이면 선다 · 무들 단계 그대로 읽음');
ok(R.both, '⑤ 둘 다 서면 단계 높은 것 · 같으면 목마름');
ok(R.once, '★⑥ 덧 — 남의 땅 알림은 마을마다 게임 하루 한 번(다른 마을 · 다음 날은 다시)');
ok(R.coldFire, '★⑦ [T2173] 추위 2단계 → 본 칸의 타는 모닥불 쪽 + 걸음', R.coldFireTxt);
ok(R.coldDead, '⑦ 꺼진 모닥불(불 창 칸 lit false)은 타는 불로 안 침');
ok(R.coldShelter, '★⑦ 타는 불이 없으면 쉼터 안(문 앞에서 집채 가운데 세 칸 위)', R.coldShelterTxt);
ok(R.coldStay, '⑦ 이미 쉼터 지붕 아래면 머무르라(목표 없음)');
ok(R.coldFireStep, '★⑦ 불도 쉼터도 없으면 불 걸음(T2138) 머리에 "몸이 춥습니다."', R.coldFireStepTxt);
ok(R.coldNone, '⑦ 불 걸음도 없으면 "불 곁이나 지붕 아래로" 한 줄');
ok(R.wakeFire, '★⑦′ [T2257] 깬 꼴(추위 3) + 곁에 타는 모닥불 → 불 곁으로');
ok(R.wakeShelter, '★⑦′ [T2257] 깬 꼴 + 불 모름 + 상태 쉼터 칸 빔 → 본 칸 쉼터 집채 가운데(쉼터 선언 없는 움집은 안 침)', R.wakeShelterTxt);
ok(R.wakeChain, '⑦′ [T2257] 깬 꼴 + 불 · 쉼터 둘 다 없음 → 불 걸음(종전)', R.wakeChainTxt);
ok(R.wakeNear, '⑦′ [T2257] 상태 쉼터 · 본 칸 쉼터 가운데 가까운 것');
ok(R.coldOrder, '★⑦ 겹침 — 단계 높은 것 · 같으면 목마름 → 추위 → 배고픔');
ok(R.coldMoodle, '⑦ 추위 무들 단계 그대로 · 무들 칸에서 밀려도 깎는 중이면 3');
ok(R.restFood, '★⑧ 배고픔 1단계 · 가방에 먹을 것 없음 → 덤불 쪽 + 걸음(목표 = 덤불 · 게시판 글 없음)', R.restFoodTxt);
ok(R.restHerb, '⑧ 약초(허기 +0)만 있으면 먹을 것 없음으로 침');
const OLD = (() => { try { return require('child_process').execSync('git show 24d67b921:public/client/70-lobby.js', { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (e) { return null; } })();
if (OLD) {
  const Q = cmp(LOB, OLD);
  ok(Q.same, '★⑧′ 몸 멀쩡 · 가방에 먹을 것 있음 = 고치기 전(T2167 끝)과 칸 바이트 같음(여러 칸)', Q.sameTxt);
  ok(Q.toolWhere, '★⑨ 도구 칸 "자갈 0개"에 어디서 한 줄 + 목표 = 본 바위', Q.toolTxt);
  ok(Q.toolHint, '⑨ 그 도구 문에 이미 "어디서"(hint)가 있으면 같은 말을 두 번 안 하고 목표(본 바위)와 누를 키만 닮(T2188)');
} else console.log('  · ⑧′ ⑨ 옛 글자(24d67b921)를 못 읽어 건너뜀(얕은 받음)');
console.log('\n⑩ [T2188] 부탁 칸이 얻는 걸음을 바로 건다(제품 `onbQuestPlan` · `onbQuestPick` · `onbToolPlan` · `onbBareWhere`)');
const QZ = quest(LOB);
ok(QZ.wood, '★⑩ 나무 부탁 + 빈 가방 → 막혀 보기 전에 돌도끼 사다리(재료 "어디서" + 본 바위 목표)가 바로', QZ.woodTxt);
ok(QZ.woodTree, '⑩ 도끼를 들었으면 본 나무 쪽 + [E]', QZ.woodTreeTxt);
ok(QZ.herb, '★⑩ 약초 부탁 → 약초 쪽 + 걸음 + [E]', QZ.herbTxt);
ok(QZ.ore, '★⑩ 광석만 남으면 곡괭이 도구 사다리 첫 걸음(T2353 · 광맥 쪽은 안 말함)', QZ.oreTxt);
ok(QZ.oreHave, '★⑩ 곡괭이를 가졌으면 사실 한 줄(광맥 쪽은 안 말함)', QZ.oreHaveTxt);
ok(QZ.order, '★⑩ 여럿이면 빈손에서 가까운 것 먼저(맨손 약초 < 도구 나무 · 같은 갈래면 갚는 수 큰 것 · 광석은 갚음이 커도 뒤)', QZ.orderTxt);
ok(QZ.here, '⑩ 서 있는 마을 판이 먼저(인사한 마을 부탁보다)');
ok(QZ.far, '⑩ 내는 마을이 300걸음 넘게 멀면 "다 모으면" 줄은 다 모은 뒤에만 · 다 모으면 그 마을로', QZ.farTxt);
ok(QZ.fiberWhere, '★⑩ 도구 문 hint 가 자갈만 말할 때 풀이 모자라면 "풀은 덤불 곁에서 [E]" + 덤불 목표(T2188 판 돌괭이 칸 210 ~ 316초)', QZ.fiberTxt);
ok(QZ.softKeep, '★⑩ 바위 곁 맨손 줍기가 남긴 돌괭이 말(거절 아님)보다 부탁 걸음이 앞(T2188 판 — 자갈을 돌괭이에 써 버림)');
ok(QZ.done, '⑩ 다 모았고 그 마을 안이면 [Shift N] 내기(목표 없음)');
console.log('\n⑪ [T2195] 「사유지 터 잡기」 — 모자란 터 값만 사다리 · 다 모이면 빈터에서 [C] · 집터 미리보기는 터 걸음일 때만(제품 `onbClaimFetch` · `onbJoinPlan` · `lotPreviewWant`)');
ok(QZ.cWood, '★⑪ 나무 0 · 돌 5 → 머리 "터를 잡으려면 나무 12개와 돌 8개 … 지금 나무 0개와 돌 5개" + 돌도끼 사다리 · 자갈 바위 쪽', QZ.cWoodTxt);
ok(QZ.cStone, '★⑪ 나무 12 · 돌 5 · 돌괭이 듦 → 본 바위 쪽 + [E] + "다 모이면 빈터에서 [C]"', QZ.cStoneTxt);
ok(QZ.cOver, '[T2236] ③ 터 값 사다리 — 다른 재료가 몫을 넘겼으면(돌 41 · 몫 8) "돌은 8개면 됩니다(지금 41개) — 더 캐면 걸음이 느려집니다" · 안 넘으면 없음', QZ.cOverTxt);
ok(QZ.cFull, '★⑪′ [T2229 덧] 터 값 사다리 — 짐이 이미 한도를 넘었으면 끝에 "짐이 이미 n kg 로 가득합니다(… 남는 자리 0 kg) — 돌 3개(12 kg)를 더 들면…" · 한도 밑이면 없음', QZ.cFullTxt);
ok(QZ.cGo, '⑪ 다 있고 빈터 밖 → 빈터 쪽(터 걸음 꼬리표)', QZ.cGoTxt);
ok(QZ.cAway, '★⑪ 막힌 칸이 한쪽에 몰렸으면 그 반대쪽 낱말로 "…으로 한두 걸음"(T2195 판 임업2 315초)', QZ.cAwayTxt);
ok(QZ.cC, '★⑪ 다 있고 빈터 안 → [C] 단추 · 발밑 막힌 칸 3(고르게) → 마을 가운데 반대쪽으로 "한두 걸음 옮기십시오" 한 줄', QZ.cCTxt);
const LW = lotWant(rd('public/client/32-m-render.js'));
console.log('\n⑫ [T2202] 「내 집 짓기」 — 곡괭이 → 터파기 → 단계마다 모자란 것 → 올리기 → 다 지음(제품 `onbHomePlan`) · 덧 짐 한 줄(`onbCarryLine`)');
ok(QZ.hPick, '★⑫ 곡괭이 없음 · 빈손 → 머리 "간이 움집은 수혈 굴착(터파기)부터 … 곡괭이에 나무 3개와 돌 5개" + 나무 사다리(돌도끼)', QZ.hPickTxt);
ok(QZ.hCraft, '⑫ 곡괭이 재료 다 있음 → 제작 창 [K]', QZ.hCraftTxt);
ok(QZ.hDig, '★⑫ 곡괭이 있음 — 집터 밖이면 집터 쪽 · 안이면 단추 + 건축 판 [Shift B] 간이 움집 터파기', QZ.hDigTxt);
ok(QZ.hAxe, '★⑫ 터를 판 뒤 ② 기둥 · 도끼 없음 → 단계 머리 + 도끼 재료', QZ.hAxeTxt);
ok(QZ.hPillar, '⑫ 도끼 · 나무 6 → 기둥 만들기 2번 [K]', QZ.hPillarTxt);
ok(QZ.hRaise, '★⑫ 단계 재료 다 있음 — 곁이면 움집 올리기 단추 · 멀면 움집터 쪽', QZ.hRaiseTxt);
ok(QZ.hFiber, '⑫ ④ 이엉 — 풀 12 · 덤불 쪽 + [E]', QZ.hFiberTxt);
ok(QZ.hDone, '★⑫ 다 지음 → 집이 주는 것 한 줄(화덕 · 다음 걸음 지어내지 않음)', QZ.hDoneTxt);
ok(QZ.hintWalk, '★⑫ 도구 칸 hint 재료(자갈)인데 바위가 안 보이면 "조금 걸어 보십시오"(T2202 앞 판 어촌1 돌괭이 칸 1,400초)', QZ.hintWalkTxt);
ok(QZ.hReed, '★⑭ [T2212] 이엉 풀이 모자람 · 갈대 물가(96 px)가 덤불(288 px)보다 가까움 → 칸이 갈대 물가 선 자리 + "물가에 서서 [E] 키로 갈대를 베십시오(한 번에 풀 1개)"', QZ.hReedTxt);
ok(QZ.hReedDry, '★⑭ 그 자리에서 서버 "갈대 군락은(는) 다 훑었습니다"를 받으면 그 칸은 뒤로 — 다음 물가 칸', QZ.hReedDryTxt);
ok(QZ.hReedFar, '⑭ 물가가 덤불보다 멀면 덤불 그대로(가까운 것)');
ok(QZ.wetTree, '★⑫ 물가 나무(E 자리 네 칸 물이 나무보다 가까움 — T2208 서버와 같은 셈)는 뒤로 · 나무 너머 물은 안 밀림(T2202 뒤 판 임업2 갈대 101번 · 1,270초)', QZ.wetTreeTxt);
ok(QZ.carry, '★⑫′ 덧 짐 줄 — 0.85 안 뜸 · 0.6 "버리거나 쓰십시오"(T2224 — 곳간 · 상자 글 뺌) · 터 값 든 터 걸음 "터 값은 한 번에 들고 가야"', QZ.carryTxt);
ok(QZ.half, '★⑫″ [T2224 덧] 걸음 0.5배 밑 — "걸음이 절반입니다 — 가장 무거운 것: ○○ n개(△ kg)"(돌 49 = 196 kg · 나무 24 = 72 kg > 곡식 59 = 41 kg) · 무게 표 없으면 품목 없이 · 0.5 그 자리는 종전 머리 · 곳간 · 상자 글 0', QZ.halfTxt);
ok(QZ.lotDrop, '★⑫‴ [T2229] 켬 + 집터 보임 — 절반 밑이면 "무거운 돌 36개는 집터에 내려놓고"(터 값 몫 돌 5 뺌 · 203 → 59 kg < 62.5) · 문턱 못 내려가면 두 품목(돌 41 · 나무 6) · 끔 · 집터 안 보임 = 종전 · 모자란 터 값 돌이 집터 바닥에 있으면 "집터에 둔 돌 8개를 가져오십시오"', QZ.lotDropTxt);
ok(LW.idle, '★⑪′ 미리보기 — 터 걸음 아니고 터 값도 없으면 안 뜸(T2188: 숲 한복판에서도 늘 뜸)');
ok(LW.step, '⑪′ 미리보기 — 「지금 할 일」이 터 걸음(터 값 모으기부터)이면 뜸');
ok(LW.bag, '⑪′ 미리보기 — 가방에 터 값(나무 12 · 돌 8)이 다 있으면 뜸');
ok(LW.mine, '⑪′ 미리보기 — 내 개인 땅이 서면 안 뜸(종전)');
{
  const a = "    if (water(x, y) && !sea(x, y)) return 'fresh';\n", b = "    if (water(x, y)) return 'fresh';\n";
  const n = LOB.split(a).length - 1, R1 = run(LOB.split(a).join(b));
  ok(n === 1 && !(R1.seaNull && R1.sea), '★미끼 ① 바다도 마실 물로 치면(바꾼 자리 1) 바다를 가리켜 빨강', `바꾼 자리 ${n}`);
}
{
  const a = 'const ONB_BODY_STEP = 2;\n', b = 'const ONB_BODY_STEP = 3;\n';
  const n = LOB.split(a).length - 1, R2 = run(LOB.split(a).join(b));
  ok(n === 1 && !(R2.drink && R2.bag), '★미끼 ② 깎임 단계(3)에서만 올리면(바꾼 자리 1) 2단계 손님에게 물 걸음이 없어 빨강', `바꾼 자리 ${n}`);
}
{
  const a = 'if (L) { t.land = L; continue; }', b = 'if (L) t.land = L;';   // [T2331] 고르는 고리가 가까운 것부터 하나씩으로 바뀜 — 땅 밖 거르기 = 이 `continue`
  const n = LOB.split(a).length - 1, R3 = run(LOB.split(a).join(b));
  ok(n === 1 && !R3.bush, '★미끼 ③ 남의 땅 덤불을 앞에 두면(바꾼 자리 1) 가까운 땅 안 덤불을 가리켜 빨강', `바꾼 자리 ${n}`);
}
{
  const a = "    if (w && !w.dir && I.me && w.steps > 0) {", b = "    if (false) {";
  const n = LOB.split(a).length - 1, R4 = run(LOB.split(a).join(b));
  ok(n === 1 && !R4.nearDir, '★미끼 ④ 바로 앞이면 쪽을 빼면(바꾼 자리 1) "바로 앞"뿐이라 빨강(T2167)', `바꾼 자리 ${n}`);
}
{
  const a = '  if (co >= ONB_BODY_STEP && co >= hu) return onbColdPlan(I, K, at);', b = '  if (false) return onbColdPlan(I, K, at);';
  const n = LOB.split(a).length - 1, R5 = run(LOB.split(a).join(b));
  ok(n === 1 && !R5.coldFire, '★미끼 ⑤ 추위를 몸 걸음에서 빼면(바꾼 자리 1) 추운 손님에게 불 쪽이 없어 빨강(T2173)', `바꾼 자리 ${n}`);
}
{
  const a = '    if (f && f.lit === false) continue;\n', b = '';
  const n = LOB.split(a).length - 1, R6 = run(LOB.split(a).join(b));
  ok(n === 1 && !(R6.coldDead && R6.coldFire), '★미끼 ⑥ 꺼진 불도 타는 불로 치면(바꾼 자리 1) 꺼진 불을 가리켜 빨강(T2173)', `바꾼 자리 ${n}`);
}
{
  const a = '  if (SS) cands.push({ x: SS.x, y: SS.y });\n', b = '';
  const n = LOB.split(a).length - 1, R16 = run(LOB.split(a).join(b));
  ok(n === 1 && !R16.wakeShelter, '★미끼 ⑯ 본 칸 쉼터를 후보에서 빼면(바꾼 자리 1) 깬 손님이 곁 쉼터를 두고 도끼부터라 빨강(T2257)', `바꾼 자리 ${n}`);
}
{
  const a = "    if (rw) return { stage: 'drink', item: '물 찾기', body: 'thirst', target: null, where: null, reach: 'water',\n      guide: [`목이 마릅니다. ${rw} 물 바로 옆에 서서 `, K('E'), '를 누르면 마실 수 있습니다.'] };\n", b = '';
  const n = LOB.split(a).length - 1, R17 = run(LOB.split(a).join(b));
  ok(n === 1 && !R17.reachW && R17.sea, '★미끼 ⑰ 서버 물 답 갈래를 걷으면(바꾼 자리 1) 본 물 없는 손님이 종전 "물가를 찾으십시오"라 빨강(T2262)', `바꾼 자리 ${n}`);
}
if (OLD) {
  const a = '  if (Object.keys(bag).some((k) => (bag[k] || 0) >= 1 && eat(k))) return null;\n', b = '';
  const n = LOB.split(a).length - 1, Q7 = cmp(LOB.split(a).join(b), OLD);
  ok(n === 1 && !Q7.same, '★미끼 ⑦ 가방에 먹을 것이 있어도 덤불 줄을 달면(바꾼 자리 1) 바이트가 갈려 빨강(T2173)', `바꾼 자리 ${n} · ${Q7.sameTxt}`);
  const a2 = 's = onbBareWhere(I, miss);', b2 = 's = null;';
  const n2 = LOB.split(a2).length - 1, Q8 = cmp(LOB.split(a2).join(b2), OLD);
  ok(n2 === 1 && !Q8.toolWhere, '★미끼 ⑧ 도구 칸에서 "어디서" 줄을 걷으면(바꾼 자리 1) 빨강(T2173)', `바꾼 자리 ${n2}`);
}
{
  const a = '      if (qp) { p = qp; p.questStep = true; }', b = '';
  const n = LOB.split(a).length - 1, Q9 = quest(LOB.split(a).join(b));
  ok(n === 1 && !Q9.wood && !Q9.herb, '★미끼 ⑨ 부탁 걸음을 칸에 안 걸면(바꾼 자리 1) 종전 "마을 한복판 Shift N" 칸이라 빨강(T2188)', `바꾼 자리 ${n}`);
  const a2 = '  if ((T.bare || {})[k] && (T.bare[k] || []).length) return 1;', b2 = '  if ((T.bare || {})[k] && (T.bare[k] || []).length) return 2;';
  const n2 = LOB.split(a2).length - 1, Q10 = quest(LOB.split(a2).join(b2));
  ok(n2 === 1 && !Q10.order, '★미끼 ⑩ 맨손 부탁을 도구 부탁과 같은 갈래로 치면(바꾼 자리 1) 갚음 큰 나무가 앞서 빨강(T2188)', `바꾼 자리 ${n2} · ${Q10.orderTxt}`);
}
{
  const a = '  const cf = onbClaimFetch(I, K, cost);\n  if (cf) return cf;\n', b = '';
  const n = LOB.split(a).length - 1, Q11 = quest(LOB.split(a).join(b));
  ok(n === 1 && !Q11.cWood && !Q11.cStone, '★미끼 ⑪ 터 칸에 사다리를 안 걸면(바꾼 자리 1) 종전 "빈터로 가라 · 나무 0개" 칸이라 빨강(T2195)', `바꾼 자리 ${n}`);
  const RS = rd('public/client/32-m-render.js'), a2 = '    return lotPreviewTime();\n', b2 = '    return true;\n';
  const n2 = RS.split(a2).length - 1, L12 = lotWant(RS.split(a2).join(b2));
  ok(n2 === 1 && !L12.idle, '★미끼 ⑫ 미리보기 조건을 걷으면(바꾼 자리 1) 터 걸음 밖에서도 떠서 빨강(T2195)', `바꾼 자리 ${n2}`);
}
{
  const a = '    const hp = I.firstLot ? onbHomePlan(I, K, mine) : null;\n    if (hp) return hp;\n', b = '';
  const n = LOB.split(a).length - 1, Q13 = quest(LOB.split(a).join(b));
  ok(n === 1 && !Q13.hPick && !Q13.hRaise && !Q13.hDone, '★미끼 ⑬ 집 칸에 사다리를 안 걸면(바꾼 자리 1) 종전 "건축 판에서 움집 터파기" 칸이라 빨강(T2202)', `바꾼 자리 ${n}`);
}
{
  const a = "    if (it === ONB_REED_ITEM && I.nearReed) {", b = '    if (false) {';
  const n = LOB.split(a).length - 1, Q14 = quest(LOB.split(a).join(b));
  ok(n === 1 && !Q14.hReed && Q14.hReedFar, '★미끼 ⑭ 갈대 물가를 출처로 안 견주면(바꾼 자리 1) 이엉 풀 칸이 먼 덤불만 가리켜 빨강(T2212)', `바꾼 자리 ${n}`);
}
// ⑮ [T2236] 연장을 든 채 E — 맨손 줍기 칸(바위 곁 자갈)에 "들고 누르면 바위를 캐 돌 · [0] 키로 손을 비우고" · 연장으로 여러 개 캔 알림 한 줄 · 넘치면 "더 캐면 느려집니다"
function held(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: fakeDom(), innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 } };
  vm.createContext(X); vm.runInContext(src, X); vm.runInContext(VVJ, X); X.CL_BUILDING_SIZE = CELL; X.isTerrainBlockedAtAbs = () => false;
  const px = (dx, dy) => ({ x: (CX + dx + 0.5) * CELL, y: (CY + dy + 0.5) * CELL }), me = px(0, 0);
  const res = [{ type: 'rock', x: px(1, 0).x, y: px(1, 0).y }, { type: 'berry_bush', x: px(-9, 0).x, y: px(-9, 0).y }];
  X.__c = { meta: { worldOffsetX: 0, worldOffsetY: 0 }, simVillages: [], buildings: new Map(), resources: new Map(res.map((q, i) => [i + 1, Object.assign({ hp: 5, r: 10 }, q)])) }; X.myAbsPredicted = { x: me.x, y: me.y };
  const nr = (types) => { X.__ty = types; return vm.runInContext('onbNearRes(__c, __ty)', X); };
  const ko = (k) => ({ stone: '돌', wood: '나무', rock: '바위', tree: '나무', pebble: '자갈', twig: '잔가지', fiber: '풀', berry_bush: '덤불', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이' }[k] || k);
  const T = { bare: BARE, verbs: { fell: { ok: ['crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['crude_pick'], make: 'crude_pick', act: '돌을 캘', hint: '자갈은 바위 곁에서 맨손으로 주울 수 있습니다.' } }, via: { stone: { verb: 'quarry', res: 'rock' }, wood: { verb: 'fell', res: 'tree' } } };
  const R = { crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } };
  const tools = [{ id: 't1', type: 'crude_pick', d: 5 }, { id: 't2', type: 'crude_axe', d: 5 }];
  const I = (extra) => Object.assign({ me: { x: me.x, y: me.y }, itemKo: ko, toolCfg: T, recipes: R, need: { verb: 'fell' }, bag: { twig: 2, fiber: 2 }, tools, held: null, nearRes: nr, weights: { stone: 4, wood: 3, pebble: 0.5 } }, extra || {});
  const TP = (x) => { X.__I = I(x); const q = vm.runInContext('onbToolPlan(__I)', X); return q ? q.guide.map((g) => (g && g.k ? `[${g.k}]` : g)).join('') : ''; };
  const line = (I2, p, got) => { X.__I = I2; X.__p = p; X.__g = got; return vm.runInContext('onbMinedLine(__I, __p, __g)', X); };
  const want = '자갈은 바위 곁에서 맨손으로 줍습니다. 먼저 [0] 키로 손을 비우십시오. 손에 조잡한 돌괭이를 든 채 [E]를 누르면 바위를 캐 돌이 들어옵니다(한 개 4 kg).';
  const gPick = TP({ held: 't1', tools: [tools[0]] }), gBare = TP({ held: null, tools: [tools[0]] }), gAxe = TP({ held: 't2', tools: [tools[1]], need: { verb: 'quarry' } });
  const m1 = line(I({ carry: { kg: 80, cap: 25 } }), null, { stone: 6 });
  const m2 = line(I({ bag: { stone: 8 }, carry: { kg: 30, cap: 25 } }), { use: { stone: 5 } }, { stone: 6 });
  const m3 = line(I({ carry: { kg: 10, cap: 25 } }), null, { stone: 1 });
  const m4 = line(I({ carry: { kg: 10, cap: 25 } }), null, { wood: 3 });
  // 알림 문(인벤 스냅샷 → 묶음 → 한 줄) — E 를 누르는 동안 · 손에 든 도구가 캐는 재료만
  const N = [];
  Object.assign(X, { showNotice: (t) => N.push(t), equipped: 't1', toolItems: tools, setTimeout: (f) => { X.__f = f; return 1; }, clearTimeout: () => {} });
  X.uiCfg = { nextTool: T }; X.window.__eRepeat = 1;
  vm.runInContext("onbNextInputs = () => ({ itemKo: (k) => ({ stone: '돌', food: '곡식' }[k] || k), weights: { stone: 4 }, bag: { stone: 7 }, carry: { kg: 40, cap: 25 } }); onbNextPlan = () => null;", X);
  X.__a = { stone: 1 }; X.__b = { stone: 4, food: 59 }; vm.runInContext('onbMinedNote(__a, __b)', X);
  X.__a = { stone: 4 }; X.__b = { stone: 7, food: 59 }; vm.runInContext('onbMinedNote(__a, __b)', X);
  if (X.__f) X.__f();
  X.window.__eRepeat = null; X.__a = { stone: 7 }; X.__b = { stone: 9 }; vm.runInContext('onbMinedNote(__a, __b)', X); if (X.__f) X.__f();
  // [T2236 · T2229 고침] 내 집터가 "보인다" = 둘레 480 px 안 — 4,600 px 밖이면 거짓(내려놓기 줄 없음) · 바닥 짐 수는 그대로
  X.myPlayerId = 'me'; X.myAbsPredicted = { x: me.x, y: me.y };
  const lotC = (dx) => ({ meta: { worldOffsetX: 0, worldOffsetY: 0 }, claims: new Map([[1, { ownerPid: 'me', kind: 'personal', x: me.x + dx, y: me.y, w: 96, h: 96 }]]), groundItems: new Map([[9, { item: 'stone', count: 30, x: me.x + dx + 10, y: me.y + 10 }]]) });
  X.__lc = lotC(100); const lfNear = JSON.stringify(vm.runInContext('(({ seen, items }) => ({ seen, items }))(onbMyLotFloor(__lc))', X));
  X.__lc = lotC(4600); const lfFar = JSON.stringify(vm.runInContext('(({ seen, items }) => ({ seen, items }))(onbMyLotFloor(__lc))', X));
  return { lfNear, lfFar, gPick, gBare, gAxe, m1, m2, m3, m4, N, want };
}
{
  const H = held(LOB);
  ok(H.gPick.indexOf(H.want) >= 0, '[T2236] ① 돌괭이를 든 채 자갈 칸(바위 곁) — "들고 누르면 바위를 캐 돌 · [0] 키로 손을 비우고"', H.gPick.slice(-120));
  ok(H.gBare.indexOf('손에 ') < 0 && H.gAxe.indexOf('손에 ') < 0, '[T2236] ① 맨손 · 바위를 못 캐는 도끼(곁에 나무 없음) — 그 줄 없음(종전)', `${H.gBare.indexOf('손에 ')} · ${H.gAxe.indexOf('손에 ')}`);
  ok(H.m1 === '돌 6개를 캤습니다(짐 +24 kg). 지금 걸음에는 돌이 들지 않습니다 — 더 캐면 걸음이 느려집니다.', '[T2236] ② 알림 — 걸음에 안 드는 돌 6 · 짐이 한도 넘음', H.m1);
  ok(H.m2 === '돌 6개를 캤습니다(짐 +24 kg). 이 걸음에는 돌 5개면 됩니다 — 더 캐면 걸음이 느려집니다.', '[T2236] ② 알림 — 걸음 몫(돌 5)을 넘김', H.m2);
  ok(H.m3 === '' && H.m4 === '나무 3개를 캤습니다(짐 +9 kg).', '[T2236] ② 한 개는 말 없음(종전) · 넘침 없으면 머리만', `${JSON.stringify(H.m3)} · ${H.m4}`);
  ok(H.N.length === 1 && H.N[0] === '돌 6개를 캤습니다(짐 +24 kg). 지금 걸음에는 돌이 들지 않습니다 — 더 캐면 걸음이 느려집니다.', '[T2236] ② 인벤 스냅샷 둘(돌 +3 · +3 · 곡식 삯 59 는 안 셈) → 한 줄 · E 를 뗀 뒤 늘어난 것은 안 셈', JSON.stringify(H.N));
  ok(H.lfNear === '{"seen":true,"items":{"stone":30}}' && H.lfFar === '{"seen":false,"items":{"stone":30}}', '[T2236 · T2229 고침] 내 집터 "보임" = 둘레 480 px 안(100 px 참 · 4,600 px 거짓) · 바닥 짐 수는 둘 다', `${H.lfNear} · ${H.lfFar}`);
  const a = "    if (!prev || !next || typeof equipped === 'undefined' || !equipped || !window.__eRepeat) return;", b = "    if (!prev || !next || typeof equipped === 'undefined' || !equipped) return;";
  const n = LOB.split(a).length - 1, H2 = held(LOB.split(a).join(b));
  ok(n === 1 && H2.N.length !== 1, '★미끼 ⑮ E 를 누르는 동안만 세는 조건을 걷으면(바꾼 자리 1) 뗀 뒤 몫도 세어 빨강(T2236)', `바꾼 자리 ${n} · 알림 ${H2.N.length}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
