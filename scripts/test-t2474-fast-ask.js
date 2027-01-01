#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2474-fast-ask.js — 첫 부탁은 빨리 끝날 것부터 · 못 대는 부탁이면 이웃으로 · 이웃 물고기 (T2474) ===
// ★왜 [지시 T2474 · 보고/T2472] 제 게시판에 소금 · 가죽만 걸린 마을은 이웃을 안 말해 할 일을 못 받았고(가을 · 겨울 다섯 마을), 이웃 물고기는 아예 안 권했고, 가까운 순으로만 골라 가을 어촌8 이 42분 걸렸다.
// 클라 칸(vm · 제품 글자 그대로 · 서버 0줄):
//   ① 제 마을 부탁이 소금 · 가죽 · 고기뿐 → 이웃 부탁 · 이웃도 없으면 종전 글 그대로 · 소금 항아리를 가졌으면 소금 그대로
//   ② 이웃 물고기 — 제 마을 물이 더 가까우면 낚아 들고 감 · 그 마을 물이 더 가까우면 가서 낚음 · 여러 종을 섞어도 모인 것으로 침 · 낚을 물이 없으면 안 권함
//   ③ 총 분 — 가까운 마을의 많은 나무보다 조금 먼 마을의 나무 하나 · 제 마을 부탁끼리도 · 제 마을과 이웃도 · 이웃 광석은 안 권함
//   ④ 붙들기 — 몇 초 차이로는 안 바꾸고, 1분 넘게 빠르면 바꾼다 · 그려진 칸이 붙들 것을 적는다
//   ⑤ 집 선 사람은 물고기를 들고 나서지 않는다(가방의 물고기를 구우라는 칸이 앞) · 같은 덤불까지 두 번 걷는 것으로 세지 않는다
// 미끼: ㉠ 못 대는 부탁을 안 가림 → ① · ㉡ 이웃 물고기를 뺌 → ② · ㉢ 빨리 끝날 차례를 뺌 → ③ · ㉣ 붙들기를 뺌 → ④ · ㉤ 집 선 사람도 들고 나섬 → ⑤ · ㉥ 들른 자리를 안 적음 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), WE = rd('public/water-e.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();

