#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2440-fire-memory.js — 제 모닥불 기억: 불에서 멀어져 건물이 목록에서 빠져도 「모닥불에 나무 3개」를 다시 안 시킴 (T2440) ===
// ★왜 [지시 T2440] 서버는 내 덩이에서 두 덩이 안의 건물만 보낸다. 봄 첫날 손님이 제 불에서 세 덩이째 금을 넘으면 불 칸이, 나무 쪽으로 돌아서면 마을 창 · 물가 칸이 서서 9분까지 오갔다(봄 광산4).
// 제품 입력(`onbFireIn` · `onbHomeGone`)과 칸(`onbNextPlan`)을 vm 에 그대로 올려 부른다. 덩이 크기 · 반지름은 서버 글자에서 읽는다.
//   ① 칸이 말한 쪽으로만 걷는 손님(불 → 마을 한복판): 불 칸이 안 서고 한 번에 닿음 · 배고픈 손님(물가로)도
//   ② 추위 무들이 있으면 종전대로 새 불 · 불을 한 번도 안 피웠으면 종전대로 불 먼저 · 불 창을 켠 판도 종전
//   ③ 헐림을 알리면 잊음 · 40걸음 안인데 안 보이면 잊음 · 남의 기억은 안 씀
//   ④ 굽는 불 고르기는 그대로 — 기억한 불은 `I.myFire` 로 안 나감
// 미끼: ㉠ 기억을 안 봄 → ① · ㉡ 헐려도 안 잊음 → ③ · ㉢ 추워도 기억을 봄 → ②
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LSRC = rd('public/client/70-lobby.js'), DW = require(path.join(ROOT, 'public/dir-word.js'));
const CH = +/const CHUNK_SIZE = (\d+);/.exec(rd('server/chunk.js'))[1], SEE = Math.ceil(+/const CHUNK_ACTIVE_RADIUS = (\d+);/.exec(rd('server/zone.js'))[1] / CH);
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i0 = s.indexOf('function vvJosa('), i1 = s.indexOf('\n}\n', i0); return s.slice(i0, i1 + 3); })();
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

