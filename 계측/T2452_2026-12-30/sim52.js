#!/usr/bin/env node
// [T2452] 이웃 길을 떠나는 자리마다 — 집 지은 손님이 하루치를 갖춰 떠나 칸대로 갔다 돌아올 때 길 위에서 먹을 것 마련 칸이 서는 번 · 짐(앞뒤) · 몇 초.
//   node sim52.js <옛 70-lobby.js> <새 70-lobby.js> 이름=<nbr.js 가 낸 json> …     (nbr.js = 계측/T2427_2026-12-28/nbr.js · 세계의 이웃 줄 · 걸음 그대로)
// 자리 = (마을, 그 판에 실린 이웃) 한 쌍 — 나무 · 돌 부탁(연장으로 얻는 것)이고 걸어서 15분 안. 손님 셋: 가방의 먹을 것이 하루치를 0 · 10 · 25 넘음. 허기 58 에서 떠남.
// 진짜: 칸 글자 · 허기 줄기와 알림(server/body.js) · 허기 표 · 이웃 걸음. 흉내: 길은 한 줄 · 초마다 1.967걸음(짐 무게 배수는 안 넣음) · 마련 칸이 서면 구운 붕어 하나에 30초(낚기 9 + 굽기 20) · 이웃 판은 비었다고 봄(바로 돌아섬).
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), { client } = require(path.join(ROOT, 'scripts/test-t2451-pack-fetch.js')), B = require(path.join(ROOT, 'server/body.js')), KC = require(path.join(ROOT, 'server/kcal.js'));
const [OLD, NEW, ...WS] = process.argv.slice(2), g1 = +(KC.hungerOf('crucian') * KC.COOKED_FACTOR).toFixed(2), DAY = KC.hungerOf('food'), FX = { food: { hunger: DAY }, crucian: { hunger: KC.hungerOf('crucian'), hpDelta: -3 }, grilled_crucian: { hunger: g1 } }, CR = { grilled_crucian: { label: '구운 붕어', forItem: 'crucian', cost: { crucian: 1 } } };
const TC = { bare: {}, via: { wood: { verb: 'chop', res: 'tree' }, stone: { verb: 'mine', res: 'rock' } }, verbs: { chop: { ok: ['axe'], make: 'crude_axe', act: '벨' }, mine: { ok: ['pickaxe'], make: 'crude_pick', act: '캘' } } }, SPS = 1.967;
function trip(C, r, over) {
  const { X, CLK } = C; C.run('onbTrip = null; onbTripAt = 0; onbMatOn = false; for (const k of Object.keys(onbTripNo)) delete onbTripNo[k]; if (typeof onbRoadFood !== "undefined") onbRoadFood = false;');
  const N = Math.ceil((DAY + over) / g1), bag = { grilled_crucian: N, [r.item]: 1 }, body = { hunger: 58, thirst: 90 }, L = r.steps; B.ensure(body);
  let pos = 0, dir = 1, fill = 0, leak = 0, leakS = 0, on = false, min = 58, t = 0, seen = null;
  for (; t < 7200; t++) {
    B.tick ? B.tick(body, 1, {}) : 0; body.thirst = 90; min = Math.min(min, body.hunger); CLK.t += 1000;
    const near = pos <= 8 ? 1 : pos >= L - 8 ? 2 : null; if (near === 2 && !seen) seen = { rows: [], nbr: [], at: CLK.t + 1 };
    if (dir < 0 && near === 1) return { leak, leakS, fill, min, t, ok: true };
    const hu = (B.moodles(body) || []).filter((m) => m.axis === 'hunger').reduce((a, m) => Math.max(a, m.stage), 0), me = { x: 32016 + pos * 32, y: 32016 }, V = { 1: { x: 32016, y: 32016, name: '가' }, 2: { x: 32016 + L * 32, y: 32016, name: '나' } };
    X.__I = Object.assign({ state: { vid: 1, firstDone: true, lotOk: true }, nearVid: near, homeOwn: true, me, off: { x: 0, y: 0 }, anchor: (v) => V[v] || null, itemKo: (k) => k, words: () => '남쪽', wordsCell: 32, wordsNear: 1, toolCfg: TC, recipes: { crude_rod: { label: '낚싯대', cost: { twig: 2 } } }, bldRecipes: {}, cookRecipes: CR, foodFx: FX, bodyNeed: { thirst: 0, hunger: hu, cold: 0 }, hunger: body.hunger, fed: true, bag: Object.assign({}, bag),
      nearRes: () => null, boardFood: () => null, fishWater: () => ({ adj: true }), day: true, vvOpenFor: 1, vvLack: [], vvNeed: null, tools: [{ id: 'r', type: 'crude_rod', d: 9 }, { id: 'a', type: 'axe', d: 9 }, { id: 'p', type: 'pickaxe', d: 9 }], held: 'r', boards: (v) => (v === 1 ? { rows: [], nbr: [Object.assign({}, r, { vid: 2, name: '나', rewN: Math.max(1, Math.floor(r.rewQty)), remain: undefined })], at: 10 } : seen), reach: (k, it) => (k === 'trip' ? { ok: true, item: it, dir: '남쪽', steps: 9 } : k === 'food' ? { ok: false } : null) }, C.run('({ trip: onbTrip, tripNo: onbTripNo, tripAt: onbTripAt, roadFood: typeof onbRoadFood !== "undefined" && onbRoadFood })'));
    const p = C.run('(() => { const p = onbNextPlan(__I); onbIdleNote(p, __I); return p; })()'); if (!p) return { leak, leakS, fill, min, t, why: '칸 없음' };
    if (p.stage === 'eat') { bag.grilled_crucian--; if (!(bag.grilled_crucian > 0)) delete bag.grilled_crucian; body.hunger = Math.min(100, body.hunger + g1); continue; }
    if (p.selfFood || p.fishLadder || p.guestFood) { if (near === 2 && dir > 0) fill++; else { if (!on) { leak++; on = true; } leakS++; } if ((leakS + fill) % 30 === 0) bag.grilled_crucian = (bag.grilled_crucian || 0) + 1; continue; }
    on = false; if (!p.tripStep) return { leak, leakS, fill, min, t, why: p.item };
    if (p.trip && p.trip.back) dir = -1; pos = Math.max(0, Math.min(L, pos + dir * SPS));
  }
  return { leak, leakS, fill, min, t, why: '두 시간 넘음' };
}
const C = [client(fs.readFileSync(OLD, 'utf8')), client(fs.readFileSync(NEW, 'utf8'))], md = (a) => a.sort((x, y) => x - y)[a.length >> 1];
console.log('| 세계 | 떠나는 자리 | 다녀오기 | 새는 칸이 선 자리 앞 → 뒤 | 새는 번 앞 → 뒤 | 길에서 마련한 분(가운데) 앞 → 뒤 | 이웃에서 돌아서기 전에 채운 다녀오기 · 분(가운데) 뒤 | 가장 낮은 허기 앞 → 뒤 | 못 끝냄 앞 → 뒤 |\n|' + ' --- |'.repeat(9));
for (const w of WS) {
  const [name, f] = w.split('='), D = JSON.parse(fs.readFileSync(f)), seat = [], did = new Set();
  for (const a of Object.keys(D.V)) for (const r of D.V[a].nbr) if (r.way && r.min <= 15 && TC.via[r.item] && r.rewQty >= 1 && !did.has(a + '_' + r.vid)) { did.add(a + '_' + r.vid); seat.push(r); }
  const R = C.map((c) => seat.map((r) => [0, 10, 25].map((o) => trip(c, r, o)))), S = (f2) => R.map(f2).join(' → '), all = (x) => x.flat();
  console.log(`| ${name} | ${seat.length} | ${seat.length * 3} | ${S((x) => x.filter((q) => q.some((z) => z.leak)).length)} | ${S((x) => all(x).reduce((s, z) => s + z.leak, 0))} | ${S((x) => (md(all(x).map((z) => z.leakS)) / 60).toFixed(1))} | ${((q) => `${q.length} · ${q.length ? (md(q) / 60).toFixed(1) : 0}`)(all(R[1]).map((z) => z.fill).filter((z) => z))} | ${S((x) => Math.min(...all(x).map((z) => z.min)).toFixed(1))} | ${S((x) => all(x).filter((z) => !z.ok).length)}${all(R[1]).find((z) => !z.ok) ? ' ' + JSON.stringify(all(R[1]).find((z) => !z.ok)) : ''} |`);
}
