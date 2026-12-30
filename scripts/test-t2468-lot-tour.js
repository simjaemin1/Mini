#!/usr/bin/env node
// @regress
// @bait 6
// === scripts/test-t2468-lot-tour.js — 터 재료를 도는 순서와 자리: 빈터로 돌아가는 길까지 쳐서 걷는 초가 짧은 돌기의 첫 자리를 말한다 (T2468) ===
// ★왜 [지시 T2468 · 보고/T2462] 칸은 늘 "나무 먼저 · 선 자리에서 가장 가까운 것"만 말해, 새 손님이 터 값 68 kg 을 0.4배 걸음으로 지고 빈터까지 멀리 돌아왔다.
// 클라(vm · 제품 글자 — 틀은 test-t2432-lot-first 의 손님):
//   ① 무작위 들판 — 칸이 말한 첫 자리로 시작한 돌기 = 하네스가 다 늘어놓아 센 가장 짧은 돌기 · 종전 칸보다 짧음
//   ② 칸대로만 걷는 손님 — 다 모아 빈터까지 걸은 초가 종전보다 짧고 느려진 들판이 드묾 · 하나를 얻을 때까지 가리킨 것과 까닭 한 줄이 안 바뀜
//   ③ 붙듦 — 가던 중 더 나은 것이 화면에 와도 그대로 · 그것이 사라지면 다시 고름
//   ④ 첫 자리가 물 너머 — 서버에 걷는 길을 묻고 그 답을 말함(쪽 화살표 없음) · 답이 없으면 종전 칸
//   ⑤ 종전 그대로인 자리 — 연장을 만들어야 함 · 바위가 안 보임 · 빈터가 멀어 「먼저 빈터로」(T2432)
//   ⑦ 본 것의 기억 — 견주던 바위가 화면 밖으로 나가도(두 덩이 너머) 그리로 감 · 화면에 와 있을 거리인데 없으면 베인 것으로 봄
//   ⑥ 까닭 한 줄 — 돌이 마지막이면 "돌은 … 마지막에" · 가장 가까운 것이면 붙이지 않음
// 미끼: ㉠ 늘 종전 칸 → ① · ㉡ 짐을 안 셈 → ① · ㉢ 안 붙듦 → ③ · ㉣ 물 너머를 안 가림 → ④ · ㉤ 먼 빈터를 안 가림 → ⑤ · ㉥ 화면 밖이면 잊음 → ⑦
'use strict';
const path = require('path'), fs = require('fs'), LB = require('./lib-bait'), J = JSON.stringify;
const T = fs.readFileSync(path.join(__dirname, 'test-t2432-lot-first.js'), 'utf8'), M = { exports: {} };
new Function('require', '__dirname', 'module', T.slice(0, T.indexOf('function choose(src)')).replace(/^#!.*/, '') + '\nmodule.exports = { client, mulOf, P, dist, LOT, LSRC, OX, OY, S32, COST, W };')(require, __dirname, M);
const { client, mulOf, P, dist, LOT, LSRC, OX, OY, S32, COST, W } = M.exports, DIG = 6;
let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const rng = (s) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };

//   손님 — res = [종류, 빈터에서 잰 칸 x, y]. 기억(`lotKeep`)을 실어 묻는다
function guest(src, res) {
  const C = client(src), R = res.map((r) => Object.assign(C.put(r[0], P(r[1], r[2]).x, P(r[1], r[2]).y), { at: P(r[1], r[2]) }));
  const ask = (me, bag, rest, o) => { C.fresh(); const I = C.input(me, Object.assign({}, bag), rest, o); C.run('__o.lotKeep = () => onbLotKeep || (onbLotKeep = {})'); return C.plan(I); };
  const auto = (me, bag, rest) => { let q = ask(me, bag, rest); if (q && /손에 들기/.test(q.item)) q = ask(me, bag, rest, { held: 'p' }); return q; };   // 손에 들라면 듦
  const which = (q) => (q && q.at ? R.find((r) => C.c.resources.has(r.id) && Math.hypot(r.at.x - q.at.x, r.at.y - q.at.y) < 2) : null) || null;
  return { C, R, ask, auto, which };
}
const kgOf = (b, rest) => rest + (b.wood | 0) * W.wood + (b.stone | 0) * W.stone, get = (b, r) => (r.type === 'tree' ? { wood: Math.min(COST.wood, (b.wood | 0) + DIG), stone: b.stone | 0 } : { wood: b.wood | 0, stone: COST.stone });
//   하네스가 센 가장 짧은 돌기 — 남은 것을 다 늘어놓는다(first 를 주면 그 자리부터)
function best(me, bag, rest, R, first) {
  const need = (b, r) => (r.type === 'tree' ? (b.wood | 0) < COST.wood : (b.stone | 0) < COST.stone);
  const go = (p, b, L) => { const v = mulOf(kgOf(b, rest)), N = L.filter((r) => need(b, r)); if (!need(b, { type: 'tree' }) && !need(b, { type: 'rock' })) return dist(p, LOT) / v; let m = Infinity; for (const r of N) m = Math.min(m, dist(p, r.at) / v + go(r.at, get(b, r), L.filter((q) => q !== r))); return m; };
  return first ? dist(me, first.at) / mulOf(kgOf(bag, rest)) + go(first.at, get(bag, first), R.filter((q) => q !== first)) : go(me, bag, R);
}
const FIELDS = (() => { const r = rng(2468), L = []; for (let i = 0; i < 60; i++) { const sp = (k) => [k, Math.round((r() - 0.5) * 100), Math.round((r() - 0.5) * 100)], a = r() * 6.283, d = 12 + r() * 40; L.push({ res: [sp('tree'), sp('tree'), sp('tree'), sp('tree'), sp('tree'), sp('rock'), sp('rock')], me: [Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d)], bag: [{}, { wood: 1, stone: 5 }, { wood: 6 }][i % 3], rest: [6, 25][i % 2] }); } return L; })();
function sweep(src, F) {   // ①
  let off = 0, tour = 0, sum = [0, 0]; const bad = [];
  for (const f of F) { const G = guest(src, f.res), me = P(...f.me), q = G.auto(me, f.bag, f.rest), r = G.which(q); if (!r) { bad.push(q && q.item); continue; } if (q.p.lotTour) tour++; const t = best(me, f.bag, f.rest, G.R, r), b = best(me, f.bag, f.rest, G.R); sum[0] += t; sum[1] += b; if (t > b * 1.03 + 1) { off++; bad.push([f.res.length, Math.round(t), Math.round(b)]); } }
  return { off, tour, n: F.length, over: +(sum[0] / sum[1] - 1).toFixed(3), bad };
}
function walk(src, f) {   // ② — 칸이 가리킨 곳으로 두 칸씩
  const G = guest(src, f.res); let me = P(...f.me), bag = Object.assign({ wood: 0, stone: 0 }, f.bag), t = 0, cur = null, why = null, flips = 0;
  for (let n = 0; n < 900; n++) {
    if (bag.wood >= COST.wood && bag.stone >= COST.stone) return { t: t + dist(me, LOT) / mulOf(kgOf(bag, f.rest)), flips };
    const q = G.auto(me, bag, f.rest), r = G.which(q); if (!r) return { t: Infinity, flips, item: q && q.item };
    const w = (q.t.match(/ (?:돌은|나무는|더 가까운)[^.]*덜 [^.]*\./) || [''])[0]; if (cur && (cur !== r || w !== why)) flips++; cur = r; why = w;
    const d = dist(me, r.at); if (d < 1.5) { bag = get(bag, r); if (r.type === 'tree') G.C.c.resources.delete(r.id); cur = null; continue; }
    const s = Math.min(2, d); t += s / mulOf(kgOf(bag, f.rest)); me = { x: me.x + (r.at.x - me.x) * s / d, y: me.y + (r.at.y - me.y) * s / d };
  }
  return { t: Infinity, flips };
}
function walks(src, old, F) { const A = F.map((f) => walk(src, f)), B = F.map((f) => walk(old, f)), g = A.map((a, i) => 1 - a.t / B[i].t).sort((x, y) => x - y); return { flips: A.reduce((s, a) => s + a.flips, 0), stuck: A.filter((a) => !(a.t < Infinity)).map((a) => a.item), slow: A.filter((a, i) => a.t > B[i].t * 1.02 + 1).length, mid: +g[g.length >> 1].toFixed(2), n: F.length }; }
function hold(src) {   // ③
  const G = guest(src, [['tree', 20, 0], ['tree', 14, 6], ['tree', 40, 30], ['rock', 8, 0]]), a = G.ask(P(45, 0), {}, 6), ra = G.which(a); if (!ra) return { a: a && a.item };
  const add = (id) => { const r = Object.assign(G.C.put('tree', P(41, 0).x, P(41, 0).y), { at: P(41, 0) }); G.R.push(r); return r; }, nw = add(), b = G.which(G.ask(P(44, 0), {}, 6)); G.C.c.resources.delete(ra.id); const c = G.which(G.ask(P(43, 0), {}, 6));
  return { same: b === ra, nw: b === nw, next: !!c && c !== ra };
}
function over(src) {   // ④ — 바위가 하나뿐이고 물 너머. 나무는 다 멀다
  const wet = (C) => { C.X.__wall = (x, y) => x > P(25, 0).x && x < P(27, 0).x && y > P(0, -12).y && y < P(0, 12).y; };
  const at = (ans) => { const G = guest(src, [['tree', 5, 3], ['tree', 6, -4], ['rock', 22, 0]]), asked = []; wet(G.C); const q = G.ask(P(32, 0), { wood: 12 }, 6, { held: 'p', reach: (k, item) => { asked.push(k); return k === 'pile' && ans ? Object.assign({ item }, ans) : null; } }); return { q, asked, t: q.t, tour: !!q.p.lotTour }; };
  return { yes: at({ ok: true, dir: '북쪽', n: 13, steps: 34, x: P(32, 0).x - OX, y: P(32, 0).y - OY }), no: at(null) };
}
function same(src) {   // ⑤
  const near = [['tree', 20, 0], ['tree', 14, 6], ['tree', 40, 3], ['rock', 8, 0]], me = P(45, 0), t = (G, m, o) => G.ask(m || me, {}, 6, o);
  const make = t(guest(src, near), null, { tools: [] }), noRock = t(guest(src, near.slice(0, 3))), F = guest(src, [['tree', 16, 0], ['rock', 0, 45]]); F.C.note(F.C.input(P(0, 20), {}, 0)); F.C.c.resources.clear(); const far = P(0, -500); for (const [k, d] of [['tree', 10], ['tree', 14], ['rock', 20]]) F.R.push(Object.assign(F.C.put(k, far.x + d * S32, far.y), { at: { x: far.x + d * S32, y: far.y } }));
  const go = F.ask(far, {}, 10); return { make: !!make.p.lotTour, noRock: !!noRock.p.lotTour, go: go.go, goTour: !!go.p.lotTour, item: [make.item, noRock.item, go.item] };
}
function memo(src) {   // ⑦ — 나무 하나를 더 베러 멀리 온 사이 바위가 화면 밖
  const G = guest(src, [['tree', -30, 0], ['tree', -34, 0], ['rock', 40, 0]]), a = G.ask(P(-20, 0), {}, 6), rock = G.R[2]; if (!a) return {};
  G.C.c.resources.delete(rock.id); G.C.c.resources.delete(G.R[0].id); G.C.c.resources.delete(G.R[1].id);
  const at = (x) => { const q = G.ask(P(x, 0), { wood: 12 }, 6, { held: 'p' }); return !!(q && q.p.lotTour && q.at && Math.hypot(q.at.x - rock.at.x, q.at.y - rock.at.y) < 2); };
  return { far: at(-36), near: at(0) };
}

