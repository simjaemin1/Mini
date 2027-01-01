#!/usr/bin/env node
// @regress
// @bait 7
// === scripts/test-t2495-filled-ask.js — 다 채운 이웃 부탁을 또 지고 가지 않는다 · 날이 바뀌었으면 떠나기 전에 다시 듣는다 (T2495) ===
// ★왜 [지시 T2495 · 보고/T2494 7절] 겨울 광산4 는 어촌10 에 나무 12개를 내고 집을 지은 뒤, 내기 전에 들은 제 마을 게시판을 그대로 읽어 같은 나무를 다시 지고 갔다(두 판 다 · 11 ~ 17분).
// 클라 칸(vm · 제품 글자 그대로 · 서버 0줄 · 손님 틀은 test-t2474-fast-ask.js 것):
//   ① 이웃 판을 나중에 봤고 그 부탁이 없으면 안 권함 · 일부만 찼으면 남은 몫만 · 다른 이웃은 그대로
//   ② 제 마을 판을 다시 들었고 거기 걸려 있으면(정말 다시 걸림) 권함 · 안 가 본 이웃은 그대로 · 낸 앞에 본 이웃 판은 안 씀
//   ③ 내는 걸음 → 빈터 문이 열려 다녀온 걸음이 지워짐 → 집 선 뒤까지 이어서
//   ④ 들은 뒤 날이 바뀌었으면 떠나기 전에 제 마을부터 · 다시 들었으면 떠남 · 제 마을 광석이 더 빠르면 그대로 그 광석
//   ⑤ 아직 제 마을에 섰고 새 날 게시판을 들었으면 다시 고름 · 같은 날이거나 이미 나섰으면 그대로
//   ⑥ 집 선 사람 — 권하던 광석이 15분을 1분 안으로 넘으면 그대로 · 더 넘거나 안 권하던 것이면 다시 듣기 · 다시 듣기로 넘어간 뒤에는 15분 안이라야 돌아옴
// 미끼: ㉠ 이웃 판을 안 봄 → ① · ㉡ 언제 본 판이든 씀 → ② · ㉢ 남은 몫을 안 옮김 → ① · ㉣ 떠나기 전에 안 들음 → ④ · ㉤ 새 날에도 안 고침 → ⑤ · ㉥ 권하던 광석을 안 붙듦 → ⑥ · ㉦ 넘어간 뒤에도 안 놓음 → ⑥
'use strict';
const path = require('path'), fs = require('fs'), LB = require('./lib-bait'), HF = path.join(__dirname, 'test-t2474-fast-ask.js'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const H = fs.readFileSync(HF, 'utf8'), cut = H.indexOf('  const one = (o, held) =>'); if (cut < 0) throw new Error('손님 틀 자리');
const M = { exports: {} }; new Function('require', '__dirname', 'module', H.slice(0, cut).replace(/^#!.*/, '') + '\n  return { X, vm, row, nb, reset, go, inp }; }\nmodule.exports = { client, LSRC };')(require, __dirname, M);
const { client, LSRC } = M.exports;
function run(src) {
  const { X, vm, row, nb, reset, go } = client(src), r = {}, one = (o, trip, held) => { reset(trip, held); return go(o); }, trip = () => vm.runInContext('onbTrip', X);
  const OWN = { homeOwn: true, state: { vid: 1, contrib: 1, need: 1, firstDone: true, lotOk: true } }, W = [nb(2, 700, 'wood', 12)];
  const brd = (nbr, at, two, at2) => Object.assign({ 1: { rows: [], nbr, at } }, two ? { 2: { rows: two, nbr: [], at: at2 } } : {}), g = (nbr, at, two, at2, I) => { const p = one({ boards: brd(nbr, at, two, at2), I: I || OWN }), t = trip(); return p.trip ? `${p.trip} ${t && t.n}` : null; };
  r.filled = g(W, 1000, [], 2000); r.part = g(W, 1000, [row('wood', 5, { qty: 12 })], 2000); r.other = g([nb(2, 700, 'wood', 12), nb(3, 800, 'wood', 3)], 1000, [], 2000); r.guest = g(W, 1000, [], 2000, {});
  r.again = g(W, 3000, [], 2000); r.never = g(W, 1000); r.before = g(W, 2000, [], 1000);
  //   ③ 빈터 없는 손님이 이웃에서 냄 → 문이 열림 → 집
  reset({ vid: 2, name: '나', item: 'wood', n: 12, t: 1500 });
  r.flow = [go({ at: 2, bag: { wood: 12 }, boards: brd(W, 1000, [row('wood', 12)], 1600) })]; go({ at: 2, boards: brd(W, 1000, [], 2000), I: { state: Object.assign({}, OWN.state) } }); r.flow.push(trip(), go({ boards: brd(W, 1000, [], 2000), I: OWN }).trip);
  //   ④
  const hd = (day, mine) => ({ heard: { day, of: { 1: { day: mine, no: 0 } } } }), day = (d, m, o) => one(Object.assign({ nbr: W, I: hd(d, m) }, o)).i, ORE = { ore_copper: { steps: 2, walk: 0.1, one: 1, first: 1, dug: 0 } };
  r.day = [day(320, 319), day(320, 320), day(320, 319, { I: Object.assign({}, OWN, hd(320, 319)) })]; r.ore = one({ rows: [row('ore_copper', 1)], nbr: [nb(2, 900, 'wood', 90)], ores: ORE, I: hd(320, 319) }).k;
  //   ⑤ 먼 이웃을 권받은 채 하루가 지났다 — 새 판에는 가까운 것이 걸렸다
  const two = [nb(2, 1200, 'wood', 12), nb(3, 200, 'wood', 1)], T0 = { vid: 2, name: '나', item: 'wood', n: 12, t: 5, hd: 319 }, sel = (o) => { reset(Object.assign({}, T0)); go(o); return go(o).trip; };
  r.re = sel({ nbr: two, I: hd(320, 320) }); r.same = sel({ nbr: two, I: hd(319, 319) }); r.out = sel({ nbr: two, at: null, I: hd(320, 320) });
  //   ⑥
  const far = (walk) => go({ rows: [row('ore_copper', 1)], ores: { ore_copper: { steps: 9, walk, one: 1, first: 1, dug: 0 } }, I: Object.assign({}, OWN, hd(320, 319)) }), nm = (p) => (p.k === 'ore_copper' ? 'ore' : p.i);
  const seq = (...w) => { reset(null, null); return w.map((x) => nm(far(x))).join(' → '); };
  r.hold = seq(13.9, 14.3, 13.9, 14.8); r.drop = seq(13.9, 15.5, 14.5, 13.9); r.cold = seq(14.3, 14.3);
  return r;
}
const T = { a: (r) => r.filled === null && r.guest === null && r.part === '2|wood 5' && r.other === '3|wood 3', b: (r) => r.again === '2|wood 12' && r.never === '2|wood 12' && r.before === '2|wood 12', c: (r) => r.flow[0].deliver && r.flow[1] === null && r.flow[2] === null,
  d: (r) => r.day[0] === '촌장에게 다시 가 보기' && r.day[2] === '촌장에게 다시 가 보기' && /^이웃 마을 부탁|나 마을로 가기|나에 낼/.test(r.day[1]) && r.ore === 'ore_copper', e: (r) => r.re === '3|wood' && r.same === '2|wood' && r.out === '2|wood',
  f: (r) => r.hold === 'ore → ore → ore → ore' && r.drop === 'ore → 촌장에게 다시 가 보기 → 촌장에게 다시 가 보기 → ore' && r.cold === '촌장에게 다시 가 보기 → 촌장에게 다시 가 보기' };
const R = run(LSRC);
console.log('\n=== 채운 이웃 부탁은 다시 안 지고 간다 (T2495) ===');
ok(T.a(R), '① 나중에 본 이웃 판에 없으면 안 권함 · 일부 찼으면 남은 5개 · 다른 이웃은 그대로', J([R.filled, R.guest, R.part, R.other]));
ok(T.b(R), '② 제 마을에서 다시 들은 부탁은 권함 · 안 가 본 이웃 · 먼저 본 이웃 판', J([R.again, R.never, R.before]));
ok(T.c(R), '③ 내기 → 빈터 문 → 집 선 뒤에도 같은 나무를 안 권함', J([R.flow[0].i, R.flow[1], R.flow[2]]));
ok(T.d(R), '④ 날이 바뀌었으면 떠나기 전에 다시 듣기 · 들었으면 떠남 · 더 빠른 제 마을 광석은 그대로', J([R.day, R.ore]));
ok(T.e(R), '⑤ 제 마을에서 새 날 판을 들으면 다시 고름 · 같은 날 · 나선 뒤는 그대로', J([R.re, R.same, R.out]));
ok(T.f(R), '⑥ 권하던 광석은 15분 금에서 안 뒤집힘 · 1분 넘게 멀어지면 놓고 · 놓은 뒤는 15분 안이라야', J([R.hold, R.drop, R.cold]));
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); let red = false; try { red = s.n === 1 && !f(run(s.src)); } catch (e) { red = false; } return [red, `${s.n}`]; };
let b = bait('if (!b || !(b.at > hb.at)) return r;', 'return r;', T.a); ok(b[0], '미끼 ㉠ 이웃 판을 안 봄 → ① 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('if (!b || !(b.at > hb.at)) return r;', 'if (!b) return r;', T.b); ok(b[0], '미끼 ㉡ 언제 본 판이든 씀 → ② 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('Object.assign({}, r, { remain: n }, q.rewN', 'Object.assign({}, r, {}, q.rewN', T.a); ok(b[0], '미끼 ㉢ 남은 몫을 안 옮김 → ① 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('const aa = go.length ? onbAskAgain(I, s) : null;', 'const aa = null;', T.d); ok(b[0], '미끼 ㉣ 떠나기 전에 안 들음 → ④ 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('I.nearVid === home && hd !== onbTrip.hd)', 'false)', T.e); ok(b[0], '미끼 ㉤ 새 날에도 안 고침 → ⑤ 빨강 — 바꾼 자리 1곳', b[1]);
b = bait("(I.askHeld === `o:${c.r.item}` ? ONB_ASK_KEEP / 60 : 0)", '0', T.f); ok(b[0], '미끼 ㉥ 권하던 광석을 안 붙듦 → ⑥ 빨강 — 바꾼 자리 1곳', b[1]);
b = bait("(p.askAgain || p.stage === 'rest')) onbAskHeld = null;", 'false) onbAskHeld = null;', T.f); ok(b[0], '미끼 ㉦ 넘어간 뒤에도 안 놓음 → ⑥ 빨강 — 바꾼 자리 1곳', b[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
