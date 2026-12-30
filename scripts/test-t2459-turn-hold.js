#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2459-turn-hold.js — 길 안내가 이미 말한 쪽을 확실히 벗어날 때까지 붙든다 (T2459) ===
// ★왜 [지시 T2459 · 보고/T2456 5절] 겨울 이웃 길 1,258걸음 내내 "해 지는 쪽 ↔ 해 지는 북쪽"이 3초마다 뒤집혔다 — 길이 여덟 쪽 경계 언저리로 나 있어 칸마다 새로 센 쪽이 경계를 넘나든다.
// 클라 칸(vm · 제품 글자 그대로 · 서버 답은 `onbReachTake` 로 넣고 `onbReachGet` 으로 꺼냄). 손 = 말한 낱말의 한가운데로만 걷는다:
//   ① 이웃 길(낱말만 오는 답 · 서버처럼 길을 열두 칸 앞까지 겨눔) — 여러 기울기의 곧은 길에서 되뒤집힘이 붙들기 전의 절반 밑 · 끝까지 간다
//   ② 곧게 닿는 답(물 · 불 · 바위 …) · 화면이 직접 세는 쪽(`onbNextInputs().words`) — 한 목표까지 많아야 두 번 바뀌고 되뒤집힘 0 · 돌지 않는다(걸음 = 붙들기 전 +2 % 안)
//   ③ 어긋남 — 참 쪽을 아는 답은 낱말 한가운데에서 45° 안 · 낱말만 오는 답은 67.5° 안이고 45° 넘은 채로는 열두 칸을 못 넘김 · 입력을 조금 바꿔도 45° 를 안 넘음
//   ④ 놓는 때 — 두 쪽 넘게 꺾임 · 말한 쪽 앞이 막힘 · 멀리 옮겨짐 · 다른 물음(item) → 바로 새 쪽
//   ⑤ 토막 답(`n`걸음 옮기십시오) — 말한 토막을 마저 말하고(남은 걸음이 준다) 다 걸으면 새 토막
//   ⑥ 답 없음 · 쪽 없는 답은 글자 그대로 · 한 칸 안쪽 차(낱말 폭 재기)는 정본 그대로 · 12칸 · 4칸 = 서버의 그 수
// 미끼: ㉠ 서버 답을 그대로 씀 → ① · ㉡ 폭을 안 봄(늘 붙듦) → ③ · ㉢ 앞이 막혀도 붙듦 → ④
'use strict';
if (require.main === module) require('./lib-port').noCentral();
const path = require('path'), fs = require('fs'), vm = require('vm'), LB = require('./lib-bait');
const ROOT = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), SRC = rd('public/client/70-lobby.js'), ZONE = rd('server/zone.js'), DW = require(path.join(ROOT, 'public/dir-word.js'));
let pass = 0, fail = 0;
const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const CELL = 32, OX = 3200, OY = 6400, W8 = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => DW.dirWordScreen(Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)));
const ray = (w) => { const a = W8.indexOf(w) * Math.PI / 4, u = Math.sin(a) + Math.cos(a) / 2, v = Math.sin(a) - Math.cos(a) / 2, h = Math.hypot(u, v); return [u / h, v / h]; };
const off = (w, x, y) => { const s = DW.worldToScreen(x, y), d = Math.abs(Math.atan2(s.y, s.x) * 180 / Math.PI - W8.indexOf(w) * 45) % 360; return Math.min(d, 360 - d); };

