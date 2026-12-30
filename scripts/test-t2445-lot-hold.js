#!/usr/bin/env node
// @regress
// @bait 5
// === scripts/test-t2445-lot-hold.js — 「사유지 터 잡기」 ↔ 「터에 쓸 나무 모으기」가 빈터 앞에서 오가지 않는다 · 찬 칸에 모닥불을 놓으라 하지 않는다 (T2445) ===
// ★왜 [지시 T2445 · 보고/T2441 5절] 봄 어촌1 손님이 빈터 원을 나서면 「터 잡기」, 들어서면 「나무 모으기」를 3초마다 번갈아 들어 262번 · 14.7분을 제자리에서 보냈다.
//   같은 판 끝 7분은 제 움집 벽에 붙은 칸에서 「모닥불 피우기」를 따라 [J] 만 눌렀다("이미 0F에 건축물이 있습니다").
// 클라(vm · 제품 글자 — 틀은 test-t2432-lot-first 의 손님):
//   ① 어촌1 자리(빈터 · 나무 · 본 바위의 실제 칸) — 나무가 곁이면 첫 말부터 모으기 · 칸대로 걸어 나무까지 말이 안 바뀜
//   ② 가장 가까운 나무가 걸음마다 바뀌는 자리(겨울 농촌2의 실제 칸) — 칸대로 걸어 안 오감
//   ③ 붙든 것이 풀림 — 모으러 가던 것이 막힘 · 끼니로 멀리 감 → 다시 셈 · 빈터 곁에서는 막혀도 안 부름 · 막혔다 풀렸다 되풀이해도 두 말이 몇 번 안에 멎음
//   ④ 찬 칸의 불 — 놓이나 = 서버 겹침 문과 같음(무작위 3,000자리) · 찼으면 빈 칸으로 옮기라 하고 거기 서면 [J] · 물가 칸이 찼으면 그 곁 빈 칸으로 돌아감 · 빈 칸이 없으면 쪽 없이
//   ⑤ 집터 안인가(「간이 움집 터파기」 단추) = 서버의 칸 셈 — 아홉 칸 남 · 동쪽 금 위는 바깥
// 미끼: ㉠ 안 붙듦 → ② · ㉡ 모은 뒤 빈터를 한 번 더 들르는 셈 → ① · ㉢ 안 풀림 → ③ · ㉣ 찬 칸을 안 봄 → ④ · ㉤ 금 위를 안으로 봄 → ⑤
'use strict';
const path = require('path'), fs = require('fs'), LB = require('./lib-bait'), J = JSON.stringify;
const T = fs.readFileSync(path.join(__dirname, 'test-t2432-lot-first.js'), 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('function choose(src)')).replace(/^#!.*/, '') + '\nmodule.exports = { client, P, dist, LOT, LSRC, OX, OY, S32, COST };')(require, __dirname, M);
const { client, P, dist, LOT, LSRC, OX, OY, S32, COST } = M.exports;
let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };

