#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2346-reach-ladder.js — 낚시 길은 "걸어서 닿는 먹을 것"으로 가른다 · 구운 피라미는 모아 먹고 더 굽지 않는다 (T2346) ===
// ★왜 [지시 T2346 · T2343 손님 판] 켠 가을 어촌1 · 광산4 는 물 건너 버섯밭이 보인다는 것만으로 낚시 사다리가 안 서 17분 "조금 걸어 보십시오" · 허기 0(29 ~ 30분).
//   그리고 구운 피라미(하나 약 +0.4)는 굽기 칸이 끝없이 굽게 하는데 먹기 칸은 반올림 1 미만이라 먹으라고 한 적이 없다(끝 가방 23 ~ 45개).
// 클라 칸(vm · 제품 글자 그대로 `onbNextPlan` · `onbNearRes` · `onbFoodCutNote`):
//   ① 건너편 · 마을 땅 것만 보임 + 서버 답 "없음" → 낚시 사다리 · 곧게 닿는 것이 보임 → 그 자리 · 서버 답 "있음" → 그 길 · 답 앞 → 종전 글
//   ② 안 뒤집힘 — 손님이 걷는 동안 버섯밭이 보였다 · 건너편이었다 · 안 보였다 해도(실제 `onbNearRes` + 물 칸) 한 번 낚시 길에 서면 그대로 · 처음 보는 닿는 먹을 것은 그쪽
//      · 배고픔이 풀리면 기억을 비움
//   ③ 구운 피라미가 모이면(허기 합 반올림 1 이상) "구운 피라미 n개를 드십시오" · 못 미치면 말 안 함 · 시든 것은 안 셈 · 하나로 배가 차는 것이 있으면 그것 먼저
//   ④ 날 피라미는 굽게 하지 않고 더 낚으라고(집 있는 손님 칸도) · 붕어가 함께 있으면 붕어를 굽는다 · 피라미뿐이라 이미 걸어 둔 굽기는 받게 한다
//   ⑤ 음식 표는 서버 정본에서(구운 어종 · 무게로 셈한 허기) — 피라미만이 아니라 거름에 걸리는 종 모두
// 미끼: ㉠ 사다리 문에 "보이는 것이 없을 때만"을 되살림 → ① · ㉡ 건너편 기억을 뺌 → ② · ㉢ 모인 것 먹기를 뺌 → ③ · ㉣ 사다리 굽기 거름을 뺌 → ④ · ㉤ 집 칸 굽기 거름을 뺌 → ④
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
  const ko = Object.assign({ berry: '열매', mushroom: '버섯', mushroom_patch: '버섯밭', berry_bush: '덤불', twig: '잔가지', fiber: '풀', crude_rod: '막대 낚싯대', ore_gold: '금 광석', minnow: '피라미', crucian: '붕어' }, KO);
  const BARE = { mushroom: ['mushroom_patch'], berry: ['berry_bush'], twig: ['berry_bush'], fiber: ['berry_bush'] };
  const rod = [{ id: 'r1', type: 'crude_rod', d: 25 }];
  const RH = (a) => (k, it) => (a[k] === undefined ? (k === 'ores' ? { ok: false, item: it, list: {} } : null) : a[k]);
  const NO = { food: { ok: false } };
  const base = (extra) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', ''], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null,
    itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX, toolCfg: { bare: BARE }, bodyNeed: { thirst: 0, hunger: 2, cold: 0 }, bag: {},
    nearRes: () => null, boardFood: () => null, recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } }, cookRecipes: CR, tools: rod, held: 'r1', fishWater: () => ({ adj: true }), winterOff: true, reach: RH(NO) }, extra || {});
  const run = (code, I) => { Cx.__I = I; const o = vm.runInContext(code, Cx); return o == null ? null : o; };
  const plan = (I) => { const p = run('onbNextPlan(__I)', I); if (!p) return { t: '(칸 없음)' };
    return { p, fish: !!p.fishLadder, item: p.item, stage: p.stage, food: p.food, n: p.foodN, tgt: p.target, btn: p.btn || null, reach: p.reach || null, t: (p.guide || []).map((x) => (x && x.k ? `[${x.k}]` : x)).join('') }; };
  const patch = (o) => () => Object.assign({ type: 'mushroom_patch', x: me.x + 6 * CELL, y: me.y, d: 6 * CELL }, o);
  const r = {};
  // ①
  r.cut = plan(base({ nearRes: patch({ cut: true }) }));
  r.land = plan(base({ nearRes: patch({ land: { x: me.x, y: me.y + 900 } }) }));
  r.none = plan(base());
  r.near = plan(base({ nearRes: patch({}) }));
  r.srv = plan(base({ nearRes: patch({ cut: true }), reach: RH({ food: { ok: true, res: 'berry_bush', dir: '북쪽', steps: 20, x: me.x, y: me.y } }) }));
  r.wait = plan(base({ nearRes: patch({ cut: true }), reach: RH({}) }));
  r.quest1 = plan(base({ nearRes: patch({ cut: true }), bodyNeed: { thirst: 0, hunger: 1, cold: 0 } }));
  // ② 물 한 줄(세로) 건너 버섯밭 — 다리 틈(y = 106 칸)으로만 곧은 줄이 트인다. 손님이 물가를 위아래로 오간다
  { const P1 = { id: 'a', type: 'mushroom_patch', hp: 3, x: 110.5 * CELL, y: 106.5 * CELL, r: 8 }, P2 = { id: 'b', type: 'mushroom_patch', hp: 3, x: 96.5 * CELL, y: 103.5 * CELL, r: 8 };
    const river = (x, y) => Math.floor(x / CELL) === 104 && Math.floor(y / CELL) !== 106;
    Cx.isTerrainBlockedAtAbs = river; Cx.isWaterAtAbs = river;
    const conn = Cx.__c = { resources: new Map([['a', P1]]), meta: { worldOffsetX: 0, worldOffsetY: 0 } };
    const tick = (tx, ty, extra, vis) => { const m = { x: (tx + 0.5) * CELL, y: (ty + 0.5) * CELL }; Cx.myAbsPredicted = m; conn.resources = new Map(vis || [['a', P1]]);
      const near = vm.runInContext('(t, o) => onbNearRes(__c, t, o)', Cx);
      let cut = null; try { cut = vm.runInContext('onbFoodCut.size ? onbFoodCut : null', Cx); } catch (e) {}
      const I = base(Object.assign({ me: m, nearRes: near, foodCut: cut }, extra || {})), q = plan(I);
      try { Cx.__p = q.p || null; Cx.__I = I; vm.runInContext('onbFoodCutNote(__p, __I)', Cx); } catch (e) {}
      return q; };
    r.path = [];
    for (let k = 0; k < 24; k++) { const y = 100 + (k % 12 <= 6 ? k % 12 : 12 - k % 12); r.path.push(tick(102, y, null, k % 5 === 4 ? [] : undefined)); }   // 위아래로 두 번 · 다섯 틱에 한 번은 안 보임
    r.raw = []; for (let y = 100; y <= 106; y++) { Cx.myAbsPredicted = { x: 102.5 * CELL, y: (y + 0.5) * CELL }; conn.resources = new Map([['a', P1]]); const q = vm.runInContext("onbNearRes(__c, ['mushroom_patch'])", Cx); r.raw.push(!!(q && !q.cut)); }
    r.fresh = tick(102, 100, null, [['a', P1], ['b', P2]]);
    tick(102, 100, { bodyNeed: { thirst: 0, hunger: 0, cold: 0 } });
    r.reset = tick(102, 106);
    Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false; Cx.myAbsPredicted = { x: me.x, y: me.y }; }
  // ③
  const lot = (n, stage) => [{ day: 5, k: 1, n, fresh: stage === 'fresh' ? 0.9 : 0.3, stage }];
  r.eat5 = plan(base({ bag: { grilled_minnow: 5 } }));
  r.eatLot = plan(base({ bag: { grilled_minnow: 5 }, lots: { grilled_minnow: lot(5, 'fresh') } }));
  r.eat1 = plan(base({ bag: { grilled_minnow: 1 } }));
  r.eatOld = plan(base({ bag: { grilled_minnow: 9 }, lots: { grilled_minnow: lot(9, 'stale') } }));
  r.eatBig = plan(base({ bag: { grilled_minnow: 9, grilled_crucian: 1 } }));
  // ④
  r.raw9 = plan(base({ bag: { minnow: 9 }, cookHere: true }));
  r.rawBoth = plan(base({ bag: { minnow: 9, crucian: 1 }, cookHere: true }));
  r.rawJob = plan(base({ bag: { minnow: 9 }, cookJob: { label: '구운 피라미', done: true, near: true } }));
  const home = (bag) => { const p = run('onbSelfFoodPlan(__I, (k) => ({ k }))', base({ homeOwn: true, bag, myFire: { x: me.x, y: me.y, lit: true } })); return p ? `${p.selfFood} ${p.item}` : '(없음)'; };
  r.home9 = home({ minnow: 9 }); r.homeBoth = home({ minnow: 9, crucian: 1 });
  return r;
}

