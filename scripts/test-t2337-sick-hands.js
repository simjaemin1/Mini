#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2337-sick-hands.js — 여름 새 손님이 돌 788 kg 을 지고 배탈로 두 번 쓰러진 길 셋 [T2337] ===
//   제품 글자 그대로(`70-lobby.js` 통째 · `50-i-panel.js` 의 T2118 덩이)를 vm 에 올려 제품 함수를 부른다 — 사본 식 0.
//   ① 배탈이 체력을 깎을 때 깎는 축 = 배탈(무들 1단계 배고픔 · 목마름이 아님) · 3단계 축이 함께면 그 축도 · 배탈이 없으면 종전 그대로 · 배탈 알림은 제 글
//   ② 그래서 「지금 할 일」이 배고픔 1단계에서 "배가 고픕니다"를 안 말하고 · 체력 절반 밑이면 "배탈 — 쉬기"가 선다 · 배고픔이 정말 3단계면 먹기가 앞(종전)
//   ③ 줍기 갈래의 말(거절 아님)은 안 풀린 막힘 위에 안 올라선다(돌도끼 자갈을 돌괭이에 안 씀) · 서버 거절은 종전처럼 맨 위 · 앞 막힘이 풀리면 그 말이 선다
//   ④ 손에 돌괭이를 든 채 바위 곁 자갈 칸 = [0] 손 비우기만(누르라는 [E] 줄 없음) · 맨손이면 [E] 줄
//   미끼 셋 — 고친 자리 하나씩을 옛 글자로(바꾼 자리 1) → 그 줄이 빨강.
// 실행: node scripts/test-t2337-sick-hands.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const rd = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log(`  ${c ? '✓' : '✗'} ${m}${x ? '  ' + x : ''}`); };
const LOB = rd('public/client/70-lobby.js'), PANEL = rd('public/client/50-i-panel.js');
const VV = rd('public/client/52-v-village-view.js');
const VVJ = (() => { const i = VV.indexOf('function vvJosa('); return VV.slice(i, VV.indexOf('\n}\n', i) + 3); })();
const el = () => ({ style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild(c) { return c; }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });

function run(lob, panel) {
  const N = [];
  const X = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: el, body: el() },
    innerWidth: 1440, innerHeight: 900, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myAbsPredicted: { x: 0, y: 0 },
    performance: { now: () => 1000 }, showNotice: (t) => N.push(t), renderMoodles: () => {}, myBody: null, myHp: 90, myMaxHp: 100 };
  vm.createContext(X);
  vm.runInContext(lob, X); vm.runInContext(VVJ, X);
  const i0 = panel.indexOf('  const T2118_KO = '), i1 = panel.indexOf('\n', panel.indexOf('window.__t2118 = '));
  vm.runInContext(`(() => {\n${panel.slice(i0, i1)}\n})();`, X);
  const get = (js) => JSON.parse(vm.runInContext(`JSON.stringify(${js})`, X) || 'null');
  const ko = (k) => ({ stone: '돌', wood: '나무', rock: '바위', tree: '나무', pebble: '자갈', twig: '잔가지', fiber: '풀', berry: '베리', berry_bush: '덤불', crude_axe: '조잡한 돌도끼', crude_pick: '조잡한 돌괭이' }[k] || k);
  const T = { bare: { pebble: ['rock'], twig: ['berry_bush'], fiber: ['berry_bush'], berry: ['berry_bush'] },
    verbs: { fell: { ok: ['crude_axe'], make: 'crude_axe', act: '나무를 벨' }, quarry: { ok: ['crude_pick'], make: 'crude_pick', act: '돌을 캘', hint: '자갈은 바위 곁에서 맨손으로 주울 수 있습니다.' } },
    via: { stone: { verb: 'quarry', res: 'rock' }, wood: { verb: 'fell', res: 'tree' } } };
  const R = { crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } };
  const base = { me: { x: 0, y: 0 }, itemKo: ko, toolCfg: T, recipes: R, tools: [], held: null, bag: { twig: 2, fiber: 2 }, weights: { stone: 4 },
    foodFx: { berry: { hunger: 6, thirst: 4 } }, nearRes: (ty) => (ty.indexOf('rock') >= 0 ? { type: 'rock', x: 20, y: 0, d: 20 } : null) };
  // ① ② — 몸 칸 하나(서버 `selfPayload` 꼴)를 넣고 체력이 깎인 순간을 받는다
  const body = (moodles, sick, hp) => {
    X.myBody = { moodles, sick }; X.myHp = hp; N.length = 0;
    vm.runInContext('__t2118 = window.__t2118; __t2118.reset(); __t2118.onHp(myHp, "extreme")', X);
    X.__I = Object.assign({}, base, { bag: { berry: 3 }, sick: get('onbSick()'), hp, hpMax: 100, bodyNeed: get('onbBodyNeed()') });
    return { axes: get('window.__t2118.draining()'), need: X.__I.bodyNeed, step: get('(onbBodyPlan(__I, (k) => ({ k })) || {}).item || null'), said: N.slice() };
  };
  const H1 = { axis: 'hunger', stage: 1, sev: 0.4 }, H3 = { axis: 'hunger', stage: 3, sev: 0.95 }, SK = { P: 1, B: 3, theta: 0.46, hpPerH: 2.5 };
  const r = { a: body([H1], SK, 90), b: body([H1], SK, 40), c: body([H3], SK, 40), d: body([H1], null, 90), e: body([H1], { P: 0.1, B: 0.2, theta: 0.46, hpPerH: 0 }, 90) };
  // ③ — 서버 거절(돌도끼) → 바위 곁 줍기 말(돌괭이) → 무엇이 맨 위인가
  X.uiCfg = { nextTool: T }; X.__B = base;
  const pick = (seq, tools) => { X.__q = seq; X.__I = Object.assign({}, base, { tools: tools || [] }); return get('(() => { onbNeeds = []; onbNeedSoft.clear(); for (const q of __q) onbNeedNote(q[0], q[1]); const n = onbNeedPick(__I); return n && n.verb; })()'); };
  const F = { verb: 'fell' }, Q = { verb: 'quarry' }, axe = [{ id: 'a', type: 'crude_axe', d: 5 }];
  r.soft = pick([[F, 'gather'], [Q, 'gather']]); r.hard = pick([[F, 'gather'], [Q, 'tool']]); r.only = pick([[Q, 'gather']]);
  X.__h = 'a'; r.after = (() => { X.__q = [[F, 'gather'], [Q, 'gather']]; X.__I = Object.assign({}, base, { tools: axe, held: 'a' }); return get('(() => { onbNeeds = []; for (const q of __q) onbNeedNote(q[0], q[1]); const n = onbNeedPick(__I); return n && n.verb; })()'); })();
  // ④ — 바위 곁 자갈 칸
  const txt = (held) => { X.__I = Object.assign({}, base, { need: F, held, tools: [{ id: 'p', type: 'crude_pick', d: 5 }] }); return get("onbToolPlan(__I).guide.map((g) => (g && g.k ? '[' + g.k + ']' : g)).join('')"); };
  r.tHeld = txt('p'); r.tBare = txt(null);
  return r;
}
const E_ASK = /\[E\] 키로 (얻습니다|줍습니다)/;
const chk = {
  drain: (r) => JSON.stringify(r.a.axes) === '["sick"]' && JSON.stringify(r.c.axes) === '["hunger","sick"]',
  step: (r) => r.a.step === null && r.b.step === '배탈 — 쉬기',
  order: (r) => r.soft === 'fell',
  hands: (r) => /먼저 \[0\] 키로 손을 비우십시오/.test(r.tHeld) && !E_ASK.test(r.tHeld),
};
const r = run(LOB, PANEL);
ok(chk.drain(r), '① 배탈이 깎으면 깎는 축 = 배탈(1단계 배고픔 아님) · 3단계 배고픔이 함께면 둘 다', `${JSON.stringify(r.a.axes)} · ${JSON.stringify(r.c.axes)}`);
ok(JSON.stringify(r.d.axes) === '["hunger"]' && JSON.stringify(r.e.axes) === '["hunger"]', '① 배탈이 없거나 문턱 밑이면 종전 그대로(가장 센 무들)', JSON.stringify([r.d.axes, r.e.axes]));
ok(r.a.said.length === 1 && /^배탈로 몸이 상하고 있습니다/.test(r.a.said[0]), '① 알림은 배탈 글 하나("무엇이든 먹으십시오" 아님)', JSON.stringify(r.a.said));
ok(chk.step(r), '② 배고픔 1단계 · 배탈 — 체력 90 이면 몸 걸음 없음 · 40 이면 "배탈 — 쉬기"', `${r.a.step} · ${r.b.step} · 단계 ${JSON.stringify(r.a.need)}`);
ok(r.c.step === '먹을 것 먹기', '② 배고픔이 정말 3단계면 먹기가 앞(종전)', r.c.step);
ok(chk.order(r), '③ 돌도끼 막힘 뒤에 온 줍기 말(돌괭이)은 위에 안 올라섬', r.soft);
ok(r.hard === 'quarry' && r.only === 'quarry' && r.after === 'quarry', '③ 서버 거절은 맨 위 · 줍기 말뿐이면 그 말 · 돌도끼를 들면 그 말이 섬', `${r.hard} · ${r.only} · ${r.after}`);
ok(chk.hands(r), '④ 돌괭이를 든 채 = [0] 손 비우기만(누르라는 [E] 줄 없음)', r.tHeld.slice(-130));
ok(E_ASK.test(r.tBare) && !/\[0\]/.test(r.tBare), '④ 맨손이면 [E] 줄 · [0] 말 없음', r.tBare.slice(-40));
// 미끼 — 바꾼 자리 정확히 1 · 노린 줄만 단언
const bait = (src, from, to, on, key) => {
  const n = src.split(from).length - 1; let q = null;
  if (n === 1) { try { const s = src.split(from).join(to); q = on === 'panel' ? run(LOB, s) : run(s, PANEL); } catch (e) { q = null; } }
  return { n, red: n === 1 && !!q && !chk[key](q) };
};
const b1 = bait(PANEL, 'if (myBody && myBody.sick && +myBody.sick.hpPerH > 0) return', 'if (false) return', 'panel', 'step');
ok(b1.red, `★미끼 — 배탈 갈래를 걷으면 1단계 배고픔을 깎는 축으로(바꾼 자리 ${b1.n}) → 빨강`);
const b2 = bait(LOB, "if (kind === 'gather') { if (!had) onbNeeds.unshift(need); }", "if (kind === 'gather') { if (!had) onbNeeds.push(need); }", 'lob', 'order');
ok(b2.red, `★미끼 — 줍기 말을 맨 위에 쌓으면 돌괭이가 앞(바꾼 자리 ${b2.n}) → 빨강`);
const b3 = bait(LOB, 'const hh = s.at ? onbHeldHit(I, s, K) : null;', 'const hh = null;', 'lob', 'hands');
ok(b3.red, `★미끼 — 손 비우기를 안 가르면 [E] 줄이 남음(바꾼 자리 ${b3.n}) → 빨강`);
console.log(`\n결과: ${pass} 통과 / ${fail} 실패`);
process.exit(fail ? 1 : 0);
