#!/usr/bin/env node
// (@regress 없음 — 표 셈 · 판정 0 · 제품 무접촉)
// === scripts/t1822-table.js — T1822 표 가(받은 돌의 길) · 나(돌 원정의 값) · 덧붙임(먼 데서 받나) ===
// 쓰임: node scripts/t1822-table.js <out 폴더> tag=<판 폴더> ...   (판 폴더에 stone96.json.gz · path22.json.gz)
// 어림(먼저 든 것 먼저 나감 · 마을 곳간마다 줄 하나):
//   날마다 그날의 캐러밴 사건(path22 — 출발 · 되사 감 · 닿음 · 집에 닿음)을 일어난 차례로 먼저 치르고,
//   날 끝에 그 마을 곳간 장부(stone96)의 캔 돌(나머지 > 0)을 새 덩이로 넣은 뒤 쓰임(살림 · 유지 · 석기 재료 · 집 · 썩음 · 세 · 나머지 < 0)을 가장 오래된 덩이부터 뺀다.
//   첫날 앞 곳간은 '처음' 덩이 · 줄이 모자라 뺄 것이 없으면 '모름' 덩이(몫을 적는다).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUTD = process.argv[2]; const ARGS = process.argv.slice(3).map((a) => a.split('='));
const CUT = 400;
const R2 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 100) / 100;
const R3 = (x) => (x == null || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
const FOODR = new Set(['food', 'fish', 'meat', 'cooked_food']);
const wq = (arr, p) => {   // 무게 둔 분위수 [값, 무게]
  const a = arr.filter((x) => x[1] > 0).sort((x, y) => x[0] - y[0]); const T = a.reduce((s, x) => s + x[1], 0); let c = 0;
  for (const x of a) { c += x[1]; if (c >= T * p) return x[0]; } return null;
};
const med = (a) => { const b = a.filter((x) => x != null && isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };

function one(dir) {
  const S = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, 'stone96.json.gz'))));
  const P = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(dir, 'path22.json.gz'))));
  const rowsByDay = new Map(); for (const r of S.rows) { if (r.d > CUT) continue; let a = rowsByDay.get(r.d); if (!a) rowsByDay.set(r.d, a = []); a.push(r); }
  const evByDay = new Map(); for (const e of P.ev) { if (e[1] > CUT) continue; let a = evByDay.get(e[1]); if (!a) evByDay.set(e[1], a = []); a.push(e); }
  const Q = new Map();   // 마을 → 덩이 줄 [{q, o, hops:[], from, arr}]
  const first = new Set(); let unk = 0, initQ = 0, abandoned = 0;
  const q = (v) => { let a = Q.get(v); if (!a) Q.set(v, a = []); return a; };
  // 받은 덩이의 갈 곳(닿은 날부터 t 날 안): use · back · third · lost
  const W = [10, 30]; const fate = { 10: { use: 0, back: 0, third: 0, lost: 0 }, 30: { use: 0, back: 0, third: 0, lost: 0 } }, recv = { 10: 0, 30: 0 };
  const tally = (lot, t, f, n) => { if (lot.arr == null) return; for (const w of W) if (lot.arr <= CUT - w && t - lot.arr <= w) fate[w][f] += n; };
  const used = [];   // 캔 돌이 쓰인 덩이 [다리 수, 양, 같은 마을 두 번, 원산, 쓴 마을, 다리 거리 합, 닿기까지 날, 처음 다리 날]
  const take = (v, n, t, how, dest) => {   // how: 'use' | 'out'
    const a = q(v), got = [];
    while (n > 1e-9) {
      if (!a.length) { unk += n; got.push({ q: n, o: '?', hops: [], from: null, arr: null, path: [v], dsum: 0, t0: null }); break; }
      const L = a[0], k = Math.min(L.q, n);
      const piece = Object.assign({}, L, { q: k });
      if (how === 'use') {
        tally(L, t, 'use', k);
        if (L.o !== '?' && L.o !== '처음') used.push([L.hops.length, k, new Set(L.path).size !== L.path.length ? 1 : 0, L.o, v, L.dsum, L.t0 != null ? t - L.t0 : 0, L.t0]);
      } else got.push(piece);
      if (how === 'out') tally(L, t, dest === L.from ? 'back' : 'third', k);
      L.q -= k; n -= k; if (L.q <= 1e-9) a.shift();
    }
    return got;
  };
  const put = (v, lots, scale, t, fromV, dist) => {
    for (const L of lots) {
      const k = L.q * scale; if (!(k > 1e-9)) continue;
      const N = { q: k, o: L.o, hops: L.hops.concat([v]), from: fromV, arr: t, path: L.path.concat([v]), dsum: (L.dsum || 0) + (dist || 0), t0: L.t0 == null ? t : L.t0 };
      q(v).push(N); for (const w of W) if (t <= CUT - w) recv[w] += k;
    }
  };
  const lose = (lots, scale, t) => { for (const L of lots) { const k = L.q * (1 - scale); if (k > 1e-9) { /* 길에서 잃음 — 떠날 때 이미 back/third 로 셌다 */ } } };
  const car = new Map();   // id → { from, to, give:[], give2:[], ret:[], gAmt, g2Amt, rAmt, dist }
  const pair = new Map(); const pk = (a, b) => a + '→' + b;
  const addPair = (a, b, n) => pair.set(pk(a, b), (pair.get(pk(a, b)) || 0) + n);
  // 나: 돌 원정
  const deps = new Map(); let nAll = 0, nStoneFirst = 0, nStoneAny = new Set();
  const settle = [];
  const days = [...new Set([...rowsByDay.keys(), ...evByDay.keys()])].sort((x, y) => x - y);
  for (const d of days) {
    for (const e of (evByDay.get(d) || [])) {
      const k = e[0];
      if (k === 'd') {
        nAll++; const [, , id, from, to, res, n, pFrom, pTo, profit, tc, el, dist, trip, mv] = e;
        const C = { from, to, give: [], give2: [], ret: [], gAmt: 0, g2Amt: 0, rAmt: 0, dist, res, res2: null };
        car.set(id, C); deps.set(id, { d, from, to, res, n, pFrom, pTo, profit, tc, el, dist, trip, mv });
        if (res === 'stone') { nStoneFirst++; nStoneAny.add(id); C.give = take(from, n, d, 'out', to); C.gAmt = n; addPair(from, to, n); }
      } else if (k === 'd2') {
        const [, , id, from, res, n] = e; const C = car.get(id); if (!C) continue; C.res2 = res;
        if (res === 'stone') { nStoneAny.add(id); C.give2 = take(from, n, d, 'out', C.to); C.g2Amt = n; addPair(from, C.to, n); }
      } else if (k === 's') {
        const [, , id, from, to, res, dg, gc, res2, d2, g2, rres, ramt, tau, loss] = e; const C = car.get(id);
        settle.push({ id, d, from, to, res, dg, gc, res2, d2, g2, rres, ramt, tau, loss });
        if (rres === 'stone') nStoneAny.add(id);
        if (!C) continue;
        if (res === 'stone' && C.gAmt > 0) { put(to, C.give, Math.min(1, dg / C.gAmt), d, from, C.dist); C.give = []; }
        if (res2 === 'stone' && C.g2Amt > 0) { put(to, C.give2, Math.min(1, d2 / C.g2Amt), d, from, C.dist); C.give2 = []; }
      } else if (k === 'b') {
        const [, , id, seller, buyer, n] = e; const C = car.get(id);
        const got = take(seller, n, d, 'out', buyer); addPair(seller, buyer, n);
        if (C) { C.ret = C.ret.concat(got); C.rAmt += n; }
      } else if (k === 'h') {
        const [, , id, home, res, n, slot] = e; const C = car.get(id); if (!C) continue;
        if (slot === 'ret' || !slot) { if (C.rAmt > 0) { put(home, C.ret, Math.min(1, n / C.rAmt), d, C.to, C.dist); C.ret = []; C.rAmt = 0; } else if (C.give.length && C.gAmt > 0) { put(home, C.give, Math.min(1, n / C.gAmt), d, C.to, C.dist); C.give = []; abandoned += n; } }
        else { const src = slot === 'give2' ? 'give2' : 'give', amt = slot === 'give2' ? C.g2Amt : C.gAmt; if (amt > 0 && C[src].length) { put(home, C[src], Math.min(1, n / amt), d, C.to, C.dist); C[src] = []; } }
      }
    }
    for (const r of (rowsByDay.get(d) || [])) {
      const v = r.v;
      if (!first.has(v)) { first.add(v); const s0 = Math.max(0, (r.s || 0) - (r.inOwn || 0) - (r.inVis || 0) + (r.outOwn || 0) + (r.outSell || 0)); if (s0 > 0) { q(v).unshift({ q: s0, o: '처음', hops: [], from: null, arr: null, path: [v], dsum: 0, t0: null }); initQ += s0; } continue; }
      const rest = r.rest || 0;
      if (rest > 0) q(v).push({ q: rest, o: v, hops: [], from: null, arr: null, path: [v], dsum: 0, t0: null, mined: d });
      const use = ['subs', 'maint', 'make', 'build', 'decay', 'tax'].reduce((s, k) => s + (r[k] || 0), 0) + (rest < 0 ? -rest : 0);
      if (use > 0) take(v, use, d, 'use');
    }
  }
  // 줄과 곳간 맞춤(날 400 끝)
  const lastS = new Map(); for (const r of S.rows) if (r.d <= CUT) lastS.set(r.v, r.s || 0);
  let qSum = 0, sSum = 0; for (const [v, a] of Q) qSum += a.reduce((s, L) => s + L.q, 0); for (const s of lastS.values()) sSum += s;
  // 가: 갈 곳
  const F = {}; for (const w of W) { const f = fate[w], R = recv[w], sm = f.use + f.back + f.third; F[w] = { recv: R2(R), use: R3(f.use / R), back: R3(f.back / R), third: R3(f.third / R), still: R3(Math.max(0, R - sm) / R), backOfOut: R3(f.back / Math.max(1e-9, f.back + f.third)) }; }
  const hopArr = used.map((u) => [u[0], u[1]]), usedT = used.reduce((s, u) => s + u[1], 0);
  const hops = { usedFromMine: R2(usedT), med: wq(hopArr, 0.5), p90: wq(hopArr, 0.9), zero: R3(used.filter((u) => u[0] === 0).reduce((s, u) => s + u[1], 0) / usedT), dup: R3(used.filter((u) => u[2]).reduce((s, u) => s + u[1], 0) / usedT), movedMed: wq(hopArr.filter((x) => x[0] > 0), 0.5), movedP90: wq(hopArr.filter((x) => x[0] > 0), 0.9) };
  // 쌍 위 열
  const up = new Map(); for (const [k, n] of pair) { const [a, b] = k.split('→'); const u = a < b ? a + '·' + b : b + '·' + a; const o = up.get(u) || { a: a < b ? a : b, b: a < b ? b : a, ab: 0, ba: 0 }; if (a < b) o.ab += n; else o.ba += n; up.set(u, o); }
  const pairs = [...up.values()].sort((x, y) => (y.ab + y.ba) - (x.ab + x.ba));
  const pTot = pairs.reduce((s, p) => s + p.ab + p.ba, 0), swapAll = pairs.reduce((s, p) => s + 2 * Math.min(p.ab, p.ba), 0) / pTot;
  // 나: 돌 원정 값(첫 화물 돌 · 정산까지 간 것)
  const sById = new Map(settle.map((s) => [s.id, s]));
  const val = []; let retFood = 0, retOther = 0, retNone = 0, retFoodQ = 0, retOtherQ = 0; const retKinds = {};
  for (const [id, D] of deps) {
    if (D.res !== 'stone') continue; const s = sById.get(id); if (!s) continue;
    const tau = s.tau || 0.03;
    const read = D.pTo * D.n, readProfit = D.profit;
    const real = s.gc * (1 - tau) - D.n * D.pFrom * (1 + tau) - D.tc * D.n;
    const realMv = real - (D.mv || 0) * (D.trip || 0);
    val.push({ read, readProfit, gc: s.gc, real, realMv, n: D.n, cost: D.n * D.pFrom });
    if (!s.rres) retNone++; else if (FOODR.has(s.rres)) { retFood++; retFoodQ += s.ramt; } else { retOther++; retOtherQ += s.ramt; retKinds[s.rres] = (retKinds[s.rres] || 0) + 1; }
  }
  const nv = val.length;
  const V = { n: nv, negShare: R3(val.filter((x) => x.real < 0).length / nv), negShareMv: R3(val.filter((x) => x.realMv < 0).length / nv), readMed: R2(med(val.map((x) => x.read))), gcMed: R2(med(val.map((x) => x.gc))), gcOverRead: R3(val.reduce((s, x) => s + x.gc, 0) / val.reduce((s, x) => s + x.read, 0)), readProfitMed: R2(med(val.map((x) => x.readProfit))), realMed: R2(med(val.map((x) => x.real))), realSum: R2(val.reduce((s, x) => s + x.real, 0)), readProfitSum: R2(val.reduce((s, x) => s + x.readProfit, 0)), costMed: R2(med(val.map((x) => x.cost))), nMed: R2(med(val.map((x) => x.n))) };
  const share = { all: nAll, stoneFirst: nStoneFirst, stoneAny: nStoneAny.size, firstShare: R3(nStoneFirst / nAll), anyShare: R3(nStoneAny.size / nAll), ret: { food: retFood, other: retOther, none: retNone, foodQ: R2(retFoodQ), otherQ: R2(retOtherQ), kinds: Object.fromEntries(Object.entries(retKinds).sort((a, b) => b[1] - a[1]).slice(0, 6)) } };
  // 덧붙임: 순수입 마을 위 다섯
  const net = new Map(); for (const [k, n] of pair) { const [a, b] = k.split('→'); net.set(b, (net.get(b) || 0) + n); net.set(a, (net.get(a) || 0) - n); }
  const D = P.dist, di = D ? new Map(D.names.map((n, i) => [n, i])) : null;
  const dd = (a, b) => (di && di.has(a) && di.has(b)) ? D.M[di.get(a)][di.get(b)] : null;
  const top = [...net].sort((x, y) => y[1] - x[1]).slice(0, 5);
  const add = top.map(([v, n]) => {
    const u = used.filter((x) => x[4] === v && x[0] > 0);
    const W8 = (f) => wq(u.map((x) => [f(x), x[1]]), 0.5);
    const direct = W8((x) => dd(x[3], v)), legs = W8((x) => x[0]), days8 = W8((x) => x[6]), road = W8((x) => x[5]);
    const outR = u.filter((x) => { const z = dd(x[3], v); return z != null && D && z > D.infoRange; }).reduce((s, x) => s + x[1], 0) / Math.max(1e-9, u.reduce((s, x) => s + x[1], 0));
    // 그 마을 돌 값 ÷ 캔 마을 돌 값(그 마을에 닿은 돌 원정의 떠날 때 pTo ↔ 캔 마을이 낸 원정의 pFrom — 가운데)
    const pIn = med([...deps.values()].filter((x) => x.res === 'stone' && x.to === v).map((x) => x.pTo));
    const mines = new Set(u.map((x) => x[3]));
    const pMine = med([...deps.values()].filter((x) => x.res === 'stone' && mines.has(x.from)).map((x) => x.pFrom));
    const origins = {}; for (const x of u) origins[x[3]] = (origins[x[3]] || 0) + x[1];
    return { v, net: R2(n), usedMoved: R2(u.reduce((s, x) => s + x[1], 0)), directMed: direct, legsMed: legs, daysMed: days8, roadMed: road, outOfInfo: R3(outR), pIn: R2(pIn), pMine: R2(pMine), pRatio: R2(pIn / pMine), topOrigin: Object.entries(origins).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([o, q]) => o + ' ' + R2(q)) };
  });
  return { F, hops, pairs: pairs.slice(0, 10).map((p) => ({ a: p.a, b: p.b, ab: R2(p.ab), ba: R2(p.ba), swap: R3(2 * Math.min(p.ab, p.ba) / (p.ab + p.ba)) })), pairTot: R2(pTot), swapAll: R3(swapAll), V, share, add, infoRange: D && D.infoRange, check: { abandoned: R2(abandoned), qSum: R2(qSum), sSum: R2(sSum), unk: R2(unk), init: R2(initQ) } };
}