const flips = (P) => P.reduce((a, q, i) => a + (i && q.fish !== P[i - 1].fish ? 1 : 0), 0);
const T = {
  a: (r) => r.cut.fish && r.land.fish && r.quest1.fish && !/걸어 보십시오/.test(r.cut.t + r.land.t),
  b: (r) => flips(r.path) <= 2 && r.path.slice(8).every((q) => q.fish),
  c: (r) => r.eat5.stage === 'eat' && r.eat5.n === 5 && r.eat5.t === '배가 고픕니다. 가방의 구운 피라미 5개를 드십시오. 작아서 여러 개를 먹어야 합니다. 가방은 [I] 키로 열고 구운 피라미를 누르면 하나씩 먹습니다.',
  d: (r) => r.raw9.item === '물고기 낚기' && /가방의 피라미는 작아서 구워도 배가 차지 않습니다\. 더 큰 물고기를 낚으십시오\. \[Shift F\] 키로 낚싯줄을 던지십시오\./.test(r.raw9.t),
  e: (r) => /^fish /.test(r.home9),
};
console.log('\n=== 낚시 길은 닿는 먹을 것으로 가름 · 구운 피라미 (T2346) ===');
const R = clientRun(LSRC);
ok(T.a(R), '① 건너편 · 마을 땅 것만 보임 + 서버 답 없음 → 낚시 사다리(부탁 칸 · 배고픔 1단계도)', `${R.cut.t} | ${R.land.item} | ${R.quest1.item}`);
ok(R.none.fish && !R.near.fish && R.near.tgt && /버섯밭 곁에서 \[E\] 키로 버섯을 얻어/.test(R.near.t), '① 아무것도 안 보임 → 사다리(종전) · 곧게 닿는 버섯밭 → 그 자리(종전)', R.near.t);
ok(!R.srv.fish && R.srv.reach === 'food' && /북쪽으로 20걸음/.test(R.srv.t) && !R.wait.fish && /조금 걸어 보십시오/.test(R.wait.t), '① 서버 답 있음 → 그 길 · 답이 오기 앞 → 종전 글', `${R.srv.t} | ${R.wait.t}`);
ok(R.raw.some((x) => x) && R.raw.some((x) => !x), '② [전제] 같은 버섯밭이 걷는 자리에 따라 곧게 닿기도 · 건너편이기도 함', JSON.stringify(R.raw));
ok(T.b(R), '② 물가를 오가는 24틱 — 갈림 두 번까지 · 여덟 틱 뒤로는 내내 낚시 길', `${flips(R.path)}번 · ${R.path.map((q) => (q.fish ? '낚' : '먹')).join('')}`);
ok(!R.fresh.fish && R.fresh.tgt && Math.abs(R.fresh.tgt.x - 96.5 * 32) < 1, '② 처음 보는 닿는 버섯밭 → 그쪽', R.fresh.t);
ok(!R.reset.fish && !!R.reset.tgt, '② 배고픔이 풀리면 기억을 비움 → 다시 닿는 자리로', R.reset.t);
ok(T.c(R), '③ 구운 피라미 5개(합 약 1.9) → 「구운 피라미 5개를 드십시오」', R.eat5.t);
ok(R.eatLot.btn === 'eat' && R.eatLot.p.eatLot.item === 'grilled_minnow' && R.eatLot.p.eatLot.lotDay === 5 && R.eatLot.p.btnLabel === '구운 피라미 먹기', '③ 성한 묶음이면 「구운 피라미 먹기」 단추(그 묶음)', JSON.stringify(R.eatLot.p.eatLot));
ok(R.eat1.fish && R.eatOld.fish && R.eatBig.food === 'grilled_crucian', '③ 하나(0.4) · 시든 것 → 먹으라 안 함(더 낚기) · 구운 붕어가 있으면 그것 먼저', `${R.eat1.item} | ${R.eatOld.item} | ${R.eatBig.t}`);
ok(T.d(R), '④ 날 피라미뿐 → 굽지 않고 더 낚으라고', R.raw9.t);
ok(R.rawBoth.item === '구운 붕어 굽기' && R.rawJob.item === '구운 피라미 받기', '④ 붕어가 있으면 붕어 굽기 · 이미 걸어 둔 피라미는 받기', `${R.rawBoth.item} | ${R.rawJob.item}`);
ok(T.e(R) && R.homeBoth === 'cook 구운 붕어 굽기', '④ 집 있는 손님 칸도 같은 거름', `${R.home9} | ${R.homeBoth}`);
const small = Object.keys(CR).filter((k) => FX[k] && Math.round(FX[k].hunger) < 1);
ok(small.indexOf('grilled_minnow') >= 0 && Math.round(FX.grilled_crucian.hunger) === 3, '⑤ [전제] 서버 정본 무게로 거름에 걸리는 구운 어종', small.map((k) => `${KO[k]} ${FX[k].hunger.toFixed(2)}`).join(' · '));

