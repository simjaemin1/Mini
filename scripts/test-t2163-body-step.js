#!/usr/bin/env node
// @regress   ← 통합 러너가 이 표를 보고 자기 목록을 만든다(scripts/run-regress.sh · 표 없으면 안 돈다)
// @bait 4   ← [T2163] 미끼 셋(바다도 마실 물로 · 깎임 단계에서만 · 남의 땅 덤불을 앞으로) + [T2167] 하나(바로 앞이면 쪽 뺌) — 미끼 판정 줄 4개 · 바꾼 자리 1 · 1 · 1 · 1
// === scripts/test-t2163-body-step.js — T2163 「지금 할 일」 칸이 몸이 급하면(목마름 · 배고픔 2단계) 맨 위에 물 · 먹을 것 걸음을 올린다 ===
//
// ★재는 것 — 제품 파일 원문(`public/client/70-lobby.js` 통째)과 방위말 정본(`public/dir-word.js`)을 vm 에 올리고 제품 함수를 그대로 부른다.
//   ① 목마름 2단계 → 물 걸음 · 쪽 · 걸음이 실제 자리와 맞음(본 칸의 가장 가까운 민물 · `onbWaterNear`)
//   ② 바다만 보이면 가리키지 않음("물가를 찾으십시오" · 나루터 도착이면 꼬리 · 아니면 꼬리 없음)
//   ③ 물 바로 옆(서버 E 와 같은 네 칸)이면 E 글 · 안 가 본 물은 안 가리킴 · 개울 · 우물도 마실 물
//   ④ 배고픔 2단계 → 가방의 먹을 것(서버 표 `foodEffects` 허기 — 하나 먹어 +1 이상) 이름 · 가방이 비면 본 덤불(남의 땅 밖 것 먼저) · 게시판 줄은 갚을 것이 먹을 것일 때만
//   ⑤ 몸이 멀쩡하면(단계 0 · 1) 칸 차례 · 글자가 종전과 한 글자도 안 다름(여러 단계 칸) · 무들에서 밀린 축도 깎는 중이면 선다
//   ⑥ 덧 — 칸 없는 손님의 남의 땅 알림: 마을마다 게임 하루 한 번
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
    anchor: (vid) => (vid === 1 ? { x: px(0, -5).x, y: px(0, -5).y, name: '농촌22' } : null), itemKo: (k) => ({ berry: '열매', berry_bush: '덤불', meat_raw: '날고기', food_cooked: '익힌 음식', rock: '바위' }[k] || k),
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
    r.nearDir = !!(pn.where && pn.where.dir === '남쪽' && pn.where.steps === 6) && r.nearTxt.indexOf('개울이 바로 앞, 남쪽으로 6걸음입니다.') >= 0; }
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
  const p7 = plan(base({ bodyNeed: { thirst: 0, hunger: 2 }, bag: {}, nearRes: nr5, boardFood: () => 'food_cooked' }));
  r.board = p7.guide.join('').indexOf('마을 게시판의 부탁을 채우면 먹을 것을 받습니다') >= 0;
  vm.runInContext("boardPaneData = { rows: [ { item: 'wood', rewItem: 'stone', remain: 3 }, { item: 'twig', rewItem: 'berry', remain: 0 } ] }; foodEffects = " + JSON.stringify(FX), C);
  r.boardNo = vm.runInContext('onbBoardFood()', C) === null;
  vm.runInContext("boardPaneData.rows.push({ item: 'stone', rewItem: 'food_cooked', remain: 2 })", C);
  r.boardYes = vm.runInContext('onbBoardFood()', C) === 'food_cooked';
  // ⑤ 몸이 멀쩡하면 종전 그대로 — 여러 칸(빈 판 쉬어 가기 · 마을로 들어가기 · 촌장 기다리기 · 의뢰)
  const states = [
    base({}), base({ nearVid: null, greet: null }), base({ greet: null }),
    base({ greet: { vid: 1, quest: { item: 'wood', remain: 3 }, lines: ['', '', '나무를 구해 오게'] } }),
  ];
  let same = 0;
  for (const S of states) {
    const a = plan(S);
    for (const bn of [{ thirst: 0, hunger: 0 }, { thirst: 1, hunger: 1 }]) { if (JSON.stringify(plan(Object.assign({}, S, { bodyNeed: bn, water: () => w1, bag: { food_cooked: 1 } }))) === JSON.stringify(a)) same++; }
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
  return r;
}
const LOB = rd('public/client/70-lobby.js');
console.log('\n① ~ ⑥ 「지금 할 일」 몸이 급한 걸음(제품 `onbNextPlan` · `onbBodyPlan` · `onbWaterNear` · `onbBodyNeed` · `onbBoardFood` · `onbLandNoticePick`)');
const R = run(LOB);
ok(R.drink, '★① 목마름 2단계 → 맨 위 "물 마시기" · 쪽 · 걸음이 본 칸 가장 가까운 민물과 맞음', R.drinkTxt);
ok(R.seaNull && R.sea, '★② 바다만 보이면 가리키지 않음 · "물가를 찾으십시오." (나루터 도착 아니면 꼬리 없음)', R.seaTxt);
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
ok(R.same, '★⑤ 몸이 멀쩡하면(단계 0 · 1) 칸 차례 · 글자가 종전과 같음', R.sameTxt);
ok(R.drain && R.moodle, '⑤ 무들 칸에서 밀린 축도 깎는 중이면 선다 · 무들 단계 그대로 읽음');
ok(R.both, '⑤ 둘 다 서면 단계 높은 것 · 같으면 목마름');
ok(R.once, '★⑥ 덧 — 남의 땅 알림은 마을마다 게임 하루 한 번(다른 마을 · 다음 날은 다시)');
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
  const a = '  const out = cand.filter((t) => !t.land);\n', b = '  const out = cand.slice();\n';
  const n = LOB.split(a).length - 1, R3 = run(LOB.split(a).join(b));
  ok(n === 1 && !R3.bush, '★미끼 ③ 남의 땅 덤불을 앞에 두면(바꾼 자리 1) 가까운 땅 안 덤불을 가리켜 빨강', `바꾼 자리 ${n}`);
}
{
  const a = "    if (w && !w.dir && I.me && w.steps > 0) {", b = "    if (false) {";
  const n = LOB.split(a).length - 1, R4 = run(LOB.split(a).join(b));
  ok(n === 1 && !R4.nearDir, '★미끼 ④ 바로 앞이면 쪽을 빼면(바꾼 자리 1) "바로 앞"뿐이라 빨강(T2167)', `바꾼 자리 ${n}`);
}
console.log(`\n결과: ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
