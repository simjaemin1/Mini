#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2436-shore-fire.js — 물가 곁 제 불: 아는 불이 없거나 먼 때 물고기를 모아 그 물가에서 굽기 (T2436) ===
// ★왜 [지시 T2436] 아는 불이 없으면 모아 굽기(T2399)를 안 불러, 한 마리를 들고 돌 · 나무를 찾아 나섰다. 집 있는 손님은 스물세 걸음 곁 화덕을 아예 안 물었다. 화덕이 멀면 곁에 나무가 있어도 화덕까지 오갔다.
// 제품 칸(`onbNextPlan`) · 기억(`onbFishPileNote`) · 답 받는 함수(`onbReachTake`)를 vm 에 그대로 올려 부른다. 몸 · 굽는 때는 서버 정본에서.
//   ① 아는 불 없음 + 한 마리 → 물가에서 더 낚기 · 다 모으면 불 재료(배고픔 칸 · 제 먹을 것 칸)
//   ② 첫 끼 앞 · 배고픔 3단계 · 체력 깎일 자리(물가까지 걷는 몫 포함) → 종전 글(손수 불) · 물가를 떠난 자리의 한 마리 → 아는 물가로 돌아가 모으기 · 아는 물도 없으면 종전 글
//   ③ 아는 화덕이 멀고 도끼 + 곁 나무 → 물가 제 불 · 맨손 · 화덕이 나무만큼 가까움 · 마을 땅 · 터에 쓸 나무뿐 → 종전대로 화덕
//   ④ 문턱 = 화덕 왕복 초 ↔ 나무 왕복 초 + 베는 초 — 나무 걸음을 늘리면 한 번만 뒤집힘
//   ⑤ 나무 곁에서 재료가 다 차면 낚던 물가로 돌아가 놓음 · 물가에 서면 [J] · 곧은 줄이 끊겼으면 선 자리
//   ⑥ 집 있는 손님도 곁 화덕을 앎
//   ⑦ 칸만 따르는 손님 한 끼: 불은 한 번만 피우고 · 칸이 두 불 사이를 안 오가고 · 화덕까지 안 감
// 미끼: ㉠ 불이 없으면 물가 셈을 안 부름 → ① · ㉡ 나무를 벤 자리에 그대로 놓음 → ⑤ · ㉢ 집 있는 손님이 화덕을 안 물음 → ⑥
'use strict';
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LSRC = rd('public/client/70-lobby.js');
const DW = require(path.join(ROOT, 'public/dir-word.js'));
const Fac = require(path.join(ROOT, 'server/facility.js')), FG = require(path.join(ROOT, 'server/fish-grill.js')), FP = require(path.join(ROOT, 'server/freshfish.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

const DAY = require(path.join(ROOT, 'server/kcal.js')).dayHunger(), DRAIN = DAY / 1440, COOK = Fac.CRAFT_MS.cook / 1000, FISH = 9;   // 하루 24분 · 굽기 20초 · 한 마리 낚는 9초
const CR = FG.cookMap(), KO = FG.labelMap(), FX = { food: { hunger: DAY } };
for (const id of Object.keys(CR)) { const kg = FP.isFish(CR[id].forItem) ? FP.kgOf(CR[id].forItem) : 0; if (kg > 0) FX[id] = { hunger: 3.4 * kg / 0.3 }; }   // `test-t2399` 와 같은 음식 표

function clientRun(src) {
  const CELL = 32, W0 = { x: 400.5 * CELL, y: 400.5 * CELL };   // 물가 · 나무는 서쪽 · 화덕은 북쪽
  const mk = (tag) => ({ tagName: tag, id: '', style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: mk, body: mk('body') }, innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: W0.x, y: W0.y } };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  Cx.CL_BUILDING_SIZE = CELL; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const ko = Object.assign({ crude_rod: '막대 낚싯대', crucian: '붕어', twig: '잔가지', fiber: '풀', wood: '나무', crude_axe: '급조 돌도끼', tree: '나무' }, KO);
  // fire = 서버의 굽는 불 답: null = 답 없음 · 0 = "없음" · n = 화덕 n걸음
  const cook = (fire, at) => { vm.runInContext('delete onbReach.cook', Cx); if (fire == null) return; const p = at || W0; Cx.__m = fire ? { kind: 'cook', ok: true, dir: '북쪽', steps: fire, x: p.x, y: p.y, gx: W0.x, gy: W0.y - fire * CELL, bk: '화덕' } : { kind: 'cook', ok: false, x: p.x, y: p.y }; vm.runInContext('onbReachTake(__m)', Cx); };
  const AXE = { id: 'a1', type: 'crude_axe', d: 25 }, ROD = { id: 'r1', type: 'crude_rod', d: 25 };
  const base = (x) => { const o = Object.assign({ H: 40, st: 1, at: W0, tree: 10, axe: true, home: false }, x || {}), me = o.at, wet = Math.hypot(me.x - W0.x, me.y - W0.y) < 1;
    const Q = { st: o.st, go: vm.runInContext("typeof onbFishGo !== 'undefined' && onbFishGo", Cx), drain: DRAIN, sps: 2, cookSec: COOK, fishSec: FISH, at: { x: me.x, y: me.y } };
    return Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: { item: 'ore_gold', remain: 1 } }, nearVid: 1, me, off: { x: 0, y: 0 }, anchor: () => null, itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: CELL, wordsNear: 10, foodFx: FX,
      toolCfg: { bare: { twig: ['berry_bush'], fiber: ['berry_bush'] }, verbs: { chop: { ko: '나무 베기', act: '벨', ok: ['crude_axe'], make: 'crude_axe', gives: 'wood' } }, via: { wood: { verb: 'chop', res: 'tree' } } }, bodyNeed: { thirst: 0, hunger: o.st, cold: 0 }, bag: { crucian: 1 }, boardFood: () => null,
      nearRes: (k) => (k && k.indexOf('tree') >= 0 && o.tree != null ? { x: W0.x - o.tree * CELL, y: W0.y, res: 'tree' } : null),
      recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { twig: 1, fiber: 2 }, label: '급조 돌도끼' } }, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, cookRecipes: CR,
      tools: o.axe ? [ROD, AXE] : [ROD], held: o.axe && ((o.bag && o.bag.crucian > 1) || o.fed === false) ? 'a1' : 'r1', fishWater: () => (wet ? { adj: true } : { adj: false, x: W0.x, y: W0.y }), winterOff: true, fed: true, hunger: o.H, fishPile: Q, homeOwn: o.home, shoreGo: vm.runInContext("typeof onbShoreGo !== 'undefined' ? onbShoreGo : null", Cx),
      reach: (k) => (k === 'cook' ? vm.runInContext('onbReach.cook || null', Cx) : k === 'food' ? { ok: false } : null) }, o); };
  const raw = (I) => { Cx.__I = I; return vm.runInContext('onbNextPlan(__I)', Cx); };
  const say = (p) => (p ? { sf: p.selfFood || '', item: p.item, own: !!p.shore, tx: p.target ? Math.round((p.target.x - W0.x) / CELL) : null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') } : { sf: '', item: '', t: '' });
  const reset = () => vm.runInContext("(typeof onbShoreGo !== 'undefined') && (onbShoreGo = null); onbFishGo = false", Cx);
  const ask = (fire, x) => { reset(); cook(fire); return say(raw(base(x))); };
  const many = { crucian: 30 }, G = (x) => Object.assign({ st: 0, H: 80, winterOff: false, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null }, state: { vid: 1, shelter: { vid: 1, x: W0.x, y: W0.y } } }, x), r = {};
  // ①
  r.one = ask(0); r.bareOne = ask(0, { axe: false }); r.full = ask(0, { bag: many }); r.gOne = ask(0, G({})); r.gFull = ask(0, G({ bag: many })); r.wait = ask(null);
  // ②
  r.now = [ask(0, { fed: false }), ask(0, { st: 3, H: 6 }), ask(0, { st: 2, H: 12 }), ask(0, { at: { x: W0.x - 5 * CELL, y: W0.y }, H: 12.4, st: 2 })];
  const OFF = { x: W0.x - 20 * CELL, y: W0.y }, FW = { ok: true, dir: '동쪽', steps: 40, x: OFF.x, y: OFF.y };
  r.away = [ask(0, { at: OFF }), ask(0, { at: OFF, fishWater: () => null, reach: (k) => (k === 'fish' ? FW : { ok: false }) }), ask(0, { at: OFF, fishWater: () => null }), ask(0, { at: OFF, bag: many })];
  // ③
  r.far = ask(110); r.farFull = ask(110, { bag: many }); r.wood = ask(60, { tree: null, axe: false, bag: { crucian: 30, wood: 3 } });
  r.stay = { 맨손: ask(110, { axe: false, bag: many }), '가까운 화덕': ask(12, { bag: many }), '마을 땅': ask(110, { fireLand: () => true, bag: many }), '나무 모름': ask(110, { tree: null, bag: many }) };
  // ④
  r.turn = []; for (let d = 0; d <= 70; d++) r.turn.push(ask(50, { tree: d, bag: many }).own ? 1 : 0);
  // ⑤ 물가에서 정한 뒤 나무 곁에서 재료가 참
  const go = (fire, x) => { const I = base(Object.assign({ bag: many }, x)); const p = raw(I); Cx.__p = p; vm.runInContext('onbFishPileNote(__p, __I)', Cx); return say(p); };
  const T0 = { x: W0.x - 9 * CELL, y: W0.y }, full3 = { crucian: 30, wood: 3 };
  reset(); cook(0); r.back = [go(0), go(0, { at: T0 }), go(0, { at: T0, bag: full3 }), go(0, { bag: full3 })];
  reset(); cook(0); go(0); r.cut = go(0, { at: T0, bag: full3, lineCut: () => true });
  // ⑥
  const HM = { home: true, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null } };
  r.home = [ask(23, G(Object.assign({ tree: null }, HM))), ask(23, G(Object.assign({ tree: null, bag: many }, HM)))];
  // ⑦ 칸만 따르는 손님 — 불 fire걸음 북쪽(0 = 없음) · 나무 tree걸음 서쪽
  const live = (fire, tree) => {
    let at = W0, held = 'r1', H = 40, sec = 0, wood = 0, n = 1, myFire = null, fires = 0, hearth = 0, ate = 0, k = 0; const seen = [];
    const spend = (s) => { sec += s; H -= s * DRAIN; }, walk = (p) => { spend(Math.hypot(p.x - at.x, p.y - at.y) / CELL / 2); at = p; };
    reset();
    while (n > 0 && k++ < 200 && H > 0) {
      const d = fire ? Math.round(Math.hypot(at.x - W0.x, at.y - (W0.y - fire * CELL)) / CELL) : 0; cook(0, at); if (fire) { Cx.__m = { kind: 'cook', ok: true, dir: '북쪽', steps: d, x: at.x, y: at.y, gx: W0.x, gy: W0.y - fire * CELL, bk: '화덕' }; vm.runInContext('onbReachTake(__m)', Cx); }
      const p = go(0, { at, H, bag: { crucian: n, wood }, tree, held, myFire, cookHere: !!(myFire && Math.hypot(at.x - myFire.x, at.y - myFire.y) <= 64) });
      if (p.item !== seen[seen.length - 1]) seen.push(p.item);
      if (/손에 들기/.test(p.item)) { held = held === 'r1' ? 'a1' : 'r1'; continue; }
      if (p.sf === 'fish') { spend(FISH); n++; continue; }
      if (myFire) { walk(myFire); while (n > 0) { spend(COOK); n--; ate++; } break; }
      if (/\[J\]/.test(p.t)) { myFire = { x: at.x, y: at.y, lit: true }; wood -= 3; fires++; continue; }
      if (p.item === '물가로 돌아가기') { walk(W0); continue; }
      if (/화덕/.test(p.t)) { walk({ x: W0.x, y: W0.y - fire * CELL }); hearth++; while (n > 0) { spend(COOK); n--; ate++; } break; }
      walk({ x: W0.x - tree * CELL + CELL, y: W0.y }); spend(5); wood += 6;
    }
    return { fires, hearth, ate, at: Math.round(Math.hypot(at.x - W0.x, at.y - W0.y) / CELL), H: +H.toFixed(1), seen: seen.join(' → ') };
  };
  r.live = [live(0, 10), live(110, 10), live(110, 200)];
  return r;
}
const own = (q) => /물가 곁에 모닥불을 피울 것이니 \d+마리쯤 더 낚아/.test(q.t);
const T = {
  a: (r) => [r.one, r.bareOne, r.gOne].every((q) => q.sf === 'fish' && own(q)) && [r.full, r.gFull].every((q) => q.own && /구울 불이 없습니다/.test(q.t) && /나무/.test(q.item)),
  b: (r) => r.back[1].own && r.back[2].item === '물가로 돌아가기' && r.back[2].tx === 0 && /\[J\]/.test(r.back[3].t) && /\[J\]/.test(r.cut.t),
  c: (r) => r.home[0].sf === 'fish' && /불까지 23걸음이니/.test(r.home[0].t) && r.home[1].sf === 'cook' && /23걸음/.test(r.home[1].t),
};
console.log('\n=== 물가 곁 제 불 (T2436) ===');
const R = clientRun(LSRC);
ok(T.a(R), '① 아는 불 없음 — 한 마리면 이 물가에서 더 낚기(맨손도) · 다 모으면 불 재료', `${R.one.t} | ${R.full.t}`);
ok(R.now.every((q) => q.sf !== 'fish' && q.item !== '물가로 가기' && !q.own), '② 첫 끼 앞 · 3단계 · 체력 깎일 자리(걷는 몫 포함)는 곧장 불', R.now.map((q) => q.item).join(' · '));
ok(R.away.slice(0, 2).every((q) => q.item === '물가로 가기') && R.away.slice(0, 2).every(own) && /구울 불이 없습니다/.test(R.away[2].t) && !R.away[2].own && R.away[3].own, '② 물가를 떠난 자리의 한 마리 — 본 물 · 서버가 답한 물로 가서 모으기 · 아는 물이 없으면 종전 글 · 다 모았으면 불 재료', R.away.map((q) => q.t.slice(0, 90)).join(' | '));
ok(R.far.sf === 'fish' && own(R.far) && R.farFull.own && /구울 불이 멉니다/.test(R.farFull.t) && /나무/.test(R.farFull.item) && R.wood.own && /\[J\]/.test(R.wood.t), '③ 화덕 110걸음 · 도끼 + 나무 10걸음 → 물가 제 불 · 가방에 나무가 있으면 바로 놓기', `${R.far.t} | ${R.farFull.t} | ${R.wood.item}`);
ok(Object.values(R.stay).every((q) => q.sf === 'cook' && /화덕/.test(q.t) && !q.own), '③ 맨손 · 가까운 화덕 · 마을 땅 · 나무 모름은 종전대로 화덕', Object.keys(R.stay).map((k) => `${k} ${R.stay[k].item}`).join(' · '));
const cut = R.turn.indexOf(0);
ok(cut > 0 && cut < 50 && R.turn.every((v, i) => v === (i < cut ? 1 : 0)), '④ 화덕 50걸음 — 나무가 멀어지면 한 번만 뒤집히고 화덕보다 먼 나무로는 안 감', `나무 ${cut}걸음부터 화덕`);
ok(T.b(R), '⑤ 나무 곁에서 재료가 차면 낚던 물가로 · 물가에서 [J] · 곧은 줄이 끊겼으면 선 자리에', R.back.concat(R.cut).map((q) => q.item).join(' → '));
ok(T.c(R), '⑥ 집 있는 손님도 스물세 걸음 곁 화덕을 앎', `${R.home[0].t} | ${R.home[1].t}`);
const [L0, L1, L2] = R.live;
ok([L0, L1].every((l) => l.fires === 1 && !l.hearth && l.at === 0 && l.ate >= 4 && l.H > 11) && L2.fires === 0 && L2.hearth === 1, '⑦ 한 끼 — 불은 한 번 · 물가에서 넷 넘게 구움 · 화덕까지 안 감(나무가 멀면 화덕)', R.live.map((l) => JSON.stringify(l)).join(' | '));

console.log('\n미끼');
const B = { a: ['const sh = (kn != null || (RC && !RC.ok)) ? onbShoreFire(I, kn) : null;', 'const sh = null;'], b: ['if (fp.put && Math.hypot(t.x', 'if (false && Math.hypot(t.x'], c: ['const RC0 = (!lf && I.reach)', 'const RC0 = (!lf && !I.homeOwn && I.reach)'] };
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let red = false; if (n === 1) { try { red = !T[k](clientRun(LSRC.replace(B[k][0], () => B[k][1]))); } catch (e) { red = false; } } return { n, red }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), bb = bait('b'), bc = bait('c');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 불이 없으면 물가 셈을 안 부름 → ① 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 나무를 벤 자리에 그대로 놓음 → ⑤ 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 집 있는 손님이 화덕을 안 물음 → ⑥ 빨강 — 바꾼 자리 1곳', `${bc.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
