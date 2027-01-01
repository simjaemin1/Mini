#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2494-way-back.js — 빈터 없는 손님의 이웃 부탁에는 처음 마을로 돌아오는 걸음도 친다 (T2494) ===
// ★왜 [지시 T2494 · 보고/T2494] 겨울 광산4 손님은 마을 2걸음 곁 흑요석(다 더해 20분)을 두고 나무 15개를 내러 1,219걸음을 갔다 — 가는 셈만 하면 14분이라서. 빈터는 처음 마을에 있어 되걸어야 한다.
// 클라 칸(vm · 제품 글자 그대로 · 서버 0줄 · 손님 틀은 test-t2474-fast-ask.js 것):
//   ① 먼 이웃 나무 ↔ 제 마을 흑요석 — 겨울 광산4 의 수 그대로면 흑요석 · 이웃이 가까우면 이웃
//   ② 이웃끼리도 되걷는 몫까지 — 가까운 마을의 나무 60 이 120걸음 더 먼 마을의 나무 1 보다 먼저
//   ③ 집 선 사람 · 이웃에서 이웃으로 잇는 걸음은 종전 셈 그대로
//   ④ 거리를 늘려 가면 이웃 → 제 마을로 꼭 한 번 바뀐다 · 나선 길은 광맥을 모르는 자리에서 안 뒤집힌다
// 미끼: ㉠ 되걷는 몫을 0 으로 → ① · ㉡ 집 선 사람도 침 → ③ · ㉢ 제 마을 것과 견줄 때만 뺌 → ①
'use strict';
const path = require('path'), fs = require('fs'), LB = require('./lib-bait'), HF = path.join(__dirname, 'test-t2474-fast-ask.js'), J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const H = fs.readFileSync(HF, 'utf8'), cut = H.indexOf('  const one = (o, held) =>'); if (cut < 0) throw new Error('손님 틀 자리');
const M = { exports: {} }; new Function('require', '__dirname', 'module', H.slice(0, cut).replace(/^#!.*/, '') + '\n  return { X, vm, row, nb, reset, go, inp }; }\nmodule.exports = { client, LSRC };')(require, __dirname, M);
const { client, LSRC } = M.exports;
function run(src) {
  const { X, vm, row, nb, reset, go, inp } = client(src), one = (o, held, trip) => { reset(trip, held); const p = go(o); return p.trip || p.k; }, r = {};
  //   겨울 광산4: 나무 15 · 1,219걸음 · 흑요석 14.3분(걷기 2걸음) · 연장 없음
  const ORE = { ore_obsidian: { steps: 2, walk: 0.02, one: 14.3, first: 14.3, dug: 0 } }, G = (steps, o) => Object.assign({ rows: [row('ore_obsidian', 1)], nbr: [nb(2, steps, 'wood', 15)], ores: ORE, tools: ['crude_rod'] }, o);
  r.far = one(G(1219)); r.near = one(G(300));
  const N = [nb(2, 200, 'wood', 60), nb(3, 320, 'wood', 1)]; r.two = one({ nbr: N }); r.own = one({ nbr: N, I: { homeOwn: true } });
  X.__I = inp({}); r.ret = vm.runInContext('typeof onbTripRet === "function" ? [onbTripRet(__I, { steps: 100 }, 1) > 0, onbTripRet(__I, { steps: 100 }, 2), onbTripRet(Object.assign({}, __I, { homeOwn: true }), { steps: 100 }, 1)] : null', X);
  r.line = []; for (let s = 100; s <= 1500; s += 50) r.line.push(one(G(s)));
  r.go = one(G(1219, { at: null, ores: {} }), 't:2|wood', { vid: 2, name: '나', item: 'wood', n: 15, t: 5 });
  return r;
}
const T = { a: (r) => r.far === 'ore_obsidian' && r.near === '2|wood', b: (r) => r.two === '2|wood', c: (r) => r.own === '3|wood' && J(r.ret) === '[true,0,0]', d: (r) => r.line[0] === '2|wood' && r.line[r.line.length - 1] === 'ore_obsidian' && r.line.filter((x, i) => i && x !== r.line[i - 1]).length === 1 && r.go === '2|wood' };
const R = run(LSRC);
console.log('\n=== 이웃 부탁은 돌아오는 걸음까지 (T2494) ===');
ok(T.a(R), '① 1,219걸음 이웃 나무보다 제 마을 흑요석 · 300걸음이면 이웃', J([R.far, R.near]));
ok(T.b(R), '② 이웃끼리 — 120걸음 더 먼 마을의 나무 하나보다 가까운 마을의 나무 60', J(R.two));
ok(T.c(R), '③ 집 선 사람 · 이웃에서 이웃으로는 종전 셈', J([R.own, R.ret]));
ok(T.d(R), '④ 거리를 늘리면 꼭 한 번 바뀜 · 나선 길은 그대로', J([R.line.indexOf('ore_obsidian') * 50 + 100, R.go]));
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); let red = false; try { red = s.n === 1 && !f(run(s.src)); } catch (e) { red = false; } return [red, `${s.n}`]; };
let b = bait('(bare ? onbTripRet(I, c.r, from) : 0)', '0', T.a); ok(b[0], '미끼 ㉠ 되걷는 몫을 뺌 → ① 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('(onbNoLot(I, I.state) && from === I.state.vid ?', '(from === I.state.vid ?', T.c); ok(b[0], '미끼 ㉡ 집 선 사람도 침 → ③ 빨강 — 바꾼 자리 1곳', b[1]);
b = bait('trip: true, sec: t.all', 'trip: true, sec: t.sec', T.a); ok(b[0], '미끼 ㉢ 제 마을 것과 견줄 때 뺌 → ① 빨강 — 바꾼 자리 1곳', b[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