const old = LB.swap(LSRC, 'if (tour) return tour;', '');
const A = sweep(LSRC, FIELDS), A0 = sweep(old.src, FIELDS);
ok(A.off <= 2 && A.tour === A.n && A.over < 0.01 && A0.over > 0.1, `① 들판 ${A.n}곳 — 첫 자리가 가장 짧은 돌기의 것(넘친 초 ${(A.over * 100).toFixed(1)} % · 종전 칸 ${(A0.over * 100).toFixed(0)} %)`, J(A.bad.slice(0, 4)));
const B = walks(LSRC, old.src, FIELDS);
ok(!B.stuck.length && B.slow <= 3 && B.mid > 0.1, `② 칸대로 걸은 ${B.n}곳 — 가운데 ${Math.round(B.mid * 100)} % 짧음 · 느려진 곳 ${B.slow}`, J(B.stuck));
ok(B.flips === 0, '② 하나를 얻을 때까지 가리킨 것과 까닭 한 줄이 안 바뀜', B.flips);
const H = hold(LSRC); ok(H.same && H.next, '③ 가던 중 더 나은 것이 보여도 그대로 · 사라지면 다시 고름', J(H));
const O = over(LSRC);
ok(O.yes.tour && O.yes.q.cItem === 'stone' && /^바위는 걸어서 모두 34걸음쯤입니다 — 북쪽으로 13걸음 옮기십시오\. 터를 잡으려면/.test(O.yes.t) && !O.yes.q.at, '④ 물 너머 바위 — 서버가 답한 걷는 길을 맨 앞에 말함 · 곧은 쪽 화살표 없음', O.yes.t);
ok(!O.no.tour && O.no.asked.includes('pile'), '④ 답이 아직 없으면 종전 칸', O.no.t);
const S = same(LSRC); ok(!S.make && !S.noRock && S.go && !S.goTour, '⑤ 연장을 만드는 걸음 · 바위가 안 보임 · 먼 빈터(「먼저 빈터로」)는 종전 그대로', J(S.item));
const G1 = guest(LSRC, [['tree', 40, 0], ['tree', 36, 0], ['rock', 5, 0]]).ask(P(45, 0), {}, 6), G2 = guest(LSRC, [['tree', 40, 0], ['rock', 30, 0]]).ask(P(45, 0), { wood: 6, stone: 8 }, 6);
ok(/돌은 빈터로 돌아가는 길의 바위에서 마지막에 캐면 덜 무겁습니다\./.test(G1.t) && G2.p.lotTour && !/덜 (?:걷|무겁)/.test(G2.t), '⑥ 까닭 한 줄 — 돌이 마지막이면 말하고 · 하나만 모자라고 가장 가까운 것이면 붙이지 않음', G1.t);