//   손님 — 기억(`lotKeep`)을 실은 입력. res = [종류, 빈터에서 잰 칸 x, y] · mem = 전에 본 것
function guest(src, res, mem) {
  const C = client(src), bag = {}; for (const r of mem) C.put(r[0], P(r[1], r[2]).x, P(r[1], r[2]).y); C.note(C.input(P(0, 0), {}, 0)); C.c.resources.clear(); for (const r of res) C.put(r[0], P(r[1], r[2]).x, P(r[1], r[2]).y);
  const ask = (me, b, o) => { C.fresh(); const I = C.input(me, Object.assign({}, b), 3, o); C.run("if (typeof onbLotKeep !== 'undefined') __o.lotKeep = () => onbLotKeep || (onbLotKeep = {})"); return C.plan(I); };
  return { C, ask, bag };
}
function walk(src, res, mem, from, bag, max) {   // 칸이 말한 쪽으로 한 걸음씩 — 나무에 닿으면 끝
  const G = guest(src, res, mem); let me = P(from[0], from[1]), last = null, turns = 0, first = null, n = 0, got = false;
  for (; n < max; n++) { let q = G.ask(me, bag); if (q && /손에 들기/.test(q.item)) q = G.ask(me, bag, { held: 'p' }); if (!q || !q.at) break; const k = q.go ? '터' : '모'; if (first == null) first = k; if (last && last !== k) turns++; last = k; const d = dist(me, q.at); if (k === '모' && d < 1.5) { got = true; break; } const s = Math.min(1, d); me = { x: me.x + (q.at.x - me.x) * s / d, y: me.y + (q.at.y - me.y) * s / d }; }
  return { first, turns, n, got };
}
const BAG = { wood: 1, stone: 5 }, V1 = [[['tree', 19.5, 25.1]], [['tree', 19.5, 25.1], ['rock', -118, 45.1]]], N2 = [[['tree', 6.8, 67.9], ['tree', -33.3, 52.5], ['rock', 57.5, 71.9]], [['tree', 6.8, 67.9], ['rock', 46.2, 26.1]]];
const v1 = (src) => [[8.4, 11], [6.6, 8.6], [0.4, 5.9], [-7, 5]].map((p) => walk(src, V1[0], V1[1], p, BAG, 200)), n2 = (src) => walk(src, N2[0], N2[1], [-3.5, 12.4], BAG, 200);
function free(src) {   // ③
  const G = guest(src, V1[0], V1[1]), W = G.C.X, line = (y) => { W.__wall = (a, b) => b > y && b < y + 64; }, open = () => { W.__wall = () => false; }, at = (x, y) => { const q = G.ask(P(x, y), BAG); return q.go ? '터' : '모'; };
  const inn = at(0, 5), out = at(6, 12), shutNear = (line(P(0, 18).y), at(6, 12)), shutFar = at(-95, -5), far = (open(), at(-300, 0));   // 닿음 → 나섬 → 곁에서 막힘 → 멀리(막힘) → 더 멀리(열림)
  const H = guest(src, V1[0], V1[1]); let last = null, turns = 0; at(0, 5); const L = []; for (let i = 0; i < 40; i++) { if (i % 2) W.__wall = () => false; else line(P(0, 18).y); H.C.X.__wall = W.__wall; const q = H.ask(P(60, -120), BAG), k = q.go ? '터' : '모'; if (last && k !== last) turns++; last = k; L.push(k); }
  return { inn, out, shutNear, shutFar, far, turns, last };
}
//   ④
const FC = { wood: 3 }, BR = { campfire: { _buildType: 'campfire', wood: 3 } };
function fire(src) {
  const C = client(src), X = C.X, B = C.c.buildings; let bid = 0; X.myPlayerId = 'me';
  const cell = (x, y) => ({ x: OX + x * S32, y: OY + y * S32 }), bld = (type, x, y, floor) => B.set('b' + (++bid), { id: 'b' + bid, type, x: x * S32, y: y * S32, floor: floor || 0, ownerId: 'me' });
  const plan = (me, o) => { C.fresh(); C.input(me, { wood: 7 }, 0, Object.assign({ bldRecipes: BR }, o)); C.run("__o.fireSpot = (p) => (typeof onbFireSpot === 'function' ? onbFireSpot(conns.get('z'), p) : null)"); const p = C.run('onbFirePlan(__o, (k) => ({ k }))'); return { t: p.guide.map((g) => (g && g.k ? `[${g.k}]` : g)).join(''), full: !!p.full, spot: C.run('__o.fireSpot(__o.me)') }; };
  const srvNo = (x, y) => { const gx = Math.floor((x - OX) / S32) * S32 + 16, gy = Math.floor((y - OY) / S32) * S32 + 16; return [...B.values()].some((b) => !(b.floor || 0) && b.type !== 'floor' && b.type !== 'hut' && Math.abs(b.x - gx) < S32 && Math.abs(b.y - gy) < S32); };   // = 서버 `tryBuild` 겹침 문
  //   움집(어촌1 판의 벽 · 바닥 자리 그대로) — 북쪽 벽에 붙은 칸 (11, 9)
  for (let k = 0; k < 3; k++) { bld('wall', 10, 10 + k); bld('wall', 13, 10 + k); bld('wall', 11 + k, 10); if (k !== 1) bld('wall', 11 + k, 13); for (let u = 0; u < 3; u++) bld('floor', 11 + u + 0.5, 10 + k + 0.5); } bld('hut', 12.5, 11.5); bld('box', 5.5, 5.5); bld('wall', 3, 3, 1); bld('campfire', 8.5, 4.5); bld('floor', 2.5, 15.5);
  let bad = 0, n = 0, no = 0; for (let i = 0; i < 3000; i++) { const p = cell((i * 7919 % 1800) / 100, (i * 104729 % 1700) / 100); C.input(p, {}, 0); const s = C.run(`typeof onbFireSpot === 'function' ? onbFireSpot(conns.get('z'), __o.me) : null`), a = srvNo(p.x, p.y); n++; if (a) no++; if (!!s !== a || (s && s.x != null && srvNo(s.x, s.y))) bad++; }
  const me = cell(11.9, 9.5), a = plan(me), b = a.spot && a.spot.x != null ? plan({ x: a.spot.x, y: a.spot.y }) : null, c = plan(cell(8.4, 4.4)), d = plan(cell(2.4, 15.6)), sh = C.run(`(() => { __o.me = { x: ${me.x + 640}, y: ${me.y} }; __o.myFire = null; const p = onbShorePlan(__o, (k) => ({ k }), { x: ${me.x}, y: ${me.y} }, '', '붕어', null); return p && { item: p.item, at: p.target }; })()`);
  X.__wall = (x, y) => Math.hypot(x - me.x, y - me.y) > 20; const e = plan(me); return { bad, n, no, a, b, c, d, e, sh, shOk: !!(sh && sh.at && !srvNo(sh.at.x, sh.at.y)) };
}

