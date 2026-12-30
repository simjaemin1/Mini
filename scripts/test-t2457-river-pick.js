#!/usr/bin/env node
// @regress
// @bait 3
// === scripts/test-t2457-river-pick.js — 호숫가 손님을 걸어서 닿는 강으로: 배를 채우는 초가 줄 때만 (T2457) ===
// ★왜 [지시 T2457] 낚을 물은 가장 가까운 칸만 봤다. 가을 호수는 잉어 · 붕어만 물고 잉어는 채는 창이 0.11초라 던짐의 절반이 헛것 — 손님이 100걸음 옆 강을 두고 60분 내내 낚았다.
// 제품 화면(`70-lobby.js` 글자 그대로)을 한반도 진짜 지형 · 서버 함수(물 종류 · 무는 종 · 창 · 어장 · 걷는 길 답)와 물려 부른다(`lib-t2457.js` — 온 마을 셈 자와 한 벌).
//   ① 화면이 쥔 표 = 서버: 철마다 무는 종 · 못 채는 종(창 0.2초 밑) · 물 종류 · 던짐 하나 초
//   ② 가을 호숫가 배고픈 손님 → 강가로 가기(쪽 · 걸음 · 던지기 말) · 배고픔 칸과 제 먹을 것 칸 둘 다 · 길 물음은 하나씩
//   ③ 가까운 물 그대로: 겨울 · 여름 · 첫 끼 앞 · 배고픔 3단계 · 허기가 바닥 · 줄을 던져 둠 · 낚싯대 없음 · 물고기 부탁 · 걸어서 못 닿는 강 · 답이 아직 없음
//   ④ 걷는 몫: 채울 허기를 1씩 줄이면 강 → 호수로 한 번만 바뀐다(먼 강일수록 일찍)
//   ⑤ 나선 길 위에서 칸이 안 뒤집힌다 · 닿으면 낚기 · 기억이 지워진다
//   ⑥ 칸만 따르는 한 끼(허기 29 → 59): 강이 있는 마을은 빨라지고 · 없는 마을과 겨울은 그대로 · 나빠진 판 0
// 미끼: ㉠ 늘 가까운 물 → ② · ㉡ 걷는 몫을 안 셈 → ④ · ㉢ 나선 강을 잊음 → ⑤
'use strict';
const fs = require('fs'), path = require('path'), LB = require('./lib-bait'), L = require('./lib-t2457.js'), { S, C } = L;
const SRC = fs.readFileSync(path.join(L.ROOT, 'public/client/70-lobby.js'), 'utf8'), VIL = JSON.parse(fs.readFileSync(path.join(L.ROOT, '계측/T2403_2026-12-26/villages.json'), 'utf8'));
let pass = 0, fail = 0; const ok = (c, m, x) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m + (x !== undefined && x !== '' ? `  ${x}` : '')); };
const W = L.server('river'), F = W.H.Fishing, SEAS = ['spring', 'summer', 'autumn', 'winter'], step = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / S;
const A = LB.swap(SRC, 'const rv = onbCastGain(I, \'mid\'); if (!rv) return null;', 'return null;');
const B = LB.swap(SRC, 'onbFillSec(rv, G, 2 * n / Q.sps, Q.drain) < lakeSec', 'onbFillSec(rv, G, 0, Q.drain) < lakeSec');
const D = LB.swap(SRC, 'if (p && p.riverGo) onbRiverGo = p.riverGo;', 'if (p && p.riverGo) onbRiverGo = null;');
const N = L.client(W, SRC), near = L.client(W, A.src), noWalk = L.client(W, B.src), forget = L.client(W, D.src);
W.season('autumn');
const at = {}; for (const n of ['임업6', '농촌4', '농촌6', '농촌11']) { const v = VIL.find((o) => o.name === n); at[n] = L.nearBank(W, v.cx, v.cy, 160); }
const Q = (n, o) => Object.assign({ x: at[n].x, y: at[n].y, hunger: 29, season: 'autumn', bag: {} }, o), one = (c, q, x) => { c.reset(); c.asks.length = 0; return c.plan(q, x); };   // 답은 그 자리에서 오고, 그 답으로 고르는 것은 다음 칸
const two = (c, q, x) => { let p = one(c, q, x); for (let i = 0; i < 12 && !(p && p.riverGo); i++) p = c.plan(q, x); return p; };   // 강가 후보를 다 찾고 다 물을 때까지 그 자리에 선다