const M7 = memo(LSRC); ok(M7.far && !M7.near, '⑦ 견주던 바위가 화면 밖이어도 그리로 · 보일 거리인데 없으면 버림', J(M7));

console.log('\n미끼');
const s2 = LB.swap(LSRC, 't + leg(p, q) / onbLoadMul(kg / C.cap)', 't + leg(p, q)'), s3 = LB.swap(LSRC, 'let T = onbTour && onbTour.key === key ? onbTour : null', 'let T = null'), s4 = LB.swap(LSRC, 'bent: leg(meP, best.at) > best.at.d + 1', 'bent: false'), s5 = LB.swap(LSRC, 'if (line > ONB_TOUR_SEE ||', 'if ('), s6 = LB.swap(LSRC, 'return r ? !(r.hp > 0) : d < ONB_TOUR_SEE;', 'return r ? !(r.hp > 0) : true;');
const b2 = sweep(s2.src, FIELDS), b3 = hold(s3.src), b4 = over(s4.src), b5 = same(s5.src), b6 = memo(s6.src);
ok(old.n === 1 && A0.off > 2, '미끼 ㉠ 늘 종전 칸 → ① 빨강 — 바꾼 자리 1곳', A0.off);
ok(s2.n === 1 && b2.off > 2, '미끼 ㉡ 짐을 안 셈 → ① 빨강 — 바꾼 자리 1곳', b2.off);
ok(s3.n === 1 && !b3.same, '미끼 ㉢ 안 붙듦 → ③ 빨강 — 바꾼 자리 1곳', J(b3));
ok(s4.n === 1 && !/북쪽으로 13걸음/.test(b4.yes.t), '미끼 ㉣ 물 너머를 안 가림 → ④ 빨강 — 바꾼 자리 1곳', b4.yes.t);
ok(s5.n === 1 && b5.goTour, '미끼 ㉤ 먼 빈터를 안 가림 → ⑤ 빨강 — 바꾼 자리 1곳', J(b5));
ok(s6.n === 1 && !b6.far, '미끼 ㉥ 화면 밖이면 잊음 → ⑦ 빨강 — 바꾼 자리 1곳', J(b6));
console.log(`\n${fail ? '✗' : '✓'} ${pass} 통과 · ${fail} 실패`);
process.exit(fail ? 1 : 0);