function lot9(src) {   // ⑤ — 서버 `_t1392HutStart` = 선 칸(내림)이 아홉 칸을 품는 3×3 의 가운데이거나 그 이웃인가
  const C = client(src), L = new Map(); C.X.myPlayerId = 'me'; for (let k = 0; k < 9; k++) L.set(k, { ownerPid: 'me', kind: 'personal', x: (4 + k % 3) * S32, y: (7 + (k / 3 | 0)) * S32, w: S32, h: S32 }); C.c.claims = L;
  let bad = 0, n = 0; const at = (x, y) => C.run(`onbMyLot9({ claims: conns.get('z').claims }, { x: 0, y: 0 }, { x: ${x}, y: ${y} }).inside`);
  for (let x = 112; x <= 240; x += 16) for (let y = 208; y <= 336; y += 16) { const cx = Math.floor(x / S32), cy = Math.floor(y / S32); n++; if (at(x, y) !== (cx >= 4 && cx <= 6 && cy >= 7 && cy <= 9)) bad++; }
  return { bad, n };
}

const noTour = (src) => LB.swap(src, 'if (tour) return tour;', ''), NT = noTour(LSRC), B3 = n2(NT.src);   // ★[T2468] 도는 순서를 고르는 칸을 뗀 꼴 — 그 칸이 답을 안 줄 때(바위가 안 보임 등) 서는 T2445 의 붙듦을 그대로 본다
const A = v1(LSRC), B2 = n2(LSRC), F = free(LSRC), Q = fire(LSRC), N9 = lot9(LSRC);
ok(A.every((q) => q.first === '모' && q.turns === 0 && q.got), '① 어촌1 네 자리 — 첫 말부터 나무 모으기 · 나무까지 안 바뀜', J(A));
ok(B2.turns <= 1 && B2.got, '② 가까운 나무가 바뀌는 자리(농촌2) — 안 오가고 가리킨 것에 닿음', J(B2));
ok(NT.n === 1 && B3.turns <= 1 && B3.got, '② 도는 순서 칸(T2468)이 답을 안 줘도 안 오감', J(B3));
ok(F.inn === '모' && F.out === '모' && F.shutNear === '모', '③ 빈터에 닿은 뒤 둘레에서는 막혀도 "먼저 빈터로"가 안 섬', J(F));
ok(F.shutFar === '터' || F.far === '터', '③ 멀리 가서 모으러 가던 것이 막히거나 멀어지면 다시 셈함', J([F.shutFar, F.far]));
ok(F.turns <= 4, '③ 막혔다 풀렸다 마흔 번 — 두 말이 네 번 안에 멎음', J([F.turns, F.last]));
ok(Q.bad === 0 && Q.no > 200, `④ 모닥불이 놓이나 = 서버 겹침 문(${Q.n}자리 · 안 놓이는 자리 ${Q.no})`, Q.bad);
ok(Q.a.full && /벽이나 다른 건물에 붙어 있어 모닥불을 놓을 수 없습니다 — .+으로 \d걸음 옮기십시오/.test(Q.a.t) && Q.b && !Q.b.full && /\[J\]/.test(Q.b.t), '④ 움집 벽에 붙은 칸 → 빈 칸으로 · 거기 서면 [J]', Q.a.t);
ok(Q.c.full && /이미 모닥불이 있어/.test(Q.c.t) && !Q.d.full, '④ 남의 모닥불이 있는 칸 · 바닥 칸은 종전대로 놓임', Q.c.t);
ok(Q.shOk && Q.sh.item === '물가로 돌아가기', '④ 물가 칸이 찼으면 그 곁 빈 칸으로 돌아감', J(Q.sh));
ok(Q.e.full && /건물에서 몇 걸음 떨어진 빈 땅으로/.test(Q.e.t), '④ 닿는 빈 칸이 없으면 쪽 없이');
ok(N9.bad === 0, `⑤ 터파기 단추가 서는 자리 = 서버가 받는 칸(금 위까지 ${N9.n}자리)`, N9.bad);

