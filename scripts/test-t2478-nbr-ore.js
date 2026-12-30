#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2478-nbr-ore.js — 이웃 마을의 광석 부탁: 제 마을 둘레에서 캐서 들고 간다 (T2478) ===
// ★왜 [지시 T2478 · 보고/T2474 2절] 겨울 농촌5 · 농촌22 는 채울 부탁이 없어 47 ~ 50분을 기다렸다. 이웃이 바라는 광석을 제 둘레에서 캐 가면 12 ~ 13분이다.
//   광석의 분은 서버에 물어야 안다 — 물음을 아끼는 문과 권하는 걸음을 함께 본다.
// 클라 칸(vm · 제품 글자 그대로 · 서버 0줄):
//   ① 권할 것이 없거나 15분 넘게 걸릴 때만 묻는다 · 15분 안의 일(제 마을 부탁 · 이웃 나무 · 마을 재료)이 있으면 안 묻는다 · 제 광석 답을 기다리는 동안 · 집 선 사람 · 끔도 안 묻는다
//   ② 답이 오면 권한다 — 곡괭이부터 → 광맥 → 다 캐면 그 마을로 → 납품(가려낸 꼴도) · 다 더해 30분을 넘거나 광맥이 없으면 안 권한다
//   ③ 분 = 곡괭이 만드는 몫 + 캔 것을 진 느린 걸음
//   ④ 물음 — 한 번 받은 답은 다시 안 묻는다 · 새 품목이 걸려도 같은 칸에서는 안 묻는다 · 제 마을 광석 답과 서로 밀지 않는다
//   ⑤ 나선 뒤 제 마을 부탁에 안 뒤집힌다 · 못 캐게 되면 그 부탁을 접는다
// 미끼: ㉠ 문을 늘 엶 → ① · ㉡ 30분 금을 뺌 → ② · ㉢ 진 짐을 안 셈 → ③ · ㉣ 받은 답을 안 믿음 → ④ · ㉤ 답을 제 마을 자리에 둠 → ④ · ㉥ 나선 것을 다시 셈함 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), WE = rd('public/water-e.js');
const VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();

