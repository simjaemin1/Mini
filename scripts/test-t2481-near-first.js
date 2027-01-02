#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2481-near-first.js — 다 와서 돌아서지 않기: 빈터 · 집터 · 마을이 먹을 것 · 물보다 가까우면 그 일부터 (T2481) ===
// ★왜 [지시 T2481 · 보고/T2476] 터 재료를 다 갖추고 빈터 1걸음 앞에서도 허기 51 밑이면 그 자리에 내려놓고 83걸음 밖 불로 보냈다. 70 kg 을 지고 집터 17걸음 앞에서 128걸음 밖 물로, 촌장 41걸음 앞에서 153걸음 밖 물로 돌아섰다.
// 제품 칸(`onbNextPlan` · `onbPayPack` · `onbNextPress`)을 vm 에 그대로 올려 부른다. 몸이 끊은 칸(q)과 몸을 뺀 칸(p)만 정해 준다.
//   ① 빈터 — 가까우면 터부터 · 먹을 것이 더 가까우면 먹기부터 · 재료가 모자라면 · 급한 몸(배고픔 2단계 · 추위 2단계 · 물 3단계) · 다녀오다 급해질 자리 = 종전
//   ② 목마름 — 집터가 물보다 가깝고 짐이 무거우면 부리고 물로 · 가볍거나 물이 더 가까우면 종전
//   ③ 마을 — 듣기 · 내기가 물/먹을 것보다 가까우면 먼저 · 멀면 종전
//   ④ 먹을 것이 바로 곁이면 내려놓기를 안 시킴 · 멀면 종전대로 내려놓기
//   ⑤ 바닥 짐 — 걷는 초 + 30초가 남은 초보다 길면 안 보냄 · 서버가 실은 놓은 때를 기억보다 믿음 · 나선 길은 여유 없이
//   ⑥ 한 번 고르면 문턱 언저리에서 번갈지 않음 · 문턱 값은 서버 `body.js` 와 같음
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), LSRC = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), J = JSON.stringify, B = require(path.join(ROOT, 'server/body.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const S = 32, ME = { x: 1000 * S, y: 1000 * S }, W = { stone: 4, wood: 3 }, COST = { wood: 12, stone: 8 }, E = (n, m) => ({ x: ME.x + n * S, y: ME.y + (m || 0) * S });
const { mulOf } = (() => { const CV = require(path.join(ROOT, 'server/carry.js')).MOVE_CURVE; return { mulOf: (r) => { for (let i = 1; i < CV.length; i++) if (r <= CV[i][0]) return CV[i - 1][1] + (CV[i][1] - CV[i - 1][1]) * Math.max(0, r - CV[i - 1][0]) / (CV[i][0] - CV[i - 1][0]); return CV[CV.length - 1][1]; } }; })();

function client(src) {
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return X.T; } }, T: 1e12, sent: [], sendPrimary: (m) => X.sent.push(m), myAbsPredicted: Object.assign({}, ME), document: { getElementById: () => null }, uiCfg: {}, window: {}, conns: new Map([['z', { groundItems: new Map() }]]), primaryZoneId: 'z', localStorage: { getItem: () => null, setItem() {} }, worldClock: { serverNowOffset: 5000 } };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' });
  const I = (o) => { const bag = o.bag || { wood: 12, stone: 8 }, kg = Object.keys(bag).reduce((s, k) => s + bag[k] * W[k], 0), n = Object.assign({ thirst: 0, hunger: 0, cold: 0 }, o.need);
    return Object.assign({ me: Object.assign({}, X.myAbsPredicted), off: { x: 0, y: 0 }, wordsCell: S, itemKo: (k) => k, weights: W, bag, carry: { kg, cap: 25, mv: mulOf(kg / 25) }, foodFx: {}, toolCfg: { bare: {}, via: { stone: { verb: 'quarry' }, wood: { verb: 'chop' } } }, firstJoin: { cost: COST }, bodyNeed: n, hunger: 50, thirst: 60, anchor: () => o.vil || null, reach: (k) => (o.ans || {})[k] || null, state: Object.assign({ vid: 1, lotOk: true }, o.lot ? { lot: { x: o.lot.x, y: o.lot.y, r: 0 } } : {}) }, o.I); };
  const plan = (o) => { X.__q = o.q; X.__p = o.p; X.__a = I(o); vm.runInContext('onbNextPlan0 = (I) => Object.assign({}, I.bodyNeed && (I.bodyNeed.hunger || I.bodyNeed.thirst) ? __q : __p)', X); return vm.runInContext('onbPayPack(__a, onbNextPlan(__a))', X); };
  return { X, plan, run: (q) => vm.runInContext(q, X), ground: X.conns.get('z').groundItems };
}
const eat = (t, o) => Object.assign({ stage: 'eat', body: 'hunger', item: '굽기', guide: ['배가 고픕니다.'], target: t }, o), drink = (t) => ({ stage: 'drink', body: 'thirst', item: '물', guide: ['목이 마릅니다.'], target: t });
const claim = (t) => ({ stage: 'claim', claimStep: true, item: '터', guide: ['빈터는'], target: t }), here = { stage: 'claim', claimStep: true, item: '터', btn: 'claim', target: null, guide: ['여기가 빈터입니다.'] };
const H1 = { hunger: 1 }, T2 = { thirst: 2 }, HOME = (n, on) => ({ packLot: Object.assign({ on: !!on }, E(n)), lotFloor: { half: 2.5 }, homeOwn: true, thirst: 29 });
const again = (n) => ({ stage: 'again', askAgain: true, gate: 1, item: '다시', guide: ['날이'], target: E(n) }), OLD = { heard: { day: 5, of: { 1: { day: 4 } } } };
const one = (src, o) => { const p = client(src).plan(o); return p.item + (p.btnLabel ? ` [${p.btnLabel}]` : ''); };
const CASES = [   // [이름, 물음, 기대]
  ['① 빈터 위 · 불 83걸음 = 터부터', { q: eat(E(-83)), p: here, need: H1, lot: E(0) }, '터'],
  ['① 빈터 34 · 불 93', { q: eat(E(-93)), p: claim(E(34)), need: H1, lot: E(34) }, '터'],
  ['① 빈터 121 · 불 5 (반대쪽)', { q: eat(E(-5)), p: claim(E(121)), need: H1, lot: E(121) }, '굽기'],
  ['① 걷는 길 답 — 곧게 30 이어도 걸어서 300이면 먹기부터', { q: eat(E(-60)), p: Object.assign(claim(null), { lotWay: true }), need: H1, lot: E(30), ans: { lot: { ok: true, dir: '북쪽', n: 9, steps: 300, x: ME.x, y: ME.y } } }, '무거운 짐 내려놓기 [wood 12개 내려놓기]'],
  ['① 재료가 모자람', { q: eat(E(-83)), p: here, need: H1, lot: E(0), bag: { wood: 12, stone: 7 } }, '무거운 짐 내려놓기 [wood 12개 내려놓기]'],
  ['① 배고픔 2단계 · 빈터 40(열 걸음 안이면 T2503 이 먼저 잡게 함)', { q: eat(E(-83)), p: claim(E(40)), need: { hunger: 2 }, lot: E(40), I: { hunger: 26 } }, '무거운 짐 내려놓기 [wood 12개 내려놓기]'],
  ['① 추위 2단계 · 빈터 40', { q: eat(E(-83)), p: claim(E(40)), need: { hunger: 1, cold: 2 }, lot: E(40) }, '무거운 짐 내려놓기 [wood 12개 내려놓기]'],
  ['① 다녀오다 허기가 급한 단계로 갈 자리', { q: eat(E(-83)), p: claim(E(60)), need: H1, lot: E(60), I: { hunger: 32 } }, '무거운 짐 내려놓기 [wood 12개 내려놓기]'],
  ['① 목마름도 빈터가 가까우면', { q: drink(E(-100)), p: claim(E(20)), need: T2, lot: E(20), I: { thirst: 29 } }, '터'],
  ['② 집터 17 · 물 128 · 68 kg', { q: drink(E(-128)), p: { stage: 'x', item: '딴 일', guide: [''] }, need: T2, I: HOME(17) }, '무거운 짐 내려놓기'],
  ['② 물이 더 가까움', { q: drink(E(-12)), p: { stage: 'x', item: '딴 일', guide: [''] }, need: T2, I: HOME(17) }, '물'],
  ['② 짐이 가벼움', { q: drink(E(-128)), p: { stage: 'x', item: '딴 일', guide: [''] }, need: T2, I: HOME(17), bag: { wood: 4 } }, '물'],
  ['② 물 3단계', { q: drink(E(-128)), p: { stage: 'x', item: '딴 일', guide: [''] }, need: { thirst: 3 }, I: HOME(17) }, '물'],
  ['③ 촌장 41 · 물 153', { q: drink(E(-153)), p: again(41), need: T2, vil: E(41), I: Object.assign({ thirst: 29.3 }, OLD), bag: {} }, '다시'],
  ['③ 촌장 71 · 낚을 물 115 (배고픔)', { q: Object.assign(eat(E(-115)), { body: undefined, selfFood: 'fish' }), p: again(71), need: H1, vil: E(71), I: OLD, bag: {} }, '다시'],
  ['③ 촌장 70 · 물 48', { q: drink(E(-48)), p: again(70), need: T2, vil: E(70), I: Object.assign({ thirst: 29.3 }, OLD), bag: {} }, '물'],
  ['④ 불이 바로 곁 — 내려놓기 없이 굽기', { q: eat(E(1)), p: claim(E(121)), need: H1, lot: E(121) }, '굽기'],
  ['④ 불이 60걸음 · 빈터 300 — 종전대로 내려놓기', { q: eat(E(-60)), p: claim(E(300)), need: H1, lot: E(300) }, '무거운 짐 내려놓기 [wood 12개 내려놓기]'],
];
const all = (src) => CASES.map(([, o]) => { try { return one(src, o); } catch (e) { return String(e.message).slice(0, 40); } }), got = all(LSRC);
CASES.forEach(([n, , w], i) => ok(got[i] === w, n, got[i]));
{ const p = client(LSRC).plan(CASES[0][1]); ok(p.nearFirst === 'lot' && /늦지 않습니다/.test(p.guide.join('')) && p.guide[0] === here.guide[0], '① 쪽 글은 그대로 앞에 · 까닭 한 줄은 끝에', p.guide.join('')); }