console.log('① 화면이 쥔 표 = 서버');
{ const T = N.run('typeof ONB_FISH_POOL === "undefined" ? null : { P: ONB_FISH_POOL, L: ONB_FISH_LOST, C: ONB_CAST_SEC }') || { P: {}, L: {}, C: {} }, bad = [], ids = new Set();
  const day = { spring: 15, summer: 120, autumn: 240, winter: 319 };
  for (const k of ['lake', 'mid']) for (const s of SEAS) { const w = W.Fresh.poolOf(k, day[s]).map((o) => (typeof o === 'string' ? o : o.id)).sort(), g = ((T.P[k] || {})[s] || []).slice().sort(); w.forEach((i) => ids.add(i)); if (w.join() !== g.join()) bad.push(`${k} ${s} 서버 ${w} 화면 ${g}`); }
  ok(!bad.length && ids.size > 5, '① ⓐ 철 · 물마다 무는 종', bad.join(' / ') || `${ids.size}종`);
  const lost = [...ids].filter((i) => F.windowMsFor(W.FG.bodyKg(i, 0)) < 200).sort(); ok(lost.length && lost.join() === Object.keys(T.L).sort().join(), '① ⓑ 못 채는 종 = 채는 창 0.2초 밑', lost.map((i) => `${i} ${Math.round(F.windowMsFor(W.FG.bodyKg(i, 0)))} ms`).join());
  let n = 0, off = 0; const by = {}; for (const v of VIL) for (let i = 0; i < 120; i++) { const x = C(v.cx + (i * 37) % 240 - 120), y = C(v.cy + (i * 91) % 240 - 120), k = W.kindAt(x, y); if (!k) continue; n++; by[k] = (by[k] || 0) + 1; let g = null; try { g = N.run(`onbCastKind({ id: 'hanbando', worldOffsetX: 0, worldOffsetY: 0 }, window.Terrain.ZONE_TERRAIN.hanbando, ${x}, ${y})`); } catch (e) { g = 'x'; } if (g !== (k === 'lower' ? 'sea' : k)) off++; }
  ok(off === 0 && by.lake > 30 && by.mid > 30, '① ⓒ 던지면 떨어질 물의 종류', `${n}자리 ${JSON.stringify(by)} · 어긋남 ${off}`);
  for (const [k, p] of [['lake', at.임업6], ['mid', null]]) { const q = p || two(N, Q('임업6')).riverGo, g = q && W.H._castTargetFor(q); let sec = 0, m = 0;
    if (g) for (let i = 0; i < 4000; i++) { let z = (i * 2654435761 + 7) >>> 0; const rng = () => { z = (Math.imul(z ^ (z >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; return z / 4294967296; }; sec += F.plan(g.sp, 1, W.T, rng, 0.1).waitMs / 1000; m++; }
    ok(m && T.C[k] >= sec / m && T.C[k] <= 3 * sec / m, `① ⓓ ${k === 'lake' ? '호수' : '강'} 던짐 하나 ${T.C[k]}초 — 가득 찬 어장의 입질 기댓값보다 길고 세 배 안(한 시간 낚으며 어장이 준 몫)`, m ? `기댓값 ${(sec / m).toFixed(1)}초` : '자리 없음'); } }

console.log('② 가을 호숫가 배고픈 손님');
{ ok(['임업6', '농촌4', '농촌6', '농촌11'].every((n) => at[n].kind === 'lake'), '② ⓐ 네 마을 모두 가까운 물이 호수');
  const f = one(N, Q('임업6')), a1 = N.asks.length, p = N.plan(Q('임업6')); ok(f.selfFood === 'fish' && a1 === 1, '② ⓑ 길 물음은 한 칸에 하나 · 답 전에는 그대로 낚기', `${f.item} · 물음 ${a1}`);
  const g = p.riverGo; ok(g && p.item === '강가로 가기' && W.kindAt(g.x, g.y) === 'mid' && W.dist(at.임업6, g) < Infinity, '② ⓒ 다음 칸은 걸어서 닿는 강가', g ? `${W.dist(at.임업6, g)}걸음` : p.item);
  ok(/걸음/.test(p.text) && /강가에 서서 낚싯줄을 던지십시오/.test(p.text) && /\[Shift F\]/.test(p.text), '② ⓓ 쪽 · 걸음 · 던지기를 말한다', p.text);
  const h = two(N, Q('임업6'), { home: true }); ok(h && h.riverGo && h.item === '강가로 가기', '② ⓔ 제 먹을 것 칸도 같다', h && h.item);
  const b = two(near, Q('임업6')); ok(A.n === 1 && !b.riverGo && b.selfFood === 'fish', '② 미끼 ㉠ 늘 가까운 물이면 호수에 남는다', `바꾼 자리 ${A.n} · ${b.item}`); }

console.log('③ 가까운 물 그대로');
{ const stay = (m, q, x) => { const p = two(N, q, x); ok(two(N, Q('임업6')).riverGo && !(p && p.riverGo), `③ ${m}`, p ? p.item : '칸 없음'); };
  for (const s of ['winter', 'summer']) { W.season(s); stay(s === 'winter' ? '겨울(두 물에 붕어뿐)' : '여름(호수에 가물치)', Q('임업6', { season: s })); } W.season('autumn');
  stay('첫 끼 앞', Q('임업6'), { I: { fed: false } }); stay('배고픔 3단계', Q('임업6', { st: 3 })); stay('가는 동안 체력이 깎일 허기', Q('임업6', { hunger: 13, st: 1 })); stay('줄을 던져 둠', Q('임업6'), { I: { lineOut: true } });
  stay('낚싯대 없음', Q('임업6'), { I: { tools: [], held: null } }); stay('물고기 부탁', Q('임업6'), { I: { fishAsk: true } });
  stay('걸어서 못 닿는 강', Q('임업6', { answer: (p, k, i) => ({ type: 'reach_hint', kind: k, item: i, ok: false }) })); stay('답이 아직 없음', Q('임업6', { answer: () => null }));
  stay('둘레에 강이 없는 마을', Q('농촌11')); }

console.log('④ 걷는 몫');
{ const row = (c, n) => { const r = []; for (let h = 29; h <= 58; h++) r.push(two(c, Q(n, { hunger: h, st: 1 })).riverGo ? 1 : 0); return r; }, turn = (r) => r.reduce((k, v, i) => k + (i && v !== r[i - 1] ? 1 : 0), 0), sum = (r) => r.reduce((a, b) => a + b, 0), st = (n) => { const g = two(N, Q(n)).riverGo; return g ? W.dist(at[n], g) : 0; };
  const r = { 농촌4: row(N, '농촌4'), 농촌6: row(N, '농촌6') }, d = { 농촌4: st('농촌4'), 농촌6: st('농촌6') };
  ok(r.농촌4[0] && r.농촌6[0] && !r.농촌4[29] && !r.농촌6[29] && turn(r.농촌4) === 1 && turn(r.농촌6) === 1, '④ ⓐ 허기 29 는 강 · 58 은 호수 · 사이에서 한 번만 바뀜', `농촌4 허기 ${28 + sum(r.농촌4)} · 농촌6 허기 ${28 + sum(r.농촌6)} 까지`);
  ok(d.농촌4 > 0 && d.농촌4 < d.농촌6 && sum(r.농촌4) > sum(r.농촌6), '④ ⓑ 먼 강일수록 일찍 그만둔다', `${d.농촌4}걸음 ${sum(r.농촌4)}칸 · ${d.농촌6}걸음 ${sum(r.농촌6)}칸`);
  const b = row(noWalk, '농촌6'); ok(B.n === 1 && b[29] === 1, '④ 미끼 ㉡ 걷는 몫을 안 세면 허기 58 에도 먼 강으로 보낸다', `바꾼 자리 ${B.n} · ${sum(b)}칸`); }

console.log('⑤ 나선 길 위');
{ const road = (c, n, h) => { const q = Q(n, { hunger: h, st: 1 }), g = two(c, q).riverGo, seen = new Set(), o = { seen, end: null, mem: 1 }; if (!g) return o; const d = step(q, g), k = Math.ceil(d); let lost = 0;
    for (let i = 1; i < k - 3; i++) { const p = c.plan(Object.assign({}, q, { x: q.x + (g.x - q.x) * i / k, y: q.y + (g.y - q.y) * i / k, hunger: h - i / L.SPS * c.DRAIN })); const same = p && p.riverGo && p.riverGo.key === g.key; seen.add(same ? '그 강가' : p ? p.item : '없음'); if (!same) lost++; }
    o.lost = lost; o.end = c.plan(Object.assign({}, q, { x: g.x, y: g.y })); o.mem = c.run('typeof onbRiverGo === "undefined" ? 1 : onbRiverGo'); return o; };
  const last = { 농촌4: 0, 농촌6: 0 }; for (const n of Object.keys(last)) for (let h = 29; h <= 58; h++) if (two(N, Q(n, { hunger: h, st: 1 })).riverGo) last[n] = h;   // 가장 아슬아슬한 허기 — 다시 재면 뒤집히기 쉬운 자리
  for (const n of Object.keys(last)) { const o = road(N, n, last[n]); ok(last[n] && o.seen.size === 1 && o.seen.has('그 강가'), `⑤ ${n} 허기 ${last[n]} — 걷는 내내 같은 강가`, [...o.seen].join(' · ')); ok(o.end && o.end.selfFood === 'fish' && o.mem === null, `⑤ ${n} 닿으면 그 자리에서 낚기 · 나선 강을 잊는다`, o.end && o.end.item); }
  const b = Object.keys(last).map((n) => road(forget, n, last[n])); ok(D.n === 1 && b.some((o) => o.seen.size > 1), '⑤ 미끼 ㉢ 나선 강을 잊으면 길 위에서 칸이 뒤집힌다', `바꾼 자리 ${D.n} · ${b.map((o) => [...o.seen].join(' · ')).join(' / ')}`); }

console.log('⑥ 칸만 따르는 한 끼');
{ let worse = 0; for (const [n, s, go] of [['임업6', 'autumn', 1], ['농촌4', 'autumn', 1], ['농촌6', 'autumn', 1], ['농촌11', 'autumn', 0], ['임업6', 'winter', 0]]) { const r = [near, N].map((c) => { let t = 0, w = 0, f = 0, end = 99; for (let sd = 0; sd < 6; sd++) { W.seed = sd; W.season(s); const m = L.meal(W, c, at[n], s, 29, 250); t += m.sec / 360; w = Math.max(w, m.turns); f += m.flip; end = Math.min(end, m.end); } return { t, w, f, end }; });
    if (r[1].t > r[0].t + 1e-9) worse++; ok(go ? r[1].w >= 1 && r[1].f === 0 && r[1].end >= 59 && r[1].t < r[0].t : r[1].w === 0 && r[1].t === r[0].t, `⑥ ${n} ${s === 'winter' ? '겨울' : '가을'} — ${go ? '강으로 나서서 더 빨리 채운다' : '그대로'}`, `${r[0].t.toFixed(1)} → ${r[1].t.toFixed(1)}분 · 한 끼에 나선 번 많아야 ${r[1].w} · 낚지 않고 다시 나선 번 ${r[1].f}`); }
  ok(worse === 0, '⑥ 나빠진 판 0'); }

for (const e of ['', '-wal', '-shm']) try { fs.unlinkSync(W.TMP + e); } catch (e2) {}
console.log(`\n[T2457] ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
