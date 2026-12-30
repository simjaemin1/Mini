#!/usr/bin/env node
// @regress
// @bait 7
// === scripts/test-t2467-hungry-pack.js — 배고픈 손님을 돌려보내는 짐 덜기 · 두 번 가는 갈대밭 · 쪽 없는 모닥불 칸 (T2467) ===
// ★왜 [지시 T2467 · 보고/T2462] 세 손님이 칸의 말대로 하다 시간을 버렸다. 그 순간을 제품 글자 그대로의 칸에 다시 묻는다.
//   ① 봄 광산4 51.8분 — 허기 44 · 누치를 굽던 손님(급한 몸은 아님)이 모닥불 나무를 베자 212걸음 뒤 집터로 덜러 가라 함 → 이제 불 · 굽기 · 받기 · 낚기를 끝낸 뒤에 던다
//      · 먹고 나면(배 안 고픔 · 먹을 것 걸음 아님) 종전대로 덜러 감 · 집터에 섰으면 배고파도 그 자리에서 덞 · 배 안 고픈 낚기는 종전대로
//   ② 겨울 임업1 46.6분 — 서버가 "여기가 갈대 물가"라 한 자리에서 움집 재료 셈만 갈대를 몰라 220걸음을 돌려보냄 → 받아 둔 답도 셈 · 먼 답(마흔 걸음 밖) · 철 안 · "없음" 답은 안 셈
//      · 다 벤 갈대(서버 "다 훑었습니다") 앞에서는 서버에 다시 물음
//   ③ 가을 광산4 — 마을 밭 물가에 선 손님에게 불 놓을 쪽을 말 안 함 → 걸어서 닿는 가장 가까운 빈 칸의 쪽 · 걸음(하네스가 따로 번져 센 걸음과 같음) · 말대로 가면 [J] · 굽은 길은 첫 토막 · 막힌 땅은 마을 밖 쪽
//      · 물가를 떠나 빈 칸으로 가는 길에 「물가로 돌아가기」 로 안 뒤집힘
// 미끼: ㉠ 먹을 것 걸음을 안 가림 → ① · ㉡ 배고픔을 안 봄 → ① · ㉢ 받아 둔 갈대 답을 안 셈 → ② · ㉣ 다시 안 물음 → ② · ㉤ 밭을 벽으로 봄 → ③ · ㉥ 마을 밖을 안 말함 → ③ · ㉦ 물가로 되돌림 → ③
'use strict';
const fs = require('fs'), path = require('path'), LB = require('./lib-bait'), J = JSON.stringify;
let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const lift = (f, end, out) => { const T = fs.readFileSync(path.join(__dirname, f), 'utf8'), M = { exports: {} }; new Function('require', '__dirname', 'module', T.slice(0, T.indexOf(end)).replace(/^#!.*/, '') + out)(require, __dirname, M); return M.exports; };
const S36 = lift('test-t2436-shore-fire.js', '  const say = (p) =>', '\n return { Cx, base, raw, W0, CELL }; }\nmodule.exports = { clientRun };'), S35 = lift('test-t2435-hut-trip.js', 'const A = say(LSRC);', '\nmodule.exports = { client, G0, P, S32, SITE, OX, OY, LSRC };');
const { client, G0, P, S32, SITE, OX, OY, LSRC } = S35, txt = (g) => (g || []).map((q) => (q && q.k ? `[${q.k}]` : q)).join('');

function pack(src) {   // ①
  const C = S36.clientRun(src), run = (s) => require('vm').runInContext(s, C.Cx), idle = { vid: 1, lines: ['', '지금은 급한 일이 없네.'], quest: null };
  const at = (o, far) => { const I = C.base(Object.assign({ home: true, winterOff: false, greet: idle, state: { vid: 1, shelter: { vid: 1, x: C.W0.x, y: C.W0.y } }, bag: { crucian: 30, wood: 9 }, carry: { kg: 42.8, cap: 25, mv: 0.7 * 0.7 }, weights: { wood: 3, crucian: 0.05 }, lotFloor: { half: 2.5 }, packLot: { x: C.W0.x, y: C.W0.y - far * C.CELL, on: far === 0 } }, o));
    const r = I.reach; I.reach = (k) => (k === 'spot' ? null : k === 'cook' ? (o.cook || { ok: false }) : r(k)); C.Cx.__I = I; run('__p = onbNextPlan(__I); __k = __p && { sf: __p.selfFood || null, item: __p.item, body: !!__p.body }; __q = onbPayPack(__I, __p)'); return { was: run('__k'), now: run('__q.item'), drop: run('__q.btn') === 'drop' }; };
  const none = { crucian: 0, wood: 9 }, hearth = { ok: true, dir: '북쪽', steps: 3, x: C.W0.x, y: C.W0.y, gx: C.W0.x, gy: C.W0.y - 96, bk: '화덕' };
  const step = (sf) => { C.Cx.__s = { stage: 'self', item: '먹을 것', selfFood: sf, target: { x: C.W0.x - 320, y: C.W0.y }, guide: [''] }; return (st) => { at({ st, H: st ? 44 : 80 }, 212); return run('onbPayPack(__I, __s).item') === '무거운 짐 내려놓기'; }; };
  return { fire: at({ st: 1, H: 44 }, 212), cook: at({ st: 1, H: 44, cook: hearth, cookHere: true }, 212), fish: at({ st: 1, H: 40, bag: none }, 212), sated: at({ st: 0, H: 80, bag: none }, 212), on: at({ st: 1, H: 44 }, 0),
    kinds: ['fire', 'cook', 'collect', 'cooking', 'fish', 'water', 'rod', 'rodMat'].map((k) => [k, step(k)(1), step(k)(0)]) };
}
function reed(src) {   // ② — 임업1 이 풀 넷을 벤 자리(골조 재료를 다 갖춤 · 집터 220걸음 · 허기 35)
  const C = client(src), me = P(0, -220), G = G0({ me, bag: { rafter: 5, fiber: 4 }, tools: ['axe', 'pickaxe'], held: 'axe', stage: 2, hunger: 35, rest: 26 }), L = { x: me.x - OX, y: me.y - OY };
  const at = (A, o) => { C.clear(); const q = C.plan(G, Object.assign({ winterOff: true, reach: (k) => (k === 'reed' ? A : null), reedWas: () => A }, o)); return { ahead: q.ahead, item: q.item, t: q.t, use: q.p.use || null }; };
  const here = { ok: true, here: true, x: L.x, y: L.y }, to = (n) => ({ ok: true, x: L.x, y: L.y, ex: L.x + n * S32, ey: L.y, dir: '동쪽', steps: n, n });
  const r = { here: at(here), near: at(to(8)), far: at(to(60)), summer: at(here, { winterOff: false }), no: at({ ok: false, x: L.x, y: L.y }), none: at(null) };
  C.clear(); C.put('reed', { x: me.x, y: me.y + 16 }); r.seen = C.plan(G, { winterOff: true }).item;   // 화면이 본 갈대(종전)
  //   다시 묻기
  let sent = 0; C.run('this.__hook = (f) => { sendPrimary = f; }'); C.run('__hook')((m) => { if (m.type === 'reach_ask' && m.kind === 'reed') sent++; }); const ask = () => C.run("onbReachGet(conns.get('z'), 'reed')");
  ask(); C.run(`onbReachTake({ kind: 'reed', ok: true, here: true, x: ${L.x}, y: ${L.y} })`); ask(); r.once = sent; C.run("onbReedNote('🤏 갈대 군락은(는) 다 훑었습니다. 잠시 뒤 다시 자라니 옆을 찾아보십시오.')"); ask(); r.dry = sent; return r;
}
const BR = { item_campfire: { _buildType: 'campfire', wood: 3 } }, WD = require('../public/dir-word.js').dirWord;
function field(src) {   // ③ — 밭 한가운데 · 북쪽은 물
  const C = client(src), B = new Map(), at = (x, y) => ({ x: SITE.x + 16 + x * S32, y: SITE.y + 16 + y * S32 }); let id = 0; C.run('this.__set = (w, b) => { isTerrainBlockedAtAbs = w; conns.get("z").buildings = b; myPlayerId = "me"; }; var myPlayerId;');
  const bld = (type, x, y) => B.set('b' + (++id), { id: 'b' + id, type, x: at(x, y).x - OX, y: at(x, y).y - OY, floor: 0 }), cell = (p) => [Math.floor((p.x - SITE.x) / S32), Math.floor((p.y - SITE.y) / S32)];
  const water = new Set(), wall = (x, y) => { const q = cell({ x, y }); return q[1] < -1 || water.has(q.join()); }, busy = (q) => [...B.values()].some((b) => { const g = at(q[0], q[1]); return Math.abs(b.x + OX - g.x) < S32 && Math.abs(b.y + OY - g.y) < S32; });
  const plan = (me, o) => { C.run('__set')(wall, B); C.run("typeof onbFireFarMemo !== 'undefined' && (onbFireFarMemo = null)"); C.plan({ me, bag: { wood: 7 }, tools: [], rest: 5, stage: null }, Object.assign({ bldRecipes: BR, words: WD }, o)); C.run("__I.fireSpot = (p) => onbFireSpot(conns.get('z'), p)"); const p = C.run('onbFirePlan(__I, (k) => ({ k }))'); return { full: !!p.full, t: txt(p.guide), s: C.run('__I.fireSpot(__I.me)') }; };
  const bfs = (me) => { const s = cell(me), D = new Map([[s.join(), 0]]), Q = [s]; while (Q.length) { const q = Q.shift(), d = D.get(q.join()); if (!busy(q)) return d; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [q[0] + a, q[1] + b], g = at(n[0], n[1]); if (D.has(n.join()) || Math.abs(n[0]) > 60 || Math.abs(n[1]) > 60 || wall(g.x, g.y)) continue; D.set(n.join(), d + 1); Q.push(n); } } return null; };
  const say = (q) => { const m = /— (.+?)으로 (\d+)걸음 옮기십시오/.exec(q.t), g = q.s && (q.s.leg || q.s.out || q.s); return { m, g }; };
  const follow = (me, max) => { let n = 0, q = plan(me); const w = []; for (; q.full && n < max; n++) { const { m, g } = say(q); if (!m || !g || g.x == null) return { got: false, n, t: q.t }; if (m[1] !== WD(g.x - me.x, g.y - me.y)) w.push(m[1]); const d = Math.hypot(g.x - me.x, g.y - me.y), s = Math.min(1, S32 * 2 / d); me = { x: me.x + (g.x - me.x) * s, y: me.y + (g.y - me.y) * s }; if (wall(me.x, me.y)) return { got: false, n, wall: true }; q = plan(me); } return { got: !q.full && /\[J\]/.test(q.t), n, wrong: w.length }; };
  for (let x = -14; x <= 11; x++) for (let y = -1; y <= 16; y++) if (y !== 6 || x % 5) bld(y > 12 ? 'vtile' : 'farmland', x, y); else bld('vtile', x, y);
  const me = at(0, 0), r = { field: plan(me), walk: follow(me, 60) }; r.step = r.field.s && r.field.s.steps; r.bfs = bfs(me);
  //   물가를 떠나 빈 칸으로 — 물고기를 구울 물가는 밭 물가(me)
  const shore = (p) => { plan(p); C.run(`__I.myFire = null`); return C.run(`(() => { const p = onbShorePlan(__I, (k) => ({ k }), { x: ${me.x}, y: ${me.y} }, '', '붕어', null); return p && p.item; })()`); }; r.shore = [0, 3, 6, 9, 11].map((x) => shore(at(x, 0)));
  //   굽은 길 — 동쪽 끝을 도랑이 막고 남쪽에만 틈
  for (let y = -1; y <= 13; y++) water.add('8,' + y); for (let x = -15; x <= 7; x++) water.add(x + ',9'); for (let y = -1; y <= 9; y++) water.add('-15,' + y); water.delete('5,9');
  r.bent = plan(me); r.bentWalk = follow(me, 80); r.bentBfs = bfs(me);
  //   다 막힘 — 마을 밖(가운데는 서쪽 · 땅은 남쪽으로 짧음)
  water.add('5,9'); const V = C.run("conns.get('z')"), bd = []; for (let y = -10; y <= 25; y++) for (let x = -30; x <= 30; x++) { const m = (y === -10 ? 1 : 0) | (x === 30 ? 2 : 0) | (y === 25 ? 4 : 0) | (x === -30 ? 8 : 0); if (m) bd.push(x, y, m); }
  V.simVillages = [{ id: 1, name: '광산4', cx: (SITE.x - OX) / S32 - 10, cy: (SITE.y - OY) / S32, b: bd }]; C.run("onbJoin = { member: { vid: 1 } }"); r.shut = plan(me); V.simVillages = []; r.lost = plan(me);
  return r;
}
const T1 = (o) => o.fire.now === '모닥불 피우기' && o.cook.now === o.cook.was.item && o.fish.now === '물고기 낚기', A = pack(LSRC), R = reed(LSRC), F = field(LSRC), low = '무거운 짐 내려놓기';
ok(A.fire.was.sf === 'fire' && !A.fire.was.body && A.fire.now === '모닥불 피우기', '① 봄 광산4 의 순간 — 배고파서 놓을 불을 두고 212걸음 덜러 가라 하지 않음', J(A.fire));
ok(A.cook.was.sf === 'cook' && T1(A), '① 굽기 · 낚기도 끝낸 뒤에', J([A.cook, A.fish]));
ok(A.kinds.every((k) => !k[1]) && A.kinds.every((k) => k[2] === !/^(fire|cook|collect|cooking)$/.test(k[0])), '① 먹을 것 걸음 여덟 — 배고프면 다 먼저 · 배 안 고프면 불 앞 걸음 넷만 먼저', J(A.kinds));
ok(A.sated.now === low && A.on.now === low && A.on.drop, '① 먹고 나면 종전대로 덜러 감 · 집터에 섰으면 배고파도 그 자리에서 덞', J([A.sated.now, A.on]));
ok(R.here.ahead && /이엉/.test(R.here.t) && /여기가 갈대 물가/.test(R.here.t), '② 겨울 임업1 의 순간 — 갈대 물가에서 이엉 풀까지 마저 벰', R.here.t.slice(0, 110));
ok(R.near.ahead && !R.far.ahead && !R.summer.ahead && !R.no.ahead && !R.none.ahead, '② 여덟 걸음 앞 갈대도 셈 · 예순 걸음 · 철 안 · 없음 · 답 전은 종전대로 돌아감', J([R.near.item, R.far.item, R.none.item]));
ok(R.once === 1 && R.dry === 2, '② 다 벤 갈대 앞 — 같은 칸이라도 서버에 다시 물음', J([R.once, R.dry]));
ok(F.field.full && /마을 밭|밭이라|마당이라/.test(F.field.t) && /— .+으로 \d+걸음 옮기십시오/.test(F.field.t) && F.walk.got && !F.walk.wrong, '③ 가을 광산4 의 순간(밭 물가) — 쪽과 걸음을 말하고 그대로 가면 [J]', F.field.t.slice(0, 130));
ok(F.step > 6 && F.step <= F.bfs && F.bfs - F.step <= 3, '③ 여섯 걸음 밖의 가장 가까운 빈 칸 — 따로 번져 센 걸음과 같은 자리', J([F.step, F.bfs]));
ok(F.bent.s.leg && F.bent.s.steps === F.bentBfs && /걸어서 모두 \d+걸음/.test(F.bent.t) && F.bentWalk.got, '③ 굽은 길 — 첫 토막과 모두 몇 걸음인지 · 말대로 가면 [J]', J([F.bent.t.slice(30, 130), F.bentBfs, F.bentWalk]));
ok(F.shut.s.out && F.shut.s.x == null && /마을 밖/.test(F.shut.t) && /으로 \d+걸음/.test(F.shut.t) && /건물에서 몇 걸음 떨어진 빈 땅으로/.test(F.lost.t), '③ 닿는 빈 칸이 없으면 마을 밖 쪽 · 마을도 모르면 종전 글', F.shut.t.slice(30, 130));
ok(F.shore.every((x) => x === '모닥불 피우기'), '③ 빈 칸으로 가는 길에 「물가로 돌아가기」 로 안 뒤집힘', J(F.shore));

console.log('\n미끼');
const sw = (a, b) => LB.swap(LSRC, a, b), b1 = sw('(p.body || onbFoodStep(I, p) ||', '(p.body ||'), b2 = sw('((I.bodyNeed || {}).hunger | 0) >= 1 || !!ONB_FOOD_FIRE', '!!ONB_FOOD_FIRE'), b3 = sw(' || onbHutReedAns(I); if (h)', '; if (h)'), b4 = sw('onbReach[ONB_REACH_REED].cell = null;', ';'), b5 = sw('wall: !!ONB_FIRE_WALL[b.type]', 'wall: true'), b6 = sw('if (!V) return {};', 'return {};'), b7 = sw('&& !(fs && (fs.far || fs.x == null))) {', ') {');
ok(b1.n === 1 && pack(b1.src).fire.now === low, '미끼 ㉠ 먹을 것 걸음을 안 가림 → ① 빨강 — 바꾼 자리 1곳', b1.n);
ok(b2.n === 1 && pack(b2.src).fish.now === low, '미끼 ㉡ 배고픔을 안 봄 → ① 빨강 — 바꾼 자리 1곳', b2.n);
ok(b3.n === 1 && !reed(b3.src).here.ahead, '미끼 ㉢ 받아 둔 갈대 답을 안 셈 → ② 빨강 — 바꾼 자리 1곳', b3.n);
ok(b4.n === 1 && reed(b4.src).dry === 1, '미끼 ㉣ 다 벤 자리에서 다시 안 물음 → ② 빨강 — 바꾼 자리 1곳', b4.n);
ok(b5.n === 1 && !field(b5.src).walk.got, '미끼 ㉤ 밭을 벽으로 봄 → ③ 빨강 — 바꾼 자리 1곳', b5.n);
ok(b6.n === 1 && !/마을 밖/.test(field(b6.src).shut.t), '미끼 ㉥ 마을 밖을 안 말함 → ③ 빨강 — 바꾼 자리 1곳', b6.n);
ok(b7.n === 1 && field(b7.src).shore.includes('물가로 돌아가기'), '미끼 ㉦ 물가로 되돌림 → ③ 빨강 — 바꾼 자리 1곳', b7.n);
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