// ⑤ 바닥 짐 — [기억으로 흐른 초, 걸음, 서버가 실은 흐른 초(없으면 안 보임)] → 보내나
const cut = { stage: 'claim', claimStep: true, item: '새로 모으기', guide: [''], target: null };
function pile(src, gone, steps, srv) {
  const C = client(src); C.run(`onbNextPress('drop', { item: 'wood', n: 12, back: true })`); C.X.T += gone * 1000; C.X.myAbsPredicted.x += steps * S;
  if (srv != null) C.ground.set('a', { item: 'wood', count: 12, x: ME.x, y: ME.y, droppedAt: C.X.T + 5000 - srv * 1000 });
  const at = () => C.plan({ q: cut, p: cut, need: {}, bag: {} }).item === '내려놓은 터 재료 줍기'; return { C, at };
}
const PL = [[60, 200, null, true], [514, 120, null, false], [500, 120, null, true], [400, 200, 540, false], [540, 60, 400, true]], pl = (src) => PL.map(([g, s, v]) => pile(src, g, s, v).at());
ok(J(pl(LSRC)) === J(PL.map((r) => r[3])), '⑤ 걷는 초 + 30초 ↔ 남은 초 · 서버가 실은 때가 기억보다 앞', J(pl(LSRC)));
{ const { C, at } = pile(LSRC, 500, 130), a = [at()]; C.X.T += 20000; C.X.myAbsPredicted.x -= 20 * S; a.push(at()); ok(J(a) === '[true,true]', '⑤ 나선 길은 여유 없이 견줌(남은 80초 · 걷는 55초)', J(a)); }

