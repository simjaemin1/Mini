#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2400-water-memory.js — 마신 물가를 기억 · 안 추운 불 곁에 세우지 않음 (T2400) ===
// ★왜 [지시 T2400 · 보고/T2392 3-2] 임업1 손님이 200걸음 밖 개울을 다녀온 뒤에도 쉼터에서 "50걸음"(물가에서 받은 낡은 답) → "둘레에 본 마실 물이 없습니다"로 여덟 번 헤맴(20분) ·
//   봄 손님 셋이 추위 0.2 ~ 0.6 인데 "추운 밤에는 불 곁에 머무르십시오"에 18분.
// 클라 칸(vm · 제품 글자 그대로 · 답 받기 `onbReachTake` · 알림 `onbDrinkNote` 를 그대로 지남):
//   ① 마신 물가 — 둘레에 본 물이 없고 서버 답이 "없음" · 둘레 밖 · 아직 안 옴이어도 그 쪽 · 걸음 | 본 적도 들은 적도 없으면 종전 "물가를 찾으십시오" | 본 물 · 새 서버 답이 있으면 그것이 먼저
//      마신 곳이 여럿이면 가까운 곳 · 와 봤는데 물이 없으면 잊음 · 짠물 · 웅덩이 · 이미 충분 알림은 안 적음 · 절벽 너머 물뿐이면 아는 물가
//   ② 들은 물(서버가 걸어서 닿는다고 답함) — 답이 "없음"이 되어도 그 물 · 존 원점만큼 옮겨 적음 · 더 가까운 곳에서 마셨으면 그곳
//   ③ 낡은 답 — 열 걸음 안이면 답 글자 그대로 · 멀어졌으면 그 물까지 다시 셈(돌아가는 몫 유지) · 한 걸음 옮기면 한 걸음 안팎으로만 바뀜(문턱 앞뒤 포함 곧은 길)
//   ⑤ 마시던 중 — 물가에서 마시기 시작했으면 목마름 1단계에서도 그 칸 | 안 마시던 손님 · 물가를 떠남 · 무들이 가심 · 배고픔 2단계 → 종전
//   ⑥ [T2399 덧] 개울 칸 위에 선 1단계 — 서버 [E]가 네 이웃만 봐서 안 마시는 자리면 옆 칸으로 한 걸음 | 2단계(발밑 · 대각도 마심) · 네 이웃에 민물 → 그대로 [E] | 옮길 칸이 없거나 바다가 먼저 걸리면 [E]라 안 함
//   ④ 불 곁 — 추위 무들 0 이면 안 세움: 안 고픔 → 먹을 것 마련(집 없어도) · 고픔 → 밤에도 먹을 것 걸음 · 가방의 날 물고기는 그 불에서 먼저 굽기 | 추위 1단계 → 종전 불 곁
// 미끼: ㉠ 마신 자리를 안 적음 → ① · ㉡ 낡은 답을 그대로 말함 → ③ · ㉢ 추위를 안 봄 → ④ · ㉣ 들은 물을 안 적음 → ② · ㉤ 마시던 중을 안 봄 → ⑤ · ㉥ 발밑 개울도 1단계 물가로 침(옛 코드) → ⑥
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm');
const LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = rd('public/client/70-lobby.js'), NET = rd('public/client/30-n-net.js'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
const FG = require(path.join(ROOT, 'server/fish-grill.js')), CR = FG.cookMap(), FX = { food: { hunger: 40 }, berry: { hunger: 6 } };
for (const id of Object.keys(CR)) FX[id] = { hunger: 3.2 };
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

function run(src) {
  const C = 32, OX = 6400, OY = 3200;   // 존 원점 — 서버 답은 존 로컬, 칸은 절대
  const fresh = () => {
    const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, parseFloat, window: {}, document: { getElementById: () => null }, conns: new Map([['z', { meta: { worldOffsetX: OX, worldOffsetY: OY } }]]), primaryZoneId: 'z', myAbsPredicted: { x: 0, y: 0 }, sendPrimary: () => {} };
    vm.createContext(Cx); vm.runInContext(src, Cx); vm.runInContext(VVJ, Cx); Cx.CL_BUILDING_SIZE = C; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
    return Cx;
  };
  const X = (k) => OX + k * C, Y = (k) => OY + k * C;   // 걸음 → 절대
  const go = (Cx, x, y) => { Cx.myAbsPredicted = { x: X(x), y: Y(y) }; };
  const base = (Cx, x) => Object.assign({ state: { vid: 1 }, greet: { vid: 1, lines: ['', ''], quest: null }, nearVid: 1, me: Cx.myAbsPredicted, off: { x: OX, y: OY }, anchor: () => null, itemKo: (k) => ({ berry: '열매', twig: '잔가지' }[k] || FG.labelMap()[k] || k), words: DW.dirWord, wordsCell: C, wordsNear: 10,
    foodFx: FX, cookRecipes: CR, recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' } }, toolCfg: { bare: { berry: ['berry_bush'], twig: ['berry_bush'] }, via: {}, verbs: {} }, bodyNeed: { thirst: 2, hunger: 0, cold: 0 }, bag: {}, nearRes: () => null, boardFood: () => null, tools: [{ id: 'r', type: 'crude_rod', d: 9 }], held: 'r', fishWater: () => null, winterOff: false, day: false,
    water: () => null, waterWas: vm.runInContext('() => onbWaterWas(myAbsPredicted, 32)', Cx), reach: (k) => vm.runInContext(`onbReach['${k}'] || null`, Cx) }, x || {});
  const plan = (Cx, x) => { Cx.__I = base(Cx, x); const p = vm.runInContext('onbNextPlan(__I)', Cx) || {}; return { p, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const note = (Cx, t) => { Cx.__t = t; vm.runInContext('onbDrinkNote(__t)', Cx); };
  const take = (Cx, m) => { Cx.__m = Object.assign({ kind: 'water', gap: 1000 }, m); vm.runInContext('onbReachTake(__m)', Cx); };
  const DRANK = '💧 물을 마셨습니다(갈증 +30).', num = (t) => +((/(\d+)걸음입니다/.exec(t) || [])[1]);
  const r = {};
  // ① 마신 물가
  let A = fresh(); go(A, 0, 0); r.none = plan(A).t; take(A, { ok: false, x: 0, y: 0 }); r.none2 = plan(A).t;
  go(A, 150, 0); note(A, DRANK); go(A, 0, 0); r.wait = plan(A); take(A, { ok: false, x: 0, y: 0 }); r.no = plan(A); take(A, { ok: false, out: true, x: 0, y: 0 }); r.out = plan(A);
  r.see = plan(A, { water: () => ({ x: X(5), y: Y(0), kind: 'stream', d: 160 }) }).t; r.cut = plan(A, { water: () => ({ x: X(5), y: Y(0), kind: 'stream', d: 160, cut: true }) });
  take(A, { ok: true, dir: '북쪽', steps: 20, around: false, x: 0, y: 0, gx: 0, gy: -20 * C }); r.srv = plan(A).t;
  A = fresh(); go(A, 150, 0); note(A, DRANK); go(A, 0, 60); note(A, DRANK); go(A, 0, 0); r.near = plan(A).t; go(A, 0, 60); r.forget = plan(A).t;
  A = fresh(); go(A, 150, 0); for (const t of ['🌊 짠물입니다. 목이 축여지기는커녕 더 마릅니다.', '물을 마셨습니다 (+갈증 회복)', '이미 충분히 마셨습니다', null]) note(A, t); go(A, 0, 0); r.salt = plan(A).t;
  // ② 들은 물
  A = fresh(); go(A, 100, 0); take(A, { ok: true, dir: '해 뜨는 쪽', steps: 50, around: false, x: 100 * C, y: 0, gx: 150 * C, gy: 0 }); go(A, 0, 0); take(A, { ok: false, x: 0, y: 0 }); r.heard = plan(A);
  go(A, 0, 120); note(A, DRANK); go(A, 0, 0); r.heardDrank = plan(A).t;
  // ③ 낡은 답(물 = 200걸음 · 150 자리에서 "돌아 60걸음"이라 들음 · 곧은 줄 50)
  A = fresh(); const at = (x) => { go(A, x, 0); return plan(A).t; }; go(A, 150, 0); take(A, { ok: true, dir: '북쪽', steps: 60, around: true, x: 150 * C, y: 0, gx: 200 * C, gy: 0 });
  r.fresh = at(150); r.lag = at(145); r.old = at(0);
  A = fresh(); go(A, 150, 0); take(A, { ok: true, dir: '해 뜨는 쪽', steps: 50, around: false, x: 150 * C, y: 0, gx: 200 * C, gy: 0 });
  r.jump = 0; let last = null; for (let x = 139; x >= 100; x--) { const n = num(at(x)); if (last != null) r.jump = Math.max(r.jump, Math.abs(n - last)); last = n; } r.last = last;
  // ④ 불 곁
  A = fresh(); go(A, 0, 0); const F = (x) => plan(A, Object.assign({ myFire: { x: X(1), y: Y(0), lit: true }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, fishWater: () => ({ x: X(20), y: Y(0) }), reach: (k) => (k === 'food' ? { ok: false } : null) }, x)), B = (hunger, cold) => ({ bodyNeed: { thirst: 0, hunger, cold } });
  r.fIdle = F(); r.fHungry = F(Object.assign(B(1, 0), { fishWater: () => ({ adj: true }) })); r.fCook = F(Object.assign(B(1, 0), { bag: { crucian: 1 }, cookHere: true, fishWater: () => ({ adj: true }) }));
  r.fCold = [F(B(0, 1)), F(Object.assign(B(1, 1), { fishWater: () => ({ adj: true }) }))]; r.fRest = F({ fishWater: () => null });
  // ⑤ 마시던 중
  A = fresh(); go(A, 0, 0); const ADJ = { water: () => ({ adj: true }), fishWater: () => null }, S = (th, x) => { const q = plan(A, Object.assign({}, ADJ, { bodyNeed: { thirst: th, hunger: 0, cold: 0 }, sipping: vm.runInContext('onbSip', A) }, x)); A.__p = q.p; vm.runInContext('onbSipNote(__p)', A); return q.p.item; };
  r.sip = [S(1), S(2), S(1), S(1), S(0), S(1)]; S(2); r.sipAway = S(1, { water: () => null }); r.sipBack = S(1); S(2); r.sipHungry = S(1, { bodyNeed: { thirst: 1, hunger: 2, cold: 0 } });
  // ⑥ 개울 칸 위 — 진짜 `onbWaterNear`. 개울이 X 자로 흘러 (0,0)의 네 이웃은 마른 땅(T2181 임업2 · T2399 봄 어촌1). E1 = 서버 1단계 [E]의 손(네 이웃을 차례로 · 처음 만난 물이 민물이면 마심)
  const W6 = (streams, seas, blocked) => {
    A = fresh(); go(A, 0.5, 0.5); const cellOf = (x, y) => Math.floor((x - OX) / C) + ',' + Math.floor((y - OY) / C), St = new Set(streams), Se = new Set(seas || []), Bl = new Set(blocked || []);
    A.isStreamAtAbs = (x, y) => St.has(cellOf(x, y)); A.isWaterAtAbs = (x, y) => Se.has(cellOf(x, y)); A.sfxSeaAt = A.isWaterAtAbs; A.isTerrainBlockedAtAbs = (x, y) => Bl.has(cellOf(x, y)) || Se.has(cellOf(x, y));   // 바다 칸은 못 선다
    const E1 = (m) => { for (const [dx, dy] of [[32, 0], [-32, 0], [0, 32], [0, -32]]) { const k = cellOf(m.x + dx, m.y + dy); if (Se.has(k)) return false; if (St.has(k)) return true; } return false; };
    const step = (th) => { vm.runInContext('onbWaterMemo = null', A); const q = plan(A, { water: () => vm.runInContext("onbWaterNear(conns.get('z'))", A), fishWater: () => null, bodyNeed: { thirst: th, hunger: 0, cold: 0 }, sipping: vm.runInContext('onbSip', A) }); A.__p = q.p; vm.runInContext('onbSipNote(__p)', A); return { item: q.p.item || '', t: q.t, at: q.p.target || null, e1: E1(A.myAbsPredicted) }; };
    const o = [step(2), step(1)]; if (o[1].at) { A.myAbsPredicted = { x: o[1].at.x, y: o[1].at.y }; o.push(step(1), step(0)); } return o;
  };
  const XS = ['0,0', '1,1', '-1,-1', '1,-1', '-1,1'];
  r.x = W6(XS); r.xSide = W6(['0,0', '1,0']); r.xShut = W6(XS, [], ['1,0', '-1,0', '0,1', '0,-1']); r.xSea = W6(['0,0'], ['1,0', '-1,0', '0,1', '0,-1']);
  return r;
}
const NOPE = /둘레에 본 마실 물이 없습니다\. 물가를 찾으십시오\./, WAS = /^목이 마릅니다\. 아까 마신 물가는 해 뜨는 남쪽으로 150걸음입니다\. 물 바로 옆에 서서 \[E\]를 누르면 마실 수 있습니다\.$/, STAY = /불 곁에 머무르/;
const HERE = /^목이 마릅니다\. 물가에서 \[E\]를 누르면 마실 수 있습니다\.$/;
const T = {
  a: (r) => [r.wait, r.no, r.out].every((q) => WAS.test(q.t) && q.p.target && q.p.target.x === 6400 + 150 * 32),
  b: (r) => /걸어서 닿는 마실 물은 해 뜨는 남쪽으로 돌아 210걸음입니다/.test(r.old),
  c: (r) => [r.fIdle, r.fHungry, r.fCook, r.fRest].every((q) => !STAY.test(q.t)),
  d: (r) => /^목이 마릅니다\. 둘러본 곳 가운데 걸어서 닿는 마실 물은 해 뜨는 남쪽으로 150걸음입니다\./.test(r.heard.t),
  f: (r) => { const [a, b, c, d] = r.x; return HERE.test(a.t) && !b.e1 && !!b.at && /^목이 마릅니다\. 물가가 바로 앞, .+쪽으로 1걸음입니다\. 물 바로 옆에 서서 \[E\]를 누르면/.test(b.t) && !!c && c.e1 && HERE.test(c.t) && d.item !== '물 마시기'; },
  e: (r) => JSON.stringify(r.sip.map((q) => q === '물 마시기')) === '[false,true,true,true,false,false]',
};
console.log('\n=== 마신 물가 기억 · 안 추운 불 곁 (T2400) ===');
const R = run(SRC);
ok(T.a(R), '① 마신 물가 — 답 앞 · "없음" · 둘레 밖에서도 그 쪽 · 걸음 · 목표', R.no.t);
ok(NOPE.test(R.none) && NOPE.test(R.none2), '① 본 적도 들은 적도 없으면 종전 글', R.none);
ok(/개울은|개울이/.test(R.see) && !/아까/.test(R.see) && /북쪽으로 20걸음/.test(R.srv), '① 본 물 · 새 서버 답이 있으면 그것이 먼저', `${R.see} | ${R.srv}`);
ok(WAS.test(R.cut.t), '① 본 물이 절벽 너머뿐이고 서버 답이 "없음" → 아는 물가', R.cut.t);
ok(/60걸음/.test(R.near), '① 마신 곳이 여럿이면 가까운 곳', R.near);
ok(/150|162/.test(R.forget) && !/바로 앞/.test(R.forget), '① 와 봤는데 물이 없으면 그곳은 잊고 다른 곳', R.forget);
ok(NOPE.test(R.salt), '① 짠물 · 웅덩이 · 이미 충분 알림은 안 적음', R.salt);
ok(T.d(R) && /아까 마신 물가/.test(R.heardDrank), '② 들은 물 — "없음"이 되어도 그 물(존 원점만큼 옮김) · 더 가까운 곳에서 마셨으면 그곳', `${R.heard.t} | ${R.heardDrank}`);
ok(/북쪽으로 돌아 60걸음/.test(R.fresh) && R.lag === R.fresh, '③ 열 걸음 안이면 서버 답 글자 그대로', R.fresh);
ok(T.b(R), '③ 멀어졌으면 그 물까지 다시 셈(돌아가는 몫 10걸음 유지)', R.old);
ok(R.jump <= 1 && R.last === 100, '③ 한 걸음 옮기면 걸음 수도 한 걸음 안팎', `가장 큰 뜀 ${R.jump}`);
ok(T.e(R) && [R.sipAway, R.sipBack, R.sipHungry].every((q) => q !== '물 마시기'), '⑤ 마시기 시작하면 목마름 무들이 가실 때까지 · 그 밖엔 1단계에 안 섬', JSON.stringify([R.sip, R.sipAway, R.sipBack, R.sipHungry]));
ok(T.f(R), '⑥ 개울 칸 위 · 네 이웃이 마른 땅 — 2단계는 그 자리 [E] · 1단계는 옆 칸으로 한 걸음 → 거기서 [E](서버가 마심) → 무들이 가시면 끝', R.x.map((q) => q.t.slice(0, 60)).join(' | '));
ok(HERE.test(R.xSide[1].t) && R.xSide[1].e1 && [R.xShut, R.xSea].every((o) => !/\[E\]를 누르면/.test(o[1].t)), '⑥ 네 이웃에 개울이 있으면 그대로 · 옮길 칸이 없거나 바다뿐이면 [E]라 안 함', `${R.xSide[1].t} | ${R.xShut[1].t} | ${R.xSea[1].t}`);
ok(/onbSipNote\(p\);/.test(SRC) && /sipping: onbSip,/.test(SRC), '⑤ [이음] 그린 칸 → 칸 입력');
ok(T.c(R), '④ 추위 무들이 없으면 불 곁에 안 세움', [R.fIdle, R.fHungry, R.fCook, R.fRest].map((q) => q.p.item).join(' | '));
ok(R.fIdle.p.stage === 'self' && /^물가는 해 뜨는 남쪽으로 20걸음입니다\. /.test(R.fIdle.t) && R.fHungry.p.fishLadder === true && R.fCook.p.selfFood === 'cook', '④ 안 고픔 → 먹을 것 마련(집 없어도 · 물가를 물가라 부름) · 고픔 → 밤에도 낚기 · 날 물고기 → 그 불에서 굽기', `${R.fIdle.t} | ${R.fHungry.p.item} | ${R.fCook.p.item}`);
ok(R.fCold.every((q) => STAY.test(q.t)), '④ 추위 1단계 → 종전 불 곁', R.fCold[0].t);
ok(/if \(typeof onbDrinkNote === 'function'\) onbDrinkNote\(msg\.text\);/.test(NET) && /waterWas: \(\) => onbWaterWas\(/.test(SRC) && /물을 마셨습니다\(갈증 \+\$\{/.test(rd('server/zone.js')), '[이음] 서버 마심 알림 → 칸 입력');

console.log('\n미끼');
const BT = {
  a: ['㉠ 마신 자리를 안 적음 → ①', "onbWaterNote(me.x, me.y, true);", ';'],
  b: ['㉡ 낡은 답을 그대로 말함 → ③', '  if (Math.hypot(mx - A.x, my - A.y) / cell <= (I.wordsNear | 0)) return said(A);', '  return said(A);'],
  c: ['㉢ 추위를 안 봄 → ④', 'if (p && p.fireStay && I.bodyNeed && !((I.bodyNeed.cold | 0) >= 1)) {', 'if (false) {'],
  d: ['㉣ 들은 물을 안 적음 → ②', "if (msg.kind === 'water' && msg.ok && Number.isFinite(msg.gx)", "if (false && Number.isFinite(msg.gx)"],
  //   ㉤ 는 이어 마시기 자체를 없애므로 그 위에 선 ⑥ 도 함께 빨강이 맞다
  e: ['㉤ 마시던 중을 안 봄 → ⑤', 'const sip = !!I.sipping && ', 'const sip = false && '],
  f: ['㉥ 발밑 개울도 1단계 물가로 침(옛 코드) → ⑥', 'r = { adj: true, e: hit(me.x, me.y) };', 'r = { adj: true, e: true };'],
};
const bait = (k) => { const [, a, b] = BT[k], n = LB.count(SRC, a); let red = false, er = ''; if (n === 1) { try { const q = run(SRC.split(a).join(b)); red = !T[k](q) && Object.keys(T).filter((x) => x !== k && !(k === 'e' && x === 'f')).every((x) => T[x](q)); } catch (e) { er = String(e).slice(0, 120); } } return { n, red, er }; };
{ const b = bait('a'); ok(b.n === 1 && b.red, `미끼 ${BT.a[0]} 만 빨강 — 바꾼 자리 1곳`, `${b.n} ${b.er}`); }
{ const b = bait('b'); ok(b.n === 1 && b.red, `미끼 ${BT.b[0]} 만 빨강 — 바꾼 자리 1곳`, `${b.n} ${b.er}`); }
{ const b = bait('c'); ok(b.n === 1 && b.red, `미끼 ${BT.c[0]} 만 빨강 — 바꾼 자리 1곳`, `${b.n} ${b.er}`); }
{ const b = bait('d'); ok(b.n === 1 && b.red, `미끼 ${BT.d[0]} 만 빨강 — 바꾼 자리 1곳`, `${b.n} ${b.er}`); }
{ const b = bait('e'); ok(b.n === 1 && b.red, `미끼 ${BT.e[0]} 만 빨강 — 바꾼 자리 1곳`, `${b.n} ${b.er}`); }
{ const b = bait('f'); ok(b.n === 1 && b.red, `미끼 ${BT.f[0]} 만 빨강 — 바꾼 자리 1곳`, `${b.n} ${b.er}`); }
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