// 표 다 덧칸: 먹을 것 원정 수 · 실어 낸 먹을 것(판 로그 출발 줄 · econ 날 ≤ 400) — `log:<tag>=<판 폴더>` 로 준 판만(길 표 없이)
function foodLog(dir) {
  let n = 0, q = 0;
  const Lg = zlib.gunzipSync(fs.readFileSync(path.join(dir, 'run-1020.log.gz'))).toString('utf8').split('\n');
  for (const l of Lg) { if (!/출발:/.test(l)) continue; const dm = /econ d(\d+)/.exec(l); if (dm && +dm[1] > CUT) continue; const m = /→\S+ (\w+)×([\d.]+)/.exec(l); if (m && FOODR.has(m[1])) { n++; q += +m[2]; } }
  return { n, q: R2(q) };
}
const LOGS = ARGS.filter(([t]) => t.startsWith('log:')).map(([t, d]) => [t.slice(4), d]);
const res = {}; for (const [tag, dir] of ARGS) if (!tag.startsWith('log:')) res[tag] = one(dir);
const tags = Object.keys(res);
const L = ['# T1822 표 가 · 나 · 덧붙임(시드 1020 · 날 1 ~ 400 · Ⓑ 판틀)', '', '어림: 마을 곳간마다 먼저 든 것 먼저 나감 — 날마다 캐러밴 사건(출발 · 되사 감 · 닿음 · 집에 닿음)을 일어난 차례로 치르고, 날 끝에 캔 돌을 넣고 쓰임(살림 · 유지 · 석기 재료 · 집 · 썩음 · 세 · 서버 크루)을 가장 오래된 덩이부터 뺀다.', ''];
const row = (name, f) => '| ' + name + ' | ' + tags.map((t) => f(res[t])).join(' | ') + ' |';
L.push('## 가 — 받은 돌의 길', '', '| 칸 | ' + tags.join(' | ') + ' |', '|---|' + tags.map(() => '---|').join(''));
for (const w of [10, 30]) {
  L.push(row(`받은 돌(닿은 날 ≤ ${400 - w})`, (r) => r.F[w].recv));
  L.push(row(`${w}날 안 — 그 마을에서 쓰임`, (r) => r.F[w].use));
  L.push(row(`${w}날 안 — 온 마을로 되돌아감`, (r) => r.F[w].back));
  L.push(row(`${w}날 안 — 셋째 마을로`, (r) => r.F[w].third));
  L.push(row(`${w}날 뒤에도 곳간(또는 그 뒤에 감)`, (r) => r.F[w].still));
  L.push(row(`${w}날 안 다시 나간 것 가운데 되돌아감 몫`, (r) => r.F[w].backOfOut));
}
L.push(row('캔 돌이 쓰인 양(캔 마을 · 처음 덩이 뺌)', (r) => r.hops.usedFromMine));
L.push(row('거친 다리 수 — 가운데 · 위 10 %(쓰인 돌 무게)', (r) => `${r.hops.med} · ${r.hops.p90}`));
L.push(row('캔 마을에서 그대로 쓰인 몫(다리 0)', (r) => r.hops.zero));
L.push(row('옮겨진 돌만 — 다리 가운데 · 위 10 %', (r) => `${r.hops.movedMed} · ${r.hops.movedP90}`));
L.push(row('같은 마을을 두 번 지난 몫(쓰인 돌)', (r) => r.hops.dup));
L.push(row('마을 쌍 맞바꿈 몫(온 쌍 · 2 × 작은 쪽 ÷ 합)', (r) => r.swapAll));
L.push(row('맞춤: 줄 합 ↔ 곳간 합(날 400) · 모름 덩이 · 처음 덩이', (r) => `${r.check.qSum} ↔ ${r.check.sSum} · ${r.check.unk} · ${r.check.init}`));
for (const t of tags) {
  L.push('', `### 마을 쌍 위 열 — ${t}(돌 · 실어 냄 + 사 감 · 쌍 합 ${res[t].pairTot})`, '', '| A | B | A → B | B → A | 맞바꿈 몫 |', '|---|---|---|---|---|');
  for (const p of res[t].pairs) L.push(`| ${p.a} | ${p.b} | ${p.ab} | ${p.ba} | ${p.swap} |`);
}
L.push('', '## 나 — 돌 원정의 값(첫 화물 돌 · 정산까지 간 원정)', '', '정산 = 판 값(닿아서 적분 · `_impactSellV2`) × (1 − TAU) − 양 × 산 값 × (1 + TAU) − 낱개 운반비 × 양(떠날 때 식과 같은 항). "품 넣음" = 여기서 상인 하루 몫 × 왕복 날을 더 뺀 것.', '', '| 칸 | ' + tags.join(' | ') + ' |', '|---|' + tags.map(() => '---|').join(''));
L.push(row('온 원정(출발) · 첫 화물 돌 · 돌이 실린 원정(둘째 · 되사 옴 포함)', (r) => `${r.share.all} · ${r.share.stoneFirst} · ${r.share.stoneAny}`));
L.push(row('돌 원정 ÷ 온 원정(첫 화물 · 돌 실림)', (r) => `${r.share.firstShare} · ${r.share.anyShare}`));
L.push(row('정산까지 간 돌 원정', (r) => r.V.n));
L.push(row('떠날 때 읽은 값(pTo × 양) 가운데 · 판 값(적분) 가운데 · 판 값 합 ÷ 읽은 값 합', (r) => `${r.V.readMed} · ${r.V.gcMed} · ${r.V.gcOverRead}`));
L.push(row('떠날 때 이익 가운데 · 정산 이익 가운데', (r) => `${r.V.readProfitMed} · ${r.V.realMed}`));
L.push(row('떠날 때 이익 합 · 정산 이익 합', (r) => `${r.V.readProfitSum} · ${r.V.realSum}`));
L.push(row('정산이 음인 몫 · 품 넣음', (r) => `${r.V.negShare} · ${r.V.negShareMv}`));
L.push(row('돌 원정이 받아 온 짐 — 먹을 것 · 그 밖 · 빈손(원정 수)', (r) => `${r.share.ret.food} · ${r.share.ret.other} · ${r.share.ret.none}`));
L.push(row('받아 온 양 — 먹을 것 · 그 밖', (r) => `${r.share.ret.foodQ} · ${r.share.ret.otherQ}`));
L.push(row('그 밖 품목 위', (r) => Object.entries(r.share.ret.kinds).map(([k, n]) => k + ' ' + n).join(' · ')));
for (const t of tags) {
  L.push('', `## 덧붙임 — 순수입 마을 위 다섯이 받은 돌(${t} · 정보 반경 ${res[t].infoRange})`, '', '| 마을 | 순수입 | 옮겨 와 쓴 돌 | 캔 마을까지 길 거리(가운데) | 반경 밖 몫 | 다리 수 | 캔 날 → 쓴 날(가운데 · 첫 다리 날부터) | 다리 거리 합 | 그 마을 돌 값 ÷ 캔 마을 돌 값 | 캔 마을 위 셋 |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const a of res[t].add) L.push(`| ${a.v} | ${a.net} | ${a.usedMoved} | ${a.directMed} | ${a.outOfInfo} | ${a.legsMed} | ${a.daysMed} | ${a.roadMed} | ${a.pIn} ÷ ${a.pMine} = ${a.pRatio} | ${a.topOrigin.join(' · ')} |`);
}
if (LOGS.length) { L.push('', '## 다 덧칸 — 먹을 것 원정(판 로그 출발 줄 · econ 날 ≤ 400 · food · fish · meat · cooked_food)', '', '| 판 | 먹을 것 원정 수 | 실어 낸 먹을 것 |', '|---|---|---|'); for (const [t, d] of LOGS) { try { const f = foodLog(d); L.push(`| ${t} | ${f.n} | ${f.q} |`); res['log:' + t] = f; } catch (e) { L.push(`| ${t} | — | — |`); } } }
fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'path.md'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUTD, 'path.json'), JSON.stringify(res, null, 1));
console.log(L.join('\n'));