function client(src, off) {
  const me = { x: 32016, y: 32016 }, CLK = { t: 1e6 }, sent = [], KO = { wood: '나무', stone: '돌', salt: '소금', ore_lead: '납 광석', lead: '납', ore_tin: '주석 광석', ore_copper: '구리 광석', twig: '잔가지', fiber: '풀', pickaxe: '곡괭이' };
  const X = { console, Math, JSON, Map, Set, WeakMap, URLSearchParams, location: { search: off ? '?T2478_NBR_ORE=0' : '' }, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, conns: new Map(), primaryZoneId: 'z', myAbsPredicted: { x: me.x, y: me.y },
    localStorage: { getItem: () => null, setItem() {} }, sendPrimary: (m) => sent.push(m), myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); vm.runInContext(WE, X);
  const TC = { bare: { twig: ['berry_bush'], fiber: ['reed'], pebble: ['rock'] }, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'mine', res: 'rock' } }, verbs: { chop: { ok: ['axe', 'crude_axe'], make: 'crude_axe', act: '나무를 벨' }, mine: { ok: ['pickaxe', 'crude_pick'], make: 'crude_pick', act: '돌을 캘' } } };
  const V = { 1: { x: me.x, y: me.y, name: '가' }, 2: { x: me.x + 9000, y: me.y, name: '나' } };
  const row = (item, n, o) => Object.assign({ item, remain: n, qty: n, rewItem: 'food', rewQty: 9, rewN: 9, give: item === 'ore_lead' ? ['ore_lead', 'lead'] : [item] }, o || {});
  const nb = (item, n, o) => Object.assign(row(item, n), { vid: 2, name: '나', dir: '동쪽', steps: 240, min: 2, way: true, ago: 1 }, o || {});
  const mem = () => vm.runInContext('({ matOn: onbMatOn, oreSaid: onbOreSaid, trip: onbTrip, tripNo: onbTripNo, tripAt: onbTripAt, askHeld: onbAskHeld })', X);
  const reset = () => { sent.length = 0; vm.runInContext('onbMatOn = false; onbOreSaid = null; onbTrip = null; onbTripAt = 0; onbAskHeld = null; for (const o of [onbTripNo, onbReach, onbReachAsk]) for (const k of Object.keys(o)) delete o[k];', X); };
  //   o: rows · nbr · at · bag · tools · near · I · lack · vein — 광석 물음 둘은 제품의 묻기 · 받기를 그대로 지난다
  const inp = (o) => { CLK.t += 1000; X.myAbsPredicted = o.pos || { x: me.x, y: me.y }; const at = o.at === undefined ? 1 : o.at, NR = Object.assign({ tree: 10, rock: 10, berry_bush: 10, reed: 10 }, o.near), B = Object.assign({ 1: { rows: o.rows || [], nbr: o.nbr || [] } }, o.boards);
    return Object.assign({ state: { vid: 1, contrib: 1, need: 3, firstDone: true }, greet: null, nearVid: at, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => KO[k] || k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, weights: { wood: 1, stone: 1, ore_lead: o.kg || 5 }, carry: { kg: 0, cap: 25, mv: 1, rest: 0 },
      recipes: { pickaxe: { cost: { wood: 3, stone: 5 } }, crude_axe: { cost: { pebble: 2, twig: 1, fiber: 2 } }, crude_pick: { cost: { pebble: 3, twig: 1, fiber: 2 } } }, bldRecipes: {}, cookRecipes: {}, foodFx: { food: { hunger: 40 } }, bodyNeed: { thirst: 0, hunger: 0, cold: 0 }, hunger: 90, fed: true, bag: Object.assign({ food: 3 }, o.bag),
      nearRes: (t) => { const k = t.find((x) => NR[x] != null); return k ? { x: me.x + NR[k] * 32, y: me.y, d: NR[k] * 32, type: k } : null; }, boardFood: () => null, fishWater: () => null, waterBy: () => null, winterOff: false, day: true, homeOwn: false, vvOpenFor: 1, vvLack: o.lack || [], vvNeed: null,
      tools: (o.tools || ['pickaxe']).map((type, i) => ({ id: `t${i}`, type, d: 9 })), held: 't0', myFire: { x: me.x, y: me.y, lit: true, hrs: 9 }, cookHere: true, boards: (v) => (B[v] ? { rows: B[v].rows || [], nbr: B[v].nbr || [], at: B[v].at || CLK.t } : null),
      reach: (k, it, vid, n, held) => { X.__R = [k, it, vid, n, held]; return k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: 240 } : k === 'vein' ? (o.vein || { ok: true, item: it, dir: '남쪽', steps: 12, around: false }) : k === 'ores+' ? vm.runInContext('typeof onbNbrOreGet === "function" ? onbNbrOreGet(null, ...__R.slice(1)) : null', X) : k === 'ores' ? vm.runInContext('__R[4] ? onbReach.ores || null : onbReachGet(null, "ores", ...__R.slice(1, 4))', X) : { ok: false }; } }, o.I || {}, mem()); };
  const go = (o) => { X.__I = inp(o); const p = vm.runInContext('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()', X) || {}; return { i: p.item, k: p.qItem, qv: p.qVid, deliver: !!p.deliver, trip: p.trip ? `${p.trip.vid}|${p.trip.item}${p.trip.back ? '|back' : ''}` : null, t: (p.guide || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('') }; };
  const asks = (it) => sent.filter((m) => m.kind === 'ores' && (it === undefined || m.item === it)).length;
  const say = (list, item) => { const m = sent.filter((q) => q.kind === 'ores' && (item === undefined || q.item === item)).pop(); if (!m) return; X.__M = { type: 'reach_hint', kind: 'ores', ok: true, item: m.item, vid: m.vid, x: X.myAbsPredicted.x, y: X.myAbsPredicted.y, gap: 1000, list }; vm.runInContext('onbReachTake(__M)', X); };
  const q = (walk, one) => ({ steps: walk * 120, walk, one, first: one, dug: 0 }), LEAD = [nb('ore_lead', 1)], r = {};
  const door = (o) => { reset(); go(o); return asks('ore_lead'); };
  // ①
  r.none = door({ nbr: LEAD }); r.long = door({ nbr: LEAD, rows: [row('wood', 900)], tools: ['pickaxe', 'axe'] }); r.near = door({ nbr: LEAD, rows: [row('wood', 1)], tools: ['pickaxe', 'axe'] }); r.trip = door({ nbr: LEAD.concat([nb('wood', 1)]), tools: ['pickaxe', 'axe'] });
  r.mat = door({ nbr: LEAD, lack: [{ name: '집', item: '나무', left: 2, ids: ['wood'] }], tools: ['pickaxe', 'axe'] }); r.hut = door({ nbr: LEAD, I: { homeOwn: true } }); r.vv = door({ nbr: LEAD, I: { vvOpenFor: null } });
  reset(); go({ nbr: LEAD, rows: [row('ore_copper', 1)] }); r.wait = [asks('ore_copper'), asks('ore_lead')]; say({ ore_copper: q(1, 40) }); go({ nbr: LEAD, rows: [row('ore_copper', 1)] }); r.wait.push(asks('ore_lead'));
  // ②
  const F = (list, o) => { reset(); go(Object.assign({ nbr: LEAD }, o)); say(list); return go(Object.assign({ nbr: LEAD }, o)); };
  r.tool = F({ ore_lead: q(1, 3) }, { tools: [] }); r.go = F({ ore_lead: q(1, 3) }); r.send = sent.find((m) => m.kind === 'ores');
  r.done = go({ nbr: LEAD, bag: { lead: 1 } }); r.give = go({ nbr: LEAD, at: 2, bag: { lead: 1 }, boards: { 2: { rows: [row('ore_lead', 1)], at: CLK.t + 5000 } } });
  r.slow = F({ ore_lead: q(1, 70) }).trip; r.no = F({ ore_lead: null }).trip; r.edge = [F({ ore_lead: q(1, 24) }).trip, F({ ore_lead: q(1, 24) }, { nbr: [nb('ore_lead', 1, { steps: 1200, min: 10 })] }).trip];
  // ③
  const sec = (o) => { reset(); X.__I = inp(Object.assign({ nbr: LEAD }, o)); vm.runInContext('onbNbrOre(Object.assign({}, __I, { askSrc: {} }), __I.boards(1).nbr, 1, [])', X); say({ ore_lead: q(2, 3) }); const L = vm.runInContext('onbNbrOre(Object.assign({}, __I, { askSrc: {} }), __I.boards(1).nbr, 1, [])', X); return L[0] ? L[0].sec : null; };
  try { r.sec = [sec({}), sec({ tools: [] }), sec({ kg: 60 })]; } catch (e) { r.sec = [0, 0, 0]; }
  // ④
  const far = { x: me.x + 640, y: me.y }, TIN = LEAD.concat([nb('ore_tin', 1)]);
  reset(); go({ nbr: LEAD }); say({ ore_lead: q(1, 70) }); CLK.t += 9e5; go({ nbr: LEAD }); go({ nbr: LEAD, pos: far }); r.once = asks(); go({ nbr: TIN }); r.same = asks(); go({ nbr: TIN, pos: far }); r.moved = asks();
  reset(); const OWN = { nbr: LEAD, rows: [row('ore_copper', 1)] }; go(OWN); say({ ore_copper: q(1, 40) }); go(OWN); say({ ore_lead: q(1, 3) }, 'ore_lead'); r.two = vm.runInContext('[onbReach.ores.item, (onbReach["ores+"] || {}).item]', X); r.twoGo = go(OWN).trip;
  // ⑤
  r.stay = [0, 1, 2].map(() => go(OWN).trip); r.stay.push(go(Object.assign({}, OWN, { rows: [row('ore_copper', 1), row('salt', 1)] })).trip);
  r.bad = F({ ore_lead: q(1, 3) }).trip; r.bad = [r.bad, go({ nbr: LEAD, vein: { ok: false, item: 'ore_lead' } }).trip, go({ nbr: LEAD, vein: { ok: false, item: 'ore_lead' } }).trip, Object.keys(mem().tripNo).join()];
  return r;
}
const T = {
  a: (r) => r.none === 1 && r.long === 1 && r.near === 0 && r.trip === 0 && r.mat === 0 && r.hut === 0 && r.vv === 0 && J(r.wait) === '[1,0,1]',
  b: (r) => r.tool.trip === '2|ore_lead' && /나 마을이 납 광석 1개를 구한다고/.test(r.tool.t) && /가 마을 둘레에서 캐서 들고 갑니다/.test(r.tool.t) && r.tool.qv === 2 && r.go.i === '나에 낼 납 광석 캐기' && /12걸음/.test(r.go.t) && r.send && r.send.vid === 1 && r.send.n.ore_lead === 1,
  b2: (r) => r.done.trip === '2|ore_lead' && r.done.i === '나 마을로 가기' && /다 가졌습니다/.test(r.done.t) && r.give.deliver && r.give.qv === 2,
  b3: (r) => r.slow === null && r.no === null && J(r.edge) === '["2|ore_lead",null]',
  c: (r) => r.sec[0] > 0 && r.sec[1] > r.sec[0] + 60 && r.sec[2] > r.sec[0] + 60,
  d: (r) => r.once === 1 && r.same === 1 && r.moved === 2,
  d2: (r) => J(r.two) === '["ore_copper","ore_lead"]' && r.twoGo === '2|ore_lead',
  e: (r) => r.stay.every((x) => x === '2|ore_lead') && r.bad[0] === '2|ore_lead' && r.bad[1] === '2|ore_lead|back' && r.bad[2] === null && r.bad[3] === '2|ore_lead',
};
const R = client(LSRC), OFF = client(LSRC, true);
console.log('\n=== 이웃 마을의 광석 부탁 (T2478) ===');
ok(T.a(R), '① 권할 것이 없거나 15분을 넘을 때만 물음 · 제 광석 답을 기다리는 동안 · 집 선 사람 · 마을 창 열기 앞은 안 물음', J([R.none, R.long, R.near, R.trip, R.mat, R.hut, R.vv, R.wait]));
ok(OFF.none === 0 && OFF.long === 0 && OFF.go.trip === null, '① 끔 — 묻지도 권하지도 않음', J([OFF.none, OFF.long, OFF.go.trip]));
ok(T.b(R), '② 곡괭이부터 · 있으면 광맥으로 · 물음에 제 마을과 모자란 수를 실음', J([R.tool.i, R.tool.t.slice(0, 60), R.go.i, R.go.t, R.send]));
ok(T.b2(R), '② 가려낸 납으로 다 채우면 그 마을로 가서 납품', J([R.done.i, R.give.i, R.give.deliver]));
ok(T.b3(R), '② 다 더해 30분을 넘거나(캐는 분만이 아니라) 광맥이 없으면 안 권함', J([R.slow, R.edge, R.no]));
ok(T.c(R), '③ 곡괭이가 없으면 만드는 몫 · 무거운 광석이면 느린 걸음만큼 더 걸림', J(R.sec.map(Math.round)));
ok(T.d(R), '④ 받은 답은 다시 안 묻고 · 새 품목도 같은 칸에서는 안 묻고 · 옮기면 한 번', J([R.once, R.same, R.moved]));
ok(T.d2(R), '④ 제 마을 광석 답과 서로 밀지 않음', J([R.two, R.twoGo]));
ok(T.e(R), '⑤ 나선 뒤 안 뒤집힘 · 광맥이 없다고 들으면 접음', J([R.stay, R.bad]));
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); let red = false; try { red = s.n === 1 && !f(client(s.src)); } catch (e) { red = false; } return [red, `${s.n}`]; };
let r;
r = bait('home, need, !onbNbrOreDoor(I, home, L))', 'home, need, false)', T.a); ok(r[0], '미끼 ㉠ 문을 늘 엶 → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('return c.sec <= ONB_NBR_ORE_MIN * 60;', 'return true;', T.b3); ok(r[0], '미끼 ㉡ 30분 금을 뺌 → ② 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('/ onbAskSlow(I, c.n * +((I.weights || {})[c.k] || 0));\n    return c.sec', ';\n    return c.sec', T.c); ok(r[0], '미끼 ㉢ 진 짐을 안 셈 → ③ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (held || (mine && mine.list && items', 'if (held || (0 && items', T.d); ok(r[0], '미끼 ㉣ 받은 답을 안 믿음 → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('  if (onbNbrOreTake(msg)) return;', '', T.d2); ok(r[0], '미끼 ㉤ 답을 제 마을 자리에 둠 → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (T) return R.filter(', 'if (T) return []; if (0) return R.filter(', T.e); ok(r[0], '미끼 ㉥ 나선 것을 셈에서 뺌 → ⑤ 빨강 — 바꾼 자리 1곳', r[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