function client(src) {
  const me = { x: 32016, y: 32016 }, CLK = { t: 1e6 }, KO = { wood: '나무', stone: '돌', fish: '물고기', salt: '소금', hide: '가죽', meat: '고기', ore_copper: '구리 광석', twig: '잔가지', fiber: '풀' };
  const X = { console, Math, JSON, Map, Set, WeakMap, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary() {}, myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(WE, X);
  const TC = { bare: { twig: ['berry_bush'], fiber: ['reed'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'mine', res: 'rock' } }, verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, mine: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
  const V = { 1: { x: me.x, y: me.y, name: '가' }, 2: { x: me.x + 9000, y: me.y, name: '나' }, 3: { x: me.x, y: me.y + 9000, name: '다' } }, FISH = ['fish', 'minnow', 'carp'];
  const row = (item, n, o) => Object.assign({ item, remain: n, qty: n, rewItem: 'food', rewQty: 9, rewN: 9, give: item === 'fish' ? FISH : [item] }, o || {});
  const nb = (vid, steps, item, n, o) => Object.assign(row(item, n), { vid, name: V[vid].name, dir: '동쪽', steps, min: Math.round(steps / 120), way: true, ago: 1 }, o || {});
  const mem = () => vm.runInContext('({ matOn: onbMatOn, oreSaid: onbOreSaid, trip: onbTrip, tripNo: onbTripNo, tripAt: onbTripAt, askHeld: typeof onbAskHeld === "undefined" ? null : onbAskHeld })', X);
  const reset = (trip, held) => { X.__T = trip || null; X.__H = held || null; vm.runInContext('onbMatOn = false; onbOreSaid = null; onbTrip = __T; onbTripAt = 0; for (const k of Object.keys(onbTripNo)) delete onbTripNo[k]; if (typeof onbAskHeld !== "undefined") onbAskHeld = __H;', X); };
  //   o: rows · nbr(제 마을 판) · at(선 마을) · bag · tools · near { 자연물: 걸음 } · sea(보이는 물 걸음 | null) · by { 마을: 물 걸음 } · I
  const inp = (o) => { CLK.t += 1000; const at = o.at === undefined ? 1 : o.at, NR = Object.assign({ tree: 10, rock: 10, berry_bush: 10, reed: 10 }, o.near), sea = o.sea === undefined ? 5 : o.sea, B = Object.assign({ 1: { rows: o.rows || [], nbr: o.nbr || [] } }, o.boards);
    return Object.assign({ state: { vid: 1, contrib: 1, need: 3, firstDone: true }, greet: null, nearVid: at, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, weights: { wood: 1, stone: 1 }, carry: { kg: 0, cap: 25, mv: 1, rest: 0 },
      recipes: { pickaxe: { cost: { wood: 3, stone: 5 } }, crude_rod: { label: '막대 낚싯대', cost: { twig: 2, fiber: 1 } }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } }, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 40 } }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 90, fed: true, bag: Object.assign({ food: 3 }, o.bag),
      nearRes: (t) => { const k = t.find((x) => NR[x] != null); return k ? { x: me.x + NR[k] * 32, y: me.y, d: NR[k] * 32, type: k } : null; }, boardFood: () => null, fishWater: () => (sea == null ? null : sea ? { adj: false, x: me.x + sea * 32, y: me.y, d: sea * 32 } : { adj: true }), waterBy: (v) => (o.by || {})[v] == null ? null : o.by[v], winterOff: false, day: true, homeOwn: false, vvOpenFor: 1, vvLack: [], vvNeed: null,
      tools: (o.tools || ['axe', 'pickaxe', 'crude_rod']).map((type, i) => ({ id: `t${i}`, type, d: 9 })), held: 't0', myFire: { x: me.x, y: me.y, lit: true, hrs: 9 }, cookHere: true, boards: (v) => (B[v] ? { rows: B[v].rows || [], nbr: B[v].nbr || [], at: B[v].at || CLK.t } : null),
      reach: (k, it) => (k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: 321 } : k === 'ores' ? (o.ores ? { ok: true, item: it, list: o.ores } : null) : k === 'vein' ? { ok: true, item: it, dir: '남쪽', steps: 12, around: false } : { ok: false }) }, o.I || {}, mem()); };
  const go = (o) => { X.__I = inp(o); const p = vm.runInContext('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()', X) || {}; return { i: p.item, k: p.qItem, deliver: !!p.deliver, trip: p.trip && !p.trip.back ? `${p.trip.vid}|${p.trip.item}${p.trip.side ? '|' + p.trip.side : ''}` : null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const one = (o, held) => { reset(null, held); return go(o); }, tr = (o, held) => one(o, held).trip, r = {};
  // ①
  const W2 = [nb(2, 240, 'wood', 2)]; r.hard = ['salt', 'hide', 'meat'].map((k) => tr({ rows: [row(k, 1)], nbr: W2 }));
  r.hardNone = ['salt', 'hide'].map((k) => { const p = one({ rows: [row(k, 1)] }); return [p.trip, p.k, p.t.length > 20]; }); r.salt = one({ rows: [row('salt', 1)], nbr: W2, bag: { salt: 1 } });
  // ②
  const F2 = [nb(2, 240, 'fish', 2)]; one({ nbr: F2, sea: 5, by: { 2: 40 } }); r.fHome = go({ nbr: F2, sea: 5, by: { 2: 40 } }); r.fThere = one({ nbr: F2, sea: 40, by: { 2: 5 } }); r.fNone = tr({ nbr: F2, sea: null, by: {} });
  reset(null); go({ nbr: F2, sea: 5, by: { 2: 40 } }); r.fMix = go({ nbr: F2, sea: 5, by: { 2: 40 }, bag: { minnow: 1, carp: 1 } });
  reset({ vid: 2, name: '나', item: 'fish', n: 2, t: 5, fish: FISH, side: 'there' }); r.fAt = go({ at: 2, sea: 5, boards: { 2: { rows: [row('fish', 2)] } } }); r.fGive = go({ at: 2, sea: 5, bag: { minnow: 1, carp: 1 }, boards: { 2: { rows: [row('fish', 2)] } } });
  // ③
  const N3 = [nb(2, 200, 'wood', 120), nb(3, 320, 'wood', 1)]; r.sum = tr({ nbr: N3 });
  r.own = [one({ rows: [row('stone', 1), row('wood', 1)], near: { rock: 200, tree: 5 } }).k, one({ rows: [row('stone', 1), row('wood', 1)], near: { rock: 5, tree: 200 } }).k];
  r.mix = [tr({ rows: [row('wood', 90)], nbr: [nb(2, 60, 'stone', 1)] }), one({ rows: [row('wood', 1)], nbr: [nb(2, 600, 'stone', 1)] }).k];
  const ORE = { ore_copper: { steps: 40, walk: 0.3, one: 30, first: 30, dug: 0 } }; r.ore = [tr({ rows: [row('ore_copper', 1)], nbr: [nb(2, 240, 'wood', 1)], ores: ORE }), one({ rows: [row('ore_copper', 1)], nbr: [nb(2, 900, 'wood', 90)], ores: { ore_copper: Object.assign({}, ORE.ore_copper, { one: 1, first: 1 }) } }).k, tr({ nbr: [nb(2, 60, 'ore_copper', 1)] })];
  // ④ 둘 사이가 몇 초
  const N4 = [nb(2, 240, 'wood', 1), nb(3, 260, 'stone', 1)], O4 = { rows: [row('wood', 1), row('stone', 1)], near: { tree: 10, rock: 30 } }; r.keep = [one(O4).k, one(O4, 'o:stone').k, one(Object.assign({}, O4, { near: { tree: 10, rock: 200 } }), 'o:stone').k];
  one(O4); r.note = mem().askHeld; one({ nbr: N4 }); r.note2 = mem().askHeld;
  // ⑤
  const H = { nbr: F2, sea: 5, by: { 2: 40 }, I: { homeOwn: true } }; r.home = [tr(H), tr(Object.assign({}, H, { I: {} }))];
  X.__I = inp({ tools: [], near: { reed: 100, berry_bush: 1, rock: 1, tree: 1 } }); try { r.twice = vm.runInContext('(() => { const I = Object.assign({}, __I, { askSrc: {} }); return onbAskTool(I, "pickaxe", {}); })()', X); } catch (e) { r.twice = null; }
  return r;
}
const T = {
  a: (r) => r.hard.every((x) => x === '2|wood') && r.hardNone.every((q) => q[0] === null && q[2]) && r.salt.k === 'salt' && r.salt.deliver,
  b: (r) => r.fHome.trip === '2|fish|home' && /나 마을 부탁입니다/.test(r.fHome.t) && /낚으면 그 마을로 들고 갑니다/.test(r.fHome.t) && r.fThere.trip === '2|fish|there' && r.fThere.i === '이웃 마을 부탁 — 나' && r.fNone === null,
  b2: (r) => r.fMix.trip === '2|fish|home' && !/낚기/.test(r.fMix.i) && r.fAt.k === 'fish' && !r.fAt.deliver && /나 마을 부탁입니다/.test(r.fAt.t) && r.fGive.deliver,
  c: (r) => r.sum === '3|wood' && J(r.own) === '["wood","stone"]' && r.mix[0] === '2|stone' && r.mix[1] === 'wood',
  c2: (r) => r.ore[0] === '2|wood' && r.ore[1] === 'ore_copper' && r.ore[2] === null,
  d: (r) => J(r.keep) === '["wood","stone","wood"]' && r.note === 'o:wood' && r.note2 === 't:2|wood',
  e: (r) => r.home[0] === '2|fish|there' && r.home[1] === '2|fish|home',
  e2: (r) => r.twice > 100 && r.twice < 180,   // 갈대밭 100걸음(50초)을 한 번만
};
const R = client(LSRC);
console.log('\n=== 첫 부탁은 빨리 끝날 것부터 (T2474) ===');
ok(T.a(R), '① 소금 · 가죽 · 고기뿐이면 이웃 부탁 · 이웃도 없으면 종전 글 · 소금을 가졌으면 그대로 납품', J([R.hard, R.hardNone, R.salt.i]));
ok(T.b(R), '② 이웃 물고기 — 물이 더 가까운 쪽에서 낚음 · 낚을 물을 모르면 안 권함', J([R.fHome.trip, R.fHome.i, R.fHome.t, R.fThere.trip, R.fThere.i, R.fNone]));
ok(T.b2(R), '② 두 종을 섞어 채워도 떠나고 · 그 마을에서도 낚아 · 섞인 것으로 납품', J([R.fMix.i, R.fAt.i, R.fGive.i]));
ok(T.c(R), '③ 총 분 — 가까운 마을 나무 120 보다 조금 먼 마을 나무 1 · 제 마을 것끼리 · 제 마을 ↔ 이웃', J([R.sum, R.own, R.mix]));
ok(T.c2(R), '③ 오래 걸리는 제 광석보다 이웃 나무 · 금방 캘 광석은 그대로 · 이웃 광석은 안 권함', J(R.ore));
ok(T.d(R), '④ 몇 초 차이로는 안 바꾸고 1분 넘게 빠르면 바꿈 · 그려진 칸이 적음', J([R.keep, R.note, R.note2]));
ok(T.e(R), '⑤ 집 선 사람은 물고기를 들고 나서지 않음', J(R.home));
ok(T.e2(R), '⑤ 한 부탁 안에서 같은 자리까지 두 번 걷는 것으로 세지 않음', `${Math.round(R.twice)}초`);
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); let red = false; try { red = s.n === 1 && !f(client(s.src)); } catch (e) { red = false; } return [red, `${s.n}`]; };
let r;
r = bait('if (no && ctx && onbAskHard(I, q))', 'if (0 && onbAskHard(I, q))', T.a); ok(r[0], '미끼 ㉠ 못 대는 부탁을 안 가림 → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('  if (c.fish) {\n    const g = onbAskFish(', '  if (c.fish) return null; if (c.fish) {\n    const g = onbAskFish(', T.b); ok(r[0], '미끼 ㉡ 이웃 물고기를 뺌 → ② 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('L.sort((a, b) => (a.all === b.all ? 0 : a.all - b.all) || (a.r.steps', 'L.sort((a, b) => (a.r.steps', T.c); ok(r[0], '미끼 ㉢ 빨리 끝날 차례를 뺌(가까운 순) → ③ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('(c.key === held ? ONB_ASK_KEEP : 0)', '0', T.d); ok(r[0], '미끼 ㉣ 붙들기를 뺌 → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('const a = I.homeOwn ? null : onbAskWater(I)', 'const a = onbAskWater(I)', T.e); ok(r[0], '미끼 ㉤ 집 선 사람도 들고 나섬 → ⑤ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('const go = J[at] ? 0 :', 'const go =', T.e2); ok(r[0], '미끼 ㉥ 들른 자리를 안 적음 → ⑤ 빨강 — 바꾼 자리 1곳', r[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