console.log('\n미끼');
const s1 = LB.swap(LSRC, 'if (held != null) return held ? null : out;', ''), s2 = LB.swap(LSRC, 'if (!j) go(lot);', 'go(lot);'), s3 = LB.swap(LSRC, 'K.get = null; K.came = false; K.n++;', 'return true;'), s4 = LB.swap(LSRC, 'const full = (!lack.length && I.fireSpot)', 'const full = (false && I.fireSpot)'), s5 = LB.swap(LSRC, 'me.y - ay < 48 }', 'me.y - ay <= 48 }');
const q1 = n2(noTour(s1.src).src), q2 = v1(s2.src), q3 = free(s3.src), q4 = fire(s4.src);
ok(s1.n === 1 && q1.turns > 5, '미끼 ㉠ 안 붙듦 → ② 빨강 — 바꾼 자리 1곳', J(q1));
ok(s2.n === 1 && q2.some((q) => q.first !== '모'), '미끼 ㉡ 빈터를 한 번 더 들르는 셈 → ① 빨강 — 바꾼 자리 1곳', J(q2.map((q) => q.first)));
ok(s3.n === 1 && q3.shutFar !== '터' && q3.far !== '터', '미끼 ㉢ 안 풀림 → ③ 빨강 — 바꾼 자리 1곳', J([q3.shutFar, q3.far]));
ok(s4.n === 1 && !q4.a.full, '미끼 ㉣ 찬 칸을 안 봄 → ④ 빨강 — 바꾼 자리 1곳', q4.a.t.slice(0, 40));
ok(s5.n === 1 && lot9(s5.src).bad > 0, '미끼 ㉤ 남쪽 금 위를 안으로 봄 → ⑤ 빨강 — 바꾼 자리 1곳');
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
