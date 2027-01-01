#!/usr/bin/env node
// @regress
// @bait 9
// === scripts/test-t2496-far-trip.js — 먼 이웃 길이 끼니와 물에 묶이지 않는다 (T2496) ===
// ★왜 [지시 T2496] 겨울 임업2 손님이 959걸음 밖 광산7 에 두 판 다 한 시간에 못 닿았다. 306걸음을 남기고 배고픔 칸이 584걸음 뒤 물가로 되돌렸고, 물가에서 목마름 42 로 나섰다가 338걸음을 되돌았다.
//   한 마리 굽는 20초마다 선 자리의 잔가지 대신 마흔 걸음 밖 덤불로 나섰다가 빈손으로 왔고, 도끼 없는 손님은 물가와 먼 화덕을 오갔다.
// 제품 칸(`onbNextPlan` · `onbBakeStep` · `onbFishPileNote` · `onbShoreFire`)을 vm 에 그대로 올려 부른다. 목마름 칸이 서는 값은 서버 정본.
//   ① 구하러 가는 길 — 남은 길이 먹으러(마시러) 다녀오는 길보다 짧고 탈 없이 닿으면 마저 감 · 되돌아 닿는 것보다 늦지 않으면 몸이 낮아도 마저 감
//   ② 예순 걸음 안의 먹을 것 · 남은 길이 훨씬 멂 · 급한 몸 · 돌아오는 길 · 제 마을 · 마을에 닿음 = 종전
//   ③ 떠나기 전 물 — 닿기 전에 목마를 길이고 물가가 곁이면 마시고 떠남 · 가까운 길 · 찬 몸 · 먼 물 · 물을 모름 = 말없음 · 마시면 물러남
//   ④ 굽는 동안 — 나선 자리로만 이어 감(선 자리의 잔가지 ↔ 먼 덤불) · 나선 덤불로는 끝까지
//   ⑤ 도끼 없는 손님 — 도끼를 만드는 초까지 세어 화덕 왕복보다 짧으면 물가 제 불 · 가까운 화덕 · 재료를 모르면 종전
//   ⑥ 길 위의 추위 — 남은 길이 되돌아갈 쉼터 · 불보다 짧으면 마저 감(첫 60분 판: 452걸음 남기고 곧은 482걸음 뒤 쉼터로 되돌았다 · 걷는 길은 곧은 길보다 길어 1.25배까지) · 가까운 쉼터 · 급한 허기 · 이웃 길이 아님 = 종전
// 미끼: ㉠ 구하러 가는 길을 안 봄(종전) → ① · ㉡ 늦지 않다는 셈을 뺌 → ① · ㉢ 예순 걸음을 안 봄 → ② · ㉣ 물을 안 봄(종전) → ③ · ㉤ 차 있어도 마심 → ③ · ㉥ 품목만 이어 감(종전) → ④ · ㉦ 도끼 만드는 초를 안 셈 → ⑤ · ㉧ 추위를 안 견줌(종전) → ⑥ · ㉨ 불 재료를 선 자리 일로 봄(종전) → ①
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), J = JSON.stringify, BODY = require(path.join(ROOT, 'server/body.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const S = 32, O = { x: 40000, y: 40000 }, E = (n, m) => ({ x: O.x + n * S, y: O.y + (m || 0) * S });
const TC = { bare: { twig: ['berry_bush'], fiber: ['berry_bush'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' } }, verbs: { chop: { ok: ['crude_axe'], make: 'crude_axe', act: '벨', gives: 'wood' } } };
const RC = { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 }, label: '급조 돌도끼' } };

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date, URLSearchParams, location: { search: '' }, document: { getElementById: () => null }, uiCfg: {}, window: {}, conns: new Map([['z', { groundItems: new Map() }]]), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myAbsPredicted: { x: O.x, y: O.y }, worldClock: { serverNowOffset: 0 }, vvJosa: (w, a) => a };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const base = (o) => Object.assign({ me: O, off: { x: 0, y: 0 }, wordsCell: S, words: () => '북쪽', wordsNear: 2, itemKo: (k) => k, weights: {}, bag: {}, carry: { kg: 2, cap: 25, mv: 1 }, foodFx: { grilled_crucian: { hunger: 3.4 } }, cookRecipes: { grill: { forItem: 'crucian' } }, toolCfg: TC, recipes: RC, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, tools: [{ id: 'r', type: 'crude_rod', d: 25 }], held: 'r',
    state: { vid: 1, lotOk: false }, bodyNeed: {}, hunger: 80, thirst: 80, anchor: () => null, reach: () => null, nearRes: () => null, nearReed: () => null, winterOff: true, homeOwn: false, fed: true, fishPile: { st: 1, sps: 2, drain: 0.05, cookSec: 20, fishSec: 12 } }, o);
  const run = (I, code) => { X.__I = base(I); return vm.runInContext(code, X); };
  return { X, run,
    next: (I, p, q, go) => { X.__p = p; X.__q = q || null; X.__go = go || ''; return run(I, '(() => { const f = onbNextPlan0; onbNearSaw = {}; onbNearGo = __go; onbNextPlan0 = (I) => Object.assign({}, __q && I.bodyNeed && (I.bodyNeed.hunger || I.bodyNeed.thirst || I.bodyNeed.cold) ? __q : __p); try { return onbNextPlan(__I); } finally { onbNextPlan0 = f; } })()'); },
    bake: (I, keep) => run(Object.assign(keep ? { bakeGo: vm.runInContext('onbBakeGo', X), bakeAt: vm.runInContext("typeof onbBakeAt !== 'undefined' ? onbBakeAt : null", X) } : {}, I), "(() => { const K = (k) => ({ k }), p = onbBakeStep(__I, K, '', (n, t) => ({ txt: n + ' ', where: null }), 0); onbFishPileNote(p, __I); return p; })()"),
    shore: (I, known) => { X.__k = known; return run(I, 'onbShoreFire(__I, __k)'); } };
}

// ① ② 구하러 가는 길 — go 남은 길 · f 먹을 것(물)까지 걸음(뒤쪽)
const TR = { vid: 2, name: '저쪽', item: 'wood', n: 13, t: 1 }, GO = (o) => Object.assign({ stage: 'quest', tripStep: true, trip: TR, gate: 2, item: '저쪽 마을로 가기', guide: ['저쪽 마을은'], reach: 'trip' }, o);
const eat = (f) => ({ stage: 'eat', body: 'hunger', item: '굽기', guide: ['배가 고픕니다.'], target: E(-f) }), dry = (f) => ({ stage: 'drink', body: 'thirst', item: '물 찾기', guide: ['목이 마릅니다.'], target: E(-f) });
const mk = (o) => Object.assign({ stage: 'fire', body: 'hunger', fishLadder: true, noFire: true, item: '조잡한 돌도끼 만들기', guide: ['배가 고픕니다.'] }, o);   // 가방에 날 물고기 · 불 없음
const trip = (go, o) => Object.assign({ trip: TR, nearVid: null, anchor: (v) => (v === 2 ? Object.assign({ name: '저쪽' }, E(go)) : Object.assign({ name: '이쪽' }, E(-600))), reach: (k) => (k === 'trip' ? { kind: 'trip', ok: true, item: '1_2', dir: '북쪽', steps: go, x: O.x, y: O.y } : null) }, o);
const H = (h) => ({ bodyNeed: { hunger: 1 }, hunger: h }), D = (t) => ({ bodyNeed: { thirst: 2 }, hunger: 60, thirst: t });
const WAY = [
  ['① 306걸음 남음 · 물가 584걸음 뒤 · 허기 51', [trip(306, H(51)), GO(), eat(584)], true],
  ['① 124걸음 남음 · 물 731걸음 뒤 · 목마름 29', [trip(124, D(29)), GO(), dry(731)], true],
  ['① 마저 가도 늦지 않음 — 400걸음 남음 · 600걸음 뒤 · 허기 30', [trip(400, H(30)), GO(), eat(600)], true],
  ['① 221걸음 남음 · 날 물고기뿐이고 불 재료부터 모아야 함', [trip(221, H(51)), GO(), mk({})], true],
  ['② 불 재료를 다 갖춤 — 그 자리에서 피움', [trip(221, H(51)), GO(), mk({ fireReady: true })], false],
  ['② 500걸음 남음 · 불 재료부터 모아야 함', [trip(500, H(51)), GO(), mk({})], false],
  ['② 물가 40걸음', [trip(60, H(51)), GO(), eat(40)], false],
  ['② 남은 길 500 · 물가 100걸음', [trip(500, H(51)), GO(), eat(100)], false],
  ['② 닿기 전에 급한 몸 — 400걸음 남음 · 300걸음 뒤 · 허기 30', [trip(400, H(30)), GO(), eat(300)], false],
  ['② 배고픔 2단계', [trip(306, { bodyNeed: { hunger: 2 }, hunger: 26 }), GO(), eat(584)], false],
  ['② 돌아오는 길', [trip(306, Object.assign(H(51), { trip: Object.assign({ back: true }, TR) })), GO(), eat(584)], false],
  ['② 아직 제 마을', [trip(306, Object.assign(H(51), { nearVid: 1 })), GO(), eat(584)], false],
  ['② 마을에 닿음', [trip(5, Object.assign(H(51), { nearVid: 2 })), GO(), eat(584)], false],
];
const way = (src) => WAY.map(([, a]) => client(src).next(...a).nearFirst === 'way'), wg = way(LSRC); WAY.forEach(([n, , w], i) => ok(wg[i] === w, `${n} → ${w ? '마저 감' : '종전'}`));
{ const p = client(LSRC).next(...WAY[0][1]), t = (p.guide || []).join(''); ok(/저쪽 마을/.test(t) && /배는 그다음에/.test(t), '① 글 — 가던 마을을 그대로 말하고 배는 그다음이라 함', t); }

{ const C = client(LSRC);   // 그 칸을 내는 진짜 사다리 — 날 물고기뿐 · 서버가 닿는 불 없다고 답함
  const p = C.run({ bag: { crucian: 6 }, tools: [{ id: 'r', type: 'crude_rod', d: 25 }], bodyNeed: { hunger: 1 }, hunger: 51, reach: (k) => (k === 'cook' ? { kind: 'cook', ok: false } : null) }, "onbFishLadder(__I, (k) => ({ k }), () => ({ txt: '', where: null }))"), t = (p && p.guide || []).map((g) => g.k || g).join('');
  ok(p && p.noFire === true && !p.fireReady && /구울 불이 없습니다/.test(t), '① 진짜 칸 — 구울 불이 없어 재료부터 모으라는 칸이 그 표지를 싣는다', t.slice(0, 60)); }

// ③ 떠나기 전 물
const pool = (d) => ({ water: () => (d < 1 ? { adj: true, x: O.x, y: O.y } : { adj: false, kind: 'stream', x: E(0, d).x, y: E(0, d).y }) }), T = (t) => ({ thirst: t, bodyNeed: {} });
const SIP = [
  ['③ 물가 · 목마름 42 · 890걸음', [trip(890, Object.assign(T(42), pool(0))), GO()], true],
  ['③ 물 9걸음 · 목마름 66 · 900걸음', [trip(900, Object.assign(T(66), pool(9))), GO()], true],
  ['③ 90걸음 길', [trip(90, Object.assign(T(42), pool(0))), GO()], false],
  ['③ 목마름 80', [trip(1100, Object.assign(T(80), pool(0))), GO()], false],
  ['③ 목마름 60 · 300걸음', [trip(300, Object.assign(T(60), pool(0))), GO()], false],
  ['③ 물 30걸음', [trip(890, Object.assign(T(42), pool(30))), GO()], false],
  ['③ 물을 모름', [trip(890, Object.assign(T(42), { water: () => null })), GO()], false],
  ['③ 다 모아 낼 참', [trip(890, Object.assign(T(42), pool(0))), GO({ deliver: true })], false],
  ['③ 이웃 길이 아님', [trip(890, Object.assign(T(42), pool(0), { trip: null })), { stage: 'build', item: '나무 모으기', guide: [''], target: E(890) }], false],
];
const sip = (src) => SIP.map(([, a]) => client(src).next(...a).body === 'thirst'), sg = sip(LSRC); SIP.forEach(([n, , w], i) => ok(sg[i] === w, `${n} → ${w ? '마시고 떠남' : '그대로'}`));
{ const C = client(LSRC); let t = 42, n = 0, p; const L = []; while (n < 9) { p = C.next(trip(890, Object.assign(T(t), pool(0))), GO()); if (p.body !== 'thirst') break; L.push(p.guide.map((g) => g.k ? `[${g.k}]` : g).join('')); t = Math.min(100, t + 30); n++; }
  ok(n >= 1 && n <= 3 && p.tripStep && /먼 길입니다\. 물을 마시고 떠나십시오/.test(L[0]), '③ 한 모금 +30 씩 마시면 세 번 안에 떠남', `${n}번 · ${L[0]}`); }
{ const V = vm.runInContext("typeof ONB_THIRST_SAY !== 'undefined' ? ONB_THIRST_SAY : NaN", client(LSRC).X), W = 100 * (1 - BODY.STAGE_AT.thirst[1] - 0.04); ok(Math.abs(V - W) < 0.05, '③ 목마름 칸이 서는 값 = 서버 2단계', `${V} · ${W.toFixed(2)}`); }

// ④ 굽는 동안 — 한 마리가 20초 · 선 자리에서 잔가지가 줍힘 · 덤불은 d걸음
const JOB = (sec) => ({ cookJob: { at: O, near: true, done: false, left: 1, n: 1, sec, h: 3.4, label: '구운 붕어' }, fishPile: { sps: 2, slow: true }, mealTo: 80, recipes: { crude_rod: RC.crude_rod }, bag: { fiber: 2 }, toolCfg: { bare: TC.bare } });
const TW = (k) => (k === 'twig' ? { kind: 'twig', ok: true, here: true, steps: 0, x: O.x, y: O.y } : null), bush = (d) => (ks) => (ks.indexOf('berry_bush') >= 0 ? { x: E(d).x, y: E(d).y, res: 'berry_bush' } : null);
function twig(src) {   // 1초마다 다시 묻는 열 번 — 먼 덤불로 나선 번 수
  const C = client(src); let far = 0, here = 0; for (let s = 0; s < 10; s++) { const p = C.bake(Object.assign(JOB(19 - s), { reach: TW, nearRes: bush(34) }), s > 0); if (p && p.target) far++; else if (p && p.reach === 'twig') here++; } return [far, here];
}
const tg = twig(LSRC); ok(tg[0] === 0 && tg[1] === 10, '④ 선 자리 잔가지를 줍는 동안 34걸음 밖 덤불로 안 바뀜', `덤불 ${tg[0]} · 여기서 ${tg[1]}`);
{ const C = client(LSRC), a = C.bake(Object.assign(JOB(19), { nearRes: bush(8) })), b = C.bake(Object.assign(JOB(6), { me: E(3), nearRes: bush(8) }), true), c = C.bake(Object.assign(JOB(6), { me: E(3), nearRes: bush(30) }), true);
  ok(a && a.target && b && b.target && b.target.x === a.target.x && !(c && c.target), '④ 나선 덤불로는 남은 초가 모자라도 이어 가고 · 더 먼 다른 덤불로는 안 옮겨 감', J([!!a, !!b, !!c])); }

// ⑤ 도끼 없는 손님
const near = (d) => (ks) => { for (const k of ks) if (d[k] != null) return { x: E(-d[k]).x, y: E(-d[k]).y, res: k }; return null; }, fish = { bodyNeed: { hunger: 1 }, hunger: 45, bag: { crucian: 6 }, fishWater: () => ({ adj: true }), fireLand: () => false };
const AX = [
  ['⑤ 재료 · 나무가 다 열 걸음 안 · 화덕 85걸음', [Object.assign({ nearRes: near({ tree: 10, rock: 8, berry_bush: 6 }) }, fish), 85], true],
  ['⑤ 화덕 20걸음', [Object.assign({ nearRes: near({ tree: 10, rock: 8, berry_bush: 6 }) }, fish), 20], false],
  ['⑤ 바위 · 덤불이 안 보임 · 화덕 85걸음', [Object.assign({ nearRes: near({ tree: 10 }) }, fish), 85], false],
  ['⑤ 재료는 곁 · 나무를 모름', [Object.assign({ nearRes: near({ rock: 8, berry_bush: 6 }) }, fish), 85], false],
  ['⑤ 도끼를 든 손님은 종전대로', [Object.assign({ tools: [{ id: 'r', type: 'crude_rod', d: 25 }, { id: 'a', type: 'crude_axe', d: 25 }], nearRes: near({ tree: 10 }) }, fish), 85], true],
];
const shore = (src) => AX.map(([, a]) => !!client(src).shore(...a)), xg = shore(LSRC); AX.forEach(([n, , w], i) => ok(xg[i] === w, `${n} → ${w ? '물가 제 불' : '화덕'}`));

// ⑥ 길 위의 추위
const cold = (f) => ({ stage: 'warm', body: 'cold', item: '쉼터 안으로 들어가기', guide: ['몸이 춥습니다.'], target: E(-f) }), CD = (o) => Object.assign({ bodyNeed: { cold: 2 }, hunger: 60, thirst: 59 }, o);
const COLD = [
  ['⑥ 452걸음 남음 · 쉼터 482걸음 뒤', [trip(452, CD()), GO(), cold(482)], true],
  ['⑥ 480걸음 남음 · 곧은 458걸음 뒤', [trip(480, CD()), GO(), cold(458)], true],
  ['⑥ 480걸음 남음 · 458걸음 뒤 · 체력이 깎이는 추위', [trip(480, CD({ bodyNeed: { cold: 3 } })), GO(), cold(458)], false],
  ['⑥ 체력이 깎이는 추위여도 더 가까운 쪽', [trip(200, CD({ bodyNeed: { cold: 3 } })), GO(), cold(482)], true],
  ['⑥ 낼 것을 지고 가는 길', [trip(300, CD({ bag: { wood: 13 } })), GO({ deliver: true }), cold(482)], true],
  ['⑥ 600걸음 남음 · 쉼터 200걸음 뒤', [trip(600, CD()), GO(), cold(200)], false],
  ['⑥ 배고픔 2단계', [trip(300, CD({ bodyNeed: { cold: 2, hunger: 2 }, hunger: 26 })), GO(), cold(482)], false],
  ['⑥ 돌아오는 길', [trip(300, CD({ trip: Object.assign({ back: true }, TR) })), GO(), cold(482)], false],
  ['⑥ 마을에 닿음', [trip(5, CD({ nearVid: 2 })), GO(), cold(40)], false],
  ['⑥ 이웃 길이 아님', [trip(300, CD({ trip: null })), { stage: 'quest', askAgain: true, gate: 1, item: '촌장에게 다시 가 보기', guide: [''] }, cold(482)], false],
];
const warm = (src) => COLD.map(([, a]) => client(src).next(...a).nearFirst === 'warm'), cg = warm(LSRC); COLD.forEach(([n, , w], i) => ok(cg[i] === w, `${n} → ${w ? '마저 감' : '종전'}`));
{ const C = client(LSRC), g = [], A = (go, f, was) => C.next(trip(go, CD()), GO(), cold(f), was).nearFirst === 'warm'; g.push(A(590, 482, ''), A(650, 482, 'warm'), A(650, 482, ''));
  ok(J(g) === '[true,true,false]', '⑥ 나선 뒤에는 길 답이 조금 늘어도 안 뒤집힘', J(g)); }

console.log('\n미끼');
const red = (g, R) => R.filter((r, i) => g[i] !== r[2]).map((r) => r[0]), b = (x, y) => LB.swap(LSRC, x, y);
const m1 = b('&& I.nearVid !== s.vid ? I.trip : null;', '&& false ? I.trip : null;'), m2 = b("const on = kind === 'way' && go + ONB_NEAR_FAR <= f;", 'const on = false;'), m3 = b('I.nearVid === T.vid || f <= ONB_WAY_EAT', 'I.nearVid === T.vid'), m4 = b('if (sip) return sip;', ''), m5 = b('!(I.thirst < ONB_SIP_TOP)', 'false'), m6 = b('I.bakeAt === pl))', 'true))'), m7 = b('tool += a;', ''), m9 = b("q.noFire && !q.fireReady", 'false'), m8 = b("&& need !== 'cold') || (B.hunger", ') || (B.hunger');
const r1 = red(way(m1.src), WAY), r2 = red(way(m2.src), WAY), r3 = red(way(m3.src), WAY), r4 = red(sip(m4.src), SIP), r5 = red(sip(m5.src), SIP), r6 = twig(m6.src), r7 = red(shore(m7.src), AX), r8 = red(warm(m8.src), COLD), r9 = red(way(m9.src), WAY);
ok(m1.n === 1 && r1.length === 4 && r1.every((n) => /^①/.test(n)), '미끼 ㉠ 구하러 가는 길을 안 봄(종전) → ① 넷 다 빨강 — 바꾼 자리 1곳', r1.length);
ok(m2.n === 1 && r2.length === 2 && r2.some((n) => /늦지 않음/.test(n)), '미끼 ㉡ 늦지 않다는 셈을 뺌 → ① 빨강 — 바꾼 자리 1곳', J(r2));
ok(m3.n === 1 && J(r3) === '["② 물가 40걸음"]', '미끼 ㉢ 예순 걸음을 안 봄 → ② 빨강 — 바꾼 자리 1곳', J(r3));
ok(m4.n === 1 && r4.length === 2, '미끼 ㉣ 물을 안 봄(종전) → ③ 빨강 — 바꾼 자리 1곳', J(r4));
ok(m5.n === 1 && J(r5) === '["③ 목마름 80"]', '미끼 ㉤ 차 있어도 마심 → ③ 빨강 — 바꾼 자리 1곳', J(r5));
ok(m6.n === 1 && r6[0] >= 5, '미끼 ㉥ 품목만 이어 감(종전) → ④ 덤불로 나섬 — 바꾼 자리 1곳', J(r6));
ok(m7.n === 1 && J(r7).includes('바위 · 덤불이 안 보임'), '미끼 ㉦ 도끼 만드는 초를 안 셈 → ⑤ 빨강 — 바꾼 자리 1곳', J(r7));
ok(m8.n === 1 && r8.length === 4, '미끼 ㉧ 추위를 안 견줌(종전) → ⑥ 넷 다 빨강 — 바꾼 자리 1곳', r8.length);
ok(m9.n === 1 && r9.length === 1 && /^① 221/.test(r9[0]), '미끼 ㉨ 불 재료를 선 자리 일로 봄(종전) → ① 빨강 — 바꾼 자리 1곳', J(r9));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
