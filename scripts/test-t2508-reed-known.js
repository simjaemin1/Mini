#!/usr/bin/env node
// @regress
// @bait 10
// === scripts/test-t2508-reed-known.js — 마을 사이 들판에서도 아는 갈대 물가 쪽을 말한다 (T2508) ===
// ★왜 [지시 T2508 · 보고/T2504 안 고친 흠] 겨울 임업2 손님이 터 나무를 지고 돌괭이에 들 풀 둘이 없는데, 마을 사이라 서버가 칸 물음을 안 받자(`out`) 칸이 "조금 걸어 보십시오"라고만 했다.
//   손님은 아는 갈대의 반대쪽으로 282걸음을 헤맸고, 그사이 식은 몸을 터 나무로 데운 뒤 나무를 베러 그 길을 되돌아왔다.
// 제품 칸(`onbReachTake` · `onbReedNote` · `onbReedKnown` · `onbReedFar` · 입력 두 줄)을 vm 에 그대로 올려 부른다. 시계는 하네스가 준다.
//   ① 아까 들은 답 · 직접 벤 자리 → 그 쪽 · 걸음  ② 둘이면 가까운 것 · 다 벤 칸은 3분 건너뜀  ③ 그 자리에 오면 잊고 · 모르면 빈터 쪽 · 빈터도 모르거나 제 터를 잡았으면 종전 글
//   ④ 서버가 답하는 곳(있음 · 없음) · 산딸기 철은 종전 그대로  ⑤ 아까 답을 읽는 칸(`reedWas`)도 아는 갈대로
// 미끼: ㉠ 종전(답 대신 안 씀) → ① · ㉡ 들은 답을 안 적음 → ① · ㉢ 벤 자리를 안 적음 → ① · ㉣ 늦게 안 것을 고름 → ② · ㉤ 다 벤 칸을 안 건너뜀 → ② · ㉥ 와서도 안 잊음 → ③ · ㉦ 빈터를 안 말함 → ③ · ㉩ 제 터를 잡아도 빈터 → ③ · ㉧ "없음"에도 대신함 → ④ · ㉨ `reedWas` 를 안 고침 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = JSON.stringify, DW = require(path.join(ROOT, 'public/dir-word.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const LSRC = rd('public/client/70-lobby.js'), VVJ = (() => { const s = rd('public/client/52-v-village-view.js'), i = s.indexOf('function vvJosa('); return s.slice(i, s.indexOf('\n}\n', i) + 3); })();
const OX = 64000, OY = 96000, P = (x, y) => ({ x: (x + 0.5) * 32, y: (y + 0.5) * 32 });   // P = 존 안 칸 → 존 px
function client(src) {
  const me = { x: 0, y: 0 }, CLK = { t: 1e9 }, at = (x, y) => { const q = P(x, y); me.x = q.x + OX; me.y = q.y + OY; };
  const X = { console, Math, JSON, Map, Set, WeakMap, URLSearchParams, location: { search: '' }, Date: class extends Date { static now() { return CLK.t; } }, document: { getElementById: () => null, createElement: () => ({ style: {}, classList: { add() {} } }), body: {} }, uiCfg: {}, window: {}, DirWord: DW,
    conns: new Map([['z', { meta: { worldOffsetX: OX, worldOffsetY: OY } }]]), primaryZoneId: 'z', myAbsPredicted: me, localStorage: { getItem: () => null, setItem() {} }, sendPrimary: () => {}, myPlayerId: 'me', CL_BUILDING_SIZE: 32, isTerrainBlockedAtAbs: () => false, isWaterAtAbs: () => false };
  vm.createContext(X); vm.runInContext(src, X, { filename: 'public/client/70-lobby.js' }); vm.runInContext(VVJ, X); const run = (s) => vm.runInContext(s, X);
  //   제품이 입력에 싣는 그 글 그대로(없으면 안 실린다)
  const inp = (k) => run('(() => { const c = conns.get("z"); return ' + ((new RegExp('^ {4}' + k + ': (\\(\\) => .*?),   \\/\\/ .*★\\[T', 'm').exec(src) || [])[1] || 'undefined') + '; })()');
  const take = (o) => { X.__m = Object.assign({ type: 'reach', kind: 'reed' }, o); run('onbReachTake(__m)'); }, OUT = () => take({ ok: false, out: true, x: me.x - OX, y: me.y - OY });
  const yes = (x, y) => { const q = P(x, y); take({ ok: true, x: me.x - OX, y: me.y - OY, ex: q.x, ey: q.y, steps: 9, dir: '북쪽' }); }, cut = () => run('onbReedNote("갈대 군락에서 풀 1개를 주웠습니다.")');
  const fresh = () => { CLK.t += 1e6; run('if (typeof onbReeds !== "undefined") onbReeds.clear(); onbReedDry.clear(); delete onbReach.reed;'); };
  const say = (o) => { X.__I = Object.assign({ me, off: { x: OX, y: OY }, winterOff: true, itemKo: () => '풀', words: DW.dirWord, wordsCell: 32, wordsNear: 1, state: { vid: 1 }, reach: (k) => (k === 'lot' ? (o && o.lotA) || null : run('onbReach.reed') || null), reedKnown: inp('reedKnown') }, o || {}); return (run('onbReedFar(__I, (k) => ({ k }), { item: "fiber", reed: true, at: null })') || ['(칸 없음)']).map((q) => (q && q.k ? `[${q.k}]` : q)).join(''); };
  const lot = { state: { vid: 1, lot: Object.assign({ r: 320 }, P(100, 60)) } }, r = {};
  fresh(); at(120, 100); yes(100, 100); at(300, 100); OUT(); r.heard = say(lot);
  fresh(); at(100, 100); r.took = cut(); at(100, 150); OUT(); r.cut = say(lot);
  fresh(); at(200, 100); yes(260, 100); yes(150, 100); yes(320, 100); OUT(); r.two = say(); at(150, 102); run('onbReedDry.set("' + (2000 + 150) + ',' + (3000 + 100) + '", Date.now())'); at(200, 100); OUT(); r.dry = say(); CLK.t += 179000; r.dry2 = say(); CLK.t += 2000; r.wet = say();
  fresh(); at(200, 100); yes(150, 100); at(150, 100); OUT(); r.came = say(lot); at(160, 60); OUT(); r.gone = say(lot); r.blind = say(); r.own = [{ mySite: { x: 1, y: 1 } }, { myLot: { x: 1, y: 1 } }, { homeOwn: true }].map((o) => say(Object.assign(o, lot))); r.leg = [{ ok: true, line: true }, { ok: true, dir: '남쪽', n: 30, steps: 90, x: me.x - OX, y: me.y - OY }, { ok: false }].map((lotA) => (/찾으십시오\. (.*?) 물가에 서서/.exec(say(Object.assign({ lotA }, lot))) || [])[1]);
  fresh(); at(200, 100); yes(150, 100); r.ok = say(lot); take({ ok: false, x: 1, y: 1 }); r.no = say(lot); OUT(); r.summer = say({ winterOff: false });
  const W = inp('reedWas'); r.was = W ? W() : null; take({ ok: false, x: 1, y: 1 }); r.was2 = W ? W() : null;
  return r;
}
const OLD = /둘레에 보이는 갈대 물가가 없습니다\. 조금 걸어 보십시오\./, GO = (d, n) => new RegExp(`걸어서 닿는 갈대 물가는 ${d}으로 ${n}걸음입니다\\. 물가에 서서 \\[E\\] 키로 갈대를 베십시오`);
const W0 = DW.dirWord(-1, 0), E0 = DW.dirWord(1, 0), N0 = DW.dirWord(0, -1);
const T = {
  a: (r) => GO(W0, 200).test(r.heard) && GO(N0, 50).test(r.cut) && r.took === false && !/조금 걸어|빈터/.test(r.heard + r.cut),
  b: (r) => GO(W0, 50).test(r.two) && GO(E0, 60).test(r.dry) && GO(E0, 60).test(r.dry2) && GO(W0, 50).test(r.wet),
  c: (r) => /갈대 물가가 없습니다\. 빈터 쪽으로 가면서 찾으십시오\. 빈터는 [^.]+으로 64걸음입니다\. 물가에 서서 \[E\]/.test(r.came) && new RegExp(`빈터는 ${W0}으로 60걸음`).test(r.gone) && !/조금 걸어/.test(r.came + r.gone) && [r.blind].concat(r.own).every((t) => OLD.test(t) && !/빈터/.test(t)) && r.leg[0] === `걸어서 닿는 빈터는 ${W0}으로 60걸음입니다.` && r.leg[1] === '빈터는 걸어서 모두 90걸음쯤입니다 — 남쪽으로 30걸음 옮기십시오.' && r.leg[2] === `빈터는 ${W0}으로 60걸음입니다.`,
  d: (r) => GO('북쪽', 9).test(r.ok) && OLD.test(r.no) && r.summer === '(칸 없음)',
  e: (r) => !!r.was && r.was.ok === true && r.was.steps === 50 && r.was.ex === P(150, 100).x && !!r.was2 && r.was2.ok === false,
};
const R = client(LSRC);
console.log('\n=== 마을 사이에서도 아는 갈대 물가 쪽을 말한다 (T2508) ===');
ok(T.a(R), '① 아까 들은 답 · 직접 벤 자리의 쪽과 걸음', `${R.heard} · ${R.cut}`);
ok(T.b(R), '② 가까운 것 · 다 벤 칸은 3분 건너뜀', [R.two, R.dry, R.dry2, R.wet].map((t) => (/는 (\S+?)으로 (\d+)/.exec(t) || []).slice(1).join(' ')).join(' → '));
ok(T.c(R), '③ 와서도 답이 없으면 잊고 빈터 쪽 · 빈터도 모르면 종전 글', `${R.came} · ${R.leg.join(' · ')}`);
ok(T.d(R), '④ 서버가 답하는 곳 · 산딸기 철은 종전 그대로', `${R.ok} · ${R.no} · ${R.summer}`);
ok(T.e(R), '⑤ 아까 답을 읽는 칸도 아는 갈대로', J([R.was, R.was2]));
console.log('\n미끼');
const bait = (a, b, f) => { const s = LB.swap(LSRC, a, b); let red = false; try { red = !f(client(s.src)); } catch (e) { return [false, `${s.n} ${e.message}`]; } return [s.n === 1 && red, `${s.n}`]; };
let r;
r = bait('const A = onbReedKeep(I.reach ? I.reach(ONB_REACH_REED) : null, I), head', 'const A = I.reach ? I.reach(ONB_REACH_REED) : null, head', T.a); ok(r[0], '미끼 ㉠ 종전 → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (msg.kind === ONB_REACH_REED && msg.ok) onbReedSeen(', 'if (0) onbReedSeen(', T.a); ok(r[0], '미끼 ㉡ 들은 답을 안 적음 → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (q && c && c.meta) onbReedSeen(', 'if (0) onbReedSeen(', T.a); ok(r[0], '미끼 ㉢ 벤 자리를 안 적음 → ① 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (d < bd && !(Date.now() - onbReedDry', 'if (!(Date.now() - onbReedDry', T.b); ok(r[0], '미끼 ㉣ 늦게 안 것을 고름 → ② 빨강 — 바꾼 자리 1곳', r[1]);
r = bait("< ONB_REED_DRY_MS)) { b = w;", '< 0)) { b = w;', T.b); ok(r[0], '미끼 ㉤ 다 벤 칸을 안 건너뜀 → ② 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('if (d <= 1) { onbReeds.delete(k); continue; }', '', T.c); ok(r[0], '미끼 ㉥ 와서도 안 잊음 → ③ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait(' || onbReedHome(I, A) || ', ' || ', T.c); ok(r[0], '미끼 ㉦ 빈터를 안 말함 → ③ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('A.out && I.state && !I.mySite && !I.myLot && !I.homeOwn ?', 'A.out && I.state ?', T.c); ok(r[0], '미끼 ㉩ 제 터를 잡아도 빈터 → ③ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('const q = A && A.out && I && I.reedKnown ?', 'const q = A && !A.ok && I && I.reedKnown ?', T.d); ok(r[0], '미끼 ㉧ 서버가 "없음"이라 해도 대신함 → ④ 빨강 — 바꾼 자리 1곳', r[1]);
r = bait('return (A && A.out && onbReedKnown(c)) || A; },', 'return A; },', T.e); ok(r[0], '미끼 ㉨ 아까 답을 읽는 칸을 안 고침 → ⑤ 빨강 — 바꾼 자리 1곳', r[1]);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