function run(src) {
  const r = {};
  const fresh = (wall) => {
    const X = vm.createContext({ console, Math, JSON, Map, Set, WeakMap, Array, Object, String, Number, Date, isFinite, parseFloat, URLSearchParams, location: { search: '' }, window: {}, document: { getElementById: () => null }, uiCfg: { nowWords: { cell: CELL, near: 10 } }, conns: new Map([['z', { meta: { worldOffsetX: OX, worldOffsetY: OY } }]]), primaryZoneId: 'z',
      myAbsPredicted: { x: OX, y: OY }, sendPrimary() {}, DirWord: DW, isTerrainBlockedAtAbs: (x, y) => !!(wall && wall((x - OX) / CELL, (y - OY) / CELL)) });
    vm.runInContext(src, X); return X;
  };
  const say = (X, m) => { X.myAbsPredicted = { x: m.x + OX, y: m.y + OY }; X.__m = Object.assign({ type: 'reach_hint', gap: 1000 }, m); return vm.runInContext('onbReachTake(__m); onbReach[__m.kind]', X); };
  const words = (X, p, t) => { X.myAbsPredicted = { x: p[0] * CELL + OX, y: p[1] * CELL + OY }; X.__t = t; return vm.runInContext(`(() => { const I = onbNextInputs(); return I.words(__t[0] * ${CELL} + ${OX} - I.me.x, __t[1] * ${CELL} + ${OY} - I.me.y); })()`, X); };
  // 손 하나 — ask(p) → { w 말한 낱말, v 참 쪽 } 를 칸마다 듣고 그 낱말 한가운데로 한 칸씩
  const walk = (ask, done, cap) => { let p = [0.5, 0.5], w = null, prev = null, at = 0, o = { turn: 0, back: 0, n: 0, dev: 0, over: 0, run: 0 };
    for (; o.n < cap && !done(p); o.n++) { const a = ask(p), d = off(a.w, a.v[0], a.v[1]); o.dev = Math.max(o.dev, d); o.run = d > 45.01 ? o.run + 1 : 0; o.over = Math.max(o.over, o.run);
      if (w && a.w !== w) { o.turn++; if (prev === a.w && o.n - at <= 20) o.back++; prev = w; at = o.n; } w = a.w; const u = ray(w); p = [p[0] + u[0], p[1] + u[1]]; }
    o.ok = done(p); return o; };
  const DEG = []; for (let a = 0; a < 360; a += 7.5) DEG.push(a * Math.PI / 180);
  // ① 이웃 길 200칸
  const trip = (hold) => { const S = { turn: 0, back: 0, n: 0, dev: 0, over: 0, ok: 0 }; for (const a of DEG) { const e = [Math.cos(a), Math.sin(a)], X = fresh(), L = 200;
    const o = walk((p) => { const s = p[0] * e[0] + p[1] * e[1], t = Math.min(L, s + 12), v = [e[0] * t - p[0], e[1] * t - p[1]], w = DW.dirWord(v[0], v[1]); return { v, w: hold ? say(X, { kind: 'trip', item: '1_2', ok: true, dir: w, steps: Math.max(1, Math.round(L - s)), around: true, x: p[0] * CELL, y: p[1] * CELL }).dir : w }; }, (p) => p[0] * e[0] + p[1] * e[1] >= L - 1, 500);
    for (const k of ['turn', 'back', 'n']) S[k] += o[k]; S.dev = Math.max(S.dev, o.dev); S.over = Math.max(S.over, o.over); S.ok += o.ok ? 1 : 0; } return S; };
  r.trip = trip(true); r.trip0 = trip(false);
  // ② 곧게 닿는 답 · 화면이 세는 쪽 — 목표 90칸
  const goal = (kind) => { const S = { turn: 0, back: 0, n: 0, dev: 0, ok: 0 }; for (const a of DEG) { const g = [Math.cos(a) * 90, Math.sin(a) * 90], X = fresh();
    const o = walk((p) => { const v = [g[0] - p[0], g[1] - p[1]], w = DW.dirWord(v[0], v[1]); return { v, w: !kind ? w : kind === 'words' ? words(X, p, g) : say(X, { kind, ok: true, dir: w, steps: Math.max(1, Math.round(Math.hypot(v[0], v[1]))), around: false, x: p[0] * CELL, y: p[1] * CELL, gx: g[0] * CELL, gy: g[1] * CELL, ex: g[0] * CELL, ey: g[1] * CELL }).dir }; }, (p) => Math.hypot(p[0] - g[0], p[1] - g[1]) <= 4, 200);
    S.turn = Math.max(S.turn, o.turn); S.back += o.back; S.n += o.n; S.dev = Math.max(S.dev, o.dev); S.ok += o.ok ? 1 : 0; } return S; };
  r.goal0 = goal(null); r.water = goal('water'); r.words = goal('words'); r.N = DEG.length;
  // ④ 놓는 때 — 해 지는 쪽을 말한 뒤
  const two = (m2, wall, m1) => { const X = fresh(wall), A = Object.assign({ kind: 'trip', item: '1_2', ok: true, dir: W8[4], steps: 300, around: true, x: 16, y: 16 }, m1); say(X, A); return say(X, Object.assign({}, A, { x: -16, y: 48 }, m2)).dir; };
  r.near = two({ dir: W8[5] }); r.far2 = two({ dir: W8[6] }); r.shut = two({ dir: W8[5] }, (x, y) => y - x > 5); r.tele = two({ dir: W8[5], x: 40 * CELL }); r.item = two({ dir: W8[5], item: '1_3' });
  { const X = fresh(); let n = 0; say(X, { kind: 'trip', item: '1_2', ok: true, dir: W8[4], steps: 300, around: true, x: 0, y: 0 }); for (let i = 1; i < 40 && say(X, { kind: 'trip', item: '1_2', ok: true, dir: W8[5], steps: 300, around: true, x: -i * CELL, y: 0 }).dir === W8[4]; i++) n = i; r.lim = n; }   // 꺾인 길(서버가 내내 옆 쪽이라 함)
  // ⑤ 토막 — 해 지는 쪽 8걸음
  { const X = fresh(), u = ray(W8[4]), out = []; let p = [0.5, 0.5]; const e = [p[0] + u[0] * 8, p[1] + u[1] * 8]; for (let i = 0; i <= 8; i++) { const q = i ? { dir: W8[5], n: 6, ex: (p[0] - 6) * CELL, ey: p[1] * CELL } : { dir: W8[4], n: 8, ex: e[0] * CELL, ey: e[1] * CELL }; const a = say(X, Object.assign({ kind: 'home', item: '7', ok: true, steps: 60 - i, around: true, x: p[0] * CELL, y: p[1] * CELL }, q)); out.push([W8.indexOf(a.dir), a.n]); p = [p[0] + u[0], p[1] + u[1]]; } r.leg = out; }
  // ⑥
  { const X = fresh(); r.raw = [{ kind: 'water', ok: false, x: 0, y: 0 }, { kind: 'cook', ok: true, here: true, dir: null, steps: 1, x: 0, y: 0 }, { kind: 'lot', ok: true, line: true, steps: 9, x: 0, y: 0 }].every((m) => { const a = say(X, m); return Object.keys(m).every((k) => a[k] === m[k]); });
    X.myAbsPredicted = { x: OX, y: OY }; X.__c = CELL; r.unit = vm.runInContext('(() => { const I = onbNextInputs(); for (let k = 0; k < 128; k++) { const a = k * Math.PI / 64; if (I.words(Math.cos(a), Math.sin(a)) !== DirWord.dirWord(Math.cos(a), Math.sin(a))) return false; } return true; })()', X);
    r.num = vm.runInContext('typeof ONB_TURN_AHEAD === "undefined" ? [] : [ONB_TURN_AHEAD, ONB_TURN_FREE]', X); }
  return r;
}
const safe = (src) => { try { return run(src); } catch (e) { return { err: String((e && e.message) || e) }; } };
const J = JSON.stringify, r2 = (o) => J(o, (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v));
const R = safe(SRC); if (R.err) { ok(false, '제품 글자가 돈다', R.err); }
else {
  ok(R.trip.ok === R.N && R.trip.back * 2 < R.trip0.back && R.trip.n <= R.trip0.n * 1.1, '★① 이웃 길 48기울기 — 되뒤집힘이 붙들기 전의 절반 밑 · 다 닿음', `${r2(R.trip0)} → ${r2(R.trip)}`);
  for (const [k, a] of [['물 답', R.water], ['화면이 세는 쪽', R.words]]) ok(a.ok === R.N && a.turn <= 2 && a.back === 0 && a.n <= R.goal0.n * 1.02, `★② ${k} — 많아야 두 번 바뀜 · 되뒤집힘 0 · 돌지 않음`, `${r2(R.goal0)} → ${r2(a)}`);
  ok(R.water.dev <= 45.01 && R.words.dev <= 45.01 && R.trip.dev <= 67.6 && R.trip.over <= 12 && R.water.dev > 22.6, '★③ 어긋남 — 아는 쪽 45° 안 · 낱말만 오는 답 67.5° 안(45° 넘은 채 열두 칸 안)', r2([R.water.dev, R.words.dev, R.trip.dev, R.trip.over]));
  ok(R.near === W8[4] && R.far2 === W8[6] && R.shut === W8[5] && R.tele === W8[5] && R.item === W8[5], '★④ 옆 쪽이면 붙듦 | 두 쪽 꺾임 · 앞이 막힘 · 옮겨짐 · 다른 물음이면 바로 새 쪽', J([R.near, R.far2, R.shut, R.tele, R.item]));
  ok(R.lim >= 10 && R.lim <= 12, '④ 길이 옆 쪽으로 꺾였으면 열두 칸 안에 새 쪽', R.lim);
  ok(J(R.leg) === J([[4, 8], [4, 7], [4, 6], [4, 5], [4, 4], [4, 3], [4, 2], [4, 1], [5, 6]]), '★⑤ 말한 토막을 마저 말하고 다 걸으면 새 토막', J(R.leg));
  ok(R.raw && R.unit, '⑥ 답 없음 · 쪽 없는 답 · 낱말 폭 재는 물음은 그대로');
  const n1 = +(/const T2315_HOLD_SLACK = (\d+);/.exec(ZONE) || [])[1], n2 = +(/if \(k && k\.n >= (\d+)\) b = k;/.exec(ZONE) || [])[1];
  ok(R.num[0] === n1 && R.num[1] === n2, '⑥ 12칸 · 4칸 = 서버의 그 수', J([R.num, n1, n2]));
}
{ const B = LB.swap(SRC, 'msg = onbTurnAns(msg, M.worldOffsetX || 0, M.worldOffsetY || 0);', ''), q = safe(B.src);
  ok(B.n === 1 && !q.err && !(q.trip.back * 2 < q.trip0.back), '★미끼 ㉠ 서버 답을 그대로 씀 → ①', `바꾼 자리 ${B.n} · ${q.err || q.trip.back}`); }
{ const B = LB.swap(SRC, 'hold = Math.min(d, 2 * Math.PI - d) <= step;', 'hold = true;'), q = safe(B.src);
  ok(B.n === 1 && !q.err && !(q.water.dev <= 45.01), '★미끼 ㉡ 폭을 안 봄 → ③', `바꾼 자리 ${B.n} · ${q.err || Math.round(q.water.dev)}`); }
{ const B = LB.swap(SRC, '!jump && onbTurnFree(i, x, y)', '!jump'), q = safe(B.src);
  ok(B.n === 1 && !q.err && q.shut !== W8[5], '★미끼 ㉢ 앞이 막혀도 붙듦 → ④', `바꾼 자리 ${B.n} · ${q.err || q.shut}`); }
console.log(`\n=== ${pass + fail}건 중 PASS ${pass} · FAIL ${fail} ===`);
process.exit(fail ? 1 : 0);