console.log('\n미끼');
const B = {
  a: ['  if (RF && !RF.ok) { const fl = onbFishLadder(', '  if (RF && !RF.ok && !r) { const fl = onbFishLadder('],
  b: ['I.nearRes(types, I.foodCut ? { view: true, skip: I.foodCut } : ONB_VIEW)', 'I.nearRes(types, ONB_VIEW)'],
  c: ['  const sm = onbSmallCooked(I);\n', '  const sm = null;\n'],
  d: ["  const g = Object.keys(CR).sort().find((id) => { const r = CR[id]; return r && r.forItem && onbCookWorth(I, id) && !onbCookBad(I, r) && has(r.forItem) >= 1 && Object.entries(r.cost || {}).every(([k, v]) => has(k) >= v); });\n  if (g) {", "  const g = Object.keys(CR).sort().find((id) => { const r = CR[id]; return r && r.forItem && !onbCookBad(I, r) && has(r.forItem) >= 1 && Object.entries(r.cost || {}).every(([k, v]) => has(k) >= v); });\n  if (g) {"],
  e: ["  const g = Object.keys(CR).sort().find((id) => { const r = CR[id]; return r && r.forItem && onbCookWorth(I, id) && !onbCookBad(I, r) && has(r.forItem) >= 1 && Object.entries(r.cost || {}).every(([k, v]) => has(k) >= v); });\n  if (g && (lowFood", "  const g = Object.keys(CR).sort().find((id) => { const r = CR[id]; return r && r.forItem && !onbCookBad(I, r) && has(r.forItem) >= 1 && Object.entries(r.cost || {}).every(([k, v]) => has(k) >= v); });\n  if (g && (lowFood"],
};
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let red = false; if (n === 1) { try { red = !T[k](clientRun(LSRC.split(B[k][0]).join(B[k][1]))); } catch (e) { red = false; } } return { n, red }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), bb = bait('b'), bc = bait('c'), bd = bait('d'), be = bait('e');
ok(ba.n === 1 && ba.red, '미끼 ㉠ "보이는 것이 없을 때만"을 되살림 → ① 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 건너편 기억을 뺌 → ② 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 모인 것 먹기를 뺌 → ③ 빨강 — 바꾼 자리 1곳', `${bc.n}`);
ok(bd.n === 1 && bd.red, '미끼 ㉣ 사다리 굽기 거름을 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${bd.n}`);
ok(be.n === 1 && be.red, '미끼 ㉤ 집 칸 굽기 거름을 뺌 → ④ 빨강 — 바꾼 자리 1곳', `${be.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