function clientRun(src) {
  const C = 32, FIRE = { x: 100 * CH + 500, y: 100 * CH + 500 }, VILL = { x: FIRE.x + 110 * C, y: FIRE.y }, WATER = { x: FIRE.x + 120 * C, y: FIRE.y }, TREE = { x: FIRE.x + 70 * C, y: FIRE.y };   // 나무는 금 안쪽
  const el = () => ({ style: {}, dataset: {}, children: [], classList: { add() {}, remove() {}, contains: () => false }, appendChild: (c) => c, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  const Cx = { console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, document: { getElementById: () => null, createElement: el, body: el() }, innerWidth: 1440, innerHeight: 900, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'hanbando', myPlayerId: 'me', myAbsPredicted: { x: FIRE.x, y: FIRE.y } };
  vm.createContext(Cx); vm.runInContext(src, Cx, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, Cx); vm.runInContext(rd('public/water-e.js'), Cx);
  Cx.CL_BUILDING_SIZE = C; Cx.isTerrainBlockedAtAbs = () => false; Cx.isWaterAtAbs = () => false;
  const has = (k) => vm.runInContext(`typeof ${k} !== 'undefined'`, Cx), conn = { buildings: new Map(), meta: { worldOffsetX: 0, worldOffsetY: 0 } };
  const inSight = (p) => Math.max(Math.abs(Math.floor(p.x / CH) - Math.floor(FIRE.x / CH)), Math.abs(Math.floor(p.y / CH) - Math.floor(FIRE.y / CH))) <= SEE;
  let stands = true;
  const see = (p) => { Cx.myAbsPredicted = { x: p.x, y: p.y }; conn.buildings.clear(); if (stands && inSight(p)) conn.buildings.set('f1', { id: 'f1', type: 'campfire', x: FIRE.x, y: FIRE.y, ownerId: 'me' }); Cx.__c = conn; return has('onbFireIn') ? vm.runInContext('onbFireIn(__c)', Cx) : { myFire: vm.runInContext('onbMyFire(__c)', Cx) }; };
  const forget = () => { stands = true; Cx.myPlayerId = 'me'; if (has('onbFireSeen')) vm.runInContext('onbFireSeen = null', Cx); };
  const ko = { crude_rod: '막대 낚싯대', crude_axe: '조잡한 돌도끼', twig: '잔가지', fiber: '풀', wood: '나무', tree: '나무' };
  const base = (p, x) => { const o = Object.assign({ st: 0, cold: 0 }, x || {}), wet = Math.hypot(p.x - WATER.x, p.y - WATER.y) <= C;
    return Object.assign({ state: { vid: 1, need: 3, contrib: 0 }, greet: { vid: 1, lines: ['', '지금은 급한 일이 없네. 모닥불 곁에서 쉬게.'], quest: null }, nearVid: null, me: { x: p.x, y: p.y }, off: { x: 0, y: 0 }, anchor: () => ({ x: VILL.x, y: VILL.y, name: '광산4' }), itemKo: (k) => ko[k] || k, words: DW.dirWord, wordsCell: C, wordsNear: 10, foodFx: { food: { hunger: 50 } },
      toolCfg: { bare: { twig: ['berry_bush'] }, verbs: { chop: { ko: '나무 베기', act: '벨', ok: ['crude_axe'], make: 'crude_axe', gives: 'wood' } }, via: { wood: { verb: 'chop', res: 'tree' } } }, bodyNeed: { thirst: 0, hunger: o.st, cold: o.cold }, bag: { wood: 2 }, boardFood: () => null, idleAll: true, vvOpenFor: null,
      nearRes: (k) => (k && k.indexOf('tree') >= 0 ? { x: TREE.x, y: TREE.y, res: 'tree' } : null), recipes: { crude_rod: { cost: { twig: 1, fiber: 2 }, label: '막대 낚싯대' }, crude_axe: { cost: { twig: 1 }, label: '조잡한 돌도끼' } }, bldRecipes: { item_campfire: { wood: 3, _buildType: 'campfire' } }, cookRecipes: {},
      tools: [{ id: 'r', type: 'crude_rod', d: 25 }, { id: 'a', type: 'crude_axe', d: 25 }], held: o.st ? 'r' : 'a', fishWater: () => (wet ? { adj: true } : { adj: false, x: WATER.x, y: WATER.y }), winterOff: true, fed: true, hunger: 50, reach: () => ({ ok: false }) }, see(p), o); };
  const ask = (p, x) => { Cx.__I = base(p, x); const q = vm.runInContext('onbNextPlan(__I)', Cx); return { item: q ? q.item : '', t: ((q && q.guide) || []).map((g) => (g && g.k ? `[${g.k}]` : g)).join(''), target: q && q.target, fire: Cx.__I.myFire, was: Cx.__I.fireWas }; };
  const wood = (q) => /모닥불에 나무 3개가 듭니다/.test(q.t);
  // ① 칸이 말한 쪽으로 두 걸음씩 — 불 칸 = 금 안쪽 나무로 · 그 밖 = 마을(배고프면 물가)로
  const walk = (x) => { forget(); let p = { x: FIRE.x, y: FIRE.y }, turn = 0, last = null, k = 0; const G = x.st ? WATER : VILL;
    for (; k < 400 && Math.hypot(p.x - G.x, p.y - G.y) > C; k++) { const w = wood(ask(p, Object.assign({ held: wood(ask(p, x)) ? 'a' : x.st ? 'r' : 'a' }, x))), t = w ? TREE : G, d = Math.hypot(t.x - p.x, t.y - p.y) || 1, s = Math.min(2 * C, d); if (last != null && w !== last) turn++; last = w; p = { x: p.x + (t.x - p.x) / d * s, y: p.y + (t.y - p.y) / d * s }; }
    return { turn, k, there: Math.hypot(p.x - G.x, p.y - G.y) <= C }; };
  const r = {}, OUT = { x: FIRE.x + 100 * C, y: FIRE.y }, seen = (x, at) => { forget(); see(FIRE); return ask(at || OUT, x); };
  r.sight = [inSight(TREE), inSight(OUT)];
  r.walk = [walk({ st: 0 }), walk({ st: 1 })];
  // ② ③ ④
  r.cold = seen({ cold: 1 }); forget(); r.never = ask(OUT); r.cfg = seen({ fireCfg: { items: ['wood'] } }); r.out = seen({});
  forget(); see(FIRE); stands = false; vm.runInContext("onbHomeGone('f1')", Cx); r.gone = ask(OUT);
  forget(); see(FIRE); vm.runInContext("onbHomeGone('딴것')", Cx); r.other = ask(OUT);
  forget(); see(FIRE); stands = false; ask({ x: FIRE.x + 30 * C, y: FIRE.y }); r.near = ask(OUT);
  forget(); see(FIRE); Cx.myPlayerId = 'you'; r.you = ask(OUT);
  r.wood = {}; for (const k of ['cold', 'never', 'cfg', 'out', 'gone', 'other', 'near', 'you']) r.wood[k] = wood(r[k]);
  return r;
}
const T = {
  a: (r) => r.walk.every((w) => w.turn === 0 && w.there),
  b: (r) => r.wood.cold && r.wood.never && r.wood.cfg && !r.wood.out,
  c: (r) => r.wood.gone && !r.wood.other && r.wood.near && r.wood.you,
};
console.log('\n=== 제 모닥불 기억 (T2440) ===');
const R = clientRun(LSRC);
ok(R.sight[0] && !R.sight[1], '자리 — 나무는 불이 보이는 덩이 안 · 선 자리는 밖', `덩이 ${CH} px · 둘레 ${SEE}`);
ok(T.a(R), '① 불에서 마을 · 물가까지 — 칸이 한 번도 안 뒤집히고 닿음', JSON.stringify(R.walk));
ok(T.b(R), '② 추운 손님 · 불을 안 피운 손님 · 불 창을 켠 판은 종전대로 불 먼저', JSON.stringify(R.wood));
ok(T.c(R), '③ 헐리면 · 40걸음 안인데 안 보이면 · 딴 사람이면 잊음(딴 건물이 헐린 것은 그대로)', `헐린 뒤 「${R.gone.item}」 · 그대로 「${R.other.item}」`);
ok(R.out.fire === null && !!R.out.was, '④ 굽는 불 고르기는 그대로(기억한 불은 보이는 불로 안 침)', JSON.stringify(R.out.was));

console.log('\n미끼');
const B = { a: ['myFire) return I.myFire;\n  return (I.fireWas', 'myFire) return I.myFire;\n  return (false && I.fireWas'], b: ['if (onbFireSeen && onbFireSeen.id === id) onbFireSeen = null;', ''], c: ['&& !((((I.bodyNeed) || {}).cold | 0) >= 1)) ? I.fireWas', ') ? I.fireWas'] }, K = { a: 'a', b: 'c', c: 'b' };
const bait = (k) => { const n = LB.count(LSRC, B[k][0]); let red = false; if (n === 1) { try { red = !T[K[k]](clientRun(LSRC.replace(B[k][0], () => B[k][1]))); } catch (e) { red = false; } } return { n, red }; };   // 사본이 죽은 빨강은 안 셈
const ba = bait('a'), bb = bait('b'), bc = bait('c');
ok(ba.n === 1 && ba.red, '미끼 ㉠ 기억을 안 봄 → ① 빨강 — 바꾼 자리 1곳', `${ba.n}`);
ok(bb.n === 1 && bb.red, '미끼 ㉡ 헐려도 안 잊음 → ③ 빨강 — 바꾼 자리 1곳', `${bb.n}`);
ok(bc.n === 1 && bc.red, '미끼 ㉢ 추워도 기억을 봄 → ② 빨강 — 바꾼 자리 1곳', `${bc.n}`);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