// ⑥
const F = client(LSRC).run('ONB_NEAR_FLOOR'), H = B.CFG.STAGE_HYST;
ok(Math.abs(F.hunger - 100 * (1 - B.STAGE_AT.hunger[1] - H)) < 0.01 && Math.abs(F.thirst - 100 * (1 - B.extremeAt('thirst'))) < 0.05, '⑥ 급한 단계 값 = 서버 배고픔 2단계 · 물 체력 깎임 단계', J(F));
function flips(src) {   // 물이 촌장보다 한 걸음 가깝다 · 멀다를 번갈아 — 칸이 몇 번 바뀌나
  const C = client(src); let was = '', n = 0;
  for (let i = 0; i < 12; i++) { const it = C.plan({ q: drink(E(-60 + (i % 2) * 4)), p: again(58), need: T2, vil: E(58), I: Object.assign({ thirst: 29 }, OLD), bag: {} }).item; if (was && it !== was) n++; was = it; }
  return n;
}
ok(flips(LSRC) === 0, '⑥ 거리가 두세 걸음 출렁여도 칸이 안 바뀜', flips(LSRC));

console.log('\n미끼');
const bad = (a, b) => { const s = LB.swap(LSRC, a, b), g = all(s.src); return { n: s.n, src: s.src, red: CASES.filter((c, i) => g[i] !== c[2]).map((c) => c[0]) }; };
const m1 = bad('nf = onbNearFirst(I, q0)', 'nf = null'), m2 = bad("> ONB_NEAR_FLOOR.hunger + sp", '> -999'), m3 = bad('&& onbDropIdle(I, p, H)', '&& false'), m4 = bad('was = [go, f];', 'was = [0, 1];');
ok(m1.n === 1 && m1.red.length === 5, '미끼 ㉠ 견줌을 뺌(종전) → 먼저 가는 자리 다섯 빨강(빈터 위는 T2503 이 잡음) — 바꾼 자리 1곳', m1.red.length);
ok(m2.n === 1 && m2.red.length === 1 && /급한 단계로/.test(m2.red[0]), '미끼 ㉡ 몸 문을 뺌 → ① 빨강 — 바꾼 자리 1곳', J(m2.red));
ok(m3.n === 1 && m3.red.some((r) => /바로 곁/.test(r)), '미끼 ㉢ 곁의 불 앞에서도 내려놓기 → ④ 빨강 — 바꾼 자리 1곳', J(m3.red));
ok(m4.n === 1 && J(m4.red) === '["③ 촌장 70 · 물 48"]', '미끼 ㉣ 마을 거리를 안 견줌 → ③ 빨강 — 바꾼 자리 1곳', J(m4.red));
const m5 = LB.swap(LSRC, '(P.go ? 0 : ONB_LOT_PILE_SPARE) > left', '0 > 1e9'), m6 = LB.swap(LSRC, 'was[1] * (held ? 1.2 : 1)', 'was[1]');
ok(m5.n === 1 && J(pl(m5.src)) === '[true,true,true,true,true]', '미끼 ㉤ 남은 초를 안 봄(종전) → ⑤ 빨강 — 바꾼 자리 1곳', J(pl(m5.src)));
ok(m6.n === 1 && flips(m6.src) > 5, '미끼 ㉥ 붙들지 않음 → ⑥ 빨강 — 바꾼 자리 1곳', flips(m6.src));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
