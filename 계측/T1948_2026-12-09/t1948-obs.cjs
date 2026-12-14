'use strict';
// T1948 관찰기(읽기만 · 가짜 일 하나 · 제품 0) — t1901-bdt.cjs 뒤에 싣는다(그 도적 하루 감싼 줄이 부르는 __t1927Day 를 이어 감쌈).
//   ① 가짜 일 T1948_FAKE="<날>:<마을>:<품목>:<양>" — 그 날 도적 하루 앞에서 그 곳간을 양만큼(있는 만큼) 한 번 뺀다(S4 T1857 꼴) → <T577_OUT>.t1948fake.json
//   ② 날마다 마을별 [사람 · 떠난 캐러밴 누계 · 털림 누계 · 들여온 먹을 것 누계(창 되돌림 더함) · 굶어 죽음 누계 · 떠남 누계 · 먹을 것 곳간 · 그날 거둔 먹을 것] +
//      그날 새로 떠난 캐러밴(출발 · 도착 · 거리 · 날 · 호위) · 닿은 수(outbound → inbound) · 발주 멈춘 문 셈(t1948-hook) → <T577_OUT>.t1948.jsonl
const fs = require('fs');
if (!process.env.T577_OUT || !/zone\.js$/.test(String(process.argv[1] || ''))) return;
const OUT = process.env.T577_OUT + '.t1948.jsonl';
const FOOD = ['food', 'fish', 'meat', 'cooked_food'];
const SPEC = process.env.T1948_FAKE; let fakeDone = !SPEC;
const imp = new Map(), seen = new Map();
const r1 = (x) => Math.round(x * 10) / 10;
const prev = globalThis.__t1927Day;
globalThis.__t1927Day = (W) => {
  try {
    if (!fakeDone) { const [D, VN, RES, AMT] = SPEC.split(':'); if ((W.day | 0) === +D) { fakeDone = true; const v = W.villages.find((x) => x.name === VN); const S = (v && v.storage) || {}; const have = +S[RES] || 0, take = Math.min(have, +AMT); if (v) S[RES] = have - take; fs.writeFileSync(process.env.T577_OUT + '.t1948fake.json', JSON.stringify({ day: W.day, village: VN, res: RES, want: +AMT, have, took: take, found: !!v })); } }
    const V = {};
    for (const v of W.villages || []) {
      const ts = v.tradeStats || {}; const x = ts.foodImported || 0; const p = imp.has(v) ? imp.get(v) : { last: x, cum: 0 };
      p.cum += x >= p.last ? x - p.last : x; p.last = x; imp.set(v, p);
      const st = v.storage || {}, pb = v.dailyProductionBuf || {};
      V[v.name] = [v.npcs ? v.npcs.length : 0, ts.caravansSent || 0, ts.caravansRaided || 0, r1(p.cum), v._fdDeadTot || 0, v._emigTot || 0, r1(FOOD.reduce((s, k) => s + (+st[k] || 0), 0)), r1(FOOD.reduce((s, k) => s + (+pb[k] || 0), 0))];
    }
    const nc = []; let arr = 0;
    for (const c of W.caravans || []) {
      const s0 = seen.get(c);
      if (s0 === undefined) nc.push([c.from && c.from.name, c.to && c.to.name, Math.round(c.distance || 0), c.travelDays || 0, c.escort | 0, c.giveRes || null, Math.round(c.giveAmt || 0), c.returnRes || null]);
      if (s0 === 'outbound' && c.state === 'inbound') arr++;
      seen.set(c, c.state);
    }
    const G = globalThis.__t1948G; const end = {};
    const home = {}; if (G) { for (const [k, n] of G.end) end[k] = n; G.end.clear(); if (G.home) { for (const [k, a] of G.home) home[k] = [a[0], r1(a[1])]; G.home.clear(); } }
    fs.appendFileSync(OUT, JSON.stringify({ day: W.day, V, nc, arr, end, home, leg: G ? [G.legAll, G.legB, G.legBkill] : null }) + '\n');
    if (G) { G.legAll = 0; G.legB = 0; G.legBkill = 0; }
  } catch (e) { try { fs.appendFileSync(OUT, JSON.stringify({ err: String(e).slice(0, 300) }) + '\n'); } catch (_) {} }
  if (prev) return prev(W);
};
